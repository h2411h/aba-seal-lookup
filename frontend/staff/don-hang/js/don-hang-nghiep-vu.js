// Trang staff/don-hang.html — NGHIỆP VỤ: ghi kết quả giao hàng, trả hàng, nhận hàng về kho, in hóa đơn, xuất Excel.
import { maDon as maDonChung, CAC_TRANG_THAI, DIA_CHI_CONG_TY, TEN_CONG_TY } from "../../../js/dung-chung/nghiep-vu-don.js";
import { hienThongBaoNhanh, xuatRaExcel } from "../../js/nhan-vien-chung.js";
import { dinhDangTien, maHoaHtml } from "../../../js/dung-chung/core.js";
import { duLieuTrang, hienThiTrang, isoSangNgayGio, layNhanTrangThai, nguCanh, taiDonHang, taiLichSuDon } from "./don-hang-data.js";
import { dienMau } from "./don-hang-modal.js";

// ===== GIAO HÀNG / TRẢ HÀNG =====
// Xử lý giao hàng: giao hàng loạt, hoàn tất đơn, ghi nhận và xử lý trả hàng sau giao.

export async function luuKetQuaGiaoHang() {
  const maDonHang = duLieuTrang.maDonGiaoHangLoat;
  const don = duLieuTrang.danhSachDon.find(o => o.id === maDonHang);
  if (!don) return;
  const mucDangCho = (don.chi_tiet_don_hang || []).filter(it => it.trang_thai_giao_hang === 'pending');
  if (!mucDangCho.length) { hienThongBaoNhanh("Đơn hàng không còn sản phẩm chờ giao."); duLieuTrang.maDonGiaoHangLoat = null; hienThiTrang(); return; }

  const cacDong = mucDangCho.map(it => {
    const oSoLuong = document.querySelector(`[data-batch-qty="${it.id}"]`);
    const oLyDo = document.querySelector(`[data-batch-reason="${it.id}"]`);
    const daDat = Number(it.so_luong || 0);
    const daNhan = Math.round(Number(oSoLuong?.value));
    return { it, ordered: daDat, received: daNhan, reason: (oLyDo?.value || '').trim() };
  });

  for (const dong of cacDong) {
    if (!Number.isInteger(dong.received) || dong.received < 0 || dong.received > dong.ordered) {
      hienThongBaoNhanh(`Số lượng không hợp lệ ở ${dong.it.san_pham?.ma_san_pham || 'sản phẩm'}.`);
      return;
    }
    if (dong.received < dong.ordered && !dong.reason) dong.reason = dong.received === 0 ? 'Khách từ chối nhận' : 'Khách nhận thiếu';
  }

  const nutLuu = document.getElementById('batchDeliverySave');
  if (nutLuu) {
    nutLuu.disabled = true;
    nutLuu.textContent = '⏳ Đang lưu kết quả...';
  }
  // Đóng modal ngay khi bắt đầu lưu để người dùng thấy thao tác đã được nhận.
  duLieuTrang.maDonGiaoHangLoat = null;
  hienThiTrang();

  // Cập nhật từng dòng sản phẩm trong một lần thao tác của nhân viên.
  for (const dong of cacDong) {
    const trangThaiGiao = dong.received === dong.ordered ? 'delivered' : dong.received === 0 ? 'refused' : 'partially_delivered';
    const { error: loi } = await nguCanh.supabase.from('chi_tiet_don_hang').update({
      trang_thai_giao_hang: trangThaiGiao,
      so_luong_da_giao: dong.received,
      ly_do_tu_choi: dong.received < dong.ordered ? dong.reason : null,
      ngay_tu_choi: dong.received < dong.ordered ? new Date().toISOString() : null
    }).eq('id', dong.it.id);
    if (loi) { hienThongBaoNhanh('Lỗi cập nhật ' + (dong.it.san_pham?.ma_san_pham || 'sản phẩm') + ': ' + loi.message); hienThongBaoNhanh('Bạn có thể mở lại đơn để thử lại.'); return; }

    const soLuongDaTra = dong.ordered - dong.received;
    if (soLuongDaTra > 0) {
      // CHƯA cộng kho: hàng còn trên tay shipper. Chỉ ghi phiếu "chờ về kho"; kho chỉ tăng khi nhân viên
      // bấm "Đã nhận hàng về kho" (hàm nhanHangVeKho bên dưới).
      const { error: loiCho } = await nguCanh.supabase.from('hang_cho_ve_kho').insert({
        don_hang_id: maDonHang, chi_tiet_don_hang_id: dong.it.id, san_pham_id: dong.it.san_pham?.id,
        so_luong: soLuongDaTra, ly_do: dong.reason || null
      });
      if (loiCho) { hienThongBaoNhanh('⚠️ Đã cập nhật giao hàng nhưng lỗi ghi phiếu hàng chờ về kho ' + (dong.it.san_pham?.ma_san_pham || '') + ': ' + loiCho.message); }
    }
  }

  const tatCaMucHang = don.chi_tiet_don_hang || [];
  const cacDongCuoi = tatCaMucHang.map(it => {
    const dongDaDoi = cacDong.find(r => r.it.id === it.id);
    return dongDaDoi ? { ...it, trang_thai_giao_hang: dongDaDoi.received === dongDaDoi.ordered ? 'delivered' : dongDaDoi.received === 0 ? 'refused' : 'partially_delivered', so_luong_da_giao: dongDaDoi.received } : it;
  });
  const tamTinhMoi = cacDongCuoi.reduce((tongCong, it) => {
    const soLuong = Number(it.so_luong_da_giao ?? (it.trang_thai_giao_hang === 'pending' ? 0 : it.so_luong) ?? 0);
    return tongCong + Number(it.don_gia || 0) * soLuong;
  }, 0);
  const tongChietKhauCu = Number(don.tien_giam_gia || 0) + Number(don.tien_chiet_khau_so_luong || 0);
  const tongChietKhauMoi = Math.min(tongChietKhauCu, tamTinhMoi);
  const chietKhauMoi = Math.min(Number(don.tien_giam_gia || 0), tongChietKhauMoi);
  const chietKhauSoLuongMoi = tongChietKhauMoi - chietKhauMoi;
  const tyLeThue = Number(don.thue_suat || 10);
  const thueMoi = Math.round((tamTinhMoi - tongChietKhauMoi) * tyLeThue / 100);
  const tongMoi = tamTinhMoi - tongChietKhauMoi + thueMoi + Number(don.phi_van_chuyen || 0);
  const coVanDe = cacDongCuoi.some(it => it.trang_thai_giao_hang === 'refused' || it.trang_thai_giao_hang === 'partially_delivered');
  const tatCaBiTuChoi = cacDongCuoi.length > 0 && cacDongCuoi.every(it => it.trang_thai_giao_hang === 'refused');
  const trangThaiDonMoi = tatCaBiTuChoi ? 'delivery_failed' : coVanDe ? 'partially_delivered' : 'completed';

  const { error: loiDon } = await nguCanh.supabase.from('don_hang').update({
    tien_hang: tamTinhMoi,
    tien_giam_gia: chietKhauMoi,
    tien_chiet_khau_so_luong: chietKhauSoLuongMoi,
    tien_thue: thueMoi,
    tong_tien: tongMoi,
    trang_thai: trangThaiDonMoi
  }).eq('id', maDonHang);
  if (loiDon) { hienThongBaoNhanh('Lỗi cập nhật đơn hàng: ' + loiDon.message); hienThongBaoNhanh('Bạn có thể mở lại đơn để thử lại.'); return; }

  duLieuTrang.maDonGiaoHangLoat = null;
  hienThongBaoNhanh(trangThaiDonMoi === 'completed' ? '✓ Đã giao đủ và hoàn tất đơn hàng' : '✓ Đã ghi nhận giao hàng. Phần khách không nhận đang CHỜ VỀ KHO — khi hàng về tới cửa hàng, mở đơn bấm "Đã nhận hàng về kho".');
  await taiDonHang();
}

