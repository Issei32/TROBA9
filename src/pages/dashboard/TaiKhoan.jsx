// src/pages/dashboard/TaiKhoan.jsx

import { useState, useEffect } from 'react';
import { 
  Box, Paper, Typography, TextField, Button, Avatar, 
  Grid, Divider, IconButton, CircularProgress
} from '@mui/material';
// ICONS
import PhotoCamera from '@mui/icons-material/PhotoCamera';
import SaveIcon from '@mui/icons-material/Save';
import EditIcon from '@mui/icons-material/Edit';
import CancelIcon from '@mui/icons-material/Close';
// IMPORT FIREBASE
import { useAuth } from '../../hooks/useAuth';
import useImageUpload from '../../hooks/useImageUpload'; // Import Hook mới
import { updateProfile } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, auth } from '../../firebase/firebase';
import { useSnackbar } from 'notistack';
// --- MAIN COMPONENT TAI KHOAN ---
function TaiKhoan() {
  const { user } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  // Sử dụng Hook upload ảnh
  const { uploadImage, uploading: isUploadingImage } = useImageUpload();
  // State chỉnh sửa
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  // State thông tin người dùng
  const [displayName, setDisplayName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  // Load dữ liệu khi vào trang
  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      setPhotoURL(user.photoURL || '');
      // Lấy thêm thông tin phụ từ Firestore
      const fetchExtraInfo = async () => {
        try {
          const docRef = doc(db, "users", user.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setPhoneNumber(docSnap.data().phoneNumber || '');
          }
        } catch (error) {
          console.error("Lỗi lấy thông tin phụ:", error);
        }
      };
      fetchExtraInfo();
    }
  }, [user]);

  // Xử lý chọn ảnh
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPhotoURL(URL.createObjectURL(file)); // Preview ảnh
    }
  };

  // Lưu thông tin
  const handleSave = async () => {
    setLoading(true);
    try {
      let newPhotoURL = photoURL;

      // 1. Upload ảnh nếu có file mới (Dùng Hook)
      if (selectedFile) {
        const uploadedUrl = await uploadImage(selectedFile);
        if (uploadedUrl) {
          newPhotoURL = uploadedUrl;
        } else {
          throw new Error("Không thể tải ảnh lên. Vui lòng thử lại.");
        }
      }

      // 2. Cập nhật Firebase Auth (Tên + Ảnh)
      await updateProfile(auth.currentUser, {
        displayName: displayName,
        photoURL: newPhotoURL
      });

      // 3. Cập nhật Firestore
      await setDoc(doc(db, "users", user.uid), {
        displayName: displayName,
        email: user.email,
        photoURL: newPhotoURL,
        phoneNumber: phoneNumber,
        updatedAt: new Date()
      }, { merge: true });

      enqueueSnackbar('Cập nhật hồ sơ thành công!', { variant: 'success' });
      setIsEditing(false);
      
    } catch (error) {
      console.error(error);
      enqueueSnackbar('Có lỗi xảy ra: ' + error.message, { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };
  // Hủy bỏ chỉnh sửa
  const handleCancel = () => {
    setIsEditing(false);
    setDisplayName(user.displayName || '');
    setPhotoURL(user.photoURL || '');
    setSelectedFile(null);
  };

  return (
    <Box sx={{ maxWidth: '800px', margin: '0 auto' }}>
      <Typography variant="h5" fontWeight="bold" sx={{ mb: 3 }}>Hồ sơ cá nhân</Typography>

      <Paper sx={{ p: 4, borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
        <Grid container spacing={4}>
          
          {/* CỘT TRÁI: ẢNH ĐẠI DIỆN */}
          <Grid item xs={12} md={4} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box sx={{ position: 'relative' }}>
              <Avatar
                src={photoURL}
                alt={displayName}
                sx={{ width: 150, height: 150, border: '4px solid white', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
              />
              {isEditing && (
                <IconButton
                  color="primary"
                  aria-label="upload picture"
                  component="label"
                  sx={{ 
                    position: 'absolute', bottom: 0, right: 0, 
                    backgroundColor: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                    '&:hover': { backgroundColor: '#f0f0f0' }
                  }}
                >
                  <input hidden accept="image/*" type="file" onChange={handleImageChange} />
                  <PhotoCamera />
                </IconButton>
              )}
            </Box>
            <Typography variant="h6" sx={{ mt: 2, fontWeight: 'bold' }}>{displayName || 'Chưa đặt tên'}</Typography>
            <Typography variant="body2" color="textSecondary">{user?.email}</Typography>
          </Grid>

          {/* CỘT PHẢI: FORM THÔNG TIN */}
          <Grid item xs={12} md={8}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" fontWeight="bold">Thông tin chi tiết</Typography>
              {!isEditing && (
                <Button
                  startIcon={<EditIcon />}
                  variant="outlined"
                  onClick={() => setIsEditing(true)}
                  sx={{ borderRadius: '8px', textTransform: 'none' }}
                >
                  Chỉnh sửa
                </Button>
              )}
            </Box>
            <Divider sx={{ mb: 3 }} />

            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Typography fontWeight="500" sx={{ mb: 1 }}>Họ và tên</Typography>
                <TextField
                  fullWidth
                  variant={isEditing ? "outlined" : "filled"}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={!isEditing}
                  InputProps={{ disableUnderline: !isEditing }}
                />
              </Grid>
              <Grid item xs={12}>
                <Typography fontWeight="500" sx={{ mb: 1 }}>Email</Typography>
                <TextField
                  fullWidth
                  variant="filled"
                  value={user?.email || ''}
                  disabled
                />
              </Grid>
              <Grid item xs={12}>
                <Typography fontWeight="500" sx={{ mb: 1 }}>Số điện thoại</Typography>
                <TextField
                  fullWidth
                  variant={isEditing ? "outlined" : "filled"}
                  placeholder="Thêm số điện thoại..."
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  disabled={!isEditing}
                  InputProps={{ disableUnderline: !isEditing }}
                />
              </Grid>
            </Grid>

            {isEditing && (
              <Box sx={{ mt: 4, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button 
                  startIcon={<CancelIcon />} 
                  variant="text" 
                  color="error" 
                  onClick={handleCancel} 
                  disabled={loading}
                >
                  Hủy bỏ
                </Button>
                <Button
                  startIcon={(loading || isUploadingImage) ? <CircularProgress size={20} color="inherit"/> : <SaveIcon />}
                  variant="contained"
                  onClick={handleSave}
                  disabled={loading || isUploadingImage}
                  sx={{ backgroundColor: 'black', '&:hover': { backgroundColor: '#333' } }}
                >
                  {(loading || isUploadingImage) ? 'Đang lưu...' : 'Lưu thay đổi'}
                </Button>
              </Box>
            )}
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
}

export default TaiKhoan;