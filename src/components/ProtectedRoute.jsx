// src/components/ProtectedRoute.jsx

import { Navigate, useLocation } from "react-router-dom";
// 1. Import hook xác thực
import { useAuth } from "../hooks/useAuth";
// 2. Tạo component bảo vệ route
function ProtectedRoute({ children }) {
  // 3. Lấy thông tin user từ hook xác thực
  const { user, loading } = useAuth();
  const location = useLocation(); // Lấy thông tin vị trí hiện tại
  // 4. Nếu đang tải dữ liệu xác thực...
  // (Đang chờ Firebase trả lời)
  if (loading) {
    return (
      <div style={{ textAlign: "center", marginTop: "50px" }}>Đang tải...</div>
    );
  }
  // 5. Nếu KHÔNG CÓ USER:
  if (!user) {
    // Đẩy người dùng về trang /login
    // 'replace' = thay thế lịch sử, không cho bấm "Back"
    // 'state' = nói cho trang Login biết "Tôi đang từ trang X"
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  // 6. Nếu CÓ USER:
  // Cho phép hiển thị 'children' (chính là <MainLayout />)
  return children;
}

export default ProtectedRoute;
