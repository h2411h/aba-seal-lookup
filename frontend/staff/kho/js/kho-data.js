// Trang staff/kho.html — DỮ LIỆU: tải từ Supabase, lọc, nhóm lịch sử giao dịch, sinh số phiếu nhập.
import { thongTinNhomThoiGian } from "../../../js/dung-chung/nghiep-vu-don.js";
import { khopTuKhoaSanPham } from "../../../js/dung-chung/core.js";
import { coQuyenQuanLyKho, duLieuTrang, hienThiTrang, nguCanh } from "./kho-state.js";

// ===== HÀM TIỆN ÍCH =====
export function nhanLoaiGiaoDich(t) {
  // customer_return: hệ thống tự ghi khi nhân viên bán hàng xác nhận khách từ chối nhận/không nhận
  // đủ hàng ở trang Đơn hàng (hàm luuKetQuaGiaoHang trong staff/don-hang/js/don-hang.js, khối GIAO HÀNG / TRẢ HÀNG) — không tạo tay ở đây.
  return { import: '📥 Nhập kho', export: '📤 Xuất kho', transfer_in: '↩️ Chuyển đến', transfer_out: '↪️ Chuyển đi', customer_return: '🔄 Khách trả hàng', disposal: '🗑️ Tiêu hủy hết hạn' }[t] || t;
}

// Số phiếu nhập tự sinh: PN-<ngày>-<số thứ tự trong ngày>, ví dụ PN-20261031-001.
// Cách làm: tìm số phiếu lớn nhất của hôm nay trong bảng giao_dich_kho rồi cộng 1.
export async function taoSoPhieuNhap(supabase) {
  const d = new Date();
  const themSo0 = (n) => String(n).padStart(2, "0");
  const tienTo = `PN-${d.getFullYear()}${themSo0(d.getMonth() + 1)}${themSo0(d.getDate())}-`;
  const { data: duLieu } = await supabase.from("giao_dich_kho").select("so_phieu")
    .like("so_phieu", tienTo + "%").order("so_phieu", { ascending: false }).limit(1);
  const soCuoi = duLieu?.length ? Number(duLieu[0].so_phieu.slice(tienTo.length)) : 0;
  return tienTo + String(soCuoi + 1).padStart(3, "0");
}

// Ô "số hóa đơn nhà cung cấp" không bắt buộc; để trống thì ghi chữ này để cột ghi chú không bị rỗng.
export const CHUA_CO_HOA_DON = "Chưa có hóa đơn NCC";

// ===== TẢI DỮ LIỆU =====
// Tải dữ liệu Kho hàng từ Supabase và các hàm lọc/nhóm (tồn kho, lịch sử giao dịch, ).

// Nhóm lịch sử giao dịch theo Ngày / Tuần / Tháng — giống cách phân nhóm đơn hàng, tránh đổ 1 danh
// sách phẳng dài dằng dặc khó theo dõi.
function thongTinNhom(t) {
  return thongTinNhomThoiGian(t.ngay_tao, duLieuTrang.nhomGiaoDichTheo);
}

export function dungNhomGiaoDich(danhSach) {
  const bangTra = new Map();
  for (const t of danhSach) {
    const { key: khoa, label: nhan } = thongTinNhom(t);
    if (!bangTra.has(khoa)) bangTra.set(khoa, { key: khoa, label: nhan, items: [] });
    bangTra.get(khoa).items.push(t);
  }
  return Array.from(bangTra.values());
}

// Tìm kiếm thời gian thực trong bảng tồn kho — hữu ích khi công ty quản lý hàng nghìn mã phớt/gioăng.
// Giống trang Danh mục (hàm khopTuKhoaSanPham trong js/dung-chung/core.js): tìm theo mã hàng, hãng, tên kho hoặc kích thước.
export function tonKhoDaLoc() {
  return duLieuTrang.tonKhoTheoKho.filter(s => khopTuKhoaSanPham(s.san_pham, duLieuTrang.timTonKho, [s.san_pham?.ma_san_pham, s.san_pham?.hang_san_xuat, s.kho?.ten]));
}

// Lọc + tìm kiếm cho bảng "Lịch sử giao dịch kho" — theo từ khoá, loại giao dịch, kho, và khoảng
// thời gian. Đây là bộ lọc DUY NHẤT dùng chung cho cả bảng hiển thị và nút "Xuất Excel lịch sử" —
// những gì đang lọc trên màn hình = những gì được xuất ra Excel, tránh nhầm lẫn.
function khoangNgayGiaoDich() {
  if (duLieuTrang.cheDoNgayGiaoDich === "day") {
    return { from: duLieuTrang.ngayGiaoDich, to: duLieuTrang.ngayGiaoDich };
  }
  if (duLieuTrang.cheDoNgayGiaoDich === "month") {
    const [y, m] = duLieuTrang.thangGiaoDich.split("-").map(Number);
    const ngayCuoiCung = new Date(y, m, 0).getDate();
    return { from: `${duLieuTrang.thangGiaoDich}-01`, to: `${duLieuTrang.thangGiaoDich}-${String(ngayCuoiCung).padStart(2, "0")}` };
  }
  if (duLieuTrang.cheDoNgayGiaoDich === "range") {
    return { from: duLieuTrang.giaoDichTuNgay, to: duLieuTrang.giaoDichDenNgay };
  }
  return null; // "all" — không lọc theo thời gian
}

