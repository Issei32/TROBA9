// src/hooks/useImageUpload.js
import { useState } from 'react';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const useImageUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const uploadImage = async (file) => {
    if (!file) return null;
    
    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);

    try {
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        { method: 'POST', body: formData }
      );

      if (!res.ok) throw new Error('Upload thất bại');

      const data = await res.json();
      setUploading(false);
      return data.secure_url; // Trả về link ảnh
    } catch (err) {
      console.error("Lỗi upload ảnh:", err);
      setError(err.message);
      setUploading(false);
      return null;
    }
  };

  return { uploadImage, uploading, error };
};

export default useImageUpload;