export async function hoanTatGiaoHang(maDonHang) {
  const don = duLieuTrang.danhSachDon.find(o => o.id === maDonHang);
  if (!don) return;
  const mucDangCho = (don.chi_tiet_don_hang || []).filter(it => it.trang_thai_giao_hang === "pending");
  if (!mucDangCho.length) {
    hienThongBaoNhanh("Đơn hàng không còn sản phẩm chờ giao.");
    return;
  }
  if (!confirm("Xác nhận khách nhận đủ các sản phẩm còn lại và hoàn tất đơn hàng?")) return;
  for (const it of mucDangCho) {
    const { error: loi } = await nguCanh.supabase.from("chi_tiet_don_hang").update({
      trang_thai_giao_hang: "delivered",
      so_luong_da_giao: it.so_luong,
      ly_do_tu_choi: null,
      ngay_tu_choi: null
    }).eq("id", it.id);
    if (loi) { hienThongBaoNhanh("Lỗi cập nhật sản phẩm: " + loi.message); return; }
  }
  const { error: loiDon } = await nguCanh.supabase.from("don_hang").update({ trang_thai: "completed" }).eq("id", maDonHang);
  if (loiDon) { hienThongBaoNhanh("Lỗi hoàn tất đơn: " + loiDon.message); return; }
  hienThongBaoNhanh("✓ Đã xác nhận giao đủ và hoàn tất đơn hàng");
  await taiDonHang();
  if (duLieuTrang.maDonDangMo === maDonHang) await taiLichSuDon(maDonHang);
}

