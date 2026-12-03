// Trang lien-he.html — chọn "Đơn đã giao": tải đơn của khách, ô tìm theo mã đơn, lấy sản phẩm thuộc đơn.
import { supabase, dinhDangTien } from "../../../js/dung-chung/core.js";
import { maDon } from "../../../js/dung-chung/nghiep-vu-don.js";

export const oChonDon = document.getElementById("cOrder");
export const khungChonDon = document.getElementById("cOrderWrap");
export const goiYChonDon = document.getElementById("cOrderHint");
export const oTimDon = document.getElementById("cOrderSearch");

let donDaThanhToan = [];

// ===== TẢI ĐƠN ĐÃ GIAO CỦA KHÁCH =====
export async function taiDonDaGiao(maKhach) {
  const { data: danhSachDon } = await supabase.from("don_hang")
    .select("id, ma_don, ngay_tao, tong_tien, trang_thai, chi_tiet_don_hang(id, san_pham(id, ma_san_pham, hang_san_xuat), so_luong)")
    .eq("khach_hang_id", maKhach)
    .in("trang_thai", ["completed", "partially_delivered"])
    .order("ngay_tao", { ascending: false })
    .limit(200);
  donDaThanhToan = danhSachDon || [];
}

// ===== ĐƠN ĐANG CHỌN VÀ SẢN PHẨM THUỘC ĐƠN =====
export function dinhDangDon(o) {
  const d = o.ngay_tao ? new Date(o.ngay_tao).toLocaleDateString("vi-VN") : "—";
  return `Đơn ${maDon(o)} · ${d} · ${dinhDangTien(Number(o.tong_tien || 0))}`;
}

export function timDonTheoId(id) {
  return donDaThanhToan.find(o => String(o.id) === String(id)) || null;
}

export function layDonDangChon() {
  return timDonTheoId(oChonDon?.value || "");
}

export function layMucHangDon(don) {
  return (don?.chi_tiet_don_hang || []).filter(mucHang => mucHang?.id && mucHang?.san_pham?.id);
}

export function laySanPhamDon(don) {
  const daThay = new Set();
  return layMucHangDon(don)
    .map(mucHang => mucHang.san_pham)
    .filter(p => p?.id && !daThay.has(String(p.id)) && daThay.add(String(p.id)));
}

// ===== Ô TÌM ĐƠN: chỉ tìm theo mã đơn =====
export function veLuaChonDon(truyVan) {
  if (!oChonDon) return;
  // bỏ ký tự thừa khi dán: "#12877D69", "Đơn 12877D69"...
  const q = truyVan.trim().replace(/^(đơn\s+)?#?/i, "").toUpperCase();
  const giuLai = oChonDon.value;
  const ketQua = q ? donDaThanhToan.filter(o => maDon(o).includes(q)) : donDaThanhToan;
  // luôn giữ đơn đang chọn trong danh sách để không bị mất lựa chọn khi gõ tìm tiếp
  const daChon = timDonTheoId(giuLai);
  const hienThi = daChon && !ketQua.includes(daChon) ? [daChon, ...ketQua] : ketQua;
  oChonDon.innerHTML = '<option value="">— Chọn đơn đã giao —</option>' +
    hienThi.map(o => `<option value="${o.id}">${dinhDangDon(o)}</option>`).join("");
  oChonDon.value = giuLai || "";
  if (q && goiYChonDon && !giuLai) {
    goiYChonDon.textContent = ketQua.length ? `Tìm thấy ${ketQua.length} đơn.` : "Không tìm thấy đơn nào khớp — kiểm tra lại mã đơn.";
  }
  return ketQua;
}

export function khoiTaoOTimDon() {
  oTimDon?.addEventListener("input", () => {
    const ketQua = veLuaChonDon(oTimDon.value);
    // dán đúng mã -> chỉ còn 1 đơn khớp -> tự chọn luôn
    if (ketQua && oTimDon.value.trim() && ketQua.length === 1 && oChonDon.value !== String(ketQua[0].id)) {
      oChonDon.value = ketQua[0].id;
      oChonDon.dispatchEvent(new Event("change"));
    }
  });
}
