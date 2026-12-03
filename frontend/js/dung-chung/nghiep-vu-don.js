// nghiep-vu-don.js — nghiệp vụ đơn hàng dùng chung: trạng thái, mã đơn, nhóm thời gian, loại yêu cầu, tạo đơn.
import { damBaoCoKhachHang } from "./core.js";
import { THUE_SUAT_MAC_DINH, phanTramChietKhauTotNhat, tinhTongDonHang } from "./gio-hang.js";

// ===== TRẠNG THÁI ĐƠN =====
// Tên hiển thị của trạng thái đơn hàng — DÙNG CHUNG cho khách và nhân viên:
// mỗi trạng thái chỉ có MỘT tên, đổi ở đây là mọi trang đổi theo.
// CAC_TRANG_THAI giữ thứ tự hiển thị (nút lọc, biểu đồ).
export const CAC_TRANG_THAI = ['pending', 'confirmed', 'shipped', 'partially_delivered', 'delivery_failed', 'completed', 'cancelled'];

export const NHAN_TRANG_THAI_DON = {
  pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipped: 'Đang giao', partially_delivered: 'Giao một phần',
  delivery_failed: 'Giao thất bại', completed: 'Hoàn tất', cancelled: 'Đã hủy'
};

export const nhanTrangThaiDon = (s) => NHAN_TRANG_THAI_DON[s] || s;

// ===== HẰNG SỐ ĐƠN HÀNG =====
// Hằng số của trang Đơn hàng (dashboard cũng dùng chung): trạng thái, đơn vị vận chuyển, lý do hủy,
// thông tin công ty, ngưỡng cảnh báo khách hay hủy/từ chối nhận hàng.

export const TEN_CONG_TY = "Công ty TNHH Kỹ thuật ABA";
export const DIA_CHI_CONG_TY = "A2 Ngõ 164, Đường Nguyễn Văn Cừ, P. Bồ Đề, Q. Long Biên, Hà Nội";

// Trạng thái đơn hàng + nhãn tiếng Việt: dùng chung với phía khách nên nằm ở js/dung-chung/nghiep-vu-don.js.

// 2 trạng thái thực sự có tiền hàng thu về — dùng cho nút "💰 Doanh thu thực".
export const TRANG_THAI_TINH_DOANH_THU = ['completed', 'partially_delivered'];

// Các đơn vị giao hàng hay dùng — bấm chọn thay vì gõ tay; "Khác..." mới cần gõ tay.
export const CAC_DON_VI_VAN_CHUYEN = ["Nội bộ ABA", "GHTK", "Viettel Post", "Grab", "J&T Express", "Ninja Van", "Khác..."];

// Lưu ý: 3 lý do "do khách" (Khách hàng yêu cầu hủy / không xác nhận / Không thể liên hệ khách hàng) được view
// customer_refusal_stats tính vào cảnh báo khách — nếu đổi chữ ở đây thì phải đổi cả trong view đó.
export const LY_DO_HUY = ["Khách hàng yêu cầu hủy", "Khách hàng không xác nhận", "Thông tin đơn hàng không chính xác", "Không thể liên hệ khách hàng", "Lý do khác"];

// Cảnh báo khách hay hủy/từ chối nhận hàng — khách bị cảnh báo khi VƯỢT một trong hai ngưỡng:
//   • quá NGUONG_TU_CHOI_TUAN  đơn "có vấn đề" trong 7 ngày gần nhất, HOẶC
//   • quá NGUONG_TU_CHOI_THANG đơn "có vấn đề" trong tháng hiện tại.
// "Đơn có vấn đề" = khách tự hủy / bị hủy vì lý do do khách / khách từ chối nhận hàng (view customer_refusal_stats đếm sẵn).
// Hai mốc tự "reset" khi hết tuần/tháng vì view luôn tính theo thời điểm truy vấn.
export const NGUONG_TU_CHOI_TUAN = 3;
export const NGUONG_TU_CHOI_THANG = 6;

// ===== MÃ ĐƠN (MD01, MD02...) =====
// Mã đơn hiển thị — DÙNG CHUNG cho khách hàng và nhân viên để mọi nơi đều ra cùng 1 mã.
// Mã dạng MD01, MD02, ... do database tự đánh số (cột don_hang.ma_don, xem docs/them-ma-don.sql).
// Khách đọc mã này cho nhân viên là tìm được đúng đơn trên trang Đơn hàng.
// Dự phòng: nếu đơn chưa có ma_don (chưa chạy file SQL) thì dùng 8 ký tự đầu của id như cũ.
export function maDon(donHoacMa) {
  if (donHoacMa && typeof donHoacMa === "object" && donHoacMa.ma_don) return donHoacMa.ma_don;
  const id = typeof donHoacMa === "object" && donHoacMa !== null ? donHoacMa.id : donHoacMa;
  return String(id || "").slice(0, 8).toUpperCase();
}