export async function ghiNhanTraHangSauGiao(maDonHang) {
  const don = duLieuTrang.danhSachDon.find(o => o.id === maDonHang);
  if (!don) return;
  const cacLanTra = [];
  document.querySelectorAll("[data-return-qty]").forEach(oNhap => {
    const soLuong = Math.round(Number(oNhap.value || 0));
    if (soLuong <= 0) return;
    const mucHang = (don.chi_tiet_don_hang || []).find(it => it.id === oNhap.getAttribute("data-return-qty"));
    const noiDungLyDo = document.querySelector(`[data-return-reason="${oNhap.getAttribute("data-return-qty")}"]`)?.value || "";
    if (mucHang) cacLanTra.push({ item: mucHang, qty: soLuong, reason: noiDungLyDo });
  });
  if (!cacLanTra.length) { hienThongBaoNhanh("Hãy nhập số lượng trả cho ít nhất một sản phẩm."); return; }
  for (const r of cacLanTra) {
    const toiDa = Number(r.item.so_luong_da_giao || r.item.so_luong);
    if (!Number.isInteger(r.qty) || r.qty < 1 || r.qty > toiDa) { hienThongBaoNhanh(`Số lượng trả của ${r.item.san_pham?.ma_san_pham || 'sản phẩm'} không hợp lệ.`); return; }
    if (!r.reason) { hienThongBaoNhanh(`Hãy chọn lý do trả hàng cho ${r.item.san_pham?.ma_san_pham || 'sản phẩm'}.`); return; }
  }
  const daCo = don.yeu_cau_tra_hang || [];
  const choTheoMucHang = new Map();
  daCo.filter(x => x.trang_thai === 'pending' || x.trang_thai === 'approved').forEach(x => {
    choTheoMucHang.set(x.chi_tiet_don_hang_id, (choTheoMucHang.get(x.chi_tiet_don_hang_id) || 0) + Number(x.so_luong || 0));
  });
  for (const r of cacLanTra) {
    const daGiao = Number(r.item.so_luong_da_giao || r.item.so_luong);
    if ((choTheoMucHang.get(r.item.id) || 0) + r.qty > daGiao) {
      hienThongBaoNhanh(`Sản phẩm ${r.item.san_pham?.ma_san_pham || ''} đã có yêu cầu trả đang xử lý vượt quá số lượng có thể trả.`);
      return;
    }
  }
  const goiDuLieu = cacLanTra.map(r => ({
    don_hang_id: maDonHang,
    chi_tiet_don_hang_id: r.item.id,
    khach_hang_id: don.khach_hang_id,
    san_pham_id: r.item.san_pham?.id,
    so_luong: r.qty,
    ly_do: r.reason,
    trang_thai: 'pending',
    ghi_chu: `Yêu cầu trả sau giao — đơn ${maDonChung(don)} — SP ${r.item.san_pham?.ma_san_pham || ''}`
  }));
  const { error: loi } = await nguCanh.supabase.from('yeu_cau_tra_hang').insert(goiDuLieu).select('id');
  if (loi) { hienThongBaoNhanh('Không tạo được yêu cầu trả hàng: ' + loi.message); return; }
  duLieuTrang.maDonDangTraHang = null;
  hienThongBaoNhanh(`✓ Đã tạo ${cacLanTra.length} yêu cầu trả hàng. Chưa cộng lại kho cho đến khi xác nhận đã nhận hàng.`);
  await taiDonHang();
}

