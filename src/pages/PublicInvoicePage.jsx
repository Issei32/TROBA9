// src/pages/PublicInvoicePage.jsx

import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/firebase";

const formatVND = (value) =>
  (Number(value) || 0).toLocaleString("vi-VN") + " đ";

function PublicInvoicePage() {
  const { id } = useParams(); // Lấy ID hóa đơn từ URL
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roomName, setRoomName] = useState("...");

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const docRef = doc(db, "hoa-don", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setInvoice(data);

          // Lấy tên phòng
          if (data.phongId) {
            const roomRef = doc(db, "phong-tro", data.phongId);
            const roomSnap = await getDoc(roomRef);
            if (roomSnap.exists()) {
              setRoomName(roomSnap.data().maPhong);
            }
          }
        } else {
          alert("Không tìm thấy hóa đơn!");
        }
      } catch (error) {
        console.error("Lỗi:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchInvoice();
  }, [id]);

  if (loading)
    return (
      <div style={{ textAlign: "center", marginTop: "50px" }}>
        Đang tải hóa đơn...
      </div>
    );
  if (!invoice)
    return (
      <div style={{ textAlign: "center", marginTop: "50px" }}>
        Hóa đơn không tồn tại.
      </div>
    );

  return (
    <div
      style={{
        backgroundColor: "#51a4afff",
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      {/* Tờ Hóa Đơn */}
      <div
        style={{
          width: "600px",
          minHeight: "800px",
          height: "fit-content",
          backgroundColor: "white",
          padding: "40px",
          boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
          fontFamily: "Arial, sans-serif",
          color: "#333",
          position: "relative",
          borderRadius: "4px",
          boxSizing: "border-box",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "10px" }}>
          <h1
            style={{
              fontSize: "32px",
              fontWeight: "bold",
              margin: "0 0 5px 0",
            }}
          >
            NHÀ TRỌ TROBA9
          </h1>
          <p style={{ fontSize: "18px", color: "#999", margin: 0 }}>
            {invoice.maHoaDon}
          </p>
        </div>

        <div
          style={{
            textAlign: "center",
            marginBottom: "30px",
            fontWeight: "bold",
            fontSize: "16px",
          }}
        >
          XIN THÔNG BÁO TIỀN TRỌ THÁNG {invoice.thang} NĂM {invoice.nam}
        </div>

        {/* Nội dung */}
        <div style={{ fontSize: "16px", lineHeight: "1.8" }}>
          <div style={{ marginBottom: "10px" }}>
            <strong>Phòng: </strong> {roomName}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderBottom: "1px dashed #ccc",
              paddingBottom: "5px",
            }}
          >
            <span>Tiền phòng cố định:</span>
            <span>{formatVND(invoice.tienPhong)}</span>
          </div>

          {/* Phí dịch vụ (Chỉ hiện nếu có) */}
          {invoice.phiDichVu && invoice.phiDichVu.length > 0 && (
            <div style={{ marginTop: "10px" }}>
              <div>
                <strong>Phí dịch vụ:</strong>
              </div>
              <ul style={{ margin: "5px 0 10px 20px", padding: 0 }}>
                {invoice.phiDichVu.map((fee, index) => (
                  <li
                    key={index}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "5px",
                    }}
                  >
                    <span>{fee.ten}</span>
                    <span>{formatVND(fee.gia)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Tiền điện */}
          <div style={{ marginTop: "15px" }}>
            <div>
              <strong>Tiền điện:</strong>
            </div>
            <div
              style={{ paddingLeft: "20px", fontSize: "14px", color: "#555" }}
            >
              • Số điện cũ: {invoice.chiSoDienDau} - Số điện mới:{" "}
              {invoice.chiSoDienCuoi} <br />• Số điện đã dùng:{" "}
              {invoice.soDienDaSuDung} kWh <br />• Thành tiền:{" "}
              <strong>{formatVND(invoice.tienDien)}</strong>
            </div>
          </div>

          {/* Tiền nước */}
          <div
            style={{
              marginTop: "15px",
              display: "flex",
              justifyContent: "space-between",
              borderBottom: "1px dashed #ccc",
              paddingBottom: "5px",
            }}
          >
            <strong>Tiền nước:</strong>
            <span>{formatVND(invoice.tienNuoc)}</span>
          </div>

          {/* Tổng kết */}
          <div
            style={{
              marginTop: "30px",
              borderTop: "2px solid #333",
              paddingTop: "15px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: "10px",
                fontSize: "18px",
              }}
            >
              <strong>Tổng tiền phải thu:</strong>
              <strong>{formatVND(invoice.tongTien)}</strong>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                color: "green",
              }}
            >
              <span>Đã thanh toán:</span>
              <span>{formatVND(invoice.daThanhToan)}</span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                color: "red",
                fontWeight: "bold",
                marginTop: "5px",
              }}
            >
              <span>Còn lại:</span>
              <span>{formatVND(invoice.conLai)}</span>
            </div>
          </div>

          <div style={{ marginTop: "20px", textAlign: "right" }}>
            <strong>Trạng thái: </strong>
            <span
              style={{
                color: invoice.trangThai === "Đã thanh toán" ? "green" : "red",
                textTransform: "uppercase",
                fontWeight: "bold",
              }}
            >
              {invoice.trangThai}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            marginTop: "50px",
            textAlign: "center",
            fontStyle: "italic",
            color: "#666",
            fontSize: "14px",
          }}
        >
          <p>
            Mọi vấn đề thắc mắc xin liên hệ trực tiếp đến chủ nhà trọ TROBA9 để
            được giải đáp!
          </p>
          <h3 style={{ color: "#000", marginTop: "10px" }}>
            Xin chân thành cảm ơn!
          </h3>
        </div>
      </div>
    </div>
  );
}

export default PublicInvoicePage;
