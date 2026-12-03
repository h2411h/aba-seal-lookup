// Trang quản lý yêu cầu khách hàng (staff/bao-gia.html): báo giá, hỏi sản phẩm, khuyến mãi, bảo hành, khiếu nại, tư vấn kỹ thuật.
// Giữ tên file bao-gia.html để không làm vỡ liên kết menu và huy hiệu đã có.
//
// FILE CHÍNH: khởi động trang (đăng nhập nhân viên, tải dữ liệu lần đầu, đồng bộ thời gian thực).
// Các file cùng thư mục (thứ tự từ thấp lên cao; file trên không import file dưới, không có vòng):
//   bao-gia-state.js     trạng thái dùng chung + cầu nối hàm vẽ
//   bao-gia-mau.js       lấy mẫu HTML trong <template> của bao-gia.html và điền dữ liệu
//   bao-gia-utils.js     nhãn trạng thái, mã đơn, so khớp từ khóa (hàm thuần, không đụng trạng thái)
//   bao-gia-data.js      tải dữ liệu Supabase, lọc danh sách
//   bao-gia-tin-nhan.js  trao đổi tin nhắn + ảnh đính kèm
//   bao-gia-bao-hanh.js  dòng sản phẩm bảo hành / đổi trả
//   bao-gia-events.js    gắn sự kiện và các thao tác nghiệp vụ (nhận xử lý, đổi trạng thái, hoàn tất, hủy...)
//   bao-gia-render.js    vẽ giao diện
//   bao-gia.js           khởi động trang (file chính)
import { batBuocNhanVien, layHuyHieuThanhBen, batDongBoThoiGianThuc } from "../../js/nhan-vien-chung.js";
import { dangKyHamVe, duLieuTrang, huyHieu, nguCanh, phanTuGoc } from "./bao-gia-state.js";
import { taiBanDoNhanVien, taiDonDaThanhToan, taiSanPhamGoiY, taiYeuCau } from "./bao-gia-data.js";
import { hienThiKetQua, hienThiTrang } from "./bao-gia-render.js";

// ===== TRANG CHẠY ĐẦU TIÊN (điều phối) =====

dangKyHamVe({ hienThiTrang, hienThiKetQua });

(async () => {
  const dangNhap = await batBuocNhanVien(phanTuGoc, { requireRole: ['sales', 'warehouse', 'admin'], activePage: "bao-gia.html" });
  if (!dangNhap) return;
  Object.assign(nguCanh, dangNhap);
  Object.assign(huyHieu, await layHuyHieuThanhBen(nguCanh.supabase, nguCanh.staff));
  await Promise.all([taiBanDoNhanVien(), taiSanPhamGoiY(), taiDonDaThanhToan()]);
  hienThiTrang();
  await taiYeuCau();
  // Yêu cầu mới / khách nhắn thêm (yeu_cau_bao_gia, tin_nhan_ho_tro) hiện ngay; đang mở form giải quyết thì chờ xong mới vẽ lại (chữ đã gõ dở trong các ô nhập được giữ lại).
  batDongBoThoiGianThuc(nguCanh, huyHieu, { trang: "bao-gia.html", bang: ["yeu_cau_bao_gia", "tin_nhan_ho_tro"], lamMoi: taiYeuCau, dangBan: () => duLieuTrang.hienFormGiaiQuyet });
})();
