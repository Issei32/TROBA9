// src/components/ContractForm.jsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog, DialogActions, DialogContent, DialogTitle, Button,
  TextField, Select, MenuItem, InputLabel, FormControl, Box,
  Checkbox, ListItemText, OutlinedInput, IconButton, Typography
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import StarIcon from '@mui/icons-material/Star';
import dayjs from 'dayjs';
import { db } from '../firebase/firebase';
import { collection, query, where, orderBy, limit, getDocs, doc, getDoc } from "firebase/firestore";
// 1. IMPORT USE SNACKBAR
import { useSnackbar } from 'notistack';

// CSS LAYOUT
const layoutStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '20px',
  marginTop: '10px'
};
const span2 = { gridColumn: 'span 2' };

function ContractForm({ open, onClose, onSubmit, rooms, tenants, initialData = null, readOnly = false }) {
  // 2. KHỞI TẠO SNACKBAR
  const { enqueueSnackbar } = useSnackbar();

  // --- STATE ---
  const [maHopDong, setMaHopDong] = useState('');
  const [phongId, setPhongId] = useState('');
  const [khachThueIds, setKhachThueIds] = useState([]);
  const [nguoiDaiDienId, setNguoiDaiDienId] = useState('');
  const [ngayBatDau, setNgayBatDau] = useState(dayjs());
  const [ngayKetThuc, setNgayKetThuc] = useState(null);
  
  const [giaThue, setGiaThue] = useState(0);
  const [tienCoc, setTienCoc] = useState(0);
  const [ngayThanhToan, setNgayThanhToan] = useState(15);
  const [chuKyThanhToan, setChuKyThanhToan] = useState('Tháng');
  
  const [giaDien, setGiaDien] = useState(0);
  const [giaNuoc, setGiaNuoc] = useState(0);
  
  const [trangThai, setTrangThai] = useState('Hoạt động');
  const [chiSoDienDau, setChiSoDienDau] = useState(0);
  const [chiSoNuocDau, setChiSoNuocDau] = useState(0);
  const [dieuKhoan, setDieuKhoan] = useState('');
  const [phiDichVu, setPhiDichVu] = useState([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const isEditMode = initialData !== null;

  const [availableRoomsList, setAvailableRoomsList] = useState([]);
  const [availableTenantsList, setAvailableTenantsList] = useState([]);
  const [representativeOptions, setRepresentativeOptions] = useState([]);

  const selectedRoom = rooms.find(r => r.id === phongId);
  const maxOccupancy = selectedRoom ? (selectedRoom.soNguoiToiDa || 99) : 99;
  const phiThemNguoi = khachThueIds.length > 1 ? (khachThueIds.length - 1) * 100000 : 0;

  // --- LOGIC ---
  const fetchGlobalSettings = async () => {
    try {
      const docRef = doc(db, "cai-dat", "cau-hinh-chung");
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setGiaDien(data.giaDien !== undefined ? data.giaDien : 3500);
        setGiaNuoc(data.giaNuoc !== undefined ? data.giaNuoc : 15000);
      } else {
        setGiaDien(3500);
        setGiaNuoc(15000);
      }
    } catch (error) {
      console.error("Lỗi lấy cấu hình chung:", error);
    }
  };

  const checkDuplicateCode = async (code) => {
    try {
      const q = query(collection(db, "hop-dong"), where("maHopDong", "==", code));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) return false;

      if (isEditMode && initialData) {
        const isSelf = querySnapshot.docs.some(doc => doc.id === initialData.id);
        if (isSelf && querySnapshot.size === 1) return false; 
      }

      return true; 
    } catch (error) {
      console.error("Lỗi kiểm tra trùng mã:", error);
      return false; 
    }
  };

  useEffect(() => {
    if (open) {
      const phongTrong = rooms.filter(r => r.trangThai === 'Trống');
      const khachChuaThue = tenants.filter(t => !t.hopDongId || t.trangThai === 'Chưa thuê');

      if (isEditMode) {
        const data = initialData;
        setMaHopDong(data.maHopDong || '');
        setPhongId(data.phongId || '');
        setKhachThueIds(data.khachThueIds || []);
        setNguoiDaiDienId(data.nguoiDaiDienId || '');
        setNgayBatDau(data.ngayBatDau ? dayjs(data.ngayBatDau) : dayjs());
        setNgayKetThuc(data.ngayKetThuc ? dayjs(data.ngayKetThuc) : null);
        setGiaThue(data.giaThue || 0);
        setTienCoc(data.tienCoc || 0);
        setNgayThanhToan(data.ngayThanhToan || 15);
        setChuKyThanhToan(data.chuKyThanhToan || 'Tháng');
        setGiaDien(data.giaDien || 0);
        setGiaNuoc(data.giaNuoc || 0);
        setTrangThai(data.trangThai || 'Hoạt động');
        setChiSoDienDau(data.chiSoDienBanDau || 0);
        setChiSoNuocDau(data.chiSoNuocBanDau || 0);
        setDieuKhoan(data.dieuKhoan || '');
        setPhiDichVu(data.phiDichVu || []);

        const currentRoom = rooms.find(r => r.id === data.phongId);
        setAvailableRoomsList([...new Map([...phongTrong, currentRoom].filter(Boolean).map(item => [item.id, item])).values()]);
        
        const currentTenants = tenants.filter(t => (data.khachThueIds || []).includes(t.id));
        setAvailableTenantsList([...new Map([...khachChuaThue, ...currentTenants].filter(Boolean).map(item => [item.id, item])).values()]);

      } else {
        setMaHopDong(''); setPhongId(''); setKhachThueIds([]); setNguoiDaiDienId('');
        setNgayBatDau(dayjs()); setNgayKetThuc(null);
        setGiaThue(0); setTienCoc(0); setNgayThanhToan(15);
        setChuKyThanhToan('Tháng'); 
        setTrangThai('Hoạt động');
        setChiSoDienDau(0); setChiSoNuocDau(0); setDieuKhoan('');
        setPhiDichVu([]);
        fetchGlobalSettings();
        setAvailableRoomsList(phongTrong);
        setAvailableTenantsList(khachChuaThue);
      }
    }
  }, [initialData, isEditMode, open, rooms, tenants]);

  // Logic giá & chỉ số
  useEffect(() => {
    if (readOnly) return; 
    if (phongId && !isEditMode) {
      const room = rooms.find(r => r.id === phongId);
      if (room) {
        const basePrice = Number(room.gia || 0);
        const currentExtraFee = khachThueIds.length > 1 ? (khachThueIds.length - 1) * 100000 : 0;
        setGiaThue(basePrice + currentExtraFee);
        setTienCoc(room.tienCoc || 0);
      }
    } else if (!isEditMode) {
      setGiaThue(0); setTienCoc(0);
    }
  }, [phongId, khachThueIds, rooms, isEditMode, readOnly]);

  useEffect(() => {
    if (readOnly) return;
    const fetchLastIndex = async () => {
      if (phongId && !isEditMode) {
        try {
          const q = query(
            collection(db, "hoa-don"),
            where("phongId", "==", phongId),
            orderBy("nam", "desc"), orderBy("thang", "desc"), limit(1)
          );
          const querySnapshot = await getDocs(q);
          if (!querySnapshot.empty) {
            const lastInvoice = querySnapshot.docs[0].data();
            setChiSoDienDau(lastInvoice.chiSoDienCuoi || 0);
            setChiSoNuocDau(lastInvoice.chiSoNuocCuoi || 0);
          } else { setChiSoDienDau(0); setChiSoNuocDau(0); }
        } catch (error) { setChiSoDienDau(0); setChiSoNuocDau(0); }
      }
    };
    fetchLastIndex();
  }, [phongId, isEditMode, readOnly]);

  useEffect(() => {
    const options = tenants.filter(t => khachThueIds.includes(t.id));
    setRepresentativeOptions(options);
    if (options.length > 0 && !options.find(t => t.id === nguoiDaiDienId)) {
        setNguoiDaiDienId('');
    }
  }, [khachThueIds, tenants, nguoiDaiDienId]);

  const handleKhachThueChange = (event) => {
    const { target: { value } } = event;
    if (value.length <= maxOccupancy) {
        setKhachThueIds(typeof value === 'string' ? value.split(',') : value);
    }
  };

  const setDuration = (months) => {
    if (ngayBatDau) setNgayKetThuc(ngayBatDau.add(months, 'month'));
  };

  const addServiceFee = () => setPhiDichVu([...phiDichVu, { ten: '', gia: 0 }]);
  const updateServiceFee = (i, f, v) => {
    const n = [...phiDichVu];
    n[i][f] = f === 'gia' ? Number(v) : v;
    setPhiDichVu(n);
  };
  const removeServiceFee = (i) => {
    const n = [...phiDichVu];
    n.splice(i, 1);
    setPhiDichVu(n);
  };

  const formatCurrency = (value) => (Number(value) || 0).toLocaleString('vi-VN');
  
  const handleFocus = (v, s) => { if (v === 0 || v === '0') s(''); };
  const handleBlur = (v, s) => { if (v === '' || v === null || isNaN(Number(v))) s(0); };

  const handlePaymentDateChange = (e) => {
    let numValue = parseInt(e.target.value, 10);
    if (numValue > 30) numValue = 30; if (numValue < 1) numValue = 1;
    setNgayThanhToan(numValue);
  };

  const handlePaymentDateBlur = () => {
    if (!ngayThanhToan || isNaN(ngayThanhToan)) setNgayThanhToan(15);
  };

  const paymentScheduleText = useMemo(() => {
    if (!ngayThanhToan) return "";
    const startMonth = ngayBatDau ? (dayjs(ngayBatDau).month() + 1) : (dayjs().month() + 1);
    if (chuKyThanhToan === 'Tháng') return `Thu tiền vào ngày ${ngayThanhToan} hàng tháng.`;
    if (chuKyThanhToan === 'Quý') {
        const months = [];
        for(let i = 0; i < 4; i++) {
            let m = (startMonth + i*3);
            if (m > 12) m = m - 12;
            months.push(m);
        }
        return `Thu ngày ${ngayThanhToan} các tháng: ${months.sort((a,b)=>a-b).join(', ')}.`;
    }
    if (chuKyThanhToan === 'Năm') return `Thu tiền vào ngày ${ngayThanhToan} tháng ${startMonth} hàng năm.`;
    return "";
  }, [chuKyThanhToan, ngayThanhToan, ngayBatDau]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (readOnly) return;
    setIsLoading(true);

    // KIỂM TRA TRÙNG MÃ
    const isDuplicate = await checkDuplicateCode(maHopDong);
    if (isDuplicate) {
      // 3. THAY ALERT BẰNG SNACKBAR
      enqueueSnackbar(`Mã hợp đồng "${maHopDong}" đã tồn tại! Vui lòng chọn mã khác.`, { variant: 'error' });
      setIsLoading(false);
      return;
    }

    const totalServiceFee = phiDichVu.reduce((sum, fee) => sum + Number(fee.gia || 0), 0);
    const totalValue = Number(giaThue) + totalServiceFee;
    const hopDongData = {
      maHopDong, phongId, khachThueIds, nguoiDaiDienId,
      ngayBatDau: ngayBatDau ? ngayBatDau.format('YYYY-MM-DD') : '',
      ngayKetThuc: ngayKetThuc ? ngayKetThuc.format('YYYY-MM-DD') : '',
      giaThue: Number(giaThue), tienCoc: Number(tienCoc),
      ngayThanhToan: Number(ngayThanhToan), chuKyThanhToan,
      giaDien: Number(giaDien), giaNuoc: Number(giaNuoc),
      trangThai, 
      chiSoDienBanDau: Number(chiSoDienDau), chiSoNuocBanDau: Number(chiSoNuocDau),
      dieuKhoan, phiDichVu,
      phiThemNguoi: phiThemNguoi,
      giaTriHopDong: totalValue
    };
    await onSubmit(hopDongData);
    setIsLoading(false);
  };

  const renderReadOnlyField = (label, value) => (
    <div>
        <Typography variant="caption" color="textSecondary" fontWeight="bold" sx={{mb: 0.5, display:'block'}}>
            {label}
        </Typography>
        <Typography variant="body1" fontWeight="500" sx={{ borderBottom: '1px solid #eee', pb: 0.5 }}>
            {value}
        </Typography>
    </div>
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth slotProps={{ paper: { sx: { height: '1000px' } } }}>
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <DialogTitle sx={{ fontWeight: 'bold', flexShrink: 0, color: 'black', fontSize: '1.5rem', borderBottom: '1px solid #f0f0f0' }}>
          {isEditMode ? (readOnly ? 'Chi tiết hợp đồng' : 'Chỉnh sửa hợp đồng') : 'Thêm hợp đồng mới'}
        </DialogTitle>

        <DialogContent sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
          {readOnly ? (
            <div style={layoutStyle}>
                {renderReadOnlyField("Mã hợp đồng", maHopDong)}
                {renderReadOnlyField("Phòng", selectedRoom?.maPhong || "---")}

                <div style={span2}>
                    <Typography variant="caption" color="textSecondary" fontWeight="bold" sx={{mb: 1, display:'block'}}>
                        Khách thuê
                    </Typography>
                    <Box sx={{ border: '1px solid #eee', borderRadius: 1, p: 2, bgcolor: '#fafafa' }}>
                        {khachThueIds.map(id => {
                            const tenant = tenants.find(t => t.id === id);
                            const isRep = id === nguoiDaiDienId;
                            return (
                                <Box key={id} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                    <Typography variant="body2" sx={{ fontWeight: isRep ? 'bold' : 'normal' }}>
                                        • {tenant?.hoTen || "Không rõ"}
                                    </Typography>
                                    {isRep && (
                                        <Typography variant="caption" color="primary" sx={{ ml: 1, fontWeight: 'bold', display:'flex', alignItems:'center' }}>
                                            <StarIcon sx={{ fontSize: 14, mr: 0.5 }} /> Đại diện
                                        </Typography>
                                    )}
                                </Box>
                            )
                        })}
                    </Box>
                </div>

                {renderReadOnlyField("Phí thêm người", `${formatCurrency(phiThemNguoi)} VND`)}
                {renderReadOnlyField("Trạng thái", trangThai)}

                {renderReadOnlyField("Ngày bắt đầu", ngayBatDau ? ngayBatDau.format('DD/MM/YYYY') : '')}
                {renderReadOnlyField("Ngày kết thúc", ngayKetThuc ? ngayKetThuc.format('DD/MM/YYYY') : '')}

                {renderReadOnlyField("Giá thuê", `${formatCurrency(giaThue)} đ/tháng`)}
                {renderReadOnlyField("Tiền cọc", `${formatCurrency(tienCoc)} đ`)}

                {renderReadOnlyField("Chu kì thanh toán", chuKyThanhToan)}
                <div>
                    <Typography variant="caption" color="textSecondary" fontWeight="bold" sx={{mb: 0.5, display:'block'}}>
                        Ngày thanh toán
                    </Typography>
                    <Typography variant="body1" fontWeight="500" sx={{ borderBottom: '1px solid #eee', pb: 0.5 }}>
                        {paymentScheduleText}
                    </Typography>
                </div>

                {renderReadOnlyField("Giá điện", `${formatCurrency(giaDien)} VND/kWh`)}
                {renderReadOnlyField("Giá nước", `${formatCurrency(giaNuoc)} VND/m³`)}

                {renderReadOnlyField("Chỉ số điện đầu", `${formatCurrency(chiSoDienDau)} kWh`)}
                {renderReadOnlyField("Chỉ số nước đầu", `${formatCurrency(chiSoNuocDau)} m³`)}

                <div style={span2}>
                    <Typography variant="caption" color="textSecondary" fontWeight="bold">Điều khoản</Typography>
                    <Box sx={{ p: 2, bgcolor: '#f9f9f9', borderRadius: 1, mt: 0.5, border: '1px solid #eee', whiteSpace: 'pre-line' }}>
                        {dieuKhoan || "Chưa có điều khoản"}
                    </Box>
                </div>

                <div style={span2}>
                    <Typography variant="caption" color="textSecondary" fontWeight="bold" sx={{mb: 1, display:'block'}}>Phí dịch vụ</Typography>
                    <Box sx={{ pl: 1 }}>
                        {phiDichVu.length > 0 ? phiDichVu.map((fee, index) => (
                            <Typography key={index} variant="body2" sx={{ mb: 0.5 }}>
                                • {fee.ten || `Dịch vụ ${index + 1}`}: <b>{formatCurrency(fee.gia)} VND</b>
                            </Typography>
                        )) : (
                            <Typography variant="body2" color="textSecondary" sx={{fontStyle:'italic'}}>Không có dịch vụ nào.</Typography>
                        )}
                    </Box>
                </div>
            </div>
          ) : (
            <div style={layoutStyle}>
              <div><TextField label="Mã hợp đồng" value={maHopDong} onChange={(e) => setMaHopDong(e.target.value)} required fullWidth /></div>
              <div>
                <FormControl fullWidth>
                  <InputLabel>Chọn phòng*</InputLabel>
                  <Select value={phongId} label="Chọn phòng*" onChange={(e) => setPhongId(e.target.value)} required>
                    {availableRoomsList.map(room => <MenuItem key={room.id} value={room.id}>{room.maPhong}</MenuItem>)}
                  </Select>
                </FormControl>
              </div>

              <div style={span2}>
                <FormControl fullWidth>
                  <InputLabel>Chọn khách thuê*</InputLabel>
                  <Select
                    multiple value={khachThueIds} onChange={handleKhachThueChange}
                    input={<OutlinedInput label="Chọn khách thuê*" />}
                    renderValue={(selectedIds) => selectedIds.map(id => tenants.find(t => t.id === id)?.hoTen).join(', ')}
                    required
                  >
                    {availableTenantsList.map(tenant => (
                      <MenuItem key={tenant.id} value={tenant.id} disabled={tenant.trangThai === 'Đang thuê' && !khachThueIds.includes(tenant.id)}>
                        <Checkbox checked={khachThueIds.includes(tenant.id)} />
                        <ListItemText primary={tenant.hoTen} />
                      </MenuItem>
                    ))}
                  </Select>
                  {phongId && <Typography variant="caption" color="textSecondary" sx={{ pl: 1 }}>Đã chọn: {khachThueIds.length} / {maxOccupancy} người tối đa</Typography>}
                </FormControl>
              </div>

              <div>
                <FormControl fullWidth disabled={khachThueIds.length === 0}>
                  <InputLabel>Người đại diện*</InputLabel>
                  <Select value={nguoiDaiDienId} label="Người đại diện*" onChange={(e) => setNguoiDaiDienId(e.target.value)} required>
                    {representativeOptions.map(tenant => <MenuItem key={tenant.id} value={tenant.id}>{tenant.hoTen}</MenuItem>)}
                  </Select>
                </FormControl>
              </div>

              <div>
                  <TextField 
                      label="Phí thêm người" 
                      value={formatCurrency(phiThemNguoi)} 
                      fullWidth 
                      slotProps={{ input: { readOnly: true, sx: { backgroundColor: '#f5f5f5' } } }}
                      helperText="Tính phí thêm người: 100K/người (từ người thứ 2)"
                  />
              </div>

              <div><DatePicker label="Ngày bắt đầu" value={ngayBatDau} onChange={setNgayBatDau} format="DD/MM/YYYY" slotProps={{ textField: { fullWidth: true } }} /></div>
              <div><DatePicker label="Ngày kết thúc" value={ngayKetThuc} onChange={setNgayKetThuc} format="DD/MM/YYYY" slotProps={{ textField: { fullWidth: true } }} /></div>
              
              <div style={span2}>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button variant="outlined" size="small" onClick={() => setDuration(3)}>3 tháng</Button>
                  <Button variant="outlined" size="small" onClick={() => setDuration(6)}>6 tháng</Button>
                  <Button variant="outlined" size="small" onClick={() => setDuration(12)}>1 năm</Button>
                </Box>
              </div>

              <div>
                  <TextField 
                      label="Giá thuê (VND/tháng)" type="number" 
                      value={giaThue} 
                      onChange={(e) => setGiaThue(e.target.value)} 
                      onFocus={() => handleFocus(giaThue, setGiaThue)}
                      onBlur={() => handleBlur(giaThue, setGiaThue)}
                      fullWidth 
                      helperText={`${formatCurrency(giaThue)} (Đã bao gồm phí thêm người)`}
                  />
              </div>
              <div><TextField label="Tiền cọc (VND)" type="number" value={tienCoc} onChange={(e) => setTienCoc(e.target.value)} onFocus={() => handleFocus(tienCoc, setTienCoc)} onBlur={() => handleBlur(tienCoc, setTienCoc)} fullWidth helperText={formatCurrency(tienCoc)} /></div>

              <div>
                <FormControl fullWidth>
                  <InputLabel>Chu kì thanh toán</InputLabel>
                  <Select value={chuKyThanhToan} label="Chu kì thanh toán" onChange={(e) => setChuKyThanhToan(e.target.value)}>
                    <MenuItem value="Tháng">Tháng</MenuItem>
                    <MenuItem value="Quý">Quý (3 tháng)</MenuItem>
                    <MenuItem value="Năm">Năm</MenuItem>
                  </Select>
                </FormControl>
              </div>

              <div>
                  <TextField 
                      label="Ngày thanh toán" type="number" 
                      value={ngayThanhToan} 
                      onChange={handlePaymentDateChange} 
                      onBlur={handlePaymentDateBlur}
                      fullWidth 
                      helperText={paymentScheduleText || "Nhập từ 1 đến 30"}
                      slotProps={{ htmlInput: { min: 1, max: 30 } }}
                  />
              </div>

              <div><TextField label="Giá điện (VND/kWh)" type="number" value={giaDien} onChange={(e) => setGiaDien(e.target.value)} onFocus={() => handleFocus(giaDien, setGiaDien)} onBlur={() => handleBlur(giaDien, setGiaDien)} fullWidth helperText={formatCurrency(giaDien)} /></div>
              <div><TextField label="Giá nước (VND/Khối/Người)" type="number" value={giaNuoc} onChange={(e) => setGiaNuoc(e.target.value)} onFocus={() => handleFocus(giaNuoc, setGiaNuoc)} onBlur={() => handleBlur(giaNuoc, setGiaNuoc)} fullWidth helperText={formatCurrency(giaNuoc)} /></div>

              <div><TextField label="Chỉ số điện đầu (kWh)" type="number" value={chiSoDienDau} onChange={(e) => setChiSoDienDau(e.target.value)} onFocus={() => handleFocus(chiSoDienDau, setChiSoDienDau)} onBlur={() => handleBlur(chiSoDienDau, setChiSoDienDau)} fullWidth /></div>
              <div><TextField label="Chỉ số nước đầu (m³)" type="number" value={chiSoNuocDau} onChange={(e) => setChiSoNuocDau(e.target.value)} onFocus={() => handleFocus(chiSoNuocDau, setChiSoNuocDau)} onBlur={() => handleBlur(chiSoNuocDau, setChiSoNuocDau)} fullWidth /></div>

              <div style={span2}>
                <FormControl fullWidth>
                  <InputLabel>Trạng thái</InputLabel>
                  <Select value={trangThai} label="Trạng thái" onChange={(e) => setTrangThai(e.target.value)}>
                    <MenuItem value="Hoạt động">Hoạt động</MenuItem>
                    <MenuItem value="Đã hết hạn">Đã hết hạn</MenuItem>
                    <MenuItem value="Đã hủy">Đã hủy</MenuItem>
                  </Select>
                </FormControl>
              </div>

              <div style={span2}><TextField label="Điều khoản" value={dieuKhoan} onChange={(e) => setDieuKhoan(e.target.value)} multiline rows={3} fullWidth /></div>

              <div style={span2}>
                <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold', mt: 1 }}>Phí dịch vụ</Typography>
                {phiDichVu.map((fee, index) => (
                  <div key={index} style={{ display: 'flex', gap: '15px', marginBottom: '15px', alignItems: 'flex-start' }}>
                    <div style={{ flex: 3 }}><TextField label="Tên dịch vụ" value={fee.ten} onChange={(e) => updateServiceFee(index, 'ten', e.target.value)} fullWidth placeholder="VD: Rác, Vệ sinh..."/></div>
                    <div style={{ flex: 2 }}>
                      <TextField label="Số tiền" type="number" value={fee.gia} onChange={(e) => updateServiceFee(index, 'gia', e.target.value)} fullWidth helperText={formatCurrency(fee.gia)} 
                          onFocus={() => { if (fee.gia === 0 || fee.gia === '0') updateServiceFee(index, 'gia', ''); }}
                          onBlur={() => { if (fee.gia === '' || fee.gia === null) updateServiceFee(index, 'gia', 0); }}
                      />
                    </div>
                    <div style={{ marginTop: '10px' }}><IconButton onClick={() => removeServiceFee(index)} color="error"><DeleteIcon /></IconButton></div>
                  </div>
                ))}
                <Button startIcon={<AddIcon />} onClick={addServiceFee} variant="outlined" size="medium" sx={{ mt: 1 }}>Thêm dịch vụ</Button>
              </div>
            </div>
          )}
        </DialogContent>

        <DialogActions sx={{ padding: '24px', flexShrink: 0, borderTop: '1px solid #f0f0f0' }}>
          <Button onClick={onClose} variant="outlined" disabled={isLoading} sx={{ color: 'black', borderColor: 'black' }}>
            {readOnly ? 'Đóng' : 'Hủy'}
          </Button>
          {!readOnly && (
            <Button type="submit" variant="contained" disabled={isLoading} sx={{ backgroundColor: 'black', '&:hover': { backgroundColor: '#333' } }}>
              {isLoading ? '...' : (isEditMode ? 'Lưu thay đổi' : 'Thêm hợp đồng')}
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default ContractForm;