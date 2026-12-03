# Đồng bộ dữ liệu toàn khu vực nhân viên — audit, giải pháp, kết quả kiểm thử

Ngày: 26/11/2026. Môi trường test: PostgreSQL 16 cục bộ (cấu trúc bảng sao từ DB "Aba s2"), PostgREST 12.2.3, Chromium (Playwright).
Mã nguồn bộ test: `docs/kiem-thu-dong-bo/`.

## 1. Nguyên nhân gốc (đã xác minh bằng code + DB thật)
1. **Mỗi trang chỉ tải dữ liệu 1 lần lúc mở** (xác minh: cả 10 trang đều có đúng 1 vòng "tải → vẽ"; không có polling, không có Realtime — riêng Đơn hàng sau lần sửa trước).
2. **Số đỏ trên thanh bên chỉ đếm 1 lần lúc mở trang** (`layHuyHieuThanhBen` gọi 1 lần ở mọi trang).
3. **DB không phát sự kiện**: publication `supabase_realtime` chỉ có `yeu_cau_bao_gia` và `tin_nhan_ho_tro` (+ `don_hang` sau lần sửa trước); không trang nào đăng ký lắng nghe 2 bảng đầu.
4. Không có cache dùng chung hay event bus nội bộ (xác minh: không có). Nguồn thay đổi thực tế đều đến từ DB (khách đặt hàng, trigger trừ kho, nhân viên khác) nên event bus nội bộ không giải quyết được — đã không xây.
Giả thuyết đã loại: subscription sai bảng / listener bị huỷ sớm (không có subscription nào để sai); cache cũ (không có cache).

## 2. Vì sao Đơn hàng đã sửa mà trang khác vẫn lỗi
Lần trước chỉ bật `don_hang` và sửa riêng `don-hang.js`. Các trang khác không có cơ chế nào và bảng của chúng chưa được DB phát sự kiện.

## 3. Kiến trúc trước / sau
- **Trước**: mỗi trang `tải 1 lần → vẽ`. Riêng Đơn hàng có kênh Realtime riêng.
- **Sau**: MỘT bộ đồng bộ dùng chung `batDongBoThoiGianThuc` (trong `nhan-vien-chung.js`, không thêm file mới), mỗi trang chỉ gọi 1 lần sau lần tải đầu, truyền: bảng cần nghe + hàm tải sẵn có của trang. Bộ này: 1 kênh/trang (gỡ kênh cũ trước khi tạo mới, gỡ khi rời trang); gộp sự kiện (400 ms), tải tuần tự (không chồng lần tải, không để kết quả cũ ghi đè); không vẽ lại khi đang mở hộp thoại / form dở dang / vừa gõ — chờ xong mới vẽ; giữ chữ đã gõ dở, ô focus, vị trí cuộn; tải bù mỗi lần kênh vào SUBSCRIBED (lần đầu và sau khi nối lại); tải bù khi quay lại tab nếu kênh chưa nối hoặc ẩn >1 phút (đủ cho bảng không bật Realtime); cập nhật số đỏ thanh bên cho mọi trang.

## 4. Phân loại 10 trang
| Trang | Trước | Xử lý |
|---|---|---|
| Đơn hàng | Có kênh riêng (sai: DB không phát) | Chuyển sang bộ dùng chung; bỏ cơ chế riêng |
| Bảng điều khiển | Tải 1 lần | Nghe don_hang, ton_kho, giao_dich_kho, yeu_cau_bao_gia, yeu_cau_dang_ky_nhan_vien |
| Thông báo | Tải 1 lần | Nghe các bảng tạo số đỏ |
| Khách hàng | Tải 1 lần | Nghe khach_hang, don_hang |
| Sản phẩm | Tải 1 lần | Nghe ton_kho (san_pham cố ý không bật Realtime — xem mục 6) |
| Kho hàng | Tải 1 lần | Nghe ton_kho, giao_dich_kho; chờ khi đang mở hộp nhập/xuất/thêm |
| Hạn lưu kho | Tải 1 lần | Nghe giao_dich_kho, ton_kho |
| Yêu cầu khách hàng | Tải 1 lần (bảng đã bật nhưng không ai nghe) | Nghe yeu_cau_bao_gia, tin_nhan_ho_tro; chờ khi đang mở form giải quyết |
| Chiết khấu số lượng | Tải 1 lần | Nghe quy_tac_chiet_khau; chờ khi đang mở form thêm |
| Phân quyền | Tải 1 lần | Nghe yeu_cau_dang_ky_nhan_vien (hồ sơ nhân viên: tải bù khi quay lại tab) |
Mọi trang còn nghe thêm các bảng tạo số đỏ thanh bên theo vai trò.

## 5. File thay đổi
- **Dùng chung**: `staff/js/nhan-vien-chung.js` (bộ đồng bộ + nối trang Thông báo).
- **Riêng từng trang** (mỗi trang +1 lời gọi, và `await` lần tải đầu): `dashboard.js`, `khach-hang.js`, `san-pham.js`, `kho.js`, `han-luu-kho.js`, `bao-gia.js` (+ cập nhật huyHieu tại chỗ), `chiet-khau.js`, `phan-quyen.js`, `don-hang.js` (bỏ ~60 dòng cơ chế riêng, dùng bộ chung).
- **Tài liệu/DB**: `docs/bat-dong-bo-thoi-gian-thuc.sql`, tài liệu này, `docs/kiem-thu-dong-bo/`, `HUONG-DAN-AP-DUNG.txt`, ghi chú trong `docs/ket-qua-kiem-thu-realtime-don-hang.md`.

