// src/pages/LandingPage.jsx
import { Link } from 'react-router-dom';
import logoImage from '../assets/logo.png'; 
import banner1 from '../assets/banner1.png';
import banner2 from '../assets/dashboard1.png';

// 1. IMPORT SLIDER VÀ CSS
import Slider from "react-slick";
import "slick-carousel/slick/slick.css"; 
import "slick-carousel/slick/slick-theme.css";

// Component Header
function LandingHeader() {
  return (
    <header style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '15px 40px', borderBottom: '1px solid #eee', backgroundColor: 'white'
    }}>
      <style>{`
        .wave-btn { position: relative; display: inline-block; padding: 10px 24px; font-weight: 700; text-decoration: none; border-radius: 999px; overflow: hidden; transition: all 0.3s ease; border: 2px solid transparent; z-index: 1; }
        .wave-btn span { position: relative; z-index: 2; transition: color 0.3s ease; }
        .wave-btn::before { content: ""; position: absolute; top: 100%; left: 0; width: 100%; height: 250%; background-color: #7018a3ff; border-radius: 40%; transition: all 0.6s ease; z-index: 1; transform: translateX(-50%) rotate(0deg); left: 50%; }
        .wave-btn:hover::before { top: -60%; transform: translateX(-50%) rotate(360deg); }
        .btn-register { color: #7018a3ff; border-color: #7018a3ff; }
        .btn-register::before { background-color: #7018a3ff; }
        .btn-register:hover span { color: white; }
        .btn-login { color: #000000ff; margin-right: 20px; border-color: #bababaff; }
        .btn-login::before { background-color: #000000ff; }
        .btn-login:hover { border: 1px solid #000000ff; }
        .btn-login:hover span { color: #dbdbdbff; }
        
        /* 2. CSS TÙY CHỈNH CHO SLIDER (Để ẩn nút Previous/Next mặc định nếu muốn hoặc chỉnh dot) */
        .slick-dots { bottom: 15px; }
        .slick-dots li button:before { color: white; font-size: 10px; opacity: 0.5; }
        .slick-dots li.slick-active button:before { color: white; opacity: 1; }
        .slick-prev, .slick-next { z-index: 10; width: 40px; height: 40px; }
        .slick-prev { left: 10px; }
        .slick-next { right: 10px; }
      `}</style>

      <div>
        <img src={logoImage} alt="TROBA9 Logo" style={{ height: '50px', width: 'auto', objectFit: 'contain', display: 'block' }} />
      </div>

      <nav style={{ display: 'flex', alignItems: 'center' }}>
        <Link to="/login" className="wave-btn btn-login"><span>ĐĂNG NHẬP</span></Link>
        <Link to="/register" className="wave-btn btn-register"><span>ĐĂNG KÝ</span></Link>
      </nav>
    </header>
  );
}

// Nội dung trang chủ
function LandingPage() {
  
  // 3. CẤU HÌNH SLIDER
  const settings = {
    dots: true,           // Hiển thị chấm tròn bên dưới
    infinite: true,       // Chạy vòng lặp vô tận
    speed: 800,           // Tốc độ chuyển ảnh (ms)
    slidesToShow: 1,      // Số ảnh hiện mỗi lần
    slidesToScroll: 1,    // Số ảnh trượt mỗi lần
    autoplay: true,       // Tự động chạy
    autoplaySpeed: 3000,  // Thời gian chờ mỗi ảnh (ms)
    arrows: true,         // Hiển thị mũi tên trái/phải (có thể tắt false nếu muốn gọn)
  };

  // Danh sách ảnh mẫu (Bạn thay bằng ảnh thật trong assets nhé)
  const slideImages = [
    banner1,
    banner2,
    "https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=2070&auto=format&fit=crop"      
  ];

  return (
    <div>
      <LandingHeader />

      {/* Phần Hero */}
      <section style={{ textAlign: 'center', padding: '80px 20px', backgroundColor: '#f9f9f9' }}>
        <h1 style={{ fontSize: '2.5rem', margin: '0 0 20px 0', color: '#333' }}>
          QUẢN LÝ NHÀ TRỌ CÙNG TROBA9
        </h1>
        <p style={{ fontSize: '1.2rem', color: '#555', marginBottom: '40px' }}>
          Sổ sách, Excel là siêu phẩm nào vậy? Vì nay đã có hệ thống của chúng tôi!
        </p>
        
        {/* --- KHỐI CHỨA SLIDER --- */}
        <div style={{
          width: '80%',
          maxWidth: '1000px',
          height: 'auto',
          aspectRatio: '16/9', // Giữ khung hình chữ nhật
          backgroundColor: '#e0e0e0',
          margin: '0 auto',
          borderRadius: '12px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
          overflow: 'hidden', // Bo tròn góc cho cả slider
          position: 'relative' // Để slider định vị đúng
        }}>
          
          {/* 4. COMPONENT SLIDER */}
          <Slider {...settings}>
            {slideImages.map((imgUrl, index) => (
              <div key={index} style={{ width: '100%', height: '100%' }}>
                <img 
                  src={imgUrl} 
                  alt={`Slide ${index + 1}`}
                  style={{
                    width: '100%',
                    height: '100%', // Quan trọng: Chiếm hết chiều cao khung cha
                    aspectRatio: '16/9', // Ép ảnh theo tỷ lệ khung
                    objectFit: 'cover',  // Cắt ảnh đẹp không bị méo
                    display: 'block'
                  }}
                />
              </div>
            ))}
          </Slider>

        </div>
      </section>

      {/* Phần Giới thiệu (GIỮ NGUYÊN) */}
      <section style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2 style={{ fontSize: '2rem', marginBottom: '40px', color: '#333' }}>
          VỚI NHỮNG TÍNH NĂNG TUYỆT VỜI
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '30px', maxWidth: '1200px', margin: '0 auto' }}>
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