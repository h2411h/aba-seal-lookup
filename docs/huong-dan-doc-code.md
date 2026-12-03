# Hướng dẫn đọc code web ABA (v64d)

Dự án có **50 file JavaScript** (7856 dòng, 372 hàm), chạy thẳng trên trình duyệt, nói chuyện với database Supabase. Tài liệu này giúp bạn mở đúng file và giải thích được luồng xử lý thực tế.

## 1. Quy tắc 3 bước để đọc bất kỳ trang nào

1. Mở file `.html` của trang, kéo xuống cuối, tìm thẻ `<script type="module" src="...">`. Đó là file chạy đầu tiên.
2. Mở file JS đó. **Mỗi trang có một thư mục JS riêng**: trang nhỏ chỉ có 1 file, trang lớn chia thành vài file cùng thư mục (bảng ở mục 2); file HTML luôn nạp đúng một file chạy đầu tiên. Các dòng `import` ở đầu file cho biết nó dùng thêm hàm nào từ file cùng thư mục và từ 4 file dùng chung (mục 2).
3. Trong file, code chia thành các khối có tiêu đề `// ===== TÊN KHỐI =====`. Bấm `Ctrl+F` gõ `=====` để nhảy giữa các khối. Thứ tự đọc nên theo: dữ liệu và trạng thái → tải dữ liệu → vẽ giao diện → xử lý nút bấm → khởi chạy (khối cuối cùng của file).

Quy ước đặt tên: tên do ta tự đặt dùng tiếng Việt không dấu, camelCase (`danhSachDon`, `taiDonHang`, `dangLuuHoSo`). Tên bảng, cột Supabase (`don_hang`, `trang_thai`), tên hàm của thư viện (`select`, `insert`, `channel`), ID/class HTML và khóa cấu hình giữ nguyên. Danh sách tên tiếng Anh còn giữ và lý do nằm trong `kiem-toan-v56.md`.

Mỗi trang có một object `duLieuTrang` chứa trạng thái của trang (ví dụ `duLieuTrang.phien` là phiên đăng nhập, `duLieuTrang.danhSachDon` là danh sách đơn). Hàm `hienThiTrang()` vẽ lại trang theo trạng thái đó.

## 2. Các file dùng chung

| File | Gồm những khối nào | Ai dùng |
|---|---|---|
| `config.js` | Địa chỉ và khóa công khai (anon key) của Supabase, đặt vào `window.APP_CONFIG`. Khóa này được phép công khai; việc chặn quyền thật nằm ở database (RLS) | Mọi trang |
| `js/dung-chung/core.js` | Kết nối Supabase (nơi duy nhất tạo client), hàm định dạng tiền/ngày/chống XSS, giờ làm việc, thông tin cửa hàng, đảm bảo khách có hồ sơ (`damBaoCoKhachHang`, `taiHoSoKhach`), thông báo ngắn `hienThongBaoNhanh`, kiểm tra URL ảnh `urlAnhAnToan`, tìm kiếm sản phẩm kèm kích thước `khopTuKhoaSanPham`, tải nhiều ảnh `taiNhieuAnhLen` / `xoaAnhDaTai` | Khách và nhân viên |
| `js/dung-chung/gio-hang.js` | Quy ước tồn kho, tính chiết khấu và tiền (`tinhTongDonHang`), lưu/đọc giỏ hàng, đồng bộ giỏ lên server | Khách; một phần cho nhân viên (tồn kho) |
| `js/dung-chung/nghiep-vu-don.js` | Trạng thái đơn, hằng số đơn hàng, mã đơn `maDon` (MD01...), nhóm theo thời gian, loại yêu cầu, tạo đơn `taoDonHang` | Khách và nhân viên |
| `js/dung-chung/ui-chung.js` | Header của trang khách, huy hiệu tài khoản và giỏ hàng, chặn nhân viên vào trang khách. **Có phần tự chạy khi nạp, chỉ dùng ở trang khách** | Trang khách |
| `staff/js/nhan-vien-chung.js` | Kiểm tra đăng nhập và vai trò (`batBuocNhanVien`), menu trái, xuất Excel, đồng bộ thời gian thực (trang Thông báo nay nằm ở `staff/thong-bao/js/thong-bao.js`; trước đây: `chayTrangThongBao`) | Mọi trang nhân viên |

**Trang Đơn hàng nhân viên (`staff/don-hang/js/`) gồm 4 file**, xếp từ thấp lên cao (file trên không import file dưới, nên không có import vòng):

