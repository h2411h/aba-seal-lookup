// Trang staff/kho.html — VẼ GIAO DIỆN: bảng lịch sử giao dịch, bộ lọc, và hàm hienThiTrang vẽ cả trang.
import { maHoaHtml } from "../../../js/dung-chung/core.js";
import { NGUONG_SAP_HET, canNhapThem } from "../../../js/dung-chung/gio-hang.js";
import { ganDangXuat, hienThiThanhBenNhanVien } from "../../js/nhan-vien-chung.js";
import { dungNhomGiaoDich, giaoDichDaLoc, nhanLoaiGiaoDich, nhanNgayGiaoDich, tonKhoDaLoc } from "./kho-data.js";
import { xuatLichSu, xuatTonKho } from "./kho-export.js";
import { dungHopGiaoDich, dungHopThemSanPham, ganSuKienHopThoai } from "./kho-modal.js";
import { dungHopNhapNhanh, ganSuKienNhapNhanh } from "./kho-nhap-nhanh.js";
import { coQuyenQuanLyKho, duLieuTrang, huyHieu, nguCanh } from "./kho-state.js";

// ===== LỊCH SỬ GIAO DỊCH KHO =====
// Bảng "Lịch sử giao dịch kho": nhóm theo ngày/tuần/tháng, phân trang, và sự kiện bộ lọc.

function hienThiPhanTrangGiaoDich(tong) {
  const tongSoTrang = Math.max(1, Math.ceil(tong / duLieuTrang.soDongGiaoDichMoiTrang));
  if (duLieuTrang.trangGiaoDich > tongSoTrang) duLieuTrang.trangGiaoDich = tongSoTrang;
  if (tongSoTrang <= 1) return `<div class="trans-pagination-info">${tong} giao dịch</div>`;

  const trang = duLieuTrang.trangGiaoDich;
  const viTriBatDau = (trang - 1) * duLieuTrang.soDongGiaoDichMoiTrang + 1;
  const to = Math.min(trang * duLieuTrang.soDongGiaoDichMoiTrang, tong);
  const cacNut = [];
  const trangThem = (n, nhan = n) => cacNut.push(`<button class="btn ghost small trans-page-btn ${n === trang ? 'active' : ''}" data-trans-page="${n}">${nhan}</button>`);

  if (trang > 1) trangThem(trang - 1, '←');
  const cacTrang = new Set([1, tongSoTrang, trang - 1, trang, trang + 1]);
  const daSapXep = [...cacTrang].filter(n => n >= 1 && n <= tongSoTrang).sort((a,b) => a-b);
  let giaTriCuoi = 0;
  for (const n of daSapXep) {
    if (giaTriCuoi && n - giaTriCuoi > 1) cacNut.push(`<span class="trans-page-dots">…</span>`);
    trangThem(n);
    giaTriCuoi = n;
  }
  if (trang < tongSoTrang) trangThem(trang + 1, '→');

  return `<div class="trans-pagination">
    <div class="trans-pagination-info">Hiển thị <b>${viTriBatDau}–${to}</b> / ${tong} giao dịch</div>
    <div class="trans-pagination-buttons">${cacNut.join('')}</div>
  </div>`;
}

function hienThiNhomGiaoDich() {
  const danhSach = giaoDichDaLoc();
  if (danhSach.length === 0) {
    return `<table><tbody><tr><td class="empty">${duLieuTrang.timGiaoDich || duLieuTrang.locLoaiGiaoDich!=='all' || duLieuTrang.locKhoGiaoDich!=='all' || duLieuTrang.cheDoNgayGiaoDich!=='all' ? 'Không tìm thấy giao dịch phù hợp' : 'Chưa có giao dịch nào'}</td></tr></tbody></table>`;
  }

  const tongSoTrang = Math.max(1, Math.ceil(danhSach.length / duLieuTrang.soDongGiaoDichMoiTrang));
  if (duLieuTrang.trangGiaoDich > tongSoTrang) duLieuTrang.trangGiaoDich = tongSoTrang;
  const batDau = (duLieuTrang.trangGiaoDich - 1) * duLieuTrang.soDongGiaoDichMoiTrang;
  const danhSachTrang = danhSach.slice(batDau, batDau + duLieuTrang.soDongGiaoDichMoiTrang);
  const cacNhom = dungNhomGiaoDich(danhSachTrang);
  duLieuTrang.transGroupsCache = new Map(cacNhom.map(g => [g.key, g]));

  return `${cacNhom.map(g => `
    <div class="order-group">
      ${g.label ? `<div class="group-header"><span>${g.label}</span><span class="group-meta">${g.items.length} giao dịch</span></div>` : ''}
      <table><thead><tr><th>Thời gian</th><th>Số phiếu</th><th>Loại</th><th>Sản phẩm</th><th>Kho</th><th>Số lượng</th><th>Đơn giá vốn</th><th>Thành tiền</th><th>Ghi chú</th></tr></thead>
      <tbody>${g.items.map(t => `<tr>
        <td>${new Date(t.ngay_tao).toLocaleString("vi-VN")}</td>
        <td>${maHoaHtml(t.so_phieu) || '—'}</td>
        <td>${nhanLoaiGiaoDich(t.loai_giao_dich)}</td>
        <td>${maHoaHtml(t.san_pham?.ma_san_pham) || '—'}</td>
        <td>${maHoaHtml(t.kho?.ten) || '—'}</td>
        <td>${t.so_luong}</td>
        <td>${t.don_gia_von != null ? Number(t.don_gia_von).toLocaleString("vi-VN")+'₫/sp' : '—'}</td>
        <td>${t.don_gia_von != null ? Number(t.don_gia_von * t.so_luong).toLocaleString("vi-VN")+'₫' : '—'}</td>
        <td>${maHoaHtml(t.ghi_chu_tham_chieu) || '—'}</td>
      </tr>`).join("")}</tbody></table>
    </div>`).join("")}
    ${hienThiPhanTrangGiaoDich(danhSach.length)}`;
}

