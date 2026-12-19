# Peony Study Hub

Web học tập cho nhóm bạn thân: thư viện tài liệu (upload và xem trực tiếp), luyện tập, sổ câu sai, flashcards SM-2, tiến độ, thảo luận, kế hoạch học, không gian cá nhân riêng tư, quản trị.

Công nghệ: Next.js 14 (App Router), Tailwind, Supabase (Auth, PostgreSQL, Storage). Không dùng AI.

## Bước 1. Tạo project Supabase

1. Vào https://supabase.com, đăng nhập, bấm **New project** (gói Free). Đặt tên, đặt mật khẩu database, chọn vùng gần nhất (Singapore).
2. Chờ project tạo xong (khoảng 2 phút).

## Bước 2. Tạo bảng và phân quyền

1. Menu trái chọn **SQL Editor** > **New query**.
2. Mở file `supabase/schema.sql`, copy toàn bộ nội dung, dán vào, bấm **Run**.
3. Thấy "Success" là xong. File này tạo bảng, quy tắc phân quyền và kho tệp `documents`.

## Bước 3. Tắt đăng ký công khai

Vào **Authentication** > **Sign In / Providers** (hoặc **Settings**), tắt **Allow new users to sign up**. Việc này để chỉ admin mới tạo được tài khoản.

## Bước 4. Tạo tài khoản admin đầu tiên

1. Vào **Authentication** > **Users** > **Add user** > **Create new user**.
2. Email nhập `ten-cua-ban@peony.app`, ví dụ `admin@peony.app`. Phần trước dấu @ chính là **ID đăng nhập**.
3. Nhập mật khẩu (từ 6 ký tự), **tick "Auto Confirm User"**, bấm tạo.
4. Người đầu tiên được tạo sẽ tự thành **admin**. Các bạn sau này bạn tạo trong trang Quản trị của web.

## Bước 5. Lấy khóa kết nối

Vào **Project Settings** > **API**. Bạn cần 3 giá trị: **Project URL**, **anon public key** và **service_role key**.

Trong thư mục dự án, copy `.env.example` thành `.env.local` và điền 3 giá trị đó. Không đưa `service_role` lên GitHub hay chia sẻ cho ai.

## Bước 6. Chạy trên máy

```
npm install
npm run dev
```

Mở http://localhost:3000 và đăng nhập bằng ID `admin` cùng mật khẩu ở bước 4.

## Bước 7. Cho cả nhóm dùng (Vercel)

1. Đưa thư mục này lên một repo GitHub (private). File `.env.local` đã được bỏ qua sẵn.
2. Vào https://vercel.com, **Add New Project**, chọn repo.
3. Ở phần **Environment Variables** thêm đúng 3 biến trong `.env.local`.
4. Bấm **Deploy**. Bạn sẽ có đường link, gửi cho nhóm.

## Cách hoạt động

- **ID đăng nhập**: hệ thống ghép thành `id@peony.app` để dùng Supabase Auth. Mật khẩu được Supabase băm sẵn.
- **Phân quyền**: dữ liệu cá nhân (ghi chú, flashcards, câu sai, tiến độ, kế hoạch) bị khóa bằng Row Level Security, nên admin cũng không đọc được.
- **Tệp**: tải trực tiếp từ trình duyệt lên Supabase Storage (tối đa 50 MB/tệp). Xem trước PDF, ảnh, video, txt/md/csv. Word, PowerPoint, Excel xem qua trình xem của Microsoft Office Online.
- **Gói miễn phí Supabase** có giới hạn dung lượng (khoảng 1 GB kho tệp) và băng thông. Hãy kiểm tra điều kiện hiện hành trước khi dùng lâu dài.

## Chưa có trong bản này (Phase 3)

Realtime, offline nâng cao (mới có manifest PWA), khôi phục dữ liệu từ file sao lưu, kiểm thử tự động. Mã nguồn được viết chưa chạy thử trên máy thật, nên có thể có lỗi nhỏ lúc `npm run dev`. Gửi thông báo lỗi để mình sửa.
