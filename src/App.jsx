// src/App.jsx

import React from 'react';
import { 
  createBrowserRouter, 
  createRoutesFromElements, 
  Route, 
  RouterProvider 
} from 'react-router-dom';

// Import hook
import { useAuth } from './hooks/useAuth'; 

// Import các trang
import LandingPage from './pages/LandingPage';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './layouts/MainLayout'; 
import DashboardHome from './pages/dashboard/DashboardHome'; 
import QuanLyTaiKhoan from './pages/dashboard/QuanLyTaiKhoan';
import QuanLyPhong from './pages/dashboard/QuanLyPhong';
import RoomDetailPage from './pages/dashboard/RoomDetailPage';
import KhachThue from './pages/dashboard/KhachThue';
import HopDong from './pages/dashboard/HopDong';
import HoaDon from './pages/dashboard/HoaDon'; 
import ThanhToan from './pages/dashboard/ThanhToan';
import SuCo from './pages/dashboard/SuCo';
import CaiDat from './pages/dashboard/CaiDat';
import PublicInvoicePage from './pages/PublicInvoicePage';
import CreateInvoicePage from './pages/dashboard/CreateInvoicePage';
import TaiKhoan from './pages/dashboard/TaiKhoan';

// --- ĐỊNH NGHĨA ROUTER ---
const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      {/* CÔNG KHAI */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/invoice/:id" element={<PublicInvoicePage />} />

      {/* BẢO VỆ (DASHBOARD) */}
      <Route
        path="/dashboard"
        element={<ProtectedRoute><MainLayout /></ProtectedRoute>}
      >
        <Route index element={<DashboardHome />} /> 
        <Route path="quan-ly-tai-khoan" element={<QuanLyTaiKhoan />} />
        <Route path="phong" element={<QuanLyPhong />} /> 
        <Route path="phong/:id" element={<RoomDetailPage />} /> 
        <Route path="khach-thue" element={<KhachThue />} />
        <Route path="hop-dong" element={<HopDong />} /> 
        <Route path="hoa-don" element={<HoaDon />} /> 
        <Route path="hoa-don/them-moi" element={<CreateInvoicePage />} />
        <Route path="thanh-toan" element={<ThanhToan />} />
        <Route path="su-co" element={<SuCo />} />
        <Route path="cai-dat" element={<CaiDat />} />
        <Route path="tai-khoan" element={<TaiKhoan />} />
      </Route>
    </>
  )
);

function App() {
  // Trả về RouterProvider thay vì Routes thường
  return <RouterProvider router={router} />;
}

export default App;