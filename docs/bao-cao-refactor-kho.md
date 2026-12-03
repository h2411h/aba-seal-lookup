# Báo cáo refactor `kho.js` (798 dòng → 7 file) — dự án ABA v63

Đợt 1: chia `kho.js` thành 7 file (không đổi HTML). Đợt 2: chuyển khung giao diện cố định từ chuỗi JS sang `kho.html`. Không đổi nghiệp vụ, database, CSS, ID/class đang dùng.

## 0. Đợt 2 — khung giao diện sang `kho.html`

- `kho.html`: giờ chứa tiêu đề, thanh điều hướng, khung 3 mục, tiêu đề bảng, ô tìm kiếm, các ô chọn bộ lọc, nút xuất Excel (122 dòng). Khung được ẩn (`display:none`) tới lần vẽ đầu để người chưa đăng nhập/không đủ quyền không thấy khung trống.
- `kho-render.js` (254 → 212 dòng): `hienThiTrang` chỉ điền phần theo dữ liệu/quyền vào 10 ô có `id` mới: `khuNutHanhDong`, `bangKho`, `khuThongKe`, `moTaTonKho`, `dauBangTonKho`, `bangTonKho`, `ghiChuTonKho`, `moTaLichSu`, `khuLocNgay`, `tomTatLoc`, `khuLichSu` (các ô bọc dùng `display:contents` nên không đổi bố cục).
- Hộp thoại (thêm/sửa sản phẩm, xuất kho, nhập nhanh) vẫn tạo bằng JS vì phụ thuộc trạng thái và dữ liệu.
- Kiểm thử đợt 2 (cùng 65 bước, Supabase giả): DOM sau chuẩn hóa giống bản gốc 65/65 bước (chỉ thêm các `id` mới); lời gọi Supabase, Excel, cảnh báo, thông báo, lỗi console giống hệt; ảnh chụp 7/9 giống từng điểm ảnh, 2 ảnh còn lại chỉ lệch do vị trí cuộn của thanh bên (nội dung giống) và 4 điểm ảnh do con trỏ nhấp nháy; gõ phím từng ký tự, vị trí con trỏ, cuộn trang, làm mới realtime giống hệt.
- Khác biệt có chủ đích: ô tìm kiếm/ô lọc không còn bị tạo lại nên sau khi chọn bộ lọc, con trỏ vẫn ở ô vừa chọn (trước đây mất focus).

## 0b. Đợt 3 — HTML các hộp thoại sang `kho.html`

- `kho.html` (212 dòng) có thêm 4 thẻ `<template>` đặt ngoài `#root`: `mauHopThemSanPham`, `mauHopGiaoDich`, `mauHopNhapNhanh`, `mauDongNhapNhanh` (danh sách lý do xuất kho cũng nằm ở đây).
- JS không còn chuỗi HTML của hộp thoại: `dungHopThemSanPham`, `dungHopGiaoDich`, `dungHopNhapNhanh` nhân bản khung (`nhanBanMau`) rồi điền tiêu đề, giá trị sửa, danh sách kho (`dienOChonKho`). `kho-modal.js` 186 → 155 dòng, `kho-nhap-nhanh.js` 186 → 168 dòng.
- Đặt template ngoài `#khuVucModal` vì cơ chế realtime coi "`#khuVucModal` có phần tử con" là đang mở hộp thoại.
- Kiểm thử (cùng 65 bước, 32 bước có hộp thoại mở): DOM hộp thoại sau chuẩn hóa giống bản gốc; DOM trang, lời gọi Supabase, Excel, cảnh báo, lỗi console giống hệt; ảnh chụp 8/9 giống từng điểm ảnh, ảnh còn lại chỉ lệch do vị trí cuộn của thanh bên.
- Cần thử trên trình duyệt thật: mở từng hộp thoại, đặc biệt Sửa sản phẩm và dán nhiều dòng từ Excel.

## 1. Cấu trúc thực tế

File gốc nằm ở `frontend/staff/kho/js/kho.js` (không phải `staff/js/kho.js`). 6 file mới đặt cùng thư mục, giống cách đã tách trang Đơn hàng (`don-hang-*.js`). Thứ tự phụ thuộc, file trên không import file dưới (không có vòng):

`kho-state.js` ← `kho-data.js` ← `kho-modal.js`, `kho-nhap-nhanh.js`, `kho-export.js` ← `kho-render.js` ← `kho.js`

