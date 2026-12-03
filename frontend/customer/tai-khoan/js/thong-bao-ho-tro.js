// Trang customer/tai-khoan.html — THÔNG BÁO và YÊU CẦU HỖ TRỢ (bảo hành, khiếu nại, báo giá): danh sách, tin nhắn trao đổi, ảnh đính kèm.
import { supabase, maHoaHtml, urlAnhAnToan, taiNhieuAnhLen, xoaAnhDaTai } from "../../../js/dung-chung/core.js";
import { NHAN_LOAI_YEU_CAU } from "../../../js/dung-chung/nghiep-vu-don.js";
import { duLieuTrang, hienThiTrang, maNguoiDungHienTai } from "./chung.js";

const NHAN_TRANG_THAI_YEU_CAU = { new: "Mới gửi", processing: "Đang xử lý", resolved: "Hoàn tất", cancelled: "Đã hủy", waiting_response: "Đang xử lý", responded: "Đang xử lý", unresolvable: "Đã hủy" };

const dangGuiTinNhan = new Set();        // mã yêu cầu đang gửi tin nhắn, chống bấm gửi 2 lần

export async function taiThongBao() {
  const maNguoiDung = maNguoiDungHienTai();
  const { data: duLieu } = await supabase.from("thong_bao").select("*").order("ngay_tao", { ascending: false }).limit(30);
  if (maNguoiDungHienTai() !== maNguoiDung) return;
  duLieuTrang.danhSachThongBao = duLieu || [];
}

export async function taiYeuCauCuaToi() {
  if (!duLieuTrang.phien) return;
  const maNguoiDung = maNguoiDungHienTai();
  const { data: duLieu, error: loi } = await supabase.from("yeu_cau_bao_gia").select("*").eq("khach_hang_id", maNguoiDung).order("ngay_tao", { ascending: false }).limit(20);
  if (loi) console.error("Không tải được yêu cầu hỗ trợ:", loi.message);
  if (maNguoiDungHienTai() !== maNguoiDung) return;
  duLieuTrang.yeuCauCuaToi = duLieu || [];
  // Đang mở một yêu cầu thì tải luôn tin nhắn mới nhất của nó.
  const maDangXem = duLieuTrang.maYeuCauDangXem;
  if (maDangXem && duLieuTrang.yeuCauCuaToi.some(q => q.id === maDangXem)) await taiTinNhanYeuCau(maDangXem);
}

export async function taiTinNhanYeuCau(maYeuCau) {
  const maNguoiDung = maNguoiDungHienTai();
  const { data: duLieu, error: loi } = await supabase.from("tin_nhan_ho_tro").select("*").eq("yeu_cau_id", maYeuCau).order("ngay_tao", { ascending: true });
  if (loi) { console.error("Không tải được tin nhắn hỗ trợ:", loi.message); return; }
  if (maNguoiDungHienTai() !== maNguoiDung) return;
  duLieuTrang.tinNhanYeuCauDaTai[maYeuCau] = duLieu || [];
}

// ---- Thông báo ----
export function hienThiThongBao() {
  const tatCa = duLieuTrang.danhSachThongBao;
  const soChuaDoc = tatCa.filter(n => !n.da_doc).length;
  const dangMoRong = duLieuTrang.moRongThongBao;
  const danhSach = dangMoRong ? tatCa.slice(0, 15) : tatCa.slice(0, 3);

  let phanDanhSach = `<p style="font-size:13px;color:var(--steel);margin:0">Chưa có thông báo nào.</p>`;
  if (tatCa.length > 0) {
    const cacDong = danhSach.map(n => `
        <div data-action="doc-thong-bao" data-id="${n.id}" class="acc-notif-item ${n.da_doc ? "read" : "unread"}">
          <span class="ic">${n.da_doc ? "🔔" : "🟠"}</span>
          <div style="min-width:0">
            <p class="acc-notif-msg">${maHoaHtml(n.noi_dung_thong_bao)}</p>
            <p class="acc-notif-time">${new Date(n.ngay_tao).toLocaleString("vi-VN")}</p>
          </div>
        </div>`).join("");
    const nutXemThem = tatCa.length > 3 ? `<p class="gh-clear-link" id="btnToggleNotif" data-action="bat-tat-thong-bao" style="margin:10px 0 0;text-align:center">${dangMoRong ? "Thu gọn ▲" : `Xem tất cả (${tatCa.length}) →`}</p>` : "";
    phanDanhSach = `
      <div style="max-height:${dangMoRong ? "340px" : "none"};overflow-y:${dangMoRong ? "auto" : "visible"}">${cacDong}</div>
      ${nutXemThem}`;
  }

  const soMoi = soChuaDoc > 0 ? ` <span style="color:var(--amber)">(${soChuaDoc} mới)</span>` : "";
  const nutDocHet = soChuaDoc > 0 ? `<span class="gh-clear-link" id="btnMarkAllRead" data-action="doc-het">Đánh dấu đã đọc hết</span>` : "";
  return `
    <div class="acc-list-title">
      <p>🔔 Thông báo${soMoi}</p>
      ${nutDocHet}
    </div>
    ${phanDanhSach}`;
}

