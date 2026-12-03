// Trang staff/don-hang.html — DỮ LIỆU: trạng thái dùng chung của trang, hàm tiện ích, tải đơn từ Supabase, lọc / tìm kiếm / thống kê.
// File thấp nhất của trang: không import file nào khác trong thư mục này (các file kia import từ đây).
import { maDon as maDonChung, NGUONG_TU_CHOI_THANG, NGUONG_TU_CHOI_TUAN, NHAN_TRANG_THAI_DON, thongTinNhomThoiGian } from "../../../js/dung-chung/nghiep-vu-don.js";
import { hienThongBaoNhanh } from "../../js/nhan-vien-chung.js";

// ===== DỮ LIỆU DÙNG CHUNG CỦA TRANG =====
// Trạng thái dùng chung của trang Đơn hàng (staff/don-hang.html).
export const phanTuGoc = document.getElementById("root");
export let nguCanh = null;
export let huyHieu = {};
let banDoNhanVien = {};
export const duLieuTrang = {
  danhSachDon: [],
  maDonDangMo: null,
  // hoặc xuất doanh thu gộp của "Hoàn tất" + "Giao một phần" cùng lúc — 2 trạng thái này đều có
  // tiền hàng thực sự thu về (tong_tien của đơn "Giao một phần" đã tự tính lại đúng phần tiền
  // hàng khách nhận), nhưng muốn cộng chung lại thì phải lọc riêng từng cái
  // rồi tự cộng tay. Nay đổi thành chọn NHIỀU trạng thái cùng lúc.
  // Quy ước: TẬP RỖNG = "không lọc gì" = xem tất cả (không phải liệt kê đủ 7 trạng thái) — để bấm
  // "Tất cả" chỉ cần xoá lựa chọn, và mặc định lúc mới vào trang không hiện 1 dàn 7 chip nào cũng
  // "đang chọn" (nhìn rối, khó biết đang lọc gì) mà hiện gọn 1 chip "Tất cả" duy nhất được bật.
  trangThaiLoc: new Set(),
  // Chip riêng "Chờ xử lý trả hàng" — KHÔNG phải trạng thái đơn (đơn vẫn là "Hoàn tất") mà là cờ phụ:
  // đơn còn yêu cầu trả hàng / hàng về kho chưa xử lý. Bật lên để nhân viên gom hết việc cần làm.
  choXuLy: false,
  tuKhoaTim: "",
  tuNgay: "",
  denNgay: "",
  nhomTheo: "none",
  maDonDangXacNhan: null,
  maDonDangHuy: null,
  lyDoHuyDaChon: "",
  ghiChuLyDoHuy: "",
  lichSuDon: [],
  // hay dùng. Chỉ khi chọn "Khác..." mới cần gõ tay.
  maDonDangChonVanChuyen: null,
  cheDoHopVanChuyen: null, // 'ship' (bắt đầu giao) | 'edit' (sửa đơn vị giao hàng của đơn đang giao)
  donViVanChuyenDaChon: "",
  donViVanChuyenKhac: "",
  ghiChuTheoDoiVanChuyen: "",
  danhSachKho: [],
  maDonGiaoHangLoat: null,
  maDonDangTraHang: null
};
// Đồng bộ thời gian thực (đơn mới, khách hủy, đổi trạng thái do người khác...) do bộ đồng bộ dùng chung trong nhan-vien-chung.js
// đảm nhiệm (batDongBoThoiGianThuc, gọi ở don-hang.js). Ở đây chỉ giữ lại: số thứ tự lần tải để lần tải cũ về muộn không ghi đè lần mới.
let soLanTai = 0;

// ===== HÀM TIỆN ÍCH =====
// Hàm tiện ích thuần: nhãn trạng thái, định dạng ngày, lớp CSS của huy hiệu, mô tả lịch sử đơn.

export function layNhanTrangThai(s) { return NHAN_TRANG_THAI_DON[s] || s; }

export function nhanGiaoHangDong(s) {
  return { pending:'Chưa giao', delivered:'Đã giao', refused:'Khách từ chối', partially_delivered:'Nhận 1 phần' }[s] || s;
}

function khoaNgay(d) {
  return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
}

