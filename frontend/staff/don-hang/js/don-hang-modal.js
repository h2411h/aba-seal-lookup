// Trang staff/don-hang.html — CÁC HỘP THOẠI: xác nhận đơn, hủy đơn, chọn đơn vị vận chuyển, giao hàng hàng loạt, trả hàng.
// Phần HTML cố định của hộp thoại nằm trong <template> ở don-hang.html; file này điền dữ liệu rồi trả về chuỗi HTML.
import { CAC_DON_VI_VAN_CHUYEN, LY_DO_HUY } from "../../../js/dung-chung/nghiep-vu-don.js";
import { dinhDangTien, maHoaHtml } from "../../../js/dung-chung/core.js";
import { duLieuTrang, hienThiTrang } from "./don-hang-data.js";

// ===== MẪU HTML =====
// Phần HTML cố định của các hộp thoại nằm trong <template> ở don-hang.html (không hiện ra màn hình).
// dienMau() lấy mẫu theo id rồi thay từng {{ten}} bằng giá trị cùng tên. Thay một lượt nên dữ liệu có chứa
// "{{...}}" không bị thay lần hai. Dạng <!--{{ten}}--> dùng ở chỗ trình duyệt không cho chèn chữ thường
// (ngay trong <tbody>).
export function dienMau(idMau, giaTri) {
  return document.getElementById(idMau).innerHTML
    .replace(/<!--\{\{(\w+)\}\}-->|\{\{(\w+)\}\}/g, (_, a, b) => giaTri[a || b]);
}

export function hienThiHopXacNhan() {
  const o = duLieuTrang.danhSachDon.find(x => x.id === duLieuTrang.maDonDangXacNhan);
  if (!o) return "";
  return dienMau("mau-hop-xac-nhan", {
    tenKhach: maHoaHtml(o.khach_hang?.ho_ten) || maHoaHtml(o.ten_nguoi_nhan) || '—',
    soDienThoai: maHoaHtml(o.khach_hang?.so_dien_thoai) || maHoaHtml(o.sdt_nguoi_nhan) || '—',
    tongTien: dinhDangTien(Number(o.tong_tien)),
  });
}

export function hienThiHopHuy() {
  const o = duLieuTrang.danhSachDon.find(x => x.id === duLieuTrang.maDonDangHuy);
  if (!o) return "";
  const cacLyDo = LY_DO_HUY.map(r => dienMau(duLieuTrang.lyDoHuyDaChon === r ? "mau-lua-chon-huy-da-chon" : "mau-lua-chon-huy", { giaTri: r })).join("");
  return dienMau("mau-hop-huy", {
    tenKhach: maHoaHtml(o.khach_hang?.ho_ten) || maHoaHtml(o.ten_nguoi_nhan) || '—',
    tongTien: dinhDangTien(Number(o.tong_tien)),
    cacLyDo,
    ghiChu: duLieuTrang.ghiChuLyDoHuy,
  });
}

export function dongHopDonViVanChuyen() {
  duLieuTrang.maDonDangChonVanChuyen = null;
  duLieuTrang.cheDoHopVanChuyen = null;
  duLieuTrang.donViVanChuyenDaChon = "";
  duLieuTrang.donViVanChuyenKhac = "";
  duLieuTrang.ghiChuTheoDoiVanChuyen = "";
  hienThiTrang();
}

export function hienThiHopDonViVanChuyen() {
  const o = duLieuTrang.danhSachDon.find(x => x.id === duLieuTrang.maDonDangChonVanChuyen);
  if (!o) return "";
  const laGiaoHang = duLieuTrang.cheDoHopVanChuyen === 'ship';
  const laKhac = duLieuTrang.donViVanChuyenDaChon === "Khác...";
  const cacDonVi = CAC_DON_VI_VAN_CHUYEN.map(c => dienMau(duLieuTrang.donViVanChuyenDaChon === c ? "mau-lua-chon-van-chuyen-da-chon" : "mau-lua-chon-van-chuyen", { giaTri: c })).join("");
  return dienMau("mau-hop-van-chuyen", {
    tieuDe: laGiaoHang ? '🚚 Bắt đầu giao hàng' : 'Sửa đơn vị giao hàng',
    tenKhach: maHoaHtml(o.khach_hang?.ho_ten) || maHoaHtml(o.ten_nguoi_nhan) || '—',
    tongTien: dinhDangTien(Number(o.tong_tien)),
    cacDonVi,
    hienOKhac: laKhac ? 'block' : 'none',
    donViKhac: duLieuTrang.donViVanChuyenKhac,
    ghiChuTheoDoi: duLieuTrang.ghiChuTheoDoiVanChuyen,
    nhanNutOk: laGiaoHang ? 'Bắt đầu giao' : 'Lưu',
  });
}

export function hienThiHopGiaoHangHangLoat() {
  const o = duLieuTrang.danhSachDon.find(x => x.id === duLieuTrang.maDonGiaoHangLoat);
  if (!o) return "";
  const mucDangCho = (o.chi_tiet_don_hang || []).filter(it => it.trang_thai_giao_hang === 'pending');
  if (!mucDangCho.length) return "";
  const cacDong = mucDangCho.map(it => dienMau("mau-dong-giao-hang-loat", {
    maSanPham: maHoaHtml(it.san_pham?.ma_san_pham) || '—',
    hang: maHoaHtml(it.san_pham?.hang_san_xuat) || '',
    soLuong: Number(it.so_luong || 0),
    maMuc: it.id,
  })).join('');
  return dienMau("mau-hop-giao-hang-loat", { cacDong });
}

export function hienThiHopTraHang() {
  const o = duLieuTrang.danhSachDon.find(x => x.id === duLieuTrang.maDonDangTraHang);
  if (!o) return "";
  const mucDaGiao = (o.chi_tiet_don_hang || []).filter(it =>
    it.trang_thai_giao_hang === "delivered" && Number(it.so_luong_da_giao || it.so_luong) > 0
  );
  if (!mucDaGiao.length) return "";
  const cacDong = mucDaGiao.map(it => dienMau("mau-dong-tra-hang", {
    maSanPham: maHoaHtml(it.san_pham?.ma_san_pham) || '—',
    hang: maHoaHtml(it.san_pham?.hang_san_xuat) || '',
    daGiao: Number(it.so_luong_da_giao || it.so_luong),
    maMuc: it.id,
  })).join('');
  return dienMau("mau-hop-tra-hang", { cacDong });
}
