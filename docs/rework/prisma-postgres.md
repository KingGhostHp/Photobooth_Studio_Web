# Chuyển Aura Studio sang Prisma Postgres

Frontend vẫn ở Vercel, API Express ở Render. Backend dùng `pg` và SQL hiện có. Chỉ backend cần `DATABASE_URL`. Không thêm URL database vào Vercel, biến `VITE_*`, Git hoặc chat.

## 1. Xử lý dữ liệu cũ trước lần chạy đầu tiên

- Nếu cần đơn cũ, thông tin khách, giao dịch, tài khoản nhận tiền hoặc ảnh đã tải lên, hãy kiểm tra Render Dashboard và bản sao lưu trước. [Render Free Postgres](https://render.com/docs/free) hết hạn sau 30 ngày. Render cho 14 ngày để nâng cấp sau khi hết hạn, sau đó xóa database. Kiểm tra trạng thái thực tế của database trong tài khoản.
- Nếu có thể truy cập DB cũ, tạm dừng ghi trong lúc chuyển. Ghi lại số đơn và giao dịch, giữ bản sao lưu riêng. Dùng `pg_dump -Fc` từ nguồn và `pg_restore --no-owner --no-privileges --exit-on-error` vào Prisma **trống** qua kết nối trực tiếp `db.prisma.io`. Xem [hướng dẫn nhập PostgreSQL của Prisma](https://www.prisma.io/docs/postgres/import-from-existing-database). Giữ file dump ngoài repo. Kiểm tra số bản ghi sau khi nhập rồi mới cho backend chạy. Tránh khôi phục đè lên một database đã có dữ liệu.
- Nếu bắt đầu từ đầu, có thể để Prisma trống. Server tạo bảng và danh mục mẫu. Đơn cũ, giao dịch, cấu hình nhận tiền, ảnh tùy chỉnh và sản phẩm thử 2.000 đồng không tự chuyển sang.

## 2. Lấy kết nối mới

1. Mở [Prisma Console](https://console.prisma.io/), chọn đúng project và database đã gắn với tài khoản.
2. Vào **Connection strings**. Xóa credential từng bị chia sẻ nếu chưa dùng. Nếu ứng dụng khác còn dùng nó, chuyển sang credential mới rồi thu hồi credential cũ ngay. Tạo kết nối mới không tự thu hồi kết nối cũ.
3. Chọn **Connect → Quick connect** hoặc **Create connection string**. Sao chép một URL PostgreSQL đầy đủ, gồm cả `?sslmode=require`. Dán thẳng vào Render. Không cần gửi URL cho người khác.
4. Repo nhận được cả hai dạng dưới đây. [Prisma dùng cùng thông tin xác thực cho hai host](https://www.prisma.io/docs/postgres/database/connecting-to-your-database). Backend tự chọn host và kiểm tra chứng chỉ TLS.

| Host | Backend dùng khi |
| --- | --- |
| `db.prisma.io` | Khởi tạo bảng, cập nhật cấu trúc và dữ liệu ban đầu |
| `pooled.db.prisma.io` | Xử lý API, đặt lịch, thanh toán và quản trị |

Chỉ cần **một** biến `DATABASE_URL`. Không cần cài Prisma ORM hoặc chạy `prisma migrate`. PostgreSQL local và Docker vẫn dùng địa chỉ riêng.

## 3. Cấu hình Web Service hiện tại trên Render

1. Mở [Render Dashboard](https://dashboard.render.com/) → Web Service của API → **Environment → Edit**. Thay giá trị cũ của `DATABASE_URL`. Ô Value chỉ chứa URL, không có dấu nháy hoặc phần `DATABASE_URL=`. Kiểm tra không còn biến trùng tên lấy từ database cũ.
2. Kiểm tra `NODE_ENV=production`, `APP_ORIGIN=https://aura-studio-lemon.vercel.app` nếu vẫn dùng domain này, `ADMIN_USERNAME` (mặc định `admin`), `ADMIN_PASSWORD`, `CHECKOUT_SECRET`, `PAYMENT_WEBHOOK_SECRET`. Dùng các giá trị riêng tư. Đổi các secret từng chia sẻ. Đồng bộ khóa webhook trong SePay nếu đổi. Đổi `CHECKOUT_SECRET` có thể làm thay đổi token trả về khi gửi lại yêu cầu checkout cũ.
3. Chọn **Save only** để đợi đúng phiên bản backend. Kiểm tra Runtime Node, Branch `main`, Root Directory `backend`, Build Command `npm ci`, Start Command `npm start`, Health Check Path `/api/health`.
4. Đưa phiên bản đã sửa lên nhánh `main` của repo liên kết. Nếu bật Auto-Deploy, chờ bản mới chạy. Nếu không, chọn **Manual Deploy → Deploy latest commit**. Kiểm tra mã commit trong log. Xem [biến môi trường](https://render.com/docs/configure-environment-variables) và [deploy trên Render](https://render.com/docs/deploys).
5. Khi thấy `PostgreSQL ready: schema and catalog initialized.` và `Your service is live`, kiểm tra các URL ở bước 4. Nếu lỗi, chỉ chia sẻ mã lỗi đã che thông tin xác thực. Với lỗi xác thực hãy kiểm tra URL còn hiệu lực và được sao chép trọn vẹn. Nếu gặp lỗi TLS, kiểm tra host và chứng chỉ, không tắt xác minh.

## 4. Kiểm tra trước khi mở đặt lịch

| Đường dẫn trên domain API | Kết quả mong đợi |
| --- | --- |
| `/api/health` | HTTP 200, `status: OK`. Dùng cho Render và UptimeRobot. Không chạy SQL |
| `/api/health/db` | HTTP 200, `status: OK` và `provider: prisma-postgres` khi truy vấn thành công qua TLS trên Prisma. PostgreSQL khác trả `provider: postgresql`. HTTP 503 nếu lỗi. Dùng chung kết quả 60 giây trên mỗi tiến trình |
| `/api/categories` | `success: true` và danh mục đúng với dữ liệu đã chọn |

1. Trên Vercel giữ `RENDER_BACKEND_URL=https://aura-studio-api-q9ap.onrender.com` nếu domain API còn như cũ. Biến này chỉ cần đổi khi thay domain API. Kiểm tra bản frontend mới đã deploy. Mở `/api/health/db` qua cả domain Vercel để xác minh proxy.
2. Đăng nhập `/#/admin`, kiểm tra danh mục, giá, đơn hàng, cuộn phim và **Tài khoản nhận tiền**. Với DB mới cần lưu cấu hình nhận tiền hợp lệ trước khi khách có thể giữ chỗ. Đối chiếu thông tin với SePay.
3. Nếu API giữ nguyên domain, giữ nguyên URL webhook `https://aura-studio-api-q9ap.onrender.com/api/payment/webhook`. Kiểm tra các giao dịch đến trong thời gian chuyển DB bằng lịch sử SePay. Không yêu cầu khách chuyển lại chỉ vì đơn cũ chưa hiển thị.
4. Theo dõi hạn mức trong Prisma Console. [Prisma tính thao tác theo truy vấn](https://www.prisma.io/docs/postgres/faq). Hạn chế dùng đường dẫn kiểm tra DB cho các bộ giám sát tần suất cao. Sao lưu định kỳ qua kết nối trực tiếp, kiểm tra khả năng phục hồi trên DB riêng.

## Chạy và kiểm thử local

Dùng `.local/start.ps1` trên máy phát triển hiện tại, giữ PostgreSQL cổng 55432. Tại `backend/`, `npm run test:local` chỉ dùng database kiểm thử local đuôi `_test`. Không đặt `TEST_DATABASE_URL` bằng URL dịch vụ vận hành. Không chạy kiểm thử tạo đơn hoặc ghi nhận thanh toán trên dữ liệu khách.