## 6. Thay đổi cấu hình Supabase
Đã áp dụng: thêm 7 bảng vào publication (`docs/bat-dong-bo-thoi-gian-thuc.sql`, có rollback). Không đổi RLS/policy/trigger/quyền/schema.
Cố ý **không** bật `san_pham` (cột giá nội bộ; Realtime gửi cả dòng, không tôn trọng quyền theo cột của `sua-bao-mat-aba.sql`) và `ho_so_nhan_vien`.

## 7. Kết quả kiểm thử (PASS)
- **Khởi động 10 trang**: 10/10 — tải được, đúng 1 kênh, đúng bảng đăng ký, không có san_pham/ho_so_nhan_vien, không lỗi JS.
- **Xuyên trang, phần 1**: 15/15 — Bảng điều khiển (đơn mới, doanh thu không nhân đôi, tồn thấp, yêu cầu mới, duyệt NV, số đỏ), Thông báo (4 mục + số đỏ tổng), Khách hàng (khách mới, đơn mới).
- **Xuyên trang, phần 2**: 32/32 — Khách hàng (ô tìm kiếm/focus giữ nguyên), Sản phẩm, Kho (kể cả đang gõ dở trong hộp xuất kho → chờ, không mất chữ), Hạn lưu kho, Yêu cầu khách hàng (yêu cầu mới, khách nhắn thêm khi nhân viên đang soạn trả lời: chữ + focus giữ nguyên), Chiết khấu (đang mở form → chờ), Phân quyền; và các kiểm tra xuyên suốt: mất kết nối→cảnh báo→nối lại tải bù đúng 1 lần; quay lại tab (kênh khỏe: 0 truy vấn; ẩn >1 phút: 1 lần; kênh chưa nối: 1 lần); bão 30 sự kiện → 1 lần tải; phản hồi cũ về muộn không ghi đè; không vòng lặp tải; đúng 1 kênh; rời trang gỡ kênh.
- **Hồi quy Đơn hàng**: 32/32 (7 trạng thái, lọc, tìm kiếm, đơn/hộp thoại đang mở, xác nhận/hủy, nối lại, kết quả cũ về muộn...).
- **Hồi quy Phân quyền / Admin gốc**: 32/32.
- **Đối chứng**: cùng kịch bản chạy trên mã TRƯỚC khi sửa → phần 1: 6/15 PASS, phần 2: 14/32 PASS (các ca còn PASS chỉ là kiểm tra tải ban đầu / không lỗi JS) ⇒ bộ test thật sự bắt được lỗi "phải Ctrl+R".
- **DB thật**: sau migration, publication có đúng 10 bảng, không có san_pham; cả 8 bảng liên quan đều còn RLS; số policy không đổi.

## 8. NOT TESTED
- **Giao hàng sự kiện qua máy chủ Realtime thật của Supabase trên trình duyệt**: môi trường này không kết nối được. Kênh được giả lập (lọc theo đúng bảng trang đã đăng ký); mọi truy vấn dữ liệu là thật. Cần thử thật 1 lần (xem HUONG-DAN-AP-DUNG.txt).
- Đăng nhập Supabase Auth thật; trình duyệt ngoài Chromium; điện thoại thật.
- Thêm/sửa/xoá dữ liệu qua giao diện ở Kho, Sản phẩm, Khách hàng, Chiết khấu, Yêu cầu khách hàng (hồi quy CRUD): CHỈ kiểm tra đầy đủ ở Đơn hàng (xác nhận/hủy) và Phân quyền; các trang còn lại chỉ kiểm tra việc đồng bộ KHÔNG làm mất form/chữ đang gõ, không chạy lại toàn bộ thao tác CRUD của từng trang.
- Trang khách (`tai-khoan.js`, `lien-he.js`): không sửa, không kiểm thử riêng (việc bật Realtime cho don_hang/yeu_cau_tra_hang/khach_hang cũng làm các kênh sẵn có ở trang khách bắt đầu nhận sự kiện).
- Dữ liệu `san_pham` và `ho_so_nhan_vien` do người khác sửa: chỉ hiện khi quay lại tab sau >1 phút hoặc sau thao tác của chính bạn (không tức thì — thiết kế có chủ đích).

## 9. Lưu ý
- Mỗi lần mở trang có thêm đúng 1 lần tải bù khi kênh vào SUBSCRIBED (để không lỡ thay đổi giữa lúc tải và lúc đăng ký). Với Kho hàng (tải toàn bộ giao dịch) đây là lần tải thứ hai.
- Chữ gõ dở được giữ lại theo `id` hoặc thuộc tính `data-*` của ô nhập; nếu bạn gõ liên tục trong lúc dữ liệu đang tải (~0,3 s) vài ký tự cuối có thể chưa được chụp (hệ thống đã tránh vẽ lại khi vừa gõ trong 1,5 giây).
