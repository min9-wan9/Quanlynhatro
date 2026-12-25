# CHƯƠNG 4: XÂY DỰNG VÀ TRIỂN KHAI HỆ THỐNG

## 4.1. Môi trường phát triển và Công nghệ sử dụng

Hệ thống Quản lý Nhà trọ Thông minh (**SmartHost**) được xây dựng theo kiến trúc **Client–Server** tách biệt giữa Frontend (SPA) và Backend (RESTful API), đóng gói và vận hành đồng bộ bằng **Docker Compose** cùng hệ quản trị cơ sở dữ liệu **PostgreSQL**.

### 4.1.1. Công nghệ và thư viện sử dụng

| Thành phần | Công nghệ / Thư viện | Phiên bản | Vai trò trong hệ thống |
| :--- | :--- | :--- | :--- |
| **Frontend** | React, TypeScript | `19.2.8` / `~6.0.2` | Xây dựng giao diện người dùng theo component |
| | Vite | `^8.3.0` | Bundler, dev server và cấu hình proxy `/api` |
| | Tailwind CSS | `^4.3.3` | Thiết kế giao diện responsive |
| | React Router DOM | `^7.18.4` | Điều hướng và bảo vệ route theo vai trò (`ADMIN`, `LANDLORD`, `TENANT`) |
| | Axios, Lucide React | `^1.20.0` / `^1.49.0` | Gọi HTTP API (kèm JWT interceptor) và hệ thống biểu tượng |
| **Backend** | Node.js, Express.js, TypeScript | `22` / `^5.2.1` / `^6.0.3` | Xây dựng máy chủ RESTful API |
| | Prisma ORM | `^5.22.0` | Ánh xạ đối tượng – quan hệ (ORM), quản lý schema và truy vấn an toàn |
| | `bcryptjs`, `crypto` (Node.js) | `^3.0.3` | Băm mật khẩu, ký JWT `HS256` và ký giao dịch VNPay `HMAC-SHA512` |
| | `@google/generative-ai`, `dotenv`, `cors` | `^0.24.1` / `^18.0.5` / `^2.8.6` | Kết nối Google Gemini AI, nạp biến môi trường và cấu hình CORS |
| **Cơ sở dữ liệu** | PostgreSQL | `15` | Lưu trữ dữ liệu quan hệ chuẩn 3NF và Nhật ký hoạt động |
| **Triển khai** | Docker & Docker Compose | — | Đóng gói 3 container (`nhatro_db`, `nhatro_backend`, `nhatro_frontend`) |

### 4.1.2. Tổ chức cấu trúc mã nguồn

Mã nguồn dự án được tổ chức theo cấu trúc module rõ ràng, tách biệt từng nghiệp vụ ở Backend và từng vai trò màn hình ở Frontend:

