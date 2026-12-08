# VayNhanh24

Ứng dụng tiếng Việt để khách hàng tra cứu hồ sơ bằng số điện thoại đã đăng ký và xem hướng dẫn chuyển khoản. Nhân viên đăng nhập bằng email, mật khẩu và mã từ ứng dụng xác thực để quản lý hồ sơ. Mã VietQR được tạo trên máy chủ theo định dạng chuyển khoản NAPAS, dùng dữ liệu hiện có của hồ sơ. [Đặc tả NAPAS QR, mục 6.3](https://www.kiemtrabank.com/documents/QR_Format_T%26C_v1.5.2_EN_102022.pdf#page=36)

## Cài đặt

Yêu cầu Node.js 24. Cài các gói phụ thuộc và tạo tệp cấu hình cục bộ từ thư mục dự án.

```powershell
npm ci
Copy-Item .env.example .env.local
```

1. Tạo dự án Supabase và chạy các migration trong SQL Editor theo thứ tự tên tệp. Nếu bảng hồ sơ đã được tạo, chỉ chạy migration tra cứu mới. [Các tệp migration](supabase/migrations), [SQL Editor của Supabase](https://supabase.com/docs/guides/database/overview)
2. Điền `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY` vào `.env.local` bằng **Project URL** và **Publishable key** của dự án. Ứng dụng dùng publishable key cùng phiên của từng người để truy cập dữ liệu theo RLS. [Khóa API của Supabase](https://supabase.com/docs/guides/getting-started/api-keys)
3. Tạo khóa bằng lệnh bên dưới và điền kết quả vào `CUSTOMER_LOOKUP_SECRET` trong `.env.local`. Chạy lệnh Node.js thứ hai để tính mã băm, rồi điền mã băm vào câu lệnh SQL bên dưới và chạy trong SQL Editor.
4. Bật đăng nhập email và tính năng đăng ký, xác minh TOTP trong Supabase Auth. Tạo tài khoản nhân viên trong **Authentication → Users**, xác nhận email và lấy UUID tài khoản. Trong SQL Editor, thay UUID trong câu lệnh bên dưới rồi chạy. Nhân viên thiết lập ứng dụng xác thực ở lần đăng nhập đầu tiên. [Xác thực TOTP](https://supabase.com/docs/guides/auth/auth-mfa/totp)
5. Khi đưa ra công khai, cấu hình **Cloudflare Turnstile** trong phần bảo vệ chống bot của Supabase Auth. Điền site key vào `TURNSTILE_SITE_KEY` và điền secret vào Supabase. Thêm các hostname sử dụng widget vào cấu hình Cloudflare. [CAPTCHA trong Supabase Auth](https://supabase.com/docs/guides/auth/auth-captcha)

```sql
insert into private.staff (user_id)
values ('THAY-BANG-UUID-CUA-TAI-KHOAN'::uuid);
```

```powershell
node -p "require('node:crypto').randomBytes(32).toString('hex')"
node --env-file=.env.local -e "const c=require('node:crypto'); const k=c.createHmac('sha256',process.env.CUSTOMER_LOOKUP_SECRET).update('supabase:phone-lookup').digest('hex'); console.log(c.createHash('sha256').update(k).digest('hex'))"
```

```sql
insert into private.customer_lookup_config (singleton, key_hash)
values (true, decode('THAY-BANG-MA-BAM-TU-LENH-THU-HAI', 'hex'))
on conflict (singleton) do update set key_hash = excluded.key_hash;
```

```powershell
npm run dev
```

Mở `http://localhost:3000` để tra cứu và `http://localhost:3000/quan-tri` để quản lý. Có thể kiểm tra dự án bằng `npm run lint`, `npm run typecheck` và `npm run build`.

## Nhập hồ sơ từ bản HTML

1. Mở đúng bản HTML cũ trong trình duyệt từng dùng để lưu hồ sơ. Trong Console của DevTools, chạy `copy(localStorage.getItem('vn24_saved_orders_v2'))`. Dán nội dung vào một tệp JSON UTF-8 trên máy. Nếu kết quả là `null`, trình duyệt đó chưa lưu danh sách hồ sơ cho trang này.
2. Kiểm tra danh sách, xóa bản nháp và cho mỗi hồ sơ một mã hợp đồng riêng. Nội dung chuyển khoản của QR tự động dùng tối đa 25 ký tự không dấu. Nếu hồ sơ có ảnh tùy chỉnh, ảnh lưu trong dữ liệu cũ cần là PNG, JPG hoặc WebP tối đa 512 KB. Chia tệp nếu vượt 100 hồ sơ hoặc 1,5 MB.
3. Vào **Quản trị → Nhập hồ sơ cũ** và chọn tệp. Hệ thống kiểm tra cả tệp trước khi nhập, bỏ qua hồ sơ mẫu và mã hợp đồng đã có. Hồ sơ lấy mã chia sẻ mới khi được lưu trên Supabase. Gửi lại link mới cho khách từng nhận link dạng `?loan=...`.

## Triển khai lên Vercel

1. Đưa dự án lên kho mã Git và import vào Vercel với preset **Next.js**. Chọn Node.js 24.x. [Triển khai Next.js trên Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
2. Thêm các biến trong `.env.example` vào **Project Settings → Environment Variables** của môi trường sử dụng. Dùng dự án Supabase riêng cho Preview nếu cần thử với dữ liệu giả. Các thay đổi biến môi trường có hiệu lực ở lần deploy kế tiếp. [Biến môi trường Vercel](https://vercel.com/docs/environment-variables)
3. Đặt **Site URL** trong Supabase Auth thành domain chính thức. Sau khi deploy, thử tra cứu bằng số mẫu, xác thực quản trị và quét QR bằng ứng dụng ngân hàng để đối chiếu người nhận, số tiền và nội dung. [Cấu hình URL của Supabase Auth](https://supabase.com/docs/guides/auth/redirect-urls)

Ai biết số điện thoại đã đăng ký đều có thể tra cứu khoản vay từ trang chủ. Trên Vercel mỗi địa chỉ IP có tối đa 20 lượt thử trong 5 phút, và phiên tra cứu hết hạn sau 30 phút. Các hồ sơ và ảnh QR dùng cache riêng tư với `no-store`. Link chia sẻ chỉ chứa UUID. Việc xác nhận giao dịch diễn ra trong ứng dụng ngân hàng.
