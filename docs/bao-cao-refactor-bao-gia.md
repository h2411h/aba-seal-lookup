# Báo cáo refactor `bao-gia.js` (752 dòng → 8 file) — dự án ABA v63

Chỉ tách file. Không đổi `bao-gia.html`, CSS, database, nghiệp vụ, ID/class. Không chạm Supabase thật.

## 1. Kết quả audit file gốc (đọc thực tế)
- Vị trí: `frontend/staff/bao-gia/js/bao-gia.js`, nạp bằng `<script type="module">` trong `staff/bao-gia.html`. Không có file JS nào khác import file này; không có hàm gọi từ HTML (`onclick=`) hay `window.*`.
- Thư viện ngoài: chỉ `supabase-js` (CDN). Không RPC. Realtime: `batDongBoThoiGianThuc` (bảng `yeu_cau_bao_gia`, `tin_nhan_ho_tro`). Storage: bucket `request-images` qua `taiNhieuAnhLen`/`xoaAnhDaTai` (nằm ở `core.js`, không phải ở file này).
- Bảng: `yeu_cau_bao_gia`, `tin_nhan_ho_tro`, `khach_hang`, `ho_so_nhan_vien`, `san_pham`, `don_hang` (+`chi_tiet_don_hang`, `khach_hang`), `chi_tiet_yeu_cau_bao_gia`.
- 34 hàm + 2 hằng mũi tên (`yeuCauDaDong`, `dangGuiPhanHoi`) + 7 biến trạng thái.
- Tên trong đề bài không có thật: "trạng thái phân trang", "trạng thái modal" (trang không có phân trang/modal), `hienThiBieuMauTheoLoai` có thật. `huyHieu`, `nguCanh`, `dsNhanVien`, `tatCaSanPham`, `duLieuTrang` có thật (thêm `banDoNhanVien`, `phanTuGoc`).

## 2. Danh sách file
| File | Dòng | Chức năng |
|---|---:|---|
| `bao-gia.js` | 33 | khởi động: đăng nhập/quyền, tải lần đầu, realtime, đăng ký hàm vẽ |
| `bao-gia-state.js` | 39 | trạng thái dùng chung + cầu nối `hienThiTrang`/`hienThiKetQua` |
| `bao-gia-utils.js` | 51 | nhãn trạng thái, mã đơn, `khopTuKhoa`, `yeuCauDaDong` (hàm thuần) |
| `bao-gia-data.js` | 74 | tải Supabase, `yeuCauDaLoc` |
| `bao-gia-tin-nhan.js` | 80 | dựng/hiển thị trao đổi, gửi phản hồi + ảnh, chống gửi trùng |
| `bao-gia-bao-hanh.js` | 70 | dòng SP bảo hành, thu thập dữ liệu, sự kiện tick SP/đổi đơn |
| `bao-gia-events.js` | 216 | sự kiện, nhận xử lý, phân công, hoàn tất/mở lại/hủy, đánh dấu đã đọc |
| `bao-gia-render.js` | 272 | vẽ trang, danh sách, chi tiết, form theo loại |

## 3. Phân chia hàm
- state: `phanTuGoc`, `nguCanh`, `huyHieu`, `banDoNhanVien`, `dsNhanVien`, `tatCaSanPham`, `duLieuTrang` (+mới: `dangKyHamVe`, `hienThiTrang`, `hienThiKetQua` làm cầu nối).
- utils: `CAC_TRANG_THAI`, `TRANG_THAI_DANG_MO`, `layNhanTrangThai`, `lopNhanTrangThai`, `maDonNgan`, `nhanDonHang`, `nhanSanPham`, `khopTuKhoa`, `yeuCauDaDong`.
- data: `taiYeuCau`, `ganMaKhachHang`, `taiBanDoNhanVien`, `taiSanPhamGoiY`, `taiDonDaThanhToan`, `taiDongYeuCau`, `yeuCauDaLoc`.
- tin-nhan: `layTinNhanYeuCau`, `veTinNhanNhanVien`, `hienThiTraoDoi`, `dangGuiPhanHoi`, `guiPhanHoiNhanVien`, `guiPhanHoiNhanVienMotLan`.
- bao-hanh: `cacDongSanPhamBaoHanh`, `thuThapDuLieuBaoHanh`, + mới `ganSuKienBaoHanh` (2 khối sự kiện cắt nguyên văn khỏi `ganSuKienKetQua`).
- events: `ganSuKienThanhCongCu`, `gomDuLieuXuLy`, `ganSuKienKetQua`, `danhDauDaDocPhanHoiKhach`, `danhDauDaHuy`.
- render: `luaChonSanPham`, `luaChonDonDaThanhToan`, `tomTatLienQuan`, `cacNutThaoTac`, `hienThiBieuMauTheoLoai`, `tomTatDaXuLy`, `hienThiChiTietBaoGia`, `hienThiTrang`, `hienThiKetQua`.
- Quyết định cần lưu ý: `danhDauDaDocPhanHoiKhach`/`danhDauDaHuy` đặt ở events (có `confirm`, toast, vẽ lại sidebar) chứ không ở data; `yeuCauDaDong` đặt ở utils (cả tin-nhan và render dùng).

