// gio-hang.js — giỏ hàng và tính tiền: tồn kho, chiết khấu, lưu và đồng bộ giỏ hàng.
import { damBaoCoKhachHang, supabase } from "./core.js";

// ===== QUY ƯỚC TỒN KHO =====
// Quy ước tồn kho DUY NHẤT cho cả website (khách + nhân viên).
// Muốn đổi ngưỡng "sắp hết" thì chỉ sửa NGUONG_SAP_HET ở đây — mọi trang tự đổi theo.
//
//   Hết hàng : còn 0 (hoặc ít hơn)
//   Sắp hết  : còn từ 1 đến dưới NGUONG_SAP_HET
//   Cần nhập : hết hàng + sắp hết (tức còn dưới NGUONG_SAP_HET) — dùng cho số đếm cảnh báo của thủ kho
export const NGUONG_SAP_HET = 30;

export const laHetHang = (n) => Number(n || 0) <= 0;
export const laSapHet = (n) => { const v = Number(n || 0); return v > 0 && v < NGUONG_SAP_HET; };
export const canNhapThem = (n) => Number(n || 0) < NGUONG_SAP_HET;

// ===== TÍNH CHIẾT KHẤU VÀ TIỀN =====
// Cách TÍNH TIỀN đơn hàng DÙNG CHUNG cho mọi luồng đặt hàng (giỏ hàng, mua ngay ở trang chi
// tiết) — đặt 1 chỗ duy nhất để đổi chính sách thì sửa đúng 1 nơi.
export const THUE_SUAT_MAC_DINH = 10; // % VAT, cộng thêm vào tổng thanh toán Tính theo GIÁ TRỊ đơn hàng
// (đơn giản, dễ giải thích) — không tính theo khoảng cách GPS.
export const NGUONG_MIEN_PHI_SHIP = 500000; // đơn từ 500.000đ (tạm tính) trở lên được miễn phí ship
const PHI_SHIP_CO_DINH = 30000;        // dưới mức trên, phí ship cố định 30.000đ
export function tinhPhiVanChuyen(tamTinh) { return tamTinh >= NGUONG_MIEN_PHI_SHIP ? 0 : PHI_SHIP_CO_DINH; }

// Còn hiệu lực theo ngày bắt đầu/kết thúc (dùng chung cho discount_rules)
function khuyenMaiConHieuLuc(p) {
  const homNay = new Date().toISOString().slice(0, 10);
  if (p.ngay_bat_dau && homNay < p.ngay_bat_dau) return false;
  if (p.ngay_ket_thuc && homNay > p.ngay_ket_thuc) return false;
  return true;
}

// ---- Chiết khấu theo số lượng/giá trị (bảng discount_rules) ----
// Chiết khấu mua sỉ, tự động áp theo số lượng CÙNG 1 mã sản phẩm và/hoặc tổng giá trị nhóm đó
// trong đơn. Ghi chú: cart item ở storefront hiện chưa lưu loai_san_pham_id nên chiết khấu phạm
// vi "theo loại hình dáng" chỉ áp dụng đúng ở luồng báo giá nội bộ (bao-gia.html), không áp ở
// giỏ hàng khách — phạm vi "toàn bộ" và "vài mã cụ thể" thì áp được ở cả hai nơi.
export async function taiQuyTacChietKhau(supabase) {
  const { data: duLieu } = await supabase.from("quy_tac_chiet_khau").select("*").eq("dang_hoat_dong", true);
  return (duLieu || []).filter(khuyenMaiConHieuLuc);
}

function quyTacChietKhauApDung(quyTacXet, mucHang) {
  if (quyTacXet.pham_vi === "all") return true;
  if (quyTacXet.pham_vi === "products") return (quyTacXet.danh_sach_ma_san_pham || []).includes(mucHang.ma_san_pham);
  if (quyTacXet.pham_vi === "product_type") return mucHang.loai_san_pham_id && mucHang.loai_san_pham_id === quyTacXet.loai_san_pham_id;
  return false;
}

// Trả về % chiết khấu cao nhất áp dụng cho 1 dòng sản phẩm (không cộng dồn nhiều quy tắc cùng đạt)
export function phanTramChietKhauTotNhat(cacQuyTac, mucHang) {
  const tongDong = mucHang.qty * mucHang.price;
  let totNhat = 0;
  for (const r of cacQuyTac) {
    if (!quyTacChietKhauApDung(r, mucHang)) continue;
    if (r.so_luong_toi_thieu && mucHang.qty < r.so_luong_toi_thieu) continue;
    if (r.gia_tri_don_toi_thieu && tongDong < r.gia_tri_don_toi_thieu) continue;
    if (Number(r.phan_tram_chiet_khau) > totNhat) totNhat = Number(r.phan_tram_chiet_khau);
  }
  return totNhat;
}

