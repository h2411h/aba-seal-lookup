// Trang lien-he.html — chọn "Sản phẩm liên quan": tải danh sách, ô tìm theo mã, danh sách chọn.
import { supabase, maHoaHtml } from "../../../js/dung-chung/core.js";

export const oChonSanPham = document.getElementById("cProduct");
export const khungChonSanPham = document.getElementById("cProductWrap");
export const goiYChonSanPham = document.getElementById("cProductHint");
const oTimSanPham = document.getElementById("cProductSearch");

let danhSachSanPhamHienTai = [];
let giuChoSanPham = "— Chọn sản phẩm —";

// ===== TẢI DANH SÁCH SẢN PHẨM =====
export async function taiDanhSachSanPham() {
  const { data: duLieuSanPham } = await supabase.from("san_pham").select("id, ma_san_pham, hang_san_xuat").eq("dang_hoat_dong", true).order("ma_san_pham").limit(1000);
  return duLieuSanPham || [];
}

// ===== Ô TÌM THEO MÃ + DANH SÁCH CHỌN (không biết mã vẫn tự chọn được) =====
function veLuaChonSanPham(danhSach) {
  const giuLai = oChonSanPham.value;
  oChonSanPham.innerHTML = `<option value="">${giuChoSanPham}</option>` + danhSach.map(p => {
    const hang = p.hang_san_xuat ? ` · ${maHoaHtml(p.hang_san_xuat)}` : "";
    return `<option value="${p.id}">${maHoaHtml(p.ma_san_pham) || "Sản phẩm"}${hang}</option>`;
  }).join("");
  oChonSanPham.value = giuLai;
}

export function dienLuaChonSanPham(danhSach, giuCho = "— Chọn sản phẩm —") {
  if (!oChonSanPham) return;
  danhSachSanPhamHienTai = danhSach;
  giuChoSanPham = giuCho;
  if (oTimSanPham) oTimSanPham.value = "";
  oChonSanPham.size = 0;
  oChonSanPham.value = "";
  veLuaChonSanPham(danhSach);
}

export function khoiTaoOTimSanPham() {
  // Gõ tới đâu danh sách lọc tới đó; khi đang gõ thì mở danh sách ra luôn (size=6) để thấy kết quả
  oTimSanPham?.addEventListener("input", () => {
    const q = oTimSanPham.value.trim().toLowerCase();
    const ketQua = danhSachSanPhamHienTai.filter(p => (p.ma_san_pham || "").toLowerCase().includes(q));
    veLuaChonSanPham(ketQua);
    oChonSanPham.size = q ? Math.min(ketQua.length + 1, 6) : 0;
  });
  // chọn xong thì thu danh sách lại như dropdown thường
  oChonSanPham?.addEventListener("change", () => { oChonSanPham.size = 0; });
}
