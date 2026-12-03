// nhan-vien-chung.js — dùng chung cho trang nhân viên: kiểm tra quyền, menu trái, xuất Excel, và đồng bộ thời gian thực.
import { daCauHinh, maHoaHtml, supabase, hienThongBaoNhanh } from "../../js/dung-chung/core.js";
import { NGUONG_SAP_HET } from "../../js/dung-chung/gio-hang.js";

// Các trang nhân viên lấy hàm toast từ file này (giữ nguyên cách import như trước).
export { hienThongBaoNhanh };

// ===== DÙNG CHUNG CHO MỌI TRANG NHÂN VIÊN =====
// ============================================================
// nhan-vien-chung.js — Dùng chung cho mọi trang chức năng nhân viên
// Xử lý: kiểm tra đăng nhập, kiểm tra quyền, sidebar điều hướng.
// Khu vực nhân viên KHÔNG có header công khai: mọi điều hướng nằm ở sidebar bên trái.
// ============================================================

function layKetNoiSupabase() {
  if (!daCauHinh) {
    document.getElementById("root").innerHTML = `<div class="denied"><b>Chưa cấu hình config.js</b></div>`;
    throw new Error("config chưa sẵn sàng");
  }
  return supabase;
}

// Kiểm tra đăng nhập + có trong ho_so_nhan_vien không.
// Trả về {supabase, session, staff} nếu hợp lệ, hoặc tự hienThiTrang màn hình chặn và trả về null.
export async function batBuocNhanVien(goc, cacLuaChon = {}) {
  const supabase = layKetNoiSupabase();
  const { data: { session: phien } } = await supabase.auth.getSession();

  if (!phien) { // Chưa đăng nhập: về trang Tài khoản (nơi đăng nhập DUY NHẤT; nhân viên đăng nhập xong sẽ tự được chuyển lại khu vực nhân viên)
    window.location.replace("../customer/tai-khoan.html");
    return null;
  }

  const { data: nhanVien } = await supabase.from("ho_so_nhan_vien").select("*").eq("id", phien.user.id).single();
  if (!nhanVien) {
    goc.innerHTML = `<div class="denied">
      <h2>Không có quyền truy cập</h2>
      <p>Tài khoản ${maHoaHtml(phien.user.email)} là tài khoản khách hàng, chưa được cấp quyền nhân viên
      trong hệ thống. Liên hệ Quản trị viên để được thêm vào bảng <code>ho_so_nhan_vien</code>.</p>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:14px">
        <a href="../customer/tai-khoan.html" class="btn ghost">Về trang Tài khoản</a>
        <button class="btn ghost" id="doLogout">Đăng xuất</button>
      </div>
    </div>`;
    document.getElementById("doLogout").onclick = async () => { await supabase.auth.signOut(); window.location.reload(); };
    return null;
  }

  // Nhân viên đã nghỉ việc: giữ hồ sơ (để lưu lịch sử) nhưng chặn vào khu vực nhân viên.
  // So sánh === false để vẫn chạy bình thường khi cột dang_lam_viec chưa có / còn NULL.
  if (nhanVien.dang_lam_viec === false) {
    goc.innerHTML = `<div class="denied">
      <h2>Tài khoản nhân viên đã bị vô hiệu hóa</h2>
      <p>Tài khoản ${maHoaHtml(phien.user.email)} không còn quyền truy cập khu vực nhân viên. Liên hệ Quản trị viên nếu cần khôi phục.</p>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:14px">
        <a href="../customer/tai-khoan.html" class="btn ghost">Về trang Tài khoản</a>
        <button class="btn ghost" id="doLogout">Đăng xuất</button>
      </div>
    </div>`;
    document.getElementById("doLogout").onclick = async () => { await supabase.auth.signOut(); window.location.reload(); };
    return null;
  }

  if (cacLuaChon.requireRole && !cacLuaChon.requireRole.includes(nhanVien.vai_tro)) {
    goc.innerHTML = `<div class="denied">
      <h2>Không đủ quyền</h2>
      <p>Vai trò <b>${nhanVaiTro(nhanVien.vai_tro)}</b> của bạn không được phép truy cập trang này.</p>
      <a href="dashboard.html" class="btn ghost" style="margin-top:10px">Về Trang chủ nhân viên</a>
    </div>`;
    return null;
  }

  return { supabase, session: phien, staff: nhanVien };
}

