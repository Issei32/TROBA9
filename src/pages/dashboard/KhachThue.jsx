// src/pages/dashboard/KhachThue.jsx

import React, { useState, useMemo, useEffect } from "react";
import {
  Button, TextField, InputAdornment, Box, FormControl, InputLabel, Select, MenuItem,
  Card, CardContent, Avatar, Typography, Paper, Chip, ListItemIcon, ListItemText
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

import TenantForm from "../../components/TenantForm";
import ActionMenu from "../../components/ActionMenu";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useSnackbar } from "notistack";
import { useDashboardData } from "../../layouts/MainLayout";
import { useAuth } from "../../hooks/useAuth"; // Import useAuth
import { addDoc, updateDoc, deleteDoc, doc, collection, getDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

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

function KhachThue() {
  const { rooms, tenants, loading } = useDashboardData();
  const { user } = useAuth(); // Lấy user
  const { enqueueSnackbar } = useSnackbar();

  const [searchTerm, setSearchTerm] = useState("");
  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);
  const [tenantToEdit, setTenantToEdit] = useState(null);
  const [sortOrder, setSortOrder] = useState("phong");
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });
  const [userRole, setUserRole] = useState(null);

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

  const handleDeleteTenant = (tenant) => {
    if (tenant.trangThai === "Đang thuê") {
      enqueueSnackbar('Khách đang thuê phòng. Vui lòng hủy hợp đồng trước khi xóa!', { variant: 'warning' });
      return;
    }
    setDeleteDialog({ open: true, item: tenant });
  };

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

  const renderStatusTag = (status) => {
    let color = 'default';
    if (status === 'Đang thuê') color = 'success';
    else if (status === 'Chưa thuê') color = 'error';
    else if (status === 'Đã trả phòng') color = 'default';
    return <Chip label={status} color={color} size="small" variant="outlined" sx={{ fontWeight: 600 }} />;
  };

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
              {filteredTenants.map((tenant) => (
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
                      <MenuItem onClick={() => alert(`Thông tin chi tiết: ${tenant.hoTen}\nSĐT: ${tenant.soDienThoai}`)}>
                        <ListItemIcon><VisibilityIcon fontSize="small" /></ListItemIcon>
                        <ListItemText>Xem chi tiết</ListItemText>
                      </MenuItem>
                      <MenuItem onClick={() => setTenantToEdit(tenant)}>
                        <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
                        <ListItemText>Chỉnh sửa</ListItemText>
                      </MenuItem>
                      {/* CHECK ROLE ADMIN MỚI ĐƯỢC XÓA */}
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
        </Box>
      </Paper>

      {/* POPUPS */}
      <TenantForm open={isAddPopupOpen} onClose={() => setIsAddPopupOpen(false)} onSubmit={handleSubmitForm} initialData={null} />
      {tenantToEdit && <TenantForm open={true} onClose={() => setTenantToEdit(null)} onSubmit={handleSubmitForm} initialData={tenantToEdit} />}
      <ConfirmDialog open={deleteDialog.open} onClose={() => setDeleteDialog({ ...deleteDialog, open: false })} onConfirm={handleConfirmDelete} title="Xác nhận xóa khách thuê" content={`Bạn có chắc chắn muốn xóa khách thuê "${deleteDialog.item?.hoTen}" không?`} />
    </div>
  );
}

export default KhachThue;