| File | Nhiệm vụ |
|---|---|
| `don-hang-data.js` | trạng thái dùng chung (`duLieuTrang`, `nguCanh`...), hàm tiện ích, tải đơn từ Supabase, lọc / tìm kiếm / thống kê; có 2 hàm cầu nối `hienThiTrang`, `hienThiKetQua` gọi lên tầng vẽ |
| `don-hang-nghiep-vu.js` | ghi kết quả giao hàng, hoàn tất giao, trả hàng, nhận hàng về kho, in hóa đơn, xuất Excel |
| `don-hang-render.js` | dựng chuỗi HTML: thẻ thống kê, nhóm đơn, dòng đơn, mặt hàng của đơn, nút và nhãn trạng thái |
| `don-hang-modal.js` | `dienMau` (lấy mẫu `<template>` trong `don-hang.html`, điền `{{ten}}`) và 5 hộp thoại: xác nhận, hủy, đơn vị vận chuyển, giao hàng hàng loạt, trả hàng |
| `don-hang-su-kien.js` | gắn sự kiện cho thanh công cụ, danh sách kết quả và hộp thoại (vẽ lại qua cầu nối trong `don-hang-data.js`) |
| `don-hang-hien-thi.js` | điều phối hiển thị: `hienThiTrang` (điền khung trang từ `mau-khung-trang` + hộp thoại + gắn sự kiện), `hienThiKetQua` (thống kê + danh sách) |
| `don-hang.js` | khối khởi động: đăng nhập nhân viên, tải lần đầu, đồng bộ thời gian thực; đăng ký 2 hàm vẽ cho tầng dưới |

**Trang Kho hàng nhân viên: khung giao diện nằm trong `staff/kho.html` (tiêu đề, thanh điều hướng, ô tìm kiếm, nút xuất Excel, tiêu đề các bảng, và 3 hộp thoại dưới dạng thẻ `<template>`), JS ở `staff/kho/js/` gồm 7 file chỉ điền dữ liệu**, cùng cách xếp như trang Đơn hàng (từ thấp lên cao, không import vòng):

| File | Nhiệm vụ |
|---|---|
| `kho-state.js` | trạng thái dùng chung (`duLieuTrang`, `nguCanh`, `huyHieu`, `phanTuGoc`), `coQuyenQuanLyKho`; hàm cầu nối `hienThiTrang`; `nhanBanMau` (lấy khung hộp thoại từ `kho.html`), `dienOChonKho` |
| `kho-data.js` | tải kho / tồn kho / giá vốn / giao dịch từ Supabase (`taiDuLieu`), lọc tồn kho và giao dịch, nhóm theo ngày-tuần-tháng, nhãn loại giao dịch, sinh số phiếu nhập `taoSoPhieuNhap` |
| `kho-modal.js` | dựng hộp Thêm / Sửa sản phẩm (`dungHopThemSanPham`) và Xuất kho không bán hàng (`dungHopGiaoDich`) từ khung trong `kho.html`; sự kiện và lưu giá bán (`ganSuKienHopThoai`) |
| `kho-nhap-nhanh.js` | dựng hộp Nhập kho nhiều mã (`dungHopNhapNhanh`) từ khung trong `kho.html`; kiểm tra từng dòng, tạo sản phẩm mới, ghi phiếu nhập (`luuPhieu`), dán nhiều dòng từ Excel |
| `kho-export.js` | xuất Excel tồn kho (`xuatTonKho`) và lịch sử giao dịch (`xuatLichSu`) |
| `kho-render.js` | điền dữ liệu vào khung trang (`hienThiTrang`): dòng bảng, thẻ thống kê, nút theo quyền; bảng lịch sử có phân trang; gắn sự kiện bộ lọc và tìm kiếm |
| `kho.js` | khối khởi động: đăng nhập nhân viên (chỉ kho và admin), tải lần đầu, đồng bộ thời gian thực; đăng ký hàm vẽ cho tầng dưới |


**Trang Liên hệ của khách (`customer/lien-he/js/`) gồm 5 file**, xếp từ thấp lên cao (file trên không import file dưới, nên không có import vòng): `lien-he-san-pham.js`, `lien-he-don-hang.js` ← `lien-he-bao-hanh.js` ← `lien-he-gui-yeu-cau.js` ← `lien-he.js`. Không có file trạng thái riêng: danh sách đơn do `lien-he-don-hang.js` giữ, `phienHienTai` và `danhSachSanPham` do `lien-he.js` giữ. Mỗi file `export const` các ô giao diện của mình (ô chọn, khung, dòng gợi ý) để file khác import khi cần, không dùng biến toàn cục.

