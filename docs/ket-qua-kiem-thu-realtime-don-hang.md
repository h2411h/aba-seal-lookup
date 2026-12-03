# Kết quả kiểm thử — Đơn hàng mới tự hiển thị (Realtime)

> **Cập nhật 26/11/2026**: cơ chế Realtime riêng của trang Đơn hàng mô tả dưới đây đã được thay bằng bộ đồng bộ dùng chung cho cả khu vực nhân viên — xem `ket-qua-kiem-thu-dong-bo-toan-khu-vuc.md`. Các hành vi (gộp sự kiện, chống ghi đè, tải bù) được giữ nguyên và kiểm thử lại 32/32.

Ngày chạy: 26/11/2026. Môi trường: PostgreSQL 16 cục bộ (bảng đơn hàng sao chép cột từ DB "Aba s2"), PostgREST 12.2.3, Chromium (Playwright).
Mã nguồn bộ test: `docs/kiem-thu-don-hang/`.

## Nguyên nhân
Publication `supabase_realtime` của DB không chứa bảng `don_hang` → DB không phát sự kiện dù code đã đăng ký lắng nghe. (Xem `docs/bat-realtime-don-hang.sql`.)
Ngoài ra code trang Đơn hàng có 4 điểm yếu lộ ra khi Realtime chạy thật: mỗi đơn mới sinh N+1 sự kiện (1 INSERT + 1 UPDATE cho mỗi dòng hàng do trigger `recalc_don_hang_khach`) và mỗi sự kiện tải lại cả danh sách; kết quả tải cũ về muộn có thể ghi đè kết quả mới; không tải bù khi kênh nối lại; badge thanh bên không cập nhật.

## PASS
- **DB thật**: sau migration, `don_hang` nằm trong publication; RLS/5 policy/5 trigger không đổi; RLS vẫn đúng (sales/admin thấy 127 đơn, thủ kho 0, khách chỉ đơn của mình, anon 0).
- **Giao diện, 31/31 ca** (`kiem-thu-don-hang.py`): đơn mới tự hiện không reload; đúng trạng thái ban đầu và tổng tiền; tổng số đơn, doanh thu, badge cập nhật đúng và không nhân đôi; không trùng đơn; 1 đơn mới chỉ 1 lần tải (không phải 3), 5 đơn liên tiếp chỉ 1 lần tải và không bỏ sót; bộ lọc trạng thái/ô tìm kiếm/đơn đang mở/hộp thoại đang mở được giữ nguyên; 7 trạng thái lọc đúng; xác nhận và hủy đơn qua giao diện vẫn chạy; mất kết nối → cảnh báo → nối lại tải bù đúng 1 lần; quay lại tab khi kênh chưa nối thì tải bù, kênh khỏe thì không tốn truy vấn; kết quả cũ về muộn không ghi đè; luôn đúng 1 kênh Realtime; không lỗi JS.
- **Đối chứng**: cùng bộ test chạy trên `don-hang.js` CŨ → 19/31 PASS, 12 FAIL (đúng các điểm yếu nêu trên) ⇒ bộ test thật sự phát hiện được lỗi.

## NOT TESTED
- **Giao hàng sự kiện qua máy chủ Realtime thật của Supabase trên trình duyệt**: môi trường này không kết nối được tới Supabase Realtime. Trong test, kênh được giả lập và sự kiện do test phát vào đúng handler của trang, theo đúng chuỗi sự kiện mà DB thật sinh ra. Mọi truy vấn dữ liệu là thật. Cần bạn thử 1 lần thật (xem hướng dẫn trong báo cáo).
- Trang Đơn hàng khi đăng nhập bằng Supabase Auth thật; trình duyệt ngoài Chromium; điện thoại thật.
- Phía khách (`tai-khoan.js`): không sửa code, nhưng việc thêm `don_hang` vào publication cũng làm kênh theo dõi đơn của khách bắt đầu nhận sự kiện — chưa kiểm thử riêng.
