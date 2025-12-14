// src/components/RoomForm.jsx

import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogActions, DialogContent, DialogTitle,
  Button, TextField, Select, MenuItem, InputLabel,
  FormControl, Tabs, Tab, Box, Typography, IconButton, Chip
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

// Import Hook
import useImageUpload from '../hooks/useImageUpload';

// Import Firebase
import { db } from '../firebase/firebase';
import { collection, query, where, getDocs } from "firebase/firestore";
// 1. IMPORT USE SNACKBAR
import { useSnackbar } from 'notistack';

// CSS LAYOUT
const layoutStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr 1fr 1fr',
  gap: '20px',
  marginTop: '10px'
};
const span2 = { gridColumn: 'span 2' };
const span4 = { gridColumn: 'span 4' };

// STYLE TÙY CHỈNH
const labelStyle = {
  fontWeight: 'bold',
  fontSize: '14px',
  marginBottom: '5px',
  color: '#000',
  display: 'block'
};

const uploadBoxStyle = {
  backgroundColor: '#F0F2F5',
  borderRadius: '8px',
  height: '250px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  cursor: 'pointer',
  border: '1px dashed #ccc',
  color: '#666',
  textAlign: 'center'
};

function RoomForm({ open, onClose, onSubmit, initialData = null }) {
  // 2. KHỞI TẠO SNACKBAR
  const { enqueueSnackbar } = useSnackbar();

  // Hook upload ảnh
  const { uploadImage, uploading: isUploadingImage } = useImageUpload();

  const [activeTab, setActiveTab] = useState(0);
  const [maPhong, setMaPhong] = useState('');
  const [trangThai, setTrangThai] = useState('Trống');
  const [dienTich, setDienTich] = useState(0);
  const [soNguoi, setSoNguoi] = useState(1);
  const [giaThue, setGiaThue] = useState(0);
  const [tienCoc, setTienCoc] = useState(0);
  const [moTa, setMoTa] = useState('');
  const [images, setImages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const isEditMode = initialData !== null;

  // Load dữ liệu
  useEffect(() => {
    if (isEditMode && open) {
      setMaPhong(initialData.maPhong || '');
      setTrangThai(initialData.trangThai || 'Trống');
      setDienTich(initialData.dienTich || 0);
      setSoNguoi(initialData.soNguoiToiDa || 1);
      setGiaThue(initialData.gia || 0);
      setTienCoc(initialData.tienCoc || 0);
      setMoTa(initialData.moTa || '');
      setImages(initialData.imageUrls || []); 
    } else if (!isEditMode && open) {
      // Reset form
      setMaPhong('');
      setTrangThai('Trống');
      setDienTich(0);
      setSoNguoi(1);
      setGiaThue(0);
      setTienCoc(0);
      setMoTa('');
      setImages([]);
    }
  }, [initialData, isEditMode, open]);

  // === HÀM HELPER ĐỊNH DẠNG TIỀN ===
  const formatCurrency = (value) => {
    if (!value) return '';
    return Number(value).toLocaleString('vi-VN');
  };

  // === HÀM KIỂM TRA TRÙNG MÃ PHÒNG ===
  const checkDuplicateCode = async (code) => {
    try {
      const q = query(collection(db, "phong-tro"), where("maPhong", "==", code));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) return false; // Không trùng

      // Nếu đang sửa, cho phép trùng với chính nó (kiểm tra ID)
      if (isEditMode && initialData) {
        const isSelf = querySnapshot.docs.some(doc => doc.id === initialData.id);
        if (isSelf && querySnapshot.size === 1) return false; 
      }

      return true; // Có trùng
    } catch (error) {
      console.error("Lỗi kiểm tra trùng mã:", error);
      return false; // Giả sử không trùng nếu lỗi mạng để không chặn
    }
  };

  const handleImageChange = (event) => {
    const files = Array.from(event.target.files);
    if (images.length + files.length > 4) {
      alert("Chỉ được tải lên tối đa 4 ảnh!");
      return;
    }
    setImages(prev => [...prev, ...files]);
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsLoading(true);

    // 3. KIỂM TRA TRÙNG MÃ VÀ DÙNG SNACKBAR
    const isDuplicate = await checkDuplicateCode(maPhong);
    if (isDuplicate) {
        enqueueSnackbar(`Mã phòng "${maPhong}" đã tồn tại! Vui lòng đặt mã khác.`, { variant: 'error' });
        setIsLoading(false);
        return;
    }

    try {
      // Logic upload ảnh
      const finalImageUrls = await Promise.all(images.map(async (img) => {
        if (typeof img === 'string') return img;
        const url = await uploadImage(img);
        return url || null;
      }));

      const validImageUrls = finalImageUrls.filter(url => url !== null);

      const roomData = {
        maPhong,
        trangThai,
        dienTich: Number(dienTich),
        soNguoiToiDa: Number(soNguoi),
        gia: Number(giaThue),
        tienCoc: Number(tienCoc),
        moTa,
        imageUrls: validImageUrls
      };

      await onSubmit(roomData);
      setIsLoading(false);
    } catch (err) {
      console.error(err);
      setIsLoading(false);
    }
  };

  const isBusy = isLoading || isUploadingImage;

  // Xử lý focus/blur để UX nhập số tốt hơn (xóa số 0 đầu)
  const handleFocus = (val, setVal) => { if (val === 0 || val === '0') setVal(''); };
  const handleBlur = (val, setVal) => { if (val === '' || val === null || isNaN(Number(val))) setVal(0); };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="sm" 
      fullWidth
      slotProps={{ paper: { sx: { height: '650px', borderRadius: '16px', padding: '10px' } } }}
    >
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <DialogTitle sx={{ fontWeight: 'bold', flexShrink: 0, color: 'black', fontSize: '1.5rem', borderBottom: '1px solid #f0f0f0' }}>
          {isEditMode ? 'Chỉnh sửa phòng' : 'Thêm phòng mới'}
        </DialogTitle>

        <DialogContent sx={{ flex: 1, overflowY: 'auto', pt: 2 }}>
          {/* TABS */}
          <Box sx={{ borderBottom: 1, borderColor: 'divider', marginBottom: 2 }}>
            <Tabs 
              value={activeTab} 
              onChange={(e, newValue) => setActiveTab(newValue)}
              variant="fullWidth"
              textColor="inherit"
              indicatorColor="primary"
              sx={{ '& .MuiTab-root': { fontWeight: 'bold' }, '& .Mui-selected': { color: 'black' } }}
            >
              <Tab label="Thông tin" />
              <Tab label="Ảnh phòng" />
            </Tabs>
          </Box>

          {/* TAB 0: THÔNG TIN */}
          {activeTab === 0 && (
            <div style={layoutStyle}>
              <div style={span2}><TextField label="Mã phòng*" value={maPhong} onChange={(e) => setMaPhong(e.target.value)} fullWidth required /></div>
              <div style={span2}>
                <FormControl fullWidth>
                  <InputLabel>Trạng thái</InputLabel>
                  <Select value={trangThai} label="Trạng thái" onChange={(e) => setTrangThai(e.target.value)}>
                    <MenuItem value="Trống">Trống</MenuItem>
                    <MenuItem value="Đã thuê">Đã thuê</MenuItem>
                    <MenuItem value="Đang sửa chữa">Đang sửa chữa</MenuItem>
                  </Select>
                </FormControl>
              </div>
              <div style={span2}><TextField label="Diện tích (m²)" type="number" value={dienTich} onChange={(e) => setDienTich(e.target.value)} onFocus={() => handleFocus(dienTich, setDienTich)} onBlur={() => handleBlur(dienTich, setDienTich)} fullWidth /></div>
              <div style={span2}><TextField label="Số người tối đa" type="number" value={soNguoi} onChange={(e) => setSoNguoi(e.target.value)} fullWidth /></div>
              
              {/* GIÁ THUÊ CÓ HELPER TEXT */}
              <div style={span2}>
                <TextField 
                  label="Giá thuê (VND)*" 
                  type="number" 
                  value={giaThue} 
                  onChange={(e) => setGiaThue(e.target.value)} 
                  onFocus={() => handleFocus(giaThue, setGiaThue)}
                  onBlur={() => handleBlur(giaThue, setGiaThue)}
                  fullWidth 
                  required
                  helperText={giaThue ? `${formatCurrency(giaThue)}` : ''}
                  FormHelperTextProps={{ sx: { color: 'rgba(166, 166, 166, 1)', fontWeight: 'bold' } }}
                />
              </div>

              {/* TIỀN CỌC CÓ HELPER TEXT */}
              <div style={span2}>
                <TextField 
                  label="Tiền cọc (VND)" 
                  type="number" 
                  value={tienCoc} 
                  onChange={(e) => setTienCoc(e.target.value)} 
                  onFocus={() => handleFocus(tienCoc, setTienCoc)}
                  onBlur={() => handleBlur(tienCoc, setTienCoc)}
                  fullWidth 
                  helperText={tienCoc ? `${formatCurrency(tienCoc)}` : ''}
                  FormHelperTextProps={{ sx: { color: 'rgba(166, 166, 166, 1)', fontWeight: 'bold' } }}
                />
              </div>

              <div style={span4}><TextField label="Mô tả" value={moTa} onChange={(e) => setMoTa(e.target.value)} multiline rows={3} fullWidth /></div>
            </div>
          )}

          {/* TAB 1: ẢNH PHÒNG */}
          {activeTab === 1 && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, justifyContent: 'space-between' }}>
                <Typography sx={{ ...labelStyle, mb: 0 }}>Danh sách ảnh <span style={{fontWeight:'normal', color: '#888', fontSize: '12px'}}>(Tối đa 4 ảnh)</span></Typography>
                {images.length > 0 && <Chip label={`${images.length}/4`} size="small" />}
              </Box>

              {images.length === 0 && (
                <Box component="label" sx={uploadBoxStyle}>
                  <CloudUploadIcon sx={{ fontSize: 60, color: '#ccc', mb: 1 }} />
                  <Typography variant="body2" fontWeight="bold" sx={{color: '#333'}}>Chưa có ảnh nào</Typography>
                  <Typography variant="caption">Nhấn vào đây để tải ảnh phòng lên</Typography>
                  <input type="file" accept="image/png, image/jpeg" multiple hidden onChange={handleImageChange} />
                </Box>
              )}

              {images.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {images.map((img, index) => (
                    <Box key={index} sx={{ width: 100, height: 100, position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid #ddd' }}>
                      <img 
                        src={typeof img === 'string' ? img : URL.createObjectURL(img)} 
                        alt="preview" 
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                      />
                      <IconButton 
                        size="small" 
                        onClick={() => removeImage(index)}
                        sx={{ position: 'absolute', top: 2, right: 2, bgcolor: 'rgba(255,255,255,0.9)', p: 0.5, '&:hover': { bgcolor: 'white' } }}
                      >
                        <CloseIcon fontSize="small" color="error" />
                      </IconButton>
                    </Box>
                  ))}
                  {images.length < 4 && (
                    <Button 
                      variant="outlined" component="label" 
                      sx={{ width: 100, height: 100, border: '2px dashed #ccc', borderRadius: '8px', color: '#666', flexDirection: 'column', textTransform: 'none', backgroundColor: '#fafafa' }}
                    >
                      <AddPhotoAlternateIcon />
                      <Typography variant="caption" sx={{mt:0.5}}>Thêm ảnh</Typography>
                      <input type="file" accept="image/png, image/jpeg" multiple hidden onChange={handleImageChange} />
                    </Button>
                  )}
                </div>
              )}
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ padding: '24px', flexShrink: 0, borderTop: '1px solid #f0f0f0' }}>
          <Button onClick={onClose} variant="outlined" disabled={isBusy} sx={{ color: '#555', borderColor: '#ccc' }}>HỦY</Button>
          <Button 
            type="submit" 
            variant="contained" 
            disabled={isBusy}
            sx={{ backgroundColor: 'black', '&:hover': { backgroundColor: '#333' }, px: 4 }}
          >
            {isBusy ? 'ĐANG XỬ LÝ...' : (isEditMode ? 'LƯU' : 'THÊM')}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default RoomForm;