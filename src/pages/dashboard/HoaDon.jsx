// src/pages/dashboard/HoaDon.jsx
import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Button, TextField, InputAdornment, Box, FormControl, InputLabel, Select, MenuItem,
  Typography, Card, CardContent, Avatar, Paper, Chip, Dialog, DialogTitle, DialogContent, List, ListItem, ListItemText, Divider, ListItemIcon
} from "@mui/material";
// Icons
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import ReceiptIcon from '@mui/icons-material/Receipt';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import ErrorIcon from '@mui/icons-material/Error';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import PaymentIcon from '@mui/icons-material/Payment';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import RefreshIcon from '@mui/icons-material/Refresh';
import Tooltip from '@mui/material/Tooltip';
// Components & Hooks
import ActionMenu from "../../components/ActionMenu";
import PaymentModal from "../../components/PaymentModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useSnackbar } from "notistack";
import { useDashboardData } from "../../layouts/MainLayout";
import { useAuth } from "../../hooks/useAuth";

// Firebase Imports (QUAN TRỌNG: Thêm writeBatch)
import { 
  collection, query, getDocs, deleteDoc, doc, 
  writeBatch, 
  orderBy, limit, startAfter, where,
  getCountFromServer, getAggregateFromServer, sum, getDoc 
} from "firebase/firestore";
import { db } from "../../firebase/firebase";
import dayjs from "dayjs";

