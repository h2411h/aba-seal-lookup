// Trang staff/don-hang.html — ĐIỀU PHỐI HIỂN THỊ: vẽ khung trang (hienThiTrang) và cập nhật vùng kết quả (hienThiKetQua).
// Việc dựng HTML nằm ở don-hang-render.js / don-hang-modal.js, việc gắn sự kiện ở don-hang-su-kien.js.
import { CAC_TRANG_THAI, TRANG_THAI_TINH_DOANH_THU } from "../../../js/dung-chung/nghiep-vu-don.js";
import { ganDangXuat, hienThiThanhBenNhanVien } from "../../js/nhan-vien-chung.js";
import { maHoaHtml } from "../../../js/dung-chung/core.js";
import { donDangChoXuLy, donHangDaLoc, duLieuTrang, dungNhom, huyHieu, layNhanTrangThai, nguCanh, tinhThongKe } from "./don-hang-data.js";
import { dienMau, hienThiHopDonViVanChuyen, hienThiHopGiaoHangHangLoat, hienThiHopHuy, hienThiHopTraHang, hienThiHopXacNhan } from "./don-hang-modal.js";
import { hienThiNhomDonHang, hienThiTheThongKe } from "./don-hang-render.js";
import { ganSuKienHopThoai, ganSuKienKetQua, ganSuKienThanhCongCu } from "./don-hang-su-kien.js";

// Vẽ toàn bộ khung trang (chỉ gọi 1 lần) — vùng thống kê + kết quả được cập nhật riêng qua
// hienThiKetQua() để ô tìm kiếm không bị mất focus mỗi lần gõ phím.
export function hienThiTrang() {
  document.getElementById("staffSidebar").innerHTML = hienThiThanhBenNhanVien(nguCanh.staff, nguCanh.session, 'don-hang.html', huyHieu);
  document.getElementById("noiDungTrang").innerHTML = dienMau("mau-khung-trang", {
    tuKhoaTim: maHoaHtml(duLieuTrang.tuKhoaTim),
    tuNgay: duLieuTrang.tuNgay,
    denNgay: duLieuTrang.denNgay,
    lopChipTatCa: duLieuTrang.trangThaiLoc.size === 0 && !duLieuTrang.choXuLy ? 'active' : '',
    cacChipTrangThai: CAC_TRANG_THAI.map(s => `<button type="button" class="cat-chip ${duLieuTrang.trangThaiLoc.has(s) ? 'active' : ''}" data-status="${s}">${layNhanTrangThai(s)}</button>`).join(""),
    lopChipChoXuLy: duLieuTrang.choXuLy ? 'active' : '',
    soDonChoXuLy: duLieuTrang.danhSachDon.filter(donDangChoXuLy).length,
    lopMauDoanhThu: duLieuTrang.trangThaiLoc.size === TRANG_THAI_TINH_DOANH_THU.length && TRANG_THAI_TINH_DOANH_THU.every(s => duLieuTrang.trangThaiLoc.has(s)) ? 'active' : '',
  });
  // Ô chọn "Phân nhóm": đánh dấu lựa chọn hiện tại (placeholder trần trong thẻ <option> bị trình duyệt hiểu là tên thuộc tính nên không đặt trong template).
  document.querySelector(`#fGroup option[value="${duLieuTrang.nhomTheo}"]`)?.setAttribute("selected", "");
  document.getElementById("khuVucModal").innerHTML = `
    ${duLieuTrang.maDonDangXacNhan ? hienThiHopXacNhan() : ''}
    ${duLieuTrang.maDonDangHuy ? hienThiHopHuy() : ''}
    ${duLieuTrang.maDonDangChonVanChuyen ? hienThiHopDonViVanChuyen() : ''}
    ${duLieuTrang.maDonGiaoHangLoat ? hienThiHopGiaoHangHangLoat() : ''}
    ${duLieuTrang.maDonDangTraHang ? hienThiHopTraHang() : ''}
  
  `;
  ganDangXuat(nguCanh.supabase);
  ganSuKienThanhCongCu();
  ganSuKienHopThoai();
  hienThiKetQua();
}

// Chỉ cập nhật vùng thống kê + danh sách kết quả, giữ nguyên các ô lọc đang được focus/gõ dở.
export function hienThiKetQua() {
  const danhSach = donHangDaLoc();
  const thongKePhanTich = tinhThongKe(danhSach);
  const cacNhom = dungNhom(danhSach);
  document.getElementById("analyticsZone").innerHTML = hienThiTheThongKe(thongKePhanTich);
  document.getElementById("resultsZone").innerHTML = hienThiNhomDonHang(cacNhom);
  ganSuKienKetQua();
}
