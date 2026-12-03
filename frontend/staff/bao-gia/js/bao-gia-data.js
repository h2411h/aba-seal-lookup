// Trang staff/bao-gia.html — DỮ LIỆU: tải yêu cầu/đơn/sản phẩm/nhân viên từ Supabase và lọc danh sách.
import { hienThongBaoNhanh } from "../../js/nhan-vien-chung.js";
import { banDoNhanVien, dsNhanVien, duLieuTrang, hienThiKetQua, nguCanh, tatCaSanPham } from "./bao-gia-state.js";
import { khopTuKhoa } from "./bao-gia-utils.js";

// ===== TẢI DỮ LIỆU =====
// Tải yêu cầu/đơn/sản phẩm từ Supabase, tìm kiếm, phát hiện yêu cầu trùng, lọc, đánh dấu đã đọc/hủy.

export async function taiYeuCau() {
  const { data: duLieu, error: loi } = await nguCanh.supabase.from("yeu_cau_bao_gia").select("*").order("ngay_tao", { ascending: false });
  if (loi) { hienThongBaoNhanh('Không tải được yêu cầu: ' + loi.message); return; }
  duLieuTrang.danhSachBaoGia = duLieu || [];
  await ganMaKhachHang(duLieuTrang.danhSachBaoGia);
  if (duLieuTrang.danhSachBaoGia.length) {
    const cacId = duLieuTrang.danhSachBaoGia.map(q => q.id);
    const { data: danhSachTinNhan, error: loiTinNhan } = await nguCanh.supabase.from('tin_nhan_ho_tro').select('*').in('yeu_cau_id', cacId).order('ngay_tao', { ascending:true });
    if (loiTinNhan) console.error('Không tải được tin nhắn hỗ trợ:', loiTinNhan.message);
    const theoYeuCau = {};
    (danhSachTinNhan || []).forEach(m => { (theoYeuCau[m.yeu_cau_id] ||= []).push(m); });
    duLieuTrang.danhSachBaoGia.forEach(q => { q._dbMessages = theoYeuCau[q.id] || []; });
  }
  hienThiKetQua();
}

// Gắn mã khách hàng (KH0001...) vào từng yêu cầu để tìm kiếm/hiển thị.
// Chỉ khách có tài khoản mới có mã; khách vãng lai (khach_hang_id = null) thì không có.
// Tải riêng (không join) để không phụ thuộc khóa ngoại; lỗi quyền/mạng chỉ làm mất tính năng tìm theo mã, không chặn trang.
async function ganMaKhachHang(cacBaoGia) {
  const cacId = [...new Set(cacBaoGia.map(q => q.khach_hang_id).filter(Boolean))];
  if (!cacId.length) return;
  const { data: duLieu, error: loi } = await nguCanh.supabase.from("khach_hang").select("id, ma_khach_hang").in("id", cacId);
  if (loi) { console.warn("Không tải được mã khách hàng:", loi.message); return; }
  const banDo = Object.fromEntries((duLieu || []).map(c => [c.id, c.ma_khach_hang]));
  cacBaoGia.forEach(q => { q.ma_khach_hang = banDo[q.khach_hang_id] || null; });
}

export async function taiBanDoNhanVien() {
  const { data: duLieu } = await nguCanh.supabase.from("ho_so_nhan_vien").select("id, ho_ten, vai_tro");
  dsNhanVien.length = 0; dsNhanVien.push(...(duLieu || []));   // thay nội dung tại chỗ (biến import không gán lại được)
  for (const khoa of Object.keys(banDoNhanVien)) delete banDoNhanVien[khoa];
  Object.assign(banDoNhanVien, Object.fromEntries(dsNhanVien.map(s => [s.id, s.ho_ten])));
}

export async function taiSanPhamGoiY() {
  const { data: duLieu } = await nguCanh.supabase.from("san_pham").select("id, ma_san_pham, hang_san_xuat, gia_le_vnd, so_luong_ton").eq("dang_hoat_dong", true).limit(1000);
  tatCaSanPham.length = 0; tatCaSanPham.push(...(duLieu || []));   // thay nội dung tại chỗ (biến import không gán lại được)
}

export async function taiDonDaThanhToan() {
  const { data: duLieu, error: loi } = await nguCanh.supabase
    .from("don_hang")
    .select("id, ma_don, khach_hang_id, ngay_tao, trang_thai, tong_tien, khach_hang(ho_ten, so_dien_thoai), chi_tiet_don_hang(id, so_luong, don_gia, san_pham(id, ma_san_pham, hang_san_xuat))")
    .in("trang_thai", ["completed", "partially_delivered"])
    .order("ngay_tao", { ascending: false })
    .limit(500);
  if (loi) { console.warn("Không tải được danh sách đơn đã giao:", loi.message); duLieuTrang.donDaThanhToan = []; return; }
  duLieuTrang.donDaThanhToan = duLieu || [];
}

export async function taiDongYeuCau(maBaoGia) {
  const { data: duLieu } = await nguCanh.supabase.from("chi_tiet_yeu_cau_bao_gia").select("*, san_pham(ma_san_pham, gia_le_vnd)").eq("yeu_cau_bao_gia_id", maBaoGia);
  duLieuTrang.mucBaoGia = duLieu || [];
  hienThiKetQua();
}

// ---- Lọc danh sách theo trạng thái/loại/người xử lý + từ khóa (khopTuKhoa nằm ở bao-gia-utils.js) ----
export function yeuCauDaLoc() {
  return duLieuTrang.danhSachBaoGia.filter(q =>
    (duLieuTrang.locTrangThai === "all" || q.trang_thai === duLieuTrang.locTrangThai) &&
    (duLieuTrang.locLoai === "all" || q.loai_yeu_cau === duLieuTrang.locLoai) &&
    (duLieuTrang.locNguoiPhuTrach === "all" || (duLieuTrang.locNguoiPhuTrach === "unassigned" ? !q.nguoi_xu_ly : q.nguoi_xu_ly === duLieuTrang.locNguoiPhuTrach)) &&
    khopTuKhoa(q, duLieuTrang.tuKhoaTim)
  );
}
