import { useState, useEffect, useMemo } from 'react';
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
import DeleteIcon from '@mui/icons-material/Delete'; // Icon xóa

// Components
import PaymentModal from '../../components/PaymentModal';
import PaymentDetailModal from '../../components/PaymentDetailModal';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useSnackbar } from 'notistack';
import { useDashboardData } from '../../layouts/MainLayout';
import { useAuth } from '../../hooks/useAuth';

// Firebase
import { collection, query, onSnapshot, doc, orderBy, writeBatch, getDoc } from "firebase/firestore";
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
// Hàm định dạng số thành định dạng VND
const formatVND = (value) => (Number(value) || 0).toLocaleString('vi-VN') + ' đ';
// --- MAIN COMPONENT ---
function ThanhToan() {
  const { rooms } = useDashboardData();
  const { user } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const [invoices, setInvoices] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [transactionToView, setTransactionToView] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });
  
  // State Role
  const [userRole, setUserRole] = useState(null);

  // --- 1. DATA FETCHING & ROLE ---
  // 1.1 Lấy Role User
  useEffect(() => {
    const fetchRole = async () => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            setUserRole(userDoc.data().role || 'staff');
          }
        } catch (error) {
          console.error("Lỗi lấy role:", error);
        }
      }
    };
    fetchRole();
  }, [user]);

  // 1.2 Fetch Hóa đơn
  useEffect(() => {
    const q = query(collection(db, "hoa-don"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setInvoices(list);
    });
    return () => unsubscribe();
  }, []);

  // 1.3 Fetch Giao dịch
  useEffect(() => {
    const q = query(collection(db, "giao-dich"), orderBy("thoiGianTao", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));
      setTransactions(list);
      setLoadingData(false);
    }, (error) => {
      console.error("Lỗi lấy dữ liệu giao dịch:", error);
      setLoadingData(false);
    });
    return () => unsubscribe();
  }, []);

  // --- 2. LOGIC TÍNH TOÁN ---
    // 2.1 Thống kê
  const stats = useMemo(() => {
    let totalCount = transactions.length;
    let ckCount = 0; let cashCount = 0; let walletCount = 0;
    let totalAmount = 0;
    transactions.forEach(t => {
      if (t.hinhThuc === 'Chuyển khoản') ckCount++;
      if (t.hinhThuc === 'Tiền mặt') cashCount++;
      if (t.hinhThuc === 'Ví điện tử') walletCount++;
      totalAmount += Number(t.soTien || 0);
    });
    return { totalCount, ckCount, cashCount, walletCount, totalAmount };
  }, [transactions]);
