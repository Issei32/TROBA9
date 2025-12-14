// src/hooks/useAuth.js
import { useState, useEffect } from 'react';
// Import 'auth' từ file config firebase của bạn
import { auth } from '../firebase/firebase';
import { onAuthStateChanged } from 'firebase/auth';

// Tạo hook useAuth để cung cấp thông tin xác thực người dùng
export function useAuth() {
  const [currentUser, setCurrentUser] = useState(null); // Lưu thông tin user
  const [loading, setLoading] = useState(true); // Trạng thái đang tải

  useEffect(() => {
    // onAuthStateChanged là hàm "lắng nghe" của Firebase.
    // Nó sẽ tự động chạy khi trang tải, và chạy lại mỗi khi
    // ai đó đăng nhập hoặc đăng xuất.
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      // Nếu 'user' tồn tại (đã đăng nhập), gán vào state
      setCurrentUser(user);
      // Báo là đã quét xong (không còn loading)
      setLoading(false);
    });
    
    // Cleanup: Dừng lắng nghe khi component bị gỡ bỏ
    return () => unsubscribe();
  }, []); // [] rỗng = chỉ chạy 1 lần khi hook này được gọi

  // Trả về thông tin người dùng và trạng thái loading
  return { user: currentUser, loading: loading };
}