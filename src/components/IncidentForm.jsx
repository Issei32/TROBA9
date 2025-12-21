import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogActions, DialogContent, DialogTitle, Button,
  TextField, Select, MenuItem, FormControl, Box,
  Typography, IconButton, Chip
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs'; 

// 1. IMPORT HOOK MỚI
import useImageUpload from '../hooks/useImageUpload';

const layoutStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '20px',
  marginTop: '10px'
};
const span2 = { gridColumn: 'span 2' };

const labelStyle = {
  fontWeight: 'bold', fontSize: '14px', marginBottom: '8px', color: '#000',
  display: 'block'
};

const inputStyle = {
  backgroundColor: '#F0F2F5', borderRadius: '8px',
  '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
  '&:hover .MuiOutlinedInput-notchedOutline': { border: 'none' },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { border: 'none' },
  '& .MuiInputBase-input': { padding: '12px 14px' }
};

const uploadBoxStyle = {
  backgroundColor: '#F0F2F5', borderRadius: '8px', height: '180px',
  display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
  cursor: 'pointer', border: '1px dashed #ccc', color: '#666', textAlign: 'center'
};

function IncidentForm({ open, onClose, onSubmit, rooms, contracts, tenants, initialData = null, readOnly = false }) {
  const { enqueueSnackbar } = useSnackbar();
  // 2. SỬ DỤNG HOOK UPLOAD
  const { uploadImage, uploading: isUploadingImage } = useImageUpload();
  const [phongId, setPhongId] = useState('');
  const [tenNguoiBao, setTenNguoiBao] = useState('');
  const [tieuDe, setTieuDe] = useState('');
  const [moTa, setMoTa] = useState('');
  const [loai, setLoai] = useState('Nội thất');
  const [images, setImages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const isEditMode = !!initialData;
  const filteredRooms = rooms.filter(r => r.trangThai === 'Đã thuê' || r.id === phongId);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setPhongId(initialData.phongId || '');
        setTenNguoiBao(initialData.tenNguoiBao || '');
        setTieuDe(initialData.tieuDe || '');
        setMoTa(initialData.moTa || '');
        setLoai(initialData.loai || 'Nội thất');
        setImages(initialData.anhMinhHoa || []);
      } else {
        setPhongId(''); setTenNguoiBao(''); setTieuDe(''); setMoTa('');
        setLoai('Nội thất'); setImages([]);
      }
    }
  }, [open, initialData]);

  // Tự động điền tên người báo khi chọn phòng
  useEffect(() => {
    if (phongId && !isEditMode && !readOnly) {
      const activeContract = contracts.find(c => c.phongId === phongId && c.trangThai === 'Hoạt động');
      if (activeContract) {
        const tenant = tenants.find(t => t.id === activeContract.nguoiDaiDienId);
        setTenNguoiBao(tenant ? tenant.hoTen : 'Không tìm thấy tên khách');
      } else {
        setTenNguoiBao('Phòng chưa có người thuê');
      }
    }
  }, [phongId, contracts, tenants, isEditMode, readOnly]);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (images.length + files.length > 4) {
      enqueueSnackbar('Chỉ được tải lên tối đa 4 ảnh!', { variant: 'warning' });
      return;
    }
    setImages(prev => [...prev, ...files]);
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handlePreviewImage = (img) => {
    const src = typeof img === 'string' ? img : URL.createObjectURL(img);
    setPreviewImage(src);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (readOnly) {
      onClose();
      return;
    }
    
    setIsLoading(true);
    try {
      // 3. LOGIC UPLOAD ẢNH MỚI
      const imageUrls = await Promise.all(images.map(async (img) => {
        if (typeof img === 'string') return img; 
        const url = await uploadImage(img); 
        return url;
      }));

      // Lọc bỏ các ảnh bị lỗi null (nếu có)
      const validImageUrls = imageUrls.filter(url => url !== null);

      const incidentData = {
        phongId, tenNguoiBao, tieuDe, moTa, loai, 
        anhMinhHoa: validImageUrls,
        ...(isEditMode ? {} : { trangThai: 'Mới', ngayBaoCao: new Date() })
      };

      await onSubmit(incidentData);
      onClose();
    } catch (error) {
      console.error(error);
      enqueueSnackbar('Có lỗi xảy ra!', { variant: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  // Trạng thái bận chung
  const isBusy = isLoading || isUploadingImage;

  return (
    <>
      <Dialog
        open={open} onClose={onClose} maxWidth="sm" fullWidth
        slotProps={{ paper: { sx: { borderRadius: '16px', padding: '10px', height: 'auto', maxHeight: '90vh' } } }}
      >
        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <DialogTitle sx={{ fontWeight: 'bold', textAlign: 'center', fontSize: '20px', borderBottom: '1px solid #f0f0f0' }}>
            {readOnly ? 'Chi tiết sự cố' : (isEditMode ? 'Cập nhật sự cố' : 'Báo cáo sự cố mới')}
          </DialogTitle>

          <DialogContent sx={{ flex: 1, overflowY: 'auto', paddingTop: '20px !important' }}>
            <div style={layoutStyle}>
              <div>
                <Typography sx={labelStyle}>Phòng</Typography>
                <FormControl fullWidth size="small">
                  <Select
                    value={phongId}
                    onChange={(e) => setPhongId(e.target.value)}
                    displayEmpty
                    disabled={isEditMode || readOnly}
                    sx={inputStyle}
                    MenuProps={{ PaperProps: { sx: { borderRadius: '8px', mt: 1 } } }}
                  >
                    <MenuItem value="" disabled><em>Chọn</em></MenuItem>
                    {filteredRooms.map(r => (
                      <MenuItem key={r.id} value={r.id}>
                        {r.maPhong}
                      </MenuItem>
                    ))}
                    {filteredRooms.length === 0 && (
                      <MenuItem disabled sx={{ fontSize: '13px', color: '#999' }}>
                        Không có phòng nào đang thuê
                      </MenuItem>
                    )}
                  </Select>
                </FormControl>
              </div>
              <div>
                <Typography sx={labelStyle}>Khách thuê</Typography>
                <TextField
                  value={tenNguoiBao} fullWidth size="small"
                  slotProps={{ input: { readOnly: true } }}
                  sx={{ ...inputStyle, '& .MuiInputBase-input': { color: '#666' } }}
                />
              </div>

              {/* === HIỂN THỊ THÔNG TIN NGƯỜI TẠO (NẾU CÓ) === */}
              {initialData?.createdBy && (
                <div style={span2}>
                  <Box sx={{ p: 1.5, bgcolor: '#f9f9f9', borderRadius: '8px', border: '1px solid #eee' }}>
                    <Typography variant="body2" sx={{ fontSize: '13px', color: '#555' }}>
                      <strong style={{color: '#333'}}>Tạo bởi:</strong> {initialData.createdBy.email}
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: '13px', color: '#555', mt: 0.5 }}>
                      <strong style={{color: '#333'}}>Thời gian:</strong> {initialData.createdAt ? dayjs(initialData.createdAt).format('DD/MM/YYYY HH:mm') : '---'}
                    </Typography>
                  </Box>
                </div>
              )}

              <div style={span2}>
                <Typography sx={labelStyle}>Tiêu đề</Typography>
                <TextField
                  value={tieuDe} onChange={(e) => setTieuDe(e.target.value)}
                  fullWidth required
                  slotProps={{ input: { readOnly: readOnly } }}
                  sx={inputStyle}
                />
              </div>
              <div style={span2}>
                <Typography sx={labelStyle}>Chi tiết sự cố</Typography>
                <TextField
                  value={moTa} onChange={(e) => setMoTa(e.target.value)}
                  fullWidth multiline rows={4}
                  slotProps={{ input: { readOnly: readOnly } }}
                  sx={inputStyle}
                />
              </div>
              <div style={span2}>
                <Typography sx={labelStyle}>Loại sự cố</Typography>
                <FormControl fullWidth>
                  <Select
                    value={loai} onChange={(e) => setLoai(e.target.value)}
                    disabled={readOnly}
                    sx={inputStyle}
                    MenuProps={{ PaperProps: { sx: { borderRadius: '8px', mt: 1 } } }}
                  >
                    <MenuItem value="Nội thất">Nội thất</MenuItem>
                    <MenuItem value="Điện nước">Điện nước</MenuItem>
                    <MenuItem value="Vệ sinh">Vệ sinh</MenuItem>
                    <MenuItem value="An ninh">An ninh</MenuItem>
                    <MenuItem value="Khác">Khác</MenuItem>
                  </Select>
                </FormControl>
              </div>

              <div style={span2}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, justifyContent: 'space-between' }}>
                  <Typography sx={{ ...labelStyle, mb: 0 }}>Ảnh sự cố <span style={{fontWeight: 'normal', color: '#888', fontSize: '12px'}}>(Tối đa 4 ảnh)</span></Typography>
                  {images.length > 0 && <Chip label={`${images.length}/4`} size="small" />}
                </Box>

                {images.length === 0 ? (
                  readOnly ? (
                    <Typography sx={{fontStyle: 'italic', color: '#888'}}>Không có hình ảnh đính kèm.</Typography>
                  ) : (
                    <Box component="label" sx={uploadBoxStyle}>
                      <CloudUploadIcon sx={{ fontSize: 60, color: '#ccc', mb: 1 }} />
                      <Typography variant="body2" fontWeight="bold" sx={{color: '#333'}}>Chưa có ảnh nào</Typography>
                      <Typography variant="caption">Nhấn vào đây để tải ảnh lên</Typography>
                      <input type="file" accept="image/*" hidden multiple onChange={handleImageChange} />
                    </Box>
                  )
                ) : (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {images.map((img, index) => (
                      <Box key={index} sx={{ width: 100, height: 100, position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid #ddd' }}>
                        <img src={typeof img === 'string' ? img : URL.createObjectURL(img)} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        
                        {/* Nút Xem ảnh Full */}
                        <IconButton
                          size="small"
                          onClick={() => handlePreviewImage(img)}
                          sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', bgcolor: 'rgba(0,0,0,0.4)', color: 'white', '&:hover': { bgcolor: 'rgba(0,0,0,0.6)' } }}
                        >
                          <VisibilityIcon />
                        </IconButton>

                        {/* Nút Xóa (chỉ hiện khi không readOnly) */}
                        {!readOnly && (
                          <IconButton
                            size="small" onClick={() => removeImage(index)}
                            sx={{ position: 'absolute', top: 2, right: 2, bgcolor: 'rgba(255,255,255,0.9)', p: 0.5, '&:hover': { bgcolor: 'white' } }}
                          >
                            <CloseIcon fontSize="small" color="error" />
                          </IconButton>
                        )}
                      </Box>
                    ))}
                    {!readOnly && images.length < 4 && (
                      <Button
                        variant="outlined" component="label"
                        sx={{ width: 100, height: 100, border: '2px dashed #ccc', borderRadius: '8px', color: '#666', flexDirection: 'column', textTransform: 'none', backgroundColor: '#fafafa' }}
                      >
                        <AddPhotoAlternateIcon />
                        <Typography variant="caption" sx={{mt:0.5}}>Thêm ảnh</Typography>
                        <input type="file" accept="image/*" hidden multiple onChange={handleImageChange} />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>

          <DialogActions sx={{ p: 3, pt: 1, justifyContent: 'flex-end', borderTop: '1px solid #f0f0f0' }}>
            <Button onClick={onClose} variant="text" sx={{ color: '#555', fontWeight: 'bold', mr: 2 }} disabled={isBusy}>
              {readOnly ? 'Đóng' : 'Hủy'}
            </Button>
            {!readOnly && (
              <Button
                type="submit" variant="contained" disabled={isBusy}
                sx={{ bgcolor: 'black', '&:hover': { bgcolor: '#333' }, px: 4, py: 1, borderRadius: '8px', fontWeight: 'bold' }}
              >
                {isBusy ? 'Đang lưu...' : 'Báo cáo'}
              </Button>
            )}
          </DialogActions>
        </Box>
      </Dialog>

      {/* Dialog Xem ảnh Full Size */}
      <Dialog
        open={!!previewImage}
        onClose={() => setPreviewImage(null)}
        maxWidth="lg"
        onClick={() => setPreviewImage(null)}
      >
        <Box sx={{ position: 'relative', bgcolor: 'black', display: 'flex', justifyContent: 'center' }}>
          <img src={previewImage} alt="Full Preview" style={{ maxWidth: '100%', maxHeight: '90vh', objectFit: 'contain' }} />
          <IconButton
            onClick={() => setPreviewImage(null)}
            sx={{ position: 'absolute', top: 10, right: 10, color: 'white', bgcolor: 'rgba(0,0,0,0.5)', '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' } }}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </Dialog>
    </>
  );
}

export default IncidentForm;