// ===== NHÓM THEO THỜI GIAN =====
// Gom nhóm theo ngày / tuần / tháng — DÙNG CHUNG cho trang Đơn hàng và Kho hàng.
// kieu: "day" | "week" | "month" | khác -> không gom (key "all").
export function thongTinNhomThoiGian(ngay, kieu) {
  const d = new Date(ngay);
  const y = d.getFullYear(), m = d.getMonth() + 1, ngayCuaThang = d.getDate();
  const themSo0 = n => String(n).padStart(2, "0");
  if (kieu === "day") return { key: `${y}-${themSo0(m)}-${themSo0(ngayCuaThang)}`, label: `Ngày ${themSo0(ngayCuaThang)}/${themSo0(m)}/${y}` };
  if (kieu === "month") return { key: `${y}-${themSo0(m)}`, label: `Tháng ${m}/${y}` };
  if (kieu === "week") {
    const w = Math.ceil(ngayCuaThang / 7);
    const ngayBatDau = (w - 1) * 7 + 1;
    const soNgayTrongThang = new Date(y, m, 0).getDate();
    const ngayCuoi = Math.min(w * 7, soNgayTrongThang);
    return { key: `${y}-${themSo0(m)}-w${w}`, label: `Tuần ${w} · ${themSo0(ngayBatDau)}–${themSo0(ngayCuoi)}/${themSo0(m)}/${y}` };
  }
  return { key: "all", label: null };
}

// ===== LOẠI YÊU CẦU CỦA KHÁCH =====
// Tên hiển thị của LOẠI YÊU CẦU (báo giá / tư vấn / bảo hành / khiếu nại...) — DÙNG CHUNG cho khách và nhân viên.
// LOAI_YEU_CAU là 4 loại đang dùng (nhân viên chọn/lọc); các loại "(cũ)" chỉ để hiển thị dữ liệu đã có từ trước.
export const LOAI_YEU_CAU = ['product_inquiry', 'technical_advice', 'warranty', 'complaint'];

export const NHAN_LOAI_YEU_CAU = {
  product_inquiry: '🔍 Hỏi sản phẩm',
  technical_advice: '🔧 Tư vấn kỹ thuật',
  warranty: '🛡️ Bảo hành / Đổi trả',
  complaint: '⚠️ Khiếu nại',
  // Loại cũ — không còn tạo mới
  stock_status: '📦 Tình trạng hàng (cũ)',
  pricing: '💰 Báo giá (cũ)',
  promotion: '🏷️ Khuyến mãi (cũ)',
  return_exchange: '↩️ Đổi/trả (cũ)',
  after_sales: '🤝 Sau bán (cũ)',
  other: '❓ Khác (cũ)'
};

export const nhanLoaiYeuCau = (t) => NHAN_LOAI_YEU_CAU[t] || t;

// ===== TẠO ĐƠN HÀNG =====
// Tạo 1 đơn hàng — DÙNG CHUNG cho "Đặt từ giỏ hàng" (giohang.js) và "Mua ngay" (chi-tiet.js).
// Các bước: đảm bảo có hồ sơ khách -> thêm don_hang -> thêm chi_tiet_don_hang -> lưu địa chỉ mặc định.
// Việc kiểm tra tồn kho, trừ kho, tính lại tổng tiền do trigger trong database làm.
//
// items: [{ id, ma_san_pham, loai_san_pham_id, qty, price }]  (id = id sản phẩm)
// Trả về { ok: true, tien, khach } nếu thành công, hoặc { ok: false, loi: "thông báo cho khách" }.

export async function taoDonHang(supabase, phien, { items: danhSachMucHang, rules: cacQuyTac, nguoiNhan, sdt, diaChi }) {
  const tien = tinhTongDonHang(danhSachMucHang, cacQuyTac);

  // Tài khoản chưa có hồ sơ khách (vd. nhân viên) sẽ bị lỗi khóa ngoại nếu không tạo hồ sơ trước
  const khach = await damBaoCoKhachHang(supabase, phien, { ho_ten: nguoiNhan, so_dien_thoai: sdt });
  if (!khach) return { ok: false, loi: "Không tạo được hồ sơ khách hàng. Vui lòng thử lại." };

  const { data: don, error: loi } = await supabase.from("don_hang").insert({
    khach_hang_id: phien.user.id,
    tien_hang: tien.subtotal, tien_giam_gia: 0, tien_chiet_khau_so_luong: tien.qtyDiscount,
    thue_suat: THUE_SUAT_MAC_DINH, tien_thue: tien.tax, phi_van_chuyen: tien.shippingFee, tong_tien: tien.total,
    trang_thai: "pending",
    ten_nguoi_nhan: nguoiNhan, sdt_nguoi_nhan: sdt, dia_chi_giao_hang: diaChi
  }).select().single();
  if (loi) return { ok: false, loi: "Không thể tạo đơn: " + loi.message };

  const dong = danhSachMucHang.map(i => {
    const phanTram = phanTramChietKhauTotNhat(cacQuyTac, i);
    return { don_hang_id: don.id, san_pham_id: i.id, so_luong: i.qty, don_gia: i.price,
             phan_tram_chiet_khau: phanTram, tien_chiet_khau_dong: Math.round(i.qty * i.price * phanTram / 100) };
  });
  const { error: loiDong } = await supabase.from("chi_tiet_don_hang").insert(dong);
  if (loiDong) {
    // Khách không được xóa đơn (còn lịch sử trạng thái) -> hủy đơn rỗng thay vì xóa
    await supabase.from("don_hang").update({ trang_thai: "cancelled", nguoi_huy: "customer", ly_do_huy: "Lỗi hệ thống khi tạo đơn hàng", ngay_huy: new Date().toISOString() }).eq("id", don.id);
    return { ok: false, loi: "Không thể thêm sản phẩm vào đơn: " + loiDong.message };
  }

  await supabase.from("khach_hang").update({ dia_chi_mac_dinh: diaChi }).eq("id", phien.user.id);
  return { ok: true, tien, khach };
}
