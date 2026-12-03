// Trang customer/tai-khoan.html — DÙNG CHUNG cho 5 file của trang: trạng thái duLieuTrang, phần tử #root,
// thông báo nhỏ, hàm vẽ từ <template> và cầu nối gọi ngược lên tai-khoan.js.
// File này không import file nào khác của trang, nên các file con import từ đây mà không bị import vòng.
import { chuyenGioHangCu } from "../../../js/dung-chung/gio-hang.js";
import { daCauHinh, maHoaHtml } from "../../../js/dung-chung/core.js";

export const phanTuGoc = document.getElementById("root");
if (!daCauHinh) {
  phanTuGoc.innerHTML = `<div class="panel" style="background:#fdf1e1;border-left:4px solid #e2810f">Chưa cấu hình config.js</div>`;
  throw new Error("config chưa sẵn sàng");
}
chuyenGioHangCu();

export const duLieuTrang = {
  // Phiên và dữ liệu đã tải từ Supabase
  phien: null,
  khachHang: null,
  yeuCauDangKy: null,            // yêu cầu cấp quyền nhân viên của tài khoản này (nếu có)
  danhSachDon: [],
  danhSachThongBao: [],
  yeuCauCuaToi: [],
  chiTietDon: {},                // chiTietDon[maDon] = { mucHang: [...], lichSu: [...] }, tải khi bấm mở đơn
  tinNhanYeuCauDaTai: {},        // tinNhanYeuCauDaTai[maYeuCau] = [tin nhắn...]

  // Màn hình đăng nhập
  tab: "signin",                 // "signin" (đăng nhập) | "signup" (đăng ký) | "forgot" (quên mật khẩu)
  cheDoNhanVien: false,          // đang đăng ký tài khoản nhân viên
  cheDoDatLaiMatKhau: false,     // vừa bấm link đặt lại mật khẩu trong email
  thongBao: null,                // { type: "ok" | "error", text } hiện trong form đăng nhập

  // Khu vực tài khoản: cái gì đang mở / đang lọc
  locTrangThai: "today",
  maDonDangMo: null,
  maYeuCauDangXem: null,
  dangSuaHoSo: false,
  banNhapHoSo: null,             // chữ đã gõ trong hộp sửa hồ sơ; giữ lại khi lưu lỗi để không phải gõ lại
  dangMoLocNangCao: false,
  moRongThongBao: false,
  moRongYeuCauCuaToi: false,

  // Đang xử lý (để khóa nút) và thông báo nhỏ góc màn hình
  dangLuuHoSo: false,
  maDonDangMuaLai: null,
  thongBaoThaoTac: null          // { type: "ok" | "error", text }
};

let henGioTatThongBao = null;            // hẹn giờ tắt thông báo nhỏ; thông báo mới phải hủy hẹn giờ của thông báo cũ

// ---- Chống lẫn dữ liệu giữa các tài khoản ----
// Hàm bất đồng bộ (đang chờ Supabase) có thể xong sau khi người dùng đã đăng xuất hoặc đổi tài khoản.
// Cách xử lý: ghi lại mã người dùng trước khi chờ, chờ xong so lại; khác nhau thì bỏ kết quả cũ, không ghi vào trang.

// ---- Chống lẫn dữ liệu giữa các tài khoản ----
// Hàm bất đồng bộ (đang chờ Supabase) có thể xong sau khi người dùng đã đăng xuất hoặc đổi tài khoản.
// Cách xử lý: ghi lại mã người dùng trước khi chờ, chờ xong so lại; khác nhau thì bỏ kết quả cũ, không ghi vào trang.
export function maNguoiDungHienTai() {
  return duLieuTrang.phien ? duLieuTrang.phien.user.id : null;
}

// Xóa dữ liệu thuộc về tài khoản trước, để người đăng nhập sau không thấy dữ liệu của người đăng nhập trước.
export function xoaDuLieuTaiKhoan() {
  duLieuTrang.khachHang = null;
  duLieuTrang.yeuCauDangKy = null;
  duLieuTrang.danhSachDon = [];
  duLieuTrang.danhSachThongBao = [];
  duLieuTrang.yeuCauCuaToi = [];
  duLieuTrang.chiTietDon = {};
  duLieuTrang.tinNhanYeuCauDaTai = {};
  duLieuTrang.locTrangThai = "today";
  duLieuTrang.maDonDangMo = null;
  duLieuTrang.maYeuCauDangXem = null;
  duLieuTrang.dangSuaHoSo = false;
  duLieuTrang.banNhapHoSo = null;
  duLieuTrang.dangMoLocNangCao = false;
  duLieuTrang.moRongThongBao = false;
  duLieuTrang.moRongYeuCauCuaToi = false;
  duLieuTrang.dangLuuHoSo = false;
  duLieuTrang.maDonDangMuaLai = null;
  duLieuTrang.thongBaoThaoTac = null;
}

