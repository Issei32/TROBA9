// src/layouts/MainLayout.jsx

import React, { useState, useEffect } from 'react';
import { Outlet, useOutletContext } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { Box, CssBaseline } from '@mui/material';
import { collection, query, onSnapshot } from "firebase/firestore";
import { db } from '../firebase/firebase';

function MainLayout() {
  // 1. KHỞI TẠO STATE SIDEBAR TẠI ĐÂY
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [rooms, setRooms] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [invoices, setInvoices] = useState([]); 
  const [loading, setLoading] = useState(true);

  // --- FETCH DATA ---
  useEffect(() => {
    const q = query(collection(db, "phong-tro"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => {
        const data = doc.data();
        return { id: doc.id, ...data, createdAt: data.createdAt?.toDate() || null };
      });
      setRooms(list);
      setLoading(false); 
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const q = query(collection(db, "nguoi-thue"));
    const unsubscribe = onSnapshot(q, (snapshot) => { setTenants(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))); });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const q = query(collection(db, "hop-dong"));
    const unsubscribe = onSnapshot(q, (snapshot) => { setContracts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))); });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const q = query(collection(db, "hoa-don"));
    const unsubscribe = onSnapshot(q, (snapshot) => { setInvoices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))); });
    return () => unsubscribe();
  }, []);

  return (
    <Box sx={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <CssBaseline />
      
      {/* 2. TRUYỀN PROPS XUỐNG SIDEBAR ĐỂ ĐIỀU KHIỂN UI */}
      <Sidebar 
        isCollapsed={isSidebarCollapsed} 
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
      />
      
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          height: '100vh',
          overflow: 'auto',
          backgroundColor: '#f4f6f8',
          p: 3,
          width: '100%'
        }}
      >
        {/* 3. TRUYỀN BIẾN isSidebarCollapsed XUỐNG CÁC TRANG CON */}
        <Outlet context={{ rooms, tenants, contracts, invoices, loading, isSidebarCollapsed }} />
      </Box>
    </Box>
  );
}

export function useDashboardData() {
  return useOutletContext();
}

export default MainLayout;