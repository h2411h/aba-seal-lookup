// Trang lien-he.html — yêu cầu Bảo hành / Đổi trả: hiện sản phẩm thuộc đơn để tích chọn, thu thập số lượng lỗi và mô tả lỗi.
import { maHoaHtml } from "../../../js/dung-chung/core.js";
import { layMucHangDon } from "./lien-he-don-hang.js";

export const khungSanPhamBaoHanh = document.getElementById("cWarrantyProductsWrap");
export const oSanPhamBaoHanh = document.getElementById("cWarrantyProducts");

export function veSanPhamBaoHanh(don) {
  if (!oSanPhamBaoHanh) return;
  const danhSachMucHang = layMucHangDon(don);
  if (!don) {
    oSanPhamBaoHanh.innerHTML = '<div class="request-help">Chọn đơn đã giao trước. Sau đó hệ thống sẽ chỉ hiện sản phẩm thuộc đơn.</div>';
    return;
  }
  if (!danhSachMucHang.length) {
    oSanPhamBaoHanh.innerHTML = '<div class="request-help">Đơn này chưa có sản phẩm để chọn.</div>';
    return;
  }
  oSanPhamBaoHanh.innerHTML = danhSachMucHang.map(mucHang => {
    const p = mucHang.san_pham;
    const soLuong = Number(mucHang.so_luong || 0);
    return `<label class="warranty-product-option">
      <input type="checkbox" data-warranty-item="${mucHang.id}" data-product-id="${p.id}">
      <span class="warranty-product-main"><b>${maHoaHtml(p.ma_san_pham) || 'Sản phẩm'}</b><small>${maHoaHtml(p.hang_san_xuat) || ''} · Đã mua ${soLuong}</small></span>
      <span class="warranty-product-fields" data-warranty-fields="${mucHang.id}" style="display:none">
        <span><small>Số lượng lỗi</small><input type="number" min="1" max="${soLuong}" value="1" data-warranty-qty="${mucHang.id}"></span>
        <span class="warranty-issue"><small>Mô tả lỗi</small><input type="text" placeholder="VD: Gioăng bị đứt khi chạy máy" data-warranty-issue="${mucHang.id}"></span>
      </span>
    </label>`;
  }).join('');

  oSanPhamBaoHanh.querySelectorAll('[data-warranty-item]').forEach(hamGoiLai => {
    hamGoiLai.addEventListener('change', () => {
      const cacTruong = oSanPhamBaoHanh.querySelector(`[data-warranty-fields="${hamGoiLai.dataset.warrantyItem}"]`);
      if (cacTruong) cacTruong.style.display = hamGoiLai.checked ? 'flex' : 'none';
    });
  });
}

// Khóa trong từng phần tử (order_item_id, quantity_issue...) được lưu vào du_lieu_loai.products và trang nhân viên đọc lại — không đổi tên.
export function thuThapSanPhamBaoHanh(don) {
  const danhSachMucHang = layMucHangDon(don);
  const daChon = [];
  oSanPhamBaoHanh?.querySelectorAll('[data-warranty-item]:checked').forEach(hamGoiLai => {
    const mucHang = danhSachMucHang.find(x => String(x.id) === String(hamGoiLai.dataset.warrantyItem));
    if (!mucHang) return;
    const soLuongToiDa = Number(mucHang.so_luong || 0);
    const oNhapSoLuong = oSanPhamBaoHanh.querySelector(`[data-warranty-qty="${mucHang.id}"]`);
    const oNhapVanDe = oSanPhamBaoHanh.querySelector(`[data-warranty-issue="${mucHang.id}"]`);
    const soLuongMuc = Number(oNhapSoLuong?.value || 0);
    const vanDe = oNhapVanDe?.value.trim() || '';
    daChon.push({
      order_item_id: mucHang.id,
      product_id: mucHang.san_pham.id,
      product_code: mucHang.san_pham.ma_san_pham || null,
      quantity_ordered: soLuongToiDa,
      quantity_issue: soLuongMuc,
      issue_description: vanDe
    });
  });
  return daChon;
}