// ---- Yêu cầu hỗ trợ ----
// Giữ đủ 7 nhãn trạng thái gốc, chỉ rút gọn về 3 màu: xanh = xong, đỏ = hủy / không xử lý được, vàng = đang diễn ra.
function mauChamTrangThaiYeuCau(trangThai) {
  if (trangThai === "resolved") return "var(--ok)";
  if (trangThai === "cancelled" || trangThai === "unresolvable") return "var(--danger)";
  return "var(--amber)";
}

export function hienThiYeuCauCuaToi() {
  const tatCa = duLieuTrang.yeuCauCuaToi;
  if (tatCa.length === 0) return "";
  const dangMoRong = duLieuTrang.moRongYeuCauCuaToi;
  const danhSach = dangMoRong ? tatCa : tatCa.slice(0, 3);
  const cacDong = danhSach.map(q => `
        <div data-action="xem-yeu-cau" data-id="${q.id}" class="acc-req-item" title="Bấm để xem chi tiết">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span>${maHoaHtml(NHAN_LOAI_YEU_CAU[q.loai_yeu_cau] || q.loai_yeu_cau)}</span>
            <span style="font-size:11px;font-weight:700;color:var(--graphite)"><span class="acc-req-status-dot" style="background:${mauChamTrangThaiYeuCau(q.trang_thai)}"></span>${maHoaHtml(NHAN_TRANG_THAI_YEU_CAU[q.trang_thai] || q.trang_thai)}</span>
          </div>
          <p class="acc-req-title">${maHoaHtml(q.ghi_chu) || ""}</p>
          <div class="acc-req-meta">
            <span class="acc-req-time">${new Date(q.ngay_tao).toLocaleDateString("vi-VN")}</span>
            <span style="font-size:11px;color:var(--blueprint);font-weight:700">Xem chi tiết →${q.ket_qua_xu_ly ? " · Đã có phản hồi" : ""}</span>
          </div>
        </div>`).join("");
  const nutXemThem = tatCa.length > 3 ? `<p class="gh-clear-link" id="btnToggleRequests" data-action="bat-tat-yeu-cau" style="margin:10px 0 0;text-align:center">${dangMoRong ? "Thu gọn ▲" : `Xem tất cả (${tatCa.length}) ▼`}</p>` : "";
  return `
    <div class="acc-list-title"><p>📋 Yêu cầu hỗ trợ</p></div>
    <div style="max-height:${dangMoRong ? "420px" : "none"};overflow-y:${dangMoRong ? "auto" : "visible"}">${cacDong}</div>
    ${nutXemThem}`;
}

// Gom tin nhắn của 1 yêu cầu theo thứ tự hiển thị. Yêu cầu cũ lưu tin trong du_lieu_loai.messages;
// yêu cầu mới có tin đầu nằm sẵn trong bảng tin_nhan_ho_tro (RPC tạo) nên không dựng thêm từ ghi_chu để khỏi lặp.
function tinNhanYeuCau(q) {
  const duLieuLoaiYeuCau = q.du_lieu_loai || {};
  const daLuu = (duLieuTrang.tinNhanYeuCauDaTai[q.id] || []).map(m => ({
    role: m.loai_nguoi_gui === "staff" ? "staff" : "customer", text: m.noi_dung,
    images: Array.isArray(m.tep_dinh_kem) ? m.tep_dinh_kem : [], created_at: m.ngay_tao
  }));
  const cu = Array.isArray(duLieuLoaiYeuCau.messages) ? [...duLieuLoaiYeuCau.messages] : [];
  if (!cu.length) {
    const ghiChu = (q.ghi_chu || "").trim();
    const daCoTinDau = daLuu.some(m => m.role === "customer" && (m.text || "").trim() === ghiChu);
    if (!daCoTinDau) cu.push({ role: "customer", text: q.ghi_chu || "", created_at: q.ngay_tao });
    if (q.ket_qua_xu_ly && !daLuu.some(m => m.role === "staff" && (m.text || "").trim() === q.ket_qua_xu_ly.trim())) cu.push({ role: "staff", text: q.ket_qua_xu_ly, created_at: q.ngay_xu_ly_xong });
  }
  return [...cu, ...daLuu];
}