| File | Dòng | Chức năng |
|---|---:|---|
| `kho-state.js` | 45 | trạng thái dùng chung, `coQuyenQuanLyKho`, cầu nối `hienThiTrang` |
| `kho-data.js` | 114 | tải Supabase, lọc, nhóm giao dịch, nhãn, số phiếu nhập |
| `kho-modal.js` | 155 | hộp thoại thêm/sửa sản phẩm, xuất kho không bán, lưu giá bán |
| `kho-nhap-nhanh.js` | 168 | nhập kho nhiều mã |
| `kho-export.js` | 42 | xuất Excel tồn kho, lịch sử |
| `kho-render.js` | 211 | vẽ trang, bảng lịch sử, bộ lọc |
| `kho.js` | 24 | khởi động: đăng nhập, quyền, tải lần đầu, realtime |

## 2. Hàm đã chuyển (25 hàm gốc, không mất hàm nào)

- state: `coQuyenQuanLyKho` (+ biến `phanTuGoc`, `nguCanh`, `huyHieu`, `duLieuTrang`)
- data: `nhanLoaiGiaoDich`, `taoSoPhieuNhap`, `thongTinNhom`, `dungNhomGiaoDich`, `tonKhoDaLoc`, `khoangNgayGiaoDich`, `giaoDichDaLoc`, `nhanNgayGiaoDich`, `taiDuLieu`
- modal: `soHoacNull`, `hienThiHopThemSanPham`, `hienThiHopGiaoDich`, `ganSuKienHopThoai`
- nhap-nhanh: `motDong`, `hienThiHopNhapNhanh`, `hienLoi`, `luuPhieu`, `ganSuKienNhapNhanh`
- export: `xuatTonKho`, `xuatLichSu`
- render: `hienThiPhanTrangGiaoDich`, `hienThiNhomGiaoDich`, `ganSuKienLoc`, `hienThiTrang`
- kho.js: khối tự chạy khi nạp trang
- Thêm mới (2 hàm): `dangKyHamVe`, `hienThiTrang` ở `kho-state.js`. Đây là cầu nối để `kho-data`, `kho-modal`, `kho-nhap-nhanh` gọi vẽ lại mà không import ngược lên `kho-render` (cùng cách trang Đơn hàng đang dùng).

## 3. Bằng chứng không đổi hành vi

- Đối chiếu từng dòng: mọi dòng code của file gốc đều có trong các file mới; chỉ khác phần import/`export`, chú thích đầu file và 3 dòng cầu nối.
- Tên tự do (biến toàn cục dùng): bản gốc và bản mới giống hệt → không có biến chưa khai báo.
- Không vòng import; `linktest` OK 35 / LỖI 0; `khongdung` không báo gì ở `staff/kho/`; `runall` "không lỗi" cho cả hai bản.
- Chạy trang thật trong Chromium với Supabase GIẢ (xem `docs/kiem-thu-kho/`): 65 bước, 145 lời gọi Supabase giả. DOM từng bước, thứ tự/nội dung lời gọi Supabase, dữ liệu Excel, hộp thoại `alert`, vị trí focus, thông báo nổi: giống hệt giữa bản gốc và bản mới.

Chạy lại: `python3 docs/kiem-thu-kho/chay.py http://localhost:PORT <tệp-kết-quả.json>` (cần Playwright; phục vụ thư mục `frontend/` bằng `python3 -m http.server`), chạy trên bản cũ và bản mới rồi so hai tệp JSON.

## 4. CHƯA KIỂM THỬ

- Supabase thật: RLS, trigger, quyền ghi, số phiếu nhập thật. Cố ý không đụng database thật.
- Kênh realtime thật của Supabase (chỉ thử bằng kênh giả: có sự kiện thì tải lại; đang mở hộp thoại thì hoãn).
- Tệp `.xlsx` thật của thư viện SheetJS (chỉ so dữ liệu đưa vào thư viện).
- Ảnh chụp màn hình/độ đẹp (DOM giống hệt nhưng chưa so pixel); chỉ thử Chromium; chưa thử điện thoại.

## 5. Lỗi/điểm lạ có từ trước (không sửa)

- `duLieuTrang.transGroupsCache` được gán nhưng không nơi nào đọc.
- Chú thích trong `giaoDichDaLoc` có ký tự lạ "PHƯƐNG".
- Ngưỡng "sắp hết" ở thẻ thống kê (`canNhapThem`) khác ngưỡng tô đỏ ở bảng tồn kho (`<= 10`).