export function nhanVaiTro(r) {
  return { sales: 'Kinh doanh', warehouse: 'Thủ kho', admin: 'Quản trị viên' }[r] || r;
}

// 3 vai trò duy nhất: admin (Quản trị viên) / warehouse (Thủ kho) / sales (Kinh doanh).
// Mỗi nhân viên có đúng 1 giá trị ở cột ho_so_nhan_vien.vai_tro — không còn cấp bậc phụ nào khác.

// Đếm số việc đang chờ xử lý để hiện badge trên sidebar — gọi 1 lần khi tải trang
export async function layHuyHieuThanhBen(supabase, nhanVien) {
  const vaiTro = nhanVien.vai_tro;
  const cacHuyHieu = {};
  const cacViecCanLam = [];
  if (['sales', 'warehouse', 'admin'].includes(vaiTro)) {
    cacViecCanLam.push(supabase.from("don_hang").select("id", { count: "exact", head: true }).eq("trang_thai", "pending")
      .then(({ count: soLuongDem }) => { cacHuyHieu['don-hang.html'] = soLuongDem || 0; }));
    cacViecCanLam.push(Promise.all([
      supabase.from("yeu_cau_tra_hang").select("id", { count: "exact", head: true }).in("trang_thai", ["pending", "approved"]),
      supabase.from("hang_cho_ve_kho").select("id", { count: "exact", head: true }).eq("trang_thai", "pending"),
    ]).then(([a, b]) => { cacHuyHieu['tra-hang'] = (a.count || 0) + (b.count || 0); }));
    cacViecCanLam.push(supabase.from("yeu_cau_bao_gia").select("id", { count: "exact", head: true }).eq("trang_thai", "new")
      .then(({ count: soLuongDem }) => { cacHuyHieu['bao-gia.html'] = soLuongDem || 0; }));
    cacViecCanLam.push(supabase.from("yeu_cau_bao_gia")
      .select("id, tin_nhan_cuoi_luc, nhan_vien_doc_luc")
      .eq("tin_nhan_cuoi_boi", "customer")
      .then(({ data: duLieu, error: loi }) => {
        if (loi) { console.warn("Không tải được thông báo phản hồi khách:", loi.message); cacHuyHieu['customer-replies'] = 0; return; }
        cacHuyHieu['customer-replies'] = (duLieu || []).filter(q =>
          !q.nhan_vien_doc_luc || (q.tin_nhan_cuoi_luc && new Date(q.tin_nhan_cuoi_luc) > new Date(q.nhan_vien_doc_luc))
        ).length;
      }));
  }
  if (['warehouse', 'admin'].includes(vaiTro)) { // Sắp hết hàng: đếm số dòng tồn kho dưới ngưỡng NGUONG_SAP_HET (khớp danh sách ở thong-bao.html)
    cacViecCanLam.push(supabase.from("ton_kho").select("so_luong", { count: "exact", head: true }).lt("so_luong", NGUONG_SAP_HET)
      .then(({ count: soLuongDem, error: loi }) => {
        if (loi) { console.warn("Không đếm được hàng sắp hết:", loi.message); cacHuyHieu['kho.html'] = 0; return; }
        cacHuyHieu['kho.html'] = soLuongDem || 0;
      }));
  }
  if (vaiTro === 'admin') { // chỉ Quản trị viên duyệt nhân viên mới
    cacViecCanLam.push(supabase.from("yeu_cau_dang_ky_nhan_vien").select("id", { count: "exact", head: true }).eq("trang_thai", "pending")
      .then(({ count: soLuongDem }) => { cacHuyHieu['phan-quyen.html'] = soLuongDem || 0; }));
  }
  await Promise.all(cacViecCanLam);
  return cacHuyHieu;
}