function veTinNhanYeuCau(m) {
  const laKhach = m.role === "customer";
  // Địa chỉ ảnh do người gửi cung cấp nên phải kiểm tra: không hợp lệ (javascript:, http thường...) thì không hiện ảnh đó.
  const cacAnh = (Array.isArray(m.images) ? m.images : []).map(x => {
    const url = urlAnhAnToan(x?.url);
    if (!url) return "";
    return `<a href="${url}" target="_blank" rel="noopener"><img src="${url}" alt="Ảnh minh họa" style="max-width:180px;max-height:140px;object-fit:cover;border-radius:7px;margin:6px 6px 0 0;border:1px solid var(--line-soft)"></a>`;
  }).join("");
  const gio = m.created_at ? new Date(m.created_at).toLocaleString("vi-VN") : "";
  return `<div style="padding:10px 12px;margin:8px 0;border-radius:8px;background:${laKhach ? "#f7f8fa" : "#f0f9f4"};border:1px solid var(--line-soft)">
    <b style="font-size:12px">${laKhach ? "Bạn" : "ABA"}</b><span style="float:right;font-size:10.5px;color:var(--steel)">${gio}</span>
    <div style="font-size:14px;line-height:1.55;margin-top:5px;white-space:pre-wrap">${maHoaHtml(m.text || "")}</div>${cacAnh ? `<div>${cacAnh}</div>` : ""}
  </div>`;
}

// Modal chi tiết 1 yêu cầu: chữ to, dễ đọc hơn khung nhỏ trong danh sách.
export function hienThiHopChiTietYeuCau() {
  const q = duLieuTrang.yeuCauCuaToi.find(x => x.id === duLieuTrang.maYeuCauDangXem);
  if (!q) return "";
  const cacTinNhan = tinNhanYeuCau(q).map(veTinNhanYeuCau).join("");
  // Yêu cầu đã hủy thì không trao đổi thêm được.
  const phanTraoDoi = q.trang_thai === "cancelled" ? "" : `
    <div style="margin-top:12px;border-top:1px solid var(--line-soft);padding-top:12px">
      <label class="field-label">Trao đổi thêm</label>
      <textarea id="requestFollowupText" rows="3" placeholder="Nếu vấn đề chưa được giải quyết, hãy hỏi thêm tại đây..."></textarea>
      <div style="margin-top:8px">
        <input id="requestFollowupImages" type="file" accept="image/jpeg,image/png,image/webp" multiple>
        <p style="font-size:11px;color:var(--steel);margin:4px 0">Có thể gửi tối đa 3 ảnh, mỗi ảnh tối đa 5MB.</p>
      </div>
      <button class="btn" id="btnRequestFollowup" data-action="gui-tin-nhan" data-id="${q.id}">Gửi trao đổi</button>
    </div>`;
  return `<div class="modal-bg" id="requestDetailBg" data-action="dong-yeu-cau"><div class="modal" style="max-width:600px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h2 style="font-size:18px;margin:0">${maHoaHtml(NHAN_LOAI_YEU_CAU[q.loai_yeu_cau] || q.loai_yeu_cau)}</h2><span>${maHoaHtml(NHAN_TRANG_THAI_YEU_CAU[q.trang_thai] || q.trang_thai)}</span></div>
    <p style="font-size:11.5px;color:var(--steel);margin:0 0 10px">Yêu cầu tạo ${new Date(q.ngay_tao).toLocaleString("vi-VN")}</p>
    <div style="max-height:330px;overflow:auto">${cacTinNhan}</div>
    ${phanTraoDoi}
    <div style="text-align:right;margin-top:10px"><button class="btn ghost" id="closeRequestDetail" data-action="dong-yeu-cau">Đóng</button></div>
  </div></div>`;
}

// ---- Thông báo ----
export async function danhDauThongBaoDaDoc(maThongBao) {
  const maNguoiDung = maNguoiDungHienTai();
  await supabase.from("thong_bao").update({ da_doc: true }).eq("id", maThongBao);
  if (maNguoiDungHienTai() !== maNguoiDung) return;
  const thongBao = duLieuTrang.danhSachThongBao.find(n => n.id === maThongBao);
  if (thongBao) thongBao.da_doc = true;
  hienThiTrang();
  // Thông báo có đường dẫn dạng "...#phan-neo" thì cuộn tới phần đó.
  const phanNeo = thongBao?.duong_dan?.split("#")[1];
  if (phanNeo) setTimeout(() => document.getElementById(phanNeo)?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
}

export async function danhDauTatCaDaDoc() {
  const chuaDoc = duLieuTrang.danhSachThongBao.filter(n => !n.da_doc);
  if (chuaDoc.length === 0) return;
  const maNguoiDung = maNguoiDungHienTai();
  await supabase.from("thong_bao").update({ da_doc: true }).in("id", chuaDoc.map(n => n.id));
  if (maNguoiDungHienTai() !== maNguoiDung) return;
  duLieuTrang.danhSachThongBao.forEach(n => { n.da_doc = true; });
  hienThiTrang();
}

// ---- Yêu cầu hỗ trợ: gửi tin nhắn / ảnh bổ sung ----
// Tải tối đa 3 ảnh (mỗi ảnh <= 5MB) bằng taiNhieuAnhLen trong core.js (ảnh nào lỗi thì các ảnh đã tải trong lần này bị xóa).
// Lỗi thì báo cho người dùng và trả về null.
async function taiAnhYeuCau(maYeuCau, cacTep) {
  try {
    return await taiNhieuAnhLen(supabase, maYeuCau, "customer", cacTep);
  } catch (e) {
    alert("Không tải được ảnh: " + (e.message || e));
    return null;
  }
}

export async function guiTinNhanTiep(maYeuCau) {
  if (dangGuiTinNhan.has(maYeuCau)) return;
  dangGuiTinNhan.add(maYeuCau);
  const nutGui = document.getElementById("btnRequestFollowup");
  if (nutGui) { nutGui.disabled = true; nutGui.textContent = "Đang gửi..."; }

  const maNguoiDung = maNguoiDungHienTai();
  try {
    const yeuCau = duLieuTrang.yeuCauCuaToi.find(q => q.id === maYeuCau);
    if (!yeuCau || !duLieuTrang.phien) return;
    const noiDung = document.getElementById("requestFollowupText")?.value.trim() || "";
    const cacTep = document.getElementById("requestFollowupImages")?.files || [];
    if (!noiDung && !cacTep.length) { alert("Hãy nhập nội dung hoặc chọn ảnh."); return; }

    const cacAnh = await taiAnhYeuCau(maYeuCau, cacTep);
    if (cacAnh === null) return;
    if (maNguoiDungHienTai() !== maNguoiDung) { await xoaAnhDaTai(supabase, cacAnh); return; }   // đã đổi tài khoản: bỏ ảnh vừa tải

    const { data: tinNhanMoi, error: loi } = await supabase.from("tin_nhan_ho_tro").insert({
      yeu_cau_id: maYeuCau, loai_nguoi_gui: "customer", nguoi_gui_id: duLieuTrang.phien.user.id,
      noi_dung: noiDung || (cacAnh.length ? "Đã gửi ảnh đính kèm." : ""), tep_dinh_kem: cacAnh
    }).select("*").single();
    if (loi) {
      await xoaAnhDaTai(supabase, cacAnh);   // tin nhắn không lưu được thì ảnh vừa tải lên không còn ai dùng
      alert("Không gửi được tin nhắn: " + loi.message);
      return;
    }
    if (maNguoiDungHienTai() !== maNguoiDung) return;

    duLieuTrang.tinNhanYeuCauDaTai[maYeuCau] = [...(duLieuTrang.tinNhanYeuCauDaTai[maYeuCau] || []), tinNhanMoi];
    duLieuTrang.maYeuCauDangXem = maYeuCau;
    await taiYeuCauCuaToi();
    hienThiTrang();
  } finally {
    dangGuiTinNhan.delete(maYeuCau);
    const nutHienTai = document.getElementById("btnRequestFollowup");   // sau khi vẽ lại, nút là phần tử mới
    if (nutHienTai) { nutHienTai.disabled = false; nutHienTai.textContent = "Gửi trao đổi"; }
  }
}