```text
Quan ly nha tro/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Định nghĩa CSDL PostgreSQL (9 bảng, 5 enum)
│   │   └── seed.ts                # Nạp dữ liệu mẫu (Admin, 2 Chủ trọ, Khách thuê)
│   ├── src/
│   │   ├── config/                # Cấu hình biến môi trường (env.ts) và Prisma Client (db.ts)
│   │   ├── middleware/            # Xác thực JWT và phân quyền RBAC (auth.middleware.ts)
│   │   ├── utils/                 # Tạo & xác thực JWT HS256 (jwt.ts)
│   │   ├── modules/
│   │   │   ├── audit/             # Ghi và truy vấn Nhật ký hoạt động (ActivityLog)
│   │   │   ├── chat/              # Chatbot Gemini AI Function Calling + Fallback Form Q&A
│   │   │   ├── contracts/         # Quản lý Hợp đồng, Check-in, Check-out, Gia hạn
│   │   │   ├── invoices/          # Quản lý Hóa đơn, Chốt hàng loạt, AutoPay, VietQR
│   │   │   ├── issues/            # Tiếp nhận & xử lý báo cáo sự cố phòng
│   │   │   ├── payments/          # VNPay Sandbox (HMAC-SHA512), Nạp ví & Webhook IPN
│   │   │   ├── rooms/             # Quản lý Phòng trọ & Chỉ số điện nước
│   │   │   └── users/             # Đăng nhập, Quản lý Chủ trọ & Khách thuê
│   │   ├── app.ts                 # Khai báo Express app & gắn các router
│   │   └── server.ts              # Điểm khởi chạy server Backend (cổng 3000)
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── context/AuthContext.tsx          # Lưu trạng thái đăng nhập & gắn JWT vào Axios
│   │   ├── components/
│   │   │   ├── ProtectedRoute.tsx           # Chặn truy cập trái phép theo Role
│   │   │   ├── Sidebar.tsx                  # Thanh điều hướng cho Chủ trọ / Admin
│   │   │   ├── InvoiceDetail.tsx            # Phiếu báo tiền phòng & dịch vụ + VNPay/VietQR
│   │   │   ├── ContractDetail.tsx           # Biểu mẫu hợp đồng thuê điện tử
│   │   │   ├── CheckOutRequestModal.tsx     # Form gửi yêu cầu trả phòng (Khách thuê)
│   │   │   ├── CheckOutProcessModal.tsx     # Form quyết toán cọc khi trả phòng (Chủ trọ)
│   │   │   └── ChatWidget.tsx               # Cửa sổ Chatbot Trợ lý ảo SmartHost
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx                # Trang đăng nhập đa vai trò
│   │   │   ├── SystemAdminDashboard.tsx     # Giao diện Admin (Nhật ký & Quản lý Chủ trọ)
│   │   │   ├── AdminDashboard.tsx           # Giao diện Chủ trọ vận hành nhà trọ
│   │   │   ├── TenantPortal.tsx             # Cổng thông tin Khách thuê
│   │   │   └── VNPaySandboxPage.tsx         # Cổng thanh toán giả lập VNPay Sandbox
│   │   └── App.tsx
│   └── Dockerfile
└── docker-compose.yml
```

> **[CHÈN HÌNH 4.1: Ảnh chụp cấu trúc thư mục mã nguồn dự án trên IDE]**

---

## 4.2. Xây dựng hệ thống Backend và RESTful API

Backend được thiết kế theo mô hình phân lớp `Routes → Middleware → Controller → Service → Prisma ORM`. Mọi nghiệp vụ quan trọng đều được kiểm tra quyền truy cập tại tầng middleware/service và tự động ghi vết vào bảng `ActivityLog`.

### 4.2.1. Xác thực JWT, Phân quyền 3 cấp và Cô lập dữ liệu đa Chủ trọ

Hệ thống chia 3 vai trò (`ADMIN`, `LANDLORD`, `TENANT`). Khi người dùng đăng nhập thành công qua `POST /api/users/login`, Backend cấp một **JSON Web Token (JWT)** ký bằng thuật toán `HS256` chứa `{ userId, role, fullName }`.

Tại tầng middleware (`backend/src/middleware/auth.middleware.ts`), hàm `authenticate` xác thực chữ ký token, truy vấn kiểm tra trạng thái `isActive` trong PostgreSQL (đảm bảo tài khoản Chủ trọ bị Admin khóa sẽ bị từ chối ngay lập tức với mã `403`), sau đó hàm `authorize(...roles)` kiểm tra quyền hạn của từng endpoint.

Để đảm bảo **nhiều Chủ trọ dùng chung hệ thống nhưng dữ liệu hoàn toàn độc lập**, các service (`RoomsService`, `ContractsService`, `InvoicesService`, `IssuesService`, `UsersService`) không tin ID do client gửi lên mà lấy trực tiếp `req.user.id` từ JWT để lọc truy vấn (`where: { landlordId: req.user.id }`) và kiểm tra quyền sở hữu trước khi cho phép sửa hoặc xóa bản ghi.

