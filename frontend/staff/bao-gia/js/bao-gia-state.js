// Trang staff/bao-gia.html — TRẠNG THÁI DÙNG CHUNG của các file bao-gia-*.js (không import file nào trong cùng thư mục).
// Các file cùng thư mục (thứ tự từ thấp lên cao; file trên không import file dưới, không có vòng):
//   bao-gia-state.js     trạng thái dùng chung + cầu nối hàm vẽ
//   bao-gia-utils.js     nhãn trạng thái, mã đơn, so khớp từ khóa (hàm thuần, không đụng trạng thái)
//   bao-gia-data.js      tải dữ liệu Supabase, lọc danh sách
//   bao-gia-tin-nhan.js  trao đổi tin nhắn + ảnh đính kèm
//   bao-gia-bao-hanh.js  dòng sản phẩm bảo hành / đổi trả
//   bao-gia-events.js    gắn sự kiện và các thao tác nghiệp vụ (nhận xử lý, đổi trạng thái, hoàn tất, hủy...)
//   bao-gia-render.js    vẽ giao diện
//   bao-gia.js           khởi động trang (file chính)
//
// Ai được GHI vào trạng thái (các file khác chỉ đọc):
//   nguCanh, huyHieu ............ bao-gia.js (sau khi đăng nhập); huyHieu còn được bao-gia-events.js cập nhật tại chỗ khi nhân viên xem phản hồi khách
//   dsNhanVien, banDoNhanVien ... bao-gia-data.js (taiBanDoNhanVien)
//   tatCaSanPham ................ bao-gia-data.js (taiSanPhamGoiY)
//   duLieuTrang.danhSachBaoGia .. bao-gia-data.js (taiYeuCau); bao-gia-bao-hanh.js (đổi đơn của yêu cầu bảo hành)
//   duLieuTrang.mucBaoGia, donDaThanhToan ... bao-gia-data.js
//   duLieuTrang.tuKhoaTim, loc*, baoGiaDangMo, hienFormGiaiQuyet ... bao-gia-events.js

// ===== DỮ LIỆU DÙNG CHUNG CỦA TRANG =====
// Trạng thái dùng chung của trang Yêu cầu khách hàng (staff/bao-gia.html).
export const phanTuGoc = document.getElementById("root");
export const nguCanh = {};          // { supabase, session, staff } — bao-gia.js gán vào (Object.assign) sau khi đăng nhập
export const huyHieu = {};          // số thông báo trên sidebar — bao-gia.js gán vào sau khi đăng nhập
export const banDoNhanVien = {};    // id nhân viên → họ tên (thay nội dung tại chỗ, không đổi object)
export const dsNhanVien = [];       // danh sách nhân viên (thay nội dung tại chỗ, không đổi mảng)
export const tatCaSanPham = [];     // sản phẩm gợi ý (thay nội dung tại chỗ, không đổi mảng)
export const duLieuTrang = {
  danhSachBaoGia: [], baoGiaDangMo: null, mucBaoGia: [], donDaThanhToan: [],
  tuKhoaTim: "", locTrangThai: "all", locLoai: "all", locNguoiPhuTrach: "all",
  hienFormGiaiQuyet: false
};

// Hàm vẽ nằm ở bao-gia-render.js, nhưng bao-gia-data / bao-gia-events / bao-gia-bao-hanh cũng cần gọi chúng
// (sau khi tải hoặc lưu xong thì vẽ lại). bao-gia.js đăng ký hàm thật vào đây để các file không import vòng nhau.
const hamVe = {};
export function dangKyHamVe(cacHam) { Object.assign(hamVe, cacHam); }
export function hienThiTrang(...doiSo) { return hamVe.hienThiTrang(...doiSo); }
export function hienThiKetQua(...doiSo) { return hamVe.hienThiKetQua(...doiSo); }