// ---- Ngày: các ô lọc dùng <input type="date"> mặc định của trình duyệt (value luôn là "yyyy-mm-dd",
// dùng thẳng để so sánh/lọc). isoSangNgayGio() chỉ để hiển thị "dd/mm/yyyy" trong báo cáo Excel. ----
export function isoSangNgayGio(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function moTaLichSuDon(nhatKy, chiSo) {
  const nguoiThucHien = banDoNhanVien[nhatKy.nguoi_thay_doi] || (nhatKy.nguoi_thay_doi === "system" ? "Hệ thống" : "Nhân viên");
  const hienTai = layNhanTrangThai(nhatKy.trang_thai);
  const truoc = chiSo > 0 ? layNhanTrangThai(duLieuTrang.lichSuDon[chiSo - 1].trang_thai) : null;
  const chuyenCanh = truoc && truoc !== hienTai ? `${truoc} → ${hienTai}` : hienTai;
  return `${nguoiThucHien} cập nhật: ${chuyenCanh}`;
}

export function lopNhanTrangThai(s) {
  return { pending:'pending', confirmed:'confirmed', shipped:'shipped', partially_delivered:'partially_delivered', delivery_failed:'cancelled', completed:'completed', cancelled:'cancelled' }[s] || 'pending';
}

// Mã đơn hiển thị cho người dùng = cột ma_don (MD01, MD02...), giống trên hóa đơn in.
// Ví dụ id "78605c21-da5b-..." -> mã đơn "78605C21"
export function maDon(o) {
  return maDonChung(o);
}

// SĐT hiển thị trên bảng: ưu tiên số người nhận của đơn, không có thì lấy số trong hồ sơ khách.
// Dùng CHUNG cho cả hiển thị lẫn tìm kiếm -> thấy số nào trên bảng thì tìm được đúng số đó.
export function sdtHienThi(o) {
  return o.sdt_nguoi_nhan || o.khach_hang?.so_dien_thoai || "";
}

// ===== TẢI DỮ LIỆU =====
// Tải đơn hàng từ Supabase, lọc/nhóm/thống kê, và cảnh báo khách hay từ chối nhận hàng.

export async function taiDonHang() {
  const lanTaiNay = ++soLanTai;
  const [{ data: duLieu, error: loi }, { data: cacDongTuChoi }] = await Promise.all([
    nguCanh.supabase.from("don_hang").select("*, khach_hang(ma_khach_hang, ho_ten, so_dien_thoai, ten_cong_ty), chi_tiet_don_hang(id, so_luong, don_gia, phan_tram_chiet_khau, tien_chiet_khau_dong, trang_thai_giao_hang, so_luong_da_giao, ly_do_tu_choi, san_pham(id, ma_san_pham, hang_san_xuat)), hang_cho_ve_kho(id, chi_tiet_don_hang_id, san_pham_id, so_luong, ly_do, trang_thai, ngay_tao, ngay_nhan, san_pham(ma_san_pham, hang_san_xuat)), yeu_cau_tra_hang(id, chi_tiet_don_hang_id, san_pham_id, so_luong, ly_do, trang_thai, ghi_chu, ngay_tao, ngay_xu_ly, ngay_nhan_hang, nguoi_xu_ly, san_pham(ma_san_pham, hang_san_xuat))").order("ngay_tao", { ascending: false }),
    // Số đơn hủy/từ chối nhận của từng khách (theo yêu cầu GVHD) — xem canhBaoKhach() bên dưới.
    nguCanh.supabase.from("customer_refusal_stats").select("khach_hang_id, problem_orders_last_7d, problem_orders_this_month"),
  ]);
  if (lanTaiNay !== soLanTai) return;   // đã có lần tải mới hơn (sự kiện realtime / thao tác khác) — bỏ kết quả cũ này
  if (loi) { hienThongBaoNhanh("Lỗi tải đơn hàng: " + loi.message); return; }
  duLieuTrang.danhSachDon = duLieu || [];
  duLieuTrang.refusalStats = new Map((cacDongTuChoi || []).map(r => [r.khach_hang_id, r]));
  hienThiKetQua();
}

// ---- Cảnh báo khách hay hủy / từ chối nhận hàng ----
// Quy tắc: khách bị cảnh báo khi số đơn "có vấn đề" VƯỢT NGUONG_TU_CHOI_TUAN trong 7 ngày qua
// hoặc VƯỢT NGUONG_TU_CHOI_THANG trong tháng này (2 số này nằm ở hang-so.js).
// Số đơn do view customer_refusal_stats đếm sẵn (đếm theo đơn) — ở đây chỉ so với ngưỡng.
// Trả về câu giải thích, ví dụ "5 đơn trong 7 ngày qua"; trả về "" nếu khách không bị cảnh báo.
export function canhBaoKhach(idKhach) {
  const s = duLieuTrang.refusalStats?.get(idKhach);
  if (!s) return "";
  const tuan = Number(s.problem_orders_last_7d || 0);
  const thang = Number(s.problem_orders_this_month || 0);
  const lyDo = [];
  if (tuan > NGUONG_TU_CHOI_TUAN) lyDo.push(`${tuan} đơn trong 7 ngày qua`);
  if (thang > NGUONG_TU_CHOI_THANG) lyDo.push(`${thang} đơn trong tháng này`);
  return lyDo.join(" · ");
}

// Nhãn ⚠️ nhỏ cạnh tên khách trong danh sách đơn.
export function nhanCanhBao(idKhach) {
  const lyDo = canhBaoKhach(idKhach);
  return lyDo ? ` <span class="refusal-warn" title="Khách hay hủy/từ chối nhận hàng: ${lyDo} — nên gọi xác nhận trước khi giao">⚠️ ${lyDo}</span>` : '';
}

// ---- Lọc: trạng thái + tìm kiếm từ khóa + khoảng ngày ----

// Đổi chữ thường + bỏ dấu tiếng Việt, để gõ "nguyen" vẫn tìm ra "Nguyễn".
// Ví dụ: "Nguyễn Đức" -> "nguyen duc"
function boDau(chu) {
  return String(chu || "")
    .toLowerCase()
    .normalize("NFD")                 // tách dấu ra khỏi chữ cái
    .replace(/[\u0300-\u036f]/g, "")  // xóa các dấu vừa tách
    .replace(/đ/g, "d");              // chữ đ không tách được nên đổi riêng
}

// Chỉ giữ lại chữ số. Ví dụ: "0912 345.678" -> "0912345678"
function chiGiuSo(chu) {
  return String(chu || "").replace(/\D/g, "");
}

// Trả về true nếu đơn hàng `o` khớp với từ khóa người dùng gõ.
// Mỗi loại dữ liệu được so RIÊNG (không trộn chung 1 chuỗi như trước) nên không bị trùng nhầm.
function khopTuKhoa(o, truyVanGoc) {
  const tuKhoa = boDau(truyVanGoc).trim();
  if (!tuKhoa) return true;                       // ô trống -> hiện tất cả

  // 0) Mã khách hàng (KH0001...) — khớp chính xác, không đổi dù khách đổi tên/SĐT
  if (boDau(o.khach_hang?.ma_khach_hang) === tuKhoa) return true;

  // 1) Tên khách hàng hoặc tên công ty (đúng 2 thứ đang hiện ở cột "Khách hàng")
  const cacTen = [o.khach_hang?.ho_ten, o.khach_hang?.ten_cong_ty];
  if (cacTen.some(ten => boDau(ten).includes(tuKhoa))) return true;

  // 2) Số điện thoại: chỉ so khi ô tìm kiếm TOÀN SỐ (cho phép dấu cách, chấm, gạch ngang).
  //    Nếu có chữ (VD "B1") thì không phải SĐT -> bỏ qua, tránh tìm nhầm.
  //    Gõ "0912 345" hay "0912345" đều ra như nhau.
  const laSoDienThoai = /^[\d\s.\-+()]+$/.test(tuKhoa);
  if (laSoDienThoai && chiGiuSo(sdtHienThi(o)).includes(chiGiuSo(tuKhoa))) return true;

  // 3) Mã đơn (như MD01). Phải gõ từ 3 ký tự trở lên mới so mã đơn,
  //    vì gõ ngắn như "m" hay "1" sẽ trùng với gần như mọi mã.
  if (tuKhoa.length >= 3 && boDau(maDon(o)).includes(tuKhoa)) return true;

  return false;
}

function trongKhoangNgay(o) {
  if (!duLieuTrang.tuNgay && !duLieuTrang.denNgay) return true;
  const khoa = khoaNgay(new Date(o.ngay_tao));
  if (duLieuTrang.tuNgay && khoa < duLieuTrang.tuNgay) return false;
  if (duLieuTrang.denNgay && khoa > duLieuTrang.denNgay) return false;
  return true;
}

// Đơn còn việc chờ nhân viên xử lý: yêu cầu trả hàng chưa xong (pending/approved) hoặc hàng khách
// không nhận đang trên đường về kho (pending). Cùng điều kiện với 2 nhãn cam ở cột Trạng thái.
export function donDangChoXuLy(o) {
  return (o.yeu_cau_tra_hang || []).some(r => r.trang_thai === 'pending' || r.trang_thai === 'approved')
    || (o.hang_cho_ve_kho || []).some(r => r.trang_thai === 'pending');
}

export function donHangDaLoc() {
  return duLieuTrang.danhSachDon.filter(o =>
    (duLieuTrang.trangThaiLoc.size === 0 || duLieuTrang.trangThaiLoc.has(o.trang_thai)) &&
    (!duLieuTrang.choXuLy || donDangChoXuLy(o)) &&
    khopTuKhoa(o, duLieuTrang.tuKhoaTim) &&
    trongKhoangNgay(o)
  );
}

// ---- Phân nhóm theo Tháng / Tuần trong tháng ----
export function dungNhom(danhSach) {
  const bangTra = new Map();
  for (const o of danhSach) {
    const { key: khoa, label: nhan } = thongTinNhomThoiGian(o.ngay_tao, duLieuTrang.nhomTheo);
    if (!bangTra.has(khoa)) bangTra.set(khoa, { key: khoa, label: nhan, orders: [] });
    bangTra.get(khoa).orders.push(o);
  }
  return Array.from(bangTra.values());
}

// ---- Thống kê nhanh theo bộ lọc đang chọn ----
export function tinhThongKe(danhSach) {
  const tongDon = danhSach.length;
  const tongDoanhThu = danhSach.reduce((s, o) => s + Number(o.tong_tien || 0), 0);

  const banDoSanPham = new Map();
  const banDoKhachHang = new Map();
  for (const o of danhSach) {
    const khoaKhach = o.khach_hang_id || o.khach_hang?.so_dien_thoai || o.khach_hang?.ho_ten || "unknown";
    const tenKhach = o.khach_hang?.ho_ten || "(chưa cập nhật tên)";
    const thongKeKhachCu = banDoKhachHang.get(khoaKhach) || { name: tenKhach, revenue: 0, orderCount: 0 };
    thongKeKhachCu.revenue += Number(o.tong_tien || 0);
    thongKeKhachCu.orderCount += 1;
    banDoKhachHang.set(khoaKhach, thongKeKhachCu);

    for (const it of (o.chi_tiet_don_hang || [])) {
      const ma = it.san_pham?.ma_san_pham || "—";
      const thongKeSanPhamCu = banDoSanPham.get(ma) || { code: ma, hang_san_xuat: it.san_pham?.hang_san_xuat, qty: 0 };
      thongKeSanPhamCu.qty += Number(it.so_luong || 0);
      banDoSanPham.set(ma, thongKeSanPhamCu);
    }
  }
  let sanPhamBanChay = null;
  for (const p of banDoSanPham.values()) if (!sanPhamBanChay || p.qty > sanPhamBanChay.qty) sanPhamBanChay = p;
  let khachNhieuNhat = null;
  for (const c of banDoKhachHang.values()) if (!khachNhieuNhat || c.revenue > khachNhieuNhat.revenue) khachNhieuNhat = c;

  return { totalOrders: tongDon, totalRevenue: tongDoanhThu, topProduct: sanPhamBanChay, topCustomer: khachNhieuNhat };
}

export async function taiLichSuDon(maDonHang) {
  // Lịch sử trạng thái chính thức nằm ở lich_su_don_hang.
    const { data: duLieu, error: loi } = await nguCanh.supabase
    .from("lich_su_don_hang")
    .select("trang_thai, ngay_thay_doi, nguoi_thay_doi")
    .eq("don_hang_id", maDonHang)
    .order("ngay_thay_doi", { ascending: true });
  if (loi) {
    duLieuTrang.lichSuDon = [];
    hienThongBaoNhanh("Không tải được lịch sử trạng thái: " + loi.message);
  } else {
    duLieuTrang.lichSuDon = duLieu || [];
  }
  hienThiKetQua();
}

// ===== GHI LẠI 3 BIẾN TRẠNG THÁI =====
// nguCanh, huyHieu, banDoNhanVien là biến `let` được gán lại ở khối khởi động (don-hang.js). Module khác chỉ ĐỌC được biến
// import, không gán được, nên việc gán phải làm trong chính file này qua 3 hàm dưới đây (các file khác đọc giá trị mới nhất).
export function datNguCanh(giaTri) { nguCanh = giaTri; }
export function datHuyHieu(giaTri) { huyHieu = giaTri; }
export function datBanDoNhanVien(giaTri) { banDoNhanVien = giaTri; }

// ===== GỌI NGƯỢC LÊN don-hang-hien-thi.js =====
// taiDonHang / taiLichSuDon (file này) và luuKetQuaGiaoHang (don-hang-nghiep-vu.js) cần vẽ lại giao diện sau khi tải/lưu,
// nhưng hàm vẽ nằm ở tầng trên (don-hang-hien-thi.js, file này không được import ngược lên vì sẽ thành import vòng).
// Nên don-hang.js đăng ký 2 hàm vẽ vào đây một lần khi khởi động; các file thấp hơn gọi qua 2 hàm bên dưới.
const hamVe = {};
export function dangKyHamVe(cacHam) { Object.assign(hamVe, cacHam); }
export function hienThiTrang(...doiSo) { return hamVe.hienThiTrang(...doiSo); }
export function hienThiKetQua(...doiSo) { return hamVe.hienThiKetQua(...doiSo); }
