# TROBA9 – Hệ thống quản lý nhà trọ

TROBA9 là ứng dụng web hỗ trợ chủ nhà và nhân viên quản lý hoạt động cho thuê phòng trọ trên một giao diện tập trung. Hệ thống bao quát quy trình từ quản lý phòng, khách thuê và hợp đồng đến lập hóa đơn, ghi nhận thanh toán và theo dõi sự cố.

Ứng dụng được xây dựng dưới dạng **Single Page Application (SPA)** với React, sử dụng Firebase cho xác thực và lưu trữ dữ liệu, Cloudinary để tải ảnh lên.

## Chức năng chính

### 1. Dashboard tổng quan
- Theo dõi doanh thu theo tháng và theo năm.
- Thống kê tổng số phòng, số phòng trống và tỷ lệ lấp đầy.
- Hiển thị số sự cố mới và hợp đồng sắp hết hạn trong vòng 30 ngày.
- Trực quan hóa doanh thu theo tháng và tỷ lệ phòng đang thuê bằng biểu đồ.

### 2. Quản lý phòng
- Thêm, xem, chỉnh sửa và xóa thông tin phòng.
- Quản lý mã phòng, diện tích, sức chứa, giá thuê, tiền cọc, mô tả và trạng thái phòng.
- Tải lên tối đa 4 ảnh cho mỗi phòng.
- Tìm kiếm, sắp xếp và phân trang danh sách phòng.
- Theo dõi trạng thái phòng: trống, đã thuê hoặc đang sửa chữa.

### 3. Quản lý khách thuê
- Lưu trữ thông tin cá nhân và liên hệ của khách thuê.
- Quản lý thông tin CCCD và ảnh hai mặt giấy tờ.
- Theo dõi trạng thái thuê và thông tin phòng/hợp đồng liên quan.
- Hỗ trợ thêm, xem chi tiết, chỉnh sửa và xóa hồ sơ khách thuê.

### 4. Quản lý hợp đồng
- Tạo và cập nhật hợp đồng gắn với phòng và một hoặc nhiều khách thuê.
- Chọn người đại diện hợp đồng, thời hạn thuê, giá thuê, tiền cọc và điều khoản.
- Thiết lập chu kỳ thanh toán theo tháng, quý hoặc năm.
- Cấu hình giá điện, giá nước, chỉ số ban đầu và các khoản phí dịch vụ.
- Kiểm tra mã hợp đồng trùng lặp.
- Đồng bộ trạng thái phòng và khách thuê khi tạo, cập nhật hoặc hủy hợp đồng bằng **Firestore batched writes**.
- Theo dõi hợp đồng đang hoạt động, sắp hết hạn, đã hết hạn và đã hủy.

### 5. Quản lý hóa đơn
- Tạo hóa đơn theo quy trình nhiều bước: thông tin hợp đồng, chỉ số điện, chỉ số nước, phí dịch vụ và tổng kết.
- Tự động tính tiền phòng, tiền điện, tiền nước, phí dịch vụ và tổng số tiền cần thanh toán.
- Lấy chỉ số điện/nước cuối kỳ trước làm chỉ số đầu kỳ tiếp theo khi có dữ liệu hóa đơn.
- Theo dõi trạng thái chưa thanh toán, thanh toán một phần và đã thanh toán.
- Tìm kiếm, sắp xếp và tải danh sách hóa đơn theo từng trang.
- Cung cấp trang xem hóa đơn qua đường dẫn riêng tại `/invoice/:id`.

### 6. Quản lý thanh toán và giao dịch
- Ghi nhận thanh toán toàn phần hoặc một phần cho hóa đơn.
- Hỗ trợ các phương thức tiền mặt, chuyển khoản và ví điện tử.
- Lưu thông tin giao dịch, ghi chú và ảnh biên lai.
- Tự động cập nhật số tiền đã thanh toán, số dư còn lại và trạng thái hóa đơn.
- Sử dụng Firestore batched writes để cập nhật hóa đơn và tạo giao dịch trong cùng một thao tác.
- Theo dõi lịch sử giao dịch và thống kê theo phương thức thanh toán.

### 7. Quản lý sự cố
- Tạo, xem, chỉnh sửa và xóa thông tin sự cố.
- Theo dõi tiến độ qua các trạng thái mới tiếp nhận, đang xử lý và hoàn thành.

### 8. Tài khoản và cài đặt
- Đăng ký/đăng nhập bằng Firebase Authentication (email và mật khẩu).
- Bảo vệ các tuyến dashboard dành cho người dùng đã đăng nhập.
- Quản lý hồ sơ người dùng, ảnh đại diện và thông tin liên hệ.
- Có hai vai trò ứng dụng: quản trị viên (admin) và nhân viên (staff).
- Quản lý tài khoản nhân viên, vai trò và trạng thái tài khoản trong dashboard.
- Cấu hình đơn giá điện/nước mặc định và giao diện sáng/tối.

