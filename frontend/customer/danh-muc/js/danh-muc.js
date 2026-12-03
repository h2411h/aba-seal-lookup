// Trang danh-muc.html.
import { supabase, daCauHinh, maHoaHtml, dinhDangTien, hienThongBaoNhanh, khopTuKhoaSanPham, docSoKichThuocTuKhoa, SAI_SO_KICH_THUOC_MM, urlAnhAnToan, COT_SAN_PHAM } from "../../../js/dung-chung/core.js";
import { chuyenGioHangCu, themVaoGioHang, capNhatSoGioHangTrenMenu } from "../../../js/dung-chung/gio-hang.js";
import { chuyenDenDangNhap } from "../../../js/dung-chung/ui-chung.js";
const phanTuGoc = document.getElementById("cat-root");

if (!daCauHinh) {
  phanTuGoc.innerHTML = `<div class="empty"><b>Chưa cấu hình.</b> Mở file <code>config.js</code>, điền SUPABASE_ANON_KEY thật rồi tải lại trang.</div>`;
} else {

chuyenGioHangCu();

let duLieuTrang = { danhSachSanPham: [], tuKhoa: "", hang_san_xuat: "all", dangTai: true, phien: null, trang: 1 };
const SO_SP_MOI_TRANG = 12; // lưới 4 cột → 12 sản phẩm = 3 hàng đầy, không bị lẻ hàng cuối

// Giỏ hàng: toàn bộ logic nằm ở js/dung-chung/gio-hang.js (mỗi tài khoản 1 giỏ riêng). Trang này chỉ gọi lại.
capNhatSoGioHangTrenMenu(duLieuTrang.phien);

const BIEU_TUONG = {
  oil_seal: `<svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="18" height="36" stroke="#2b5f8a" stroke-width="2.5"/><path d="M28 10 L58 22 L58 34 L28 46" stroke="#2b5f8a" stroke-width="2.5" stroke-linejoin="round"/><line x1="10" y1="28" x2="70" y2="28" stroke="#e2810f" stroke-width="1.5" stroke-dasharray="3 3"/></svg>`,
  packing: `<svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 12 L34 12 L46 24 L46 32 L34 44 L14 44 Z" stroke="#2b5f8a" stroke-width="2.5" stroke-linejoin="round"/><line x1="6" y1="28" x2="66" y2="28" stroke="#e2810f" stroke-width="1.5" stroke-dasharray="3 3"/></svg>`,
  default: `<svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="40" cy="28" r="20" stroke="#2b5f8a" stroke-width="2.5"/><circle cx="40" cy="28" r="8" stroke="#e2810f" stroke-width="2.5"/></svg>`
};

function nhanTonKho(soLuong) {
  if (soLuong <= 0) return `<span class="stock-badge out">Hết hàng</span>`;
  if (soLuong < 20) return `<span class="stock-badge low">Còn ${soLuong}</span>`;
  return `<span class="stock-badge ok">Còn ${soLuong}</span>`;
}

// Tìm kiếm dùng chung với Kho hàng và Sản phẩm (hàm khopTuKhoaSanPham trong js/dung-chung/core.js):
// tìm theo mã hàng, hãng hoặc kích thước (ví dụ 20x28x5).
function ketQuaLoc() {
  return duLieuTrang.danhSachSanPham.filter(p => {
    if (duLieuTrang.hang_san_xuat !== "all" && p.hang_san_xuat !== duLieuTrang.hang_san_xuat) return false;
    return khopTuKhoaSanPham(p, duLieuTrang.tuKhoa, [p.ma_san_pham, p.hang_san_xuat]);
  });
}

function hienThiTrang() {
  // [SỬA] Badge giỏ hàng trước đây chỉ tính 1 lần lúc script vừa chạy (trước khi biết ai đăng nhập,
  // nên đọc nhầm giỏ "khách" rỗng) và không cập nhật lại sau khi session load xong. Gọi lại ở đây —
  // đầu mỗi lần hienThiTrang() — để badge luôn khớp đúng giỏ hàng của tài khoản đang đăng nhập.
  capNhatSoGioHangTrenMenu(duLieuTrang.phien);
  if (duLieuTrang.dangTai) { phanTuGoc.innerHTML = `<div class="empty">Đang tải danh mục...</div>`; return; }
  const cacHang = ["all", ...new Set(duLieuTrang.danhSachSanPham.map(p => p.hang_san_xuat).filter(Boolean))];
  const tatCa = ketQuaLoc();                                   // toàn bộ sản phẩm sau khi lọc
  const tongTrang = Math.max(1, Math.ceil(tatCa.length / SO_SP_MOI_TRANG));
  if (duLieuTrang.trang > tongTrang) duLieuTrang.trang = tongTrang;       // lọc xong còn ít trang hơn thì lùi về
  const tu = (duLieuTrang.trang - 1) * SO_SP_MOI_TRANG;
  const danhSach = tatCa.slice(tu, tu + SO_SP_MOI_TRANG);         // chỉ 12 sản phẩm của trang hiện tại
  const soKichThuocTimKiem = docSoKichThuocTuKhoa(duLieuTrang.tuKhoa);   // [trong, ngoài, dày] khi người dùng gõ đủ 3 số
  const dangLocBangBaSo = soKichThuocTimKiem !== null && soKichThuocTimKiem.length === 3;
  phanTuGoc.innerHTML = `
    <div class="cat-toolbar">
      <input type="text" id="catSearch" placeholder="Tìm theo mã hàng, hãng hoặc kích thước (vd 20x28x5)..." value="${maHoaHtml(duLieuTrang.tuKhoa)}" />
      ${cacHang.map(b => `<div class="cat-chip ${duLieuTrang.hang_san_xuat===b?'active':''}" data-brand="${maHoaHtml(b)}">${b==='all'?'Tất cả hãng':maHoaHtml(b)}</div>`).join("")}
    </div>
    ${dangLocBangBaSo ? `<p style="font-size:11.5px;color:var(--steel);margin:-10px 0 16px">Đang lọc theo kích thước ⌀${soKichThuocTimKiem[0]} × ⌀${soKichThuocTimKiem[1]} × ${soKichThuocTimKiem[2]}mm (sai số ±${SAI_SO_KICH_THUOC_MM}mm)</p>` : ''}
    ${danhSach.length === 0 ? `<div class="empty"><span class="big">📭</span>Không có sản phẩm phù hợp bộ lọc</div>` : `
    <div class="cat-grid">
      ${danhSach.map(p => {
        const urlAnh = urlAnhAnToan(p.url_anh);   // chỉ nhận ảnh https hợp lệ, ngược lại hiện biểu tượng mặc định
        return `
        <div class="cat-card" style="position:relative">
          <div class="icon-frame">${urlAnh ? `<img src="${urlAnh}" alt="${maHoaHtml(p.ma_san_pham)}" style="width:100%;height:74px;object-fit:cover;border-radius:6px"/>` : (BIEU_TUONG[p.loai_san_pham?.nhom_san_pham] || BIEU_TUONG.default)}</div>
          <div><span class="code">${maHoaHtml(p.ma_san_pham)}</span><span class="brand-tag">${maHoaHtml(p.hang_san_xuat) ||'—'}</span></div>
          <div class="dims">⌀${p.duong_kinh_trong ?? '?'} × ⌀${p.duong_kinh_ngoai ?? '?'} × ${p.do_day ?? '?'}mm</div>
          ${maHoaHtml(p.ghi_chu) ? `<div style="font-size:11px;color:var(--steel);line-height:1.4">${maHoaHtml(p.ghi_chu.length > 70 ? p.ghi_chu.slice(0,70)+'…' : p.ghi_chu)}</div>` : ''}
          <div class="bottom"><span class="price">${dinhDangTien(Number(p.gia_le_vnd || 0))}</span>${nhanTonKho(p.so_luong_ton ?? 0)}</div>
          <div class="cat-card-actions">
            <a href="chi-tiet.html?code=${encodeURIComponent(p.ma_san_pham)}" class="btn ghost small">👁 Xem chi tiết</a>
            <button class="btn small cart-add-btn" title="Thêm vào giỏ, gom nhiều món rồi đặt 1 lần" data-cart-add='${JSON.stringify({id:p.id, ma_san_pham:p.ma_san_pham, hang_san_xuat:p.hang_san_xuat||null, gia_le_vnd:p.gia_le_vnd||0, so_luong_ton:p.so_luong_ton??0}).replace(/'/g,"&#39;")}' ${((p.so_luong_ton??0)<=0) ? 'disabled' : ''}>➕</button>
          </div>
        </div>`;
      }).join("")}
    </div>
    ${tongTrang > 1 ? `
    <div class="trans-pagination" style="margin-top:18px">
      <div class="trans-pagination-info">Hiển thị <b>${tu + 1}–${tu + danhSach.length}</b> / ${tatCa.length} sản phẩm</div>
      <div class="trans-pagination-buttons">
        <button class="btn ghost small" data-trang="${duLieuTrang.trang - 1}" ${duLieuTrang.trang === 1 ? 'disabled' : ''}>←</button>
        ${Array.from({ length: tongTrang }, (_, i) => `<button class="btn ghost small trans-page-btn ${duLieuTrang.trang === i + 1 ? 'active' : ''}" data-trang="${i + 1}">${i + 1}</button>`).join("")}
        <button class="btn ghost small" data-trang="${duLieuTrang.trang + 1}" ${duLieuTrang.trang === tongTrang ? 'disabled' : ''}>→</button>
      </div>
    </div>` : ''}`}
  `;
  document.getElementById("catSearch").oninput = (e) => {
    duLieuTrang.tuKhoa = e.target.value;
    duLieuTrang.trang = 1;
    const viTriConTro = e.target.selectionStart;
    hienThiTrang();
    const phanTu = document.getElementById("catSearch");
    phanTu.focus();
    phanTu.setSelectionRange(viTriConTro, viTriConTro);
  };
  document.querySelectorAll("[data-brand]").forEach(phanTu => { phanTu.onclick = () => { duLieuTrang.hang_san_xuat = phanTu.getAttribute("data-brand"); duLieuTrang.trang = 1; hienThiTrang(); }; });
  document.querySelectorAll("[data-trang]").forEach(nutBam => {
    nutBam.onclick = () => { duLieuTrang.trang = Number(nutBam.getAttribute("data-trang")); hienThiTrang(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  });
  document.querySelectorAll("[data-cart-add]").forEach(nutBam => {
    nutBam.onclick = () => {
      if (!duLieuTrang.phien) { chuyenDenDangNhap("danh-muc.html"); return; }
      let sanPham; try { sanPham = JSON.parse(nutBam.getAttribute("data-cart-add")); } catch { return; }
      const soLuongMoi = themVaoGioHang(duLieuTrang.phien, sanPham, 1);
      hienThongBaoNhanh(`🛒 Đã thêm ${sanPham.ma_san_pham} vào giỏ (số lượng: ${soLuongMoi}) — bấm "Giỏ hàng" trên thanh menu để xem`);
    };
  });
}

(async () => {
  const { data: duLieuPhien } = await supabase.auth.getSession();
  duLieuTrang.phien = duLieuPhien.session;
  supabase.auth.onAuthStateChange((_suKien, phien) => {
    const cungNguoiDung = (phien?.user?.id || null) === (duLieuTrang.phien?.user?.id || null);
    duLieuTrang.phien = phien;
    if (!cungNguoiDung) hienThiTrang(); // đăng nhập/đăng xuất mới vẽ lại; làm mới token thì bỏ qua
  });

  const { data: duLieu, error: loi } = await supabase.from("san_pham").select(COT_SAN_PHAM + ", loai_san_pham(nhom_san_pham)").eq("dang_hoat_dong", true)
    .order("thu_tu_hien_thi", { ascending: true }).order("ma_san_pham", { ascending: true });
  duLieuTrang.danhSachSanPham = loi ? [] : (duLieu || []);
  duLieuTrang.dangTai = false;
  hienThiTrang();
})();

// Bấm nút Back của trình duyệt sau khi đặt hàng ở giohang.html có thể khiến trang này được khôi
// phục từ bộ nhớ đệm (bfcache) thay vì tải lại — lúc đó số tồn kho hiển thị có thể đã cũ. Tải lại
// khi phát hiện trường hợp đó.
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});

}
