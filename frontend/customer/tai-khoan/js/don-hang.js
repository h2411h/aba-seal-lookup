// Trang customer/tai-khoan.html — ĐƠN HÀNG của khách: danh sách, chi tiết, tiến trình, theo dõi realtime, hủy, mua lại.
import { layGioHang, luuGioHangTho, taoDongGioHang } from "../../../js/dung-chung/gio-hang.js";
import { supabase, khoiThanhToanLienHe, dinhDangTien, maHoaHtml } from "../../../js/dung-chung/core.js";
import { maDon, nhanTrangThaiDon } from "../../../js/dung-chung/nghiep-vu-don.js";
import { duLieuTrang, hienThiTrang, hienThongBaoTrongTrang, maNguoiDungHienTai } from "./chung.js";

const NGUOI_HUY = { staff: "Cửa hàng", customer: "Khách hàng (bạn)" };
const BIEU_TUONG_LICH_SU = { pending: "📝", confirmed: "✅", shipped: "🚚", partially_delivered: "📦", delivery_failed: "⚠️", completed: "🎉", cancelled: "🚫" };

let kenhDonHang = null;                  // kênh realtime theo dõi đơn của khách; luôn gỡ kênh cũ trước khi tạo mới

// ---- Realtime: nhân viên đổi trạng thái đơn thì trang tự cập nhật, khách không cần tải lại. ----
// Chỉ nghe đơn của CHÍNH khách này (filter khach_hang_id; RLS cũng đã chặn sẵn).
export function ngungTheoDoiDonHang() {
  if (kenhDonHang) supabase.removeChannel(kenhDonHang);
  kenhDonHang = null;
}

export function theoDoiDonHangTrucTiep(phien) {
  ngungTheoDoiDonHang();
  kenhDonHang = supabase
    .channel("orders-of-customer-" + phien.user.id)
    .on("postgres_changes", { event: "*", schema: "public", table: "don_hang", filter: `khach_hang_id=eq.${phien.user.id}` }, async (goiDuLieu) => {
      const biNhanVienHuy = goiDuLieu.eventType === "UPDATE" && goiDuLieu.new?.trang_thai === "cancelled" && goiDuLieu.old?.trang_thai !== "cancelled" && goiDuLieu.new?.nguoi_huy === "staff";
      const daDoiTrangThai = goiDuLieu.eventType === "UPDATE" && goiDuLieu.new?.trang_thai !== goiDuLieu.old?.trang_thai;
      await taiDonHang();
      if (maNguoiDungHienTai() !== phien.user.id) return;   // đã đổi tài khoản trong lúc tải
      if (biNhanVienHuy) {
        const lyDo = goiDuLieu.new.ly_do_huy;
        hienThongBaoTrongTrang("ok", "🚫 Cửa hàng vừa hủy 1 đơn hàng của bạn." + (lyDo ? " Lý do: " + lyDo : ""), 4000);
      } else if (daDoiTrangThai) {
        hienThongBaoTrongTrang("ok", "🔔 Đơn hàng vừa được cập nhật: " + nhanTrangThaiDon(goiDuLieu.new.trang_thai), 4000);
      } else if (goiDuLieu.eventType === "INSERT") {
        hienThongBaoTrongTrang("ok", "✅ Đơn hàng mới đã được ghi nhận.", 4000);
      } else {
        hienThiTrang();
      }
    })
    .subscribe();
}

export async function taiDonHang() {
  const maNguoiDung = maNguoiDungHienTai();
  const { data: duLieu } = await supabase.from("don_hang").select("*").order("ngay_tao", { ascending: false });
  if (maNguoiDungHienTai() !== maNguoiDung) return;
  duLieuTrang.danhSachDon = duLieu || [];
}

async function taiChiTietDon(maDonHang) {
  const maNguoiDung = maNguoiDungHienTai();
  const [{ data: mucHang }, { data: lichSu }] = await Promise.all([
    supabase.from("chi_tiet_don_hang").select("*, trang_thai_giao_hang, so_luong_da_giao, san_pham(ma_san_pham, hang_san_xuat)").eq("don_hang_id", maDonHang),
    supabase.from("lich_su_don_hang").select("trang_thai, ngay_thay_doi").eq("don_hang_id", maDonHang).order("ngay_thay_doi", { ascending: true })
  ]);
  if (maNguoiDungHienTai() !== maNguoiDung) return;
  duLieuTrang.chiTietDon[maDonHang] = { mucHang: mucHang || [], lichSu: lichSu || [] };
}