| File | Nhiệm vụ |
|---|---|
| `lien-he-san-pham.js` | ô "Sản phẩm liên quan": tải danh sách sản phẩm đang bán (`taiDanhSachSanPham`), ô tìm theo mã, danh sách chọn (`dienLuaChonSanPham`) |
| `lien-he-don-hang.js` | ô "Đơn đã giao": tải đơn đã giao của khách (`taiDonDaGiao`), ô tìm theo mã đơn (chỉ khớp 1 đơn thì tự chọn), lấy mục hàng và sản phẩm thuộc đơn (`layMucHangDon`, `laySanPhamDon`) |
| `lien-he-bao-hanh.js` | yêu cầu Bảo hành / Đổi trả: vẽ danh sách sản phẩm thuộc đơn để tích chọn (`veSanPhamBaoHanh`), thu thập số lượng lỗi và mô tả lỗi (`thuThapSanPhamBaoHanh`) |
| `lien-he-gui-yeu-cau.js` | điền sẵn thông tin khách; kiểm tra dữ liệu theo đúng thứ tự (loại yêu cầu, họ tên và số điện thoại, chống gửi liên tục 60 giây, bảo hành, tư vấn kỹ thuật, nội dung, quyền gửi); gửi qua RPC `tao_yeu_cau_ho_tro` (khách đăng nhập, kèm tải ảnh và xóa ảnh nếu lưu tin nhắn lỗi) hoặc insert `yeu_cau_bao_gia` (khách vãng lai); đặt lại biểu mẫu |
| `lien-he.js` | khối khởi động: `veNguCanhYeuCau` (hiện/ẩn khung theo loại yêu cầu), `taiLuaChonYeuCau` (2 lượt tải dữ liệu ban đầu, mỗi lượt chạy song song), gắn sự kiện đổi loại yêu cầu / đổi đơn; truyền `oChonLoai` và `veNguCanhYeuCau` xuống `lien-he-gui-yeu-cau.js` nên file dưới không import ngược |

**Mọi file cần database đều `import { supabase }` từ `core.js`.** Thứ tự phụ thuộc, không import vòng: `core.js` ← `gio-hang.js` ← `nghiep-vu-don.js` và `ui-chung.js`.

## 3. Sơ đồ đi lại giữa các trang

```
KHÁCH HÀNG
 Trang chủ ──► Danh mục ──► Chi tiết sản phẩm ──┬─► Mua ngay ──► tạo đơn
                                                 └─► Giỏ hàng ──► tạo đơn
 Tài khoản (đăng nhập, hồ sơ, đơn của tôi, yêu cầu, thông báo)    Liên hệ (gửi yêu cầu)
 Tư vấn kỹ thuật · Về ABA (trang tĩnh)

NHÂN VIÊN (menu trái dẫn tới cả 10 trang, vẽ bởi nhan-vien-chung.js)
 Trang chủ · Đơn hàng · Kho · Sản phẩm · Khách hàng · Yêu cầu khách
 Chiết khấu · Hạn lưu kho · Thông báo · Phân quyền
```

## 4. Luồng đăng nhập và tải dữ liệu (customer/tai-khoan/js/tai-khoan.js)

```
Mở trang Tài khoản
   │
   ▼
khoiDongTrang()
   ├─ supabase.auth.onAuthStateChange(xuLySuKienXacThuc)   ◄── đăng ký nghe TRƯỚC, để không lỡ PASSWORD_RECOVERY
   └─ supabase.auth.getSession()                           ◄── lấy phiên đang đăng nhập (nếu có)
        │
        ├─ không có phiên ──► hienThiTrang(): hiện form đăng nhập / đăng ký / quên mật khẩu
        │                       (nút bấm đi qua xuLyBamNut: guiFormDangNhap, dangKy, guiLinkQuenMatKhau)
        ▼ có phiên
xuLyPhien(phien)
   ├─ đang đặt lại mật khẩu ──► chỉ vẽ form đặt mật khẩu mới
   ├─ kiemTraNhanVien: là nhân viên đang làm ──► chuyển sang staff/dashboard.html
   ├─ trên địa chỉ có ?next=... ──► chuyển về trang đó (chỉ nhận địa chỉ cùng website, `layDiaChiTiepTheo`)
   └─ khách thường:
        kiemTraYeuCauDangKy, taiHoSoKhach          (lần lượt)
        taiDonHang + taiThongBao + taiYeuCauCuaToi (tải cùng lúc bằng Promise.all)
        hienThiTrang()                             ◄── vẽ MỘT lần sau khi tải xong
        theoDoiDonHangTrucTiep(phien)              ◄── bật realtime cho đơn của khách này
```

**Chống lẫn dữ liệu giữa các tài khoản.** Đang chờ Supabase mà người dùng đăng xuất hoặc đổi tài khoản thì kết quả trả về là của người cũ. Vì vậy mỗi hàm tải dữ liệu ghi lại mã người dùng trước khi chờ (`maNguoiDungHienTai`), chờ xong so lại, khác nhau thì bỏ kết quả. Khi đổi người hoặc đăng xuất, `xoaDuLieuTaiKhoan` xóa sạch dữ liệu của người trước.

**Cách trang xử lý nút bấm.** Toàn bộ giao diện nằm trong `#root` và được vẽ lại bằng `innerHTML`. Vì vậy chỉ gắn **một** `onclick` ở `#root` (hàm `xuLyBamNut`). Mỗi nút trong HTML có `data-action` (làm gì) và `data-id` hoặc `data-gia-tri` (làm với cái gì). `xuLyBamNut` dùng `closest("[data-action]")` tìm nút được bấm rồi chạy `switch` theo `data-action`. Muốn biết một nút làm gì: tìm `data-action` của nó trong `xuLyBamNut`, rồi đọc hàm được gọi ở mục NGHIỆP VỤ.