export function giaoDichDaLoc() {
  let danhSach = duLieuTrang.giaoDich;
  if (duLieuTrang.locLoaiGiaoDich !== "all") danhSach = danhSach.filter(t => t.loai_giao_dich === duLieuTrang.locLoaiGiaoDich);
  if (duLieuTrang.locKhoGiaoDich !== "all") danhSach = danhSach.filter(t => t.kho_id === duLieuTrang.locKhoGiaoDich);
  const khoang = khoangNgayGiaoDich();
  if (khoang && khoang.from && khoang.to) {
    // So sánh theo ngày giờ ĐỊA PHƯƐNG (giống cách thongTinNhom() nhóm theo ngày ở trên), không dùng
    // toISOString (giờ UTC) — tránh lệch 1 ngày quanh nửa đêm giờ Việt Nam (UTC+7).
    danhSach = danhSach.filter(t => {
      const d = new Date(t.ngay_tao);
      const themSo0 = n => String(n).padStart(2, "0");
      const ngayDiaPhuong = `${d.getFullYear()}-${themSo0(d.getMonth() + 1)}-${themSo0(d.getDate())}`;
      return ngayDiaPhuong >= khoang.from && ngayDiaPhuong <= khoang.to;
    });
  }
  // Tìm theo mã hàng, kích thước, kho, số phiếu hoặc ghi chú (từ khóa trống thì không lọc gì).
  return danhSach.filter(t => khopTuKhoaSanPham(t.san_pham, duLieuTrang.timGiaoDich, [t.san_pham?.ma_san_pham, t.kho?.ten, t.so_phieu, t.ghi_chu_tham_chieu]));
}

// Nhãn mô tả bộ lọc thời gian đang áp dụng, dùng cả trong tiêu đề bảng và khối thông tin trong
// file Excel xuất ra — 1 chỗ viết duy nhất, tránh 2 nơi hiển thị lệch chữ nhau.
export function nhanNgayGiaoDich() {
  if (duLieuTrang.cheDoNgayGiaoDich === "day") return `Ngày ${duLieuTrang.ngayGiaoDich.split("-").reverse().join("/")}`;
  if (duLieuTrang.cheDoNgayGiaoDich === "month") { const [y, m] = duLieuTrang.thangGiaoDich.split("-"); return `Tháng ${m}/${y}`; }
  if (duLieuTrang.cheDoNgayGiaoDich === "range") return `Từ ${duLieuTrang.giaoDichTuNgay.split("-").reverse().join("/")} đến ${duLieuTrang.giaoDichDenNgay.split("-").reverse().join("/")}`;
  return "Tất cả thời gian";
}

// ===== DỮ LIỆU KHO =====
export async function taiDuLieu() {
  const { supabase } = nguCanh;
  const { data: w } = await supabase.from("kho").select("*").order("ngay_tao");
  const { data: tonKho } = await supabase.from("ton_kho").select("*, san_pham(id, ma_san_pham, hang_san_xuat, duong_kinh_trong, duong_kinh_ngoai, do_day, vat_lieu, gia_le_vnd), kho(ten)");
  // Giá vốn nằm ở bảng product_costs riêng (RLS chỉ cho kho/admin đọc) — sales xem trang này
  // vẫn được nhưng sẽ không thấy cột giá vốn, đúng yêu cầu bảo mật giá vốn nội bộ.
  duLieuTrang.giaVon = {};
  if (coQuyenQuanLyKho()) {
    const { data: cacGiaVon } = await supabase.from("gia_von_san_pham").select("san_pham_id, gia_von_binh_quan_vnd");
    (cacGiaVon || []).forEach(c => { duLieuTrang.giaVon[c.san_pham_id] = c.gia_von_binh_quan_vnd; });
  }
  const { data: giaoDich } = await supabase.from("giao_dich_kho").select("*, san_pham(ma_san_pham, duong_kinh_trong, duong_kinh_ngoai, do_day), kho(ten)").order("ngay_tao", { ascending: false });
  duLieuTrang.danhSachKho = w || []; duLieuTrang.tonKhoTheoKho = tonKho || []; duLieuTrang.giaoDich = giaoDich || [];
  hienThiTrang();
}
