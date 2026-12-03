// Trang staff/kho.html — TRẠNG THÁI DÙNG CHUNG của các file kho-*.js (không import file nào trong cùng thư mục).
// Các file cùng thư mục (từ thấp lên cao, file trên không import file dưới):
//   kho-state.js       trạng thái dùng chung (file này)
//   kho-data.js        tải dữ liệu Supabase, lọc, nhóm, số phiếu nhập
//   kho-modal.js       hộp thoại Thêm/Sửa sản phẩm và Xuất kho (không bán)
//   kho-nhap-nhanh.js  hộp thoại Nhập kho nhiều mã
//   kho-export.js      xuất Excel tồn kho và lịch sử giao dịch
//   kho-render.js      vẽ trang, bảng lịch sử, gắn sự kiện bộ lọc
//   kho.js             khởi động trang (file chính)

// ===== DỮ LIỆU DÙNG CHUNG CỦA TRANG =====
// Trạng thái dùng chung của trang Kho hàng (staff/kho.html).
export const phanTuGoc = document.getElementById("root");
export const nguCanh = {};    // { supabase, session, staff } — kho.js gán vào (Object.assign) sau khi đăng nhập
export const huyHieu = {}; // số thông báo trên sidebar — kho.js gán vào sau khi đăng nhập

export const duLieuTrang = { danhSachKho: [], tonKhoTheoKho: [], giaoDich: [], giaVon: {}, hienHopGiaoDich: false, hienHopThemSanPham: false, suaSanPham: null, hienNhapNhanh: false, timTonKho: "", timGiaoDich: "", locLoaiGiaoDich: "all", locKhoGiaoDich: "all", nhomGiaoDichTheo: "day",
  // Bộ lọc thời gian cho "Lịch sử giao dịch kho" — dùng CHUNG cho cả bảng hiển thị trên màn hình
  // và file Excel xuất ra, để tránh lệch nhau giữa "đang xem gì" và "xuất ra gì".
  cheDoNgayGiaoDich: "all", // all | day | month | range
  ngayGiaoDich: new Date().toISOString().slice(0, 10),
  thangGiaoDich: new Date().toISOString().slice(0, 7),
  giaoDichTuNgay: new Date().toISOString().slice(0, 10),
  giaoDichDenNgay: new Date().toISOString().slice(0, 10),
  trangGiaoDich: 1,
  soDongGiaoDichMoiTrang: 20 };

export function coQuyenQuanLyKho() { return nguCanh.staff && ['warehouse', 'admin'].includes(nguCanh.staff.vai_tro); }

// Hàm vẽ trang nằm ở kho-render.js, nhưng kho-data / kho-modal / kho-nhap-nhanh cũng cần gọi nó
// (sau khi lưu xong thì vẽ lại). kho.js đăng ký hàm thật vào đây để các file không import vòng nhau.
const hamVe = {};
export function dangKyHamVe(cacHam) { Object.assign(hamVe, cacHam); }
export function hienThiTrang(...doiSo) { return hamVe.hienThiTrang(...doiSo); }

// ===== TIỆN ÍCH CHO HỘP THOẠI =====
// Khung HTML các hộp thoại nằm trong staff/kho.html (thẻ <template>). Hàm này nhân bản 1 khung ra để điền dữ liệu.
export function nhanBanMau(idMau) {
  return document.importNode(document.getElementById(idMau).content.firstElementChild, true);
}

// Điền danh sách kho vào một ô <select>.
export function dienOChonKho(oChon) {
  duLieuTrang.danhSachKho.forEach(w => oChon.append(new Option(w.ten, w.id)));
}
