// Trang staff/bao-gia.html — HÀM TIỆN ÍCH: nhãn trạng thái, mã đơn, so khớp từ khóa tìm kiếm.
// Chỉ chứa hàm/hằng thuần (không đọc, không ghi trạng thái trang) — không import file nào trong cùng thư mục.
import { maDon as maDonChung } from "../../../js/dung-chung/nghiep-vu-don.js";
import { dinhDangNgayVN, dinhDangTien, maHoaHtml } from "../../../js/dung-chung/core.js";

// ===== NHÃN VÀ HÀM TIỆN ÍCH =====
// Nhãn và hàm tiện ích: loại yêu cầu, trạng thái, tên sản phẩm/đơn, mô tả hoạt động.

// ---- Loại yêu cầu ---- (dùng chung với phía khách: js/dung-chung/nghiep-vu-don.js)

// ---- Trạng thái xử lý (thay cho chỉ "Mới" duy nhất trước đây) ----
export const CAC_TRANG_THAI = ['new','processing','resolved','cancelled'];

export function layNhanTrangThai(s) {
  return { new:'Mới', processing:'Đang xử lý', resolved:'Hoàn tất', cancelled:'Đã hủy' }[s] || s;
}

// Tái dùng các class màu badge đã có sẵn trong css/nhan-vien.css (định nghĩa cho trang đơn hàng) — tránh phải
// thêm CSS mới cho mỗi trạng thái.
export function lopNhanTrangThai(s) {
  return { new:'pending', processing:'processing', resolved:'completed', cancelled:'cancelled' }[s] || 'pending';
}

export const TRANG_THAI_DANG_MO = ['new','processing'];

// Mã đơn hiển thị: MD01, MD02... — GIỐNG HỆT trang Đơn hàng (hàm maDon) để nhân viên
// đối chiếu/tìm kiếm được. Không thêm "…" vì mã này chính là mã đầy đủ của đơn, không bị cắt.
export function maDonNgan(o) { return maDonChung(o); }

export function nhanDonHang(o) {
  const ten = o.khach_hang?.ho_ten || "Khách";
  return `${maDonNgan(o)} · ${ten} · ${dinhDangNgayVN(o.ngay_tao)} · ${dinhDangTien(o.tong_tien)}`;
}

export function nhanSanPham(p) { return `${maHoaHtml(p.ma_san_pham)}${p.hang_san_xuat ? ` · ${maHoaHtml(p.hang_san_xuat)}` : ""}`; }

// ---- Tìm kiếm nhanh + lọc trạng thái/loại/ưu tiên/người xử lý + phát hiện trùng lặp ----
export function khopTuKhoa(q, truyVanGoc) {
  const s = (truyVanGoc || "").trim().toLowerCase();
  if (!s) return true;
  // Mã khách hàng (KH0001...) — khớp chính xác, giống trang Đơn hàng, để KH0001 không lẫn với KH00012
  if (q.ma_khach_hang && q.ma_khach_hang.toLowerCase() === s) return true;
  const chuoiDeTim = [q.ten_khach_hang, q.sdt_khach_hang, q.ten_cong_ty, q.ghi_chu, q.id].filter(Boolean).join(" ").toLowerCase();
  if (chuoiDeTim.includes(s)) return true;
  // Cho phép tìm theo mã/tên sản phẩm nếu yêu cầu đó đã có dòng sản phẩm khớp (chỉ áp dụng khi đang mở chi tiết)
  return false;
}

// Yêu cầu đã đóng: DB (policy tn_insert_nv) không cho nhân viên nhắn thêm. Nếu KHÁCH nhắn lại vào yêu cầu
// "Hoàn tất", trigger fn_tin_nhan_sau_insert tự chuyển nó về "Đang xử lý" để nhân viên trả lời tiếp.
export const yeuCauDaDong = q => ['resolved', 'cancelled', 'unresolvable'].includes(q.trang_thai);