### 4.2.2. Ghi nhận Nhật ký hoạt động (`AuditService`)

Module `audit` (`backend/src/modules/audit/`) cung cấp phương thức `auditService.log(...)` được gọi tự động tại các điểm nghiệp vụ trọng yếu: đăng nhập (`LOGIN`), tạo/khóa tài khoản Chủ trọ (`CREATE_LANDLORD`, `LOCK_LANDLORD`, `UNLOCK_LANDLORD`), thao tác phòng và chốt điện nước (`CREATE_ROOM`, `RECORD_UTILITY`), lập/ký/gia hạn/trả hợp đồng (`CREATE_CONTRACT`, `EXTEND_CONTRACT`, `PROCESS_CHECKOUT`), chốt hóa đơn và thanh toán (`BULK_GENERATE_INVOICES`, `VNPAY_PAYMENT`, `VNPAY_TOPUP`). Endpoint `GET /api/audit-logs` được bảo vệ bằng `authorize('ADMIN')`, hỗ trợ lọc theo Chủ trọ, loại hành động, khoảng thời gian, từ khóa và phân trang.

### 4.2.3. Nghiệp vụ Chốt hóa đơn hàng loạt và Ví AutoPay

Tại `InvoicesService.bulkGenerateInvoices`, hệ thống chỉ quét các phòng đang có trạng thái `OCCUPIED` thuộc về đúng Chủ trọ đang thao tác, lấy hai kỳ chỉ số điện/nước gần nhất để tính lượng tiêu thụ (`elecUsage`, `waterUsage`) và tổng tiền hóa đơn. Nếu khách thuê đã bật `isAutoPay` và `walletBalance >= amount`, hệ thống thực hiện trừ số dư ví, tạo bản ghi `Payment` (`method: 'WALLET_AUTO_PAY'`) và chuyển hóa đơn sang `PAID` tự động.

### 4.2.4. Tích hợp Thanh toán giả lập VNPay Sandbox (Hóa đơn & Nạp ví)

Hệ thống hỗ trợ 2 chế độ tự động trong `PaymentsService`: khi `.env` có `VNP_TMN_CODE` và `VNP_HASH_SECRET` thật từ cổng developer VNPay sẽ chuyển hướng sang `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html`; khi chưa cấu hình key thật sẽ tự động kích hoạt **VNPay Sandbox Simulator nội bộ** tại `/vnpay-sandbox`.

Cả hai chế độ đều dùng chung quy trình chuẩn VNPay v2.1.0: nhân số tiền với `100` (`vnp_Amount`), định dạng thời gian theo múi giờ `GMT+7` (`yyyyMMddHHmmss`), phân biệt loại giao dịch qua `vnp_TxnRef` (`TOPUP_<userId>_<timestamp>` cho nạp ví và `<invoiceId>_<timestamp>` cho thanh toán hóa đơn), sắp xếp tham số theo alphabet và ký/xác thực bằng **HMAC-SHA512**:

```typescript
// Đoạn mã ký và xác thực chữ ký HMAC-SHA512 chuẩn VNPay (vnpay.helper.ts)
export function signVnpParams(
  params: Record<string, string | number | undefined | null>,
  secretKey: string
): string {
  const signData = buildVnpSignData(params);
  return crypto
    .createHmac('sha512', secretKey)
    .update(Buffer.from(signData, 'utf-8'))
    .digest('hex');
}

export function verifyVnpSignature(
  query: Record<string, unknown>,
  secretKey: string
): boolean {
  const receivedHash = typeof query.vnp_SecureHash === 'string' ? query.vnp_SecureHash : '';
  if (!receivedHash) return false;
  // ... lọc bỏ vnp_SecureHash, vnp_SecureHashType rồi tính lại expectedHash ...
  return crypto.timingSafeEqual(
    Buffer.from(receivedHash.toLowerCase(), 'utf8'),
    Buffer.from(expectedHash.toLowerCase(), 'utf8')
  );
}
```