export async function nhanYeuCauTraHang(maYeuCau, maDonHang) {
  const don = duLieuTrang.danhSachDon.find(o => o.id === maDonHang);
  const yeuCau = don?.yeu_cau_tra_hang?.find(r => r.id === maYeuCau);
  if (!don || !yeuCau) return;
  if (!['pending', 'approved'].includes(yeuCau.trang_thai)) {
    hienThongBaoNhanh('Yêu cầu này không còn ở trạng thái có thể tiếp nhận.');
    return;
  }
  if (!confirm(`Xác nhận đã nhận ${yeuCau.so_luong} sản phẩm ${yeuCau.san_pham?.ma_san_pham || ''} về kho?`)) return;

  const { error: loi } = await nguCanh.supabase.rpc('receive_return_request', { p_request_id: maYeuCau });
  if (loi) {
    hienThongBaoNhanh('Không thể tiếp nhận hàng trả: ' + loi.message);
    return;
  }

  hienThongBaoNhanh('✓ Đã xác nhận nhận hàng trả, cập nhật kho và điều chỉnh đơn hàng.');
  await taiDonHang();
}

export async function tuChoiYeuCauTraHang(maYeuCau, maDonHang) {
  const don = duLieuTrang.danhSachDon.find(o => o.id === maDonHang);
  const yeuCau = don?.yeu_cau_tra_hang?.find(r => r.id === maYeuCau);
  if (!yeuCau || yeuCau.trang_thai !== 'pending') return;
  const noiDungLyDo = prompt('Lý do từ chối yêu cầu trả hàng:', 'Không đủ điều kiện trả hàng');
  if (noiDungLyDo === null) return;
  const ghiChu = noiDungLyDo.trim();
  if (!ghiChu) { hienThongBaoNhanh('Cần nhập lý do từ chối.'); return; }
  const { error: loi } = await nguCanh.supabase.from('yeu_cau_tra_hang').update({
    trang_thai: 'rejected', nguoi_xu_ly: nguCanh.staff.id, ngay_xu_ly: new Date().toISOString(), ghi_chu: ghiChu
  }).eq('id', maYeuCau);
  if (loi) { hienThongBaoNhanh('Không thể từ chối yêu cầu: ' + loi.message); return; }
  hienThongBaoNhanh('Đã từ chối yêu cầu trả hàng.');
  await taiDonHang();
}

