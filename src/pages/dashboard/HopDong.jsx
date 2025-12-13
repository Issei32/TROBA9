// src/pages/dashboard/HopDong.jsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Button, TextField, InputAdornment, Box,
  FormControl, InputLabel, Select, MenuItem,
  Card, CardContent, Avatar, Typography, Paper, Chip,
  ListItemIcon, ListItemText
} from '@mui/material';

// Icons
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import DescriptionIcon from '@mui/icons-material/Description';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import CancelIcon from '@mui/icons-material/Cancel';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import BlockIcon from '@mui/icons-material/Block'; // Icon Hủy

// Components
import ContractForm from '../../components/ContractForm';
import ActionMenu from '../../components/ActionMenu';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useSnackbar } from 'notistack';

import { useDashboardData } from '../../layouts/MainLayout';
import {
  collection, query, onSnapshot,
  updateDoc, deleteDoc, doc, writeBatch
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

function HopDong() {
  const { rooms, tenants, loading } = useDashboardData();
  const { enqueueSnackbar } = useSnackbar();

  const [contracts, setContracts] = useState([]);
  const [loadingContracts, setLoadingContracts] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);
  const [contractToEdit, setContractToEdit] = useState(null);
  const [sortOrder, setSortOrder] = useState('status');
  
  // Dialog state
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });
  const [cancelDialog, setCancelDialog] = useState({ open: false, item: null });

  // Chế độ xem
  const [isViewMode, setIsViewMode] = useState(false);

  // DATA FETCHING
  useEffect(() => {
    const q = query(collection(db, "hop-dong"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const contractsList = [];
      querySnapshot.forEach((doc) => {
        contractsList.push({ id: doc.id, ...doc.data() });
      });
      setContracts(contractsList);
      setLoadingContracts(false);
    });
    return () => unsubscribe();
  }, []);

  // --- EVENT HANDLERS (LOGIC QUAN TRỌNG ĐÃ SỬA) ---

  const handleSubmitForm = async (hopDongData) => {
    try {
      const batch = writeBatch(db); // Bắt đầu Batch để đảm bảo toàn vẹn dữ liệu

      if (contractToEdit) {
        // === TRƯỜNG HỢP 1: CẬP NHẬT HỢP ĐỒNG ===
        const contractRef = doc(db, "hop-dong", contractToEdit.id);
        batch.update(contractRef, hopDongData);

        // LOGIC MỚI: Nếu trạng thái là "Hoạt động", ÉP BUỘC cập nhật lại Phòng và Khách
        // (Xử lý trường hợp Hủy rồi Gia hạn lại)
        if (hopDongData.trangThai === "Hoạt động") {
            
            // 1. Cập nhật trạng thái Phòng -> Đã thuê
            if (hopDongData.phongId) {
                const roomRef = doc(db, "phong-tro", hopDongData.phongId);
                batch.update(roomRef, {
                    trangThai: "Đã thuê",
                    nguoiThueId: hopDongData.nguoiDaiDienId,
                    hopDongId: contractToEdit.id
                });
            }

            // 2. Cập nhật trạng thái Khách -> Đang thuê
            if (hopDongData.khachThueIds && hopDongData.khachThueIds.length > 0) {
                hopDongData.khachThueIds.forEach(tenantId => {
                    const tenantRef = doc(db, "nguoi-thue", tenantId);
                    batch.update(tenantRef, {
                        trangThai: "Đang thuê",
                        phongId: hopDongData.phongId,
                        hopDongId: contractToEdit.id
                    });
                });
            }
        } 
        // Nếu chuyển sang Đã hủy/Hết hạn trong popup sửa (ít dùng vì có nút Hủy riêng, nhưng vẫn cover)
        else if (hopDongData.trangThai === "Đã hủy" || hopDongData.trangThai === "Đã hết hạn") {
             if (hopDongData.phongId) {
                const roomRef = doc(db, "phong-tro", hopDongData.phongId);
                batch.update(roomRef, { trangThai: "Trống", nguoiThueId: null, hopDongId: null });
            }
            if (hopDongData.khachThueIds) {
                hopDongData.khachThueIds.forEach(tid => {
                    const tRef = doc(db, "nguoi-thue", tid);
                    batch.update(tRef, { trangThai: "Đã trả phòng", phongId: null, hopDongId: null });
                });
            }
        }

        await batch.commit(); // Thực thi tất cả lệnh
        enqueueSnackbar('Cập nhật hợp đồng thành công!', { variant: 'success' });
        setContractToEdit(null);

      } else {
        // === TRƯỜNG HỢP 2: TẠO MỚI (GIỮ NGUYÊN) ===
        const contractRef = doc(collection(db, "hop-dong"));
        batch.set(contractRef, hopDongData);

        // Cập nhật trạng thái phòng
        const roomRef = doc(db, "phong-tro", hopDongData.phongId);
        batch.update(roomRef, {
          trangThai: "Đã thuê",
          nguoiThueId: hopDongData.nguoiDaiDienId,
          hopDongId: contractRef.id
        });

        // Cập nhật trạng thái khách thuê
        hopDongData.khachThueIds.forEach(tenantId => {
          const tenantRef = doc(db, "nguoi-thue", tenantId);
          batch.update(tenantRef, {
            trangThai: "Đang thuê",
            phongId: hopDongData.phongId,
            hopDongId: contractRef.id
          });
        });

        await batch.commit();
        enqueueSnackbar('Tạo hợp đồng mới thành công!', { variant: 'success' });
        setIsAddPopupOpen(false);
      }
    } catch (error) {
      console.error("Lỗi khi lưu hợp đồng: ", error);
      enqueueSnackbar('Lưu hợp đồng thất bại!', { variant: 'error' });
    }
  };

  // --- LOGIC HỦY HỢP ĐỒNG (GIỮ NGUYÊN) ---
  const handleRequestCancel = (contract) => {
    setCancelDialog({ open: true, item: contract });
  };

  const handleConfirmCancel = async () => {
    const contract = cancelDialog.item;
    if (!contract) return;

    try {
      const batch = writeBatch(db);
      
      // 1. Cập nhật trạng thái Hợp đồng -> "Đã hủy"
      const contractRef = doc(db, "hop-dong", contract.id);
      batch.update(contractRef, { 
        trangThai: "Đã hủy",
        ngayKetThuc: dayjs().format('YYYY-MM-DD') 
      });

      // 2. Trả phòng về trạng thái "Trống"
      if (contract.phongId) {
        const roomRef = doc(db, "phong-tro", contract.phongId);
        batch.update(roomRef, {
          trangThai: "Trống",
          nguoiThueId: null,
          hopDongId: null
        });
      }

      // 3. Cập nhật khách thuê -> "Đã trả phòng"
      if (contract.khachThueIds && contract.khachThueIds.length > 0) {
        contract.khachThueIds.forEach(tenantId => {
          const tenantRef = doc(db, "nguoi-thue", tenantId);
          batch.update(tenantRef, {
            trangThai: "Đã trả phòng", 
            phongId: null,
            hopDongId: null
          });
        });
      }

      await batch.commit();
      enqueueSnackbar('Đã hủy hợp đồng và trả phòng thành công!', { variant: 'success' });
    } catch (error) {
      console.error("Lỗi khi hủy hợp đồng: ", error);
      enqueueSnackbar('Hủy hợp đồng thất bại!', { variant: 'error' });
    } finally {
      setCancelDialog({ open: false, item: null });
    }
  };

  // --- LOGIC XÓA HỢP ĐỒNG ---
  const handleDeleteContract = (contract) => {
    setDeleteDialog({ open: true, item: contract });
  };

  const handleConfirmDelete = async () => {
    const contract = deleteDialog.item;
    if (!contract) return;

    try {
      const batch = writeBatch(db);
      const contractRef = doc(db, "hop-dong", contract.id);
      batch.delete(contractRef);

      // Nếu xóa hợp đồng đang hoạt động, cần reset phòng và khách
      if (contract.trangThai === 'Hoạt động') {
          if (contract.phongId) {
            const roomRef = doc(db, "phong-tro", contract.phongId);
            batch.update(roomRef, {
              trangThai: "Trống",
              nguoiThueId: null,
              hopDongId: null
            });
          }
          if (contract.khachThueIds && contract.khachThueIds.length > 0) {
            contract.khachThueIds.forEach(tenantId => {
              const tenantRef = doc(db, "nguoi-thue", tenantId);
              batch.update(tenantRef, {
                trangThai: "Chưa thuê", 
                phongId: null,
                hopDongId: null
              });
            });
          }
      }

      await batch.commit();
      enqueueSnackbar('Đã xóa hợp đồng vĩnh viễn!', { variant: 'success' });
    } catch (error) {
      console.error("Lỗi khi xóa hợp đồng: ", error);
      enqueueSnackbar('Xóa thất bại! Vui lòng thử lại.', { variant: 'error' });
    } finally {
      setDeleteDialog({ open: false, item: null });
    }
  };

  // --- HÀM XỬ LÝ XEM ---
  const handleViewContract = (contract) => {
    setContractToEdit(contract);
    setIsViewMode(true);
  };

  const handleClosePopup = () => {
    setContractToEdit(null);
    setIsViewMode(false);
    setIsAddPopupOpen(false);
  };

  // RENDER HELPERS
  const getRoomName = (phongId) => rooms.find(r => r.id === phongId)?.maPhong || '---';
  const getTenantName = (nguoiDaiDienId) => tenants.find(t => t.id === nguoiDaiDienId)?.hoTen || '---';
  const formatVND = (value) => (Number(value) || 0).toLocaleString('vi-VN') + ' đ';

  const renderStatusTag = (status) => {
    let color = 'default';
    if (status === 'Hoạt động') color = 'success';
    else if (status === 'Đã hết hạn') color = 'error';
    else if (status === 'Đã hủy') color = 'warning';
    
    return <Chip label={status} color={color} size="small" variant="outlined" sx={{ fontWeight: 600 }} />;
  };

  const sortedContracts = useMemo(() => {
    const sortableContracts = [...contracts];
    switch (sortOrder) {
      case 'az': return sortableContracts.sort((a, b) => (a.maHopDong || '').localeCompare(b.maHopDong || ''));
      case 'za': return sortableContracts.sort((a, b) => (b.maHopDong || '').localeCompare(a.maHopDong || ''));
      case 'status': return sortableContracts.sort((a, b) => (a.trangThai || '').localeCompare(b.trangThai || ''));
      default: return sortableContracts;
    }
  }, [contracts, sortOrder]);

  const filteredContracts = sortedContracts.filter(contract =>
    contract.maHopDong?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // LOGIC THỐNG KÊ
  const totalContracts = contracts.length;
  const activeContracts = contracts.filter(c => c.trangThai === 'Hoạt động').length;
  let expiringCount = 0;
  let expiredCount = 0;
  const now = dayjs();

  contracts.forEach(c => {
    if (c.ngayKetThuc) {
      const endDate = dayjs(c.ngayKetThuc);
      const diffDays = endDate.diff(now, 'day');

      if (c.trangThai === 'Hoạt động' && diffDays >= 0 && diffDays <= 30) {
        expiringCount++;
      }
      if (diffDays < 0 || c.trangThai === 'Đã hết hạn') {
        expiredCount++;
      }
    }
  });

  if (loading || loadingContracts) return <h1>Đang tải dữ liệu...</h1>;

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
          Quản lý Hợp đồng
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => { setIsViewMode(false); setIsAddPopupOpen(true); }}
          sx={{ fontWeight: 'bold', backgroundColor: 'black', '&:hover': { backgroundColor: '#333' }, textTransform: 'none', borderRadius: '8px' }}
        >
          Thêm hợp đồng
        </Button>
      </Box>

      {/* 2. STATS CARDS */}
      <div style={statsGridStyle}>
        <StatCard title="Tổng hợp đồng" value={totalContracts} icon={<DescriptionIcon />} color="#1890ff" />
        <StatCard title="Đang hoạt động" value={activeContracts} icon={<CheckCircleIcon />} color="#00ab55" />
        <StatCard title="Sắp hết hạn (30 ngày)" value={expiringCount} icon={<EventBusyIcon />} color="#ffc107" />
        <StatCard title="Đã hết hạn" value={expiredCount} icon={<CancelIcon />} color="#ff4842" />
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
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Tìm kiếm theo mã hợp đồng..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
          <FormControl sx={{ minWidth: 200 }} size="small">
            <InputLabel>Sắp xếp theo</InputLabel>
            <Select
              value={sortOrder}
              label="Sắp xếp theo"
              onChange={(e) => setSortOrder(e.target.value)}
              sx={{ borderRadius: '8px' }}
            >
              <MenuItem value="az">Mã HĐ (A-Z)</MenuItem>
              <MenuItem value="za">Mã HĐ (Z-A)</MenuItem>
              <MenuItem value="status">Trạng thái</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {/* TABLE CONTENT */}
        <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
          <table className="styled-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: '#fff' }}>
              <tr>
                <th>Mã Hợp Đồng</th>
                <th>Phòng</th>
                <th>Người đại diện</th>
                <th>Thời hạn</th>
                <th>Giá trị HĐ (tháng)</th>
                <th>Trạng thái</th>
                <th>Tùy chọn</th>
              </tr>
            </thead>
            <tbody>
              {filteredContracts.map((contract) => (
                <tr key={contract.id}>
                  <td><strong>{contract.maHopDong}</strong></td>
                  <td><strong>{getRoomName(contract.phongId)}</strong></td>
                  <td>{getTenantName(contract.nguoiDaiDienId)}</td>
                  <td>
                    <span style={{ fontSize: '0.85rem', color: '#555' }}>
                      {dayjs(contract.ngayBatDau).format('DD/MM/YY')} → {dayjs(contract.ngayKetThuc).format('DD/MM/YY')}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600, color: '#2e7d32' }}>{formatVND(contract.giaTriHopDong)}</td>
                  <td>{renderStatusTag(contract.trangThai)}</td>
                  <td>
                    {/* === ACTION MENU === */}
                    <ActionMenu>
                      <MenuItem onClick={() => handleViewContract(contract)}>
                        <ListItemIcon><VisibilityIcon fontSize="small" /></ListItemIcon>
                        <ListItemText>Xem chi tiết</ListItemText>
                      </MenuItem>

                      {/* Chỉ hiện nút Hủy nếu HĐ đang Hoạt động */}
                      {contract.trangThai === 'Hoạt động' && (
                        <MenuItem onClick={() => handleRequestCancel(contract)}>
                          <ListItemIcon><BlockIcon fontSize="small" color="warning" /></ListItemIcon>
                          <ListItemText sx={{ color: 'warning.main' }}>Hủy hợp đồng</ListItemText>
                        </MenuItem>
                      )}

                      <MenuItem onClick={() => { setIsViewMode(false); setContractToEdit(contract); }}>
                        <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
                        <ListItemText>Chỉnh sửa</ListItemText>
                      </MenuItem>

                      <MenuItem onClick={() => handleDeleteContract(contract)}>
                        <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
                        <ListItemText sx={{ color: 'error.main' }}>Xóa</ListItemText>
                      </MenuItem>
                    </ActionMenu>
                    {/* ======================= */}
                  </td>
                </tr>
              ))}
              {filteredContracts.length === 0 && (
                <tr><td colSpan="7" style={{ padding: '20px', color: '#666' }}>Không tìm thấy hợp đồng nào.</td></tr>
              )}
            </tbody>
          </table>
        </Box>
      </Paper>

      {/* POPUPS */}
      {isAddPopupOpen && (
        <ContractForm
          open={isAddPopupOpen}
          onClose={handleClosePopup}
          onSubmit={handleSubmitForm}
          rooms={rooms}
          tenants={tenants}
          readOnly={false}
        />
      )}

      {contractToEdit && (
        <ContractForm
          open={true}
          onClose={handleClosePopup}
          onSubmit={handleSubmitForm}
          initialData={contractToEdit}
          rooms={rooms}
          tenants={tenants}
          readOnly={isViewMode}
        />
      )}

      {/* DIALOG XÓA */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ ...deleteDialog, open: false })}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa hợp đồng"
        content={`Bạn có chắc chắn muốn xóa Hợp đồng "${deleteDialog.item?.maHopDong}" không? Hành động này không thể hoàn tác.`}
      />

      {/* DIALOG HỦY */}
      <ConfirmDialog
        open={cancelDialog.open}
        onClose={() => setCancelDialog({ ...cancelDialog, open: false })}
        onConfirm={handleConfirmCancel}
        title="Xác nhận hủy hợp đồng"
        content={`Bạn có chắc chắn muốn HỦY Hợp đồng "${cancelDialog.item?.maHopDong}" không? Khách thuê sẽ được trả phòng và chuyển trạng thái thành "Đã trả phòng".`}
      />
    </div>
  );
}

export default HopDong;