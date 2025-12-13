// src/components/Sidebar.jsx

import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { signOut } from "firebase/auth";
import { auth } from '../firebase/firebase'; 
import { useAuth } from '../hooks/useAuth';
import { Menu, MenuItem, Avatar, Typography, Box, Divider, ListItemIcon, Tooltip } from '@mui/material';
import {doc, getDoc} from "firebase/firestore";
import { db } from '../firebase/firebase';

// 1. IMPORT ConfirmDialog
import ConfirmDialog from './ConfirmDialog';

// Icons
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import DescriptionIcon from '@mui/icons-material/Description';
import ReceiptIcon from '@mui/icons-material/Receipt';
import PaymentIcon from '@mui/icons-material/Payment';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import SettingsIcon from '@mui/icons-material/Settings';
import logoImage from '../assets/logo.png'; 

function Sidebar({ isCollapsed, onToggle }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [userRole, setUserRole] = useState('staff');
  
  // 2. STATE CHO LOGOUT DIALOG
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  React.useEffect(() => {
    const fetchUserRole = async () => {
      if (user) {
        try {
          const docRef = doc(db, "users", user.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setUserRole(docSnap.data().role || 'staff');
          }
        } catch (e) {
          console.error("Lỗi lấy role:", e);
        }
      }
    };
    fetchUserRole();
  }, [user]);
  
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const handleClick = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  // 3. SỬA HÀM LOGOUT: Chỉ mở Dialog
  const handleLogoutClick = () => {
    handleClose(); // Đóng menu nhỏ trước
    setShowLogoutDialog(true); // Mở dialog to
  };

  // 4. HÀM XÁC NHẬN ĐĂNG XUẤT THẬT
  const onConfirmLogout = async () => {
    try { 
        await signOut(auth); 
        navigate('/'); 
    } catch (error) { 
        console.error(error); 
    } finally {
        setShowLogoutDialog(false);
    }
  };

  const handleProfile = () => { 
    handleClose(); 
    navigate('/dashboard/tai-khoan'); 
  };

  const menuItems = [
    { path: '/dashboard', label: 'Trang chủ', icon: <DashboardIcon /> },
    ...(userRole === 'admin' ? [
        { path: '/dashboard/quan-ly-tai-khoan', label: 'Quản lý tài khoản', icon: <ManageAccountsIcon /> }
    ] : []),
    { path: '/dashboard/phong', label: 'Phòng', icon: <MeetingRoomIcon /> },
    { path: '/dashboard/khach-thue', label: 'Khách thuê', icon: <PeopleIcon /> },
    { path: '/dashboard/hop-dong', label: 'Hợp đồng', icon: <DescriptionIcon /> },
    { path: '/dashboard/hoa-don', label: 'Hóa đơn', icon: <ReceiptIcon /> },
    { path: '/dashboard/thanh-toan', label: 'Thanh toán', icon: <PaymentIcon /> },
    { path: '/dashboard/su-co', label: 'Sự cố', icon: <ReportProblemIcon /> },
    { path: '/dashboard/cai-dat', label: 'Cài đặt', icon: <SettingsIcon /> },

  ];

  return (
    <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      
      <div className="sidebar-toggle" onClick={onToggle}>
        <ChevronLeftIcon fontSize="small" />
      </div>

      <div className="sidebar-scroll-wrapper">
        <img 
          src={logoImage} 
          alt="Logo" 
          className="sidebar-logo"
          onClick={() => window.location.reload()}
          style={{ cursor: 'pointer' }} 
        />

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <Tooltip key={item.path} title={isCollapsed ? item.label : ""} placement="right" arrow>
              <NavLink to={item.path} end={item.path === '/dashboard'}>
                <span className="menu-icon">{item.icon}</span>
                <span className="menu-text">{item.label}</span>
              </NavLink>
            </Tooltip>
          ))}
        </nav>
        
        <Box className="user-profile-container" onClick={handleClick}>
          <Avatar src={user?.photoURL} alt={user?.email} className="user-avatar">
            {user?.email ? user.email[0].toUpperCase() : 'A'}
          </Avatar>
          <Typography className="user-name">
            {user?.displayName || user?.email || "Admin"}
          </Typography>
        </Box>
      </div>

      <Menu
        anchorEl={anchorEl} open={open} onClose={handleClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        PaperProps={{ sx: { width: 200, mb: 1, boxShadow: '0px -4px 20px rgba(0,0,0,0.1)' } }}
      >
        <MenuItem onClick={handleProfile}>
          <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon> Hồ sơ cá nhân
        </MenuItem>
        <Divider />
        {/* Sửa onClick thành handleLogoutClick */}
        <MenuItem onClick={handleLogoutClick} sx={{ color: 'error.main' }}>
          <ListItemIcon><LogoutIcon fontSize="small" color="error" /></ListItemIcon> Đăng xuất
        </MenuItem>
      </Menu>

      {/* 5. THÊM CONFIRM DIALOG VÀO CUỐI */}
      <ConfirmDialog 
        open={showLogoutDialog}
        onClose={() => setShowLogoutDialog(false)}
        onConfirm={onConfirmLogout}
        title="Đăng xuất"
        content="Bạn có chắc chắn muốn đăng xuất khỏi hệ thống không?"
      />
      
    </div>
  );
}

export default Sidebar;