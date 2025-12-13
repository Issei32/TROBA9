// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
// 1. Import "Ra-đa" của chúng ta
import { useAuth } from '../hooks/useAuth';
// 2. 'children' ở đây chính là <MainLayout /> mà chúng ta sẽ bọc
function ProtectedRoute({ children }) {
  // 3. Hỏi "Ra-đa" tình hình
  const { user, loading } = useAuth();
  const location = useLocation(); // Để lưu lại trang người dùng muốn vào
  // 4. Nếu "Ra-đa" BÁO ĐANG TẢI...
  // (Đang chờ Firebase trả lời)
  if (loading) {
    return <div style={{ textAlign: 'center', marginTop: '50px' }}>Đang tải...</div>;
  }
  // 5. Nếu "Ra-đa" BÁO KHÔNG CÓ USER...
  if (!user) {
    // Đẩy người dùng về trang /login
    // 'replace' = thay thế lịch sử, không cho bấm "Back"
    // 'state' = nói cho trang Login biết "Tôi đang từ trang X"
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  // 6. Nếu "Ra-đa" BÁO CÓ USER:
  // Cho phép hiển thị 'children' (chính là <MainLayout />)
  return children;
}

export default ProtectedRoute;