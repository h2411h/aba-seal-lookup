# Báo cáo refactor `lien-he.js` (401 dòng → 5 file) — dự án ABA v64d

Chia `customer/lien-he/js/lien-he.js` thành 5 file theo nhóm nghiệp vụ. Không đổi HTML, CSS, database, RPC, bảng, cột, khóa JSON hay nội dung thông báo.

## 1. Cấu trúc trước và sau

| | File | Dòng | Nhiệm vụ |
|---|---|---:|---|
| Trước | `lien-he.js` | 401 | tất cả, nằm trong một khối `if (daCauHinh)` |
| Sau | `lien-he.js` | 99 | khởi tạo và điều phối: `veNguCanhYeuCau`, `taiLuaChonYeuCau`, 2 sự kiện đổi loại / đổi đơn |
| | `lien-he-san-pham.js` | 48 | tải danh sách sản phẩm, ô tìm theo mã, danh sách chọn |
| | `lien-he-don-hang.js` | 76 | tải đơn đã giao, ô tìm theo mã đơn (tự chọn khi chỉ khớp 1 đơn), sản phẩm thuộc đơn |
| | `lien-he-bao-hanh.js` | 62 | vẽ và thu thập sản phẩm bảo hành / đổi trả |
| | `lien-he-gui-yeu-cau.js` | 217 | kiểm tra dữ liệu, gửi RPC / insert, tải ảnh, đặt lại biểu mẫu |
| | **Tổng** | **502** | nhiều hơn 101 dòng do thêm `import`/`export`, hàm khởi tạo và chia nhỏ hàm gửi |

`lien-he.html` không đổi: vẫn nạp đúng `lien-he/js/lien-he.js`. Không file JS nào khác import file này.

Thứ tự phụ thuộc (file trên không import file dưới, không có vòng): `lien-he-san-pham.js`, `lien-he-don-hang.js` ← `lien-he-bao-hanh.js` ← `lien-he-gui-yeu-cau.js` ← `lien-he.js`. File gửi yêu cầu cần `oChonLoai` và `veNguCanhYeuCau` của file chính nên nhận chúng qua tham số `khoiTaoGuiYeuCau({ oChonLoai, veNguCanhYeuCau })` thay vì import ngược.

## 2. Hàm đã di chuyển

| Hàm / thành phần cũ | Nơi mới | Ghi chú |
|---|---|---|
| `dinhDangDon`, `layMucHangDon`, `laySanPhamDon` | `lien-he-don-hang.js` | nguyên văn |
| `layDonDangChon` | `lien-he-don-hang.js` | gọi `timDonTheoId` (xem mục 4) |
| `veLuaChonDon` + sự kiện gõ ô tìm đơn | `lien-he-don-hang.js` (`khoiTaoOTimDon`) | nguyên văn, trừ một chỗ dùng `timDonTheoId` |
| `veLuaChonSanPham`, `dienLuaChonSanPham` + 2 sự kiện của ô sản phẩm | `lien-he-san-pham.js` (`khoiTaoOTimSanPham`) | nguyên văn |
| `veSanPhamBaoHanh`, `thuThapSanPhamBaoHanh` | `lien-he-bao-hanh.js` | nguyên văn, kể cả sự kiện tích chọn |
| `CAC_LOAI_YEU_CAU`, chặn 60 giây, RPC, tải ảnh, đặt lại biểu mẫu | `lien-he-gui-yeu-cau.js` | từ `nutGui.onclick` |
| `veNguCanhYeuCau`, `LOAI_CAN_SAN_PHAM`, `LOAI_CAN_DON`, `phienHienTai`, `danhSachSanPham` | `lien-he.js` | nguyên văn |
| `taiLuaChonYeuCau` | tách 4 phần: `lien-he.js` (điều phối, giữ 2 lượt `Promise.all`), `taiDanhSachSanPham` (san-pham), `taiDonDaGiao` (don-hang), `dienSanThongTinKhach` (gui-yeu-cau) | câu truy vấn giữ nguyên |
| `donDaThanhToan` | `lien-he-don-hang.js` (biến riêng của module) | các nơi khác chỉ gọi hàm |
| `nutGui.onclick` (150 dòng) | `khoiTaoGuiYeuCau` + `docBieuMau`, `kiemTraBanDau`, `kiemTraBaoHanh`, `kiemTraTuVanKyThuat`, `kiemTraNoiDungVaQuyenGui`, `guiYeuCauDaDangNhap`, `guiYeuCauKhachVangLai`, `datLaiBieuMau` | thứ tự kiểm tra giữ nguyên (mục 5) |