export function chiSoTongQuanDon() {
  const danhSach = duLieuTrang.danhSachDon;
  const tongChiTieu = danhSach.filter(o => o.trang_thai !== "cancelled").reduce((tong, o) => tong + Number(o.tong_tien || 0), 0);
  // "Đang xử lý" chỉ gồm đơn chưa có kết quả cuối cùng: chờ xác nhận / đã xác nhận / đang giao.
  const dangXuLy = danhSach.filter(o => ["pending", "confirmed", "shipped"].includes(o.trang_thai)).length;
  return { tongDon: danhSach.length, tongChiTieu, dangXuLy };
}

export function donHangDaLoc() {
  const loc = duLieuTrang.locTrangThai;
  const danhSach = duLieuTrang.danhSachDon;
  if (loc === "all") return danhSach;
  if (loc === "today") {
    const homNay = new Date().toDateString();
    return danhSach.filter(o => new Date(o.ngay_tao).toDateString() === homNay);
  }
  if (loc === "grp_awaiting") return danhSach.filter(o => ["pending", "confirmed"].includes(o.trang_thai));
  return danhSach.filter(o => o.trang_thai === loc);
}

export function hienThiChipLoc(cacNhan, lopThem) {
  return cacNhan.map(([giaTri, nhan]) => {
    const dangChon = duLieuTrang.locTrangThai === giaTri ? " active" : "";
    return `<div class="acc-chip${lopThem}${dangChon}" data-action="loc-don" data-gia-tri="${giaTri}">${nhan}</div>`;
  }).join("");
}

// ---- Đơn hàng ----
export function hienThiTheDonHang(o) {
  const dangMo = duLieuTrang.maDonDangMo === o.id;
  const luc = o.ngay_huy ? " lúc " + new Date(o.ngay_huy).toLocaleString("vi-VN") : "";
  const lyDo = maHoaHtml(o.ly_do_huy);
  const ghiChuHuy = o.trang_thai === "cancelled"
    ? `<div class="acc-cancelled-note">🚫 Đơn bị hủy bởi <b>${NGUOI_HUY[o.nguoi_huy] || "Không rõ"}</b>${luc}${lyDo ? `<br/><b>Lý do:</b> ${lyDo}` : ""}</div>` : "";
  return `
    <div class="acc-order-card">
      <div class="acc-order-head" data-action="mo-don" data-id="${o.id}">
        <span class="acc-order-code" title="Đọc mã này khi liên hệ ABA">#${maDon(o)}</span>
        <span class="acc-order-date">${new Date(o.ngay_tao).toLocaleDateString("vi-VN")}</span>
        <span class="acc-order-addr">${maHoaHtml(o.dia_chi_giao_hang) || "—"}</span>
        <span class="badge ${o.trang_thai}">${nhanTrangThaiDon(o.trang_thai)}</span>
        <span class="acc-order-total">${dinhDangTien(Number(o.tong_tien))}</span>
        <span class="acc-order-caret ${dangMo ? "open" : ""}">▼</span>
      </div>
      ${ghiChuHuy}
      ${dangMo ? hienThiChiTietDon(o) : ""}
    </div>`;
}

