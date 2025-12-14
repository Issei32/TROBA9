// src/pages/dashboard/KhachThue.jsx

import React, { useState, useMemo, useEffect } from "react";
import {
  Button, TextField, InputAdornment, Box, FormControl, InputLabel, Select, MenuItem,
  Card, CardContent, Avatar, Typography, Paper, Chip, ListItemIcon, ListItemText, TablePagination,
  Dialog, DialogTitle, DialogContent, DialogActions, Grid, IconButton
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import GroupIcon from '@mui/icons-material/Group';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CloseIcon from '@mui/icons-material/Close';

import TenantForm from "../../components/TenantForm";
import ActionMenu from "../../components/ActionMenu";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useSnackbar } from "notistack";
import { useDashboardData } from "../../layouts/MainLayout";
import { useAuth } from "../../hooks/useAuth"; 
import { addDoc, updateDoc, deleteDoc, doc, collection, getDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import dayjs from "dayjs";

// --- STAT CARD ---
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

// --- NEW COMPONENT: TENANT DETAIL MODAL ---
function TenantDetailModal({ open, onClose, tenant, onPreviewImage }) {
  if (!tenant) return null;

  // Helper để render 1 dòng thông tin (Label + Value)
  const DetailItem = ({ label, value }) => (
    <Box sx={{ mb: 2 }}>
      <Typography variant="caption" color="textSecondary" fontWeight="bold" display="block">
        {label}
      </Typography>
      <Typography variant="body1" fontWeight="500" sx={{ color: '#333' }}>
        {value || "---"}
      </Typography>
    </Box>
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        Hồ sơ khách thuê
        <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 3 }}>
        {/* Phần thông tin dạng lưới 2 cột */}
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', mb: 3 }}>
          <DetailItem label="Họ và tên" value={tenant.hoTen} />
          <DetailItem label="Trạng thái" value={tenant.trangThai} />
          
          <DetailItem label="Số điện thoại" value={tenant.soDienThoai} />
          <DetailItem label="Email" value={tenant.email} />
          
          <DetailItem label="CCCD" value={tenant.cccd} />
          <DetailItem label="Ngày sinh" value={tenant.ngaySinh ? dayjs(tenant.ngaySinh).format('DD/MM/YYYY') : '---'} />
          
          <DetailItem label="Giới tính" value={tenant.gioiTinh} />
          <DetailItem label="Nghề nghiệp" value={tenant.ngheNghiep} />
          
          <div style={{ gridColumn: 'span 2' }}>
             <DetailItem label="Quê quán" value={tenant.queQuan} />
          </div>
        </Box>

        {/* Phần ảnh CCCD */}
        <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2, borderTop: '1px dashed #ccc', pt: 2 }}>
          Ảnh CCCD
        </Typography>
        <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
          {/* Mặt trước */}
          <Box>
            <Typography variant="caption" display="block" sx={{ mb: 1, textAlign: 'center' }}>Mặt trước</Typography>
            <Box 
              onClick={() => tenant.cccdUrlFront && onPreviewImage(tenant.cccdUrlFront)}
              sx={{ 
                width: '200px', height: '130px', 
                bgcolor: '#f5f5f5', borderRadius: '8px', 
                border: '1px solid #ddd', overflow: 'hidden',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: tenant.cccdUrlFront ? 'pointer' : 'default',
                '&:hover': tenant.cccdUrlFront ? { opacity: 0.8 } : {}
              }}
            >
              {tenant.cccdUrlFront ? (
                <img src={tenant.cccdUrlFront} alt="CCCD Trước" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <Typography variant="caption" color="textSecondary">Chưa có ảnh</Typography>
              )}
            </Box>
          </Box>

          {/* Mặt sau */}
          <Box>
            <Typography variant="caption" display="block" sx={{ mb: 1, textAlign: 'center' }}>Mặt sau</Typography>
            <Box 
              onClick={() => tenant.cccdUrlBack && onPreviewImage(tenant.cccdUrlBack)}
              sx={{ 
                width: '200px', height: '130px', 
                bgcolor: '#f5f5f5', borderRadius: '8px', 
                border: '1px solid #ddd', overflow: 'hidden',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: tenant.cccdUrlBack ? 'pointer' : 'default',
                '&:hover': tenant.cccdUrlBack ? { opacity: 0.8 } : {}
              }}
            >
              {tenant.cccdUrlBack ? (
                <img src={tenant.cccdUrlBack} alt="CCCD Sau" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <Typography variant="caption" color="textSecondary">Chưa có ảnh</Typography>
              )}
            </Box>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2, borderTop: '1px solid #eee' }}>
        <Button onClick={onClose} variant="contained" sx={{ bgcolor: 'black', '&:hover': { bgcolor: '#333' } }}>
          Đóng
        </Button>
      </DialogActions>
    </Dialog>
  );
}
// --- MAIN COMPONENT: KHACH THUE PAGE ---
function KhachThue() {
  const { rooms, tenants, loading } = useDashboardData();
  const { user } = useAuth(); 
  const { enqueueSnackbar } = useSnackbar();
  
  // Pagination State
  const [page, setPage] = useState(0); 
  const [rowsPerPage, setRowsPerPage] = useState(10); 
  const handleChangePage = (event, newPage) => { setPage(newPage); }; 
  const handleChangeRowsPerPage = (event) => { setRowsPerPage(parseInt(event.target.value, 10)); setPage(0); }; 
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);
  const [tenantToEdit, setTenantToEdit] = useState(null);
  const [sortOrder, setSortOrder] = useState("phong");
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });
  const [userRole, setUserRole] = useState(null);

  // --- STATE CHO XEM CHI TIẾT ---
  const [tenantToView, setTenantToView] = useState(null); // Khách đang xem
  const [previewImage, setPreviewImage] = useState(null); // Ảnh đang xem full

  // --- 1. LẤY ROLE ---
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

  // --- HANDLERS ---
  const handleSubmitForm = async (tenantData) => {
    try {
      const actorInfo = { uid: user.uid, email: user.email, name: user.displayName || 'N/A' };
      if (tenantToEdit) {
        const tenantDocRef = doc(db, "nguoi-thue", tenantToEdit.id);
        await updateDoc(tenantDocRef, {
          ...tenantData,
          updatedAt: new Date(),
          updatedBy: actorInfo
        });
        enqueueSnackbar('Cập nhật thông tin khách thuê thành công!', { variant: 'success' });
        setTenantToEdit(null);
      } else {
        await addDoc(collection(db, "nguoi-thue"), {
          ...tenantData,
          createdAt: new Date(),
          createdBy: actorInfo
        });
        enqueueSnackbar('Thêm khách thuê mới thành công!', { variant: 'success' });
        setIsAddPopupOpen(false);
      }
    } catch (error) {
      console.error("Lỗi:", error);
      enqueueSnackbar('Lưu thất bại! Vui lòng thử lại.', { variant: 'error' });
    }
  };

  // Xử lý xóa khách thuê
  const handleDeleteTenant = (tenant) => {
    if (tenant.trangThai === "Đang thuê") {
      enqueueSnackbar('Khách đang thuê phòng. Vui lòng hủy hợp đồng trước khi xóa!', { variant: 'warning' });
      return;
    }
    setDeleteDialog({ open: true, item: tenant });
  };
  // Xác nhận xóa khách thuê
  const handleConfirmDelete = async () => {
    if (deleteDialog.item) {
      try {
        await deleteDoc(doc(db, "nguoi-thue", deleteDialog.item.id));
        enqueueSnackbar('Đã xóa khách thuê thành công!', { variant: 'success' });
      } catch (error) {
        console.error("Lỗi:", error);
        enqueueSnackbar('Xóa thất bại!', { variant: 'error' });
      } finally {
        setDeleteDialog({ open: false, item: null });
      }
    }
  };
  // Hủy xóa khách thuê
  const renderStatusTag = (status) => {
    let color = 'default';
    if (status === 'Đang thuê') color = 'success';
    else if (status === 'Chưa thuê') color = 'error';
    else if (status === 'Đã trả phòng') color = 'default';
    return <Chip label={status} color={color} size="small" variant="outlined" sx={{ fontWeight: 600 }} />;
  };
  // Lấy tên phòng từ phòngId
  const getRoomName = (tenant) => {
    if (tenant.trangThai !== "Đang thuê" || !tenant.phongId) return "---";
    const room = rooms.find((r) => r.id === tenant.phongId);
    return room ? <strong>{room.maPhong}</strong> : "...";
  };

  // --- LOGIC ---
  const sortedTenants = useMemo(() => {
    const sortableTenants = [...tenants];
    switch (sortOrder) {
      case "az": return sortableTenants.sort((a, b) => (a.hoTen || "").localeCompare(b.hoTen || ""));
      case "za": return sortableTenants.sort((a, b) => (b.hoTen || "").localeCompare(a.hoTen || ""));
      case "phong":
        return sortableTenants.sort((a, b) => {
          const roomA = getRoomName(a); const roomB = getRoomName(b);
          const valA = typeof roomA === 'string' ? roomA : 'zzz';
          const valB = typeof roomB === 'string' ? roomB : 'zzz';
          return valA.toString().localeCompare(valB.toString());
        });
      default: return sortableTenants;
    }
  }, [tenants, sortOrder, rooms]);

  const filteredTenants = sortedTenants.filter((tenant) => {
    const term = searchTerm.toLowerCase();
    return (
      tenant.hoTen?.toLowerCase().includes(term) ||
      tenant.soDienThoai?.toLowerCase().includes(term) ||
      tenant.cccd?.toLowerCase().includes(term) ||
      tenant.queQuan?.toLowerCase().includes(term)
    );
  });

  if (loading) return <h1>Đang tải dữ liệu...</h1>;

  return (
    <div style={{ padding: '16px', backgroundColor: '#f4f6f8', height: '100vh', display: 'flex', flexDirection: 'column', gap: '16px', overflow: 'hidden', boxSizing: 'border-box' }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
        <Typography variant="h5" fontWeight="bold" sx={{ color: '#1a1a1a', fontSize: '1.25rem' }}>Quản lý khách thuê</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setIsAddPopupOpen(true)} sx={{ fontWeight: "bold", backgroundColor: "black", "&:hover": { backgroundColor: "#333" }, textTransform: 'none', borderRadius: '8px' }}>
          Thêm khách thuê
        </Button>
      </Box>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', flexShrink: 0 }}>
        <StatCard title="Tổng khách thuê" value={tenants.length} icon={<GroupIcon />} color="#1890ff" />
        <StatCard title="Đang thuê" value={tenants.filter((t) => t.trangThai === "Đang thuê").length} icon={<HowToRegIcon />} color="#00ab55" />
        <StatCard title="Đã trả phòng" value={tenants.filter((t) => t.trangThai === "Đã trả phòng").length} icon={<PersonRemoveIcon />} color="#637381" />
        <StatCard title="Chưa thuê" value={tenants.filter((t) => t.trangThai === "Chưa thuê").length} icon={<PersonAddIcon />} color="#ff4842" />
      </div>

      <Paper sx={{ flex: 1, display: 'flex', flexDirection: 'column', borderRadius: '12px', boxShadow: '0px 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', p: 2 }}>
        <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
          <TextField fullWidth variant="outlined" placeholder="Tìm kiếm theo tên, SĐT, CCCD..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>) } }}
            size="small" sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
          />
          <FormControl sx={{ minWidth: 200 }} size="small">
            <InputLabel>Sắp xếp theo</InputLabel>
            <Select value={sortOrder} label="Sắp xếp theo" onChange={(e) => setSortOrder(e.target.value)} sx={{ borderRadius: '8px' }}>
              <MenuItem value="az">Tên (A-Z)</MenuItem>
              <MenuItem value="za">Tên (Z-A)</MenuItem>
              <MenuItem value="phong">Phòng</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
          <table className="styled-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: '#fff' }}>
              <tr>
                <th>Họ và tên</th>
                <th>Số điện thoại</th>
                <th>CCCD</th>
                <th>Giới tính</th>
                <th>Quê quán</th>
                <th>Trạng thái</th>
                <th>Phòng</th>
                <th>Tùy chọn</th>
              </tr>
            </thead>
            <tbody>
              {filteredTenants.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((tenant) => (
                <tr key={tenant.id}>
                  <td><strong>{tenant.hoTen}</strong></td>
                  <td>{tenant.soDienThoai || "---"}</td>
                  <td>{tenant.cccd || "---"}</td>
                  <td>{tenant.gioiTinh || "---"}</td>
                  <td>{tenant.queQuan || "---"}</td>
                  <td>{renderStatusTag(tenant.trangThai)}</td>
                  <td>{getRoomName(tenant)}</td>
                  <td>
                    <ActionMenu>
                      {/* === NÚT XEM CHI TIẾT SỬ DỤNG MODAL MỚI === */}
                      <MenuItem onClick={() => setTenantToView(tenant)}>
                        <ListItemIcon><VisibilityIcon fontSize="small" /></ListItemIcon>
                        <ListItemText>Xem chi tiết</ListItemText>
                      </MenuItem>
                      {/* ========================================= */}
                      
                      <MenuItem onClick={() => setTenantToEdit(tenant)}>
                        <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
                        <ListItemText>Chỉnh sửa</ListItemText>
                      </MenuItem>
                      {userRole === 'admin' && (
                        <MenuItem onClick={() => handleDeleteTenant(tenant)}>
                          <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
                          <ListItemText sx={{ color: 'error.main' }}>Xóa</ListItemText>
                        </MenuItem>
                      )}
                    </ActionMenu>
                  </td>
                </tr>
              ))}
              {filteredTenants.length === 0 && (<tr><td colSpan="8" style={{ padding: '20px', color: '#666' }}>Không tìm thấy khách thuê nào.</td></tr>)}
            </tbody>
          </table>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredTenants.length} 
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Số dòng:"
          />
        </Box>
      </Paper>

      {/* POPUPS FORM NHẬP LIỆU */}
      <TenantForm open={isAddPopupOpen} onClose={() => setIsAddPopupOpen(false)} onSubmit={handleSubmitForm} initialData={null} />
      {tenantToEdit && <TenantForm open={true} onClose={() => setTenantToEdit(null)} onSubmit={handleSubmitForm} initialData={tenantToEdit} />}
      
      {/* POPUP XEM CHI TIẾT (MỚI) */}
      {tenantToView && (
        <TenantDetailModal 
          open={true} 
          onClose={() => setTenantToView(null)} 
          tenant={tenantToView} 
          onPreviewImage={setPreviewImage} // Truyền hàm để mở full ảnh
        />
      )}

      {/* POPUP XEM FULL ẢNH */}
      <Dialog 
        open={!!previewImage} 
        onClose={() => setPreviewImage(null)} 
        maxWidth="lg"
        onClick={() => setPreviewImage(null)} // Click ra ngoài để đóng
      >
        <Box sx={{ position: 'relative', bgcolor: 'black', display: 'flex', justifyContent: 'center' }}>
          <img src={previewImage} alt="Full Preview" style={{ maxWidth: '100%', maxHeight: '90vh', objectFit: 'contain' }} />
          <IconButton 
            onClick={() => setPreviewImage(null)}
            sx={{ position: 'absolute', top: 10, right: 10, color: 'white', bgcolor: 'rgba(0,0,0,0.5)', '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' } }}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </Dialog>

      {/* CONFIRM DIALOG */}
      <ConfirmDialog open={deleteDialog.open} onClose={() => setDeleteDialog({ ...deleteDialog, open: false })} onConfirm={handleConfirmDelete} title="Xác nhận xóa khách thuê" content={`Bạn có chắc chắn muốn xóa khách thuê "${deleteDialog.item?.hoTen}" không?`} />
    </div>
  );
}

export default KhachThue;