// ---- Các màn hình khi chưa đăng nhập ----
function khungThongBaoForm() {
  const thongBao = duLieuTrang.thongBao;
  if (!thongBao) return "";
  return `<div class="msg ${thongBao.type}">${maHoaHtml(thongBao.text)}</div>`;
}

// Vẽ một màn hình từ thẻ <template> trong tai-khoan.html (HTML tĩnh nằm bên HTML, JS chỉ chép vào #root).
// Cách làm giống hệt trước đây: mỗi lần vẽ là một bản mới trong #root, nên các ô nhập vẫn được làm sạch như cũ.
export function veManHinhTuMau(maMau) {
  const mau = document.getElementById(maMau);
  const banSao = mau.content.cloneNode(true);

  // Chỗ trống của khung thông báo: có thông báo thì thay bằng khung (vẫn qua maHoaHtml), không có thì bỏ chỗ trống.
  const choThongBao = banSao.querySelector('[data-cho="thong-bao-form"]');
  if (choThongBao) {
    choThongBao.insertAdjacentHTML("afterend", khungThongBaoForm());
    choThongBao.remove();
  }

  phanTuGoc.innerHTML = "";
  phanTuGoc.appendChild(banSao);
}

// Điền một chỗ trống data-cho="..." đang nằm trong #root: có maMau thì thay bằng bản sao <template> đó, không có (null) thì bỏ chỗ trống.
export function dienChoTrong(tenCho, maMau) {
  const cho = phanTuGoc.querySelector(`[data-cho="${tenCho}"]`);
  if (maMau) cho.replaceWith(document.getElementById(maMau).content.cloneNode(true));
  else cho.remove();
}

// Lấy HTML từ một <template> trong tai-khoan.html và điền dữ liệu vào các chỗ {{ten}}.
// - Chỉ quét MỘT lượt: nội dung vừa điền vào (kể cả khi tình cờ chứa chữ {{...}}) không bị điền lần nữa.
// - Giá trị được điền nguyên văn như khi dùng ${...} trước đây, nên nơi nào cần mã hóa thì phải gọi maHoaHtml TRƯỚC khi truyền vào.
export function layHtmlTuMau(maMau, duLieu = {}) {
  const html = document.getElementById(maMau).innerHTML;
  return html.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (chuoiGoc, ten) => (ten in duLieu ? duLieu[ten] : chuoiGoc));
}

// ---- Thông báo ngắn trong trang ----
export function datThongBaoForm(loai, noiDung) {   // thông báo trong form đăng nhập
  duLieuTrang.thongBao = { type: loai, text: noiDung };
  hienThiTrang();
}

export function hienThongBaoTrongTrang(loai, noiDung, mili = 4000) {   // khung nhỏ góc màn hình; mili = sau bao lâu tự tắt (mặc định 4 giây)
  clearTimeout(henGioTatThongBao);   // thông báo mới: hủy hẹn giờ của thông báo cũ để nó không tắt nhầm thông báo mới
  duLieuTrang.thongBaoThaoTac = { type: loai, text: noiDung };
  hienThiTrang();
  if (mili) henGioTatThongBao = setTimeout(() => { duLieuTrang.thongBaoThaoTac = null; hienThiTrang(); }, mili);
}

// ===== GỌI NGƯỢC LÊN tai-khoan.js =====
// Các file con (xac-thuc, ho-so, don-hang, thong-bao-ho-tro) cần gọi hienThiTrang và xuLyPhien,
// nhưng 2 hàm này nằm ở tai-khoan.js (file điều phối, đang import các file con). Import thẳng sẽ thành import vòng,
// nên tai-khoan.js đăng ký 2 hàm vào đây một lần khi khởi động, các file con gọi qua các hàm bên dưới.
const hamDieuPhoi = {};
export function dangKyHamDieuPhoi(cacHam) { Object.assign(hamDieuPhoi, cacHam); }
export function hienThiTrang(...doiSo) { return hamDieuPhoi.hienThiTrang(...doiSo); }
export function xuLyPhien(...doiSo) { return hamDieuPhoi.xuLyPhien(...doiSo); }