Sau đó `supabase.auth.onAuthStateChange` theo dõi thay đổi đăng nhập:

| Sự kiện | Xử lý |
|---|---|
| `PASSWORD_RECOVERY` | Bật chế độ đặt lại mật khẩu, vẽ form mới |
| `INITIAL_SESSION` | Bỏ qua, vì `khoiDongTrang` đã xử lý lần tải đầu |
| `TOKEN_REFRESHED`, `SIGNED_IN` của cùng một người (làm mới token, quay lại tab) | Chỉ lưu phiên mới, **không** tải lại hồ sơ, đơn, thông báo |
| Đăng nhập người mới, đăng xuất (`SIGNED_OUT`), đổi tài khoản | Gọi `xuLyPhien` đầy đủ |

Khi đăng xuất hoặc đổi tài khoản, `ngungTheoDoiDonHang()` gỡ kênh realtime của người cũ.

## 5. Luồng tạo đơn hàng

```
Khách bấm "Đặt hàng" (giohang.js: guiDonHang)   hoặc   "Mua ngay" (chi-tiet.js: guiDonMuaNgay)
   │  kiểm tra đủ người nhận, số điện thoại, địa chỉ
   │  kiểm tra tồn kho hiện tại (so_luong_ton) còn đủ không
   ▼
taoDonHang(...)   (nghiep-vu-don.js, dùng chung cho cả 2 đường)
   ├─ tinhTongDonHang: tiền hàng, chiết khấu theo số lượng, thuế, phí vận chuyển   (gio-hang.js)
   ├─ damBaoCoKhachHang: đảm bảo tài khoản có hồ sơ khách                          (core.js)
   ├─ thêm 1 dòng vào bảng don_hang
   ├─ thêm các dòng vào bảng chi_tiet_don_hang  (lỗi ──► hủy đơn vừa tạo, báo khách)
   └─ lưu địa chỉ mặc định vào khach_hang
   ▼
DATABASE tự làm tiếp (trigger):
   ├─ gán mã đơn MD01, MD02...                      (trg_gan_ma_don)
   ├─ kiểm tra tồn kho, trừ kho, tính lại tổng tiền
   └─ chặn khách tự sửa giá, tổng tiền              (guard_don_hang_khach)
   ▼
Giao diện báo "Đặt hàng thành công"
```

JavaScript chỉ gửi dữ liệu và hiển thị. Việc chặn sai quyền, tính lại tiền, trừ kho do database quyết định, nên dù ai đó sửa code trên trình duyệt cũng không đổi được giá.

## 6. Auth listener, Realtime và database trigger

- **Auth listener** (`onAuthStateChange`): hàm của Supabase, báo mỗi khi trạng thái đăng nhập đổi. Có 4 chỗ, đều ở trang khách: `tai-khoan.js` (xử lý đầy đủ như mục 4), `chi-tiet.js` và `danh-muc.js` (chỉ cập nhật khi người dùng thật sự đổi), `giohang.js` (chỉ lưu phiên). Trang nhân viên không dùng listener mà kiểm tra phiên một lần khi mở trang (`batBuocNhanVien`).
- **Realtime** (`supabase.channel(...)`): kênh nhận thay đổi của bảng `don_hang` ngay khi xảy ra. Có 2 kênh:
  - `orders-of-customer-<id>` trong `tai-khoan.js` (`theoDoiDonHangTrucTiep`): đơn của khách đổi thì tải lại danh sách và hiện thông báo (cửa hàng hủy đơn, đơn đổi trạng thái, đơn mới).
  - `staff-orders-watch` trong `staff/don-hang/js/don-hang.js`: có đơn mới hoặc khách tự hủy thì nhân viên thấy thông báo và danh sách tự tải lại.
  Mỗi nơi gỡ kênh cũ trước khi tạo mới và gỡ khi đóng trang.
- **DOM event**: trang Tài khoản gắn đúng 1 `onclick` và 1 `onchange` ở `#root` rồi dựa vào `data-action` (xem mục 4), nên vẽ lại bao nhiêu lần cũng không bị gắn trùng. Các trang khác vẫn gắn nút bằng `element.onclick = ...` (gán đè nên cũng không bị nhân đôi) và một số `addEventListener` (như `pageshow`, `beforeunload`, form liên hệ).
- **Database trigger**: đoạn mã chạy ngay trong database khi có thao tác ghi. Dự án giữ nguyên, không sửa. Hai trigger quan trọng: `guard_don_hang_khach` và `trg_gan_ma_don`.

## 7. Số dòng và số hàm từng file

Dòng đếm như `wc -l`; hàm là các hàm khai báo ở cấp module (kể cả `export function`), không tính hàm lồng bên trong hàm khác hay khối `if`.