// Gắn sự kiện cho bộ lọc, tìm kiếm và phân trang lịch sử giao dịch (tách ra từ hienThiTrang).
function ganSuKienLoc() {
  document.getElementById("qStock").oninput = (e) => {
    duLieuTrang.timTonKho = e.target.value;
    const viTriConTro = e.target.selectionStart;
    hienThiTrang();
    const phanTu = document.getElementById("qStock");
    phanTu.focus();
    phanTu.setSelectionRange(viTriConTro, viTriConTro);
  };

  document.getElementById("qTrans").oninput = (e) => {
    duLieuTrang.timGiaoDich = e.target.value;
    duLieuTrang.trangGiaoDich = 1;
    const viTriConTro = e.target.selectionStart;
    hienThiTrang();
    const phanTu = document.getElementById("qTrans");
    phanTu.focus();
    phanTu.setSelectionRange(viTriConTro, viTriConTro);
  };
  document.getElementById("fTransType").onchange = (e) => { duLieuTrang.locLoaiGiaoDich = e.target.value; duLieuTrang.trangGiaoDich = 1; hienThiTrang(); };
  document.getElementById("fTransWarehouse").onchange = (e) => { duLieuTrang.locKhoGiaoDich = e.target.value; duLieuTrang.trangGiaoDich = 1; hienThiTrang(); };
  document.getElementById("fTransDateMode").onchange = (e) => { duLieuTrang.cheDoNgayGiaoDich = e.target.value; duLieuTrang.trangGiaoDich = 1; hienThiTrang(); };
  // Các ô ngày là <input type="date"> mặc định: .value luôn là "yyyy-mm-dd" (hoặc "" khi chưa chọn).
  const locNgayGiaoDich = document.getElementById("fTransDay");
  if (locNgayGiaoDich) locNgayGiaoDich.onchange = (e) => {
    if (e.target.value) { duLieuTrang.ngayGiaoDich = e.target.value; duLieuTrang.trangGiaoDich = 1; hienThiTrang(); }
  };
  const locThangGiaoDich = document.getElementById("fTransMonth");
  if (locThangGiaoDich) locThangGiaoDich.onchange = (e) => { duLieuTrang.thangGiaoDich = e.target.value; duLieuTrang.trangGiaoDich = 1; hienThiTrang(); };
  const locGiaoDichTu = document.getElementById("fTransFrom");
  if (locGiaoDichTu) locGiaoDichTu.onchange = (e) => {
    if (e.target.value) { duLieuTrang.giaoDichTuNgay = e.target.value; duLieuTrang.trangGiaoDich = 1; hienThiTrang(); }
  };
  const locGiaoDichDen = document.getElementById("fTransTo");
  if (locGiaoDichDen) locGiaoDichDen.onchange = (e) => {
    if (e.target.value) { duLieuTrang.giaoDichDenNgay = e.target.value; duLieuTrang.trangGiaoDich = 1; hienThiTrang(); }
  };

  document.getElementById("btnResetTransFilter").onclick = () => {
    const homNay = new Date().toISOString().slice(0, 10);
    duLieuTrang.timGiaoDich = "";
    duLieuTrang.locLoaiGiaoDich = "all";
    duLieuTrang.locKhoGiaoDich = "all";
    duLieuTrang.cheDoNgayGiaoDich = "all";
    duLieuTrang.ngayGiaoDich = homNay;
    duLieuTrang.thangGiaoDich = homNay.slice(0, 7);
    duLieuTrang.giaoDichTuNgay = homNay;
    duLieuTrang.giaoDichDenNgay = homNay;
    duLieuTrang.trangGiaoDich = 1;
    hienThiTrang();
  };

  document.querySelectorAll("[data-trans-page]").forEach(nutBam => {
    nutBam.onclick = () => {
      duLieuTrang.trangGiaoDich = Number(nutBam.dataset.transPage);
      hienThiTrang();
    };
  });

}

