// src/pages/dashboard/HoaDon.jsx
import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Button,
  TextField,
  InputAdornment,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Card,
  CardContent,
  Avatar,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  List,
  ListItem,
  ListItemText,
  Divider,
  ListItemIcon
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

// Components
import ActionMenu from "../../components/ActionMenu";
import PaymentModal from "../../components/PaymentModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useSnackbar } from "notistack";
import { useDashboardData } from "../../layouts/MainLayout";
import {
  collection,
  query,
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc,
  arrayUnion,
} from "firebase/firestore";
import { db } from "../../firebase/firebase";
import dayjs from "dayjs";

// STAT CARD COMPONENT
function StatCard({ title, value, icon, color }) {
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
        </Box>
      </CardContent>
    </Card>
  );
}

// Component Popup Danh sách khách thuê
function TenantListDialog({ open, onClose, invoiceCode, tenantsList }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #eee' }}>
        Danh sách người thuê - HĐơn {invoiceCode}
      </DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        <List>
          {tenantsList.map((tenant, index) => (
            <React.Fragment key={tenant.id}>
              <ListItem alignItems="flex-start">
                <ListItemText
                  primary={
                    <Typography variant="subtitle1" fontWeight="bold">
                      {tenant.hoTen}
                    </Typography>
                  }
                  secondary={
                    <React.Fragment>
                      <Typography component="span" variant="body2" color="text.primary" display="block">
                        SĐT: {tenant.soDienThoai || '---'}
                      </Typography>
                      <Typography component="span" variant="body2" color="text.secondary" display="block">
                        CCCD: {tenant.cccd || '---'}
                      </Typography>
                    </React.Fragment>
                  }
                />
              </ListItem>
              {index < tenantsList.length - 1 && <Divider component="li" />}
            </React.Fragment>
          ))}
          {tenantsList.length === 0 && (
            <Typography align="center" color="text.secondary" sx={{ py: 2 }}>
              Không có thông tin chi tiết.
            </Typography>
          )}
        </List>
      </DialogContent>
      <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #eee' }}>
        <Button onClick={onClose} variant="contained" sx={{ bgcolor: 'black', '&:hover': { bgcolor: '#333' } }}>
          Đóng
        </Button>
      </Box>
    </Dialog>
  );
}

const formatVND = (value) => (Number(value) || 0).toLocaleString("vi-VN") + " đ";