| File | Dòng | Hàm |
|---|---:|---:|
| `config.js` | 9 | 0 |
| `customer/chi-tiet/js/chi-tiet.js` | 364 | 15 |
| `customer/danh-muc/js/danh-muc.js` | 134 | 0 |
| `customer/giohang/js/giohang.js` | 328 | 20 |
| `customer/lien-he/js/lien-he.js` | 99 | 2 |
| `customer/lien-he/js/lien-he-san-pham.js` | 48 | 4 |
| `customer/lien-he/js/lien-he-don-hang.js` | 76 | 8 |
| `customer/lien-he/js/lien-he-bao-hanh.js` | 62 | 2 |
| `customer/lien-he/js/lien-he-gui-yeu-cau.js` | 217 | 10 |
| `customer/tai-khoan/js/chung.js` | 141 | 11 |
| `customer/tai-khoan/js/don-hang.js` | 237 | 15 |
| `customer/tai-khoan/js/ho-so.js` | 89 | 4 |
| `customer/tai-khoan/js/tai-khoan.js` | 243 | 8 |
| `customer/tai-khoan/js/thong-bao-ho-tro.js` | 233 | 13 |
| `customer/tai-khoan/js/xac-thuc.js` | 155 | 9 |
| `js/dung-chung/core.js` | 227 | 15 |
| `js/dung-chung/gio-hang.js` | 204 | 18 |
| `js/dung-chung/nghiep-vu-don.js` | 134 | 3 |
| `js/dung-chung/ui-chung.js` | 185 | 6 |
| `staff/bao-gia/js/bao-gia.js` | 34 | 0 |
| `staff/bao-gia/js/bao-gia-state.js` | 39 | 3 |
| `staff/bao-gia/js/bao-gia-utils.js` | 51 | 6 |
| `staff/bao-gia/js/bao-gia-data.js` | 74 | 7 |
| `staff/bao-gia/js/bao-gia-tin-nhan.js` | 88 | 5 |
| `staff/bao-gia/js/bao-gia-bao-hanh.js` | 73 | 3 |
| `staff/bao-gia/js/bao-gia-events.js` | 216 | 5 |
| `staff/bao-gia/js/bao-gia-render.js` | 216 | 12 |
| `staff/bao-gia/js/bao-gia-mau.js` | 22 | 2 |
| `staff/chiet-khau/js/chiet-khau.js` | 192 | 11 |
| `staff/dashboard/js/dashboard.js` | 270 | 7 |
| `staff/don-hang/js/don-hang-data.js` | 271 | 26 |
| `staff/don-hang/js/don-hang-hien-thi.js` | 49 | 2 |
| `staff/don-hang/js/don-hang-modal.js` | 94 | 7 |
| `staff/don-hang/js/don-hang-render.js` | 269 | 21 |
| `staff/don-hang/js/don-hang-nghiep-vu.js` | 305 | 8 |
| `staff/don-hang/js/don-hang-su-kien.js` | 261 | 3 |
| `staff/don-hang/js/don-hang.js` | 46 | 0 |
| `staff/han-luu-kho/js/han-luu-kho.js` | 258 | 11 |
| `staff/khach-hang/js/khach-hang.js` | 208 | 10 |
| `staff/kho/js/kho-data.js` | 114 | 9 |
| `staff/kho/js/kho-export.js` | 42 | 2 |
| `staff/kho/js/kho-modal.js` | 155 | 4 |
| `staff/kho/js/kho-nhap-nhanh.js` | 168 | 5 |
| `staff/kho/js/kho-render.js` | 211 | 4 |
| `staff/kho/js/kho-state.js` | 45 | 5 |
| `staff/kho/js/kho.js` | 24 | 0 |
| `staff/phan-quyen/js/phan-quyen.js` | 207 | 9 |
| `staff/san-pham/js/san-pham.js` | 198 | 6 |
| `staff/thong-bao/js/thong-bao.js` | 112 | 4 |
| `staff/js/nhan-vien-chung.js` | 359 | 12 |

## 8. Hỏi đáp để tập giải thích với giáo viên

**Hỏi: Trang này gọi những file nào?**
Đáp: Mở file `.html`, xem thẻ `<script>` cuối file để biết file chạy đầu tiên, rồi xem các dòng `import` ở đầu file JS đó. Mỗi trang có thư mục riêng chứa JS của trang (Tài khoản 6 file, Liên hệ 5 file, Đơn hàng nhân viên 7 file, Kho 7 file, Yêu cầu khách hàng 8 file, các trang khác 1 file) và dùng thêm 4 file dùng chung.

**Hỏi: Web nói chuyện với database thế nào?**
Đáp: Qua một client duy nhất tạo ở `core.js` từ thư viện Supabase. Các file gọi dạng `supabase.from("don_hang").select(...)` để đọc, `.insert(...)` để thêm, `.update(...)` để sửa. Không có server riêng.

**Hỏi: Đăng nhập hoạt động ra sao?**
Đáp: Trang tài khoản gọi `supabase.auth.signInWithPassword`. Supabase giữ phiên đăng nhập; mỗi lần mở trang, `getSession()` lấy lại phiên, rồi `xuLyPhien` quyết định cho khách ở lại hay chuyển nhân viên sang khu nhân viên (xem mục 4).

