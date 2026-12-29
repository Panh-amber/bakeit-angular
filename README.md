# Bake it! – Online Retail Management (Angular)

Website bán nguyên liệu, dụng cụ làm bánh và trang quản trị cửa hàng, đồ án môn **Business Web Development**. Dự án được chuyển từ bản HTML/CSS/JavaScript thuần sang **Angular 22** (standalone component, signals, lazy loading).

## Chạy dự án

Cần Node.js 22.22.3+, 24.15+ hoặc 26+ (đã chạy thử với Node 26).

```bash
npm install
npm start
```

`npm start` chạy cùng lúc API (cổng 8080) và Angular (cổng 4200):

- Cửa hàng: <http://localhost:4200>
- Quản trị: <http://localhost:4200/admin>

| Lệnh | Tác dụng |
| --- | --- |
| `npm start` | Chạy API và Angular để phát triển |
| `npm run build` | Build bản production vào `dist/bakeit` |
| `npm run api` | Chỉ chạy API; nếu đã build thì phục vụ luôn website tại <http://localhost:8080> |
| `npm test` | Chạy unit test (Vitest) |

Biến môi trường của API: `PORT` (mặc định 8080) và `DATASETS_DIR` (mặc định `datasets/`).

## Tài khoản dùng thử

Tài khoản mẫu nằm trong `datasets/Administrator.json` (quản trị) và `datasets/Members.json` (khách hàng). Khách hàng cũng có thể tự đăng ký tại `/login`.

## Cấu trúc

```
src/app/
  core/     Dịch vụ dùng chung: tài khoản, giỏ hàng, sản phẩm, thông báo, định dạng
  shop/     Trang khách hàng: trang chủ, sản phẩm, giỏ hàng, thanh toán, blog, tài khoản, hỗ trợ
  admin/    Trang quản trị: dashboard, sản phẩm, đơn hàng, khách hàng, nội dung, hệ thống
server/     API Node.js, đọc và ghi trực tiếp các file JSON
datasets/   Dữ liệu (đóng vai trò cơ sở dữ liệu)
public/     Hình ảnh
```

## Giới hạn

Đây là bản demo cho môn học, không dùng cho cửa hàng thật:

- Mật khẩu lưu dạng văn bản thuần trong file JSON, và chức năng "Quên mật khẩu" không xác minh email.
- Thanh toán MoMo/VietQR chỉ hiện mã QR minh họa, không kiểm tra giao dịch.
- Đánh giá ở trang chi tiết sản phẩm là nội dung mẫu; 2FA và danh sách thiết bị chỉ là giao diện.
- Phiên đăng nhập nằm trong bộ nhớ API, nên khởi động lại API thì phải đăng nhập lại.