Không còn đoạn code cũ nào bị bỏ lại; công cụ `khongdung.cjs` chỉ còn 1 import thừa, có từ trước ở `staff/bao-gia/js/bao-gia-tin-nhan.js` (không liên quan đợt này, không sửa).

## 3. Thay đổi import / export

- `lien-he.js` import từ `core.js`: `supabase`, `daCauHinh` (trước: 7 tên). Các tên còn lại chuyển về file dùng: `dinhDangTien` → don-hang; `maHoaHtml` → san-pham, bao-hanh; `hienThongBaoNhanh`, `taiNhieuAnhLen`, `xoaAnhDaTai` → gui-yeu-cau; `maDon` (nghiep-vu-don.js) → don-hang.
- Mỗi module `export const` các ô giao diện của chính nó: san-pham (`oChonSanPham`, `khungChonSanPham`, `goiYChonSanPham`), don-hang (`oChonDon`, `khungChonDon`, `goiYChonDon`, `oTimDon`), bao-hanh (`khungSanPhamBaoHanh`, `oSanPhamBaoHanh`). Không dùng biến toàn cục.
- 24 export, mỗi export đều có file dùng (không có export thừa).

## 4. Khác biệt có chủ đích so với bản cũ

1. **Khối `if (daCauHinh)`**: bản cũ bọc tất cả. Bản mới chỉ bọc phần gắn sự kiện, tải dữ liệu và gán `onclick` (trong `lien-he.js`); các module còn lại chỉ khai báo hàm và lấy phần tử HTML khi nạp. Khi chưa cấu hình Supabase vẫn không gắn gì, không gọi gì (kịch bản C1).
2. **`donDaThanhToan`** được gán ngay khi truy vấn đơn xong (trong `taiDonDaGiao`), bản cũ gán sau khi cả hai truy vấn xong. Không có giao diện nào đọc nó ở giữa; hai truy vấn vẫn bắt đầu cùng lúc.
3. **`timDonTheoId`** là hàm mới, gom 3 chỗ `donDaThanhToan.find(...)` giống nhau. Khi không thấy trả `null` (trước: `undefined` ở 2 chỗ); mọi nơi dùng đều coi hai giá trị như nhau.
4. **Biến `donDangChon` khai báo hai lần** (một lần che lần kia) trong `onclick` cũ: nay phần kiểm tra tư vấn kỹ thuật nằm trong hàm riêng nên không còn che; logic giữ nguyên.
5. **Khóa `"aba_last_quote_submit"`** (xuất hiện 2 lần) thành hằng `KHOA_LAN_GUI_CUOI`, giá trị không đổi.

## 5. Thứ tự kiểm tra khi gửi (không đổi)

`hợp lệ loại yêu cầu` → `họ tên + số điện thoại` → `chống gửi 60 giây` → (lấy phiên đăng nhập) → `bảo hành` (đăng nhập + đơn, ít nhất 1 sản phẩm, số lượng lỗi, mô tả lỗi) → `tư vấn kỹ thuật` (chọn sản phẩm hoặc đơn; sản phẩm thuộc đơn) → `nội dung` → `quyền gửi` (khách vãng lai chỉ được "Hỏi sản phẩm") → khóa nút → gửi. Các giá trị trong ô nhập vẫn được đọc trước lần chờ lấy phiên, như cũ.

## 6. Kiểm tra đã làm

| Kiểm tra | Kết quả |
|---|---|
| Cú pháp (`node --check`) toàn bộ 55 file `.js` của dự án | 0 lỗi |
| `linktest.mjs` (nạp mọi module, kiểm import/export) | cũ `OK 46 LỖI 0` → mới `OK 50 LỖI 0` |
| `runall.sh` toàn bộ file JS, cũ so mới | cũ 46 dòng, mới 50 dòng, mọi dòng "không lỗi"; khác biệt duy nhất là 4 dòng của 4 file mới |
| `cautruc.cjs` | 45/46 file giống hệt cấu trúc; chỉ `lien-he.js` khác (2276 → 489 nút cú pháp) |
| `kiem-tra-module.cjs` (`docs/kiem-thu-lien-he/`) | 0 tham chiếu chưa khai báo, không có vòng import, không module nghiệp vụ nào import ngược `lien-he.js`, mọi import khớp export, không có export thừa, mọi hàm/hằng/biến của file cũ đều có chỗ ở mới |
| So sánh hành vi bản cũ / bản mới (`so-sanh.mjs`) | **21 kịch bản, 75 bước: giống hệt** (chi tiết bên dưới) |
| Thử đột biến (cài lỗi cố ý vào bản mới) | 4/4 lỗi bị bắt: đảo thứ tự kiểm tra, tải hồ sơ khách và đơn tuần tự thay vì song song, bỏ xóa ảnh khi lưu tin nhắn lỗi, đổi khóa JSON `quantity_issue` |

