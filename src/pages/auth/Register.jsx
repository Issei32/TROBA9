// src/pages/auth/Register.jsx

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../../firebase/firebase';
import { createUserWithEmailAndPassword } from "firebase/auth";

function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await createUserWithEmailAndPassword(auth, email, password);
      console.log("Đăng ký thành công!");
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
      console.error("Lỗi đăng ký:", err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-container">
      <div className="form-box">
        <div className="form-content">
          <form onSubmit={handleRegister}>
            <h2>Đăng ký</h2>
            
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
                minLength="6"
              />
              <label>Mật khẩu</label>
            </div>

            {error && <p className="error-msg">{error}</p>}

            <button type="submit" disabled={loading}>
              {loading ? 'Đang tạo...' : 'Đăng ký'}
            </button>

            <div className="register-link">
              <p>Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
              <p style={{marginTop: '10px'}}><Link to="/">« Về trang chủ</Link></p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

export default Register;