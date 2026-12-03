// Trang staff/bao-gia.html — SỰ KIỆN VÀ NGHIỆP VỤ: gắn sự kiện thanh công cụ/danh sách, nhận xử lý, phân công,
// đổi trạng thái, hoàn tất/mở lại/hủy yêu cầu, đánh dấu đã đọc phản hồi khách.
import { ganDangXuat, hienThiThanhBenNhanVien, hienThongBaoNhanh, layHuyHieuThanhBen } from "../../js/nhan-vien-chung.js";
import { banDoNhanVien, duLieuTrang, hienThiKetQua, hienThiTrang, huyHieu, nguCanh } from "./bao-gia-state.js";
import { taiDongYeuCau, taiYeuCau } from "./bao-gia-data.js";
import { guiPhanHoiNhanVien, layTinNhanYeuCau } from "./bao-gia-tin-nhan.js";
import { ganSuKienBaoHanh, thuThapDuLieuBaoHanh } from "./bao-gia-bao-hanh.js";

// ===== XỬ LÝ NÚT BẤM / SỰ KIỆN =====
// Gắn sự kiện cho thanh công cụ và danh sách kết quả (nhận xử lý, trả lời, đổi trạng thái, báo giá...).

export function ganSuKienThanhCongCu() {
  document.getElementById("fSearch").oninput = (e) => {
    duLieuTrang.tuKhoaTim = e.target.value;
    const viTriConTro = e.target.selectionStart;
    hienThiKetQua();
    const phanTu = document.getElementById("fSearch");
    phanTu.focus();
    phanTu.setSelectionRange(viTriConTro, viTriConTro);
  };
  document.getElementById("fType").onchange = (e) => { duLieuTrang.locLoai = e.target.value; hienThiKetQua(); };
  document.getElementById("fStatus").onchange = (e) => { duLieuTrang.locTrangThai = e.target.value; hienThiKetQua(); };
  document.getElementById("fAssignee").onchange = (e) => { duLieuTrang.locNguoiPhuTrach = e.target.value; hienThiKetQua(); };
  document.getElementById("btnClearFilters").onclick = () => {
    duLieuTrang.tuKhoaTim = ""; duLieuTrang.locTrangThai = "all"; duLieuTrang.locLoai = "all"; duLieuTrang.locNguoiPhuTrach = "all";
    hienThiTrang();
  };
}

// Không còn nút "Lưu" riêng: dữ liệu form động (sản phẩm lỗi, số lượng, mô tả lỗi...) được gom và lưu vào
// du_lieu_loai CÙNG LÚC bấm "Hoàn tất yêu cầu". Trả về { typeData } | { loi } | { boQua } (không có gì để lưu).
function gomDuLieuXuLy(id) {
  const duLieuLoai = {};
  document.querySelectorAll("[data-td]").forEach(f => { duLieuLoai[f.getAttribute("data-td")] = f.value; });
  const q = duLieuTrang.danhSachBaoGia.find(x => x.id === id);
  if (q?.loai_yeu_cau === "warranty") {
    delete duLieuLoai.resolution_request;
    // Mã đơn: ưu tiên ô chọn đơn (nếu đang mở), không có (ô đã khóa) thì lấy đơn đã gắn sẵn trong yêu cầu.
    const maDonDangGan = document.querySelector(`[data-warranty-order="${id}"]`)?.value || q.du_lieu_loai?.order_id || duLieuLoai.order_id;
    const don = duLieuTrang.donDaThanhToan.find(o => String(o.id) === String(maDonDangGan));
    const hop = document.querySelector(`[data-request-detail="${id}"]`) || document;
    const danhSachSanPham = thuThapDuLieuBaoHanh(hop);
    if (!danhSachSanPham.length) return { boQua: true };   // chưa tick sản phẩm nào → giữ nguyên dữ liệu đã có, vẫn cho hoàn tất
    duLieuLoai.order_id = don?.id || maDonDangGan || "";
    duLieuLoai.products = danhSachSanPham;
    duLieuLoai.product_id = danhSachSanPham[0]?.product_id || null;
    if (!duLieuLoai.order_id || !don) return { loi: "Bảo hành/Đổi trả phải chọn đơn đã giao" };
    const khongHopLe = danhSachSanPham.find(x => {
      const mucHang = (don.chi_tiet_don_hang || []).find(i => String(i.id) === String(x.order_item_id));
      return !x.product_id || x.quantity_issue < 1 || x.quantity_issue > Number(mucHang?.so_luong || 0) || !x.issue_description;
    });
    if (khongHopLe) return { loi: "Mỗi sản phẩm phải có số lượng lỗi hợp lệ và mô tả lỗi" };
  }
  return { typeData: duLieuLoai };
}

