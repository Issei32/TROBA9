// src/pages/dashboard/QuanLyPhong.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button, Box, FormControl, InputLabel, Select, MenuItem, TextField, InputAdornment,
  Card, CardContent, Avatar, Typography, Paper, Chip,
  Dialog, DialogTitle, DialogContent, List, ListItem, ListItemText, Divider, TablePagination,
  ListItemIcon
} from '@mui/material';
// Icons
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DoNotDisturbIcon from '@mui/icons-material/DoNotDisturb';
import BuildIcon from '@mui/icons-material/Build';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
// Components
import RoomForm from '../../components/RoomForm';
import ActionMenu from '../../components/ActionMenu';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useSnackbar } from 'notistack';
import { useDashboardData } from '../../layouts/MainLayout';
import { useAuth } from '../../hooks/useAuth'; 
import { addDoc, updateDoc, deleteDoc, doc, collection, getDoc } from "firebase/firestore";
import { db } from '../../firebase/firebase';

// --- STAT CARD COMPONENT ---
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

// --- COMPONENT POPUP DANH SÁCH KHÁCH THUÊ ---
function TenantListDialog({ open, onClose, roomName, tenantsList }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #eee' }}>
        Danh sách người thuê - Phòng {roomName}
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
                        CCCD: {tenant.cccd || '---'} - Quê quán: {tenant.queQuan || '---'}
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

function QuanLyPhong() {
  const { rooms, tenants, loading } = useDashboardData();
  const { user } = useAuth(); // Lấy user
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [page, setPage] = useState(0); // Trang hiện tại
  const [rowsPerPage, setRowsPerPage] = useState(10); // Số dòng mỗi trang
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  }; // Xử lý thay đổi trang
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  }; // Xử lý thay đổi số dòng mỗi trang

  // --- STATE QUẢN LÝ ---
  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);
  const [roomToEdit, setRoomToEdit] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });
  const [tenantListDialog, setTenantListDialog] = useState({ open: false, roomName: '', list: [] });
  const [sortOrder, setSortOrder] = useState('az');
  const [searchTerm, setSearchTerm] = useState('');
  const [userRole, setUserRole] = useState(null); // Role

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

  // --- LOGIC XỬ LÝ ---
  const sortedRooms = useMemo(() => {
    const sortableRooms = [...rooms];
    switch (sortOrder) {
      case 'az': return sortableRooms.sort((a, b) => (a.maPhong || '').localeCompare(b.maPhong || ''));
      case 'za': return sortableRooms.sort((a, b) => (b.maPhong || '').localeCompare(a.maPhong || ''));
      case 'status': return sortableRooms.sort((a, b) => (a.trangThai || '').localeCompare(b.trangThai || ''));
      case 'createdAt_desc': default: return sortableRooms.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
  }, [rooms, sortOrder]);

  const filteredRooms = sortedRooms.filter(room =>
    room.maPhong?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmitForm = async (roomData) => {
    try {
      const actorInfo = { uid: user.uid, email: user.email, name: user.displayName || 'N/A' };
      
      if (roomToEdit) {
        const roomDocRef = doc(db, "phong-tro", roomToEdit.id);
        await updateDoc(roomDocRef, { 
          ...roomData,
          updatedAt: new Date(),
          updatedBy: actorInfo
        });
        enqueueSnackbar('Cập nhật phòng thành công!', { variant: 'success' });
        setRoomToEdit(null);
      } else {
        await addDoc(collection(db, "phong-tro"), {
          ...roomData,
          createdAt: new Date(),
          createdBy: actorInfo
        });
        enqueueSnackbar('Thêm phòng mới thành công!', { variant: 'success' });
        setIsAddPopupOpen(false);
      }
    } catch (error) {
      console.error("Lỗi:", error);
      enqueueSnackbar('Có lỗi xảy ra! Vui lòng thử lại.', { variant: 'error' });
    }
  };

  const handleDeleteRoom = (room) => {
    if (room.trangThai === "Đã thuê") {
      enqueueSnackbar('Không thể xóa phòng đang có người thuê!', { variant: 'warning' });
      return;
    }
    setDeleteDialog({ open: true, item: room });
  };

  const handleConfirmDelete = async () => {
    if (deleteDialog.item) {
      try {
        await deleteDoc(doc(db, "phong-tro", deleteDialog.item.id));
        enqueueSnackbar('Đã xóa phòng thành công!', { variant: 'success' });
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
    if (status === 'Trống') color = 'success';
    else if (status === 'Đã thuê') color = 'error';
    else if (status === 'Đang sửa chữa') color = 'warning';
    return <Chip label={status} color={color} size="small" variant="outlined" sx={{ fontWeight: 600 }} />;
  };

  const renderTenantCell = (room) => {
    if (room.trangThai !== "Đã thuê") return '---';
    const tenantsInRoom = tenants.filter(t => t.phongId === room.id);
    if (tenantsInRoom.length === 0) return '---';
    
    const representative = tenantsInRoom.find(t => t.id === room.nguoiThueId) || tenantsInRoom[0];
    const otherTenants = tenantsInRoom.filter(t => t.id !== representative.id);
    const countOthers = otherTenants.length;

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography variant="body2" fontWeight="bold">{representative.hoTen}</Typography>
        {countOthers > 0 && (
          <Typography variant="caption" sx={{ color: '#1976d2', cursor: 'pointer', textDecoration: 'underline', '&:hover': { color: '#115293' }, mt: 0.5 }}
            onClick={() => setTenantListDialog({ open: true, roomName: room.maPhong, list: tenantsInRoom })}
          >
            +{countOthers} người ở cùng
          </Typography>
        )}
      </Box>
    );
  };

  if (loading) return <h1>Đang tải dữ liệu...</h1>;

  return (
    <div style={{ padding: '16px', backgroundColor: '#f4f6f8', height: '100vh', display: 'flex', flexDirection: 'column', gap: '16px', overflow: 'hidden', boxSizing: 'border-box' }}>
      {/* HEADER */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <Typography variant="h5" fontWeight="bold" sx={{ color: '#1a1a1a', fontSize: '1.25rem' }}>Quản lý phòng</Typography>
        {userRole === 'admin' && (
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setIsAddPopupOpen(true)} sx={{ fontWeight: 'bold', backgroundColor: 'black', '&:hover': { backgroundColor: '#333' }, textTransform: 'none', borderRadius: '8px' }}>
          Thêm phòng mới
        </Button>
        )}
      </Box>

      {/* STATS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', flexShrink: 0 }}>
        <StatCard title="Tổng số phòng" value={rooms.length} icon={<MeetingRoomIcon />} color="#1890ff" />
        <StatCard title="Phòng còn trống" value={rooms.filter(r => r.trangThai === 'Trống').length} icon={<CheckCircleIcon />} color="#00ab55" />
        <StatCard title="Phòng đã thuê" value={rooms.filter(r => r.trangThai === 'Đã thuê').length} icon={<DoNotDisturbIcon />} color="#ff4842" />
        <StatCard title="Đang bảo trì" value={rooms.filter(r => r.trangThai === 'Đang sửa chữa').length} icon={<BuildIcon />} color="#ffc107" />
      </div>

      {/* TABLE */}
      <Paper sx={{ flex: 1, display: 'flex', flexDirection: 'column', borderRadius: '12px', boxShadow: '0px 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', p: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <TextField fullWidth variant="outlined" placeholder="Tìm kiếm theo mã phòng..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>) } }}
            size="small" sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
          />
          <FormControl sx={{ minWidth: 200 }} size="small">
            <InputLabel>Sắp xếp theo</InputLabel>
            <Select value={sortOrder} label="Sắp xếp theo" onChange={(e) => setSortOrder(e.target.value)} sx={{ borderRadius: '8px' }}>
              <MenuItem value="az">Tên A-Z</MenuItem>
              <MenuItem value="za">Tên Z-A</MenuItem>
              <MenuItem value="createdAt_desc">Mới nhất</MenuItem>
              <MenuItem value="status">Trạng thái</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
          <table className="styled-table" style={{ width: '100%' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
              <tr>
                <th>Mã phòng</th>
                <th>Diện tích</th>
                <th>Giá thuê</th>
                <th>Trạng thái</th>
                <th>Khách thuê</th>
                <th>Số người tối đa</th>
                <th>Tùy chọn</th>
              </tr>
            </thead>
            <tbody>
              {filteredRooms.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((room) => (
                <tr key={room.id}>
                  <td><strong>{room.maPhong}</strong></td>
                  <td>{room.dienTich ? `${room.dienTich} m²` : "---"}</td>
                  <td style={{ fontWeight: 600, color: '#2e7d32' }}>{(room.gia || 0).toLocaleString("vi-VN")} đ</td>
                  <td>{renderStatusTag(room.trangThai)}</td>
                  <td>{renderTenantCell(room)}</td>
                  <td>{room.soNguoiToiDa || "---"}</td>
                  <td>
                    <ActionMenu>
                      <MenuItem onClick={() => navigate(`/dashboard/phong/${room.id}`)}>
                        <ListItemIcon><VisibilityIcon fontSize="small" /></ListItemIcon>
                        <ListItemText>Xem chi tiết</ListItemText>
                      </MenuItem>
                      <MenuItem onClick={() => setRoomToEdit(room)}>
                        <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
                        <ListItemText>Chỉnh sửa</ListItemText>
                      </MenuItem>
                      {/* ROLE CHECK: Chỉ admin mới thấy nút xóa */}
                      {userRole === 'admin' && (
                        <MenuItem onClick={() => handleDeleteRoom(room)}>
                          <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
                          <ListItemText sx={{ color: 'error.main' }}>Xóa</ListItemText>
                        </MenuItem>
                      )}
                    </ActionMenu>
                  </td>
                </tr>
              ))}
              {filteredRooms.length === 0 && (<tr><td colSpan="7" style={{ padding: '20px', color: '#666' }}>Không tìm thấy phòng nào.</td></tr>)}
            </tbody>
          </table>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredRooms.length} // Tổng số dòng (sau khi lọc tìm kiếm)
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Số dòng:"
          />
        </Box>
      </Paper>

      {/* POPUPS */}
      <RoomForm open={isAddPopupOpen} onClose={() => setIsAddPopupOpen(false)} onSubmit={handleSubmitForm} initialData={null} />
      {roomToEdit && <RoomForm open={true} onClose={() => setRoomToEdit(null)} onSubmit={handleSubmitForm} initialData={roomToEdit} />}
      <TenantListDialog open={tenantListDialog.open} onClose={() => setTenantListDialog({ ...tenantListDialog, open: false })} roomName={tenantListDialog.roomName} tenantsList={tenantListDialog.list} />
      <ConfirmDialog open={deleteDialog.open} onClose={() => setDeleteDialog({ ...deleteDialog, open: false })} onConfirm={handleConfirmDelete} title="Xác nhận xóa phòng" content={`Bạn có chắc chắn muốn xóa phòng "${deleteDialog.item?.maPhong}" không?`} />
    </div>
  );
}

export default QuanLyPhong;