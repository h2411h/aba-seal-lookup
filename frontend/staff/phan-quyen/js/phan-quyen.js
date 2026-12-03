// Trang staff/phan-quyen.html.
import { batBuocNhanVien, hienThiThanhBenNhanVien, layHuyHieuThanhBen, ganDangXuat, hienThongBaoNhanh, nhanVaiTro, batDongBoThoiGianThuc } from "../../js/nhan-vien-chung.js";
import { maHoaHtml } from "../../../js/dung-chung/core.js";

// Dropdown đổi vai trò nhân viên chỉ có đúng 3 vai trò này (khớp ràng buộc ho_so_nhan_vien_vai_tro_check trong DB).
const CAC_VAI_TRO_NHAN_VIEN = ['admin', 'warehouse', 'sales'];

const phanTuGoc = document.getElementById("root");
let nguCanh = null;
let huyHieu = {};
let duLieuTrang = { danhSachNhanVien: [], danhSachYeuCau: [], timNhanVien: "", locVaiTro: "all" };

// Admin gốc (chủ hệ thống) nhận diện bằng cờ la_chu_he_thong trong DB — KHÔNG dựa vào tên hay vai trò admin.
// Chỉ có tối đa 1 dòng (DB có chỉ mục duy nhất). Dòng này hiển thị riêng, không nằm trong bảng nhân viên.
function timAdminGoc() { return duLieuTrang.danhSachNhanVien.find(s => s.la_chu_he_thong === true) || null; }

function nhanVienDaLoc() {
  let danhSach = duLieuTrang.danhSachNhanVien.filter(s => s.la_chu_he_thong !== true);
  const f = duLieuTrang.locVaiTro;
  if (f !== "all") danhSach = danhSach.filter(s => s.vai_tro === f);
  const q = duLieuTrang.timNhanVien.trim().toLowerCase();
  if (q) danhSach = danhSach.filter(s => (s.ho_ten || '').toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q) || (s.id || '').toLowerCase().includes(q));
  return danhSach;
}

async function taiNhanVien() {
  const { data: duLieu } = await nguCanh.supabase.from("ho_so_nhan_vien").select("*").order("ngay_tao");
  duLieuTrang.danhSachNhanVien = duLieu || [];
  const { data: cacYeuCau } = await nguCanh.supabase.from("yeu_cau_dang_ky_nhan_vien").select("*").order("ngay_tao", { ascending: false });
  duLieuTrang.danhSachYeuCau = cacYeuCau || [];
  hienThiTrang();
}

// Quy tắc: chỉ Quản trị viên vào được trang này; sửa được nhân viên khác NHƯNG không tự đổi vai trò của mình,
// và KHÔNG ai đụng được vào Admin gốc (đổi vai trò, cho nghỉ việc, xoá, đổi cờ).
// Trigger bao_ve_phan_quyen trong DB chặn đúng các luật này (kể cả khi gọi thẳng API), nên ở đây chỉ là ẩn/hiện nút cho gọn.
// Lớp màu theo vai trò (xem .pq-* trong css/nhan-vien.css) + khối "tên + chữ cái đầu"
function lopMau(s) { return { admin:'pq-quantri', warehouse:'pq-thukho', sales:'pq-kinhdoanh' }[s.vai_tro] || ''; }
function oTen(s) {
  return `<div class="pq-name"><div class="pq-avatar">${maHoaHtml((s.ho_ten || '?').trim().charAt(0).toUpperCase())}</div>
    <div>${maHoaHtml(s.ho_ten) || '(chưa cập nhật tên)'}<br><span class="pq-id">${maHoaHtml(s.email) || '(chưa có email)'}</span></div></div>`;
}

function laAdminGoc(id) { return duLieuTrang.danhSachNhanVien.some(s => s.id === id && s.la_chu_he_thong === true); }

function suaDuoc(s) { return s.id !== nguCanh.staff.id && s.la_chu_he_thong !== true; }