async function danhDauDaDocPhanHoiKhach(id) {
  const q = duLieuTrang.danhSachBaoGia.find(mucHang => mucHang.id === id);
  if (!q || q.tin_nhan_cuoi_boi !== 'customer') return;
  const lucNhanTinCuoi = q.tin_nhan_cuoi_luc ? new Date(q.tin_nhan_cuoi_luc).getTime() : 0;
  const thoiDiemDoc = q.nhan_vien_doc_luc ? new Date(q.nhan_vien_doc_luc).getTime() : 0;
  if (thoiDiemDoc && lucNhanTinCuoi && thoiDiemDoc >= lucNhanTinCuoi) return;
  const bayGio = new Date().toISOString();
  const { error: loi } = await nguCanh.supabase.from('yeu_cau_bao_gia').update({ nhan_vien_doc_luc: bayGio }).eq('id', id);
  if (loi) { console.warn('Không đánh dấu đã xem phản hồi khách:', loi.message); return; }
  q.nhan_vien_doc_luc = bayGio;
  Object.assign(huyHieu, await layHuyHieuThanhBen(nguCanh.supabase, nguCanh.staff));   // cập nhật tại chỗ: bộ đồng bộ dùng chung giữ cùng 1 object huyHieu
  const thanhBen = document.getElementById('staffSidebar');
  if (thanhBen) thanhBen.innerHTML = hienThiThanhBenNhanVien(nguCanh.staff, nguCanh.session, 'bao-gia.html', huyHieu);
  ganDangXuat(nguCanh.supabase);
}

// Không xoá dữ liệu thật (mục 11) — chỉ đánh dấu "Đã hủy", giữ nguyên lịch sử để tra cứu về sau.
async function danhDauDaHuy(id) {
  if (!confirm("Đánh dấu yêu cầu này là Đã hủy? Dữ liệu vẫn được giữ lại, không bị xóa.")) return;
  const { error: loi } = await nguCanh.supabase.from("yeu_cau_bao_gia").update({ trang_thai: "cancelled" }).eq("id", id);
  if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
  hienThongBaoNhanh("Đã đánh dấu hủy");
  taiYeuCau();
}

