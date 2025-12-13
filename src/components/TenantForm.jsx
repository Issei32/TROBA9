// src/components/TenantForm.jsx

import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogActions, DialogContent, DialogTitle,
  Button, TextField, Select, MenuItem, InputLabel,
  FormControl, Tabs, Tab, Box
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';

// 1. IMPORT HOOK
import useImageUpload from '../hooks/useImageUpload';

// CSS LAYOUT
const layoutStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '20px',
  marginTop: '10px'
};

function TenantForm({ open, onClose, onSubmit, initialData = null }) {
  // 2. SỬ DỤNG HOOK
  const { uploadImage, uploading: isUploadingImage } = useImageUpload();

  const [activeTab, setActiveTab] = useState(0);
  
  // State
  const [hoTen, setHoTen] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');
  const [email, setEmail] = useState('');
  const [cccd, setCccd] = useState('');
  const [ngaySinh, setNgaySinh] = useState(null);
  const [gioiTinh, setGioiTinh] = useState('Nam');
  const [queQuan, setQueQuan] = useState('');
  const [ngheNghiep, setNgheNghiep] = useState('');
  
  // Ảnh
  const [cccdFileFront, setCccdFileFront] = useState(null);
  const [cccdFileBack, setCccdFileBack] = useState(null);
  const [oldCccdUrlFront, setOldCccdUrlFront] = useState('');
  const [oldCccdUrlBack, setOldCccdUrlBack] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const isEditMode = initialData !== null;

  // Auto-fill
  useEffect(() => {
    if (isEditMode && open) {
      setHoTen(initialData.hoTen || '');
      setSoDienThoai(initialData.soDienThoai || '');
      setEmail(initialData.email || '');
      setCccd(initialData.cccd || '');
      setNgaySinh(initialData.ngaySinh ? dayjs(initialData.ngaySinh) : null);
      setGioiTinh(initialData.gioiTinh || 'Nam');
      setQueQuan(initialData.queQuan || '');
      setNgheNghiep(initialData.ngheNghiep || '');
      setOldCccdUrlFront(initialData.cccdUrlFront || '');
      setOldCccdUrlBack(initialData.cccdUrlBack || '');
    } else if (!isEditMode && open) {
      setHoTen('');
      setSoDienThoai('');
      setEmail('');
      setCccd('');
      setNgaySinh(null);
      setGioiTinh('Nam');
      setQueQuan('');
      setNgheNghiep('');
      setCccdFileFront(null);
      setCccdFileBack(null);
      setOldCccdUrlFront('');
      setOldCccdUrlBack('');
    }
  }, [initialData, isEditMode, open]);

  // Handle Submit
  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsLoading(true);

    try {
      let cccdUrlFront = oldCccdUrlFront;
      let cccdUrlBack = oldCccdUrlBack;

      // 3. UPLOAD ẢNH MẶT TRƯỚC (NẾU CÓ)
      if (cccdFileFront) {
        const url = await uploadImage(cccdFileFront);
        if (url) cccdUrlFront = url;
      }

      // 4. UPLOAD ẢNH MẶT SAU (NẾU CÓ)
      if (cccdFileBack) {
        const url = await uploadImage(cccdFileBack);
        if (url) cccdUrlBack = url;
      }

      const tenantData = {
        hoTen, soDienThoai, email, cccd,
        ngaySinh: ngaySinh ? ngaySinh.format('YYYY-MM-DD') : '',
        gioiTinh, queQuan, ngheNghiep,
        cccdUrlFront, cccdUrlBack,
        trangThai: initialData?.trangThai || 'Chưa thuê',
      };

      await onSubmit(tenantData);
      setIsLoading(false);
    } catch (err) {
      console.error(err);
      alert("Có lỗi xảy ra khi xử lý dữ liệu.");
      setIsLoading(false);
    }
  };

  const renderPreview = (file, oldUrl) => {
    const style = { width: '100%', height: '150px', objectFit: 'cover', marginTop: '15px', borderRadius: '4px' };
    if (file) return <img src={URL.createObjectURL(file)} alt="Preview" style={style} />;
    if (oldUrl) return <img src={oldUrl} alt="Current" style={style} />;
    return <Box sx={{ ...style, backgroundColor: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888' }}>Chưa có ảnh</Box>;
  };

  const isBusy = isLoading || isUploadingImage;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { height: '600px' } } }}>
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <DialogTitle sx={{ fontWeight: 'bold', flexShrink: 0, color: 'black', fontSize: '1.5rem' }}>
          {isEditMode ? 'Chỉnh sửa khách thuê' : 'Thêm khách thuê'}
        </DialogTitle>

        <DialogContent dividers sx={{ flex: 1, overflowY: 'auto' }}>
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
              <Tab label="Ảnh CCCD" />
            </Tabs>
          </Box>

          {activeTab === 0 && (
            <div style={layoutStyle}>
              <div><TextField label="Họ và tên*" value={hoTen} onChange={(e) => setHoTen(e.target.value)} fullWidth required /></div>
              <div><TextField label="Số điện thoại" value={soDienThoai} onChange={(e) => setSoDienThoai(e.target.value)} fullWidth /></div>
              <div><TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} fullWidth /></div>
              <div><TextField label="CCCD" value={cccd} onChange={(e) => setCccd(e.target.value)} fullWidth /></div>
              <div><DatePicker label="Ngày sinh" value={ngaySinh} onChange={(newValue) => setNgaySinh(newValue)} format="DD/MM/YYYY" slotProps={{ textField: { fullWidth: true } }} /></div>
              <div>
                <FormControl fullWidth>
                  <InputLabel>Giới tính</InputLabel>
                  <Select value={gioiTinh} label="Giới tính" onChange={(e) => setGioiTinh(e.target.value)}>
                    <MenuItem value="Nam">Nam</MenuItem>
                    <MenuItem value="Nữ">Nữ</MenuItem>
                  </Select>
                </FormControl>
              </div>
              <div><TextField label="Quê quán" value={queQuan} onChange={(e) => setQueQuan(e.target.value)} fullWidth /></div>
              <div><TextField label="Nghề nghiệp" value={ngheNghiep} onChange={(e) => setNgheNghiep(e.target.value)} fullWidth /></div>
            </div>
          )}

          {activeTab === 1 && (
            <Box sx={{ paddingTop: '10px' }}>
              <div style={layoutStyle}>
                <div>
                  <Button variant="contained" component="label" fullWidth sx={{ backgroundColor: '#1976d2' }}>
                    Tải ảnh mặt trước
                    <input type="file" accept="image/png, image/jpeg" hidden onChange={(e) => setCccdFileFront(e.target.files[0])} />
                  </Button>
                  {renderPreview(cccdFileFront, oldCccdUrlFront)}
                </div>
                <div>
                  <Button variant="contained" component="label" fullWidth sx={{ backgroundColor: '#1976d2' }}>
                    Tải ảnh mặt sau
                    <input type="file" accept="image/png, image/jpeg" hidden onChange={(e) => setCccdFileBack(e.target.files[0])} />
                  </Button>
                  {renderPreview(cccdFileBack, oldCccdUrlBack)}
                </div>
              </div>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ padding: '24px', flexShrink: 0 }}>
          <Button onClick={onClose} variant="outlined" disabled={isBusy} sx={{ color: '#1976d2', borderColor: '#1976d2' }}>Hủy</Button>
          <Button type="submit" variant="contained" disabled={isBusy} sx={{ backgroundColor: 'black', '&:hover': { backgroundColor: '#333' } }}>
            {isBusy ? 'Đang lưu...' : (isEditMode ? 'Lưu' : 'Thêm')}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default TenantForm;