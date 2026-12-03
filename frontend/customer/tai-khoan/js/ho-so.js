// Trang customer/tai-khoan.html — HỒ SƠ khách hàng: thẻ hồ sơ, hộp sửa hồ sơ, lưu hồ sơ.
import { supabase, maHoaHtml } from "../../../js/dung-chung/core.js";
import { duLieuTrang, hienThiTrang, hienThongBaoTrongTrang, maNguoiDungHienTai } from "./chung.js";

// ---- Hồ sơ ----
function dongHoSo(bieuTuong, nhan, giaTri) {
  return `<div class="acc-profile-row"><span class="ic">${bieuTuong}</span><div><div class="lbl">${nhan}</div><div class="val">${giaTri}</div></div></div>`;
}

export function hienThiTheHoSo() {
  const khachHang = duLieuTrang.khachHang;
  const congTy = maHoaHtml(khachHang?.ten_cong_ty);
  const dongMaKhach = khachHang?.ma_khach_hang ? dongHoSo("🆔", "Mã khách hàng", maHoaHtml(khachHang.ma_khach_hang)) : "";
  const dongCongTy = congTy ? dongHoSo("🏢", "Công ty", congTy) : "";
  return `
    <div>
      <p class="acc-section-title">Thông tin tài khoản</p>
      <div class="acc-info-head">
        <div style="min-width:0">
          <p class="acc-profile-name">${maHoaHtml(khachHang?.ho_ten) || "Chưa cập nhật tên"}</p>
          <p class="acc-profile-email">${maHoaHtml(duLieuTrang.phien.user.email)}</p>
        </div>
      </div>
      ${dongMaKhach}
      ${dongHoSo("📞", "Số điện thoại", maHoaHtml(khachHang?.so_dien_thoai) || "— chưa cập nhật")}
      ${dongCongTy}
      ${dongHoSo("📍", "Địa chỉ mặc định", maHoaHtml(khachHang?.dia_chi_mac_dinh) || "— chưa cập nhật")}
      <div class="acc-info-actions">
        <span class="acc-edit-link" id="pfEdit" data-action="mo-sua-ho-so">✏️ Sửa hồ sơ</span>
        <span class="acc-signout-link" id="btnSignOut" data-action="dang-xuat">Đăng xuất →</span>
      </div>
    </div>`;
}

// Hộp sửa hồ sơ là modal riêng để không làm lệch bố cục 2 cột phía sau.
export function hienThiHopSuaHoSo() {
  const khachHang = duLieuTrang.banNhapHoSo || duLieuTrang.khachHang;   // ưu tiên chữ đã gõ (khi lưu lỗi)
  const dangLuu = duLieuTrang.dangLuuHoSo;
  return `<div class="modal-bg" id="editProfileBg" data-action="dong-sua-ho-so">
    <div class="modal" style="max-width:480px">
      <h2 style="font-size:18px;margin:0 0 16px">Sửa hồ sơ</h2>
      <div class="field" style="margin-top:14px"><label class="field-label">Họ tên</label><input id="pfName" value="${maHoaHtml(khachHang?.ho_ten)}" /></div>
      <div class="field"><label class="field-label">Số điện thoại</label><input id="pfPhone" value="${maHoaHtml(khachHang?.so_dien_thoai)}" /></div>
      <div class="field"><label class="field-label">Công ty (không bắt buộc)</label><input id="pfCompany" value="${maHoaHtml(khachHang?.ten_cong_ty)}" /></div>
      <div class="field"><label class="field-label">Địa chỉ giao hàng mặc định</label><textarea id="pfAddress" rows="2">${maHoaHtml(khachHang?.dia_chi_mac_dinh)}</textarea></div>
      <div class="row" style="justify-content:flex-end;gap:8px">
        <button class="btn ghost small" id="pfCancel" data-action="dong-sua-ho-so" type="button">Hủy</button>
        <button class="btn small" id="pfSave" data-action="luu-ho-so" type="button" ${dangLuu ? "disabled" : ""}>${dangLuu ? "Đang lưu…" : "Lưu"}</button>
      </div>
      <hr style="border:none;border-top:1px solid var(--line-soft);margin:16px 0" />
      ${dongHoSo("📧", "Email đăng nhập", maHoaHtml(duLieuTrang.phien.user.email))}
    </div>
  </div>`;
}

// ---- Hồ sơ ----
export async function luuHoSo() {
  // Đọc các ô nhập TRƯỚC khi vẽ lại (vẽ lại sẽ xóa chữ vừa gõ).
  const goiDuLieu = {
    ho_ten: document.getElementById("pfName").value.trim(),
    so_dien_thoai: document.getElementById("pfPhone").value.trim(),
    ten_cong_ty: document.getElementById("pfCompany").value.trim() || null,
    dia_chi_mac_dinh: document.getElementById("pfAddress").value.trim()
  };
  const maKhach = duLieuTrang.phien.user.id;
  duLieuTrang.banNhapHoSo = goiDuLieu;   // giữ chữ đã gõ để hộp không bị trống khi vẽ lại, và khi lưu lỗi
  duLieuTrang.dangLuuHoSo = true;
  hienThiTrang();

  let loai = "ok";
  let noiDung = "Đã lưu hồ sơ.";
  try {
    let ketQua;
    if (duLieuTrang.khachHang) ketQua = await supabase.from("khach_hang").update(goiDuLieu).eq("id", maKhach);
    else ketQua = await supabase.from("khach_hang").insert({ id: maKhach, ...goiDuLieu });   // tài khoản chưa có hồ sơ
    if (maNguoiDungHienTai() !== maKhach) return;   // đã đăng xuất / đổi tài khoản trong lúc lưu
    if (ketQua.error) throw ketQua.error;
    duLieuTrang.khachHang = { ...(duLieuTrang.khachHang || {}), ...goiDuLieu };
    duLieuTrang.dangSuaHoSo = false;   // chỉ đóng hộp khi lưu thành công
    duLieuTrang.banNhapHoSo = null;
  } catch (loiXuLy) {
    // Lưu lỗi: hộp vẫn mở và giữ nguyên chữ đã gõ (banNhapHoSo) để người dùng sửa rồi lưu lại.
    loai = "error";
    noiDung = "Lỗi lưu hồ sơ: " + (loiXuLy?.message || loiXuLy);
  }
  if (maNguoiDungHienTai() !== maKhach) return;
  duLieuTrang.dangLuuHoSo = false;
  hienThongBaoTrongTrang(loai, noiDung, 3000);
}