**Hỏi: Làm sao biết người đăng nhập là khách hay nhân viên?**
Đáp: Hàm `kiemTraNhanVien` tra bảng `ho_so_nhan_vien`. Có hồ sơ và đang làm việc thì là nhân viên; không có hoặc đã nghỉ thì coi như khách thường.

**Hỏi: Trang Tài khoản có rất nhiều nút, làm sao biết nút nào chạy hàm nào?**
Đáp: Mỗi nút trong HTML có thuộc tính `data-action`, ví dụ `data-action="huy-don"`. Hàm `xuLyBamNut` (mục XỬ LÝ SỰ KIỆN trong `tai-khoan.js`) có một `switch` ghi rõ `"huy-don"` thì gọi `huyDon`. Muốn tìm hàm của một nút: tìm giá trị `data-action` của nó trong `xuLyBamNut`.

**Hỏi: Tại sao chỉ gắn một `onclick` ở `#root` mà không gắn riêng cho từng nút?**
Đáp: Mỗi lần vẽ lại bằng `innerHTML`, các nút cũ bị xóa và nút mới chưa có sự kiện. `#root` thì không bị xóa, mà cú bấm vào nút luôn "nổi" lên các phần tử bao ngoài (gọi là event bubbling). Nên gắn một lần ở `#root`, rồi dùng `closest("[data-action]")` để biết đã bấm vào nút nào. Kỹ thuật này tên là event delegation.

**Hỏi: Tìm `26 × 28 × 5` hoạt động thế nào khi database không lưu chuỗi này?**
Đáp: Database lưu 3 cột số riêng: `duong_kinh_trong`, `duong_kinh_ngoai`, `do_day`. Hàm `docSoKichThuocTuKhoa` (trong `core.js`) đổi ô tìm kiếm thành 1 đến 3 số: dấu `×`, chữ `x` và khoảng trắng đều là chỗ ngăn cách, nên `26 × 28 × 5`, `26x28x5`, `26 28 5` đều ra `[26, 28, 5]`. Hàm `khopTuKhoaSanPham` so các số đó với 3 cột, lệch tối đa ±0.5mm (hằng số `SAI_SO_KICH_THUOC_MM`): gõ 3 số thì so cả 3 theo thứ tự trong × ngoài × dày; gõ 2 số thì so 2 thông số đầu (trong × ngoài); gõ 1 số (ví dụ `28`) thì khớp nếu bất kỳ thông số nào gần bằng 28. Mã hàng, hãng, tên vẫn tìm theo chữ như cũ.

**Hỏi: Ba trang tìm kiếm (Danh mục, Kho hàng, Sản phẩm) khác nhau chỗ nào?**
Đáp: Cùng dùng một hàm `khopTuKhoaSanPham` và cùng sai số ±0.5mm, chỉ khác ở chữ cần tìm (Kho còn tìm theo tên kho, số phiếu). Muốn đổi sai số, sửa một chỗ duy nhất `SAI_SO_KICH_THUOC_MM` trong `core.js`.

**Hỏi: Làm sao biết dữ liệu khách nhập không chèn được mã độc vào trang?**
Đáp: Mọi chữ lấy từ database đưa vào HTML đều qua `maHoaHtml` (đổi `<`, `>`, `"`... thành ký tự an toàn). Địa chỉ ảnh đi qua `urlAnhAnToan`, chỉ nhận `https://`. Địa chỉ `?next=` chỉ nhận khi cùng website (`layDiaChiTiepTheo`), để người ngoài không dẫn khách sang trang giả mạo.

**Hỏi: `onAuthStateChange` để làm gì và tại sao bỏ qua một số sự kiện?**
Đáp: Nó báo khi đăng nhập, đăng xuất, làm mới token. Làm mới token hoặc quay lại tab là cùng một người, nên chỉ lưu phiên mới, không tải lại dữ liệu để khỏi chậm và khỏi mất chữ khách đang gõ.

**Hỏi: Realtime là gì, dùng ở đâu?**
Đáp: Supabase đẩy thay đổi của bảng `don_hang` về trình duyệt ngay khi có. Khách thấy đơn đổi trạng thái mà không cần tải lại trang; nhân viên thấy đơn mới. Có 2 kênh, mô tả ở mục 6.

**Hỏi: Khách có tự sửa giá khi đặt hàng được không?**
Đáp: Không. Giá và tổng tiền được database tính lại và bảo vệ bằng trigger, không tin dữ liệu từ trình duyệt (mục 5).

**Hỏi: Trigger khác JavaScript chỗ nào?**
Đáp: JavaScript chạy trên trình duyệt nên người dùng có thể sửa được. Trigger chạy trong database nên đáng tin cậy. Vì vậy các quy tắc quan trọng (giá, tồn kho, mã đơn, quyền) đặt ở database.

**Hỏi: Mã đơn MD01 từ đâu ra?**
Đáp: Database tự đánh số khi tạo đơn (trigger `trg_gan_ma_don`). Phía web chỉ đọc cột `ma_don` qua hàm `maDon` trong `nghiep-vu-don.js`.