// --- COMPONENT CON: THẺ THỐNG KÊ ---
function StatCard({ title, value, icon, color }) {
  return (
    <Card sx={{ height: '100%', borderRadius: '12px', boxShadow: '0px 2px 10px rgba(0,0,0,0.05)' }}>
      <CardContent sx={{ display: 'flex', alignItems: 'center', p: 2, '&:last-child': { pb: 2 } }}>
        <Avatar variant="rounded" sx={{ bgcolor: `${color}15`, color: color, width: 48, height: 48, mr: 2 }}>{icon}</Avatar>
        <Box>
          <Typography variant="body2" color="text.secondary" fontWeight={500} fontSize="0.85rem">{title}</Typography>
          <Typography variant="h6" fontWeight={700} sx={{ my: 0 }}>{value}</Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

// --- COMPONENT CON: POPUP DANH SÁCH KHÁCH ---
function TenantListDialog({ open, onClose, invoiceCode, tenantsList }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #eee' }}>Danh sách người thuê - HĐơn {invoiceCode}</DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        <List>
          {tenantsList.map((tenant, index) => (
            <React.Fragment key={tenant.id}>
              <ListItem alignItems="flex-start">
                <ListItemText
                  primary={<Typography variant="subtitle1" fontWeight="bold">{tenant.hoTen}</Typography>}
                  secondary={
                    <React.Fragment>
                      <Typography component="span" variant="body2" color="text.primary" display="block">SĐT: {tenant.soDienThoai || '---'}</Typography>
                      <Typography component="span" variant="body2" color="text.secondary" display="block">CCCD: {tenant.cccd || '---'}</Typography>
                    </React.Fragment>
                  }
                />
              </ListItem>
              {index < tenantsList.length - 1 && <Divider component="li" />}
            </React.Fragment>
          ))}
          {tenantsList.length === 0 && <Typography align="center" color="text.secondary" sx={{ py: 2 }}>Không có thông tin chi tiết.</Typography>}
        </List>
      </DialogContent>
      <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #eee' }}>
        <Button onClick={onClose} variant="contained" sx={{ bgcolor: 'black', '&:hover': { bgcolor: '#333' } }}>Đóng</Button>
      </Box>
    </Dialog>
  );
}

const formatVND = (value) => (Number(value) || 0).toLocaleString("vi-VN") + " đ";

// --- COMPONENT CHÍNH: QUẢN LÝ HÓA ĐƠN ---
function HoaDon() {
  const { rooms, tenants } = useDashboardData(); 
  const { user } = useAuth();
  const { enqueueSnackbar } = useSnackbar();

  // --- STATE DỮ LIỆU ---
  const [invoices, setInvoices] = useState([]);
  const [loadingInvoices, setLoadingInvoices] = useState(true);
  
  const [lastDoc, setLastDoc] = useState(null); 
  const PAGE_SIZE = 10;

  const [globalStats, setGlobalStats] = useState({
    total: 0,
    unpaid: 0,
    revenue: 0,
    overdue: 0 
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [isSearching, setIsSearching] = useState(false); 
  const [sortOrder, setSortOrder] = useState("createdAt_desc"); 

  const [invoiceToPay, setInvoiceToPay] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });
  const [tenantListDialog, setTenantListDialog] = useState({ open: false, invoiceCode: '', list: [] });
  const [userRole, setUserRole] = useState(null);

  // --- 1. KIỂM TRA QUYỀN ADMIN ---
  useEffect(() => {
    const fetchRole = async () => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) setUserRole(userDoc.data().role || 'staff');
        } catch (error) { console.error(error); }
      }
    };
    fetchRole();
  }, [user]);

  // --- 2. LOGIC TÍNH TOÁN THỐNG KÊ (AGGREGATION) ---
  const fetchGlobalStats = async () => {
    try {
      const coll = collection(db, "hoa-don");
      const [snapTotal, snapUnpaid, snapRevenue] = await Promise.all([
        getCountFromServer(coll),
        getCountFromServer(query(coll, where("trangThai", "==", "Chưa thanh toán"))),
        getAggregateFromServer(coll, { revenue: sum('daThanhToan') })
      ]);

      setGlobalStats({
        total: snapTotal.data().count,
        unpaid: snapUnpaid.data().count,
        revenue: snapRevenue.data().revenue,
        overdue: 0 
      });
    } catch (error) {
      console.error("Lỗi tính thống kê:", error);
    }
  };

  // --- 3. LOGIC FETCH DỮ LIỆU (PHÂN TRANG) ---
  const getSortConfig = () => {
    switch (sortOrder) {
      case "maHoaDon_az": return { field: "maHoaDon", dir: "asc" };
      case "maHoaDon_za": return { field: "maHoaDon", dir: "desc" };
      case "thang": return { field: "thang", dir: "desc" };
      case "createdAt_desc": default: return { field: "createdAt", dir: "desc" };
    }
  };

  const fetchFirstPage = useCallback(async () => {
    setLoadingInvoices(true);
    try {
      let q;
      if (searchTerm.trim()) {
        setIsSearching(true);
        q = query(
          collection(db, "hoa-don"),
          where("maHoaDon", ">=", searchTerm),
          where("maHoaDon", "<=", searchTerm + '\uf8ff'),
          limit(PAGE_SIZE)
        );
      } else {
        setIsSearching(false);
        const { field, dir } = getSortConfig();
        q = query(
          collection(db, "hoa-don"),
          orderBy(field, dir),
          limit(PAGE_SIZE)
        );
      }

      const snapshot = await getDocs(q);
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setInvoices(list);
      
      if (snapshot.docs.length > 0) {
        setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
      } else {
        setLastDoc(null);
      }

    } catch (error) {
      console.error("Lỗi tải dữ liệu:", error);
      enqueueSnackbar("Không tải được dữ liệu. Vui lòng thử lại.", { variant: "error" });
    } finally {
      setLoadingInvoices(false);
    }
  }, [sortOrder, searchTerm]);

  const fetchNextPage = async () => {
    if (!lastDoc) return;
    setLoadingInvoices(true);
    try {
      const { field, dir } = getSortConfig();
      const q = query(
        collection(db, "hoa-don"),
        orderBy(field, dir),
        startAfter(lastDoc), 
        limit(PAGE_SIZE)
      );
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setInvoices(list); 
        setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
      }
    } catch (error) {
      console.error(error);
    }
    setLoadingInvoices(false);
  };

  const handleResetFilter = () => { //
    setSearchTerm("");
    setSortOrder("createdAt_desc");
  };

  useEffect(() => {
    fetchFirstPage();
    if (!searchTerm) fetchGlobalStats();
  }, [fetchFirstPage]);


  // --- 4. CÁC HÀM XỬ LÝ SỰ KIỆN (THANH TOÁN, XÓA) ---
  
  // === SỬA LOGIC THANH TOÁN (Server-side 2.0) ===
  const handlePaymentSubmit = async (paymentData) => {
    if (!invoiceToPay) return;
    try {
      const actorInfo = { uid: user.uid, email: user.email, name: user.displayName || 'N/A' };
      const tienTraLanNay = Number(paymentData.soTienTra);
      const daThanhToanMoi = (invoiceToPay.daThanhToan || 0) + tienTraLanNay;
      const conLaiMoi = invoiceToPay.tongTien - daThanhToanMoi;
      let trangThaiMoi = "Chưa thanh toán";
      if (conLaiMoi <= 0) trangThaiMoi = "Đã thanh toán";
      else if (daThanhToanMoi > 0) trangThaiMoi = "Thanh toán một phần";

      // Sử dụng Batch Write để đảm bảo đồng bộ
      const batch = writeBatch(db);

      // 1. Cập nhật Hóa đơn (Chỉ update số tiền và trạng thái, KHÔNG arrayUnion)
      const invoiceRef = doc(db, "hoa-don", invoiceToPay.id);
      batch.update(invoiceRef, {
        daThanhToan: daThanhToanMoi,
        conLai: conLaiMoi,
        trangThai: trangThaiMoi,
        updatedAt: new Date(),
        updatedBy: actorInfo
      });

      // 2. Tạo Giao dịch mới trong collection "giao-dich"
      const newTransactionRef = doc(collection(db, "giao-dich"));
      const transactionData = {
        invoiceId: invoiceToPay.id,
        maHoaDon: invoiceToPay.maHoaDon,
        phongId: invoiceToPay.phongId,
        ngay: paymentData.ngayThanhToan,
        soTien: tienTraLanNay,
        hinhThuc: paymentData.hinhThuc,
        ghiChu: paymentData.ghiChu,
        anhBienLai: paymentData.anhBienLai || "",
        thongTinChiTiet: paymentData.thongTinChiTiet || null,
        thoiGianTao: new Date(),
        createdAt: new Date(),
        createdBy: actorInfo
      };
      
      batch.set(newTransactionRef, transactionData);

      // 3. Commit Batch
      await batch.commit();

      enqueueSnackbar("Ghi nhận thanh toán thành công!", { variant: "success" });
      setInvoiceToPay(null);
      
      // Refresh dữ liệu và thống kê
      fetchFirstPage(); 
      fetchGlobalStats(); 

    } catch (error) {
      console.error("Lỗi thanh toán:", error);
      enqueueSnackbar("Thanh toán thất bại! Vui lòng thử lại.", { variant: "error" });
    }
  };

  const handleDeleteInvoice = (invoice) => { setDeleteDialog({ open: true, item: invoice }); };

  const handleConfirmDelete = async () => {
    if (deleteDialog.item) {
      try {
        const batch = writeBatch(db);
        
        // 1. Xóa hóa đơn
        const invoiceRef = doc(db, "hoa-don", deleteDialog.item.id);
        batch.delete(invoiceRef);

        // 2. (Tùy chọn) Xóa luôn các giao dịch liên quan đến hóa đơn này?
        // Nếu cần, bạn phải query collection "giao-dich" where invoiceId == id rồi xóa từng cái
        // Ở đây tạm thời chỉ xóa hóa đơn.

        await batch.commit();
        enqueueSnackbar("Đã xóa hóa đơn thành công!", { variant: "success" });
        
        // Refresh dữ liệu
        fetchFirstPage();
        fetchGlobalStats(); 

      } catch (error) {
        console.error("Lỗi khi xóa hóa đơn: ", error);
        enqueueSnackbar("Xóa thất bại!", { variant: "error" });
      } finally {
        setDeleteDialog({ open: false, item: null });
      }
    }
  };

  // --- HELPERS UI ---
  const getRoomName = (phongId) => rooms.find((r) => r.id === phongId)?.maPhong || "---"; // Lấy mã phòng từ ID
  // Hiển thị tên khách thuê trong hóa đơn
  const renderTenantCell = (invoice) => {
    const tenantIds = invoice.khachThueIds || [];
    if (tenantIds.length === 0) return "---";
    const tenantsInInvoice = tenantIds.map(id => tenants.find(t => t.id === id)).filter(Boolean);
    
    let representative = invoice.nguoiDaiDienId ? tenantsInInvoice.find(t => t.id === invoice.nguoiDaiDienId) : null;
    if (!representative && tenantsInInvoice.length > 0) representative = tenantsInInvoice[0];
    const countOthers = Math.max(0, tenantsInInvoice.length - 1);

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography variant="body2" fontWeight="bold">{representative?.hoTen || "Không rõ"}</Typography>
        {countOthers > 0 && (
          <Typography variant="caption" sx={{ color: '#1976d2', cursor: 'pointer', textDecoration: 'underline', '&:hover': { color: '#115293' }, mt: 0.5 }}
            onClick={() => setTenantListDialog({ open: true, invoiceCode: invoice.maHoaDon, list: tenantsInInvoice })}
          >
            +{countOthers} người ở cùng
          </Typography>
        )}
      </Box>
    );
  };

  // --- HELPERS UI: HIỂN THỊ CHỈ SỐ ĐIỆN NƯỚC ---
  const renderMeterReading = (invoice) => (
    <Box sx={{ fontSize: "0.85rem", color: '#555', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
        <FlashOnIcon sx={{ fontSize: 16, color: '#f57c00' }} />
        <span>{invoice.chiSoDienDau} → <b>{invoice.chiSoDienCuoi}</b> ({invoice.soDienDaSuDung})</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <WaterDropIcon sx={{ fontSize: 16, color: '#0288d1' }} />
        <span>{invoice.chiSoNuocDau} → <b>{invoice.chiSoNuocCuoi}</b> ({invoice.soNuocDaSuDung})</span>
      </div>
    </Box>
  );

  // --- HELPERS UI: HIỂN THỊ TAG TRẠNG THÁI ---
  const renderStatusTag = (status) => {
    let color = 'default';
    if (status === 'Đã thanh toán') color = 'success';
    else if (status === 'Thanh toán một phần') color = 'warning';
    else if (status === 'Chưa thanh toán') color = 'error';
    return <Chip label={status} color={color} size="small" variant="outlined" sx={{ fontWeight: 600 }} />;
  };

  // --- RENDER GIAO DIỆN ---
  return (
    <div style={{ padding: '16px', backgroundColor: '#f4f6f8', height: '100vh', display: 'flex', flexDirection: 'column', gap: '16px', overflow: 'hidden', boxSizing: 'border-box' }}>
      {/* 1. HEADER */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
        <Typography variant="h5" fontWeight="bold" sx={{ color: '#1a1a1a', fontSize: '1.25rem' }}>Quản lý Hóa đơn</Typography>
        <Button component={Link} to="/dashboard/hoa-don/them-moi" variant="contained" startIcon={<AddIcon />} sx={{ fontWeight: "bold", backgroundColor: "black", "&:hover": { backgroundColor: "#333" }, textTransform: 'none', borderRadius: '8px' }}>
          Tạo hóa đơn
        </Button>
      </Box>

      {/* 2. STATS CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', flexShrink: 0 }}>
        <StatCard title="Tổng hóa đơn" value={globalStats.total} icon={<ReceiptIcon />} color="#1890ff" />
        <StatCard title="Chưa thanh toán" value={globalStats.unpaid} icon={<PendingActionsIcon />} color="#ffc107" />
        <StatCard title="Quá hạn" value={globalStats.overdue} icon={<ErrorIcon />} color="#ff4842" /> 
        <StatCard title="Doanh thu thực tế" value={formatVND(globalStats.revenue)} icon={<AttachMoneyIcon />} color="#00ab55" />
      </div>

      {/* 3. TABLE & FILTERS */}
      <Paper sx={{ flex: 1, display: 'flex', flexDirection: 'column', borderRadius: '12px', boxShadow: '0px 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', p: 2 }}>
        {/* Filter Bar */}
        <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: 'wrap' }}>
          <TextField 
            fullWidth 
            variant="outlined" 
            placeholder="Tìm kiếm theo Mã Hóa Đơn..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => { if(e.key === 'Enter') fetchFirstPage(); }} 
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>) } }}
            size="small" 
            sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
            helperText={isSearching ? "Đang tìm kiếm theo Mã Hóa đơn" : ""}
          />
          
          <FormControl sx={{ minWidth: 200 }} size="small">
            <InputLabel>Sắp xếp theo</InputLabel>
            <Select 
              value={sortOrder} 
              label="Sắp xếp theo" 
              onChange={(e) => setSortOrder(e.target.value)} 
              disabled={isSearching} 
              sx={{ borderRadius: '8px' }}
            >
              <MenuItem value="createdAt_desc">Mới nhất</MenuItem> 
              <MenuItem value="thang">Tháng (Giảm dần)</MenuItem>  
              <MenuItem value="maHoaDon_az">Mã Hóa đơn (A-Z)</MenuItem> 
              <MenuItem value="maHoaDon_za">Mã Hóa đơn (Z-A)</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {/* Table Content */}
        <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
          {loadingInvoices ? (
             <Typography sx={{ p: 4, textAlign: 'center', color: '#666' }}>Đang tải dữ liệu...</Typography>
          ) : (
            <table className="styled-table" style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto' }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: '#fff' }}>
                <tr>
                  {/* Chỉnh sửa chiều rộng cột để tránh hiển thị dấu ... */}
                  <th style={{ whiteSpace: 'nowrap' }}>Mã Hóa đơn</th>
                  <th style={{ whiteSpace: 'nowrap', width: '5%' }}>Phòng</th>
                  <th style={{ width: '15%' }}>Khách thuê</th>
                  <th style={{ whiteSpace: 'nowrap', width: '8%' }}>Tháng</th>
                  <th style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>Tổng tiền</th>
                  <th style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>Đã trả</th>
                  <th style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>Còn lại</th>
                  <th style={{ minWidth: '140px', textAlign: 'center' }}>Điện / Nước</th>
                  <th style={{ whiteSpace: 'nowrap' }}>Trạng thái</th>
                  <th style={{ whiteSpace: 'nowrap' }}>Hạn TT</th>
                  <th style={{ width: '50px' }}></th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td style={{ whiteSpace: 'nowrap' }}><strong>{inv.maHoaDon}</strong></td>
                    <td>{getRoomName(inv.phongId)}</td>
                    <td>{renderTenantCell(inv)}</td>
                    <td>{inv.thang}/{inv.nam}</td>
                    <td style={{ fontWeight: 600, textAlign: 'center' }}>{formatVND(inv.tongTien)}</td>
                    <td style={{ color: 'green', textAlign: 'center' }}>{formatVND(inv.daThanhToan)}</td>
                    <td style={{ color: 'red', fontWeight: 600, textAlign: 'center' }}>{formatVND(inv.conLai)}</td>
                    <td>{renderMeterReading(inv)}</td>
                    <td>{renderStatusTag(inv.trangThai)}</td>
                    <td>{inv.hanThanhToan ? dayjs(inv.hanThanhToan).format('DD/MM') : '---'}</td>
                    <td>
                      <ActionMenu>
                        {inv.conLai > 0 && (
                          <MenuItem onClick={() => setInvoiceToPay(inv)}>
                            <ListItemIcon><PaymentIcon fontSize="small" color="success" /></ListItemIcon>
                            <ListItemText sx={{ color: 'green' }}>Thanh toán</ListItemText>
                          </MenuItem>
                        )}
                        <MenuItem component={Link} to={`/invoice/${inv.id}`} target="_blank">
                          <ListItemIcon><VisibilityIcon fontSize="small" /></ListItemIcon>
                          <ListItemText>Xem hóa đơn</ListItemText>
                        </MenuItem>
                        {userRole === 'admin' && (
                          <MenuItem onClick={() => handleDeleteInvoice(inv)}>
                            <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
                            <ListItemText sx={{ color: 'error.main' }}>Xóa</ListItemText>
                          </MenuItem>
                        )}
                      </ActionMenu>
                    </td>
                  </tr>
                ))}
                {invoices.length === 0 && (<tr><td colSpan="11" style={{ textAlign: 'center', padding: '20px', color: '#666' }}>Không tìm thấy hóa đơn nào.</td></tr>)}
              </tbody>
            </table>
          )}
        </Box>

        {/* 4. THANH PHÂN TRANG (PAGINATION CONTROLS) - ĐÃ LÀM ĐẸP */}
      <Box sx={{ 
          p: 2, 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          borderTop: '1px solid #eee',
          bgcolor: '#fcfcfc' 
        }}>
          
          <Typography variant="caption" color="textSecondary" sx={{ fontStyle: 'italic' }}>
            Hiển thị {PAGE_SIZE} bản ghi mỗi trang
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            
            {/* Nút Về trang đầu */}
            <Tooltip title="Quay lại trang đầu (Làm mới)">
              <span> 
                <Button 
                  variant="outlined" 
                  onClick={handleResetFilter} 
                  disabled={loadingInvoices}
                  size="small"
                  startIcon={<RefreshIcon />}
                  sx={{ 
                    borderRadius: '8px',
                    textTransform: 'none',
                    borderColor: '#ddd',
                    color: '#555',
                    '&:hover': { borderColor: '#aaa', bgcolor: '#f5f5f5' }
                  }}
                >
                  Trang đầu
                </Button>
              </span>
            </Tooltip>

            {/* Nút Trang sau */}
            <Tooltip title="Tải trang tiếp theo">
              <span>
                <Button 
                  variant="contained" 
                  onClick={fetchNextPage} 
                  disabled={loadingInvoices || invoices.length < PAGE_SIZE || isSearching}
                  size="small"
                  endIcon={<ChevronRightIcon />}
                  sx={{ 
                    borderRadius: '8px',
                    textTransform: 'none',
                    bgcolor: 'black', 
                    '&:hover': { bgcolor: '#333' },
                    boxShadow: 'none'
                  }}
                >
                  Trang sau
                </Button>
              </span>
            </Tooltip>

          </Box>
      </Box>
    </Paper>

      {/* POPUPS */}
      {invoiceToPay && (
        <PaymentModal open={true} onClose={() => setInvoiceToPay(null)} invoice={invoiceToPay} rooms={rooms} onSubmit={handlePaymentSubmit} />
      )}
      <TenantListDialog open={tenantListDialog.open} onClose={() => setTenantListDialog({ ...tenantListDialog, open: false })} invoiceCode={tenantListDialog.invoiceCode} tenantsList={tenantListDialog.list} />
      <ConfirmDialog open={deleteDialog.open} onClose={() => setDeleteDialog({ ...deleteDialog, open: false })} onConfirm={handleConfirmDelete} title="Xác nhận xóa hóa đơn" content={`Bạn có chắc chắn muốn xóa Hóa đơn "${deleteDialog.item?.maHoaDon}" không?`} />
    </div>
  );
}

export default HoaDon;