// Tổng tiền chiết khấu số lượng cho toàn bộ giỏ/đơn — tính riêng từng dòng rồi cộng lại
function tinhTongChietKhauSoLuong(cacQuyTac, danhSachMucHang) {
  return danhSachMucHang.reduce((tongCong, i) => {
    const phanTram = phanTramChietKhauTotNhat(cacQuyTac, i);
    return tongCong + (phanTram > 0 ? Math.round(i.qty * i.price * phanTram / 100) : 0);
  }, 0);
}

// Tính toàn bộ tóm tắt tiền của 1 đơn: tạm tính, chiết khấu số lượng, thuế VAT, phí vận chuyển, tổng cuối.
// items: [{ ma_san_pham, loai_san_pham_id, qty, price }]
export function tinhTongDonHang(danhSachMucHang, cacQuyTac = []) {
  const tamTinh = danhSachMucHang.reduce((s, i) => s + i.qty * i.price, 0);
  const chietKhauSoLuong = tinhTongChietKhauSoLuong(cacQuyTac, danhSachMucHang);
  const chiuThue = Math.max(0, tamTinh - Math.min(tamTinh, chietKhauSoLuong));
  const thue = Math.round(chiuThue * THUE_SUAT_MAC_DINH / 100);
  const phiVanChuyen = tinhPhiVanChuyen(tamTinh);
  const tong = chiuThue + thue + phiVanChuyen;
  return { subtotal: tamTinh, qtyDiscount: chietKhauSoLuong, tax: thue, shippingFee: phiVanChuyen, total: tong };
}

// ===== ĐỒNG BỘ GIỎ HÀNG LÊN SERVER =====
// Đồng bộ giỏ hàng (localStorage) lên bảng cart_items phía server cho khách đã đăng nhập.
// Mục đích: giữ lại giỏ hàng qua nhiều thiết bị/phiên, làm nền cho gợi ý sản phẩm liên quan và
// thông báo khi sản phẩm trong giỏ giảm giá (xem trigger notify_cart_price_drop trong Supabase).
// Không chặn UI — chạy ngầm, lỗi thì bỏ qua (giỏ hàng local vẫn là nguồn dữ liệu chính, luôn hoạt động).

export async function dongBoGioHangLenMayChu(supabase, phien, gioHangKhach) {
  if (!phien) return;
  try {
    // gio_hang.khach_hang_id là khóa ngoại tới khach_hang -> phải có hồ sơ khách trước
    const khachHang = await damBaoCoKhachHang(supabase, phien);
    if (!khachHang) return;
    const cacMuc = Object.values(gioHangKhach || {});
    const { data: daCo } = await supabase.from("gio_hang").select("id, san_pham_id").eq("khach_hang_id", phien.user.id);
    const cacMaDaCo = new Set((daCo || []).map(r => r.san_pham_id));
    const cacMaGioHang = new Set(cacMuc.map(i => i.id));

    // Xoá khỏi server những món khách đã bỏ khỏi giỏ local
    const canXoa = [...cacMaDaCo].filter(id => !cacMaGioHang.has(id));
    if (canXoa.length > 0) {
      await supabase.from("gio_hang").delete().eq("khach_hang_id", phien.user.id).in("san_pham_id", canXoa);
    }

    // Thêm/cập nhật từng món — giữ nguyên gia_tai_thoi_diem cũ nếu đã có (để không mất mốc giá phát hiện giảm giá),
    // chỉ ghi gia_tai_thoi_diem mới cho sản phẩm lần đầu được thêm vào giỏ.
    for (const mucHang of cacMuc) {
      if (cacMaDaCo.has(mucHang.id)) {
        await supabase.from("gio_hang").update({ so_luong: mucHang.qty, ngay_cap_nhat: new Date().toISOString() })
          .eq("khach_hang_id", phien.user.id).eq("san_pham_id", mucHang.id);
      } else {
        await supabase.from("gio_hang").insert({
          khach_hang_id: phien.user.id, san_pham_id: mucHang.id, so_luong: mucHang.qty,
          gia_tai_thoi_diem: mucHang.gia_le_vnd || 0
        });
      }
    }
  } catch (e) {
    console.error("Lỗi đồng bộ giỏ hàng lên server (bỏ qua, giỏ local vẫn hoạt động bình thường):", e);
  }
}

// ===== LƯU / ĐỌC GIỎ HÀNG =====
// Giỏ hàng lưu trong localStorage — TÁCH RIÊNG theo từng tài khoản đăng nhập.
//
// [VÁ LỖI] Trước đây mọi trang dùng chung đúng 1 khoá cố định "aba_cart_v1" cho localStorage,
// không phân biệt ai đang đăng nhập. Hậu quả: trên máy dùng chung (ví dụ máy tính ở văn phòng),
// hễ ai đó (khách/nhân viên/admin) thêm sản phẩm vào giỏ, TẤT CẢ tài khoản đăng nhập sau đó trên
// cùng trình duyệt đều nhìn thấy y hệt giỏ hàng đó — kể cả tài khoản nhân viên/admin vốn không
// nên có khái niệm "giỏ hàng khách" cho riêng mình. Đây là lỗi nghiêm trọng vì có thể dẫn đến đặt
// nhầm hàng dưới tài khoản/địa chỉ của người khác.
//
// Nay mỗi tài khoản có 1 giỏ riêng theo session.user.id; khách chưa đăng nhập dùng 1 giỏ "guest"
// dùng chung cho khách vãng lai trên máy đó (đúng như hành vi giỏ hàng thông thường trước khi
// đăng nhập), KHÔNG trộn với giỏ của bất kỳ tài khoản cụ thể nào.

