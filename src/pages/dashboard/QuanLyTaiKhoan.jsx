// src/pages/dashboard/QuanLyTaiKhoan.jsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Paper, Typography, Button, TextField,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Avatar, Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Select, MenuItem, InputAdornment
} from '@mui/material';
import { initializeApp, getApps, getApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { 
  collection, query, onSnapshot, doc, setDoc, updateDoc, deleteDoc, orderBy 
} from "firebase/firestore";
import { db } from '../../firebase/firebase'; // Config chính
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';

// Icons
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';


// --- CẤU HÌNH APP PHỤ ĐỂ TẠO USER KHÔNG BỊ LOGOUT ---
// Copy y hệt config từ src/firebase/firebase.js
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

function QuanLyTaiKhoan() {
  const { enqueueSnackbar } = useSnackbar();
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentUser, setCurrentUser] = useState(null); // User đang được chỉnh sửa

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState('staff');
  const [status, setStatus] = useState('active');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. LẤY DỮ LIỆU USER
  useEffect(() => {
    // Sắp xếp theo ngày tạo mới nhất
    const q = query(collection(db, "users"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(list);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. XỬ LÝ LỌC
  const filteredUsers = useMemo(() => {
    return users.filter(user => 
      (user.displayName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (user.email?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );
  }, [users, searchTerm]);

  // 3. CÁC HÀM XỬ LÝ FORM
  const handleOpenAdd = () => {
    setIsEditMode(false);
    setCurrentUser(null);
    setEmail(''); setPassword(''); setDisplayName(''); setPhoneNumber('');
    setRole('staff'); setStatus('active');
    setOpen(true);
  };

  const handleOpenEdit = (user) => {
    setIsEditMode(true);
    setCurrentUser(user);
    setEmail(user.email || '');
    setPassword(''); // Không hiển thị password cũ
    setDisplayName(user.displayName || '');
    setPhoneNumber(user.phoneNumber || '');
    setRole(user.role || 'staff');
    setStatus(user.status || 'active');
    setOpen(true);
  };

  const handleClose = () => setOpen(false);

// 4. LOGIC QUAN TRỌNG: TẠO/SỬA USER
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    let secondaryApp = null; // Khai báo biến ở ngoài để dùng trong finally

    try {
      if (isEditMode && currentUser) {
        // --- CHẾ ĐỘ SỬA ---
        await updateDoc(doc(db, "users", currentUser.id), {
          displayName,
          phoneNumber,
          role,
          status,
          updatedAt: new Date()
        });
        enqueueSnackbar('Cập nhật tài khoản thành công!', { variant: 'success' });
        handleClose();
      } else {
        // --- CHẾ ĐỘ TẠO MỚI (Dùng App phụ) ---
        if (!password || password.length < 6) {
          enqueueSnackbar('Mật khẩu phải từ 6 ký tự trở lên!', { variant: 'warning' });
          setIsSubmitting(false);
          return;
        }

        // 1. Kiểm tra và Xóa App phụ cũ nếu bị treo
        const appName = "Secondary";
        if (getApps().some(app => app.name === appName)) {
            const existingApp = getApp(appName);
            await deleteApp(existingApp);
        }

        // 2. Khởi tạo lại App phụ với config mới nhất
        secondaryApp = initializeApp(firebaseConfig, appName);
        const secondaryAuth = getAuth(secondaryApp);

        // 3. Tạo user trên App phụ
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        const newUser = userCredential.user;

        // 4. Lưu thông tin vào Firestore (App chính)
        await setDoc(doc(db, "users", newUser.uid), {
          email: newUser.email,
          displayName: displayName,
          phoneNumber: phoneNumber,
          photoURL: "",
          role: role,
          status: status,
          createdAt: new Date(),
          updatedAt: new Date()
        });

        enqueueSnackbar('Tạo tài khoản mới thành công!', { variant: 'success' });
        handleClose();
      }
    } catch (error) {
      console.error(error);
      enqueueSnackbar(error.message, { variant: 'error' });
    } finally {
      // 5. Dọn dẹp: Xóa App phụ ngay sau khi dùng xong (Dù thành công hay thất bại)
      if (secondaryApp) {
        await deleteApp(secondaryApp).catch(err => console.log("Lỗi dọn dẹp app:", err));
      }
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (userId) => {
    if (window.confirm("Bạn có chắc muốn xóa dữ liệu người dùng này khỏi danh sách? (Tài khoản đăng nhập vẫn tồn tại trên hệ thống)")) {
      try {
        await deleteDoc(doc(db, "users", userId));
        enqueueSnackbar('Đã xóa thông tin người dùng!', { variant: 'success' });
      } catch (error) {
        enqueueSnackbar('Xóa thất bại!', { variant: 'error' });
      }
    }
  };

  // --- HELPER RENDER ---
  const renderRoleChip = (role) => {
    return role === 'admin' 
      ? <Chip label="Quản trị viên" color="error" size="small" sx={{fontWeight:'bold'}} />
      : <Chip label="Nhân viên" color="primary" size="small" variant="outlined" />;
  };

  const renderStatusChip = (status) => {
    return status === 'active'
      ? <Chip icon={<CheckCircleIcon/>} label="Hoạt động" color="success" size="small" />
      : <Chip icon={<BlockIcon/>} label="Bị cấm" color="default" size="small" />;
  };

  if (loading) return <h1>Đang tải danh sách...</h1>;

  return (
    <Box sx={{ padding: '16px', backgroundColor: '#f4f6f8', minHeight: '100vh' }}>
      
      {/* HEADER */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h5" fontWeight="bold" sx={{ color: '#1a1a1a' }}>
          Quản lý tài khoản
        </Typography>
        <Button 
          variant="contained" 
          startIcon={<PersonAddIcon />} 
          onClick={handleOpenAdd}
          sx={{ fontWeight: "bold", backgroundColor: "black", "&:hover": { backgroundColor: "#333" } }}
        >
          Tạo tài khoản
        </Button>
      </Box>

      {/* SEARCH & TABLE */}
      <Paper sx={{ p: 2, borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
        <Box sx={{ mb: 2, maxWidth: '400px' }}>
           <TextField
              fullWidth variant="outlined" placeholder="Tìm kiếm theo tên hoặc email..."
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              size="small"
              slotProps={{
                input: {
                  startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>),
                },
              }}
           />
        </Box>

        <TableContainer>
          <Table className="styled-table">
            <TableHead>
              <TableRow>
                <TableCell>Người dùng</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>SĐT</TableCell>
                <TableCell align="center">Vai trò</TableCell>
                <TableCell align="center">Trạng thái</TableCell>
                <TableCell align="center">Ngày tạo</TableCell>
                <TableCell align="center">Tùy chọn</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar src={user.photoURL}>{user.displayName?.charAt(0)}</Avatar>
                      <Typography fontWeight="500">{user.displayName || 'Chưa đặt tên'}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.phoneNumber || '---'}</TableCell>
                  <TableCell align="center">{renderRoleChip(user.role)}</TableCell>
                  <TableCell align="center">{renderStatusChip(user.status)}</TableCell>
                  <TableCell align="center">
                    {user.createdAt ? dayjs(user.createdAt.toDate ? user.createdAt.toDate() : user.createdAt).format('DD/MM/YYYY') : '---'}
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => handleOpenEdit(user)} color="primary"><EditIcon /></IconButton>
                    <IconButton size="small" onClick={() => handleDelete(user.id)} color="error"><DeleteIcon /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {filteredUsers.length === 0 && (
                <TableRow><TableCell colSpan={7} align="center">Không tìm thấy tài khoản nào.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* MODAL TẠO / SỬA */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle sx={{ fontWeight: 'bold' }}>
            {isEditMode ? 'Chỉnh sửa tài khoản' : 'Tạo tài khoản mới'}
          </DialogTitle>
          <DialogContent dividers>
            <Box sx={{ display: 'grid', gap: 2, pt: 1 }}>
              <TextField 
                label="Họ và tên" fullWidth required 
                value={displayName} onChange={(e) => setDisplayName(e.target.value)} 
              />
              <TextField 
                label="Email" type="email" fullWidth required 
                value={email} onChange={(e) => setEmail(e.target.value)}
                disabled={isEditMode} // Không cho sửa email
              />
              {!isEditMode && (
                <TextField 
                  label="Mật khẩu" type="password" fullWidth required 
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  helperText="Tối thiểu 6 ký tự"
                />
              )}
              <TextField 
                label="Số điện thoại" fullWidth 
                value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} 
              />
              
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <FormControl fullWidth>
                  <InputLabel>Vai trò</InputLabel>
                  <Select value={role} label="Vai trò" onChange={(e) => setRole(e.target.value)}>
                    <MenuItem value="staff">Nhân viên</MenuItem>
                    <MenuItem value="admin">Quản trị viên</MenuItem>
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Trạng thái</InputLabel>
                  <Select value={status} label="Trạng thái" onChange={(e) => setStatus(e.target.value)}>
                    <MenuItem value="active">Hoạt động</MenuItem>
                    <MenuItem value="banned">Cấm</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={handleClose} variant="outlined" disabled={isSubmitting}>Hủy</Button>
            <Button type="submit" variant="contained" disabled={isSubmitting} sx={{ bgcolor: 'black', '&:hover': { bgcolor: '#333' } }}>
              {isSubmitting ? 'Đang lưu...' : (isEditMode ? 'Cập nhật' : 'Tạo mới')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

    </Box>
  );
}

export default QuanLyTaiKhoan;