**Hỏi: Giỏ hàng lưu ở đâu?**
Đáp: Lưu trong trình duyệt theo từng tài khoản, và đồng bộ lên server bằng `dongBoGioHangLenMayChu` (khối "Đồng bộ giỏ hàng lên server" trong `gio-hang.js`).

**Hỏi: Tại sao đặt tên bằng tiếng Việt?**
Đáp: Để người đọc hiểu ngay: `danhSachDon` là danh sách đơn, `dangLuuHoSo` là đang lưu hồ sơ. Chỉ giữ tiếng Anh với tên bắt buộc theo hệ thống bên ngoài như tên bảng/cột hoặc hàm của Supabase.

**Hỏi: Tại sao mỗi trang là một file dài?**
Đáp: Để tìm nhanh: muốn xem trang nào chỉ mở đúng một file. Bên trong chia khối có tiêu đề nên vẫn dễ đọc từ trên xuống.

## 9. Bản đồ chi tiết từng trang

(Chỉ liệt kê file riêng của trang; phần dùng chung đã nói ở mục 2.)

### 9A. Khu khách hàng

### Trang chủ — `index.html`
- Trang tĩnh: chỉ có HTML + phần dùng chung, không có file riêng.

### Danh mục sản phẩm — `customer/danh-muc.html`
- **File chạy đầu tiên:** `customer/danh-muc/js/danh-muc.js` (135 dòng)
- **Bảng dữ liệu dùng:** `san_pham`
- **Chuyển sang trang:** `chi-tiet.html`

### Chi tiết sản phẩm — `customer/chi-tiet.html`
- **File chạy đầu tiên:** `customer/chi-tiet/js/chi-tiet.js` (361 dòng)
- **File dùng chung trang này nạp thêm:**
  - `js/dung-chung/nghiep-vu-don.js` (135 dòng) — nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
- **Bảng dữ liệu dùng:** `chi_tiet_don_hang`, `chi_tiet_yeu_cau_bao_gia`, `don_hang`, `khach_hang`, `quy_doi_tuong_duong`, `san_pham`, `yeu_cau_bao_gia`
- **Hàm database gọi:** `tao_yeu_cau_ho_tro`
- **Chuyển sang trang:** `danh-muc.html`, `tai-khoan.html`

### Giỏ hàng — `customer/giohang.html`
- **File chạy đầu tiên:** `customer/giohang/js/giohang.js` (329 dòng)
- **File dùng chung trang này nạp thêm:**
  - `js/dung-chung/nghiep-vu-don.js` (135 dòng) — nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
- **Bảng dữ liệu dùng:** `chi_tiet_don_hang`, `don_hang`, `khach_hang`, `san_pham`
- **Chuyển sang trang:** `danh-muc.html`, `tai-khoan.html`

### Tài khoản (đăng nhập, đơn của tôi) — `customer/tai-khoan.html`
- **File chạy đầu tiên:** `customer/tai-khoan/js/tai-khoan.js` (file điều phối; cùng thư mục còn chung.js, xac-thuc.js, ho-so.js, don-hang.js, thong-bao-ho-tro.js)
- **File dùng chung trang này nạp thêm:**
  - `js/dung-chung/nghiep-vu-don.js` (135 dòng) — nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
- **Bảng dữ liệu dùng:** `chi_tiet_don_hang`, `don_hang`, `ho_so_nhan_vien`, `khach_hang`, `lich_su_don_hang`, `san_pham`, `thong_bao`, `tin_nhan_ho_tro`, `yeu_cau_bao_gia`, `yeu_cau_dang_ky_nhan_vien`
- **Chuyển sang trang:** `danh-muc.html`, `dashboard.html`, `giohang.html`

### Liên hệ / gửi yêu cầu — `customer/lien-he.html`
- **File chạy đầu tiên:** `customer/lien-he/js/lien-he.js` (99 dòng), nạp thêm 4 file cùng thư mục: `lien-he-san-pham.js`, `lien-he-don-hang.js`, `lien-he-bao-hanh.js`, `lien-he-gui-yeu-cau.js` (xem bảng ở mục 2)
- **File dùng chung trang này nạp thêm:**
  - `js/dung-chung/nghiep-vu-don.js` (135 dòng) — nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
- **Bảng dữ liệu dùng:** `chi_tiet_don_hang`, `don_hang`, `khach_hang`, `san_pham`, `tin_nhan_ho_tro`, `yeu_cau_bao_gia`
- **Hàm database gọi:** `tao_yeu_cau_ho_tro`

### Tư vấn kỹ thuật (trang tĩnh) — `customer/tu-van.html`
- Trang tĩnh: chỉ có HTML + phần dùng chung, không có file riêng.

### Về ABA (trang tĩnh) — `customer/ve-aba.html`
- Trang tĩnh: chỉ có HTML + phần dùng chung, không có file riêng.


### 9B. Khu nhân viên