## 4. Sơ đồ phụ thuộc (không vòng)
```
state, utils            (lá, không import file cùng thư mục)
data        → state, utils
tin-nhan    → state, utils, data
bao-hanh    → state
events      → state, data, tin-nhan, bao-hanh
render      → state, utils, data, tin-nhan, bao-hanh, events
bao-gia.js  → state, data, render
```
`data`, `events`, `bao-hanh` cần vẽ lại nên gọi qua cầu nối trong `state` (cùng cách trang Kho đang dùng); `bao-gia.js` đăng ký hàm thật bằng `dangKyHamVe`.

## 5. Phân loại thay đổi
**Chỉ di chuyển code:** toàn bộ thân hàm (đối chiếu từng dòng: mọi dòng gốc còn nguyên văn trừ 40 dòng dưới đây).
**Thay đổi bắt buộc do import/export:**
- 3 dòng import → chia vào từng file; thêm `export` trước ~26 khai báo.
- Biến `let` bị gán lại ở file khác không làm được với ES module: `nguCanh`/`huyHieu` thành `const {}` + `Object.assign` (như trang Kho); `dsNhanVien`, `tatCaSanPham`, `banDoNhanVien` thành `const` và thay nội dung tại chỗ (`length=0; push(...)`, xóa khóa rồi `Object.assign`) thay vì gán mới — 3 dòng gốc → 4 dòng mới ở `taiBanDoNhanVien`/`taiSanPhamGoiY`.
- Khối khởi động: `nguCanh = await batBuocNhanVien(...)` → `dangNhap` + `Object.assign`.
- 2 khối sự kiện bảo hành trong `ganSuKienKetQua` thay bằng lời gọi `ganSuKienBaoHanh()` đúng vị trí cũ (không phụ thuộc thứ tự vì gắn lên các phần tử khác nhau).
**Thay đổi logic ngoài phạm vi:** không có.

## 6. Kiểm tra đã làm
| Hạng mục | Kết quả | Bằng chứng |
|---|---|---|
| Cú pháp | Đạt | `node --check` 8/8 file |
| Import/export | Đạt | mọi tên import có export tương ứng; không export thừa |
| Vòng phụ thuộc | Không có | duyệt đồ thị import |
| Biến chưa khai báo / import thừa | 0 | ESLint `no-undef`, `no-unused-vars`, `no-import-assign` (đã thử cố ý: bắt được lỗi giả) |
| Chạy thật trong Chromium, Supabase giả | Đạt | 97 bước, 390 lời gọi Supabase/Storage; DOM, giá trị ô nhập, nút, thông báo nổi, `confirm`, vị trí con trỏ, lời gọi Supabase/Storage, lỗi console: **giống hệt bản gốc ở 97/97 bước**; 0 `pageerror`; 0 thao tác trượt |
Phủ: tìm kiếm/lọc/xóa lọc; mở 10 yêu cầu đủ loại; nhận xử lý, phân công, đổi loại; gửi tin (rỗng, chữ, ảnh, 4 ảnh lấy 3, tệp không phải ảnh, >5MB, ảnh thứ 2 lỗi → xóa ảnh 1, lưu tin lỗi → xóa ảnh, RLS chặn, xóa ảnh lỗi, bấm 2 lần); bảo hành (chọn đơn, tick, SL vượt/0, thiếu mô tả, hủy confirm, lỗi ghi, hoàn tất, mở lại); hoàn tất/hủy/mở lại; lỗi tải 4 loại dữ liệu; realtime (kể cả khi đang gõ dở); vai trò kho/admin/kỹ thuật/chưa đăng nhập.
Chạy lại: phục vụ `frontend/` của bản cũ và bản mới bằng `python3 -m http.server`, rồi `python3 docs/kiem-thu-bao-gia/chay.py http://localhost:PORT kq.json` cho mỗi bản và so hai tệp JSON (cần Playwright).

## 7. CHƯA KIỂM THỬ
- Supabase thật: RLS, trigger `fn_tin_nhan_sau_insert`, quyền Storage, kênh realtime thật (chỉ dùng kênh giả).
- Điện thoại/responsive, trình duyệt khác Chromium, so ảnh chụp từng điểm ảnh (so DOM, không so pixel).
- Vai trò `technical`: so sánh giống bản gốc nhưng chưa xác nhận bằng mắt màn hình chặn.

## 8. Lỗi/điểm lạ có từ trước (không sửa)
- Giao diện hiện không vẽ phần tử nào cho các thao tác dòng báo giá (`data-save-item`, `data-delete-item`, `data-add-item`) và ô đổi trạng thái (`data-status-select`); `duLieuTrang.mucBaoGia` được tải nhưng không nơi nào đọc. Các handler này là mã không còn tới được từ giao diện; đã thử bằng điều khiển chèn trong mock (giống hệt bản gốc).
- `duLieuTrang.hienFormGiaiQuyet` luôn `false`, nên `dangBan` của realtime không bao giờ hoãn vẽ lại.
- Chú thích trong `cacNutThaoTac` nhắc `su-kien.js` (không tồn tại); chú thích mục "Loại yêu cầu" trong utils là đoạn thừa.
- Đổi loại/trạng thái/nhận xử lý/phân công không kiểm tra `error` trả về nhưng vẫn báo "Đã lưu".
- Lệnh ghi `danhDauDaDocPhanHoiKhach` chạy mỗi lần mở yêu cầu có tin cuối của khách.
