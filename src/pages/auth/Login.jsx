// src/pages/auth/Login.jsx

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../../firebase/firebase'; 
import { signInWithEmailAndPassword } from "firebase/auth";

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate(); 

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      console.log("Đăng nhập thành công!");
      navigate('/dashboard'); 
    } catch (err) {
      console.error("Lỗi đăng nhập:", err.message);
      setError("Email hoặc mật khẩu không đúng!"); 
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-container">
      <div className="form-box">
        <div className="form-content">
          <form onSubmit={handleLogin}>
            <h2>Đăng nhập</h2>
            
            {/* Input Email */}
            <div className="inputbox">
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
              <label>Email</label>
            </div>
            
            {/* Input Password */}
            <div className="inputbox">
              <input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
              <label>Mật khẩu</label>
            </div>

            {error && <p className="error-msg">{error}</p>}

            <button type="submit" disabled={loading}>
              {loading ? 'Đang xử lý...' : 'Đăng nhập'}
            </button>

            <div className="register-link">
              <p>Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link></p>
              <p style={{marginTop: '10px'}}><Link to="/">« Về trang chủ</Link></p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

export default Login;