// src/layouts/MainLayout.jsx
import React, { useState, useEffect } from 'react';
import { Outlet, useOutletContext } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { Box, CssBaseline } from '@mui/material';
import { collection, query, onSnapshot, orderBy } from "firebase/firestore"; 
import { db } from '../firebase/firebase';

function MainLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // State dữ liệu
  const [rooms, setRooms] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [transactions, setTransactions] = useState([]); 
  const [loading, setLoading] = useState(true);

  //--- FETCH DATA ---
  
  // 1. Fetch Rooms
  useEffect(() => {
    const q = query(collection(db, "phong-tro"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => {
        const data = doc.data();
        return { id: doc.id, ...data, createdAt: data.createdAt?.toDate() || null };
      });
      setRooms(list);
    });
    return () => unsubscribe();
  }, []);

  // 2. Fetch Tenants
  useEffect(() => {
    const q = query(collection(db, "nguoi-thue"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTenants(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  // 3. Fetch Contracts
  useEffect(() => {
    const q = query(collection(db, "hop-dong"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setContracts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  // 4. Fetch Invoices
  useEffect(() => {
    const q = query(collection(db, "hoa-don"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setInvoices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  // 5. Fetch Transactions (GIAO DỊCH) 
  useEffect(() => {
    // Lấy giao dịch, sắp xếp mới nhất trước để tiện hiển thị
    const q = query(collection(db, "giao-dich"), orderBy("thoiGianTao", "desc")); 
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            // Xử lý an toàn cho thoiGianTao vì có thể là Timestamp hoặc Date string
            thoiGianTao: data.thoiGianTao?.toDate ? data.thoiGianTao.toDate() : new Date(data.thoiGianTao || data.ngay)
        };
      });
      setTransactions(list);
      setLoading(false); // Set loading false khi đã load xong hết (hoặc ít nhất là xong phần này)
    });
    return () => unsubscribe();
  }, []);


  return (
    <Box sx={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <CssBaseline />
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
        {/* TRUYỀN THÊM transactions XUỐNG CONTEXT */}
        <Outlet context={{ rooms, tenants, contracts, invoices, transactions, loading, isSidebarCollapsed }} />
      </Box>
    </Box>
  );
}

export function useDashboardData() {
  return useOutletContext();
}

export default MainLayout;