import { useState, useEffect, useMemo } from 'react';
import {
  Button, TextField, InputAdornment, Box, Menu, MenuItem, Chip,
  Card, CardContent, Avatar, Typography, Paper, ListItemIcon, ListItemText, TablePagination
} from '@mui/material';

// Icons
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import NewReleasesIcon from '@mui/icons-material/NewReleases';
import BuildIcon from '@mui/icons-material/Build';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

// Components
import { useDashboardData } from '../../layouts/MainLayout';
import { useAuth } from '../../hooks/useAuth'; // Import useAuth
import ActionMenu from '../../components/ActionMenu';
import IncidentForm from '../../components/IncidentForm';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useSnackbar } from 'notistack';
import {
  collection, query, onSnapshot,
  addDoc, updateDoc, deleteDoc, doc, orderBy, getDoc
} from "firebase/firestore";
import { db } from '../../firebase/firebase';
import dayjs from 'dayjs';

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

function SuCo() {
  const { rooms, contracts, tenants } = useDashboardData();
  const { user } = useAuth(); // Lấy user hiện tại
  const { enqueueSnackbar } = useSnackbar(); // Thông báo

  // Pagination State
  const [page, setPage] = useState(0); // Trang hiện tại
  const [rowsPerPage, setRowsPerPage] = useState(10); // Số dòng mỗi trang
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  }; // Xử lý thay đổi trang
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  }; // Xử lý thay đổi số dòng mỗi trang
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [userRole, setUserRole] = useState(null); // State lưu vai trò

  // State Form & Dialogs
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [incidentToEdit, setIncidentToEdit] = useState(null);
  const [isViewMode, setIsViewMode] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });

  // State Menu Status
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedIncidentForStatus, setSelectedIncidentForStatus] = useState(null);

  // --- 1. FETCH USER ROLE ---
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

  // --- 2. DATA FETCHING ---
  useEffect(() => {
    const q = query(collection(db, "su-co"), orderBy("createdAt", "desc")); // Sắp xếp theo ngày tạo
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id, 
          ...data,
          // Xử lý an toàn cho ngày tháng
          ngayBaoCao: data.ngayBaoCao?.toDate ? data.ngayBaoCao.toDate() : new Date(data.ngayBaoCao),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : null
        };
      });
      setIncidents(list);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // --- 3. HANDLERS ---
  
  const handleOpenAdd = () => { 
    setIncidentToEdit(null); 
    setIsViewMode(false); 
    setIsFormOpen(true); 
  };
  
  const handleEditClick = (item) => { 
    setIncidentToEdit(item); 
    setIsViewMode(false); 
    setIsFormOpen(true); 
  };
  
  const handleViewClick = (item) => { 
    setIncidentToEdit(item); 
    setIsViewMode(true); 
    setIsFormOpen(true); 
  };
  
  const handleCloseForm = () => { 
    setIsFormOpen(false); 
    setIncidentToEdit(null); 
    setIsViewMode(false); 
  };

  // LOGIC LƯU TRỮ (BAO GỒM AUDIT LOG)
  const handleFormSubmit = async (data) => {
    try {
      // Thông tin người thực hiện
      const actorInfo = {
        uid: user.uid,
        email: user.email,
        name: user.displayName || 'N/A'
      };

      if (incidentToEdit) {
        // --- CẬP NHẬT ---
        await updateDoc(doc(db, "su-co", incidentToEdit.id), {
          ...data,
          updatedAt: new Date(),
          updatedBy: actorInfo
        });
        enqueueSnackbar('Cập nhật sự cố thành công!', { variant: 'success' });
        setIncidentToEdit(null);
      } else {
        // --- THÊM MỚI ---
        await addDoc(collection(db, "su-co"), {
          ...data,
          ngayBaoCao: new Date(), // Ngày báo cáo sự cố (nghiệp vụ)
          trangThai: 'Mới',
          createdAt: new Date(),  // Ngày tạo bản ghi (hệ thống)
          createdBy: actorInfo
        });
        enqueueSnackbar('Thêm báo cáo sự cố thành công!', { variant: 'success' });
        setIsFormOpen(false);
      }
    } catch (error) {
      console.error(error);
      enqueueSnackbar('Thao tác thất bại!', { variant: 'error' });
    }
  };

  const handleDeleteClick = (item) => setDeleteDialog({ open: true, item });

  const handleConfirmDelete = async () => {
    if (deleteDialog.item) {
      try {
        await deleteDoc(doc(db, "su-co", deleteDialog.item.id));
        enqueueSnackbar('Đã xóa sự cố!', { variant: 'success' });
      } catch (error) {
        enqueueSnackbar('Xóa thất bại!', { variant: 'error' });
      } finally {
        setDeleteDialog({ open: false, item: null });
      }
    }
  };

  // STATUS MENU HANDLERS
  const handleStatusClick = (event, incident) => {
    if (incident.trangThai === 'Hoàn thành') return;
    setAnchorEl(event.currentTarget);
    setSelectedIncidentForStatus(incident);
  };

  const handleStatusClose = () => { 
    setAnchorEl(null); 
    setSelectedIncidentForStatus(null); 
  };

  const handleChangeStatus = async (newStatus) => {
    if (selectedIncidentForStatus) {
      try {
        const actorInfo = {
          uid: user.uid,
          email: user.email,
          name: user.displayName || 'N/A'
        };

        await updateDoc(doc(db, "su-co", selectedIncidentForStatus.id), { 
          trangThai: newStatus,
          updatedAt: new Date(),
          updatedBy: actorInfo
        });
        enqueueSnackbar(`Đã chuyển sang "${newStatus}"`, { variant: 'info' });
      } catch (error) {
        enqueueSnackbar('Lỗi cập nhật trạng thái', { variant: 'error' });
      }
    }
    handleStatusClose();
  };

  // Helpers
  const getRoomName = (id) => rooms.find(r => r.id === id)?.maPhong || '---';

  const getStatusColor = (status) => {
    switch (status) {
      case 'Mới': return 'error';
      case 'Đang xử lý': return 'warning';
      case 'Hoàn thành': return 'success';
      default: return 'default';
    }
  };

  // Stats Logic
  const stats = useMemo(() => ({
    total: incidents.length,
    new: incidents.filter(i => i.trangThai === 'Mới').length,
    processing: incidents.filter(i => i.trangThai === 'Đang xử lý').length,
    completed: incidents.filter(i => i.trangThai === 'Hoàn thành').length,
  }), [incidents]);

  const filteredIncidents = incidents.filter(i =>
    (i.tieuDe || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    getRoomName(i.phongId).toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <h1>Đang tải dữ liệu...</h1>;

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

  return (
    <div style={containerStyle}>
      {/* HEADER */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <Typography variant="h5" fontWeight="bold" sx={{ color: '#1a1a1a', fontSize: '1.25rem' }}>
          Quản lý Sự cố
        </Typography>
        <Button
          variant="contained" startIcon={<AddIcon />}
          onClick={handleOpenAdd}
          sx={{ fontWeight: 'bold', backgroundColor: 'black', '&:hover': { backgroundColor: '#333' }, textTransform: 'none', borderRadius: '8px' }}
        >
          Báo cáo sự cố
        </Button>
      </Box>

      {/* STATS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', flexShrink: 0 }}>
        <StatCard title="Tổng số sự cố" value={stats.total} icon={<ReportProblemIcon />} color="#1890ff" />
        <StatCard title="Mới tiếp nhận" value={stats.new} icon={<NewReleasesIcon />} color="#ff4842" />
        <StatCard title="Đang xử lý" value={stats.processing} icon={<BuildIcon />} color="#ffc107" />
        <StatCard title="Đã hoàn thành" value={stats.completed} icon={<CheckCircleIcon />} color="#00ab55" />
      </div>

      {/* TABLE */}
      <Paper sx={{ flex: 1, display: 'flex', flexDirection: 'column', borderRadius: '12px', boxShadow: '0px 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', p: 2 }}>
        <Box sx={{ mb: 2 }}>
          <TextField
            fullWidth variant="outlined" placeholder="Tìm kiếm theo tiêu đề, phòng..."
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            size="small"
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>) } }}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
          />
        </Box>

        <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
          <table className="styled-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: '#fff' }}>
              <tr>
                <th style={{ width: '25%' }}>Tiêu đề</th>
                <th style={{ whiteSpace: 'nowrap' }}>Phòng</th>
                
                {/* 1. ĐÃ ĐỔI TÊN CỘT */}
                <th style={{ width: '20%' }}>Khách thuê</th>
                
                <th style={{ whiteSpace: 'nowrap' }}>Loại</th>
                <th style={{ whiteSpace: 'nowrap' }}>Trạng thái</th>
                <th style={{ whiteSpace: 'nowrap' }}>Ngày tạo</th>
                <th style={{ width: '50px' }}>Tùy chọn</th>
              </tr>
            </thead>
            <tbody>
              {filteredIncidents.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((item) => {
                const isInteractive = item.trangThai !== 'Hoàn thành';
                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ fontWeight: 500 }}>{item.tieuDe}</td>
                    <td><strong>{getRoomName(item.phongId)}</strong></td>
                    
                    {/* 2. CHỈ HIỂN THỊ TÊN NGƯỜI BÁO (KHÁCH) */}
                    <td>
                      {item.tenNguoiBao}
                    </td>
                    
                    <td><Chip label={item.loai} size="small" variant="outlined" /></td>
                    <td>
                      <Chip
                        label={item.trangThai}
                        color={getStatusColor(item.trangThai)}
                        size="small"
                        onClick={isInteractive ? (e) => handleStatusClick(e, item) : undefined}
                        deleteIcon={isInteractive ? <ArrowDropDownIcon /> : undefined}
                        onDelete={isInteractive ? (e) => handleStatusClick(e, item) : undefined}
                        sx={{ fontWeight: 'bold', cursor: isInteractive ? 'pointer' : 'default', opacity: isInteractive ? 1 : 0.9 }}
                      />
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>
                      {/* Hiển thị ngày tạo thực tế */}
                      {item.createdAt ? dayjs(item.createdAt).format('DD/MM/YYYY HH:mm') : '---'}
                    </td>
                    <td>
                      <ActionMenu>
                        <MenuItem onClick={() => handleViewClick(item)}>
                          <ListItemIcon><VisibilityIcon fontSize="small" /></ListItemIcon>
                          <ListItemText>Xem chi tiết</ListItemText>
                        </MenuItem>

                        <MenuItem onClick={() => handleEditClick(item)}>
                          <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
                          <ListItemText>Chỉnh sửa</ListItemText>
                        </MenuItem>

                        {/* LOGIC ROLE: Chỉ Admin mới thấy nút Xóa */}
                        {userRole === 'admin' && (
                          <MenuItem onClick={() => handleDeleteClick(item)}>
                            <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
                            <ListItemText sx={{ color: 'error.main' }}>Xóa</ListItemText>
                          </MenuItem>
                        )}
                      </ActionMenu>
                    </td>
                  </tr>
                );
              })}
              {filteredIncidents.length === 0 && (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px', color: '#666' }}>Không tìm thấy sự cố nào.</td></tr>
              )}
            </tbody>
          </table>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredIncidents.length} // Tổng số dòng (sau khi lọc tìm kiếm)
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Số dòng:"
          />
        </Box>
      </Paper>

      {/* MENU TRẠNG THÁI */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleStatusClose}
        PaperProps={{ style: { minWidth: '140px', borderRadius: '8px', marginTop: '8px' } }}
      >
        {selectedIncidentForStatus?.trangThai === 'Mới' && (
          <div>
            <MenuItem onClick={() => handleChangeStatus('Đang xử lý')} sx={{ fontSize: '0.875rem' }}>
              🛠️ Tiếp nhận xử lý
            </MenuItem>
            <MenuItem onClick={handleStatusClose} sx={{ color: 'red', fontSize: '0.875rem' }}>
              Hủy bỏ
            </MenuItem>
          </div>
        )}
        {selectedIncidentForStatus?.trangThai === 'Đang xử lý' && (
          <div>
            <MenuItem onClick={() => handleChangeStatus('Hoàn thành')} sx={{ fontSize: '0.875rem', color: 'green' }}>
              ✅ Đã hoàn thành
            </MenuItem>
            <MenuItem onClick={handleStatusClose} sx={{ color: 'red', fontSize: '0.875rem' }}>
              Hủy bỏ
            </MenuItem>
          </div>
        )}
      </Menu>

      {/* POPUPS */}
      {(isFormOpen || incidentToEdit) && (
        <IncidentForm
          open={isFormOpen}
          onClose={handleCloseForm}
          onSubmit={handleFormSubmit}
          rooms={rooms}
          contracts={contracts}
          tenants={tenants}
          initialData={incidentToEdit}
          readOnly={isViewMode}
        />
      )}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ ...deleteDialog, open: false })}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa sự cố"
        content={`Bạn có chắc muốn xóa báo cáo "${deleteDialog.item?.tieuDe}" không?`}
      />
    </div>
  );
}

export default SuCo;