// ===== VẼ TRANG =====
// Khung trang (tiêu đề, thanh điều hướng, các ô tìm kiếm, nút xuất Excel...) nằm sẵn trong staff/kho.html.
// Hàm này chỉ điền những phần thay đổi theo dữ liệu / quyền / bộ lọc.
export function hienThiTrang() {
  const danhSachTonKho = tonKhoDaLoc();
  const tongTonKho = duLieuTrang.tonKhoTheoKho.reduce((tongCong, mucHang) => tongCong + Number(mucHang.so_luong || 0), 0);
  const cacGiaoDichDaLoc = giaoDichDaLoc();
  const tonKhoThap = danhSachTonKho.filter(mucHang => canNhapThem(mucHang.so_luong)).length;
  const dat = (id) => document.getElementById(id);

  dat("staffSidebar").innerHTML = hienThiThanhBenNhanVien(nguCanh.staff, nguCanh.session, 'kho.html', huyHieu);
  dat("noiDungTrang").removeAttribute("style"); // khung được ẩn trong HTML cho tới lần vẽ đầu tiên

  // --- Nút thao tác (chỉ Kho / Admin) ---
  dat("khuNutHanhDong").innerHTML = coQuyenQuanLyKho() ? `<div class="kho-hero-actions">
      <button class="btn ghost" id="btnAddProduct">+ Thêm sản phẩm</button>
      <button class="btn ghost" id="btnNhapNhanh">+ Nhập kho nhiều mã</button>
      <button class="btn" id="btnNewTrans">− Xuất kho (không bán)</button>
    </div>` : '';

  // --- 01. Kho vật lý và 4 thẻ thống kê ---
  dat("bangKho").innerHTML = duLieuTrang.danhSachKho.map(w => `<tr>
          <td><strong>${maHoaHtml(w.ten)}</strong></td><td>${maHoaHtml(w.dia_chi) || '—'}</td>
          <td><span class="kho-status ${w.dang_hoat_dong ? 'is-active' : 'is-off'}"><i></i>${w.dang_hoat_dong ? 'Hoạt động' : 'Ngừng hoạt động'}</span></td>
        </tr>`).join("") || `<tr><td colspan="3" class="empty">Chưa có kho nào</td></tr>`;
  dat("khuThongKe").innerHTML = `
    <div class="kho-stat"><span class="kho-stat-label">Kho đang quản lý</span><strong>${duLieuTrang.danhSachKho.length}</strong><small>kho vật lý</small></div>
    <div class="kho-stat"><span class="kho-stat-label">Mặt hàng trong kho</span><strong>${duLieuTrang.tonKhoTheoKho.length}</strong><small>dòng tồn kho</small></div>
    <div class="kho-stat"><span class="kho-stat-label">Tổng số lượng</span><strong>${tongTonKho.toLocaleString('vi-VN')}</strong><small>sản phẩm khả dụng</small></div>
    <div class="kho-stat ${tonKhoThap ? 'warning' : ''}"><span class="kho-stat-label">Sắp hết hàng</span><strong>${tonKhoThap}</strong><small>${tonKhoThap ? `dòng còn dưới ${NGUONG_SAP_HET}` : 'không có cảnh báo'}</small></div>
  `;

  // --- 02. Tồn kho ---
  dat("moTaTonKho").textContent = `${danhSachTonKho.length} dòng đang hiển thị / ${duLieuTrang.tonKhoTheoKho.length} dòng tồn kho.`;
  dat("qStock").value = duLieuTrang.timTonKho;
  dat("dauBangTonKho").innerHTML = `<tr><th>Sản phẩm</th><th>Kho</th><th>Số lượng</th>${coQuyenQuanLyKho() ? '<th>Giá vốn BQ</th>' : ''}<th>Giá bán</th>${coQuyenQuanLyKho() ? '<th></th>' : ''}</tr>`;
  dat("bangTonKho").innerHTML = danhSachTonKho.map(s => `<tr>
          <td><strong>${maHoaHtml(s.san_pham?.ma_san_pham) || '—'}</strong> ${s.san_pham?.hang_san_xuat ? `<span class="role-badge">${maHoaHtml(s.san_pham.hang_san_xuat)}</span>` : ''}</td>
          <td>${maHoaHtml(s.kho?.ten) || '—'}</td>
          <td><strong class="stock-number ${Number(s.so_luong || 0) <= 10 ? 'low' : ''}">${Number(s.so_luong || 0).toLocaleString('vi-VN')}</strong></td>
          ${coQuyenQuanLyKho() ? `<td>${duLieuTrang.giaVon[s.san_pham_id] != null ? Number(duLieuTrang.giaVon[s.san_pham_id]).toLocaleString('vi-VN')+'₫' : `<span class="stock-warning">⚠ Chưa có giá</span>`}</td>` : ''}
          <td>${coQuyenQuanLyKho() ? `<div class="price-edit"><input type="number" data-price="${s.san_pham_id}" value="${s.san_pham?.gia_le_vnd ?? 0}" /><button class="btn small" data-save-price="${s.san_pham_id}">Lưu</button></div>` : (s.san_pham?.gia_le_vnd != null ? Number(s.san_pham.gia_le_vnd).toLocaleString('vi-VN')+'₫' : '—')}</td>
          ${coQuyenQuanLyKho() ? `<td><button class="btn ghost small" data-edit-sp="${s.san_pham_id}">Sửa</button></td>` : ''}
        </tr>`).join("") || `<tr><td colspan="6" class="empty">${duLieuTrang.timTonKho ? 'Không tìm thấy sản phẩm phù hợp' : 'Chưa có dữ liệu tồn kho'}</td></tr>`;
  dat("ghiChuTonKho").innerHTML = `
    ${!coQuyenQuanLyKho() ? '<div class="kho-note">🔒 Giá vốn là dữ liệu nội bộ, chỉ Kho và Quản trị viên được xem.</div>' : ''}
    ${coQuyenQuanLyKho() && danhSachTonKho.some(s => duLieuTrang.giaVon[s.san_pham_id] == null) ? `<div class="kho-note warning">⚠ ${danhSachTonKho.filter(s=>duLieuTrang.giaVon[s.san_pham_id]==null).length} sản phẩm chưa có giá vốn bình quân. Hãy ghi một giao dịch Nhập kho có giá nhập để bổ sung.</div>` : ''}
  `;

  // --- 03. Lịch sử giao dịch ---
  dat("moTaLichSu").textContent = `${cacGiaoDichDaLoc.length} giao dịch phù hợp với bộ lọc hiện tại.`;
  dat("qTrans").value = duLieuTrang.timGiaoDich;
  dat("fTransType").value = duLieuTrang.locLoaiGiaoDich;
  dat("fTransWarehouse").innerHTML = `<option value="all">Tất cả kho</option>${duLieuTrang.danhSachKho.map(w => `<option value="${w.id}" ${duLieuTrang.locKhoGiaoDich===w.id?'selected':''}>${maHoaHtml(w.ten)}</option>`).join("")}`;
  dat("fTransDateMode").value = duLieuTrang.cheDoNgayGiaoDich;
  dat("khuLocNgay").innerHTML = `
        ${duLieuTrang.cheDoNgayGiaoDich === "day" ? `<input type="date" id="fTransDay" value="${duLieuTrang.ngayGiaoDich}" title="Ngày"/>` : ''}
        ${duLieuTrang.cheDoNgayGiaoDich === "month" ? `<input id="fTransMonth" type="month" value="${duLieuTrang.thangGiaoDich}" title="Tháng"/>` : ''}
        ${duLieuTrang.cheDoNgayGiaoDich === "range" ? `<input type="date" id="fTransFrom" value="${duLieuTrang.giaoDichTuNgay}" title="Từ ngày"/><input type="date" id="fTransTo" value="${duLieuTrang.giaoDichDenNgay}" title="Đến ngày"/>` : ''}
  `;
  dat("tomTatLoc").innerHTML = duLieuTrang.cheDoNgayGiaoDich !== 'all' ? `<div class="kho-filter-summary">🗓 Đang lọc: <strong>${nhanNgayGiaoDich()}</strong></div>` : '';
  dat("khuLichSu").innerHTML = hienThiNhomGiaoDich();

  // --- Hộp thoại ---
  dat("khuVucModal").replaceChildren();   // đóng hết, rồi dựng lại hộp nào đang mở
  if (duLieuTrang.hienHopGiaoDich) dat("khuVucModal").append(dungHopGiaoDich());
  if (duLieuTrang.hienHopThemSanPham) dat("khuVucModal").append(dungHopThemSanPham());
  if (duLieuTrang.hienNhapNhanh) dat("khuVucModal").append(dungHopNhapNhanh());
  ganDangXuat(nguCanh.supabase);

  ganSuKienLoc();
  dat("btnExportStock").onclick = xuatTonKho;
  dat("btnExportTrans").onclick = xuatLichSu;
  ganSuKienNhapNhanh();
  ganSuKienHopThoai();
}