// Sidebar điều hướng dùng chung — mỗi trang là 1 file riêng (không phải tab JS).
// Gồm 4 phần từ trên xuống: logo · thẻ người dùng · menu · nút đăng xuất.
export function hienThiThanhBenNhanVien(nhanVien, phien, trangDangMo, cacHuyHieu = {}) {
  const vaiTro = nhanVien.vai_tro;
  const danhSachMucHang = [
    { href: 'dashboard.html', label: '🏠 Trang chủ', roles: ['sales', 'warehouse', 'admin'] },
    { href: 'thong-bao.html', label: '🔔 Thông báo', roles: ['sales', 'warehouse', 'admin'] },
    { href: 'don-hang.html', label: '🛒 Đơn hàng', roles: ['sales', 'admin'] },
    { href: 'khach-hang.html', label: '👥 Khách hàng', roles: ['sales', 'admin'] },
    { href: 'san-pham.html', label: '🏷️ Sản phẩm', roles: ['sales', 'warehouse', 'admin'] },
    { href: 'kho.html', label: '📦 Kho hàng', roles: ['warehouse', 'admin'] },
    { href: 'han-luu-kho.html', label: '⏳ Hạn lưu kho', roles: ['warehouse', 'admin'] },
    { href: 'bao-gia.html', label: '📋 Yêu cầu khách hàng', roles: ['sales', 'warehouse', 'admin'] },
    { href: 'chiet-khau.html', label: '📉 Chiết khấu số lượng', roles: ['sales', 'warehouse', 'admin'] },
    { href: 'phan-quyen.html', label: '🔐 Phân quyền', roles: ['admin'] },
  ].filter(i => i.roles.includes(vaiTro));

  // Số đỏ cạnh mỗi mục = số việc đang chờ xử lý (xem layHuyHieuThanhBen)
  const tongViecCho = Object.values(cacHuyHieu).reduce((t, n) => t + (n || 0), 0);
  function soDo(duongLienKet) {
    if (duongLienKet === 'thong-bao.html') return tongViecCho;
    if (duongLienKet === 'bao-gia.html') return (cacHuyHieu[duongLienKet] || 0) + (cacHuyHieu['customer-replies'] || 0);
    if (duongLienKet === 'don-hang.html') return (cacHuyHieu[duongLienKet] || 0) + (cacHuyHieu['tra-hang'] || 0);
    return cacHuyHieu[duongLienKet] || 0;
  }

  const ten = nhanVien.ho_ten || phien.user.email;
  return `
    <aside class="admin-sidebar">
      <div class="sb-brand">
        <svg viewBox="0 0 30 30" width="26" height="26" fill="none" stroke="#e2810f" stroke-width="3" stroke-linejoin="round"><rect x="4" y="4" width="10" height="22"/><path d="M14 4 L26 12 L26 18 L14 26"/></svg>
        <div><b>ABA TECHNICAL</b><small>Khu vực nhân viên</small></div>
      </div>
      <div class="sb-user">
        <span class="sb-avatar">${ten.trim().charAt(0).toUpperCase()}</span>
        <div><b>${ten}</b><small>${nhanVaiTro(vaiTro)}</small></div>
      </div>
      <nav class="sb-nav">
        ${danhSachMucHang.map(i => {
          const n = soDo(i.href);
          return `<a class="nav-item ${trangDangMo === i.href ? 'active' : ''}" href="${i.href}">${i.label}${n > 0 ? `<span class="nav-badge">${n > 99 ? '99+' : n}</span>` : ''}</a>`;
        }).join("")}
      </nav>
      <button class="nav-item sb-logout" id="doLogoutSidebar">← Đăng xuất</button>
    </aside>`;
}

export function ganDangXuat(supabase) {
  const phanTu = document.getElementById("doLogoutSidebar");
  if (phanTu) phanTu.onclick = async () => { await supabase.auth.signOut(); window.location.href = "../customer/tai-khoan.html"; };
}

// ===== Excel helpers (cần thẻ <script src=".../xlsx.full.min.js"></script> trong trang gọi) =====

