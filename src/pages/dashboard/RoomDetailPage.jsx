// src/pages/dashboard/RoomDetailPage.jsx

import React, { useState, useEffect } from 'react'; // Sửa: Thêm 'useEffect'
import { useDashboardData } from '../../layouts/MainLayout';
import { useParams, Link } from 'react-router-dom';

function RoomDetailPage() {
  const { id } = useParams();
  const { rooms, loading } = useDashboardData();
  const [mainImage, setMainImage] = useState(null);

  // 1. Tìm phòng cụ thể (giữ nguyên)
  const room = rooms.find(r => r.id === id);

  // 2. === SỬA LỖI LOGIC TÌM ẢNH ===
  // Tìm mảng ảnh (tương thích cả cũ và mới)
  let images = []; // Mặc định là mảng rỗng
  if (room) {
    if (room.imageUrls && room.imageUrls.length > 0) {
      // Ưu tiên 1: Dùng mảng MỚI (nếu có)
      images = room.imageUrls;
    } else if (room.imageUrl) {
      // Ưu tiên 2: Dùng chuỗi CŨ (bọc nó vào 1 mảng)
      images = [room.imageUrl];
    }
  }
  // Chỉ lấy 4 ảnh đầu tiên
  const thumbnailImages = images.slice(0, 4); 

  // 3. Tự động set ảnh chính khi 'room' được tải
  // (Chúng ta dùng 'useEffect' để làm việc này)
  useEffect(() => {
    if (images.length > 0) {
      setMainImage(images[0]); // Đặt ảnh đầu tiên làm ảnh chính
    } else {
      setMainImage(null); // Nếu không có ảnh, set là null
    }
    // Chạy lại khi 'images' (hoặc 'room') thay đổi
  }, [room]); // 'room' là đủ vì 'images' được tính từ 'room'

  // 4. Xử lý khi đang tải hoặc không tìm thấy phòng (giữ nguyên)
  if (loading) {
    return <h1>Đang tải...</h1>;
  }
  if (!room) {
    return (
      <div>
        <h1>Không tìm thấy phòng</h1>
        <Link to="/dashboard/phong">Quay lại danh sách</Link>
      </div>
    );
  }

  // (Phần JSX render giữ nguyên)
  return (
    <div className="detail-page-container">
      <h1 className="detail-title">{room.maPhong}</h1>

      <div className="detail-layout">
        
        {/* CỘT TRÁI (Hình ảnh) */}
        <div className="detail-gallery">
          {/* Ảnh chính (to) */}
          <div className="main-image-container">
            {mainImage ? (
              <img src={mainImage} alt="Ảnh chính" />
            ) : (
              <div className="placeholder-image">Chưa có ảnh</div>
            )}
          </div>
          
          {/* 3 ảnh nhỏ (thumbnail) */}
          <div className="thumbnail-container">
            {/* 5. Dùng mảng 'thumbnailImages' đã được lọc */}
            {thumbnailImages.map((imgUrl, index) => (
              <div 
                key={index}
                className={`thumbnail-image ${imgUrl === mainImage ? 'active' : ''}`}
                onClick={() => setMainImage(imgUrl)}
              >
                <img src={imgUrl} alt={`Ảnh nhỏ ${index + 1}`} />
              </div>
            ))}
          </div>
        </div>

        {/* CỘT PHẢI (Thông tin) */}
        <div className="detail-info">
          <div className="info-table">
            {/* (Các dòng thông tin giữ nguyên) */}
            <div className="info-row">
              <span className="info-label">Mã phòng</span>
              <span className="info-value">{room.maPhong || '---'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Diện tích</span>
              <span className="info-value">{room.dienTich || '---'} m²</span>
            </div>
            <div className="info-row">
              <span className="info-label">Số người tối đa</span>
              <span className="info-value">{room.soNguoiToiDa || '---'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Trạng thái phòng</span>
              <span className="info-value">{room.trangThai || '---'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Tiền cọc</span>
              <span className="info-value">{(room.tienCoc || 0).toLocaleString('vi-VN')} VND</span>
            </div>
            <div className="info-row price">
              <span className="info-label">Giá thuê</span>
              <span className="info-value">
                {(room.gia || 0).toLocaleString('vi-VN')} VND
              </span>
            </div>
          </div>

          {/* Mô tả */}
          <div className="description-section">
            <h3>Mô tả phòng</h3>
            <p>{room.moTa || 'Không có mô tả.'}</p>
          </div>
        </div>

      </div>
    </div>
  );
}

export default RoomDetailPage;