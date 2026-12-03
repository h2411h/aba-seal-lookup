// Trang staff/don-hang.html — FILE CHÍNH: khởi động trang (đăng nhập nhân viên, tải dữ liệu lần đầu, đồng bộ thời gian thực).
//
// Các file cùng thư mục (từ thấp lên cao, file trên không import file dưới):
//   don-hang-data.js       trạng thái dùng chung, tiện ích, tải / lọc / thống kê
//   don-hang-nghiep-vu.js  giao hàng, trả hàng, in hóa đơn, xuất Excel
//   don-hang-render.js     dựng HTML: thẻ thống kê, nhóm đơn, mặt hàng của đơn
//   don-hang-modal.js      mẫu HTML + các hộp thoại (xác nhận, hủy, vận chuyển, giao hàng loạt, trả hàng)
//   don-hang-su-kien.js    gắn sự kiện cho thanh công cụ, danh sách kết quả và hộp thoại
//   don-hang-hien-thi.js   điều phối: vẽ khung trang (hienThiTrang) và vùng kết quả (hienThiKetQua)
//   don-hang.js            khởi động trang (file này)
import { batBuocNhanVien, hienThongBaoNhanh, layHuyHieuThanhBen, batDongBoThoiGianThuc } from "../../js/nhan-vien-chung.js";
import { dangKyHamVe, datBanDoNhanVien, datHuyHieu, datNguCanh, duLieuTrang, huyHieu, nguCanh, phanTuGoc, taiDonHang, taiLichSuDon } from "./don-hang-data.js";
import { hienThiKetQua, hienThiTrang } from "./don-hang-hien-thi.js";

// ===== CHẠY TRANG =====
// Đăng ký 2 hàm vẽ cho tầng dưới (xem "GỌI NGƯỢC LÊN" trong don-hang-data.js), rồi chạy khối khởi động bên dưới.
dangKyHamVe({ hienThiTrang, hienThiKetQua });


(async () => {
  datNguCanh(await batBuocNhanVien(phanTuGoc, { requireRole: ['sales', 'admin'], activePage: "don-hang.html" }));
  if (!nguCanh) return;
  datHuyHieu(await layHuyHieuThanhBen(nguCanh.supabase, nguCanh.staff));
  const { data: cacDongNhanVien } = await nguCanh.supabase.from("ho_so_nhan_vien").select("id, ho_ten");
  datBanDoNhanVien(Object.fromEntries((cacDongNhanVien || []).map(s => [s.id, s.ho_ten])));
  // Danh sách kho — dùng để tự động ghi giao dịch trả kho khi khách từ chối/nhận thiếu hàng.
  const { data: cacDongKho } = await nguCanh.supabase.from("kho").select("id, ten").order("ngay_tao");
  duLieuTrang.danhSachKho = cacDongKho || [];
  hienThiTrang();
  await taiDonHang();
  // Từ trang "Yêu cầu khách hàng" bấm "Mở đơn →": tự mở sẵn đơn tương ứng.
  const maDonTuLienKet = new URLSearchParams(location.search).get("order");
  if (maDonTuLienKet && duLieuTrang.danhSachDon.some(o => o.id === maDonTuLienKet)) {
    duLieuTrang.maDonDangMo = maDonTuLienKet;
    await taiLichSuDon(maDonTuLienKet);
    setTimeout(() => document.querySelector(".expand-row")?.scrollIntoView({ block: "center" }), 100);
  }
  batDongBoThoiGianThuc(nguCanh, huyHieu, { trang: "don-hang.html", bang: ["don_hang", "yeu_cau_tra_hang", "hang_cho_ve_kho"], lamMoi: taiDonHang,
    khiCoSuKien: (bang, goiDuLieu) => {
      if (bang !== "don_hang") return;
      if (goiDuLieu.eventType === "INSERT") hienThongBaoNhanh("🔔 Có đơn hàng mới vừa được đặt!");
      else if (goiDuLieu.eventType === "UPDATE" && goiDuLieu.new?.trang_thai === "cancelled" && goiDuLieu.old?.trang_thai !== "cancelled" && goiDuLieu.new?.nguoi_huy === "customer") {
        hienThongBaoNhanh("🚫 Khách hàng vừa tự hủy 1 đơn hàng.");
      }
    } });
})();