// ===== ĐỒNG BỘ DỮ LIỆU THỜI GIAN THỰC DÙNG CHUNG CHO MỌI TRANG NHÂN VIÊN =====
// Trước đây mỗi trang chỉ tải dữ liệu 1 lần lúc mở (và số đỏ trên thanh bên chỉ đếm 1 lần) nên mọi thay đổi do khách
// hoặc nhân viên khác gây ra đều phải Ctrl+R mới thấy. Hàm này là MỘT cơ chế duy nhất cho cả khu vực nhân viên:
//   • mỗi trang có đúng 1 kênh Supabase Realtime, nghe các bảng trang cần + các bảng tạo số đỏ thanh bên;
//   • gộp nhiều sự kiện sát nhau thành 1 lần tải lại (1 đơn mới sinh nhiều sự kiện: INSERT + UPDATE mỗi dòng hàng);
//   • tải lại bằng chính hàm tải sẵn có của trang (lamMoi) nên giữ nguyên bộ lọc/tìm kiếm/trang/mục đang mở (đang nằm trong state trang);
//   • không vẽ lại khi người dùng đang thao tác (hộp thoại đang mở, đang gõ, form dở dang) — chờ xong mới vẽ; chữ đã gõ dở,
//     ô đang focus và vị trí cuộn được giữ lại;
//   • mỗi lần kênh vào SUBSCRIBED (lần đầu hoặc tự nối lại sau khi mất mạng) tải bù 1 lần vì Realtime không gửi bù sự kiện đã lỡ;
//   • quay lại tab: kênh chưa nối thì tải bù; ẩn tab quá lâu cũng tải bù 1 lần (đủ cho các bảng không bật Realtime, vd. san_pham).
// Điều kiện ở DB: bảng phải nằm trong publication supabase_realtime (docs/bat-dong-bo-thoi-gian-thuc.sql). Realtime vẫn lọc theo RLS.
const DO_TRE_LAM_MOI_MS = 400;        // gộp các sự kiện đến sát nhau thành 1 lần tải trang
const DO_TRE_HUY_HIEU_MS = 800;       // tương tự cho số đỏ thanh bên (nhiều truy vấn đếm hơn nên gộp lâu hơn)
const CHO_NGUOI_DUNG_MS = 1500;       // vừa gõ/bấm trong ngần này ms thì chưa vẽ lại
const AN_TAB_LAU_MS = 60000;          // ẩn tab quá lâu thì khi quay lại tải bù 1 lần
let dongBoHienTai = null;             // mỗi trang chỉ có 1 bộ đồng bộ (gọi lại thì bộ cũ bị gỡ trước)

// Các bảng tạo số đỏ thanh bên — khớp đúng điều kiện vai trò trong layHuyHieuThanhBen.
export function cacBangHuyHieu(vaiTro) {
  const cacBang = [];
  if (['sales', 'warehouse', 'admin'].includes(vaiTro)) cacBang.push("don_hang", "yeu_cau_tra_hang", "hang_cho_ve_kho", "yeu_cau_bao_gia");
  if (['warehouse', 'admin'].includes(vaiTro)) cacBang.push("ton_kho");
  if (vaiTro === 'admin') cacBang.push("yeu_cau_dang_ky_nhan_vien");
  return cacBang;
}

// Chụp những gì NGƯỜI DÙNG đã đổi trên giao diện (chỉ ô có giá trị khác lúc vẽ) + ô đang focus + vị trí cuộn, để khôi phục
// sau khi vẽ lại. Ô không bị người dùng đổi thì lấy dữ liệu mới, không bị ghi đè bằng dữ liệu cũ.
// Cách nhận diện ô: id, hoặc thuộc tính data-* đầu tiên (các trang như Yêu cầu khách hàng đánh dấu ô bằng data-request-reply, data-td, ...).
function khoaCuaO(o) {
  if (o.id) return "#" + o.id;
  const thuocTinh = Array.from(o.attributes).find(x => x.name.startsWith("data-"));
  return thuocTinh ? `${o.tagName.toLowerCase()}[${thuocTinh.name}=${JSON.stringify(thuocTinh.value)}]` : null;
}

function chupTrangThaiGiaoDien() {
  const anh = { cuon: window.scrollY, odaDoi: [], focus: null };
  document.querySelectorAll("#noiDungTrang input, #noiDungTrang textarea, #noiDungTrang select").forEach(o => {
    if (["file", "password", "hidden", "button", "submit"].includes(o.type)) return;
    const khoa = khoaCuaO(o);
    if (!khoa) return;
    if (o.type === "checkbox" || o.type === "radio") { if (o.checked !== o.defaultChecked) anh.odaDoi.push({ khoa, checked: o.checked }); }
    else if (o.tagName === "SELECT") { if (!Array.from(o.options).some(x => x.defaultSelected && x.value === o.value)) anh.odaDoi.push({ khoa, value: o.value }); }
    else if (o.value !== o.defaultValue) anh.odaDoi.push({ khoa, value: o.value });
  });
  const dangFocus = document.activeElement;
  if (dangFocus && dangFocus.closest("#noiDungTrang") && khoaCuaO(dangFocus)) {
    anh.focus = { khoa: khoaCuaO(dangFocus), dau: dangFocus.selectionStart ?? null, cuoi: dangFocus.selectionEnd ?? null };
  }
  return anh;
}