### Trang chủ nhân viên — `staff/dashboard.html`
- **File chạy đầu tiên:** `staff/dashboard/js/dashboard.js` (270 dòng)
- **File dùng chung trang này nạp thêm:**
  - `js/dung-chung/nghiep-vu-don.js` (135 dòng) — nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
- **Bảng dữ liệu dùng:** `chi_tiet_don_hang`, `don_hang`, `giao_dich_kho`, `khach_hang`, `san_pham`, `ton_kho`, `yeu_cau_bao_gia`, `yeu_cau_dang_ky_nhan_vien`
- **Chuyển sang trang:** `don-hang.html`, `kho.html`

### Đơn hàng — `staff/don-hang.html`
- **File chạy đầu tiên:** `staff/don-hang/js/don-hang.js` (1291 dòng)
- **File dùng chung trang này nạp thêm:**
  - `js/dung-chung/nghiep-vu-don.js` (135 dòng) — nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
- **Bảng dữ liệu dùng:** `chi_tiet_don_hang`, `customer_refusal_stats`, `don_hang`, `hang_cho_ve_kho`, `ho_so_nhan_vien`, `khach_hang`, `kho`, `lich_su_don_hang`, `yeu_cau_tra_hang`
- **Hàm database gọi:** `nhan_hang_ve_kho`, `receive_return_request`

### Kho hàng — `staff/kho.html`
- **File chạy đầu tiên:** `staff/kho/js/kho.js` (24 dòng), nạp thêm 6 file cùng thư mục: `kho-state.js`, `kho-data.js`, `kho-modal.js`, `kho-nhap-nhanh.js`, `kho-export.js`, `kho-render.js` (xem bảng ở mục 2)
- **File dùng chung trang này nạp thêm:**
  - `js/dung-chung/nghiep-vu-don.js` (135 dòng) — nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
- **Bảng dữ liệu dùng:** `chi_tiet_don_hang`, `don_hang`, `gia_von_san_pham`, `giao_dich_kho`, `khach_hang`, `kho`, `san_pham`, `ton_kho`
- **Chuyển sang trang:** `bao-gia.html`, `chiet-khau.html`

### Sản phẩm — `staff/san-pham.html`
- **File chạy đầu tiên:** `staff/san-pham/js/san-pham.js` (196 dòng)
- **Bảng dữ liệu dùng:** `san_pham`, `ton_kho`

### Khách hàng — `staff/khach-hang.html`
- **File chạy đầu tiên:** `staff/khach-hang/js/khach-hang.js` (210 dòng)
- **Bảng dữ liệu dùng:** `khach_hang`, `v_customer_stats`
- **Chuyển sang trang:** `don-hang.html`

### Yêu cầu khách hàng — `staff/bao-gia.html`
- **File chạy đầu tiên:** `staff/bao-gia/js/bao-gia.js` (33 dòng), nạp thêm 7 file `bao-gia-*.js` cùng thư mục (state, utils, data, tin-nhan, bao-hanh, events, render) — xem `docs/bao-cao-refactor-bao-gia.md`
- **File dùng chung trang này nạp thêm:**
  - `js/dung-chung/nghiep-vu-don.js` (135 dòng) — nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
- **Bảng dữ liệu dùng:** `chi_tiet_don_hang`, `chi_tiet_yeu_cau_bao_gia`, `don_hang`, `ho_so_nhan_vien`, `khach_hang`, `san_pham`, `tin_nhan_ho_tro`, `yeu_cau_bao_gia`
- **Chuyển sang trang:** `don-hang.html`

### Chiết khấu số lượng — `staff/chiet-khau.html`
- **File chạy đầu tiên:** `staff/chiet-khau/js/chiet-khau.js` (192 dòng)
- **Bảng dữ liệu dùng:** `loai_san_pham`, `quy_tac_chiet_khau`

### Hạn lưu kho & tiêu hủy — `staff/han-luu-kho.html`
- **File chạy đầu tiên:** `staff/han-luu-kho/js/han-luu-kho.js` (258 dòng)
- **File dùng chung trang này nạp thêm:**
  - `js/dung-chung/nghiep-vu-don.js` (135 dòng) — nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
- **Bảng dữ liệu dùng:** `chi_tiet_don_hang`, `don_hang`, `gia_von_san_pham`, `giao_dich_kho`, `khach_hang`, `ton_kho`

### Thông báo — `staff/thong-bao.html`
- **File chạy đầu tiên:** `staff/thong-bao/js/thong-bao.js` — toàn bộ code trang Thông báo (trước đây nằm trong `nhan-vien-chung.js`); trang nhập từ `staff/js/nhan-vien-chung.js` các hàm kiểm tra quyền và đồng bộ.

### Phân quyền — `staff/phan-quyen.html`
- **File chạy đầu tiên:** `staff/phan-quyen/js/phan-quyen.js` (180 dòng)
- **Bảng dữ liệu dùng:** `ho_so_nhan_vien`, `yeu_cau_dang_ky_nhan_vien`