// Khối riêng cho Admin gốc: chỉ để xem, không có ô đổi vai trò hay nút nhân sự nào.
function khoiAdminGoc(s) {
  return `
  <div class="pq-chu-he-thong" id="khoiAdminGoc">
    ${oTen(s)}
    <div class="pq-chu-nhan">
      <span class="role-badge pq-chu-badge">👑 Admin gốc — Chủ hệ thống</span>
      <span class="pq-chu-ghi-chu">${s.id === nguCanh.staff.id ? '(Bạn) · ' : ''}Không thể đổi vai trò, cho nghỉ việc hay xoá.</span>
    </div>
  </div>`;
}

function hienThiTrang() {
  const adminGoc = timAdminGoc();
  const dsLoc = nhanVienDaLoc();
  const dangLam = dsLoc.filter(s => s.dang_lam_viec !== false);
  const daNghi = dsLoc.filter(s => s.dang_lam_viec === false);
  document.getElementById("staffSidebar").innerHTML = hienThiThanhBenNhanVien(nguCanh.staff, nguCanh.session, 'phan-quyen.html', huyHieu);
  document.getElementById("noiDungTrang").innerHTML = `
  <div class="toolbar"><h1 class="page-title" style="margin:0">Phân quyền vai trò (RBAC)</h1></div>

  ${adminGoc ? khoiAdminGoc(adminGoc) : ''}

  ${duLieuTrang.danhSachYeuCau.filter(r=>r.trang_thai==='pending').length > 0 ? `
  <h3 style="font-size:14px">🔔 Yêu cầu đăng ký nhân viên chờ duyệt (${duLieuTrang.danhSachYeuCau.filter(r=>r.trang_thai==='pending').length})</h3>
  <table style="margin-bottom:26px"><thead><tr><th>Họ tên</th><th>Email</th><th>Vị trí xin cấp</th><th>Ghi chú</th><th>Ngày gửi</th><th></th></tr></thead>
  <tbody>${duLieuTrang.danhSachYeuCau.filter(r=>r.trang_thai==='pending').map(r => `
    <tr>
      <td><b>${maHoaHtml(r.ho_ten) || '(chưa rõ)'}</b></td>
      <td>${maHoaHtml(r.email)}</td>
      <td><span class="role-badge">${nhanVaiTro(r.vai_tro_de_xuat)}</span></td>
      <td style="font-size:12.5px;color:var(--steel)">${maHoaHtml(r.ghi_chu) || '—'}</td>
      <td>${new Date(r.ngay_tao).toLocaleString("vi-VN")}</td>
      <td style="display:flex;gap:6px">
        <button class="btn small" data-approve="${r.id}">✓ Duyệt</button>
        <button class="btn small ghost" data-reject="${r.id}">✕ Từ chối</button>
      </td>
    </tr>
  `).join("")}</tbody></table>
  ` : ''}

  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:8px">
    <h3 style="font-size:14px;margin:0">Nhân viên đang làm việc (${dangLam.length})</h3>
    <div style="display:flex;gap:8px">
      <input id="qStaff" placeholder="🔍 Tìm theo tên hoặc email..." value="${duLieuTrang.timNhanVien}" style="width:200px"/>
      <select id="fRole" style="width:160px">
        <option value="all" ${duLieuTrang.locVaiTro==='all'?'selected':''}>Tất cả vai trò</option>
        ${CAC_VAI_TRO_NHAN_VIEN.map(r => `<option value="${r}" ${duLieuTrang.locVaiTro===r?'selected':''}>${nhanVaiTro(r)}</option>`).join("")}
      </select>
    </div>
  </div>
  <table class="pq-table"><thead><tr><th>Họ tên</th><th>Vai trò hiện tại</th><th>Đổi vai trò</th><th>Trạng thái</th></tr></thead>
  <tbody>${dangLam.map(s => `
    <tr>
      <td>${oTen(s)}</td>
      <td><span class="role-badge ${lopMau(s)}">${nhanVaiTro(s.vai_tro)}</span></td>
      <td>${!suaDuoc(s)
        ? `<span style="font-size:12.5px;color:var(--steel)">Không tự đổi vai trò của mình</span>`
        : `<select data-role-select="${s.id}">
        ${CAC_VAI_TRO_NHAN_VIEN.map(r => `<option value="${r}" ${s.vai_tro===r?'selected':''}>${nhanVaiTro(r)}</option>`).join("")}
      </select>`}</td>
      <td>${s.id === nguCanh.staff.id ? '<span style="font-size:12px;color:var(--steel)">(Bạn)</span>'
        : !suaDuoc(s) ? '<span style="font-size:12px;color:var(--steel)">—</span>'
        : `<button class="btn small ghost pq-nghi" data-active="${s.id}" data-value="false">Cho nghỉ việc</button>`}</td>
    </tr>
  `).join("") || `<tr><td colspan="4" class="empty">${duLieuTrang.timNhanVien || duLieuTrang.locVaiTro!=='all' ? 'Không tìm thấy nhân viên phù hợp' : 'Chưa có nhân viên nào'}</td></tr>`}</tbody></table>

  ${daNghi.length ? `
  <details class="pq-nghi-box" ${duLieuTrang.timNhanVien ? 'open' : ''}>
    <summary>Nhân viên đã nghỉ việc (${daNghi.length}) — bấm để xem</summary>
    <table style="margin-top:10px"><thead><tr><th>Họ tên</th><th>Vai trò trước khi nghỉ</th><th></th></tr></thead>
    <tbody>${daNghi.map(s => `
      <tr style="opacity:.7">
        <td>${oTen(s)}</td>
        <td><span class="role-badge ${lopMau(s)}">${nhanVaiTro(s.vai_tro)}</span></td>
        <td>${suaDuoc(s)
          ? `<button class="btn small ghost" data-active="${s.id}" data-value="true">Khôi phục</button>`
          : '<span style="font-size:12px;color:var(--steel)">—</span>'}</td>
      </tr>`).join("")}</tbody></table>
  </details>` : ''}
  <p style="font-size:12.5px;color:var(--steel);margin-top:14px">
    Nhân viên mới cần tự đăng ký (tick "Tôi là nhân viên ABA" ở trang <code>tai-khoan.html</code>),
    yêu cầu sẽ xuất hiện ở bảng phía trên để bạn Duyệt hoặc Từ chối. Chỉ khi Duyệt thì tài khoản đó
    mới có quyền truy cập khu vực nhân viên — trước đó tài khoản không có quyền gì đặc biệt.
  </p>
  `;
  document.getElementById("khuVucModal").innerHTML = "";
  ganDangXuat(nguCanh.supabase);

  const tuKhoaNhanVien = document.getElementById("qStaff");
  if (tuKhoaNhanVien) tuKhoaNhanVien.oninput = (e) => {
    duLieuTrang.timNhanVien = e.target.value;
    const viTriConTro = e.target.selectionStart;
    hienThiTrang();
    const phanTu = document.getElementById("qStaff");
    phanTu.focus();
    phanTu.setSelectionRange(viTriConTro, viTriConTro);
  };
  const locVaiTro = document.getElementById("fRole");
  if (locVaiTro) locVaiTro.onchange = (e) => { duLieuTrang.locVaiTro = e.target.value; hienThiTrang(); };

  document.querySelectorAll("[data-role-select]").forEach(phanTu => {
    phanTu.onchange = async () => {
      const id = phanTu.getAttribute("data-role-select");
      const vaiTroMoi = phanTu.value;
      if (!CAC_VAI_TRO_NHAN_VIEN.includes(vaiTroMoi)) { hienThongBaoNhanh("Vai trò không hợp lệ"); taiNhanVien(); return; }
      if (laAdminGoc(id)) { hienThongBaoNhanh("Không thể đổi vai trò của Admin gốc"); taiNhanVien(); return; }
      const { error: loi } = await nguCanh.supabase.from("ho_so_nhan_vien").update({ vai_tro: vaiTroMoi }).eq("id", id);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); taiNhanVien(); return; }
      hienThongBaoNhanh("Đã cập nhật vai trò");
      taiNhanVien();
    };
  });

  // Cho nghỉ việc / khôi phục: chỉ đổi cờ dang_lam_viec, KHÔNG xoá hồ sơ để giữ lịch sử
  // (các giao dịch kho, quy tắc chiết khấu... vẫn trỏ về nhân viên này).
  document.querySelectorAll("[data-active]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const id = phanTu.getAttribute("data-active");
      const conLam = phanTu.getAttribute("data-value") === "true";
      if (laAdminGoc(id)) { hienThongBaoNhanh("Không thể cho Admin gốc nghỉ việc"); return; }
      if (!conLam && !confirm("Cho nhân viên này nghỉ việc? Họ sẽ mất toàn bộ quyền nhân viên ngay lập tức (có thể khôi phục lại).")) return;
      const { error: loi } = await nguCanh.supabase.from("ho_so_nhan_vien").update({ dang_lam_viec: conLam }).eq("id", id);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh(conLam ? "Đã khôi phục nhân viên" : "Đã cho nhân viên nghỉ việc");
      taiNhanVien();
    };
  });

  document.querySelectorAll("[data-approve]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const id = phanTu.getAttribute("data-approve");
      const yeuCauXet = duLieuTrang.danhSachYeuCau.find(r => r.id === id);
      if (!yeuCauXet) return;
      const { error: loiChen } = await nguCanh.supabase.from("ho_so_nhan_vien").insert({ id: yeuCauXet.tai_khoan_id, ho_ten: yeuCauXet.ho_ten, vai_tro: yeuCauXet.vai_tro_de_xuat });
      if (loiChen) { hienThongBaoNhanh("Lỗi tạo tài khoản nhân viên: " + loiChen.message); return; }
      await nguCanh.supabase.from("yeu_cau_dang_ky_nhan_vien").update({ trang_thai: 'approved', nguoi_duyet: nguCanh.staff.id, ngay_duyet: new Date().toISOString() }).eq("id", id);
      hienThongBaoNhanh(`Đã duyệt — ${yeuCauXet.ho_ten} giờ là ${nhanVaiTro(yeuCauXet.vai_tro_de_xuat)}`);
      taiNhanVien();
    };
  });

  document.querySelectorAll("[data-reject]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const id = phanTu.getAttribute("data-reject");
      await nguCanh.supabase.from("yeu_cau_dang_ky_nhan_vien").update({ trang_thai: 'rejected', nguoi_duyet: nguCanh.staff.id, ngay_duyet: new Date().toISOString() }).eq("id", id);
      hienThongBaoNhanh("Đã từ chối yêu cầu");
      taiNhanVien();
    };
  });
}

(async () => {
  nguCanh = await batBuocNhanVien(phanTuGoc, { requireRole: ['admin'], activePage: "phan-quyen.html" });
  if (!nguCanh) return;
  huyHieu = await layHuyHieuThanhBen(nguCanh.supabase, nguCanh.staff);
  await taiNhanVien();
  // Yêu cầu đăng ký nhân viên mới hiện ngay. Hồ sơ nhân viên (ho_so_nhan_vien) không bật Realtime: thay đổi do Quản trị viên khác sẽ hiện khi quay lại tab sau >1 phút hoặc sau thao tác của chính bạn.
  batDongBoThoiGianThuc(nguCanh, huyHieu, { trang: "phan-quyen.html", bang: ["yeu_cau_dang_ky_nhan_vien"], lamMoi: taiNhanVien });
})();