function khoiPhucTrangThaiGiaoDien(anh) {
  anh.odaDoi.forEach(d => {
    const o = document.querySelector(d.khoa);
    if (!o) return;                                                   // phần tử không còn sau khi dữ liệu đổi: bỏ qua
    if ("checked" in d) o.checked = d.checked;
    else if (o.tagName !== "SELECT" || Array.from(o.options).some(x => x.value === d.value)) o.value = d.value;
  });
  if (anh.focus) {
    const o = document.querySelector(anh.focus.khoa);
    if (o && o !== document.activeElement) {
      o.focus();
      if (anh.focus.dau !== null) { try { o.setSelectionRange(anh.focus.dau, anh.focus.cuoi); } catch { /* ô không hỗ trợ chọn vùng chữ */ } }
    }
  }
  if (Math.abs(window.scrollY - anh.cuon) > 1) window.scrollTo(0, anh.cuon);
}

// nguCanh: {supabase, session, staff}.  huyHieu: object số đỏ của trang (được cập nhật tại chỗ).
// tuyChon: { trang: 'kho.html', bang: [bảng trang cần], lamMoi: hàm tải+vẽ lại của trang,
//            dangBan?: () => true nếu trang đang có form/hộp dở dang cần chờ, khiCoSuKien?: (bang, goiDuLieu) => thông báo riêng của trang }
export function batDongBoThoiGianThuc(nguCanh, huyHieu, { trang, bang = [], lamMoi, dangBan, khiCoSuKien }) {
  if (dongBoHienTai) dongBoHienTai.dung();                            // không bao giờ có 2 bộ đồng bộ cùng lúc
  const { supabase, staff } = nguCanh;
  const bangCuaTrang = new Set(bang);
  const bangThanhBen = new Set(cacBangHuyHieu(staff.vai_tro));
  let kenh = null, trangThaiKenh = "", henLamMoi = null, henHuyHieu = null;
  let dangChay = false, canChayLai = false, daBaoMatKetNoi = false, daDung = false, anLuc = 0, lanThaoTacCuoi = 0;

  const ghiNhoThaoTac = () => { lanThaoTacCuoi = Date.now(); };
  const cacSuKienThaoTac = ["keydown", "pointerdown", "change"];
  cacSuKienThaoTac.forEach(t => document.addEventListener(t, ghiNhoThaoTac, true));

  const nguoiDungDangBan = () =>
    !!document.querySelector(".modal-bg") || !!document.getElementById("khuVucModal")?.children.length ||   // hộp thoại đang mở
    Date.now() - lanThaoTacCuoi < CHO_NGUOI_DUNG_MS ||                                                      // vừa gõ/bấm
    (document.activeElement?.tagName === "SELECT" && Date.now() - lanThaoTacCuoi < 10000) ||                 // đang chọn trong danh sách xổ
    (dangBan ? !!dangBan() : false);                                                                         // form/hộp dở dang riêng của trang

  const hen = (ms) => { clearTimeout(henLamMoi); henLamMoi = setTimeout(chayLamMoi, ms); };

  async function chayLamMoi() {
    if (daDung || !lamMoi) return;
    if (dangChay) { canChayLai = true; return; }                       // đang tải: đánh dấu, tải lại ĐÚNG 1 lần sau đó
    if (nguoiDungDangBan()) { hen(1000); return; }                     // chờ người dùng xong rồi mới vẽ lại
    dangChay = true;
    try {
      const anh = chupTrangThaiGiaoDien();
      await lamMoi();
      khoiPhucTrangThaiGiaoDien(anh);
    } catch (loi) { console.warn("Đồng bộ dữ liệu lỗi:", loi); }
    finally { dangChay = false; if (canChayLai) { canChayLai = false; hen(0); } }
  }

  async function lamMoiHuyHieu() {
    if (daDung) return;
    try {
      const moi = await layHuyHieuThanhBen(supabase, staff);
      if (daDung) return;
      Object.keys(huyHieu).forEach(k => delete huyHieu[k]);
      Object.assign(huyHieu, moi);
      const thanhBen = document.getElementById("staffSidebar");
      if (thanhBen) { thanhBen.innerHTML = hienThiThanhBenNhanVien(staff, nguCanh.session, trang, huyHieu); ganDangXuat(supabase); }
    } catch (loi) { console.warn("Không cập nhật được số đỏ thanh bên:", loi); }
  }
  const henLamMoiHuyHieu = (ms) => { clearTimeout(henHuyHieu); henHuyHieu = setTimeout(lamMoiHuyHieu, ms); };

  kenh = supabase.channel("dong-bo-" + trang);
  new Set([...bangCuaTrang, ...bangThanhBen]).forEach(tenBang => {
    kenh = kenh.on("postgres_changes", { event: "*", schema: "public", table: tenBang }, (goiDuLieu) => {
      if (bangThanhBen.has(tenBang)) henLamMoiHuyHieu(DO_TRE_HUY_HIEU_MS);
      if (bangCuaTrang.has(tenBang)) hen(DO_TRE_LAM_MOI_MS);
      if (khiCoSuKien) { try { khiCoSuKien(tenBang, goiDuLieu); } catch (loi) { console.warn(loi); } }
    });
  });
  kenh.subscribe((trangThai) => {
    trangThaiKenh = trangThai;
    if (trangThai === "SUBSCRIBED") { daBaoMatKetNoi = false; hen(0); henLamMoiHuyHieu(0); }   // lần đầu hoặc nối lại: tải bù
    else if ((trangThai === "CHANNEL_ERROR" || trangThai === "TIMED_OUT") && !daBaoMatKetNoi) {
      daBaoMatKetNoi = true;
      console.warn("Realtime:", trangThai);
      hienThongBaoNhanh("⚠ Mất kết nối cập nhật trực tiếp, đang tự kết nối lại...");
    }
  });

  const khiDoiTab = () => {
    if (document.visibilityState === "hidden") { anLuc = Date.now(); return; }
    const anQuaLau = anLuc && Date.now() - anLuc > AN_TAB_LAU_MS;
    anLuc = 0;
    if (trangThaiKenh !== "SUBSCRIBED" || anQuaLau) { hen(0); henLamMoiHuyHieu(0); }
  };
  document.addEventListener("visibilitychange", khiDoiTab);
  window.addEventListener("beforeunload", dung);

  function dung() {
    daDung = true;
    clearTimeout(henLamMoi); clearTimeout(henHuyHieu);
    cacSuKienThaoTac.forEach(t => document.removeEventListener(t, ghiNhoThaoTac, true));
    document.removeEventListener("visibilitychange", khiDoiTab);
    window.removeEventListener("beforeunload", dung);
    if (kenh) { supabase.removeChannel(kenh); kenh = null; }
    if (dongBoHienTai && dongBoHienTai.dung === dung) dongBoHienTai = null;
  }
  dongBoHienTai = { dung };
  return { dung, lamMoiNgay: () => hen(0) };
}

