# Kết quả kiểm thử — Admin gốc (chủ hệ thống)

Ngày chạy: 25/11/2026. Môi trường: PostgreSQL 16 cục bộ (schema sao chép từ DB "Aba s2"), PostgREST 12.2.3, Chromium (Playwright).
Mã nguồn bộ test: `docs/kiem-thu-admin-goc/`.

## PASS
- **CSDL, 53/53 ca** (`kiem-thu-db.py`): Quản Trị Viên Test không đổi vai trò / cho nghỉ việc / xoá / đổi id, tên, email của Admin gốc; không bỏ, không gán, không chèn cờ `la_chu_he_thong`; Admin gốc không tự phá mình; lớp trigger tự chặn dù RLS và quyền cột bị bỏ qua; CHECK và chỉ mục duy nhất áp dụng cả cho SQL Editor/service_role; Quản Trị Viên Test vẫn bị quản lý như nhân viên thường; luật cũ (không tự đổi/xoá mình) còn nguyên; vai trò ngoài 3 loại bị từ chối; anon không ghi/xoá/xem.
- **Giao diện thật, 32/32 ca** (`kiem-thu-ui.py`): khối Admin gốc riêng và không có thao tác; bảng/tìm kiếm/lọc không lẫn Admin gốc; mọi dropdown chỉ có 3 vai trò; đổi vai trò, cho nghỉ việc, khôi phục, duyệt nhân viên mới; 7 đòn tấn công gọi thẳng API bằng JWT của Quản Trị Viên Test đều bị từ chối và Admin gốc còn nguyên; Thủ kho bị chặn khỏi trang; không lỗi JS.
- Cài SQL 2 lần liên tiếp: không lỗi. Hoàn tác (khối chú thích cuối file SQL): trả cột và trigger về như cũ.

- **Trên Supabase thật (25/11/2026):** đã cài bằng migration `admin_goc_chu_he_thong`; kiểm tra trạng thái đúng (1 Admin gốc, quyền cột, trigger mới); 6 ca tấn công/quản lý chạy trong khối tự rollback đều đúng (QTV Test không hạ/cho nghỉ việc/xoá/tự gán cờ được; Admin gốc không tự hạ mình; QTV Test vẫn đổi được vai trò nhân viên thường); dữ liệu sau đó không đổi.

## NOT TESTED
- Đăng nhập Supabase Auth thật (test dùng JWT ký cục bộ, không qua GoTrue).
- Trình duyệt ngoài Chromium; thiết bị di động thật.
- Các trang ngoài Phân quyền (không sửa).

## Ghi chú
- Trang tràn ngang ở 390px (bảng rộng) là sẵn có từ trước; khối Admin gốc nằm gọn trong màn hình.
- `select_option` lập trình của Playwright cần `wait_for_timeout` thay vì `time.sleep` (đặc thù công cụ test, không phải lỗi sản phẩm).
