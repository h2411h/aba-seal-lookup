// Trang staff/don-hang.html — SỰ KIỆN: gắn xử lý nút bấm cho thanh công cụ, danh sách kết quả và các hộp thoại.
// Vẽ lại giao diện thì gọi hienThiTrang / hienThiKetQua qua cầu nối trong don-hang-data.js (không import ngược don-hang-hien-thi.js).
import { CAC_DON_VI_VAN_CHUYEN, TRANG_THAI_TINH_DOANH_THU } from "../../../js/dung-chung/nghiep-vu-don.js";
import { hienThongBaoNhanh } from "../../js/nhan-vien-chung.js";
import { donHangDaLoc, duLieuTrang, hienThiKetQua, hienThiTrang, nguCanh, taiDonHang, taiLichSuDon } from "./don-hang-data.js";
import { ghiNhanTraHangSauGiao, hoanTatGiaoHang, inHoaDon, luuKetQuaGiaoHang, nhanHangVeKho, nhanYeuCauTraHang, tuChoiYeuCauTraHang, xuatDonHangRaExcel } from "./don-hang-nghiep-vu.js";
import { dongHopDonViVanChuyen } from "./don-hang-modal.js";

export function ganSuKienHopThoai() {
  const nenXacNhan = document.getElementById("confirmModalBg");
  if (nenXacNhan) nenXacNhan.onclick = (e) => { if (e.target.id === "confirmModalBg") { duLieuTrang.maDonDangXacNhan = null; hienThiTrang(); } };
  const huyXacNhan = document.getElementById("confirmModalCancel");
  if (huyXacNhan) huyXacNhan.onclick = () => { duLieuTrang.maDonDangXacNhan = null; hienThiTrang(); };
  const nutXacNhan = document.getElementById("confirmModalOk");
  if (nutXacNhan) nutXacNhan.onclick = async () => {
    const id = duLieuTrang.maDonDangXacNhan;
    const { error: loi } = await nguCanh.supabase.from("don_hang").update({ trang_thai: "confirmed" }).eq("id", id);
    if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
    hienThongBaoNhanh("✓ Đã xác nhận đơn hàng");
    duLieuTrang.maDonDangXacNhan = null;
    hienThiTrang(); // Cập nhật DOM để đóng modal xác nhận ngay sau khi lưu thành công.
    taiDonHang();
  };

  const nenHuy = document.getElementById("cancelModalBg");
  if (nenHuy) nenHuy.onclick = (e) => { if (e.target.id === "cancelModalBg") { duLieuTrang.maDonDangHuy = null; hienThiTrang(); } };
  const huyQuayLai = document.getElementById("cancelModalBack");
  if (huyQuayLai) huyQuayLai.onclick = () => { duLieuTrang.maDonDangHuy = null; duLieuTrang.lyDoHuyDaChon = ""; duLieuTrang.ghiChuLyDoHuy = ""; hienThiTrang(); };
  document.querySelectorAll("[data-cancel-reason-radio]").forEach(phanTu => {
    phanTu.onchange = () => { duLieuTrang.lyDoHuyDaChon = phanTu.value; };
  });
  const oGhiChuHuy = document.getElementById("cancelReasonNote");
  if (oGhiChuHuy) oGhiChuHuy.oninput = (e) => { duLieuTrang.ghiChuLyDoHuy = e.target.value; };
  const nutXacNhanHuy = document.getElementById("cancelModalOk");
  if (nutXacNhanHuy) nutXacNhanHuy.onclick = async () => {
    if (!duLieuTrang.lyDoHuyDaChon) { hienThongBaoNhanh("Vui lòng chọn lý do hủy"); return; }
    const id = duLieuTrang.maDonDangHuy;
    const lyDoDayDu = duLieuTrang.ghiChuLyDoHuy.trim() ? `${duLieuTrang.lyDoHuyDaChon} — ${duLieuTrang.ghiChuLyDoHuy.trim()}` : duLieuTrang.lyDoHuyDaChon;
    const { error: loi } = await nguCanh.supabase.from("don_hang").update({
      trang_thai: "cancelled", ly_do_huy: lyDoDayDu, nguoi_huy: "staff", ngay_huy: new Date().toISOString()
    }).eq("id", id);
    if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
    hienThongBaoNhanh("🚫 Đã hủy đơn hàng");
    duLieuTrang.maDonDangHuy = null;
    duLieuTrang.lyDoHuyDaChon = ""; duLieuTrang.ghiChuLyDoHuy = "";
    hienThiTrang(); // Cập nhật DOM để đóng modal hủy đơn ngay sau khi lưu thành công.
    taiDonHang();
  };

  const nenVanChuyen = document.getElementById("carrierModalBg");
  if (nenVanChuyen) nenVanChuyen.onclick = (e) => { if (e.target.id === "carrierModalBg") dongHopDonViVanChuyen(); };
  const quayLaiVanChuyen = document.getElementById("carrierModalBack");
  if (quayLaiVanChuyen) quayLaiVanChuyen.onclick = () => dongHopDonViVanChuyen();
  document.querySelectorAll("[data-carrier-radio]").forEach(phanTu => {
    phanTu.onchange = () => {
      duLieuTrang.donViVanChuyenDaChon = phanTu.value;
      const khungBao = document.getElementById("carrierCustomWrap");
      if (khungBao) khungBao.style.display = phanTu.value === "Khác..." ? "block" : "none";
      const oNhapTuyChinh = document.getElementById("carrierCustom");
      if (oNhapTuyChinh && phanTu.value === "Khác...") oNhapTuyChinh.focus();
    };
  });
  const oDonViVanChuyenKhac = document.getElementById("carrierCustom");
  if (oDonViVanChuyenKhac) oDonViVanChuyenKhac.oninput = (e) => { duLieuTrang.donViVanChuyenKhac = e.target.value; };
  const oGhiChuVanChuyen = document.getElementById("carrierTrackingNote");
  if (oGhiChuVanChuyen) oGhiChuVanChuyen.oninput = (e) => { duLieuTrang.ghiChuTheoDoiVanChuyen = e.target.value; };
  const xacNhanVanChuyen = document.getElementById("carrierModalOk");
  if (xacNhanVanChuyen) xacNhanVanChuyen.onclick = async () => {
    if (!duLieuTrang.donViVanChuyenDaChon) { hienThongBaoNhanh("Vui lòng chọn đơn vị giao hàng"); return; }
    const donViVanChuyenCuoi = duLieuTrang.donViVanChuyenDaChon === "Khác..."
      ? (document.getElementById("carrierCustom")?.value || "").trim()
      : duLieuTrang.donViVanChuyenDaChon;
    if (!donViVanChuyenCuoi) { hienThongBaoNhanh("Vui lòng nhập tên đơn vị giao hàng"); return; }
    const ghiChuTheoDoi = (document.getElementById("carrierTrackingNote")?.value || "").trim();
    const id = duLieuTrang.maDonDangChonVanChuyen;
    const laGiaoHang = duLieuTrang.cheDoHopVanChuyen === 'ship';
    const goiDuLieu = { don_vi_van_chuyen: donViVanChuyenCuoi, ghi_chu_van_chuyen: ghiChuTheoDoi || null };
    if (laGiaoHang) goiDuLieu.trang_thai = "shipped";
    const { error: loi } = await nguCanh.supabase.from("don_hang").update(goiDuLieu).eq("id", id);
    if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
    if (laGiaoHang) {
      hienThongBaoNhanh("🚚 Đơn hàng đã chuyển sang Đang giao");
    } else {
      hienThongBaoNhanh("Đã cập nhật đơn vị giao hàng");
    }
    dongHopDonViVanChuyen();
    taiDonHang();
  };
}

