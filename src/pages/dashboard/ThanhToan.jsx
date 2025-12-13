import React, { useState, useEffect, useMemo } from 'react';
import {
  Button, TextField, InputAdornment, Box, IconButton, Tooltip, Typography,
  Card, CardContent, Avatar, Paper, Chip
} from '@mui/material';

// Icons
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';

// Components
import PaymentModal from '../../components/PaymentModal';
import PaymentDetailModal from '../../components/PaymentDetailModal';
import { useSnackbar } from 'notistack';
import { useDashboardData } from '../../layouts/MainLayout';
import { collection, query, onSnapshot, doc, updateDoc, arrayUnion } from "firebase/firestore";
import { db } from '../../firebase/firebase';
import dayjs from 'dayjs';

// --- STAT CARD COMPONENT ---
function StatCard({ title, value, icon, color, subText }) {
  return (
    <Card sx={{ height: '100%', borderRadius: '12px', boxShadow: '0px 2px 10px rgba(0,0,0,0.05)' }}>
      <CardContent sx={{ display: 'flex', alignItems: 'center', p: 2, '&:last-child': { pb: 2 } }}>
        <Avatar variant="rounded" sx={{ bgcolor: `${color}15`, color: color, width: 48, height: 48, mr: 2 }}>
          {icon}
        </Avatar>
        <Box>
          <Typography variant="body2" color="text.secondary" fontWeight={500} fontSize="0.85rem">
            {title}
          </Typography>
          <Typography variant="h6" fontWeight={700} sx={{ my: 0 }}>
            {value}
          </Typography>
          {subText && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', fontSize: '0.7rem' }}>
              {subText}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

const formatVND = (value) => (Number(value) || 0).toLocaleString('vi-VN') + ' đ';

function ThanhToan() {
  const { rooms } = useDashboardData();
  const { enqueueSnackbar } = useSnackbar();

  const [invoices, setInvoices] = useState([]);
  const [loadingInvoices, setLoadingInvoices] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [transactionToView, setTransactionToView] = useState(null);

  // --- 1. DATA FETCHING ---
  // Lấy dữ liệu hóa đơn realtime để trích xuất lịch sử thanh toán
  useEffect(() => {
    const q = query(collection(db, "hoa-don"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const invoicesList = [];
      querySnapshot.forEach((doc) => invoicesList.push({ id: doc.id, ...doc.data() }));
      setInvoices(invoicesList);
      setLoadingInvoices(false);
    }, (error) => {
      console.error("Lỗi lấy dữ liệu hóa đơn:", error);
      setLoadingInvoices(false);
    });
    return () => unsubscribe();
  }, []);

  // --- 2. LOGIC XỬ LÝ DỮ LIỆU (QUAN TRỌNG) ---
  
  // Làm phẳng (Flatten) mảng hóa đơn thành mảng giao dịch
  const transactions = useMemo(() => {
    const allTransactions = [];
    invoices.forEach(inv => {
      if (inv.lichSuThanhToan && Array.isArray(inv.lichSuThanhToan)) {
        inv.lichSuThanhToan.forEach((trans, index) => {
          // Tạo ID duy nhất cho mỗi giao dịch: ID Hóa đơn + Index
          allTransactions.push({
            id: `${inv.id}_${index}`, 
            maHoaDon: inv.maHoaDon,
            phongId: inv.phongId,
            ...trans
          });
        });
      }
    });
    
    // Sắp xếp theo thời gian mới nhất
    return allTransactions.sort((a, b) => {
      const dateA = a.thoiGianTao?.seconds ? a.thoiGianTao.seconds : new Date(a.thoiGianTao).getTime() / 1000;
      const dateB = b.thoiGianTao?.seconds ? b.thoiGianTao.seconds : new Date(b.thoiGianTao).getTime() / 1000;
      return dateB - dateA;
    });
  }, [invoices]);

  // Tính toán thống kê
  const stats = useMemo(() => {
    let totalCount = transactions.length;
    let ckCount = 0;
    let cashCount = 0;
    let walletCount = 0;
    let totalAmount = 0;

    transactions.forEach(t => {
      if (t.hinhThuc === 'Chuyển khoản') ckCount++;
      if (t.hinhThuc === 'Tiền mặt') cashCount++;
      if (t.hinhThuc === 'Ví điện tử') walletCount++;
      totalAmount += Number(t.soTien || 0);
    });
    return { totalCount, ckCount, cashCount, walletCount, totalAmount };
  }, [transactions]);

  // Lọc theo tìm kiếm
  const filteredTransactions = transactions.filter(t =>
    (t.maHoaDon || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (t.ghiChu || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // --- 3. HANDLERS ---

  const handlePaymentSubmit = async (paymentData) => {
    try {
      const invoice = invoices.find(inv => inv.id === paymentData.invoiceId);
      if (!invoice) return;

      const daThanhToanMoi = (invoice.daThanhToan || 0) + Number(paymentData.soTienTra);
      const conLaiMoi = invoice.tongTien - daThanhToanMoi;

      let trangThaiMoi = "Chưa thanh toán";
      if (conLaiMoi <= 0) trangThaiMoi = "Đã thanh toán";
      else if (daThanhToanMoi > 0) trangThaiMoi = "Thanh toán một phần";

      const invoiceRef = doc(db, "hoa-don", invoice.id);
      
      // Cập nhật Firebase
      await updateDoc(invoiceRef, {
        daThanhToan: daThanhToanMoi,
        conLai: conLaiMoi,
        trangThai: trangThaiMoi,
        lichSuThanhToan: arrayUnion({
          ngay: paymentData.ngayThanhToan,
          soTien: Number(paymentData.soTienTra),
          hinhThuc: paymentData.hinhThuc,
          ghiChu: paymentData.ghiChu,
          anhBienLai: paymentData.anhBienLai || '',
          thoiGianTao: new Date(),
          thongTinChiTiet: paymentData.thongTinChiTiet || null
        })
      });

      enqueueSnackbar('Thêm thanh toán thành công!', { variant: 'success' });
      setIsPaymentModalOpen(false);
    } catch (error) {
      console.error("Lỗi thanh toán:", error);
      enqueueSnackbar('Thanh toán thất bại! Vui lòng thử lại.', { variant: 'error' });
    }
  };

  // Helper lấy tên phòng
  const getRoomName = (phongId) => rooms.find(r => r.id === phongId)?.maPhong || '---';

  // Helper hiển thị thông tin chi tiết giao dịch
  const getTransactionInfo = (t) => {
    if (t.hinhThuc === 'Chuyển khoản') return (
      <div style={{ lineHeight: 1.3 }}>
        <div style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{t.thongTinChiTiet?.nganHang || ''}</div>
        <div style={{ fontSize: '0.75rem', color: '#666' }}>{t.thongTinChiTiet?.soTaiKhoan || ''}</div>
      </div>
    );
    if (t.hinhThuc === 'Ví điện tử') return (
      <div style={{ lineHeight: 1.3 }}>
        <div style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{t.thongTinChiTiet?.viDienTu || ''}</div>
        <div style={{ fontSize: '0.75rem', color: '#666' }}>{t.thongTinChiTiet?.soTaiKhoan || ''}</div>
      </div>
    );
    return '---';
  };

  if (loadingInvoices) return <Typography sx={{p:3}}>Đang tải dữ liệu thanh toán...</Typography>;

  // --- STYLES ---
  const containerStyle = {
    padding: '16px',
    backgroundColor: '#f4f6f8',
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    overflow: 'hidden',
    boxSizing: 'border-box'
  };

  const statsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '12px',
    flexShrink: 0
  };

  return (
    <div style={containerStyle}>
      {/* 1. HEADER */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <Typography variant="h5" fontWeight="bold" sx={{ color: '#1a1a1a', fontSize: '1.25rem' }}>
          Lịch sử giao dịch
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setIsPaymentModalOpen(true)}
          sx={{ fontWeight: 'bold', backgroundColor: 'black', '&:hover': { backgroundColor: '#333' }, textTransform: 'none', borderRadius: '8px' }}
        >
          Thêm giao dịch
        </Button>
      </Box>

      {/* 2. STATS CARDS */}
      <div style={statsGridStyle}>
        <StatCard title="Tổng doanh thu" value={formatVND(stats.totalAmount)} icon={<AttachMoneyIcon />} color="#00ab55" subText={`${stats.totalCount} giao dịch`} />
        <StatCard title="Tiền mặt" value={stats.cashCount} icon={<LocalAtmIcon />} color="#1890ff" subText="Giao dịch" />
        <StatCard title="Chuyển khoản" value={stats.ckCount} icon={<AccountBalanceIcon />} color="#ffc107" subText="Giao dịch" />
        <StatCard title="Ví điện tử" value={stats.walletCount} icon={<AccountBalanceWalletIcon />} color="#ff4842" subText="Giao dịch" />
      </div>

      {/* 3. KHUNG BẢNG DỮ LIỆU */}
      <Paper sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '12px',
        boxShadow: '0px 2px 10px rgba(0,0,0,0.05)',
        overflow: 'hidden',
        p: 2
      }}>
        
        {/* TOOLBAR */}
        <Box sx={{ mb: 2 }}>
          <TextField
            fullWidth variant="outlined" placeholder="Tìm kiếm theo mã hóa đơn, ghi chú..."
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            size="small"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
          />
        </Box>

        {/* TABLE CONTENT */}
        <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
          <table className="styled-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: '#fff' }}>
              <tr>
                <th>Mã Hóa Đơn</th>
                <th>Phương thức</th>
                <th>Phòng</th>
                <th>Ngày TT</th>
                <th style={{ textAlign: 'right' }}>Số tiền</th>
                <th>Thông tin GD</th>
                <th>Ghi chú</th>
                <th style={{ textAlign: 'center', width: '80px' }}>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.maHoaDon}</strong></td>
                  <td>
                    <Chip
                      label={t.hinhThuc}
                      size="small"
                      variant="outlined"
                      color={t.hinhThuc === 'Tiền mặt' ? 'success' : 'primary'}
                      icon={t.hinhThuc === 'Tiền mặt' ? <LocalAtmIcon fontSize="small" /> : <AccountBalanceIcon fontSize="small" />}
                      sx={{ fontWeight: 500 }}
                    />
                  </td>
                  <td>{getRoomName(t.phongId)}</td>
                  <td style={{ fontSize: '0.85rem' }}>{dayjs(t.ngay).format('DD/MM/YYYY')}</td>
                  <td style={{ fontWeight: 'bold', color: '#2e7d32', textAlign: 'right' }}>{formatVND(t.soTien)}</td>
                  <td>{getTransactionInfo(t)}</td>
                  <td style={{ fontSize: '0.85rem', color: '#555', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.ghiChu || '---'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <Tooltip title="Xem chi tiết">
                      <IconButton
                        onClick={() => setTransactionToView(t)}
                        size="small"
                        sx={{ color: '#555', '&:hover': { color: 'black', backgroundColor: '#f0f0f0' } }}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr><td colSpan="8" style={{ textAlign: 'center', padding: '20px', color: '#666' }}>Không tìm thấy giao dịch nào.</td></tr>
              )}
            </tbody>
          </table>
        </Box>
      </Paper>

      {/* POPUPS */}
      <PaymentModal
        open={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        invoice={null}
        invoices={invoices}
        rooms={rooms}
        onSubmit={handlePaymentSubmit}
      />

      <PaymentDetailModal
        open={!!transactionToView}
        onClose={() => setTransactionToView(null)}
        transaction={transactionToView}
      />
    </div>
  );
}

export default ThanhToan;