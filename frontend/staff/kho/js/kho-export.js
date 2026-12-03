// Trang staff/kho.html — XUẤT EXCEL tồn kho và lịch sử giao dịch.
import { xuatRaExcel } from "../../js/nhan-vien-chung.js";
import { giaoDichDaLoc, nhanLoaiGiaoDich, tonKhoDaLoc } from "./kho-data.js";
import { coQuyenQuanLyKho, duLieuTrang } from "./kho-state.js";

// ===== XUẤT EXCEL =====
// Xuất Excel của trang Kho: xuất đúng những gì đang hiển thị (đang lọc thế nào thì file ra thế đó).

const homNay = () => new Date().toISOString().slice(0, 10);

export function xuatTonKho() {
  const cacDong = tonKhoDaLoc().map(s => {
    const dong = {
      "Mã sản phẩm": s.san_pham?.ma_san_pham || "",
      "Hãng": s.san_pham?.hang_san_xuat || "",
      "Kho": s.kho?.ten || "",
      "Số lượng": s.so_luong
    };
    if (coQuyenQuanLyKho()) dong["Giá vốn BQ (VNĐ)"] = duLieuTrang.giaVon[s.san_pham_id] ?? ""; // giá vốn: chỉ kho/admin
    dong["Giá bán (VNĐ)"] = s.san_pham?.gia_le_vnd ?? "";
    return dong;
  });
  xuatRaExcel("ton-kho-" + homNay(), "TonKho", cacDong);
}

export function xuatLichSu() {
  const cacDong = giaoDichDaLoc().map(t => {
    const d = new Date(t.ngay_tao);
    return {
      "Ngày": d.toLocaleDateString("vi-VN"),
      "Giờ": d.toLocaleTimeString("vi-VN"),
      "Số phiếu": t.so_phieu || "",
      "Loại": nhanLoaiGiaoDich(t.loai_giao_dich),
      "Mã sản phẩm": t.san_pham?.ma_san_pham || "",
      "Kho": t.kho?.ten || "",
      "Số lượng": t.so_luong,
      "Đơn giá vốn (VNĐ)": t.don_gia_von ?? "",
      "Số hóa đơn NCC / ghi chú": t.ghi_chu_tham_chieu || ""
    };
  });
  xuatRaExcel("lich-su-kho-" + homNay(), "LichSuKho", cacDong);
}