**So sánh hành vi**: mở trang `lien-he.html` của bản cũ và bản mới trong Chromium thật (Playwright), Supabase được thay bằng bản giả có độ trễ 30 ms. Mỗi bước so sánh: nhật ký lời gọi Supabase theo thứ tự (kể cả bắt đầu / kết thúc, để thấy chạy song song), toàn bộ tham số RPC / insert, thông báo hiện ra, và trạng thái ô nhập, danh sách chọn, khung hiện/ẩn, nút gửi, `localStorage`. Các kịch bản phủ: hỏi sản phẩm (khách vãng lai và đã đăng nhập), tư vấn kỹ thuật (tìm đơn, tự chọn đơn khi chỉ khớp một, sản phẩm thuộc đơn / ngoài đơn), bảo hành / đổi trả (thiếu đơn, chưa tích sản phẩm, thiếu mô tả lỗi, số lượng lỗi 0 và vượt mức, gửi 2 sản phẩm), khiếu nại, chặn 60 giây, đặt lại biểu mẫu sau khi gửi và nút khôi phục sau 5 giây, tải ảnh thành công / upload lỗi / lưu tin nhắn lỗi (xóa ảnh đã tải) / tệp sai loại, RPC lỗi, insert lỗi, database trả rỗng, chưa cấu hình Supabase, và thứ tự lỗi khi nhiều lỗi cùng lúc.

## 7. Chưa kiểm thử / chưa xác minh

- **Chưa chạy với Supabase thật.** Mọi lời gọi database, RPC `tao_yeu_cau_ho_tro`, bucket `request-images`, RLS, trigger đều là bản giả. Bằng chứng duy nhất là tham số gửi đi giống hệt bản cũ; việc database chấp nhận thật hay không chưa thử.
- **Chưa thử trên trình duyệt khác Chromium** (Firefox, Safari, điện thoại) và chưa xem bằng mắt / so ảnh chụp từng điểm ảnh; chỉ so DOM và trạng thái. HTML và CSS không đổi nên rủi ro thấp, nhưng chưa kiểm.
- **Chưa thử** tải tệp ảnh thật có dung lượng lớn, mạng chậm / đứt giữa chừng, nhấn gửi hai lần cực nhanh, hay dán mã đơn bằng bàn phím thật (đã mô phỏng bằng điền chữ vào ô).
- Các kịch bản chỉ phủ các nhánh nêu ở mục 6; nhánh nào không có kịch bản thì chỉ được đảm bảo bởi việc chuyển mã nguyên văn và các kiểm tra tĩnh.

**Việc nên làm trước khi nộp:** mở `lien-he.html` thật với Supabase thật và gửi thử mỗi loại yêu cầu một lần (nhất là bảo hành và có kèm ảnh).

## 8. Rủi ro còn lại

- Trang Liên hệ giờ cần 5 file được tải đủ; thiếu một file thì cả trang dừng (giống mọi trang đã tách như Kho, Đơn hàng).
- Hàm gửi vẫn đọc ô nhập từ các module khác qua `export const`; nếu sau này đổi `id` ô nhập trong `lien-he.html` thì phải sửa đúng file sở hữu ô đó.
- Tên biến tiếng Anh (`ten`, `loai_yeu_cau`, `product_id`...) còn nguyên theo yêu cầu; các khóa trong `du_lieu_loai.products` (`order_item_id`, `product_id`, `product_code`, `quantity_ordered`, `quantity_issue`, `issue_description`) là khóa dữ liệu mà trang nhân viên đọc lại, không được đổi.

## 9. Thay đổi ngoài phạm vi (chỉ tài liệu)

`docs/huong-dan-doc-code.md`: ngoài phần Liên hệ, bảng mục 7 thiếu `bao-gia-mau.js` và 13 dòng có số dòng / số hàm cũ từ các đợt trước; đã sửa theo file thật để tổng ở đầu tài liệu đúng (50 file, 7856 dòng, 372 hàm). Tiêu đề đổi `v56` → `v64d`, câu "mỗi trang chỉ có 1 file JS" sửa lại cho đúng.

## 10. Bộ kiểm thử

`docs/kiem-thu-lien-he/`: `so-sanh.mjs` (so sánh hành vi, cách chạy ghi ở đầu file), `kiem-tra-module.cjs` (kiểm tra tĩnh), `ket-qua-so-sanh.json` (nhật ký đầy đủ của lần chạy cuối).