// Xác nhận hàng khách không nhận ĐÃ về tới cửa hàng -> mới cộng kho (hàm DB nhan_hang_ve_kho ghi giao dịch customer_return).
export async function nhanHangVeKho(maCho, maDonHang) {
  const don = duLieuTrang.danhSachDon.find(o => o.id === maDonHang);
  const w = don?.hang_cho_ve_kho?.find(x => x.id === maCho);
  if (!w || w.trang_thai !== 'pending') return;
  if (!confirm(`Xác nhận đã nhận ${w.so_luong} sản phẩm ${w.san_pham?.ma_san_pham || ''} về cửa hàng và cộng vào kho?`)) return;
  const { error: loi } = await nguCanh.supabase.rpc('nhan_hang_ve_kho', { p_id: maCho });
  if (loi) { hienThongBaoNhanh('Không thể nhận hàng về kho: ' + loi.message); return; }
  hienThongBaoNhanh('✓ Đã nhận hàng về kho và cộng tồn kho.');
  await taiDonHang();
}

// ===== IN HÓA ĐƠN / XUẤT EXCEL =====
// In hóa đơn và xuất danh sách đơn hàng ra Excel.

export function inHoaDon(o) {
  const danhSachMucHang = (o.chi_tiet_don_hang || []).filter(it => it.trang_thai_giao_hang !== 'refused');
  const maNgan = maDonChung(o);
  const htmlCacDong = danhSachMucHang.map((it, chiSo) => {
    const soLuong = it.trang_thai_giao_hang === 'partially_delivered' ? it.so_luong_da_giao : it.so_luong;
    const tongDong = Number(it.don_gia || 0) * soLuong;
    const hang = it.san_pham?.hang_san_xuat ? ' · ' + maHoaHtml(it.san_pham.hang_san_xuat) : '';
    const ghiChuGiaoThieu = it.trang_thai_giao_hang === 'partially_delivered' ? ` <span style="font-size:11px;color:#888">(giao ${soLuong}/${it.so_luong})</span>` : '';
    const ghiChuChietKhau = Number(it.phan_tram_chiet_khau) > 0 ? ` <span style="font-size:11px;color:#2a8f4f">(chiết khấu ${it.phan_tram_chiet_khau}%, −${dinhDangTien(Number(it.tien_chiet_khau_dong || 0))})</span>` : '';
    return dienMau("mau-hoa-don-dong", {
      stt: chiSo + 1,
      sanPham: (maHoaHtml(it.san_pham?.ma_san_pham) || '—') + hang + ghiChuGiaoThieu + ghiChuChietKhau,
      soLuong,
      donGia: Number(it.don_gia || 0).toLocaleString("vi-VN"),
      thanhTien: tongDong.toLocaleString("vi-VN"),
    });
  }).join("");

  const thanHoaDon = dienMau("mau-hoa-don", {
    tenCongTy: TEN_CONG_TY,
    diaChiCongTy: DIA_CHI_CONG_TY,
    maNgan,
    ngayHoaDon: new Date(o.ngay_tao).toLocaleDateString("vi-VN"),
    tenNguoiNhan: maHoaHtml(o.ten_nguoi_nhan) || maHoaHtml(o.khach_hang?.ho_ten) || '—',
    congTy: maHoaHtml(o.khach_hang?.ten_cong_ty) ? ' — ' + maHoaHtml(o.khach_hang.ten_cong_ty) : '',
    soDienThoai: maHoaHtml(o.sdt_nguoi_nhan) || maHoaHtml(o.khach_hang?.so_dien_thoai) || '—',
    diaChi: maHoaHtml(o.dia_chi_giao_hang) || '—',
    cacDong: htmlCacDong || dienMau("mau-hoa-don-dong-trong", {}),
    tamTinh: dinhDangTien(Number(o.tien_hang || 0)),
    dongGiamGia: o.tien_giam_gia > 0 ? dienMau("mau-hoa-don-dong-giam", { nhan: 'Giảm giá khuyến mãi', soTien: dinhDangTien(Number(o.tien_giam_gia)) }) : '',
    dongChietKhau: o.tien_chiet_khau_so_luong > 0 ? dienMau("mau-hoa-don-dong-giam", { nhan: 'Chiết khấu mua số lượng', soTien: dinhDangTien(Number(o.tien_chiet_khau_so_luong)) }) : '',
    thueSuat: o.thue_suat || 10,
    tienThue: dinhDangTien(Number(o.tien_thue || 0)),
    tongCong: dinhDangTien(Number(o.tong_tien || 0)),
    maDonDayDu: o.id,
  });
  // Cửa sổ in là một trang riêng nên ở đây phải có đủ <html><head><body>; phần thân lấy từ mẫu ở don-hang.html.
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Hoá đơn ${maNgan}</title>
  ${document.getElementById("mau-css-hoa-don").innerHTML}</head>
  <body>${thanHoaDon}</body></html>`;

  const cuaSo = window.open("", "_blank", "width=900,height=1000");
  if (!cuaSo) { alert("Trình duyệt đã chặn cửa sổ in. Vui lòng cho phép popup cho trang này rồi thử lại."); return; }
  cuaSo.document.open();
  cuaSo.document.write(html);
  cuaSo.document.close();
  cuaSo.onload = () => { cuaSo.focus(); cuaSo.print(); };
}

// Hàm xuất Excel dùng chung — nhận vào danh sách đơn hàng cụ thể (toàn bộ theo bộ lọc, hoặc chỉ
// đúng 1 nhóm ngày/tháng/tuần) để nút "⬇ Excel" ở từng nhóm và nút "⬇ Xuất Excel" ở đầu trang đều
// dùng chung 1 logic, tránh lặp code và đảm bảo cột dữ liệu luôn nhất quán.
export function xuatDonHangRaExcel(danhSachDon, nhanNhom) {
  const cacDong = danhSachDon.map(o => {
    const d = new Date(o.ngay_tao);
    return {
      "Mã đơn": o.id,
      "Ngày đặt": d.toLocaleDateString("vi-VN"),
      "Giờ đặt": d.toLocaleTimeString("vi-VN"),
      "Mã KH": o.khach_hang?.ma_khach_hang || "",
      "Khách hàng": o.khach_hang?.ho_ten || "",
      "SĐT tài khoản": o.khach_hang?.so_dien_thoai || "",
      "Người nhận": o.ten_nguoi_nhan || "",
      "SĐT nhận hàng": o.sdt_nguoi_nhan || "",
      "Địa chỉ giao hàng": o.dia_chi_giao_hang || "",
      "Công ty": o.khach_hang?.ten_cong_ty || "",
      "Phí vận chuyển": Number(o.phi_van_chuyen||0),
      "Đơn vị giao hàng": o.don_vi_van_chuyen || "",
      "Tổng tiền": Number(o.tong_tien),
      "Trạng thái": layNhanTrangThai(o.trang_thai),
      "Số dòng sản phẩm": (o.chi_tiet_don_hang||[]).length,
      "Ghi chú": o.ghi_chu || ""
    };
  });
  const thongTinThem = [
    ["Danh sách đơn hàng", nhanNhom || ""],
    ["Trạng thái đang lọc", duLieuTrang.trangThaiLoc.size === 0 ? "Tất cả" : CAC_TRANG_THAI.filter(s => duLieuTrang.trangThaiLoc.has(s)).map(layNhanTrangThai).join(", ")],
    ["Khoảng ngày đặt", nhanNhom ? nhanNhom : ((duLieuTrang.tuNgay || duLieuTrang.denNgay) ? `${isoSangNgayGio(duLieuTrang.tuNgay) || "..."} → ${isoSangNgayGio(duLieuTrang.denNgay) || "..."}` : "Tất cả")],
    ["Tổng tiền", dinhDangTien(danhSachDon.reduce((s,o)=>s+Number(o.tong_tien||0),0))],
  ];
  const tenTep = nhanNhom ? `don-hang-aba_${nhanNhom.replace(/[\/\\?%*:|"<>]/g,'-').replace(/\s+/g,'-')}` : "don-hang-aba";
  xuatRaExcel(tenTep, "DonHang", cacDong, thongTinThem);
}
