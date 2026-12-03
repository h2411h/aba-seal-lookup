// Trang staff/bao-gia.html — TRAO ĐỔI TIN NHẮN giữa nhân viên và khách: dựng lịch sử, hiển thị, gửi phản hồi kèm ảnh, chống gửi trùng.
import { hienThongBaoNhanh } from "../../js/nhan-vien-chung.js";
import { maHoaHtml, urlAnhAnToan, taiNhieuAnhLen, xoaAnhDaTai } from "../../../js/dung-chung/core.js";
import { duLieuTrang, nguCanh } from "./bao-gia-state.js";
import { taiYeuCau } from "./bao-gia-data.js";
import { yeuCauDaDong } from "./bao-gia-utils.js";
import { dungMau } from "./bao-gia-mau.js";

// ===== TRAO ĐỔI TIN NHẮN =====
// Trao đổi tin nhắn giữa nhân viên và khách trong từng yêu cầu (hiển thị, gửi trả lời, chống gửi trùng).


export function layTinNhanYeuCau(q) {
  const duLieuLoaiYeuCau = q.du_lieu_loai || {};
  const daLuu = (q._dbMessages || []).map(m => ({ role:m.loai_nguoi_gui === 'staff' ? 'staff' : 'customer', text:m.noi_dung, images:Array.isArray(m.tep_dinh_kem) ? m.tep_dinh_kem : [], created_at:m.ngay_tao }));
  const cu = Array.isArray(duLieuLoaiYeuCau.messages) ? [...duLieuLoaiYeuCau.messages] : [];
  if (!cu.length) {
    // Tin đầu tiên của yêu cầu mới đã nằm trong tin_nhan_ho_tro -> không dựng thêm từ ghi_chu để tránh lặp.
    const ghiChu = (q.ghi_chu || '').trim();
    const daCoTinDau = daLuu.some(m => m.role === 'customer' && (m.text || '').trim() === ghiChu);
    if (!daCoTinDau) cu.push({ role:'customer', text:q.ghi_chu || '', created_at:q.ngay_tao });
    if (q.ket_qua_xu_ly && !daLuu.some(m => m.role === 'staff' && (m.text || '').trim() === q.ket_qua_xu_ly.trim())) cu.push({ role:'staff', text:q.ket_qua_xu_ly, created_at:q.ngay_xu_ly_xong });
  }
  return [...cu, ...daLuu];
}

function veTinNhanNhanVien(q) {
  return layTinNhanYeuCau(q).map(m => {
    const khachHang = m.role === 'customer';
    // Địa chỉ ảnh do khách cung cấp nên phải kiểm tra: không hợp lệ (javascript:, http thường...) thì không hiện ảnh đó.
    const cacAnh = (Array.isArray(m.images) ? m.images : []).map(x => {
      const url = urlAnhAnToan(x?.url);
      return url ? dungMau('tpl-tin-nhan-anh', { urlHtml: url }) : '';  // urlAnhAnToan đã mã hóa sẵn
    }).join('');
    return dungMau('tpl-tin-nhan', {
      nen: khachHang ? '#f7f8fa' : '#f0f9f4',
      nguoiGui: khachHang ? 'Khách hàng' : 'ABA',
      luc: m.created_at ? new Date(m.created_at).toLocaleString('vi-VN') : '',
      noiDung: m.text || '',
      cacAnhHtml: cacAnh ? dungMau('tpl-tin-nhan-anh-khung', { anhHtml: cacAnh }) : ''
    });
  }).join('');
}

export function hienThiTraoDoi(q) {
  const tinNhanHtml = veTinNhanNhanVien(q);
  return yeuCauDaDong(q)
    ? dungMau('tpl-trao-doi-dong', { tinNhanHtml })
    : dungMau('tpl-trao-doi-mo', { id: q.id, tinNhanHtml });
}

const dangGuiPhanHoi = new Set();

export async function guiPhanHoiNhanVien(id) {
  if (dangGuiPhanHoi.has(id)) return;
  dangGuiPhanHoi.add(id);
  const nutBam = document.querySelector(`[data-send-request-reply="${id}"]`);
  if (nutBam) { nutBam.disabled = true; nutBam.dataset.originalText = nutBam.textContent; nutBam.textContent = 'Đang gửi...'; }
  try { await guiPhanHoiNhanVienMotLan(id); }
  finally {
    dangGuiPhanHoi.delete(id);
    const nutHienTai = document.querySelector(`[data-send-request-reply="${id}"]`);
    if (nutHienTai) { nutHienTai.disabled = false; nutHienTai.textContent = nutHienTai.dataset.originalText || 'Gửi phản hồi'; }
  }
}

async function guiPhanHoiNhanVienMotLan(id) {
  const q = duLieuTrang.danhSachBaoGia.find(x => x.id === id); if (!q) return;
  const chu = document.querySelector(`[data-request-reply="${id}"]`)?.value.trim() || '';
  const cacTep = document.querySelector(`[data-request-images="${id}"]`)?.files || [];
  if (!chu && !cacTep.length) { hienThongBaoNhanh('Hãy nhập phản hồi hoặc chọn ảnh.'); return; }
  let cacAnh=[];
  try {
    // taiNhieuAnhLen (core.js): ảnh nào lỗi thì các ảnh đã tải trong lần này bị xóa.
    cacAnh = await taiNhieuAnhLen(nguCanh.supabase, id, 'staff', cacTep);
  } catch(e) { hienThongBaoNhanh('Không tải được ảnh: '+(e.message||e)); return; }
  const { error: loi } = await nguCanh.supabase.from('tin_nhan_ho_tro').insert({
    yeu_cau_id:id, loai_nguoi_gui:'staff', nguoi_gui_id:nguCanh.staff.id,
    noi_dung:chu || (cacAnh.length ? 'Đã gửi ảnh đính kèm.' : ''), tep_dinh_kem:cacAnh
  });
  if(loi){
    await xoaAnhDaTai(nguCanh.supabase, cacAnh);   // tin nhắn không lưu được thì ảnh vừa tải lên không còn ai dùng
    const bi_chan = /row-level security/i.test(loi.message);
    hienThongBaoNhanh(bi_chan ? 'Không gửi được: yêu cầu này đã đóng hoặc đang do nhân viên khác phụ trách.' : 'Không gửi được phản hồi: '+loi.message);
    await taiYeuCau(); return;
  }
  hienThongBaoNhanh('✓ Đã gửi phản hồi cho khách'); await taiYeuCau();
}