export function ganSuKienThanhCongCu() {
  document.getElementById("fSearch").oninput = (e) => { duLieuTrang.tuKhoaTim = e.target.value; hienThiKetQua(); };
  const locTuNgay = document.getElementById("fDateFrom");
  const locDenNgay = document.getElementById("fDateTo");
  // Ô ngày là <input type="date"> mặc định: .value luôn là "yyyy-mm-dd" (hoặc "" khi chưa chọn).
  locTuNgay.oninput = (e) => {
    duLieuTrang.tuNgay = e.target.value;
    hienThiKetQua();
  };
  locDenNgay.oninput = (e) => {
    duLieuTrang.denNgay = e.target.value;
    hienThiKetQua();
  };
  document.getElementById("fGroup").onchange = (e) => { duLieuTrang.nhomTheo = e.target.value; hienThiKetQua(); };

  // Chip trạng thái — bấm để bật/tắt từng trạng thái (chọn nhiều để gộp, VD: Hoàn tất + Giao một
  // phần để xem tổng tiền thực thu). Gọi hienThiTrang() đầy đủ để cập nhật lại chip nào đang "active".
  document.querySelectorAll("#fStatusGroup [data-status]").forEach(nutBam => {
    nutBam.onclick = () => {
      const s = nutBam.getAttribute("data-status");
      if (duLieuTrang.trangThaiLoc.has(s)) duLieuTrang.trangThaiLoc.delete(s); else duLieuTrang.trangThaiLoc.add(s);
      hienThiTrang();
    };
  });
  const nutTatCa = document.getElementById("btnStatusAll");
  if (nutTatCa) nutTatCa.onclick = () => { duLieuTrang.trangThaiLoc = new Set(); duLieuTrang.choXuLy = false; hienThiTrang(); };
  const nutChoXuLy = document.getElementById("btnChoXuLy");
  if (nutChoXuLy) nutChoXuLy.onclick = () => { duLieuTrang.choXuLy = !duLieuTrang.choXuLy; hienThiTrang(); };
  const nutMauSan = document.getElementById("btnPresetRevenue");
  if (nutMauSan) nutMauSan.onclick = () => { duLieuTrang.trangThaiLoc = new Set(TRANG_THAI_TINH_DOANH_THU); hienThiTrang(); };

  document.getElementById("btnClearFilters").onclick = () => {
    duLieuTrang.tuKhoaTim = ""; duLieuTrang.tuNgay = ""; duLieuTrang.denNgay = ""; duLieuTrang.trangThaiLoc = new Set(); duLieuTrang.choXuLy = false; duLieuTrang.nhomTheo = "none";
    hienThiTrang();
  };

  // Xuất đúng những đơn đang hiển thị (đang lọc trạng thái/ngày/tìm kiếm thế nào thì file ra thế đó).
  document.getElementById("btnExport").onclick = () => xuatDonHangRaExcel(donHangDaLoc());
}