// Phần mở rộng của thẻ đơn: tiến trình, các dòng hàng, tổng tiền, người nhận, nút Đặt lại / Hủy.
function hienThiChiTietDon(o) {
  const chiTiet = duLieuTrang.chiTietDon[o.id];   // chưa có nghĩa là đang tải
  const dangMuaLai = duLieuTrang.maDonDangMuaLai === o.id;
  const kieuChuNho = "font-size:12.5px;color:var(--steel);margin:10px 0 0";

  let phanMucHang = `<p style="${kieuChuNho}">Đang tải chi tiết…</p>`;
  if (chiTiet && chiTiet.mucHang.length === 0) phanMucHang = `<p style="${kieuChuNho}">Không có sản phẩm nào ghi nhận cho đơn này</p>`;
  if (chiTiet && chiTiet.mucHang.length > 0) phanMucHang = chiTiet.mucHang.map(hienThiMucHang).join("") + hienThiTongTien(o);

  const tenNguoiNhan = maHoaHtml(o.ten_nguoi_nhan);
  const sdtNguoiNhan = maHoaHtml(o.sdt_nguoi_nhan);
  const phanNguoiNhan = tenNguoiNhan ? `<p style="font-size:11.5px;color:var(--steel);margin:10px 0 0">Người nhận: ${tenNguoiNhan}${sdtNguoiNhan ? " · " + sdtNguoiNhan : ""}</p>` : "";
  const phanThanhToan = o.trang_thai !== "cancelled" && o.trang_thai !== "completed" ? khoiThanhToanLienHe() : "";
  const nutMuaLai = chiTiet && chiTiet.mucHang.length > 0
    ? `<button class="btn small ghost" data-action="mua-lai" data-id="${o.id}" type="button" ${dangMuaLai ? "disabled" : ""}>${dangMuaLai ? "Đang xử lý…" : "🔁 Đặt lại đơn này"}</button>` : "";
  // Chỉ hủy được khi cửa hàng chưa xử lý ("Chờ xác nhận"), không giới hạn thời gian.
  const nutHuy = o.trang_thai === "pending"
    ? `<button class="btn small ghost" data-action="huy-don" data-id="${o.id}" type="button" style="color:var(--danger);border-color:var(--danger)">✕ Hủy đơn</button>` : "";

  return `
        <div class="acc-order-body">
          <p style="font-weight:700;font-size:12.5px;margin:0 0 8px">Tiến trình đơn hàng</p>
          ${hienThiTienTrinhDonHang(chiTiet)}
          ${phanMucHang}
          ${phanNguoiNhan}
          ${phanThanhToan}
          <div class="row" style="margin-top:10px;gap:8px">${nutMuaLai}${nutHuy}</div>
        </div>`;
}

function hienThiMucHang(it) {
  const hang = it.san_pham?.hang_san_xuat ? "· " + maHoaHtml(it.san_pham.hang_san_xuat) : "";
  let ghiChuGiao = "";
  if (it.trang_thai_giao_hang === "refused") ghiChuGiao = ` <span style="color:#c0392b;font-weight:600">(Bạn đã từ chối nhận)</span>`;
  if (it.trang_thai_giao_hang === "partially_delivered") ghiChuGiao = ` <span style="color:#8a5a12;font-weight:600">(Chỉ nhận ${it.so_luong_da_giao}/${it.so_luong})</span>`;
  return `<div class="acc-order-item-row"><span class="code">${maHoaHtml(it.san_pham?.ma_san_pham) || "—"} <span style="color:var(--steel);font-weight:400">${hang} × ${it.so_luong}</span>${ghiChuGiao}</span><span>${dinhDangTien(Number(it.don_gia * it.so_luong))}</span></div>`;
}

function hienThiTongTien(o) {
  const dong = "display:flex;justify-content:space-between";
  const maGiam = o.promotion_code ? " (" + o.promotion_code + ")" : "";
  const dongGiamGia = o.tien_giam_gia > 0 ? `<div style="${dong};color:var(--ok)"><span>Giảm giá${maGiam}</span><span>−${dinhDangTien(Number(o.tien_giam_gia))}</span></div>` : "";
  let donViVanChuyen = "";
  if (o.don_vi_van_chuyen === "partner") donViVanChuyen = " · Đối tác vận chuyển";
  else if (o.don_vi_van_chuyen) donViVanChuyen = " · Nội bộ ABA";
  const phiVanChuyen = Number(o.phi_van_chuyen || 0) === 0 ? "Miễn phí" : Number(o.phi_van_chuyen).toLocaleString("vi-VN") + "₫";
  const ghiChuVanChuyen = maHoaHtml(o.ghi_chu_van_chuyen);
  const dongGhiChu = ghiChuVanChuyen ? `<div style="${dong};color:var(--steel)"><span>Mã vận đơn / ghi chú giao hàng</span><span>${ghiChuVanChuyen}</span></div>` : "";
  return `
          <div style="border-top:1px solid var(--line-soft);margin-top:8px;padding-top:8px;font-size:12.5px">
            <div style="${dong}"><span>Tạm tính</span><span>${dinhDangTien(Number(o.tien_hang || 0))}</span></div>
            ${dongGiamGia}
            <div style="${dong}"><span>VAT (${o.thue_suat || 10}%)</span><span>${dinhDangTien(Number(o.tien_thue || 0))}</span></div>
            <div style="${dong}"><span>Phí vận chuyển${donViVanChuyen}</span><span>${phiVanChuyen}</span></div>
            ${dongGhiChu}
          </div>`;
}

