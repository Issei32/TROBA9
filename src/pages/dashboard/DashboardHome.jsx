// src/pages/dashboard/DashboardHome.jsx
import React, { useMemo, useState, useEffect } from "react";
import { useDashboardData } from "../../layouts/MainLayout";
import dayjs from "dayjs";
import {
  Box, Paper, Typography, Avatar, Card, CardContent, List, ListItem,
  ListItemAvatar, ListItemText, Divider, Chip, CircularProgress
} from "@mui/material";

// Icons
import HomeWorkIcon from "@mui/icons-material/HomeWork";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import PaymentIcon from '@mui/icons-material/Payment';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";

const COLORS = ["#00C49F", "#FF8042"];

function StatCard({ title, value, icon, color, subText }) {
  return (
    <Card sx={{ height: "100%", borderRadius: "12px", boxShadow: "0px 2px 10px rgba(0,0,0,0.05)" }}>
      <CardContent sx={{ display: "flex", alignItems: "center", p: 2, "&:last-child": { pb: 2 } }}>
        <Avatar variant="rounded" sx={{ bgcolor: `${color}15`, color: color, width: 48, height: 48, mr: 2 }}>
          {icon}
        </Avatar>
        <Box>
          <Typography variant="body2" color="text.secondary" fontWeight={500} fontSize="0.85rem">
            {title}
          </Typography>
          <Typography variant="h6" fontWeight={700} sx={{ my: 0 }}>
            {value}
          </Typography>
          {subText && (
            <Typography variant="caption" color="text.secondary" sx={{ display: "flex", alignItems: "center", fontSize: "0.7rem" }}>
              {subText}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

const formatVND = (value) => (Number(value) || 0).toLocaleString("vi-VN") + " đ";

function DashboardHome() {
  // Lấy dữ liệu từ Context (Đảm bảo MainLayout đã cập nhật để có transactions)
  const { rooms, invoices, contracts, transactions, loading, isSidebarCollapsed } = useDashboardData();

  //--- LOGIC XỬ LÝ LAG CHART
  const [isChartReady, setIsChartReady] = useState(true);
  useEffect(() => {
    setIsChartReady(false);
    const timer = setTimeout(() => {
      setIsChartReady(true);
    }, 350);
    return () => clearTimeout(timer);
  }, [isSidebarCollapsed]);

  //--- LOGIC TÍNH TOÁN THỐNG KÊ ---
  const stats = useMemo(() => {
    const now = dayjs();
    const currentMonth = now.month(); // 0-11
    const currentYear = now.year();

    let revenueMonth = 0;
    let revenueYear = 0;
    let overdueInvoicesCount = 0;
    let expiringContractsList = [];
    
    // 1. Tính toán từ GIAO DỊCH (transactions)
    const lineChartData = Array.from({ length: 12 }, (_, i) => ({
      name: `T${i + 1}`,
      doanhThu: 0,
    }));

    if (transactions) {
        transactions.forEach(trans => {
            // Xử lý an toàn ngày tháng
            const rawDate = trans.ngay || trans.thoiGianTao;
            const transDate = rawDate?.toDate ? dayjs(rawDate.toDate()) : dayjs(rawDate);
            
            const amount = Number(trans.soTien) || 0;

            if (transDate.year() === currentYear) {
                revenueYear += amount;
                
                const monthIndex = transDate.month();
                if (monthIndex >= 0 && monthIndex < 12) {
                    lineChartData[monthIndex].doanhThu += amount;
                }

                if (transDate.month() === currentMonth) {
                    revenueMonth += amount;
                }
            }
        });
    }

    // 2. Đếm hóa đơn quá hạn
    if (invoices) {
      invoices.forEach((inv) => {
        if (inv.trangThai !== "Đã thanh toán" && inv.hanThanhToan) {
          if (dayjs(inv.hanThanhToan).isBefore(now, "day")) {
            overdueInvoicesCount++;
          }
        }
      });
    }

    // 3. Đếm hợp đồng sắp hết hạn
    if (contracts) {
      contracts.forEach((c) => {
        if (c.trangThai === "Hoạt động" && c.ngayKetThuc) {
          const endDate = dayjs(c.ngayKetThuc);
          const diffDays = endDate.diff(now, "day");
          if (diffDays >= 0 && diffDays <= 30) {
            expiringContractsList.push({ id: c.id });
          }
        }
      });
    }

    // 4. Lấy giao dịch gần đây
    const recentTransactions = transactions ? transactions.slice(0, 5) : [];
    const recentTransactionsWithRoom = recentTransactions.map(t => {
        const roomName = rooms.find(r => r.id === t.phongId)?.maPhong || "---";
        const tDate = t.ngay || t.thoiGianTao;
        return { 
            ...t, 
            roomName,
            displayDate: tDate?.toDate ? dayjs(tDate.toDate()) : dayjs(tDate)
        };
    });

    return {
      revenueMonth,
      revenueYear,
      overdueInvoicesCount,
      expiringContractsCount: expiringContractsList.length,
      lineChartData,
      recentTransactions: recentTransactionsWithRoom,
    };
  }, [invoices, contracts, rooms, transactions]);

  // Biểu đồ tròn (Tách riêng ra khỏi stats)
  const pieChartData = useMemo(() => {
    const total = rooms.length;
    const empty = rooms.filter((r) => r.trangThai === "Trống").length;
    const occupied = total - empty;
    return [
      { name: "Trống", value: empty },
      { name: "Đang thuê", value: occupied },
    ];
  }, [rooms]);

  if (loading) return <h1>Đang tải...</h1>;

  const totalRooms = rooms.length;
  const availableRooms = rooms.filter((r) => r.trangThai === "Trống").length;
  const occupancyRate = totalRooms > 0 ? Math.round(((totalRooms - availableRooms) / totalRooms) * 100) : 0;

  // Styles
  const containerStyle = { padding: "16px", backgroundColor: "#f4f6f8", height: "100vh", display: "flex", flexDirection: "column", gap: "12px", overflow: "hidden", boxSizing: "border-box" };
  const headerStyle = { flexShrink: 0, marginBottom: "4px" };
  const statsGridStyle = { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", flexShrink: 0 };
  const chartAreaStyle = { flex: 1, display: "flex", flexDirection: "column", gap: "12px", minHeight: 0 };
  const lineChartStyle = { flex: 1.2, minHeight: 0 };
  const bottomRowStyle = { flex: 1, display: "flex", gap: "12px", minHeight: 0 };
  const halfColStyle = { flex: 1, height: "100%" };

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <Typography variant="h5" fontWeight="bold" sx={{ color: "#1a1a1a", fontSize: "1.25rem" }}>
          Tổng quan
        </Typography>
      </div>

      <div style={statsGridStyle}>
        <StatCard
          title="Doanh thu tháng"
          value={formatVND(stats.revenueMonth)}
          icon={<AttachMoneyIcon />}
          color="#00ab55"
          subText={`Năm: ${new Intl.NumberFormat("vi-VN", { notation: "compact" }).format(stats.revenueYear)}`}
        />
        <StatCard title="Tổng số phòng" value={totalRooms} icon={<HomeWorkIcon />} color="#1890ff" subText={`Trống: ${availableRooms}`} />
        <StatCard title="Hóa đơn quá hạn" value={stats.overdueInvoicesCount} icon={<WarningAmberIcon />} color="#ff4842" subText="Xử lý ngay" />
        <StatCard title="Hợp đồng sắp hết hạn" value={stats.expiringContractsCount} icon={<EventBusyIcon />} color="#ffc107" subText="< 30 ngày" />
      </div>

      <div style={chartAreaStyle}>
        {/* BIỂU ĐỒ ĐƯỜNG */}
        <div style={lineChartStyle}>
          <Paper sx={{ p: 2, borderRadius: "12px", boxShadow: "0px 2px 10px rgba(0,0,0,0.05)", height: "100%", display: "flex", flexDirection: "column" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
              <Typography variant="subtitle1" fontWeight="bold">Doanh thu {dayjs().year()}</Typography>
              <Chip icon={<TrendingUpIcon sx={{ fontSize: 16 }} />} label="Real-time" color="success" size="small" variant="outlined" sx={{ height: 24, fontSize: "0.7rem" }} />
            </Box>
            <Box sx={{ flexGrow: 1, width: "100%", height: "350px", position: "relative" }}>
              {isChartReady ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.lineChartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0e0e0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#666", fontSize: 11 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#666", fontSize: 11 }} tickFormatter={(value) => new Intl.NumberFormat("vi-VN", { notation: "compact" }).format(value)} />
                    <Tooltip formatter={(value) => formatVND(value)} contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: "10px", fontSize: "12px" }} />
                    <Line type="monotone" dataKey="doanhThu" name="Doanh thu" stroke="#1890ff" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                  <CircularProgress size={30} />
                </Box>
              )}
            </Box>
          </Paper>
        </div>

        <div style={bottomRowStyle}>
          {/* PIE CHART */}
          <div style={halfColStyle}>
            <Paper sx={{ p: 2, borderRadius: "12px", boxShadow: "0px 2px 10px rgba(0,0,0,0.05)", height: "100%", display: "flex", flexDirection: "column" }}>
              <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1 }}>Tỷ lệ lấp đầy</Typography>
              <Box sx={{ flexGrow: 1, position: "relative", minHeight: 0, display: "flex", justifyContent: "center", alignItems: "center" }}>
                {isChartReady ? (
                  <>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        {/* ĐÃ SỬA: Dùng pieChartData trực tiếp, không qua stats */}
                        <Pie data={pieChartData} cx="50%" cy="50%" innerRadius="60%" outerRadius="80%" paddingAngle={5} dataKey="value">
                          {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: "#fff", borderRadius: "12px", border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.15)", padding: "8px 12px", }} itemStyle={{ color: "#333", fontWeight: "bold", fontSize: "13px" }} separator=": " />
                      </PieChart>
                    </ResponsiveContainer>
                    <Box sx={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", textAlign: "center" }}>
                      <Typography variant="h5" fontWeight="bold">{occupancyRate}%</Typography>
                    </Box>
                  </>
                ) : (
                  <CircularProgress size={30} />
                )}
              </Box>
              <Box sx={{ display: "flex", justifyContent: "center", gap: 2, mt: 1 }}>
                {/* ĐÃ SỬA: Dùng pieChartData trực tiếp */}
                {pieChartData.map((entry, index) => (
                  <Box key={index} sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: COLORS[index] }} />
                    <Typography variant="caption" fontWeight="500">{entry.name}: {entry.value}</Typography>
                  </Box>
                ))}
              </Box>
            </Paper>
          </div>

          {/* DANH SÁCH GIAO DỊCH GẦN ĐÂY */}
          <div style={halfColStyle}>
            <Paper sx={{ p: 2, borderRadius: "12px", boxShadow: "0px 2px 10px rgba(0,0,0,0.05)", height: "100%", overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1, color: "#00ab55", display: "flex", alignItems: "center", gap: 1 }}>
                <PaymentIcon fontSize="small" /> Giao dịch mới nhất
              </Typography>
              <Box sx={{ flexGrow: 1, overflowY: "auto" }}>
                <List disablePadding>
                  {stats.recentTransactions.length > 0 ? (
                    stats.recentTransactions.map((t, index) => (
                      <React.Fragment key={t.id}>
                        <ListItem alignItems="center" sx={{ px: 0, py: 1 }}>
                          <ListItemAvatar sx={{ minWidth: 40 }}>
                            <Avatar variant="rounded" sx={{ bgcolor: "#e9ffe0", color: "#2e7d32", width: 36, height: 36 }}>
                              <AttachMoneyIcon sx={{ fontSize: 20 }} />
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            primary={`${t.maHoaDon} - ${t.roomName}`}
                            secondary={`${t.displayDate.format("DD/MM HH:mm")} • ${t.hinhThuc}`}
                            slotProps={{
                              primary: { variant: "body2", fontWeight: "bold", fontSize: "0.85rem" },
                              secondary: { fontSize: "0.75rem" }
                            }}
                          />
                          <Typography variant="caption" sx={{ fontWeight: "bold", color: "success.main", fontSize: "0.8rem" }}>
                            +{formatVND(t.soTien)}
                          </Typography>
                        </ListItem>
                        {index < stats.recentTransactions.length - 1 && <Divider component="li" />}
                      </React.Fragment>
                    ))
                  ) : (
                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", opacity: 0.5 }}>
                      <Typography variant="caption">Chưa có giao dịch nào.</Typography>
                    </Box>
                  )}
                </List>
              </Box>
            </Paper>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardHome;