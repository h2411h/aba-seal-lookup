// Trang customer/tai-khoan.html — ĐĂNG NHẬP, ĐĂNG KÝ, QUÊN MẬT KHẨU, ĐẶT LẠI MẬT KHẨU.
import { supabase, maHoaHtml } from "../../../js/dung-chung/core.js";
import { datThongBaoForm, dienChoTrong, duLieuTrang, hienThiTrang, phanTuGoc, veManHinhTuMau, xuLyPhien } from "./chung.js";

const NHAN_VAI_TRO = { sales: "Kinh doanh", warehouse: "Thủ kho", admin: "Quản trị viên" };

export function xuLySuKienXacThuc(suKien, phien) {
  if (suKien === "PASSWORD_RECOVERY") {
    duLieuTrang.cheDoDatLaiMatKhau = true;
    duLieuTrang.thongBao = null;
    hienThiTrang();
    return;
  }
  // Lần tải đầu đã do khoiDongTrang xử lý, nên bỏ qua INITIAL_SESSION để không tải dữ liệu 2 lần.
  if (suKien === "INITIAL_SESSION") return;

  // Làm mới token hoặc quay lại tab (SIGNED_IN lại) của cùng một người: chỉ lưu phiên mới, không tải lại gì.
  const cungNguoiDung = phien && duLieuTrang.phien && phien.user.id === duLieuTrang.phien.user.id;
  if (cungNguoiDung && (suKien === "TOKEN_REFRESHED" || suKien === "SIGNED_IN")) {
    duLieuTrang.phien = phien;
    return;
  }
  xuLyPhien(phien);   // không await: callback của Supabase không nên chờ các truy vấn khác
}

export function hienThiDatLaiMatKhau() {
  veManHinhTuMau("mau-dat-lai-mat-khau");   // HTML nằm trong <template id="mau-dat-lai-mat-khau"> của tai-khoan.html
}

export function hienThiQuenMatKhau() {
  veManHinhTuMau("mau-quen-mat-khau");   // HTML nằm trong <template id="mau-quen-mat-khau"> của tai-khoan.html
}

// Đăng nhập và Đăng ký dùng chung một khung, khác nhau ở các ô nhập.
export function hienThiDangNhap() {
  const laDangKy = duLieuTrang.tab === "signup";
  const laDangKyNhanVien = laDangKy && duLieuTrang.cheDoNhanVien;

  let nhanNutGui = "Đăng nhập";
  if (laDangKyNhanVien) nhanNutGui = "Gửi yêu cầu đăng ký nhân viên";
  else if (laDangKy) nhanNutGui = "Đăng ký";

  // Khung cố định lấy từ <template id="mau-dang-nhap"> (đã kèm khung thông báo nếu có).
  veManHinhTuMau("mau-dang-nhap");

  // Tab đang chọn.
  phanTuGoc.querySelector('[data-gia-tri="signin"]').className = `auth-tab ${laDangKy ? "" : "active"}`;
  phanTuGoc.querySelector('[data-gia-tri="signup"]').className = `auth-tab ${laDangKy ? "active" : ""}`;

  // Các mảnh chỉ hiện theo điều kiện: mỗi mảnh là một <template> riêng trong tai-khoan.html.
  dienChoTrong("dau-dang-ky", laDangKy ? "mau-dang-nhap-dau-dang-ky" : null);
  if (laDangKy) phanTuGoc.querySelector("#fStaffMode").toggleAttribute("checked", duLieuTrang.cheDoNhanVien);   // tick sẵn nếu đang ở chế độ nhân viên
  dienChoTrong("so-dien-thoai", laDangKy && !laDangKyNhanVien ? "mau-dang-nhap-so-dien-thoai" : null);
  dienChoTrong("nhan-vien", laDangKyNhanVien ? "mau-dang-nhap-nhan-vien" : null);
  dienChoTrong("quen-mat-khau", laDangKy ? null : "mau-dang-nhap-quen-mat-khau");

  // Chữ trên nút gửi đổi theo tab / chế độ.
  phanTuGoc.querySelector("#fSubmit").textContent = nhanNutGui;
}

// Trạng thái yêu cầu cấp quyền nhân viên (chờ duyệt / bị từ chối). Được duyệt rồi thì tài khoản vào thẳng khu nhân viên.
export function hienThiThongBaoDangKyNhanVien(yeuCau) {
  if (yeuCau.trang_thai === "pending") {
    const vaiTro = maHoaHtml(NHAN_VAI_TRO[yeuCau.vai_tro_de_xuat] || yeuCau.vai_tro_de_xuat);
    return `<div class="panel" style="background:#eef4fb;border-color:var(--blueprint);margin-bottom:16px">
      <p style="margin:0;font-size:13.5px"><b>⏳ Yêu cầu cấp quyền nhân viên (${vaiTro}) đang chờ Quản trị viên duyệt.</b></p>
      <p style="margin:6px 0 0;font-size:12.5px;color:var(--steel)">Gửi lúc ${new Date(yeuCau.ngay_tao).toLocaleString("vi-VN")}. Bạn sẽ dùng được khu vực nhân viên ngay sau khi được duyệt — không cần đăng ký lại.</p>
    </div>`;
  }
  if (yeuCau.trang_thai === "rejected") {
    return `<div class="panel" style="background:#fdeeee;border-color:#c0392b;margin-bottom:16px">
      <p style="margin:0;font-size:13.5px"><b>❌ Yêu cầu cấp quyền nhân viên đã bị từ chối.</b></p>
      <p style="margin:6px 0 0;font-size:12.5px;color:var(--steel)">Liên hệ Quản trị viên nếu bạn cho rằng đây là nhầm lẫn.</p>
    </div>`;
  }
  return "";
}

// ---- Đăng nhập / đăng ký / mật khẩu ----
export async function guiFormDangNhap() {
  const thuDienTu = document.getElementById("fEmail").value.trim();
  const matKhau = document.getElementById("fPassword").value;
  if (!thuDienTu || !matKhau) { datThongBaoForm("error", "Vui lòng nhập email và mật khẩu"); return; }

  if (duLieuTrang.tab === "signin") {
    // Đăng nhập thành công thì Supabase báo SIGNED_IN, xuLySuKienXacThuc sẽ tải dữ liệu và vẽ lại.
    const { error: loi } = await supabase.auth.signInWithPassword({ email: thuDienTu, password: matKhau });
    if (loi) datThongBaoForm("error", "Lỗi: " + loi.message);
    return;
  }
  await dangKy(thuDienTu, matKhau);
}

async function dangKy(thuDienTu, matKhau) {
  const hoTen = document.getElementById("fName").value.trim();
  if (!hoTen) { datThongBaoForm("error", "Vui lòng nhập họ tên"); return; }

  let soDienThoai = "";
  if (!duLieuTrang.cheDoNhanVien) {
    soDienThoai = document.getElementById("fPhone").value.trim();
    if (!soDienThoai) { datThongBaoForm("error", "Vui lòng nhập số điện thoại — bắt buộc để chúng tôi liên hệ xác nhận đơn hàng"); return; }
  }

  const { data: duLieu, error: loi } = await supabase.auth.signUp({ email: thuDienTu, password: matKhau });
  if (loi) {
    if (loi.message.includes("rate limit")) datThongBaoForm("error", "Hệ thống đang giới hạn gửi email xác nhận. Nếu quản trị viên đã tắt 'Confirm email' trong Supabase, vui lòng thử lại sau ít phút.");
    else datThongBaoForm("error", "Lỗi: " + loi.message);
    return;
  }

  if (duLieu.user) {
    if (duLieuTrang.cheDoNhanVien) {
      // Tài khoản nhân viên: chỉ gửi yêu cầu, Admin duyệt xong mới có quyền.
      const vaiTroDeXuat = document.getElementById("fRole").value;
      const ghiChu = document.getElementById("fNote").value.trim();
      const { error: loiYeuCau } = await supabase.from("yeu_cau_dang_ky_nhan_vien").insert({
        tai_khoan_id: duLieu.user.id, email: thuDienTu, ho_ten: hoTen, vai_tro_de_xuat: vaiTroDeXuat, ghi_chu: ghiChu || null
      });
      if (loiYeuCau) console.error("Lỗi gửi yêu cầu nhân viên:", loiYeuCau);
    } else {
      await supabase.from("khach_hang").insert({ id: duLieu.user.id, ho_ten: hoTen, so_dien_thoai: soDienThoai });
    }
  }

  // Nếu project đã tắt "Confirm email" thì có sẵn session và đã tự đăng nhập (SIGNED_IN lo phần còn lại).
  if (!duLieu.session) {
    let loiNhan = "Đăng ký thành công. Vui lòng kiểm tra email để xác nhận trước khi đăng nhập.";
    if (duLieuTrang.cheDoNhanVien) loiNhan = "Đăng ký thành công. Vui lòng kiểm tra email để xác nhận, sau đó chờ Admin duyệt yêu cầu nhân viên.";
    duLieuTrang.tab = "signin";
    duLieuTrang.cheDoNhanVien = false;
    datThongBaoForm("ok", loiNhan);
  }
}

export async function guiLinkQuenMatKhau() {
  const thuDienTu = document.getElementById("fForgotEmail").value.trim();
  if (!thuDienTu) { datThongBaoForm("error", "Vui lòng nhập email."); return; }
  const { error: loi } = await supabase.auth.resetPasswordForEmail(thuDienTu, { redirectTo: window.location.origin + window.location.pathname });
  if (loi) { datThongBaoForm("error", "Lỗi: " + loi.message); return; }
  datThongBaoForm("ok", "Nếu email này đã đăng ký, chúng tôi đã gửi link đặt lại mật khẩu — kiểm tra hộp thư (kể cả mục Spam).");
}

export async function luuMatKhauMoi() {
  const matKhau1 = document.getElementById("fNewPassword").value;
  const matKhau2 = document.getElementById("fNewPassword2").value;
  if (matKhau1.length < 6) { datThongBaoForm("error", "Mật khẩu cần tối thiểu 6 ký tự."); return; }
  if (matKhau1 !== matKhau2) { datThongBaoForm("error", "Mật khẩu nhập lại không khớp."); return; }
  const { error: loi } = await supabase.auth.updateUser({ password: matKhau1 });
  if (loi) { datThongBaoForm("error", "Lỗi: " + loi.message); return; }
  // Đổi xong thì đăng xuất phiên tạm để khách đăng nhập lại bằng mật khẩu mới (chưa vẽ trước khi đăng xuất xong).
  duLieuTrang.cheDoDatLaiMatKhau = false;
  duLieuTrang.thongBao = { type: "ok", text: "Đã đổi mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới." };
  await supabase.auth.signOut();
  hienThiTrang();
}
