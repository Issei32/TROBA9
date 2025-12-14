// src/pages/dashboard/CaiDat.jsx

import { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, TextField, Button, Grid,
  Switch, FormControlLabel, Card, CardContent,
  InputAdornment
} from '@mui/material';
// ICONS
import SaveIcon from '@mui/icons-material/Save';
import SettingsSuggestIcon from '@mui/icons-material/SettingsSuggest';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import CancelIcon from '@mui/icons-material/Cancel';
// IMPORT FIREBASE
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from '../../firebase/firebase';
import { useSnackbar } from 'notistack';
// Import hook chặn trang
import { useBlocker } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
// --- MAIN COMPONENT CÀI ĐẶT ---
function CaiDat() {
  const { enqueueSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);

  // --- STATE DỮ LIỆU (Chỉ còn Giá & Giao diện) ---
  const [giaDienMacDinh, setGiaDienMacDinh] = useState(3500);
  const [giaNuocMacDinh, setGiaNuocMacDinh] = useState(15000);

  // STATE ĐỂ SO SÁNH (Gốc)
  const [initialValues, setInitialValues] = useState(null);

  const [darkMode, setDarkMode] = useState(
    localStorage.getItem('theme') === 'dark'
  );

  // 1. LOAD DỮ LIỆU
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, "cai-dat", "cau-hinh-chung");
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          const loadedData = {
            giaDienMacDinh: data.giaDien !== undefined ? data.giaDien : 0,
            giaNuocMacDinh: data.giaNuoc !== undefined ? data.giaNuoc : 0,
          };

          // Điền dữ liệu vào form
          setGiaDienMacDinh(loadedData.giaDienMacDinh);
          setGiaNuocMacDinh(loadedData.giaNuocMacDinh);

          // Lưu bản gốc
          setInitialValues(loadedData);
        } else {
            // Mặc định nếu chưa có DB
            const defaultData = { giaDienMacDinh: 0, giaNuocMacDinh: 0 };
            setInitialValues(defaultData);
        }
      } catch (error) {
        console.error("Lỗi tải cài đặt:", error);
      }
    };
    fetchSettings();
  }, []);

  // 2. KIỂM TRA THAY ĐỔI
  const isDirty = useMemo(() => {
    if (!initialValues) return false;
    return (
        Number(giaDienMacDinh) !== Number(initialValues.giaDienMacDinh) ||
        Number(giaNuocMacDinh) !== Number(initialValues.giaNuocMacDinh)
    );
  }, [giaDienMacDinh, giaNuocMacDinh, initialValues]);

  // 3. CHẶN THOÁT TRANG
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname
  );

  // 4. LƯU DỮ LIỆU
  const handleSave = async () => {
    setLoading(true);
    try {
      // Chỉ lưu các trường cần thiết, dùng merge: true để không mất dữ liệu khác (nếu có)
      const dataToSave = {
        giaDien: Number(giaDienMacDinh),
        giaNuoc: Number(giaNuocMacDinh),
      };

      await setDoc(doc(db, "cai-dat", "cau-hinh-chung"), dataToSave, { merge: true });

      setInitialValues({
          giaDienMacDinh: Number(giaDienMacDinh), 
          giaNuocMacDinh: Number(giaNuocMacDinh)
      });

      enqueueSnackbar('Đã lưu cấu hình hệ thống!', { variant: 'success' });
    } catch (error) {
      console.error(error);
      enqueueSnackbar('Lưu thất bại!', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // 5. HỦY BỎ
  const handleCancel = () => {
    if (initialValues) {
      setGiaDienMacDinh(initialValues.giaDienMacDinh);
      setGiaNuocMacDinh(initialValues.giaNuocMacDinh);
      enqueueSnackbar('Đã hủy bỏ thay đổi', { variant: 'info' });
    }
  };

  const handleDarkModeToggle = (e) => {
    const isDark = e.target.checked;
    setDarkMode(isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    window.location.reload(); 
  };

  return (
    <Box sx={{ padding: '16px', maxWidth: '1000px', margin: '0 auto' }}>
      <Typography variant="h5" fontWeight="bold" sx={{ mb: 3, color: '#1a1a1a' }}>
        Cài đặt hệ thống
      </Typography>

      <Grid container spacing={3}>
        
        {/* CỘT 1: ĐƠN GIÁ */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <SettingsSuggestIcon color="warning" sx={{ mr: 1 }} />
                <Typography variant="h6" fontWeight="bold">Đơn giá mặc định</Typography>
              </Box>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                Giá trị này sẽ tự động điền khi tạo Hợp đồng mới.
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField 
                    label="Giá điện (kWh)" fullWidth type="number"
                    value={giaDienMacDinh} onChange={(e) => setGiaDienMacDinh(e.target.value)}
                    slotProps={{ input: { endAdornment: <InputAdornment position="end">đ</InputAdornment> } }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField 
                    label="Giá nước (m³)" fullWidth type="number"
                    value={giaNuocMacDinh} onChange={(e) => setGiaNuocMacDinh(e.target.value)}
                    slotProps={{ input: { endAdornment: <InputAdornment position="end">đ</InputAdornment> } }}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* CỘT 2: GIAO DIỆN */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <DarkModeIcon sx={{ mr: 1, color: '#666' }} />
                <Typography variant="h6" fontWeight="bold">Giao diện</Typography>
              </Box>
              
              <Box sx={{ mt: 2 }}>
                <FormControlLabel
                    control={
                    <Switch 
                        checked={darkMode} 
                        onChange={handleDarkModeToggle} 
                        color="primary" 
                    />
                    }
                    label={darkMode ? "Chế độ Tối (Dark Mode)" : "Chế độ Sáng (Light Mode)"}
                />
                <Typography variant="caption" display="block" color="textSecondary" sx={{ mt: 1, fontStyle: 'italic' }}>
                    *Trang web sẽ tải lại để áp dụng giao diện mới.
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* KHU VỰC NÚT BẤM */}
        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, alignItems: 'center', minHeight: '60px' }}>
            {isDirty && (
              <>
                <Typography color="error" variant="caption" sx={{fontWeight:'bold', mr: 1}}>
                  *Có thay đổi chưa lưu
                </Typography>
                
                <Button 
                  variant="outlined" 
                  startIcon={<CancelIcon />}
                  onClick={handleCancel}
                  disabled={loading}
                  sx={{ color: '#555', borderColor: '#ccc' }}
                >
                  Hủy
                </Button>

                <Button 
                  variant="contained" 
                  startIcon={<SaveIcon />} 
                  onClick={handleSave} 
                  disabled={loading} 
                  sx={{ bgcolor: 'black', '&:hover': { bgcolor: '#333' }, px: 4, fontWeight: 'bold' }}
                >
                  {loading ? 'Đang lưu...' : 'Lưu Cài Đặt'}
                </Button>
              </>
            )}
        </Grid>

      </Grid>

      {/* DIALOG XÁC NHẬN */}
      {blocker.state === "blocked" && (
        <ConfirmDialog
            open={true}
            title="Cảnh báo thoát"
            content="Bạn đã thay đổi cài đặt nhưng chưa lưu. Nếu rời đi bây giờ, các thay đổi sẽ bị mất. Bạn có chắc muốn rời đi không?"
            onConfirm={() => blocker.proceed()} 
            onClose={() => blocker.reset()}     
        />
      )}
    </Box>
  );
}

export default CaiDat;