const TIEN_TO_GIO_HANG = "aba_cart_v1";
const KHOA_CU = "aba_cart_v1"; // khoá cũ dùng chung (trước bản vá) — chỉ đọc 1 lần để di chuyển dữ liệu

function khoaCuaKhach(phien) {
  return phien?.user?.id ? `${TIEN_TO_GIO_HANG}:${phien.user.id}` : `${TIEN_TO_GIO_HANG}:guest`;
}

// Gọi 1 lần khi trang tải (không cần đợi session): nếu còn dữ liệu ở khoá cũ dùng chung, coi đó là
// giỏ của "khách vãng lai" — chỉ chuyển sang nếu giỏ guest hiện đang rỗng để không ghi đè mất dữ
// liệu ai đó đã lỡ thêm sau bản vá. Sau đó luôn xoá khoá cũ để không còn trang nào lỡ đọc/ghi nhầm.
// Nhờ vậy, tài khoản nhân viên/admin đăng nhập sau bản vá này sẽ thấy giỏ hàng của MÌNH rỗng, thay
// vì thấy giỏ hàng "ma" sót lại từ khách trước đó dùng chung máy.
export function chuyenGioHangCu() {
  try {
    const duLieuCuGoc = localStorage.getItem(KHOA_CU);
    if (!duLieuCuGoc) return;
    const khoaKhachVangLai = `${TIEN_TO_GIO_HANG}:guest`;
    const khachVangLaiGoc = localStorage.getItem(khoaKhachVangLai);
    if (!khachVangLaiGoc || khachVangLaiGoc === "{}") localStorage.setItem(khoaKhachVangLai, duLieuCuGoc);
    localStorage.removeItem(KHOA_CU);
  } catch (e) { /* bỏ qua, không chặn tải trang */ }
}

export function layGioHang(phien) {
  try { return JSON.parse(localStorage.getItem(khoaCuaKhach(phien)) || "{}"); } catch { return {}; }
}
export function luuGioHangTho(phien, gioHangKhach) {
  try { localStorage.setItem(khoaCuaKhach(phien), JSON.stringify(gioHangKhach)); } catch (e) { /* bỏ qua */ }
}
export function soLuongGioHang(phien) {
  return Object.values(layGioHang(phien)).reduce((s, i) => s + i.qty, 0);
}

// Hiển thị số lượng trên icon giỏ hàng ở header
function veSoGioHangTrenMenu(n) {
  const phanTu = document.getElementById("navCartBadge");
  if (!phanTu) return;
  phanTu.textContent = n > 0 ? (n > 99 ? "99+" : n) : "";
  phanTu.style.display = n > 0 ? "inline-flex" : "none";
}
export function capNhatSoGioHangTrenMenu(phien) { veSoGioHangTrenMenu(soLuongGioHang(phien)); }

// ===== CÁC THAO TÁC GIỎ HÀNG DÙNG CHUNG — mọi trang (danh mục, chi tiết, giỏ hàng, tài khoản) gọi vào đây =====
// 1 dòng trong giỏ: chỉ lưu các trường cần để hiển thị và tính tiền
export function taoDongGioHang(p, soLuong) {
  return { id: p.id, ma_san_pham: p.ma_san_pham, hang_san_xuat: p.hang_san_xuat ?? null,
           gia_le_vnd: p.gia_le_vnd ?? 0, so_luong_ton: p.so_luong_ton, qty: soLuong };
}

// Lưu giỏ + cập nhật số trên menu + đồng bộ lên server (chạy ngầm)
export function luuGioHang(phien, gioHangKhach) {
  luuGioHangTho(phien, gioHangKhach);
  capNhatSoGioHangTrenMenu(phien);
  dongBoGioHangLenMayChu(supabase, phien, gioHangKhach);
}

// Thêm sản phẩm vào giỏ (cộng dồn, không vượt tồn kho). Trả về số lượng mới của sản phẩm đó.
export function themVaoGioHang(phien, sanPham, soLuong) {
  soLuong = Math.max(1, Number(soLuong) || 1);
  const gioHangKhach = layGioHang(phien);
  const tran = sanPham.so_luong_ton ?? 999;
  const soMoi = Math.min(tran, (gioHangKhach[sanPham.id]?.qty || 0) + soLuong);
  gioHangKhach[sanPham.id] = taoDongGioHang(sanPham, soMoi);
  luuGioHang(phien, gioHangKhach);
  return soMoi;
}