function hienThiTienTrinhDonHang(chiTiet) {
  if (!chiTiet) return `<p style="font-size:12.5px;color:var(--steel);margin:0 0 10px">Đang tải tiến trình…</p>`;
  const lichSu = chiTiet.lichSu;
  if (lichSu.length === 0) return "";
  const cacBuoc = lichSu.map((buoc, chiSo) => `
        <div class="acc-timeline-step ${chiSo === lichSu.length - 1 ? "current" : ""}">
          <span class="acc-timeline-dot">${BIEU_TUONG_LICH_SU[buoc.trang_thai] || "•"}</span>
          <div>
            <div class="acc-timeline-label">${nhanTrangThaiDon(buoc.trang_thai)}</div>
            <div class="acc-timeline-time">${new Date(buoc.ngay_thay_doi).toLocaleString("vi-VN")}</div>
          </div>
        </div>`).join("");
  return `<div class="acc-timeline">${cacBuoc}</div>`;
}

// ---- Đơn hàng ----
export async function moRongDon(maDonHang) {
  if (duLieuTrang.maDonDangMo === maDonHang) {   // bấm lần nữa để thu gọn
    duLieuTrang.maDonDangMo = null;
    hienThiTrang();
    return;
  }
  duLieuTrang.maDonDangMo = maDonHang;
  hienThiTrang();   // hiện "Đang tải chi tiết…" ngay trong lúc chờ
  if (!duLieuTrang.chiTietDon[maDonHang]) {
    await taiChiTietDon(maDonHang);
    hienThiTrang();
  }
}

// Đặt lại: thêm các mặt hàng của đơn cũ vào giỏ (bỏ hàng đã hết / ngừng bán, không vượt tồn kho) rồi sang trang giỏ hàng.
export async function muaLaiDon(maDonHang) {
  const maNguoiDung = maNguoiDungHienTai();
  duLieuTrang.maDonDangMuaLai = maDonHang;
  hienThiTrang();
  const mucHang = duLieuTrang.chiTietDon[maDonHang]?.mucHang || [];
  const cacId = mucHang.map(it => it.san_pham_id);
  const { data: moiTai } = await supabase.from("san_pham").select("id, ma_san_pham, hang_san_xuat, gia_le_vnd, so_luong_ton, dang_hoat_dong").in("id", cacId);
  if (maNguoiDungHienTai() !== maNguoiDung) return;   // đã đổi tài khoản: không ghi vào giỏ hàng của người khác
  const sanPhamMoi = Object.fromEntries((moiTai || []).map(p => [p.id, p]));

  const gioHang = layGioHang(duLieuTrang.phien);
  let soMatHangDaThem = 0;
  for (const it of mucHang) {
    const p = sanPhamMoi[it.san_pham_id];
    if (!p || p.dang_hoat_dong === false || p.so_luong_ton <= 0) continue;
    const soLuong = Math.min(p.so_luong_ton, (gioHang[p.id]?.qty || 0) + it.so_luong);
    gioHang[p.id] = taoDongGioHang(p, soLuong);
    soMatHangDaThem++;
  }
  luuGioHangTho(duLieuTrang.phien, gioHang);
  duLieuTrang.maDonDangMuaLai = null;

  if (soMatHangDaThem === 0) {
    hienThongBaoTrongTrang("error", "Không thể đặt lại — sản phẩm trong đơn này hiện đã hết hàng hoặc ngừng bán.");
    return;
  }
  window.location.href = "giohang.html";
}

export async function huyDon(maDonHang) {
  if (!confirm("Bạn chắc chắn muốn hủy đơn hàng này? Không thể hoàn tác.")) return;
  const maNguoiDung = maNguoiDungHienTai();
  const luc = new Date().toISOString();
  const { error: loi } = await supabase.from("don_hang").update({ trang_thai: "cancelled", nguoi_huy: "customer", ngay_huy: luc }).eq("id", maDonHang);
  if (maNguoiDungHienTai() !== maNguoiDung) return;
  if (loi) { hienThongBaoTrongTrang("error", "Lỗi: " + loi.message); return; }
  const don = duLieuTrang.danhSachDon.find(o => o.id === maDonHang);
  if (don) { don.trang_thai = "cancelled"; don.nguoi_huy = "customer"; don.ngay_huy = luc; }
  hienThongBaoTrongTrang("ok", "Đã hủy đơn hàng.", 3000);
}
