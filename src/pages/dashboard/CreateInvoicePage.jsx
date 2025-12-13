// src/pages/dashboard/CreateInvoicePage.jsx

import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useDashboardData } from "../../layouts/MainLayout";
import {
  Box, Button, Stepper, Step, StepLabel, StepButton,
  TextField, FormControl, InputLabel, Select, MenuItem,
  Typography, IconButton, OutlinedInput, ListItemText,
  Checkbox, FormControlLabel 
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import dayjs from "dayjs";
import { useSnackbar } from "notistack";
import { db } from "../../firebase/firebase";
import { collection, addDoc, query, where, getDocs } from "firebase/firestore";

const formatVND = (value) => (Number(value) || 0).toLocaleString("vi-VN") + " đ";
const steps = ["Điền thông tin", "Chỉ số điện", "Chỉ số nước", "Dịch vụ", "Tổng kết"];

const generateInvoiceCode = () => {
  const now = dayjs();
  return `HD-${now.format("YYYYMMDD")}-${now.format("HHmmss")}`;
};

const layoutStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr 1fr 1fr",
  gap: "20px",
  marginTop: "10px",
};
const span2 = { gridColumn: "span 2" };
const span1 = { gridColumn: "span 1" };

function CreateInvoicePage() {
  const navigate = useNavigate();
  const { rooms, tenants, contracts, loading } = useDashboardData();
  const { enqueueSnackbar } = useSnackbar();

  const [activeStep, setActiveStep] = useState(0);
  const [maHoaDon, setMaHoaDon] = useState(generateInvoiceCode());
  const [hopDongId, setHopDongId] = useState("");
  const [selectedHopDong, setSelectedHopDong] = useState(null);
  const [thang, setThang] = useState(dayjs().month() + 1);
  const [nam, setNam] = useState(dayjs().year());
  const [hanThanhToan, setHanThanhToan] = useState(null);

  // STATE CHO CHECKBOX
  const [includeRoomPrice, setIncludeRoomPrice] = useState(true);

  const [chiSoDienDau, setChiSoDienDau] = useState(0);
  const [chiSoDienCuoi, setChiSoDienCuoi] = useState(0);
  const [chiSoNuocDau, setChiSoNuocDau] = useState(0);
  const [chiSoNuocCuoi, setChiSoNuocCuoi] = useState(0);
  const [phiDichVu, setPhiDichVu] = useState([]);
  const [ghiChu, setGhiChu] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Helpers
  const handleFocus = (v, s) => { if (v === 0 || v === "0") s(""); };
  const handleBlur = (v, s) => { if (v === "" || v === null || isNaN(Number(v))) s(0); };

  // Lọc HĐ
  const activeContracts = useMemo(() => {
    if (loading) return [];
    return contracts
      .filter((c) => c.trangThai === "Hoạt động")
      .map((c) => {
        const room = rooms.find((r) => r.id === c.phongId);
        const tenant = tenants.find((t) => t.id === c.nguoiDaiDienId);
        return {
          ...c,
          maPhong: room?.maPhong || "N/A",
          tenNguoiDaiDien: tenant?.hoTen || "N/A",
        };
      });
  }, [contracts, rooms, tenants, loading]);

  const tenantsInSelectedContract = useMemo(() => {
    if (!selectedHopDong || !selectedHopDong.khachThueIds) return [];
    return tenants.filter((t) => selectedHopDong.khachThueIds.includes(t.id));
  }, [selectedHopDong, tenants]);

  // Auto-fill
  useEffect(() => {
    const fetchContractDetails = async () => {
      if (!hopDongId) {
        setSelectedHopDong(null);
        return;
      }
      const hopDong = activeContracts.find((c) => c.id === hopDongId);
      if (!hopDong) return;

      setSelectedHopDong(hopDong);
      setHanThanhToan(dayjs().date(hopDong.ngayThanhToan || 15));
      setPhiDichVu(hopDong.phiDichVu || []);
      
      // Reset về true
      setIncludeRoomPrice(true); 

      try {
        const q = query(collection(db, "hoa-don"), where("hopDongId", "==", hopDongId));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const invoicesList = querySnapshot.docs.map((doc) => doc.data());
          invoicesList.sort((a, b) => {
            const namA = Number(a.nam); const namB = Number(b.nam);
            const thangA = Number(a.thang); const thangB = Number(b.thang);
            if (namA !== namB) return namB - namA;
            return thangB - thangA;
          });
          const last = invoicesList[0];
          setChiSoDienDau(last.chiSoDienCuoi || 0);
          setChiSoNuocDau(last.chiSoNuocCuoi || 0);
        } else {
          setChiSoDienDau(hopDong.chiSoDienBanDau || 0);
          setChiSoNuocDau(hopDong.chiSoNuocBanDau || 0);
        }
      } catch (error) {
        console.error("Lỗi khi lấy chỉ số cũ:", error);
        setChiSoDienDau(hopDong.chiSoDienBanDau || 0);
        setChiSoNuocDau(hopDong.chiSoNuocBanDau || 0);
      }
    };
    fetchContractDetails();
  }, [hopDongId, activeContracts]);

  // --- CẬP NHẬT LOGIC TÍNH TOÁN AN TOÀN ---
  const calculations = useMemo(() => {
    if (!selectedHopDong) return { soDien: 0, tienDien: 0, soNuoc: 0, tienNuoc: 0, tongDichVu: 0, tongTien: 0 };
    
    const soDien = Number(chiSoDienCuoi) - Number(chiSoDienDau);
    const tienDien = soDien * (selectedHopDong.giaDien || 0);
    
    const soNuoc = Number(chiSoNuocCuoi) - Number(chiSoNuocDau);
    const tienNuoc = soNuoc * (selectedHopDong.giaNuoc || 0);
    
    const tongDichVu = phiDichVu.reduce((sum, fee) => sum + Number(fee.gia || 0), 0);
    
    // LOGIC MỚI: Nếu là Tháng -> Luôn lấy giá. Nếu Quý/Năm -> Phụ thuộc Checkbox
    const isMonthly = selectedHopDong.chuKyThanhToan === 'Tháng';
    const tienPhong = (isMonthly || includeRoomPrice) ? (selectedHopDong.giaThue || 0) : 0;
    
    const tongTien = tienPhong + tienDien + tienNuoc + tongDichVu;
    return { soDien, tienDien, soNuoc, tienNuoc, tongDichVu, tongTien };
  }, [selectedHopDong, chiSoDienCuoi, chiSoDienDau, chiSoNuocCuoi, chiSoNuocDau, phiDichVu, includeRoomPrice]);

  const addServiceFee = () => setPhiDichVu([...phiDichVu, { ten: "", gia: 0 }]);
  const updateServiceFee = (i, f, v) => {
    const n = [...phiDichVu];
    n[i][f] = f === "gia" ? Number(v) : v;
    setPhiDichVu(n);
  };
  const removeServiceFee = (i) => {
    const n = [...phiDichVu];
    n.splice(i, 1);
    setPhiDichVu(n);
  };

  const isStepDisabled = (s) => {
    if (s === 1 && !hopDongId) return true;
    if (s === 2 && Number(chiSoDienCuoi) < Number(chiSoDienDau)) return true;
    if (s === 3 && Number(chiSoNuocCuoi) < Number(chiSoNuocDau)) return true;
    return false;
  };

  const handleNext = () => setActiveStep((p) => p + 1);
  const handleBack = () => setActiveStep((p) => p - 1);

  const handleCreateInvoice = async () => {
    if (Number(chiSoDienCuoi) < Number(chiSoDienDau)) {
      enqueueSnackbar(`Lỗi: Chỉ số điện mới (${chiSoDienCuoi}) nhỏ hơn chỉ số cũ (${chiSoDienDau})!`, { variant: "error" });
      setActiveStep(1); return;
    }
    if (Number(chiSoNuocCuoi) < Number(chiSoNuocDau)) {
      enqueueSnackbar(`Lỗi: Chỉ số nước mới (${chiSoNuocCuoi}) nhỏ hơn chỉ số cũ (${chiSoNuocDau})!`, { variant: "error" });
      setActiveStep(2); return;
    }

    setIsLoading(true);
    try {
      // Tính lại tiền phòng lần cuối
      const isMonthly = selectedHopDong.chuKyThanhToan === 'Tháng';
      const tienPhongFinal = (isMonthly || includeRoomPrice) ? (selectedHopDong.giaThue || 0) : 0;

      const invoiceData = {
        maHoaDon, hopDongId,
        phongId: selectedHopDong.phongId,
        khachThueIds: selectedHopDong.khachThueIds,
        nguoiDaiDienId: selectedHopDong.nguoiDaiDienId,
        thang: Number(thang), nam: Number(nam),
        hanThanhToan: hanThanhToan ? hanThanhToan.format("YYYY-MM-DD") : "",
        tienPhong: tienPhongFinal,
        daThanhToan: 0,
        conLai: calculations.tongTien,
        trangThai: "Chưa thanh toán",
        tongTien: calculations.tongTien,
        chiSoDienDau: Number(chiSoDienDau), chiSoDienCuoi: Number(chiSoDienCuoi),
        soDienDaSuDung: calculations.soDien, tienDien: calculations.tienDien,
        chiSoNuocDau: Number(chiSoNuocDau), chiSoNuocCuoi: Number(chiSoNuocCuoi),
        soNuocDaSuDung: calculations.soNuoc, tienNuoc: calculations.tienNuoc,
        phiDichVu: phiDichVu, ghiChu: ghiChu,
        createdAt: new Date(),
      };
      await addDoc(collection(db, "hoa-don"), invoiceData);
      enqueueSnackbar(`Tạo hóa đơn ${maHoaDon} thành công!`, { variant: "success" });
      navigate("/dashboard/hoa-don");
    } catch (error) {
      console.error(error);
      enqueueSnackbar("Tạo hóa đơn thất bại! Vui lòng thử lại.", { variant: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  // Xác định xem có phải hợp đồng tháng không để hiển thị UI
  const isMonthlyContract = selectedHopDong?.chuKyThanhToan === 'Tháng';

  return (
    <Box sx={{ padding: "0 24px" }}>
      <Box sx={{ display: "flex", alignItems: "center", mb: 2, mt: 2 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/dashboard/hoa-don")} sx={{ color: "#1976d2", fontWeight: "bold", textTransform: "none", fontSize: "1rem", padding: 0, minWidth: 0, mr: 1 }}>TRỞ VỀ</Button>
      </Box>
      <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: "bold", textAlign: "left" }}>Tạo một hóa đơn mới</Typography>

      <Box sx={{ width: "100%", marginBottom: 3, background: "transparent" }}>
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label, index) => (
            <Step key={label}><StepButton onClick={() => setActiveStep(index)} disabled={isStepDisabled(index)}>{label}</StepButton></Step>
          ))}
        </Stepper>
      </Box>

      <Box sx={{ background: "white", border: "1px solid #e0e0e0", borderRadius: "8px", padding: "24px" }}>
        {activeStep === 0 && (
          <div style={layoutStyle}>
            <div style={span2}><TextField label="Mã hóa đơn" value={maHoaDon} fullWidth disabled variant="filled" /></div>
            <div style={span2}>
              <FormControl fullWidth>
                <InputLabel>Hợp đồng*</InputLabel>
                <Select value={hopDongId} label="Hợp đồng*" onChange={(e) => setHopDongId(e.target.value)} required>
                  {activeContracts.map((c) => (<MenuItem key={c.id} value={c.id}>{c.maHopDong} ({c.maPhong} - {c.tenNguoiDaiDien})</MenuItem>))}
                </Select>
                <Typography variant="caption" color="primary" sx={{ paddingLeft: "10px" }}>{activeContracts.length} hợp đồng đang hoạt động</Typography>
              </FormControl>
            </div>
            <div style={span2}><TextField label="Phòng" value={selectedHopDong?.maPhong || "---"} fullWidth slotProps={{ input: { readOnly: true } }} variant="filled" /></div>
            <div style={span2}><TextField label="Khách thuê" value={tenantsInSelectedContract.map((t) => t.hoTen).join(", ") || "---"} fullWidth slotProps={{ input: { readOnly: true } }} variant="filled" multiline maxRows={3} /></div>
            <div style={span1}>
              <FormControl fullWidth>
                <InputLabel>Tháng*</InputLabel>
                <Select value={thang} label="Tháng*" onChange={(e) => setThang(e.target.value)} MenuProps={{ PaperProps: { sx: { maxHeight: 200 } } }}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (<MenuItem key={m} value={m}>Tháng {m}</MenuItem>))}
                </Select>
              </FormControl>
            </div>
            <div style={span1}><TextField label="Năm*" type="number" value={nam} onChange={(e) => setNam(e.target.value)} fullWidth /></div>
            <div style={span2}><DatePicker label="Hạn thanh toán" value={hanThanhToan} onChange={setHanThanhToan} format="DD/MM/YYYY" slotProps={{ textField: { fullWidth: true } }} /></div>
            
            {/* --- 3. UI CHECKBOX (CHỈ HIỆN KHI KHÔNG PHẢI THÁNG) --- */}
            <div style={span2}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <TextField
                  label="Tiền phòng (VND)"
                  // Nếu là Tháng hoặc Checkbox=True -> Hiện giá. Ngược lại hiện 0
                  value={(isMonthlyContract || includeRoomPrice) ? (selectedHopDong?.giaThue || 0) : 0}
                  fullWidth
                  disabled
                  variant="filled"
                  helperText={
                    isMonthlyContract 
                      ? formatVND(selectedHopDong?.giaThue) // Tháng: Luôn hiện giá
                      : (includeRoomPrice ? formatVND(selectedHopDong?.giaThue) : "Kỳ này chỉ thu tiền dịch vụ") // Quý/Năm: Tùy chọn
                  }
                />
                
                {/* Ẩn checkbox nếu là hợp đồng Tháng */}
                {!isMonthlyContract && selectedHopDong && (
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={includeRoomPrice}
                        onChange={(e) => setIncludeRoomPrice(e.target.checked)}
                        color="primary"
                      />
                    }
                    label="Thu tiền phòng"
                    sx={{ whiteSpace: 'nowrap' }}
                  />
                )}
              </Box>
            </div>
            {/* ------------------------------------ */}
          </div>
        )}

        {/* CÁC TAB KHÁC GIỮ NGUYÊN */}
        {activeStep === 1 && (
          <div style={layoutStyle}>
            <div style={span2}><TextField label="Chỉ số ban đầu (kWh)" value={chiSoDienDau} fullWidth disabled variant="filled" /></div>
            <div style={span2}>
              <TextField label="Chỉ số cuối kỳ (kWh)*" type="number" value={chiSoDienCuoi} onChange={(e) => setChiSoDienCuoi(e.target.value)} onFocus={() => handleFocus(chiSoDienCuoi, setChiSoDienCuoi)} onBlur={() => handleBlur(chiSoDienCuoi, setChiSoDienCuoi)} fullWidth required autoFocus error={Number(chiSoDienCuoi) < Number(chiSoDienDau)} helperText={Number(chiSoDienCuoi) < Number(chiSoDienDau) ? "Chỉ số mới không được nhỏ hơn chỉ số cũ!" : ""} />
            </div>
            <div style={span2}><TextField label="Số điện đã sử dụng (kWh)" value={calculations.soDien} fullWidth disabled variant="filled" /></div>
            <div style={span2}><TextField label="Tiền điện (VND)" value={calculations.tienDien} fullWidth disabled variant="filled" helperText={formatVND(calculations.tienDien)} /></div>
          </div>
        )}

        {activeStep === 2 && (
          <div style={layoutStyle}>
            <div style={span2}><TextField label="Chỉ số ban đầu (m³)" value={chiSoNuocDau} fullWidth disabled variant="filled" /></div>
            <div style={span2}>
              <TextField label="Chỉ số cuối kỳ (m³)*" type="number" value={chiSoNuocCuoi} onChange={(e) => setChiSoNuocCuoi(e.target.value)} onFocus={() => handleFocus(chiSoNuocCuoi, setChiSoNuocCuoi)} onBlur={() => handleBlur(chiSoNuocCuoi, setChiSoNuocCuoi)} fullWidth required autoFocus error={Number(chiSoNuocCuoi) < Number(chiSoNuocDau)} helperText={Number(chiSoNuocCuoi) < Number(chiSoNuocDau) ? "Chỉ số mới không được nhỏ hơn chỉ số cũ!" : ""} />
            </div>
            <div style={span2}><TextField label="Số nước đã sử dụng (m³)" value={calculations.soNuoc} fullWidth disabled variant="filled" /></div>
            <div style={span2}><TextField label="Tiền nước (VND)" value={calculations.tienNuoc} fullWidth disabled variant="filled" helperText={formatVND(calculations.tienNuoc)} /></div>
          </div>
        )}

        {activeStep === 3 && (
          <Box>
            <Typography variant="h6" gutterBottom>Phí dịch vụ từ hợp đồng</Typography>
            {phiDichVu.map((fee, index) => (
              <Box key={index} sx={{ display: "flex", gap: 2, mb: 2 }}>
                <TextField label="Tên dịch vụ" value={fee.ten} onChange={(e) => updateServiceFee(index, "ten", e.target.value)} fullWidth size="small" sx={{ flex: 2 }} />
                <TextField label="Số tiền" type="number" value={fee.gia} onChange={(e) => updateServiceFee(index, "gia", e.target.value)} onFocus={() => { if (fee.gia === 0 || fee.gia === "0") updateServiceFee(index, "gia", ""); }} onBlur={() => { if (fee.gia === "" || fee.gia === null) updateServiceFee(index, "gia", 0); }} fullWidth size="small" sx={{ flex: 1 }} helperText={formatVND(fee.gia)} />
                <IconButton onClick={() => removeServiceFee(index)} color="error"><DeleteIcon /></IconButton>
              </Box>
            ))}
            <Button startIcon={<AddIcon />} onClick={addServiceFee} variant="outlined">Thêm dịch vụ phát sinh</Button>
          </Box>
        )}

        {activeStep === 4 && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
            <Typography variant="h6" color="textSecondary" gutterBottom>TỔNG TIỀN CẦN THANH TOÁN</Typography>
            <Typography variant="h2" sx={{ fontWeight: "bold", color: "#333", mb: 4 }}>{formatVND(calculations.tongTien)}</Typography>
            <div style={{ width: "100%", maxWidth: "600px", display: "flex", gap: "20px" }}>
              <div style={{ flex: 1, padding: "15px", border: "1px solid #eee", borderRadius: "8px", background: "#f9f9f9" }}>
                <Typography variant="caption" display="block" color="textSecondary">Trạng thái mặc định</Typography>
                <Typography variant="h6" sx={{ fontWeight: "bold", color: "orange" }}>Chưa thanh toán</Typography>
              </div>
              <div style={{ flex: 1 }}><TextField label="Ghi chú hóa đơn" value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} fullWidth multiline rows={2} /></div>
            </div>
          </div>
        )}
      </Box>

      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 3, mb: 3 }}>
        <Button variant="contained" startIcon={<ArrowBackIcon />} onClick={handleBack} disabled={activeStep === 0} sx={{ backgroundColor: "black", "&:hover": { backgroundColor: "#333" } }}>Trở lại</Button>
        {activeStep === steps.length - 1 ? (
          <Button variant="contained" onClick={handleCreateInvoice} disabled={isLoading} sx={{ backgroundColor: "black", "&:hover": { backgroundColor: "#333" } }}>{isLoading ? "Đang tạo..." : "Tạo hóa đơn"}</Button>
        ) : (
          <Button variant="contained" endIcon={<ArrowForwardIcon />} onClick={handleNext} disabled={isStepDisabled(activeStep + 1)} sx={{ backgroundColor: "black", "&:hover": { backgroundColor: "#333" } }}>Tiếp theo</Button>
        )}
      </Box>
    </Box>
  );
}

export default CreateInvoicePage;