// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import 'dayjs/locale/vi';
import './App.css';
// 1. IMPORT NOTISTACK
import { SnackbarProvider } from 'notistack';
const savedTheme = localStorage.getItem('theme');
const mode = savedTheme === 'dark' ? 'dark' : 'light';
const theme = createTheme({
  palette: {
    mode: mode, // Dòng này sẽ quyết định Dark hay Light
    primary: { main: '#1976d2' },
    secondary: { main: '#dc004e' },
    // Nếu dark mode thì nền nên tối
    ...(mode === 'dark' && {
      background: {
        default: '#121212',
        paper: '#1e1e1e',
      },
    }),
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="vi">
        <CssBaseline />
        
        {/* 2. BỌC APP BẰNG SNACKBAR PROVIDER */}
        <SnackbarProvider 
          maxSnack={3} // Tối đa hiện 3 thông báo cùng lúc
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} 
          autoHideDuration={2000} 
        >
            <App />
        </SnackbarProvider>
        {/* ================================= */}

      </LocalizationProvider>
    </ThemeProvider>
  </React.StrictMode>,
);