Khi VNPay trả kết quả về `GET /api/payments/vnpay-return` hoặc `GET /api/payments/vnpay-ipn`, Backend kiểm tra tính toàn vẹn chữ ký (mã `97` nếu sai), kiểm tra chống xử lý trùng qua `transactionId` (mã `02`), sau đó thực hiện cập nhật hóa đơn (`PAID`) hoặc cộng `walletBalance` trong một `prisma.$transaction`.

### 4.2.5. Tích hợp Trợ lý ảo Google Gemini AI kèm cơ chế dự phòng

Tại `ChatService` (`backend/src/modules/chat/chat.service.ts`), Chatbot sử dụng SDK `@google/generative-ai` kết hợp **Function Calling** với 4 công cụ truy vấn dữ liệu thời gian thực: `checkAvailableRooms`, `getInvoiceStatus`, `createIssueReport`, và `getRentalRules`.

Để đảm bảo hệ thống luôn vận hành ổn định ngay cả khi API key hết hạn, mạng gián đoạn hoặc model gặp tình trạng quá tải (`503`), `ChatService.processChat` được thiết kế theo cơ chế **dự phòng nhiều tầng**: thử lần lượt danh sách các model Gemini (với timeout 8 giây mỗi lượt), và nếu tất cả đều không phản hồi sẽ tự động chuyển về `processFallbackChat` (so khớp từ khóa tra cứu phòng trống, nội quy, hóa đơn, báo hỏng và bộ 20 câu hỏi Q&A định nghĩa sẵn theo form):

```typescript
// Cơ chế chạy Gemini đa model kèm dự phòng Form Q&A (chat.service.ts)
async processChat(
  message: string,
  history: ChatHistoryItem[] = [],
  userContext?: ChatUserContext
): Promise<ChatReply> {
  const apiKey = this.getApiKey();
  if (apiKey) {
    for (const modelName of this.getModelCandidates()) {
      try {
        return await this.tryGeminiWithModel(apiKey, modelName, message, history, userContext);
      } catch (error) {
        if (this.isFatalKeyError(error)) break;
      }
    }
  }
  return this.processFallbackChat(message, userContext);
}
```

### 4.2.6. Tổng hợp các nhóm RESTful API chính

| Nhóm API | Phương thức & Đường dẫn | Quyền truy cập | Chức năng |
| :--- | :--- | :--- | :--- |
| **Users & Auth** | `POST /api/users/login` | Công khai | Đăng nhập, cấp JWT token và ghi log |
| | `GET / POST /api/users/landlords`, `PATCH .../status` | `ADMIN` | Danh sách, tạo mới, khóa/mở khóa Chủ trọ |
| | `GET / POST /api/users`, `PUT /api/users/:id` | `ADMIN`, `LANDLORD`, `TENANT` (chính chủ) | Quản lý khách thuê và cài đặt AutoPay |
| **Audit Logs** | `GET /api/audit-logs` | `ADMIN` | Truy vấn, lọc và phân trang Nhật ký hoạt động |
| **Rooms** | `GET / POST /api/rooms`, `PUT / DELETE /api/rooms/:id` | `LANDLORD`, `ADMIN` | CRUD phòng theo phạm vi `landlordId` |
| | `POST /api/rooms/:id/utilities` | `LANDLORD`, `ADMIN` | Lưu chỉ số điện/nước hàng tháng |
| **Contracts** | `GET / POST /api/contracts`, `PUT / DELETE /api/contracts/:id` | `LANDLORD`, `ADMIN`, `TENANT` (xem của mình) | Lập, sửa, xóa hợp đồng thuê |
| | `POST /api/contracts/:id/sign` | `TENANT`, `LANDLORD`, `ADMIN` | Ký xác nhận hợp đồng điện tử |
| | `POST /api/contracts/:id/check-out`, `POST .../process` | `TENANT` / `LANDLORD` | Gửi và duyệt/từ chối yêu cầu trả phòng |
| | `POST /api/contracts/:id/request-extension`, `POST .../extend` | `TENANT` / `LANDLORD` | Xin gia hạn và duyệt/gia hạn hợp đồng |
| **Invoices** | `GET / POST /api/invoices`, `POST /api/invoices/bulk-generate` | `LANDLORD`, `ADMIN`, `TENANT` (xem của mình) | Xem, lập hóa đơn lẻ, chốt hóa đơn hàng loạt |
| | `GET /api/invoices/:id/payment-qr` | Đã đăng nhập | Tạo ảnh QR VietQR động theo hóa đơn |
| **Payments** | `POST /api/payments/vnpay/create-url`, `create-topup-url` | Công khai / Đã đăng nhập | Khởi tạo URL thanh toán & nạp ví VNPay Sandbox |
| | `GET /api/payments/vnpay-return`, `GET /api/payments/vnpay-ipn` | VNPay Callback | Xác thực `HMAC-SHA512` và gạch nợ/cộng ví |
| | `POST /api/payments/webhook` | Secret Key / IPN | Webhook giả lập Casso/SePay gạch nợ hóa đơn |
| **Issues & Chat** | `GET / POST /api/issues`, `PUT /api/issues/:id/resolve` | Đã đăng nhập / `LANDLORD` | Báo cáo sự cố và cập nhật đã xử lý |
| | `POST /api/chat` | Công khai / Đã đăng nhập | Xử lý hội thoại Chatbot Gemini AI & Fallback |

