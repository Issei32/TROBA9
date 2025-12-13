// src/components/PaymentModal.jsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog, DialogActions, DialogContent, DialogTitle,
  Button, TextField, FormControl, InputLabel, Select, MenuItem,
  Typography, Box, IconButton
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import CloseIcon from '@mui/icons-material/Close';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';

// 1. IMPORT HOOK
import useImageUpload from '../hooks/useImageUpload';

const formatVND = (value) => (Number(value) || 0).toLocaleString('vi-VN') + ' đ';

// CSS Grid
const layoutStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '20px',
  marginTop: '10px'
};
const span2 = { gridColumn: 'span 2' };

function PaymentModal({ open, onClose, invoice, invoices = [], rooms = [], onSubmit }) {
  // 2. SỬ DỤNG HOOK
  const { uploadImage, uploading: isUploadingImage } = useImageUpload();

  // STATE CHỌN HÓA ĐƠN (Cho chế độ 2)
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null);

  const targetInvoice = useMemo(() => {
    if (invoice) return invoice; 
    if (selectedInvoiceId) return invoices.find(inv => inv.id === selectedInvoiceId); 
    return null;
  }, [invoice, selectedInvoiceId, invoices]);

  // State Form
  const [ngayThanhToan, setNgayThanhToan] = useState(dayjs());
  const [soTienTra, setSoTienTra] = useState(0);
  const [ghiChu, setGhiChu] = useState('');
  const [hinhThuc, setHinhThuc] = useState('Tiền mặt');
  const [tenNganHang, setTenNganHang] = useState('');
  const [stk, setStk] = useState('');
  const [viDienTu, setViDienTu] = useState('Momo');
  const [receiptFile, setReceiptFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      if (targetInvoice) {
        setSoTienTra(targetInvoice.conLai || 0);
        setGhiChu(targetInvoice.ghiChu || '');
      } else {
        setSoTienTra(0);
        setGhiChu('');
      }
      setNgayThanhToan(dayjs());
      setReceiptFile(null);
      setHinhThuc('Tiền mặt');
      setTenNganHang('');
      setStk('');
      setViDienTu('Momo');
    } else {
      setSelectedInvoiceId(null);
    }
  }, [targetInvoice, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetInvoice) return;
    if (Number(soTienTra) > targetInvoice.conLai) {
      alert("Số tiền thanh toán không được vượt quá số nợ còn lại!");
      return;
    }

    setIsLoading(true);
    let receiptUrl = '';

    // 3. UPLOAD ẢNH BIÊN LAI (NẾU CÓ)
    if (receiptFile) {
        const url = await uploadImage(receiptFile);
        if (url) receiptUrl = url;
    }

    const paymentData = {
      invoiceId: targetInvoice.id,
      ngayThanhToan: ngayThanhToan ? ngayThanhToan.format('YYYY-MM-DD') : '',
      soTienTra: Number(soTienTra),
      hinhThuc,
      ghiChu,
      anhBienLai: receiptUrl,
      thongTinChiTiet: {
        nganHang: hinhThuc === 'Chuyển khoản' ? tenNganHang : '',
        viDienTu: hinhThuc === 'Ví điện tử' ? viDienTu : '',
        soTaiKhoan: (hinhThuc === 'Chuyển khoản' || hinhThuc === 'Ví điện tử') ? stk : ''
      }
    };

    await onSubmit(paymentData);
    setIsLoading(false);
  };

  const unpaidInvoices = useMemo(() => invoices.filter(inv => inv.conLai > 0), [invoices]);
  const getRoomName = (phongId) => rooms.find(r => r.id === phongId)?.maPhong || '---';
  
  const isBusy = isLoading || isUploadingImage;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { height: '650px' } } }}>
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #eee', textAlign: 'center', flexShrink: 0, color: 'black' }}>
          {invoice ? `Thanh toán: ${invoice.maHoaDon}` : "Thêm thanh toán mới"}
        </DialogTitle>

        <DialogContent dividers sx={{ flex: 1, overflowY: 'auto' }}>
          {!invoice && (
            <Box sx={{ mb: 3 }}>
              <FormControl fullWidth>
                <InputLabel>Chọn hóa đơn cần thanh toán</InputLabel>
                <Select
                  value={selectedInvoiceId || ''}
                  label="Chọn hóa đơn cần thanh toán"
                  onChange={(e) => setSelectedInvoiceId(e.target.value)}
                >
                  {unpaidInvoices.map(inv => (
                    <MenuItem key={inv.id} value={inv.id}>
                      {inv.maHoaDon} - Phòng {getRoomName(inv.phongId)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          )}

          {targetInvoice && (
            <>
              {/* Tóm tắt */}
              <Box sx={{ backgroundColor: '#f5f7fa', p: 2, borderRadius: 2, mb: 3, border: '1px solid #e0e0e0' }}>
                <div style={layoutStyle}>
                  <div>
                    <Typography variant="caption" color="textSecondary" display="block">Mã hóa đơn</Typography>
                    <Typography variant="body2" fontWeight="bold">{targetInvoice.maHoaDon}</Typography>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <Typography variant="caption" color="textSecondary" display="block">Phòng</Typography>
                    <Typography variant="body2" fontWeight="bold">{getRoomName(targetInvoice.phongId)}</Typography>
                  </div>
                  <div style={{ ...span2, borderTop: '1px dashed #ccc', height: '1px', margin: '5px 0' }}></div>
                  <div>
                    <Typography variant="caption" color="textSecondary" display="block">Tổng tiền</Typography>
                    <Typography variant="body1" fontWeight="bold" color="black">{formatVND(targetInvoice.tongTien)}</Typography>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <Typography variant="caption" color="textSecondary" display="block">Đã thanh toán</Typography>
                    <Typography variant="body1" fontWeight="bold" color="green">{formatVND(targetInvoice.daThanhToan)}</Typography>
                  </div>
                  <div style={{ ...span2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '5px' }}>
                    <Typography variant="body1" fontWeight="bold" color="textSecondary">CÒN LẠI:</Typography>
                    <Typography variant="h5" fontWeight="bold" color="error">{formatVND(targetInvoice.conLai)}</Typography>
                  </div>
                </div>
              </Box>

              {/* Nhập liệu */}
              <div style={{ ...layoutStyle, marginTop: '10px' }}>
                <div style={span2}>
                  <TextField
                    label="Số tiền thanh toán (VND)*" type="number"
                    value={soTienTra} required autoFocus
                    onChange={(e) => setSoTienTra(e.target.value)} fullWidth
                    helperText={`Tối đa: ${formatVND(targetInvoice.conLai)}`}
                    slotProps={{ input: { sx: { fontWeight: 'bold', color: '#1976d2' } } }}
                  />
                </div>
                <div>
                  <FormControl fullWidth>
                    <InputLabel>Phương thức</InputLabel>
                    <Select value={hinhThuc} label="Phương thức" onChange={(e) => setHinhThuc(e.target.value)}>
                      <MenuItem value="Tiền mặt">Tiền mặt</MenuItem>
                      <MenuItem value="Chuyển khoản">Chuyển khoản</MenuItem>
                      <MenuItem value="Ví điện tử">Ví điện tử</MenuItem>
                    </Select>
                  </FormControl>
                </div>
                <div>
                  <DatePicker label="Ngày thanh toán*" value={ngayThanhToan} onChange={setNgayThanhToan} format="DD/MM/YYYY" slotProps={{ textField: { fullWidth: true } }} />
                </div>

                {hinhThuc === 'Chuyển khoản' && (
                  <>
                    <div><TextField label="Tên Ngân Hàng" value={tenNganHang} onChange={(e) => setTenNganHang(e.target.value)} fullWidth size="small"/></div>
                    <div><TextField label="Số Tài Khoản" value={stk} onChange={(e) => setStk(e.target.value)} fullWidth size="small"/></div>
                  </>
                )}
                {hinhThuc === 'Ví điện tử' && (
                  <>
                    <div><FormControl fullWidth size="small"><InputLabel>Loại ví</InputLabel><Select value={viDienTu} label="Loại ví" onChange={(e) => setViDienTu(e.target.value)}><MenuItem value="Momo">Momo</MenuItem></Select></FormControl></div>
                    <div><TextField label="Số Tài Khoản / SĐT" value={stk} onChange={(e) => setStk(e.target.value)} fullWidth size="small"/></div>
                  </>
                )}

                <div style={span2}>
                  <TextField label="Ghi chú" value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} fullWidth multiline rows={2} placeholder="Mã giao dịch, nội dung..." />
                </div>

                <div style={span2}>
                  <Typography variant="body2" sx={{mb: 1, fontWeight: 500}}>Ảnh biên lai:</Typography>
                  <Button variant="outlined" component="label" fullWidth sx={{ borderStyle: 'dashed', height: '60px', color: '#666' }} startIcon={<AddPhotoAlternateIcon />}>
                    {receiptFile ? "Đổi ảnh khác" : "Tải ảnh biên lai"}
                    <input type="file" accept="image/png, image/jpeg" hidden onChange={(e) => setReceiptFile(e.target.files[0])} />
                  </Button>
                  {receiptFile && (
                    <Box sx={{ mt: 1, position: 'relative', border: '1px solid #eee', borderRadius: 1, p: 1, display: 'flex', justifyContent: 'center' }}>
                      <img src={URL.createObjectURL(receiptFile)} alt="Biên lai" style={{ maxHeight: '150px', objectFit: 'contain' }} />
                      <IconButton size="small" sx={{ position: 'absolute', top: 5, right: 5, bgcolor: 'rgba(0,0,0,0.1)' }} onClick={() => setReceiptFile(null)}><CloseIcon fontSize="small" /></IconButton>
                    </Box>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ padding: '20px', borderTop: '1px solid #eee', justifyContent: 'space-between', flexShrink: 0 }}>
          <Button onClick={onClose} variant="outlined" disabled={isBusy}>HỦY BỎ</Button>
          <Button 
            type="submit" 
            variant="contained" 
            disabled={isBusy || (!invoice && !selectedInvoiceId)}
            sx={{ backgroundColor: 'black', '&:hover': { backgroundColor: '#333' }, px: 4 }}
          >
            {isBusy ? 'ĐANG XỬ LÝ...' : 'XÁC NHẬN'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default PaymentModal;