// Xuất mảng object ra file Excel, tự động lấy tên cột từ key của object đầu tiên.
// `meta` (tuỳ chọn): mảng cặp [nhãn, giá trị] in thành khối tiêu đề phía trên bảng dữ liệu — dùng
// để ghi rõ bộ lọc đã áp dụng (khoảng thời gian, loại giao dịch, kho...) ngay trong file Excel,
// tránh nhầm lẫn khi mở file ra xem lại sau này mà không nhớ đã lọc gì lúc xuất.
export function xuatRaExcel(tenTep, tenBangTinh, cacDong, thongTinThem) {
  if (!window.XLSX) { alert("Chưa tải được thư viện Excel (XLSX). Kiểm tra kết nối mạng."); return; }
  if (!cacDong || cacDong.length === 0) { alert("Không có dữ liệu để xuất."); return; }
  const bangTinhExcel = window.XLSX.utils.book_new();
  let trangTinhExcel;
  if (thongTinThem && thongTinThem.length > 0) {
    const cacCotTieuDe = Object.keys(cacDong[0]);
    const cacHangExcel = [
      ...thongTinThem.map(([nhan, giaTri]) => [nhan, giaTri]),
      [],
      cacCotTieuDe,
      ...cacDong.map(r => cacCotTieuDe.map(c => r[c])),
    ];
    trangTinhExcel = window.XLSX.utils.aoa_to_sheet(cacHangExcel);
  } else {
    trangTinhExcel = window.XLSX.utils.json_to_sheet(cacDong);
  }
  window.XLSX.utils.book_append_sheet(bangTinhExcel, trangTinhExcel, tenBangTinh || "Sheet1");
  window.XLSX.writeFile(bangTinhExcel, tenTep.endsWith(".xlsx") ? tenTep : tenTep + ".xlsx");
}

// Thông báo nổi (toast) dùng chung với trang khách hàng.