---

## 4.3. Xây dựng giao diện người dùng (Frontend)

Giao diện được xây dựng bằng React + Tailwind CSS, sử dụng `AuthContext` (`frontend/src/context/AuthContext.tsx`) để lưu phiên đăng nhập trong `localStorage`, tự động chèn `Authorization: Bearer <token>` vào mọi request Axios, và dùng `ProtectedRoute` để phân luồng giao diện theo vai trò.

### 4.3.1. Màn hình Đăng nhập và Điều hướng theo vai trò

Trang đăng nhập (`LoginPage.tsx`) cung cấp hai chế độ đăng nhập (**Chủ trọ / Admin** và **Khách thuê phòng**) cùng các nút điền nhanh tài khoản kiểm thử. Sau khi đăng nhập thành công, hệ thống tự động điều hướng: `ADMIN` đến `/system-admin`, `LANDLORD` đến `/admin`, và `TENANT` đến `/`.

> **[CHÈN HÌNH 4.2: Giao diện trang Đăng nhập SmartHost (LoginPage)]**

### 4.3.2. Phân hệ Quản trị Hệ thống (`ADMIN`)

Trang `SystemAdminDashboard.tsx` (`/system-admin`) phục vụ riêng cho vai trò Quản trị viên, gồm 2 tab chính:
* **Tab Nhật ký hoạt động:** Hiển thị bảng thời gian thực toàn bộ thao tác trên hệ thống, hỗ trợ lọc theo Chủ trọ, loại hành động, khoảng thời gian, tìm kiếm từ khóa và phân trang.
* **Tab Quản lý Chủ trọ:** Hiển thị các thẻ KPI tổng hợp (Tổng Chủ trọ, Chủ trọ hoạt động, Tổng số phòng hệ thống, Số bản ghi nhật ký), danh sách Chủ trọ kèm số phòng/khách/hóa đơn, nút **Thêm Chủ trọ**, nút **Khóa / Mở khóa** tài khoản và nút **Xem log** nhanh cho từng Chủ trọ.

> **[CHÈN HÌNH 4.3: Giao diện Admin — Tab Nhật ký hoạt động toàn hệ thống]**
>
> **[CHÈN HÌNH 4.4: Giao diện Admin — Tab Quản lý tài khoản Chủ trọ]**

### 4.3.3. Phân hệ Chủ trọ (`LANDLORD`)

