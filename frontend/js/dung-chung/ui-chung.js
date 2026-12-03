// ui-chung.js — giao diện dùng chung của trang khách: header, huy hiệu tài khoản và giỏ hàng, chặn nhân viên.
import { daCauHinh, supabase } from "./core.js";
import { capNhatSoGioHangTrenMenu, chuyenGioHangCu } from "./gio-hang.js";

// ===== HTML ĐẦU TRANG (header) =====
// ============================================================
// ui-chung.js — NGUỒN DUY NHẤT định nghĩa cấu trúc HEADER của các trang KHÁCH HÀNG (trang công khai).
// Khu vực nhân viên KHÔNG dùng header này: nhân viên điều hướng bằng sidebar (xem staff/js/nhan-vien-chung.js).
//
// Trước đây mỗi trang tự viết 1 bản HTML header riêng (copy-paste), dẫn tới hàng loạt lỗi lệch
// nhau qua thời gian: avatar méo hình, thiếu link giỏ hàng, trùng lặp "Tài khoản", quên nạp script...
// Từ nay MỌI thay đổi về cấu trúc header (thêm/bớt mục menu, đổi logo, đổi cách hiện avatar...)
// CHỈ sửa DUY NHẤT ở file này — mọi trang tự động nhận thay đổi, không cần sửa từng file.
//
// Cách dùng:
// Cách dùng: xem ui-chung.js (tự lắp header + tự làm giàu avatar/giỏ hàng/thông báo).
// ============================================================

// 5 mục menu chính — CỐ ĐỊNH, giống hệt nhau ở mọi trang. Muốn thêm/bớt mục menu, sửa Ở ĐÂY.
const CAC_MUC_MENU = [
  { href: "index.html", label: "Trang chủ" },
  { href: "customer/danh-muc.html", label: "Danh mục sản phẩm" },
  { href: "customer/tu-van.html", label: "Tư vấn kỹ thuật" },
  { href: "customer/ve-aba.html", label: "Về ABA" },
  { href: "customer/lien-he.html", label: "Liên hệ" },
];

/**
 * Dựng khung <header> hoàn chỉnh: logo + 6 mục menu + khối tiện ích bên phải.
 * @param {string} prefix - tiền tố cho các liên kết chức năng (giỏ hàng/tài khoản).
 * @param {string} navPrefix - tiền tố riêng cho menu chính, vì trang customer nằm trong thư mục con.
 * @param {string} hrefDangMo - href (trong CAC_MUC_MENU) của trang hiện tại, để tô sáng mục đang đứng.
 * @param {string} htmlNutThaoTac - HTML khối bên phải (giỏ hàng/chuông/tài khoản), dựng bằng các hàm build* bên dưới.
 */
export function dungHtmlDauTrang({ prefix: tienToDuongDan = "", navPrefix: tienToDieuHuong = tienToDuongDan, activeHref: duongDanDangMo = "", actionsHtml: htmlCacNut = "" }) {
  const htmlDieuHuong = CAC_MUC_MENU.map(mucHang =>
    `<a href="${tienToDieuHuong}${mucHang.href}"${mucHang.href === duongDanDangMo ? ' class="active"' : ""}>${mucHang.label}</a>`
  ).join("");
  return `<header class="site-header">
  <div class="header-inner">
    <div class="brand">
      <svg class="mark" viewBox="0 0 30 30" fill="none"><rect x="4" y="4" width="10" height="22" stroke="#e2810f" stroke-width="2"/><path d="M14 4 L26 12 L26 18 L14 26" stroke="#e2810f" stroke-width="2" stroke-linejoin="round"/></svg>
      <div>ABA TECHNICAL<small>Vật liệu làm kín công nghiệp</small></div>
    </div>
    <nav class="main-nav">${htmlDieuHuong}</nav>
    <div class="header-actions">${htmlCacNut}</div>
  </div>
</header>`;
}

/** Link "🛒 Giỏ hàng" của khách hàng. */
export function dungHtmlLienKetGioHang({ prefix: tienToDuongDan = "", isActive: dangHoatDong = false } = {}) {
  return `<a href="${tienToDuongDan}giohang.html" class="nav-cart-link${dangHoatDong ? " active" : ""}">Giỏ hàng<span id="navCartBadge" class="nav-cart-badge"></span></a>`;
}