export function ganSuKienKetQua() {
  // Nút "⬇ Excel" nhỏ ở đầu mỗi nhóm ngày/tuần/tháng — xuất riêng đúng các đơn trong nhóm đó,
  // không cần đổi bộ lọc "Từ ngày/Đến ngày" ở trên rồi xuất lại.
  document.querySelectorAll("[data-export-group]").forEach(nutBam => {
    nutBam.onclick = (e) => {
      e.stopPropagation();
      const g = duLieuTrang.groupsCache?.get(nutBam.getAttribute("data-export-group"));
      if (g) xuatDonHangRaExcel(g.orders, g.label);
    };
  });

  document.querySelectorAll("[data-expand]").forEach(phanTu => {
    phanTu.onclick = () => {
      const id = phanTu.getAttribute("data-expand");
      if (duLieuTrang.maDonDangMo === id) { duLieuTrang.maDonDangMo = null; hienThiKetQua(); return; }
      duLieuTrang.maDonDangMo = id;
      duLieuTrang.lichSuDon = [];
      hienThiKetQua();
      taiLichSuDon(id);
    };
  });

  document.querySelectorAll("[data-print-invoice]").forEach(phanTu => {
    phanTu.onclick = () => {
      const don = duLieuTrang.danhSachDon.find(o => o.id === phanTu.getAttribute("data-print-invoice"));
      if (don) inHoaDon(don);
    };
  });

  document.querySelectorAll("[data-confirm-order]").forEach(phanTu => {
    phanTu.onclick = () => { duLieuTrang.maDonDangXacNhan = phanTu.getAttribute("data-confirm-order"); hienThiTrang(); };
  });
  document.querySelectorAll("[data-cancel-order]").forEach(phanTu => {
    phanTu.onclick = () => { duLieuTrang.maDonDangHuy = phanTu.getAttribute("data-cancel-order"); duLieuTrang.lyDoHuyDaChon = ""; duLieuTrang.ghiChuLyDoHuy = ""; hienThiTrang(); };
  });
  // Ghi rõ đơn vị chịu trách nhiệm giao hàng ngay lúc bắt đầu giao — để quy trách nhiệm khi có
  // sự cố giao hàng (đúng yêu cầu bổ sung của GVHD: "bên vận chuyển giải quyết như nào").
  // thống kê theo đơn vị giao hàng bị tách lẻ). Nay đổi thành chọn nhanh qua modal, chỉ khi chọn
  // "Khác..." mới cần gõ tay.
  document.querySelectorAll("[data-ship-order]").forEach(phanTu => {
    phanTu.onclick = () => {
      const id = phanTu.getAttribute("data-ship-order");
      duLieuTrang.maDonDangChonVanChuyen = id;
      duLieuTrang.cheDoHopVanChuyen = 'ship';
      duLieuTrang.donViVanChuyenDaChon = "Nội bộ ABA";
      duLieuTrang.donViVanChuyenKhac = "";
      duLieuTrang.ghiChuTheoDoiVanChuyen = "";
      hienThiTrang();
    };
  });
  document.querySelectorAll("[data-edit-shipping]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const id = phanTu.getAttribute("data-edit-shipping");
      const don = duLieuTrang.danhSachDon.find(o => o.id === id);
      const duLieuGoc = prompt("Nhập phí vận chuyển mới (VNĐ, 0 = miễn phí):", String(don.phi_van_chuyen || 0));
      if (duLieuGoc === null) return;
      const phiMoi = Number(duLieuGoc);
      if (isNaN(phiMoi) || phiMoi < 0) { hienThongBaoNhanh("Giá trị không hợp lệ"); return; }
      const tongMoi = Number(don.tien_hang || 0) - Number(don.tien_giam_gia || 0) - Number(don.tien_chiet_khau_so_luong || 0) + Number(don.tien_thue || 0) + phiMoi;
      const { error: loi } = await nguCanh.supabase.from("don_hang").update({ phi_van_chuyen: phiMoi, tong_tien: tongMoi }).eq("id", id);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("Đã cập nhật phí vận chuyển");
      taiDonHang();
    };
  });
  document.querySelectorAll("[data-set-carrier]").forEach(phanTu => {
    phanTu.onclick = () => {
      const id = phanTu.getAttribute("data-set-carrier");
      const don = duLieuTrang.danhSachDon.find(o => o.id === id);
      const daCo = (don?.don_vi_van_chuyen || "").trim();
      const khopMauSan = CAC_DON_VI_VAN_CHUYEN.includes(daCo);
      duLieuTrang.maDonDangChonVanChuyen = id;
      duLieuTrang.cheDoHopVanChuyen = 'edit';
      duLieuTrang.donViVanChuyenDaChon = khopMauSan ? daCo : (daCo ? "Khác..." : "Nội bộ ABA");
      duLieuTrang.donViVanChuyenKhac = khopMauSan ? "" : daCo;
      duLieuTrang.ghiChuTheoDoiVanChuyen = don?.ghi_chu_van_chuyen || "";
      hienThiTrang();
    };
  });

  document.querySelectorAll("[data-complete-delivery]").forEach(phanTu => {
    phanTu.onclick = () => hoanTatGiaoHang(phanTu.getAttribute("data-complete-delivery"));
  });

  document.querySelectorAll("[data-batch-delivery]").forEach(phanTu => {
    phanTu.onclick = () => {
      duLieuTrang.maDonGiaoHangLoat = phanTu.getAttribute("data-batch-delivery");
      hienThiTrang();
    };
  });

  const nenHangLoat = document.getElementById("batchDeliveryModalBg");
  if (nenHangLoat) nenHangLoat.onclick = (e) => {
    if (e.target.id === "batchDeliveryModalBg") { duLieuTrang.maDonGiaoHangLoat = null; hienThiTrang(); }
  };
  const huyHangLoat = document.getElementById("batchDeliveryCancel");
  if (huyHangLoat) huyHangLoat.onclick = () => { duLieuTrang.maDonGiaoHangLoat = null; hienThiTrang(); };
  document.querySelectorAll("[data-batch-qty]").forEach(oNhap => {
    oNhap.oninput = () => {
      const toiDa = Number(oNhap.max || 0);
      let giaTri = Math.round(Number(oNhap.value));
      if (!Number.isFinite(giaTri)) giaTri = 0;
      giaTri = Math.max(0, Math.min(toiDa, giaTri));
      oNhap.value = giaTri;
      const daTra = document.querySelector(`[data-batch-return="${oNhap.getAttribute('data-batch-qty')}"]`);
      if (daTra) daTra.textContent = String(toiDa - giaTri);
    };
  });
  const luuHangLoat = document.getElementById("batchDeliverySave");
  if (luuHangLoat) luuHangLoat.onclick = () => luuKetQuaGiaoHang();

  document.querySelectorAll("[data-post-return]").forEach(phanTu => {
    phanTu.onclick = () => { duLieuTrang.maDonDangTraHang = phanTu.getAttribute("data-post-return"); hienThiTrang(); };
  });
  document.querySelectorAll("[data-receive-return]").forEach(phanTu => {
    phanTu.onclick = () => nhanYeuCauTraHang(phanTu.getAttribute("data-receive-return"), phanTu.getAttribute("data-return-order"));
  });
  document.querySelectorAll("[data-receive-stock]").forEach(phanTu => {
    phanTu.onclick = () => nhanHangVeKho(phanTu.getAttribute("data-receive-stock"), phanTu.getAttribute("data-stock-order"));
  });
  document.querySelectorAll("[data-reject-return]").forEach(phanTu => {
    phanTu.onclick = () => tuChoiYeuCauTraHang(phanTu.getAttribute("data-reject-return"), phanTu.getAttribute("data-return-order"));
  });
  const nenTraHang = document.getElementById("returnModalBg");
  if (nenTraHang) nenTraHang.onclick = (e) => { if (e.target.id === "returnModalBg") { duLieuTrang.maDonDangTraHang = null; hienThiTrang(); } };
  const huyTraHang = document.getElementById("returnModalCancel");
  if (huyTraHang) huyTraHang.onclick = () => { duLieuTrang.maDonDangTraHang = null; hienThiTrang(); };
  const luuTraHang = document.getElementById("returnModalSave");
  if (luuTraHang) luuTraHang.onclick = () => ghiNhanTraHangSauGiao(duLieuTrang.maDonDangTraHang);

}