Trang `AdminDashboard.tsx` (`/admin`) cung cấp đầy đủ công cụ vận hành cho từng Chủ trọ trên dữ liệu độc lập của riêng mình:
* **Tổng quan KPI & Cảnh báo chờ duyệt:** Thống kê doanh thu đã thu, công nợ chờ thu, tỷ lệ lấp đầy phòng và thanh cảnh báo nổi bật khi có yêu cầu trả phòng hoặc xin gia hạn đang chờ xử lý.
* **Quản lý Phòng & Tính Điện Nước:** Thêm/sửa/xóa phòng, cấp tài khoản khách thuê và bảng nhập chỉ số công tơ điện/nước theo tháng.
* **Quản lý Thu tiền, Phiếu báo hóa đơn & Form Lập/Sửa chi tiết:** Hỗ trợ **Chốt hóa đơn hàng loạt** hoặc **Lập hóa đơn lẻ** (tự cộng tổng tiền từ tiền phòng, điện, nước, phí dịch vụ). Khi xem chi tiết, component `InvoiceDetail.tsx` hiển thị theo mẫu **Phiếu báo tiền phòng & dịch vụ** thực tế gồm thông tin nhà trọ, số phiếu `#INV-...`, con dấu trạng thái, bảng kê 4 khoản mục, tổng tiền bằng chữ tiếng Việt, lịch sử giao dịch và nút **In phiếu / PDF**.
* **Quản lý Hợp đồng, Duyệt Check-out & Gia hạn phòng:** Hiển thị khối **Yêu cầu Trả phòng** (nút **Duyệt & Quyết toán cọc** mở `CheckOutProcessModal` và nút **Từ chối**) và khối **Yêu cầu Gia hạn** (nút **Duyệt gia hạn**, **Tùy chỉnh**, **Từ chối**), cùng nút **Gia hạn** trực tiếp trên từng hợp đồng.
* **Xử lý Sự cố:** Xem mô tả, hình ảnh hiện trường khách gửi và đánh dấu đã xử lý.

> **[CHÈN HÌNH 4.5: Giao diện Chủ trọ — Tổng quan KPI & Quản lý phòng trọ]**
>
> **[CHÈN HÌNH 4.6: Giao diện Chủ trọ — Bảng hóa đơn & Form lập/sửa hóa đơn chi tiết]**
>
> **[CHÈN HÌNH 4.7: Giao diện Phiếu báo tiền phòng & dịch vụ (InvoiceDetail)]**
>
> **[CHÈN HÌNH 4.8: Giao diện Chủ trọ — Duyệt yêu cầu Trả phòng (Check-out) & Gia hạn hợp đồng]**

### 4.3.4. Phân hệ Khách thuê (`TENANT`), VNPay Sandbox và Trợ lý ảo AI

Trang `TenantPortal.tsx` (`/`) cho phép khách thuê theo dõi mọi thông tin minh bạch:
* **Thông tin phòng & Hợp đồng:** Xem chi tiết hợp đồng điện tử (`ContractDetail.tsx`), danh sách thiết bị bàn giao, gửi yêu cầu **Xin gia hạn phòng** (`+3 / +6 / +12 tháng`) hoặc **Yêu cầu trả phòng** (`CheckOutRequestModal.tsx`) và theo dõi trạng thái xử lý từ Chủ trọ.
* **Theo dõi Điện/Nước & Hóa đơn:** Đối chiếu chỉ số cũ – mới, mở phiếu hóa đơn và thực hiện thanh toán qua **VNPay Sandbox** hoặc quét mã **VietQR**. Khi chọn VNPay Sandbox, hệ thống chuyển sang trang `VNPaySandboxPage.tsx` (`/vnpay-sandbox`), hiển thị thông tin đơn hàng, thẻ test chuẩn NCB (`9704198526191432198`, chủ thẻ `NGUYEN VAN A`, ngày phát hành `07/15`, OTP `123456`) cùng 3 nút kịch bản kiểm thử (`Thành công - Mã 00`, `Lỗi số dư - Mã 51`, `Hủy giao dịch - Mã 24`).
* **Ví nội bộ & AutoPay:** Xem số dư ví, bật/tắt tự động thanh toán và **Nạp tiền giả lập qua VNPay Sandbox** (các mức nhanh `500k`, `1.000k`, `2.000k`, `5.000k` hoặc nhập tùy ý).
* **Báo hỏng & Trợ lý ảo SmartHost:** Gửi sự cố kèm ảnh; sử dụng `ChatWidget.tsx` nổi ở góc phải màn hình để hỏi đáp 24/7 với nhãn hiển thị chế độ đang hoạt động (`Gemini AI đang hoạt động` hoặc `Chế độ dự phòng (Form)`).

