// Trang staff/kho.html.
// Giá bán (gia_le_vnd) nhập TAY trực tiếp ở đây, không tự tính từ giá vốn nữa (đã bỏ cho đơn giản).
//
// FILE CHÍNH: khởi động trang (đăng nhập nhân viên, tải dữ liệu lần đầu, đồng bộ thời gian thực).
// Các file kho-*.js cùng thư mục — thứ tự từ thấp lên cao, file trên không import file dưới:
//   kho-state.js · kho-data.js · kho-modal.js · kho-nhap-nhanh.js · kho-export.js · kho-render.js · kho.js
import { batBuocNhanVien, layHuyHieuThanhBen, batDongBoThoiGianThuc } from "../../js/nhan-vien-chung.js";
import { taiDuLieu } from "./kho-data.js";
import { hienThiTrang } from "./kho-render.js";
import { dangKyHamVe, duLieuTrang, huyHieu, nguCanh, phanTuGoc } from "./kho-state.js";

// ===== CHẠY TRANG =====
dangKyHamVe({ hienThiTrang });

(async () => {
  const dangNhap = await batBuocNhanVien(phanTuGoc, { requireRole: ['warehouse', 'admin'], activePage: "kho.html" }); // Kinh doanh không có quyền vào kho
  if (!dangNhap) return;
  Object.assign(nguCanh, dangNhap);
  Object.assign(huyHieu, await layHuyHieuThanhBen(nguCanh.supabase, nguCanh.staff));
  await taiDuLieu();
  // Tồn kho / giao dịch kho đổi do khách đặt hàng (trigger trừ kho) hoặc nhân viên khác nhập-xuất. Đang mở hộp nhập/xuất/thêm sản phẩm thì chờ đóng rồi mới vẽ lại.
  batDongBoThoiGianThuc(nguCanh, huyHieu, { trang: "kho.html", bang: ["ton_kho", "giao_dich_kho"], lamMoi: taiDuLieu,
    dangBan: () => duLieuTrang.hienHopGiaoDich || duLieuTrang.hienHopThemSanPham || duLieuTrang.hienNhapNhanh || !!duLieuTrang.suaSanPham });
})();