function HoaDon() {
  const { rooms, tenants, loading } = useDashboardData();
  const { enqueueSnackbar } = useSnackbar();

  const [invoices, setInvoices] = useState([]);
  const [loadingInvoices, setLoadingInvoices] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState("thang");

  const [invoiceToPay, setInvoiceToPay] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });
  const [tenantListDialog, setTenantListDialog] = useState({ open: false, invoiceCode: '', list: [] });

  // DATA FETCHING
  useEffect(() => {
    const q = query(collection(db, "hoa-don"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const invoicesList = [];
      querySnapshot.forEach((doc) => {
        invoicesList.push({ id: doc.id, ...doc.data() });
      });
      setInvoices(invoicesList);
      setLoadingInvoices(false);
    });
    return () => unsubscribe();
  }, []);

  // EVENT HANDLERS
  const handlePaymentSubmit = async (paymentData) => {
    if (!invoiceToPay) return;
    try {
      const tienTraLanNay = paymentData.soTienTra;
      const daThanhToanMoi = (invoiceToPay.daThanhToan || 0) + tienTraLanNay;
      const conLaiMoi = invoiceToPay.tongTien - daThanhToanMoi;

      let trangThaiMoi = "Chưa thanh toán";
      if (conLaiMoi <= 0) {
        trangThaiMoi = "Đã thanh toán";
      } else if (daThanhToanMoi > 0) {
        trangThaiMoi = "Thanh toán một phần";
      }

      const invoiceRef = doc(db, "hoa-don", invoiceToPay.id);
      await updateDoc(invoiceRef, {
        daThanhToan: daThanhToanMoi,
        conLai: conLaiMoi,
        trangThai: trangThaiMoi,
        lichSuThanhToan: arrayUnion({
          ngay: paymentData.ngayThanhToan,
          soTien: paymentData.soTienTra,
          hinhThuc: paymentData.hinhThuc,
          ghiChu: paymentData.ghiChu,
          anhBienLai: paymentData.anhBienLai || "",
          thoiGianTao: new Date(),
          thongTinChiTiet: paymentData.thongTinChiTiet || null,
        }),
      });

      enqueueSnackbar("Ghi nhận thanh toán thành công!", { variant: "success" });
      setInvoiceToPay(null);
    } catch (error) {
      console.error("Lỗi thanh toán:", error);
      enqueueSnackbar("Thanh toán thất bại! Vui lòng thử lại.", { variant: "error" });
    }
  };

  const handleDeleteInvoice = (invoice) => { setDeleteDialog({ open: true, item: invoice }); };

  const handleConfirmDelete = async () => {
    if (deleteDialog.item) {
      try {
        await deleteDoc(doc(db, "hoa-don", deleteDialog.item.id));
        enqueueSnackbar("Đã xóa hóa đơn thành công!", { variant: "success" });
      } catch (error) {
        console.error("Lỗi khi xóa hóa đơn: ", error);
        enqueueSnackbar("Xóa thất bại!", { variant: "error" });
      } finally {
        setDeleteDialog({ open: false, item: null });
      }
    }
  };

  // HELPERS
  const getRoomName = (phongId) => rooms.find((r) => r.id === phongId)?.maPhong || "---";

  const renderTenantCell = (invoice) => {
    const tenantIds = invoice.khachThueIds || [];
    if (tenantIds.length === 0) return "---";

    const tenantsInInvoice = tenantIds.map(id => tenants.find(t => t.id === id)).filter(Boolean);
    if (tenantsInInvoice.length === 0) return "---";

    let representative = null;
    if (invoice.nguoiDaiDienId) {
      representative = tenantsInInvoice.find(t => t.id === invoice.nguoiDaiDienId);
    }
    if (!representative) {
      representative = tenantsInInvoice[0];
    }

    const countOthers = tenantsInInvoice.length - 1;

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography variant="body2" fontWeight="bold">
          {representative?.hoTen || "Không rõ"}
          <Typography component="span" variant="caption" color="success.main" sx={{ fontWeight: 'bold' }}> (đại diện)</Typography>
        </Typography>
        {countOthers > 0 && (
          <Typography
            variant="caption"
            sx={{
              color: '#1976d2',
              cursor: 'pointer',
              textDecoration: 'underline',
              '&:hover': { color: '#115293' },
              mt: 0.5
            }}
            onClick={() => setTenantListDialog({
              open: true,
              invoiceCode: invoice.maHoaDon,
              list: tenantsInInvoice
            })}
          >
            +{countOthers} người ở cùng
          </Typography>
        )}
      </Box>
    );
  };

  const renderMeterReading = (invoice) => {
    return (
      <Box sx={{ 
        fontSize: "0.85rem", 
        color: '#555',
        display: 'flex',           // Căn giữa
        flexDirection: 'column', 
        alignItems: 'center',      // Căn giữa ngang
        justifyContent: 'center'   // Căn giữa dọc
      }}>
        <div style={{ marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <FlashOnIcon sx={{ fontSize: 16, color: '#f57c00' }} /> 
          <span>
            {invoice.chiSoDienDau} → <b>{invoice.chiSoDienCuoi}</b> ({invoice.soDienDaSuDung})
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <WaterDropIcon sx={{ fontSize: 16, color: '#0288d1' }} />
          <span>
            {invoice.chiSoNuocDau} → <b>{invoice.chiSoNuocCuoi}</b> ({invoice.soNuocDaSuDung})
          </span>
        </div>
      </Box>
    );
  };

  const renderStatusTag = (status) => {
    let color = 'default';
    if (status === 'Đã thanh toán') color = 'success';
    else if (status === 'Thanh toán một phần') color = 'warning';
    else if (status === 'Chưa thanh toán') color = 'error';
    return <Chip label={status} color={color} size="small" variant="outlined" sx={{ fontWeight: 600 }} />;
  };

  // LOGIC
  const sortedInvoices = useMemo(() => {
    const sortableInvoices = [...invoices];
    switch (sortOrder) {
      case "maHoaDon_az": return sortableInvoices.sort((a, b) => a.maHoaDon.localeCompare(b.maHoaDon));
      case "maHoaDon_za": return sortableInvoices.sort((a, b) => b.maHoaDon.localeCompare(a.maHoaDon));
      case "thang": return sortableInvoices.sort((a, b) => { if (a.nam !== b.nam) return b.nam - a.nam; return b.thang - a.thang });
      case "hanThanhToan": return sortableInvoices.sort((a, b) => dayjs(a.hanThanhToan).valueOf() - dayjs(b.hanThanhToan).valueOf());
      default: return sortableInvoices;
    }
  }, [invoices, sortOrder]);

  const filteredInvoices = sortedInvoices.filter((invoice) =>
    invoice.maHoaDon?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalInvoices = invoices.length;
  const unpaidInvoices = invoices.filter((inv) => inv.trangThai === "Chưa thanh toán");
  const overdueInvoices = unpaidInvoices.filter((inv) => dayjs().isAfter(dayjs(inv.hanThanhToan))).length;
  const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.daThanhToan || 0), 0);

  if (loading || loadingInvoices) return <h1>Đang tải dữ liệu...</h1>;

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
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
        <Typography variant="h5" fontWeight="bold" sx={{ color: '#1a1a1a', fontSize: '1.25rem' }}>
          Quản lý Hóa đơn
        </Typography>
        <Button
          component={Link}
          to="/dashboard/hoa-don/them-moi"
          variant="contained"
          startIcon={<AddIcon />}
          sx={{ fontWeight: "bold", backgroundColor: "black", "&:hover": { backgroundColor: "#333" }, textTransform: 'none', borderRadius: '8px' }}
        >
          Tạo hóa đơn
        </Button>
      </Box>

      {/* 2. STATS CARDS */}
      <div style={statsGridStyle}>
        <StatCard title="Tổng hóa đơn" value={totalInvoices} icon={<ReceiptIcon />} color="#1890ff" />
        <StatCard title="Chưa thanh toán" value={unpaidInvoices.length} icon={<PendingActionsIcon />} color="#ffc107" />
        <StatCard title="Quá hạn" value={overdueInvoices} icon={<ErrorIcon />} color="#ff4842" />
        <StatCard title="Doanh thu thực tế" value={formatVND(totalRevenue)} icon={<AttachMoneyIcon />} color="#00ab55" />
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
        <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
          <TextField
            fullWidth variant="outlined" placeholder="Tìm kiếm theo mã hóa đơn..."
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>),
              },
            }}
            size="small"
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
          />
          <FormControl sx={{ minWidth: 200 }} size="small">
            <InputLabel>Sắp xếp theo</InputLabel>
            <Select
              value={sortOrder}
              label="Sắp xếp theo"
              onChange={(e) => setSortOrder(e.target.value)}
              sx={{ borderRadius: '8px' }}
            >
              <MenuItem value="thang">Tháng (Mới nhất)</MenuItem>
              <MenuItem value="maHoaDon_az">Mã HĐ (A-Z)</MenuItem>
              <MenuItem value="maHoaDon_za">Mã HĐ (Z-A)</MenuItem>
              <MenuItem value="hanThanhToan">Hạn thanh toán</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {/* TABLE CONTENT */}
        <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
          <table className="styled-table" style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: '#fff' }}>
              <tr>
                <th style={{ whiteSpace: 'nowrap', width: '10%' }}>Mã HĐ</th>
                <th style={{ whiteSpace: 'nowrap', width: '5%' }}>Phòng</th>
                <th style={{ width: '15%' }}>Khách thuê</th>
                <th style={{ whiteSpace: 'nowrap', width: '8%' }}>Tháng</th>
                <th style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>Tổng tiền</th>
                <th style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>Đã trả</th>
                <th style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>Còn lại</th>
                {/* Đã thêm textAlign center */}
                <th style={{ minWidth: '140px', textAlign: 'center' }}>Điện / Nước</th>
                <th style={{ whiteSpace: 'nowrap' }}>Trạng thái</th>
                <th style={{ whiteSpace: 'nowrap' }}>Hạn TT</th>
                <th style={{ width: '50px' }}></th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td style={{ maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={inv.maHoaDon}>
                    <strong>{inv.maHoaDon}</strong>
                  </td>
                  <td>{getRoomName(inv.phongId)}</td>
                  <td>{renderTenantCell(inv)}</td>
                  <td>{inv.thang}/{inv.nam}</td>
                  <td style={{ fontWeight: 600, textAlign: 'center' }}>{formatVND(inv.tongTien)}</td>
                  <td style={{ color: 'green', textAlign: 'center' }}>{formatVND(inv.daThanhToan)}</td>
                  <td style={{ color: 'red', fontWeight: 600, textAlign: 'center' }}>{formatVND(inv.conLai)}</td>
                  <td>{renderMeterReading(inv)}</td>
                  <td>{renderStatusTag(inv.trangThai)}</td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>{dayjs(inv.hanThanhToan).format("DD/MM/YY")}</td>
                  <td>
                    {/* === SỬ DỤNG ACTION MENU MỚI === */}
                    <ActionMenu>
                      {/* Nút Thanh toán (Chỉ hiện nếu chưa thanh toán hết) */}
                      {inv.conLai > 0 && (
                        <MenuItem onClick={() => setInvoiceToPay(inv)}>
                          <ListItemIcon>
                            <PaymentIcon fontSize="small" color="success" />
                          </ListItemIcon>
                          <ListItemText sx={{ color: 'green' }}>Thanh toán</ListItemText>
                        </MenuItem>
                      )}

                      {/* Nút Xem hóa đơn (Mở tab mới) */}
                      <MenuItem component={Link} to={`/invoice/${inv.id}`} target="_blank">
                        <ListItemIcon>
                          <VisibilityIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText>Xem hóa đơn</ListItemText>
                      </MenuItem>

                      {/* Nút Xóa */}
                      <MenuItem onClick={() => handleDeleteInvoice(inv)}>
                        <ListItemIcon>
                          <DeleteIcon fontSize="small" color="error" />
                        </ListItemIcon>
                        <ListItemText sx={{ color: 'error.main' }}>Xóa</ListItemText>
                      </MenuItem>
                    </ActionMenu>
                    {/* =============================== */}
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr><td colSpan="11" style={{ textAlign: 'center', padding: '20px', color: '#666' }}>Không tìm thấy hóa đơn nào.</td></tr>
              )}
            </tbody>
          </table>
        </Box>
      </Paper>

      {/* POPUPS */}
      {invoiceToPay && (
        <PaymentModal
          open={true}
          onClose={() => setInvoiceToPay(null)}
          invoice={invoiceToPay}
          rooms={rooms}
          onSubmit={handlePaymentSubmit}
        />
      )}

      <TenantListDialog
        open={tenantListDialog.open}
        onClose={() => setTenantListDialog({ ...tenantListDialog, open: false })}
        invoiceCode={tenantListDialog.invoiceCode}
        tenantsList={tenantListDialog.list}
      />

      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ ...deleteDialog, open: false })}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa hóa đơn"
        content={`Bạn có chắc chắn muốn xóa Hóa đơn "${deleteDialog.item?.maHoaDon}" không?`}
      />
    </div>
  );
}

export default HoaDon;