export function ganSuKienKetQua() {
  document.querySelectorAll("[data-expand-quote]").forEach(phanTu => {
    phanTu.onclick = () => {
      const id = phanTu.getAttribute("data-expand-quote");
      if (duLieuTrang.baoGiaDangMo === id) { duLieuTrang.baoGiaDangMo = null; hienThiKetQua(); return; }
      duLieuTrang.baoGiaDangMo = id;
      duLieuTrang.hienFormGiaiQuyet = false;
      danhDauDaDocPhanHoiKhach(id);
      taiDongYeuCau(id);
    };
  });

  document.querySelectorAll("[data-type-select]").forEach(phanTu => {
    phanTu.onchange = async () => {
      const id = phanTu.getAttribute("data-type-select");
      const loaiMoi = phanTu.value;
      await nguCanh.supabase.from("yeu_cau_bao_gia").update({ loai_yeu_cau: loaiMoi }).eq("id", id);
      hienThongBaoNhanh("✓ Đã lưu");
      taiYeuCau();
    };
  });
  document.querySelectorAll("[data-status-select]").forEach(phanTu => {
    phanTu.onchange = async () => {
      const id = phanTu.getAttribute("data-status-select");
      const trangThaiMoi = phanTu.value;
      const goiDuLieu = { trang_thai: trangThaiMoi };
      if (!duLieuTrang.danhSachBaoGia.find(q => q.id === id)?.nguoi_xu_ly) goiDuLieu.nguoi_xu_ly = nguCanh.staff.id;
      await nguCanh.supabase.from("yeu_cau_bao_gia").update(goiDuLieu).eq("id", id);
      hienThongBaoNhanh("✓ Đã lưu");
      taiYeuCau();
    };
  });
  document.querySelectorAll("[data-claim]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const id = phanTu.getAttribute("data-claim");
      const goiDuLieu = { nguoi_xu_ly: nguCanh.staff.id };
      if (duLieuTrang.danhSachBaoGia.find(q => q.id === id)?.trang_thai === 'new') goiDuLieu.trang_thai = 'processing';
      await nguCanh.supabase.from("yeu_cau_bao_gia").update(goiDuLieu).eq("id", id);
      hienThongBaoNhanh("Bạn đã nhận xử lý yêu cầu này");
      taiYeuCau();
    };
  });
  document.querySelectorAll("[data-reassign]").forEach(phanTu => {
    phanTu.onchange = async () => {
      if (!phanTu.value) return;
      const id = phanTu.getAttribute("data-reassign");
      await nguCanh.supabase.from("yeu_cau_bao_gia").update({ nguoi_xu_ly: phanTu.value }).eq("id", id);
      hienThongBaoNhanh(`Đã chuyển cho ${banDoNhanVien[phanTu.value]}`);
      taiYeuCau();
    };
  });

  document.querySelectorAll("[data-send-request-reply]").forEach(phanTu => { phanTu.onclick = () => guiPhanHoiNhanVien(phanTu.getAttribute("data-send-request-reply")); });

  ganSuKienBaoHanh();   // 2 khối sự kiện bảo hành (tick sản phẩm, đổi đơn) đã chuyển sang bao-gia-bao-hanh.js

  // Hoàn tất yêu cầu. Phản hồi cho khách được gửi ở khung trao đổi phía trên (không còn ô "phản hồi cuối cùng").
  document.querySelectorAll("[data-confirm-resolve]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const id = phanTu.getAttribute("data-confirm-resolve");
      const q = duLieuTrang.danhSachBaoGia.find(x => x.id === id);
      const daTraLoiKhach = q ? layTinNhanYeuCau(q).some(m => m.role === "staff") : false;
      if (!daTraLoiKhach && !confirm("Bạn chưa trả lời khách trong khung trao đổi. Vẫn hoàn tất yêu cầu?")) return;
      const ketQua = gomDuLieuXuLy(id);
      if (ketQua.loi) { hienThongBaoNhanh(ketQua.loi); return; }
      const capNhat = { trang_thai: "resolved", ngay_xu_ly_xong: new Date().toISOString() };
      if (ketQua.typeData) capNhat.du_lieu_loai = ketQua.typeData;
      if (q && !q.nguoi_xu_ly) capNhat.nguoi_xu_ly = nguCanh.staff.id;   // chưa ai nhận → người bấm hoàn tất là người xử lý
      const { error: loi } = await nguCanh.supabase.from("yeu_cau_bao_gia").update(capNhat).eq("id", id);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("✓ Đã hoàn tất yêu cầu");
      taiYeuCau();
    };
  });
  // Mở lại yêu cầu đã đóng (VD khách phát hiện thêm sản phẩm lỗi): về "Đang xử lý", form tick sản phẩm hiện lại,
  // các sản phẩm đã ghi nhận vẫn được tick sẵn → nhân viên chỉ tick thêm món mới rồi Hoàn tất lần nữa.
  document.querySelectorAll("[data-reopen]").forEach(phanTu => {
    phanTu.onclick = async () => {
      if (!confirm("Mở lại yêu cầu này để xử lý tiếp?")) return;
      const id = phanTu.getAttribute("data-reopen");
      const q = duLieuTrang.danhSachBaoGia.find(x => x.id === id);
      const capNhat = { trang_thai: "processing", ngay_xu_ly_xong: null };
      if (q && !q.nguoi_xu_ly) capNhat.nguoi_xu_ly = nguCanh.staff.id;
      const { error: loi } = await nguCanh.supabase.from("yeu_cau_bao_gia").update(capNhat).eq("id", id);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("✓ Đã mở lại yêu cầu");
      taiYeuCau();
    };
  });
  document.querySelectorAll("[data-mark-cancelled]").forEach(phanTu => {
    phanTu.onclick = () => danhDauDaHuy(phanTu.getAttribute("data-mark-cancelled"));
  });

  // Báo giá: thao tác dòng sản phẩm (giữ nguyên logic cũ)
  document.querySelectorAll("[data-save-item]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const maMucHang = phanTu.getAttribute("data-save-item");
      const gia = Number(document.querySelector(`[data-price="${maMucHang}"]`).value);
      const chietKhau = Number(document.querySelector(`[data-discount="${maMucHang}"]`).value);
      const soLuong = Number(document.querySelector(`[data-qty="${maMucHang}"]`).value) || 1;
      const { error: loi } = await nguCanh.supabase.from("chi_tiet_yeu_cau_bao_gia").update({ don_gia: gia, phan_tram_chiet_khau: chietKhau, so_luong: soLuong }).eq("id", maMucHang);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("✓ Đã lưu dòng sản phẩm");
      taiDongYeuCau(duLieuTrang.baoGiaDangMo);
    };
  });
  document.querySelectorAll("[data-delete-item]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const maMucHang = phanTu.getAttribute("data-delete-item");
      if (!confirm("Xóa dòng sản phẩm này khỏi yêu cầu?")) return;
      const { error: loi } = await nguCanh.supabase.from("chi_tiet_yeu_cau_bao_gia").delete().eq("id", maMucHang);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("Đã xóa dòng sản phẩm");
      taiDongYeuCau(duLieuTrang.baoGiaDangMo);
    };
  });
  document.querySelectorAll("[data-add-item]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const maMucThem = phanTu.getAttribute("data-add-item");
      const ma = document.querySelector(`[data-new-code="${maMucThem}"]`).value.trim();
      const soLuong = Number(document.querySelector(`[data-new-qty="${maMucThem}"]`).value) || 1;
      let gia = Number(document.querySelector(`[data-new-price="${maMucThem}"]`).value) || 0;
      if (!ma) { hienThongBaoNhanh("Vui lòng nhập mã hàng hoặc mô tả sản phẩm"); return; }
      const { data: sanPhamDaCo } = await nguCanh.supabase.from("san_pham").select("id, gia_le_vnd").eq("ma_san_pham", ma).maybeSingle();
      if (sanPhamDaCo && !gia) gia = sanPhamDaCo.gia_le_vnd || 0;
      const goiDuLieu = sanPhamDaCo
        ? { yeu_cau_bao_gia_id: maMucThem, san_pham_id: sanPhamDaCo.id, so_luong: soLuong, don_gia: gia, phan_tram_chiet_khau: 0 }
        : { yeu_cau_bao_gia_id: maMucThem, ma_san_pham_van_ban: ma, so_luong: soLuong, don_gia: gia, phan_tram_chiet_khau: 0 };
      const { error: loi } = await nguCanh.supabase.from("chi_tiet_yeu_cau_bao_gia").insert(goiDuLieu);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("✓ Đã thêm dòng sản phẩm");
      taiDongYeuCau(maMucThem);
    };
  });
}
