// src/components/ConfirmDialog.jsx

import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Button,
} from "@mui/material";

/*
  Component Hộp thoại xác nhận (Dùng cho Xóa, Đăng xuất...)
  Props:
  - open: (boolean) Trạng thái mở/đóng
  - title: (string) Tiêu đề (VD: Cảnh báo)
  - content: (string) Nội dung chi tiết
  - onConfirm: (function) Hàm chạy khi bấm Đồng ý/OK
  - onClose: (function) Hàm chạy khi bấm Hủy/Cancel
*/
function ConfirmDialog({ open, onClose, onConfirm, title, content }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs" // Kích thước nhỏ gọn
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: "12px",
            overflow: "hidden",
          },
        },
      }}
    >
      {/* Header màu xám đậm */}
      <DialogTitle
        sx={{
          backgroundColor: "#333",
          color: "white",
          textAlign: "center",
          fontWeight: "bold",
          fontSize: "1.1rem",
          padding: "12px",
        }}
      >
        {title || "Xác nhận"}
      </DialogTitle>

      {/* Nội dung */}
      <DialogContent
        sx={{ padding: "24px !important", textAlign: "center", mt: 1 }}
      >
        <DialogContentText sx={{ color: "#333", fontSize: "1rem" }}>
          {content}
        </DialogContentText>
      </DialogContent>

      {/* Nút bấm */}
      <DialogActions
        sx={{
          justifyContent: "center",
          padding: "0 20px 20px 20px",
          gap: "15px",
        }}
      >
        <Button
          onClick={onClose}
          variant="outlined"
          sx={{
            color: "#555",
            borderColor: "#ccc",
            "&:hover": { borderColor: "#999", backgroundColor: "#f5f5f5" },
            minWidth: "100px",
            borderRadius: "8px",
          }}
        >
          Hủy bỏ
        </Button>

        <Button
          onClick={onConfirm}
          variant="contained"
          sx={{
            backgroundColor: "#d32f2f", // Màu đỏ cho hành động nguy hiểm (Xóa)
            "&:hover": { backgroundColor: "#b71c1c" },
            minWidth: "100px",
            fontWeight: "bold",
            borderRadius: "8px",
          }}
        >
          Đồng ý
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default ConfirmDialog;
