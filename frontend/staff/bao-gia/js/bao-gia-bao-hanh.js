// Trang staff/bao-gia.html — NGHIỆP VỤ BẢO HÀNH / ĐỔI TRẢ: dòng sản phẩm của đơn đã giao, thu thập dữ liệu, sự kiện chọn sản phẩm/đơn.
import { duLieuTrang, hienThiKetQua } from "./bao-gia-state.js";
import { dungMau } from "./bao-gia-mau.js";

// ===== BẢO HÀNH =====
// Dữ liệu bảo hành: các dòng sản phẩm của đơn đã mua và thông tin nhân viên liên quan.

// Danh sách sản phẩm trong đơn cho yêu cầu bảo hành/đổi trả (mẫu HTML: tpl-bao-hanh-dong trong bao-gia.html).
export function cacDongSanPhamBaoHanh(thongTinDon, duLieuLoaiYeuCau = {}) {
  const daLuu = Array.isArray(duLieuLoaiYeuCau.products) && duLieuLoaiYeuCau.products.length
    ? duLieuLoaiYeuCau.products
    : (duLieuLoaiYeuCau.product_id ? [{ product_id: duLieuLoaiYeuCau.product_id, quantity_issue: 1, issue_description: duLieuLoaiYeuCau.issue_description || '' }] : []);
  const banDoDaLuu = new Map(daLuu.map(x => [String(x.order_item_id || x.product_id), x]));
  const danhSachMucHang = thongTinDon?.chi_tiet_don_hang || [];
  if (!thongTinDon) return dungMau('tpl-goi-y', { noiDung: 'Chọn đơn đã giao trước để hệ thống hiển thị đúng sản phẩm trong đơn.' });
  if (!danhSachMucHang.length) return dungMau('tpl-goi-y', { noiDung: 'Đơn này không có sản phẩm.' });
  const cacDong = danhSachMucHang.map(mucHang => {
    const p = mucHang.san_pham || {};
    const khoa = String(mucHang.id || p.id);
    const cu = banDoDaLuu.get(khoa) || daLuu.find(x => String(x.product_id) === String(p.id));
    const daTich = !!cu;
    return dungMau('tpl-bao-hanh-dong', {
      khoa, idMucHang: mucHang.id || '', idSanPham: p.id || '',
      maSanPham: p.ma_san_pham || 'Sản phẩm',
      daMua: Number(mucHang.so_luong || 0),
      soLuongLoi: Number(cu?.quantity_issue || 1),
      moTaLoi: cu?.issue_description || '',
      tichAttr: daTich ? 'checked' : '',
      khoaAttr: daTich ? '' : 'disabled'
    });
  }).join('');
  return dungMau('tpl-bao-hanh-ds', { dongHtml: cacDong });
}

export function thuThapDuLieuBaoHanh(khungChua) {
  const danhSachSanPham = [];
  khungChua?.querySelectorAll('[data-warranty-check]:checked').forEach(hamGoiLai => {
    const khoa = hamGoiLai.getAttribute('data-warranty-check');
    const oSoLuong = khungChua.querySelector(`[data-warranty-qty="${khoa}"]`);
    const oVanDe = khungChua.querySelector(`[data-warranty-issue="${khoa}"]`);
    const dong = khungChua.querySelector(`[data-warranty-row="${khoa}"]`);
    const mucHangDon = dong?.dataset?.orderItem;
    const idSanPham = dong?.dataset?.productId;
    danhSachSanPham.push({
      order_item_id: mucHangDon || khoa,
      product_id: idSanPham || null,
      quantity_issue: Number(oSoLuong?.value || 0),
      issue_description: oVanDe?.value.trim() || ''
    });
  });
  return danhSachSanPham;
}

// Sự kiện của form bảo hành (tick chọn sản phẩm, đổi đơn). bao-gia-events.js gọi hàm này đúng chỗ trước đây các khối này nằm trong ganSuKienKetQua.
export function ganSuKienBaoHanh() {
  document.querySelectorAll('[data-warranty-check]').forEach(hamGoiLai => {
    hamGoiLai.onchange = () => {
      const dong = hamGoiLai.closest('[data-warranty-row]');
      dong?.querySelectorAll('[data-warranty-qty],[data-warranty-issue]').forEach(phanTu => { phanTu.disabled = !hamGoiLai.checked; });
    };
  });
  document.querySelectorAll('[data-warranty-order]').forEach(phanTu => {
    phanTu.onchange = () => {
      const id = phanTu.getAttribute('data-warranty-order');
      const q = duLieuTrang.danhSachBaoGia.find(x => x.id === id);
      if (!q) return;
      const tiepTheo = { ...q, du_lieu_loai: { ...(q.du_lieu_loai || {}), order_id: phanTu.value, products: [] } };
      const chiSo = duLieuTrang.danhSachBaoGia.findIndex(x => x.id === id);
      if (chiSo >= 0) duLieuTrang.danhSachBaoGia[chiSo] = tiepTheo;
      hienThiKetQua();
    };
  });
}