> **[CHÈN HÌNH 4.9: Giao diện Khách thuê — Hợp đồng, Điện/Nước & Ví VNPay Sandbox]**
>
> **[CHÈN HÌNH 4.10: Giao diện Cổng thanh toán VNPay Sandbox giả lập]**
>
> **[CHÈN HÌNH 4.11: Giao diện Trợ lý ảo Chatbot SmartHost (Gemini AI & Chế độ dự phòng)]**

---

## 4.4. Triển khai hệ thống bằng Docker Compose

Hệ thống được cấu hình triển khai đồng bộ thông qua tệp `docker-compose.yml` gồm 3 service chạy trên cùng một mạng nội bộ Docker:

1. **`postgres` (`nhatro_db`):** Chạy image `postgres:15`, mở cổng `5432`, lưu trữ bền vững dữ liệu bằng volume `pgdata`.
2. **`backend` (`nhatro_backend`):** Build từ `backend/Dockerfile` (`node:22-slim` + `openssl` cho Prisma), mở cổng `3000`, nhận các biến môi trường kết nối DB, `GEMINI_API_KEY`, cấu hình VietQR (`BANK_BIN`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME`), `PAYMENT_WEBHOOK_SECRET` và cấu hình VNPay Sandbox (`VNP_TMN_CODE`, `VNP_HASH_SECRET`, `VNP_URL`, `FRONTEND_URL`). Khi khởi động tự động chạy:
   ```sh
   npx prisma db push --accept-data-loss && npx ts-node prisma/seed.ts && npx ts-node src/server.ts
   ```
3. **`frontend` (`nhatro_frontend`):** Build từ `frontend/Dockerfile` (`node:22-alpine`), mở cổng `5173`, cấu hình `vite.config.ts` chuyển tiếp toàn bộ yêu cầu `/api/*` sang `http://backend:3000`.

**Quy trình triển khai trên máy chủ / máy cục bộ:**
* **Bước 1:** Chuẩn bị file `.env` ở thư mục gốc dự án (khai báo `GEMINI_API_KEY`, tùy chọn `VNP_TMN_CODE` / `VNP_HASH_SECRET` nếu dùng server VNPay Sandbox bên ngoài).
* **Bước 2:** Chạy lệnh dựng và khởi động toàn bộ hệ thống:
  ```bash
  docker compose up -d --build
  ```
* **Bước 3:** Truy cập giao diện người dùng tại `http://localhost:5173` và kiểm tra trạng thái API tại `http://localhost:3000/health`.

> **[CHÈN HÌNH 4.12: Ảnh chụp terminal chạy `docker compose up -d --build` và `docker ps` các container đang hoạt động]**

---

## 4.5. Kiểm thử hệ thống

Quá trình kiểm thử bao gồm kiểm tra biên dịch TypeScript (`tsc --noEmit` ở Backend, `vite build` và `oxlint` ở Frontend) và kiểm thử chức năng thực tế trên các container đang chạy.

### Bảng kịch bản và kết quả kiểm thử chức năng

| Mã TC | Chức năng kiểm thử | Dữ liệu & Thao tác thực hiện | Kết quả mong đợi | Kết quả thực tế |
| :--- | :--- | :--- | :--- | :--- |
| **TC01** | Đăng nhập & Phân quyền 3 cấp | Đăng nhập lần lượt bằng `admin@nhatro.com`, `chutro1@nhatro.com`, `0911111111`; dùng token Chủ trọ gọi `GET /api/audit-logs`. | Điều hướng đúng `/system-admin`, `/admin`, `/`; Chủ trọ gọi `/api/audit-logs` bị chặn mã `403`. | **Đạt** (HTTP `200` khi đăng nhập, HTTP `403` khi Chủ trọ truy cập log Admin). |
| **TC02** | Cô lập dữ liệu đa Chủ trọ | Chủ trọ 1 (`chutro1@nhatro.com`) và Chủ trọ 2 (`chutro2@nhatro.com`) đều có phòng `101`; gọi `GET /api/rooms` bằng từng token. | Mỗi Chủ trọ chỉ nhìn thấy phòng, hợp đồng, hóa đơn và khách thuê của riêng mình. | **Đạt** (Chủ trọ 1 thấy cụm phòng `101`–`304`, Chủ trọ 2 chỉ thấy `101`, `301`). |
| **TC03** | Khóa tài khoản & Ghi Nhật ký hoạt động | Admin tạo mới Chủ trọ 3 (`chutro3@nhatro.com`), khóa tài khoản rồi thử đăng nhập lại; kiểm tra tab Nhật ký. | Chủ trọ bị khóa không đăng nhập được; mọi thao tác hiển thị đầy đủ trên bảng `ActivityLog`. | **Đạt** (Ghi log tự động và lọc theo Chủ trọ/hành động chính xác). |
| **TC04** | Chốt điện nước & Lập hóa đơn chi tiết | Chủ trọ lập hóa đơn lẻ / chốt hàng loạt, mở phiếu `InvoiceDetail` xem bảng kê và in PDF. | Tổng tiền tự cộng đúng theo công thức; hiển thị đúng số tiền bằng chữ và bảng kê 4 khoản mục. | **Đạt** (`GET /api/invoices` trả đủ thông tin Chủ trọ và lịch sử thanh toán). |
| **TC05** | Thanh toán hóa đơn & Nạp ví VNPay Sandbox | Thanh toán hóa đơn / nạp `1.000.000đ` qua `/vnpay-sandbox` với mã `00`, thử mã `24` (hủy) và chữ ký sai `97`. | Mã `00`: hóa đơn chuyển `PAID` / ví tăng `1.000.000đ`; mã `24`: giữ nguyên trạng thái; chữ ký sai: từ chối `RspCode: 97`. | **Đạt** (Xác thực `HMAC-SHA512` và chống xử lý trùng hoạt động chính xác). |
| **TC06** | Yêu cầu Trả phòng & Gia hạn phòng | Khách gửi yêu cầu gia hạn `+6 tháng` và yêu cầu trả phòng; Chủ trọ duyệt trên tab Hợp đồng. | Chủ trọ thấy rõ yêu cầu trong khối duyệt; duyệt gia hạn cập nhật `endDate`, duyệt trả phòng hoàn cọc và trả phòng về `AVAILABLE`. | **Đạt** (Hiển thị đồng bộ trạng thái trên cả hai giao diện). |
| **TC07** | Chatbot Gemini AI & Chế độ dự phòng | Gửi câu hỏi nội quy/hạn đóng tiền khi có `GEMINI_API_KEY` và khi tắt key (`GEMINI_API_KEY=''`). | Có key: trả lời tự nhiên bằng Gemini (`source: 'gemini'`); tắt key: tự động chuyển sang bộ Q&A form (`source: 'fallback'`). | **Đạt** (Phản hồi đúng và không bị lỗi sập dịch vụ khi mất API). |

> **[CHÈN HÌNH 4.13: Ảnh chụp kết quả kiểm thử API / giao diện thực tế (nếu cần minh họa thêm)]**
