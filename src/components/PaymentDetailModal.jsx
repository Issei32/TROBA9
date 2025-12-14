// src/components/PaymentDetailModal.jsx

import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Divider,
} from "@mui/material";
import dayjs from "dayjs";

const formatVND = (value) =>
  (Number(value) || 0).toLocaleString("vi-VN") + " đ";

// CSS Layout Thuần (2 cột)
const layoutStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "20px",
  marginTop: "10px",
  marginBottom: "10px",
};

function PaymentDetailModal({ open, onClose, transaction }) {
  if (!transaction) return null;

  // Helper hiển thị chi tiết
  const renderDetailInfo = () => {
    const { hinhThuc, thongTinChiTiet } = transaction;
    if (hinhThuc === "Chuyển khoản") {
      return (
        <>
          <div>
            <Typography variant="caption" color="textSecondary">
              Ngân hàng
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {thongTinChiTiet?.nganHang || "---"}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              Số tài khoản
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {thongTinChiTiet?.soTaiKhoan || "---"}
            </Typography>
          </div>
        </>
      );
    }
    if (hinhThuc === "Ví điện tử") {
      return (
        <>
          <div>
            <Typography variant="caption" color="textSecondary">
              Ví điện tử
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {thongTinChiTiet?.viDienTu || "---"}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              SĐT/TK
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {thongTinChiTiet?.soTaiKhoan || "---"}
            </Typography>
          </div>
        </>
      );
    }
    return (
      <div style={{ gridColumn: "1 / -1" }}>
        <Typography variant="body2" sx={{ fontStyle: "italic" }}>
          Thanh toán trực tiếp bằng tiền mặt
        </Typography>
      </div>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      // 1. Chiều cao cố định 600px
      slotProps={{ paper: { sx: { height: "600px" } } }}
    >
      <DialogTitle
        sx={{
          fontWeight: "bold",
          borderBottom: "1px solid #eee",
          textAlign: "center",
          flexShrink: 0,
        }}
      >
        Chi tiết giao dịch
      </DialogTitle>

      {/* 2. Nội dung cuộn được */}
      <DialogContent dividers sx={{ flex: 1, overflowY: "auto" }}>
        {/* GRID 2 CỘT */}
        <div style={layoutStyle}>
          {/* Hàng 1 */}
          <div>
            <Typography variant="caption" color="textSecondary">
              Mã hóa đơn
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {transaction.maHoaDon}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              Ngày thanh toán
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {dayjs(transaction.ngay).format("DD/MM/YYYY")}
            </Typography>
          </div>

          {/* Hàng 2 */}
          <div>
            <Typography variant="caption" color="textSecondary">
              Số tiền
            </Typography>
            <Typography variant="h6" fontWeight="bold" color="green">
              {formatVND(transaction.soTien)}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              Hình thức
            </Typography>
            <Box
              sx={{
                display: "inline-block",
                px: 1,
                py: 0.5,
                borderRadius: 1,
                mt: 0.5,
                bgcolor:
                  transaction.hinhThuc === "Tiền mặt" ? "#e0f2f1" : "#e3f2fd",
                color:
                  transaction.hinhThuc === "Tiền mặt" ? "#00695c" : "#1565c0",
                fontWeight: "bold",
                fontSize: "0.85rem",
              }}
            >
              {transaction.hinhThuc}
            </Box>
          </div>
        </div>

        <Divider sx={{ my: 2 }} />

        {/* Thông tin chi tiết (Grid 2 cột bên trong) */}
        <div style={layoutStyle}>{renderDetailInfo()}</div>

        <Divider sx={{ my: 2 }} />

        {/* === THÊM MỚI: HIỂN THỊ NGƯỜI TẠO === */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="textSecondary">
            Người tạo giao dịch
          </Typography>
          <Typography variant="body1" fontWeight="bold">
            {transaction.createdBy?.name || "Hệ thống"} 
            <span style={{ fontWeight: "normal", color: "#666", fontSize: "0.85rem", marginLeft: "5px" }}>
               ({transaction.createdBy?.email || "N/A"})
            </span>
          </Typography>
          <Typography variant="caption" color="textSecondary" sx={{ fontStyle: "italic" }}>
             Thời gian tạo: {transaction.thoiGianTao?.toDate ? dayjs(transaction.thoiGianTao.toDate()).format("DD/MM/YYYY HH:mm") : "---"}
          </Typography>
        </Box>
        
        <Divider sx={{ my: 2 }} />
        {/* ==================================== */}

        {/* Ghi chú (Full width) */}
        {transaction.ghiChu && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="textSecondary">
              Ghi chú
            </Typography>
            <Typography
              variant="body1"
              sx={{
                fontStyle: "italic",
                backgroundColor: "#f5f5f5",
                p: 1,
                borderRadius: 1,
              }}
            >
              "{transaction.ghiChu}"
            </Typography>
          </Box>
        )}

        {/* Ảnh biên lai (Full width, dưới cùng) */}
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: "bold" }}>
            Ảnh biên lai:
          </Typography>
          {transaction.anhBienLai ? (
            <Box
              sx={{
                border: "1px solid #eee",
                borderRadius: 2,
                overflow: "hidden",
                display: "flex",
                justifyContent: "center",
                bgcolor: "#f9f9f9",
                p: 2,
              }}
            >
              <img
                src={transaction.anhBienLai}
                alt="Biên lai"
                style={{
                  maxWidth: "100%",
                  maxHeight: "300px",
                  objectFit: "contain",
                }}
              />
            </Box>
          ) : (
            <Typography
              variant="body2"
              color="textSecondary"
              sx={{ fontStyle: "italic", textAlign: "center", py: 2 }}
            >
              (Không có ảnh biên lai)
            </Typography>
          )}
        </Box>
      </DialogContent>

      {/* Footer dính đáy */}
      <DialogActions
        sx={{ padding: "16px", borderTop: "1px solid #eee", flexShrink: 0 }}
      >
        <Button
          onClick={onClose}
          variant="contained"
          sx={{
            bgcolor: "black",
            "&:hover": { bgcolor: "#333" },
            width: "100%",
          }}
        >
          Đóng
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default PaymentDetailModal;