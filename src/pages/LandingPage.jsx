// src/pages/LandingPage.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import logoImage from '../assets/logo.png'; 

// Component Header
function LandingHeader() {
  return (
    <header style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '15px 40px', 
      borderBottom: '1px solid #eee',
      backgroundColor: 'white'
    }}>
      {/* --- CSS WAVE BUTTON --- */}
      <style>{`
        .wave-btn {
          position: relative;
          display: inline-block;
          padding: 10px 24px;
          font-weight: 700;
          text-decoration: none;
          border-radius: 999px;
          overflow: hidden; /* Cắt phần sóng thừa */
          transition: all 0.3s ease;
          border: 2px solid transparent; /* Giữ chỗ cho viền */
          z-index: 1; /* Để nội dung chữ nổi lên trên */
        }

        /* Lớp chứa chữ để đảm bảo nó luôn nằm trên sóng */
        .wave-btn span {
          position: relative;
          z-index: 2;
          transition: color 0.3s ease;
        }

        /* Lớp sóng (Wave Element) */
        .wave-btn::before {
          content: "";
          position: absolute;
          top: 100%; /* Ban đầu ẩn dưới nút */
          left: 0;
          width: 100%;
          height: 250%; /* Cao hơn nút để khi trồi lên phủ kín */
          background-color: #7018a3ff;
          border-radius: 40%; /* Bo tròn để tạo đỉnh sóng khi xoay */
          transition: all 0.6s ease;
          z-index: 1;
          
          /* Kỹ thuật tạo sóng bằng cách xoay khối tròn */
          transform: translateX(-50%) rotate(0deg); 
          left: 50%;
        }

        /* Hiệu ứng khi Hover */
        .wave-btn:hover::before {
          top: -60%; /* Trồi lên phủ nút */
          transform: translateX(-50%) rotate(360deg); /* Xoay để tạo cảm giác sóng cuộn */
        }

        /* === STYLE CHO NÚT ĐĂNG KÝ (Tím -> Trắng khi hover) === */
        .btn-register {
          color: #7018a3ff;
          border-color: #7018a3ff;
        }
        .btn-register::before {
          background-color: #7018a3ff; /* Sóng màu tím */
        }
        .btn-register:hover span {
          color: white; /* Chữ chuyển sang trắng */
        }

        /* === STYLE CHO NÚT ĐĂNG NHẬP === */
        .btn-login {
          color: #000000ff;
          margin-right: 20px;
          border-color: #bababaff;
        }
        .btn-login::before {
          background-color: #000000ff; /* Sóng màu xám nhạt */
        }
        .btn-login:hover {
          border: 1px solid #000000ff;
        }
        .btn-login:hover span {
          color: #dbdbdbff;
        }

      `}</style>
      {/* ---------------------------------------- */}

      <div>
        <img 
          src={logoImage} 
          alt="TROBA9 Logo" 
          style={{ 
            height: '50px', 
            width: 'auto',  
            objectFit: 'contain',
            display: 'block'
          }} 
        />
      </div>

      <nav style={{ display: 'flex', alignItems: 'center' }}>
        
        {/* Nút Đăng Nhập */}
        <Link to="/login" className="wave-btn btn-login">
          <span>ĐĂNG NHẬP</span>
        </Link>
        
        {/* Nút Đăng Ký */}
        <Link to="/register" className="wave-btn btn-register">
          <span>ĐĂNG KÝ</span>
        </Link>

      </nav>
    </header>
  );
}

// Nội dung trang chủ
function LandingPage() {
  return (
    <div>
      <LandingHeader />

      {/* Phần Hero */}
      <section style={{
        textAlign: 'center',
        padding: '80px 20px',
        backgroundColor: '#f9f9f9'
      }}>
        <h1 style={{ fontSize: '2.5rem', margin: '0 0 20px 0', color: '#333' }}>
          QUẢN LÝ NHÀ TRỌ CÙNG TROBA9
        </h1>
        <p style={{ fontSize: '1.2rem', color: '#555', marginBottom: '40px' }}>
          Sổ sách, Excel là siêu phẩm nào vậy? Vì nay đã có hệ thống của chúng tôi!
        </p>
        <div style={{
          width: '80%',
          height: '400px',
          backgroundColor: '#e0e0e0',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#888',
          borderRadius: '12px',
          boxShadow: '0 10px 20px rgba(0,0,0,0.05)'
        }}>
          (HÌNH ẢNH MINH HỌA CỦA BẠN SẼ Ở ĐÂY)
        </div>
      </section>

      {/* Phần Giới thiệu */}
      <section style={{
        textAlign: 'center',
        padding: '80px 20px',
      }}>
        <h2 style={{ fontSize: '2rem', marginBottom: '40px', color: '#333' }}>
          VỚI NHỮNG TÍNH NĂNG TUYỆT VỜI
        </h2>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', 
          gap: '30px', 
          maxWidth: '1200px', 
          margin: '0 auto' 
        }}>
           <div style={{padding: '30px', border: '1px solid #eee', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)'}}>
              <h3 style={{color: '#7018a3ff'}}>Quản lý phòng</h3>
              <p style={{color: '#666'}}>Theo dõi trạng thái phòng trống, đã thuê dễ dàng.</p>
           </div>
           <div style={{padding: '30px', border: '1px solid #eee', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)'}}>
              <h3 style={{color: '#7018a3ff'}}>Quản lý khách thuê</h3>
              <p style={{color: '#666'}}>Lưu trữ thông tin khách thuê, hợp đồng và giấy tờ.</p>
           </div>
           <div style={{padding: '30px', border: '1px solid #eee', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)'}}>
              <h3 style={{color: '#7018a3ff'}}>Hóa đơn & Thanh toán</h3>
              <p style={{color: '#666'}}>Tính tiền điện nước tự động và xuất hóa đơn nhanh chóng.</p>
           </div>
        </div>
      </section>
    </div>
  );
}

export default LandingPage;