// 2.2 Lọc giao dịch theo từ khóa tìm kiếm
  const filteredTransactions = transactions.filter(t =>
    (t.maHoaDon || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (t.ghiChu || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // --- 3. HANDLERS ---

  // Xử lý Thêm thanh toán
  const handlePaymentSubmit = async (paymentData) => {
    try {
      const invoice = invoices.find(inv => inv.id === paymentData.invoiceId);
      if (!invoice) return;

      const actorInfo = {
        uid: user.uid,
        email: user.email,
        name: user.displayName || 'N/A',
        role: userRole || 'staff'
      };

      const batch = writeBatch(db);

      const daThanhToanMoi = (invoice.daThanhToan || 0) + Number(paymentData.soTienTra);
      const conLaiMoi = invoice.tongTien - daThanhToanMoi;

      let trangThaiMoi = "Chưa thanh toán";
      if (conLaiMoi <= 0) trangThaiMoi = "Đã thanh toán";
      else if (daThanhToanMoi > 0) trangThaiMoi = "Thanh toán một phần";

      const invoiceRef = doc(db, "hoa-don", invoice.id);
      batch.update(invoiceRef, {
        daThanhToan: daThanhToanMoi,
        conLai: conLaiMoi,
        trangThai: trangThaiMoi,
        updatedAt: new Date(),
        updatedBy: actorInfo
      });

      const newTransactionRef = doc(collection(db, "giao-dich"));
      const transactionData = {
        invoiceId: invoice.id,
        maHoaDon: invoice.maHoaDon,
        phongId: invoice.phongId,
        ngay: paymentData.ngayThanhToan,
        soTien: Number(paymentData.soTienTra),
        hinhThuc: paymentData.hinhThuc,
        ghiChu: paymentData.ghiChu,
        anhBienLai: paymentData.anhBienLai || '',
        thongTinChiTiet: paymentData.thongTinChiTiet || null,
        thoiGianTao: new Date(),
        createdAt: new Date(),
        createdBy: actorInfo
      };
      
      batch.set(newTransactionRef, transactionData);

      await batch.commit();

      enqueueSnackbar('Ghi nhận thanh toán thành công!', { variant: 'success' });
      setIsPaymentModalOpen(false);
    } catch (error) {
      console.error("Lỗi thanh toán:", error);
      enqueueSnackbar('Thanh toán thất bại! Vui lòng thử lại.', { variant: 'error' });
    }
  };

  // Xử lý Xóa thanh toán
  const handleDeleteClick = (transaction) => {
    // Kiểm tra quyền 1 lần nữa ở hàm click cho chắc chắn
    if (userRole !== 'admin') {
      enqueueSnackbar('Bạn không có quyền xóa giao dịch!', { variant: 'error' });
      return;
    }
    setDeleteDialog({ open: true, item: transaction });
  };

  const handleConfirmDelete = async () => {
    const trans = deleteDialog.item;
    if (!trans) return;

    try {
      const invoiceRef = doc(db, "hoa-don", trans.invoiceId);
      const invoiceSnap = await getDoc(invoiceRef);
      
      if (!invoiceSnap.exists()) {
        enqueueSnackbar('Hóa đơn gốc không còn tồn tại!', { variant: 'error' });
        setDeleteDialog({ open: false, item: null });
        return;
      }

      const invoiceData = invoiceSnap.data();
      const batch = writeBatch(db);

      const actorInfo = {
        uid: user.uid,
        email: user.email,
        name: user.displayName || 'N/A'
      };

      const soTienBiHuy = Number(trans.soTien);
      const daThanhToanMoi = (invoiceData.daThanhToan || 0) - soTienBiHuy;
      const conLaiMoi = invoiceData.tongTien - daThanhToanMoi;

      let trangThaiMoi = "Chưa thanh toán";
      if (conLaiMoi <= 0) trangThaiMoi = "Đã thanh toán";
      else if (daThanhToanMoi > 0) trangThaiMoi = "Thanh toán một phần";

      batch.update(invoiceRef, {
        daThanhToan: daThanhToanMoi,
        conLai: conLaiMoi,
        trangThai: trangThaiMoi,
        updatedAt: new Date(),
        updatedBy: actorInfo
      });

      batch.delete(doc(db, "giao-dich", trans.id));

      await batch.commit();
      enqueueSnackbar('Đã xóa giao dịch và cập nhật lại công nợ!', { variant: 'success' });

    } catch (error) {
      console.error("Lỗi xóa giao dịch:", error);
      enqueueSnackbar('Xóa thất bại!', { variant: 'error' });
    } finally {
      setDeleteDialog({ open: false, item: null });
    }
  };

  const getRoomName = (phongId) => rooms.find(r => r.id === phongId)?.maPhong || '---';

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

  if (loadingData) return <Typography sx={{p:3}}>Đang tải dữ liệu giao dịch...</Typography>;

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
                {/* ĐÃ XÓA CỘT NGƯỜI TẠO */}
                <th>Thông tin GD</th> 
                <th>Ghi chú</th>
                <th style={{ textAlign: 'center', width: '100px' }}>Tùy chọn</th>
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
                  <td style={{ fontSize: '0.85rem' }}>{t.ngay ? dayjs(t.ngay).format('DD/MM/YYYY') : '---'}</td>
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
                        sx={{ color: '#1976d2', '&:hover': { backgroundColor: '#e3f2fd' } }}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    
                    {/* Nút Xóa - Chỉ hiển thị nếu là Admin */}
                    {userRole === 'admin' && (
                      <Tooltip title="Xóa giao dịch">
                        <IconButton
                          onClick={() => handleDeleteClick(t)}
                          size="small"
                          sx={{ color: '#d32f2f', '&:hover': { backgroundColor: '#ffebee' } }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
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

      {/* Dialog Xác nhận xóa */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, item: null })}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa giao dịch"
        content={`Bạn có chắc chắn muốn xóa giao dịch ${deleteDialog.item?.maHoaDon} (${formatVND(deleteDialog.item?.soTien)}) không? Hóa đơn sẽ được tính toán lại.`}
      />
    </div>
  );
}

export default ThanhToan;