## Công nghệ sử dụng

| Nhóm | Công nghệ |
|---|---|
| Frontend | React 19, JavaScript (ES Modules) |
| Build tool | Vite 7 |
| Routing | React Router DOM 7 |
| UI | Material UI (MUI) 7, Emotion |
| Backend services | Firebase Authentication, Cloud Firestore |
| Image hosting | Cloudinary Upload API |
| Charts | Recharts |
| Date handling | Day.js, MUI X Date Pickers |
| Notifications | Notistack |
| Code quality | ESLint |

## Cấu trúc dự án

```text
TROBA9/
├── public/                  # Tài nguyên tĩnh
├── src/
│   ├── assets/              # Hình ảnh, tài nguyên giao diện
│   ├── components/          # Form, modal, menu và component dùng chung
│   ├── firebase/            # Khởi tạo Firebase
│   ├── hooks/               # Custom hooks (xác thực, tải ảnh)
│   ├── layouts/             # Bố cục dashboard và chia sẻ dữ liệu
│   ├── pages/
│   │   ├── auth/            # Đăng nhập, đăng ký
│   │   └── dashboard/       # Các phân hệ quản lý
│   ├── App.jsx              # Khai báo các tuyến ứng dụng
│   ├── App.css
│   └── main.jsx             # Điểm khởi chạy React
├── .env                     # Biến môi trường (tự tạo, không commit)
├── index.html
├── package.json
└── vite.config.js
```

## Cài đặt và chạy dự án

### 1. Yêu cầu
- Node.js và npm.
- Một Firebase project đã bật **Email/Password Authentication** và **Cloud Firestore**.
- Một tài khoản Cloudinary để tải ảnh lên.

### 2. Clone repository và cài dependencies

```bash
git clone https://github.com/Issei32/TROBA9.git
cd TROBA9
npm install
```

### 3. Cấu hình biến môi trường

Tạo file `.env` tại thư mục gốc và khai báo các biến sau bằng thông tin của Firebase project và Cloudinary account:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=

VITE_CLOUDINARY_CLOUD_NAME=
VITE_CLOUDINARY_UPLOAD_PRESET=
```

Không sử dụng các giá trị mẫu ở trên để kết nối thật và không commit thông tin cấu hình riêng tư của môi trường triển khai lên repository.

### 4. Khởi chạy ứng dụng

```bash
npm run dev
```

Vite sẽ hiển thị địa chỉ local để mở ứng dụng trên trình duyệt.

### 5. Các lệnh khác

```bash
npm run build    # Build phiên bản production vào dist/
npm run preview  # Xem thử bản build production
npm run lint     # Kiểm tra mã nguồn bằng ESLint
```

## Các collection Firestore

Ứng dụng hiện sử dụng các collection chính sau:

| Collection | Dữ liệu |
|---|---|
| `users` | Hồ sơ tài khoản, vai trò và trạng thái người dùng |
| `phong-tro` | Thông tin phòng, giá thuê, trạng thái và ảnh |
| `nguoi-thue` | Hồ sơ khách thuê và thông tin giấy tờ |
| `hop-dong` | Thông tin hợp đồng và điều khoản thuê |
| `hoa-don` | Hóa đơn, chỉ số điện/nước và công nợ |
| `giao-dich` | Lịch sử thanh toán |
| `su-co` | Sự cố và trạng thái xử lý |
| `cai-dat` | Cấu hình đơn giá mặc định |

Dashboard đăng ký các listener Firestore bằng `onSnapshot` để cập nhật dữ liệu khi có thay đổi. Những nghiệp vụ cần cập nhật nhiều tài liệu liên quan, như tạo/hủy hợp đồng hoặc ghi nhận thanh toán, sử dụng `writeBatch` để gom các thao tác ghi.

## Lưu ý khi triển khai

- Cần cấu hình Firebase Authentication, Firestore và Cloudinary trước khi chạy ứng dụng.
- Repository không kèm file Firebase Firestore Security Rules. Trước khi triển khai thực tế, hãy thiết lập rules phù hợp với từng collection và vai trò người dùng. Việc bảo vệ route hoặc kiểm tra vai trò ở frontend không thay thế cho phân quyền ở Firestore Rules.
- Không đưa file `.env` chứa cấu hình môi trường của dự án lên Git.

---

**Repository:** https://github.com/Issei32/TROBA9
