// src/pages/dashboard/CaiDat.jsx
import { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, TextField, Button, Grid,
  Switch, FormControlLabel, Card, CardContent,
  InputAdornment, Skeleton, Alert
} from '@mui/material';

// ICONS
import SaveIcon from '@mui/icons-material/Save';
import SettingsSuggestIcon from '@mui/icons-material/SettingsSuggest';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import CancelIcon from '@mui/icons-material/Cancel';
import SecurityIcon from '@mui/icons-material/Security';

// IMPORT FIREBASE & HOOKS
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from '../../firebase/firebase';
import { useSnackbar } from 'notistack';
import { useBlocker } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useAuth } from '../../hooks/useAuth'; // 1. Import useAuth

// MAIN COMPONENT CÀI ĐẶT
function CaiDat() {
  const { enqueueSnackbar } = useSnackbar();
  const { user } = useAuth(); // 2. Lấy user từ hook
  
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true); // Loading khi fetch data ban đầu
  
  //--- STATE PHÂN QUYỀN ---
  const [userRole, setUserRole] = useState(null); 

  //--- STATE DỮ LIỆU ---
  const [giaDienMacDinh, setGiaDienMacDinh] = useState(0);
  const [giaNuocMacDinh, setGiaNuocMacDinh] = useState(0);
  
  // STATE ĐỂ SO SÁNH (Gốc)
  const [initialValues, setInitialValues] = useState(null);
  
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem('theme') === 'dark'
  );

  // 1. FETCH DATA & ROLE
  useEffect(() => {
    const fetchData = async () => {
      try {
        // A. Lấy Role của User
        if (user) {
            const userDoc = await getDoc(doc(db, "users", user.uid));
            if (userDoc.exists()) {
                setUserRole(userDoc.data().role || 'staff');
            }
        }

        // B. Lấy Cấu hình chung
        const docRef = doc(db, "cai-dat", "cau-hinh-chung");
        const docSnap = await getDoc(docRef);
        
        let loadedData = { giaDienMacDinh: 3500, giaNuocMacDinh: 15000 }; // Fallback default

        if (docSnap.exists()) {
          const data = docSnap.data();
          loadedData = {
            giaDienMacDinh: data.giaDien !== undefined ? data.giaDien : 0,
            giaNuocMacDinh: data.giaNuoc !== undefined ? data.giaNuoc : 0
          };
        }

        // Điền dữ liệu vào form
        setGiaDienMacDinh(loadedData.giaDienMacDinh);
        setGiaNuocMacDinh(loadedData.giaNuocMacDinh);
        setInitialValues(loadedData);

      } catch (error) {
        console.error("Lỗi tải cài đặt:", error);
        enqueueSnackbar("Không thể tải cấu hình!", { variant: 'error' });
      } finally {
        setDataLoading(false);
      }
    };

    fetchData();
  }, [user, enqueueSnackbar]);

  // Kiểm tra quyền Admin
  const isAdmin = userRole === 'admin';

  // 2. KIỂM TRA THAY ĐỔI
  const isDirty = useMemo(() => {
    if (!initialValues) return false;
    return (
      Number(giaDienMacDinh) !== Number(initialValues.giaDienMacDinh) ||
      Number(giaNuocMacDinh) !== Number(initialValues.giaNuocMacDinh)
    );
  }, [giaDienMacDinh, giaNuocMacDinh, initialValues]);

  // 3. CHẶN THOẤT TRANG
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname
  );

  // 4. LƯU DỮ LIỆU
  const handleSave = async () => {
    if (!isAdmin) {
        enqueueSnackbar('Bạn không có quyền sửa đổi cài đặt này!', { variant: 'warning' });
        return;
    }

    setLoading(true);
    try {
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

  if (dataLoading) {
      return <Box sx={{ p: 3 }}><Skeleton variant="rectangular" height={200} /></Box>;
  }

  return (
    <Box sx={{ padding: '16px', maxWidth: '1000px', margin: '0 auto' }}>
      <Typography variant="h5" fontWeight="bold" sx={{ mb: 3, color: '#1a1a1a' }}>
        Cài đặt hệ thống
      </Typography>

      {!isAdmin && (
          <Alert severity="info" sx={{ mb: 3 }} icon={<SecurityIcon />}>
              Bạn đang đăng nhập với quyền <strong>Nhân viên</strong>. Bạn chỉ có thể xem cấu hình đơn giá nhưng không được phép chỉnh sửa.
          </Alert>
      )}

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
                    label="Giá điện (VND/kWh)"
                    fullWidth
                    type="number"
                    value={giaDienMacDinh}
                    onChange={(e) => setGiaDienMacDinh(e.target.value)}
                    // --- LOGIC DISABLED CHO NHÂN VIÊN ---
                    disabled={!isAdmin} 
                    variant={isAdmin ? "outlined" : "filled"}
                    InputProps={{
                        readOnly: !isAdmin,
                    }}
                    // ------------------------------------
                    slotProps={{ input: { endAdornment: <InputAdornment position="end">đ</InputAdornment> } }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Giá nước (VND/m³)"
                    fullWidth
                    type="number"
                    value={giaNuocMacDinh}
                    onChange={(e) => setGiaNuocMacDinh(e.target.value)}
                    // --- LOGIC DISABLED CHO NHÂN VIÊN ---
                    disabled={!isAdmin}
                    variant={isAdmin ? "outlined" : "filled"}
                    InputProps={{
                        readOnly: !isAdmin,
                    }}
                    // ------------------------------------
                    slotProps={{ input: { endAdornment: <InputAdornment position="end">đ</InputAdornment> } }}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* CỘT 2: GIAO DIỆN 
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
        </Grid> */}

        {/* KHU VỰC NÚT BẤM - CHỈ HIỆN NẾU LÀ ADMIN VÀ CÓ THAY ĐỔI */}
        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, alignItems: 'center', minHeight: '60px' }}>
          {isAdmin && isDirty && (
            <>
              <Typography color="error" variant="caption" sx={{ fontWeight: 'bold', mr: 1 }}>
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

      {/* DIALOG XÁC NHẬN KHI THOÁT MÀ CHƯA LƯU */}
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