/**
 * Link "Tài khoản" của khách hàng — gộp về đúng 1 hàm duy nhất để avatar không bị lệch giữa các trang.
 * plain=true: chưa xác định trạng thái đăng nhập (hiện chữ "Tài khoản" thường, sẽ được
 *   ui-chung.js / ui-chung.js thay bằng avatar sau khi biết đã đăng nhập hay chưa).
 * plain=false: đã biết rõ tên/avatar (ui-chung.js dùng sau khi kiểm tra đăng nhập xong).
 */
export function dungHtmlLienKetTaiKhoan({ prefix: tienToDuongDan = "", initial: banDau, name: ten, isActive: dangHoatDong = false, plain: vanBanThuan = false } = {}) {
  if (vanBanThuan) {
    return `<a href="${tienToDuongDan}tai-khoan.html" id="navAccountLink"${dangHoatDong ? ' class="active"' : ""}>Tài khoản</a>`;
  }
  const noiDungAnhDaiDien = banDau || "?";
  const tieuDe = (ten ? `${ten} — vào trang Tài khoản` : "Tài khoản").replace(/"/g, "&quot;");
  return `<a href="${tienToDuongDan}tai-khoan.html" class="acct-link${dangHoatDong ? " active" : ""}" title="${tieuDe}"><span class="acct-avatar">${noiDungAnhDaiDien}</span>Tài khoản</a>`;
}

// ===== CHẶN NHÂN VIÊN KHỎI TRANG KHÁCH =====
// ============================================================
// ui-chung.js — Tài khoản NHÂN VIÊN chỉ được dùng khu vực nhân viên.
//
// Nhân viên mở trang của khách (danh mục, giỏ hàng, liên hệ...) thì tự chuyển về Trang chủ nhân viên,
// nên không thể thêm giỏ hàng hay đặt hàng như khách. Muốn mua hàng phải dùng tài khoản khách riêng.
//
// Ai là nhân viên? Có dòng trong bảng ho_so_nhan_vien và chưa nghỉ việc (dang_lam_viec không phải false).
// Nhân viên đã nghỉ việc hoặc đang chờ duyệt vẫn là khách bình thường.
// ============================================================

export async function chuyenNhanVienVeKhuNoiBo(duongDanDashboard) {
  if (!daCauHinh) return;
  try {
    const { data: { session: phien } } = await supabase.auth.getSession();
    if (!phien) return; // chưa đăng nhập: là khách vãng lai, cho xem bình thường
    const { data: nhanVien } = await supabase.from("ho_so_nhan_vien")
      .select("dang_lam_viec").eq("id", phien.user.id).maybeSingle();
    if (nhanVien && nhanVien.dang_lam_viec !== false) window.location.replace(duongDanDashboard);
  } catch (e) { /* lỗi mạng: bỏ qua, không chặn trang khách */ }
}

// ===== TIỆN ÍCH GIAO DIỆN CHUNG (toast, chuyển trang) =====
// Hàm dùng chung cho các trang khách hàng.

// Thông báo tĩnh: đơn đặt lúc nào cũng được ghi nhận, nhân viên sẽ gọi xác nhận trong giờ làm việc.
export function hienThiThongBaoGioLamViec() {
  return `<div class="gh-hours-notice">ℹ️ Giờ làm việc: 7h30–17h30. Đơn đặt ngoài giờ vẫn được ghi nhận, cửa hàng sẽ gọi xác nhận khi vào ca.</div>`;
}

// Chuyển khách chưa đăng nhập sang trang Tài khoản; đăng nhập xong sẽ tự quay lại `trangTiepTheo`
// (xem thamSoTiepTheo trong customer/tai-khoan/js/tai-khoan.js). Dùng được ở mọi trang trong thư mục customer/.
export function chuyenDenDangNhap(trangTiepTheo) {
  window.location.href = "tai-khoan.html?next=" + encodeURIComponent(trangTiepTheo);
}

// ===== LẮP HEADER KHI TRANG MỞ (tự chạy) =====
// ============================================================
// ui-chung.js — Lắp HEADER DÙNG CHUNG cho trang công khai (khách hàng).
//
// Mỗi trang giờ chỉ cần: <div id="header-mount"></div> + <body data-page="tên-file-không-đuôi">
// + 1 dòng <script type="module" src="js/dung-chung/ui-chung.js"></script> — KHÔNG tự viết HTML
// header, không cần tự nhớ nạp đủ ui-chung.js/huy-hieu-gio-hang.js nữa (file này lo
// hết, nên không thể thiếu sót như trước).
// ============================================================

const dangOTrangKhachHang = window.location.pathname.includes("/customer/");
const prefixChucNang = dangOTrangKhachHang ? "" : "customer/";
const prefixMenu = dangOTrangKhachHang ? "../" : "";
const tenTrang = document.body.dataset.page || "";
const hrefDangMo = (dangOTrangKhachHang ? "customer/" : "") + tenTrang + ".html";

const htmlNutThaoTac =
  dungHtmlLienKetGioHang({ prefix: prefixChucNang, isActive: tenTrang === "giohang" }) +
  dungHtmlLienKetTaiKhoan({ prefix: prefixChucNang, plain: true, isActive: tenTrang === "tai-khoan" });

const phanTuGanHeader = document.getElementById("header-mount");
if (phanTuGanHeader) {
  phanTuGanHeader.outerHTML = dungHtmlDauTrang({ prefix: prefixChucNang, navPrefix: prefixMenu, activeHref: hrefDangMo, actionsHtml: htmlNutThaoTac });
} else {
  console.error("[header-init] Không tìm thấy #header-mount trong trang — kiểm tra lại HTML.");
}

// Header đã có trong DOM — nạp các script "làm giàu" theo trạng thái đăng nhập thực tế:
// - ui-chung.js: thay chữ "Tài khoản" bằng avatar nếu đã đăng nhập.
// - ui-chung.js: điền số lượng giỏ hàng ban đầu (trang nào tự quản lý giỏ hàng riêng để cập nhật
//   tức thời khi thêm/xóa sản phẩm thì vẫn chạy song song bình thường, không xung đột).
// Tài khoản nhân viên không dùng trang khách. Riêng trang Tài khoản thì bỏ qua: trang đó cần cho nhân viên
// đăng nhập / đặt lại mật khẩu và tự chuyển hướng sau khi đăng nhập (xem customer/tai-khoan/js/tai-khoan.js, khối PHIÊN ĐĂNG NHẬP).
if (tenTrang !== "tai-khoan") chuyenNhanVienVeKhuNoiBo(prefixMenu + "staff/dashboard.html");

// ===== HUY HIỆU TÀI KHOẢN (avatar, tự chạy) =====
// Làm giàu khối "Tài khoản" sau khi header đã lắp xong (xem ui-chung.js) — nếu khách ĐÃ đăng
// nhập, thay chữ "Tài khoản" thường bằng avatar + tên (dùng ĐÚNG hàm dungHtmlLienKetTaiKhoan trong
// ui-chung.js — nguồn duy nhất định nghĩa markup này). Nếu CHƯA đăng nhập: giữ nguyên chữ "Tài khoản" làm nút mời đăng nhập, không đổi gì.

(async () => {
  if (!daCauHinh) return;
  const lienKet = document.getElementById("navAccountLink");
  if (!lienKet) return;

  const { data: { session: phien } } = await supabase.auth.getSession();
  if (!phien) return; // chưa đăng nhập — không đụng vào link chữ có sẵn

  const { data: khachHang } = await supabase.from("khach_hang")
    .select("ho_ten").eq("id", phien.user.id).maybeSingle();
  const ten = (khachHang?.ho_ten || phien.user.email || "").trim();
  const dangHoatDong = lienKet.classList.contains("active"); // đang đứng trên chính trang Tài khoản

  const dangOTrangKhachHang = window.location.pathname.includes("/customer/");
  const tienToDuongDan = dangOTrangKhachHang ? "" : "customer/";
  const khungBao = document.createElement("div");
  khungBao.innerHTML = dungHtmlLienKetTaiKhoan({
    prefix: tienToDuongDan,
    initial: ten.charAt(0).toUpperCase() || "?",
    name: ten,
    isActive: dangHoatDong,
  });
  lienKet.replaceWith(khungBao.firstElementChild);
})();

// ===== HUY HIỆU GIỎ HÀNG (số lượng, tự chạy) =====
// Cập nhật số lượng hiển thị trên icon giỏ hàng ở header, dựa trên giỏ hàng lưu tạm trong
// localStorage — dùng cho các trang KHÔNG có sẵn logic giỏ hàng riêng (index.html, ve-aba.html).

(async () => {
  try {
    chuyenGioHangCu();
    const phanTu = document.getElementById("navCartBadge");
    if (!phanTu || !daCauHinh) return;
    const { data: duLieu } = await supabase.auth.getSession();
    const phien = duLieu.session;
    capNhatSoGioHangTrenMenu(phien);
  } catch (e) { /* bỏ qua, không chặn tải trang */ }
})();
