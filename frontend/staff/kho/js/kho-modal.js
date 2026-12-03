// Trang staff/kho.html — HỘP THOẠI: Thêm/Sửa sản phẩm, Xuất kho không bán hàng, lưu giá bán.
import { dinhDangTien } from "../../../js/dung-chung/core.js";
import { hienThongBaoNhanh } from "../../js/nhan-vien-chung.js";
import { CHUA_CO_HOA_DON, taiDuLieu, taoSoPhieuNhap } from "./kho-data.js";
import { dienOChonKho, duLieuTrang, hienThiTrang, nguCanh, nhanBanMau } from "./kho-state.js";

function soHoacNull(v) { const n = Number(v); return v === "" || v == null || isNaN(n) ? null : n; }

// ===== DỰNG HỘP THOẠI =====
// Khung HTML nằm trong staff/kho.html (thẻ template); ở đây chỉ nhân bản rồi điền phần thay đổi.
export function dungHopThemSanPham() {
  const hop = nhanBanMau("mauHopThemSanPham");
  const sua = duLieuTrang.suaSanPham;           // có giá trị = đang sửa; null = thêm mới
  const dienO = (id, giaTri) => hop.querySelector("#" + id).setAttribute("value", giaTri ?? "");
  hop.querySelector("h3").textContent = sua ? "Sửa sản phẩm " + sua.ma_san_pham : "Thêm sản phẩm mới";
  dienO("apCode", sua?.ma_san_pham);
  dienO("apBrand", sua?.hang_san_xuat);
  dienO("apId", sua?.duong_kinh_trong);
  dienO("apOd", sua?.duong_kinh_ngoai);
  dienO("apTh", sua?.do_day);
  dienO("apMaterial", sua?.vat_lieu);
  if (sua) hop.querySelector("#khoiNhapLanDau").remove();   // sửa thì không có phần "Nhập kho lần đầu"
  else dienOChonKho(hop.querySelector("#apWarehouse"));
  hop.querySelector("#apSubmit").textContent = sua ? "Lưu thay đổi" : "Tạo sản phẩm";
  return hop;
}

// Chỉ còn XUẤT KHO không bán hàng (hàng hỏng, hao hụt, xuất mẫu, trả nhà cung cấp; danh sách lý do nằm trong kho.html). Hàng quá hạn lưu kho thì tiêu hủy ở trang Hạn lưu kho.
// - Nhập kho: dùng nút "Nhập kho nhiều mã" (nhập 1 mã thì điền 1 dòng).
// - Bán cho khách: tạo đơn ở trang Đơn hàng, hệ thống tự xuất kho khi chuyển "Đang giao" và tính tiền ở đơn.
export function dungHopGiaoDich() {
  const hop = nhanBanMau("mauHopGiaoDich");
  dienOChonKho(hop.querySelector("#tWarehouse"));
  return hop;
}

// Gắn sự kiện cho hộp thoại thêm sản phẩm / giao dịch / sửa giá (tách ra từ hienThiTrang).
export function ganSuKienHopThoai() {

  const nutGiaoDichMoi = document.getElementById("btnNewTrans");
  if (nutGiaoDichMoi) nutGiaoDichMoi.onclick = () => { duLieuTrang.hienHopGiaoDich = true; hienThiTrang(); };
  const huyGiaoDich = document.getElementById("tCancel");
  if (huyGiaoDich) huyGiaoDich.onclick = () => { duLieuTrang.hienHopGiaoDich = false; hienThiTrang(); };

  const nutThemSanPham = document.getElementById("btnAddProduct");
  if (nutThemSanPham) nutThemSanPham.onclick = () => { duLieuTrang.hienHopThemSanPham = true; hienThiTrang(); };
  const nutHuyThem = document.getElementById("apCancel");
  if (nutHuyThem) nutHuyThem.onclick = () => { duLieuTrang.hienHopThemSanPham = false; duLieuTrang.suaSanPham = null; hienThiTrang(); };
  // Nút "Sửa" ở bảng tồn kho: mở lại đúng form này, đã điền sẵn thông số hiện có.
  document.querySelectorAll("[data-edit-sp]").forEach(phanTu => {
    phanTu.onclick = () => {
      const dong = duLieuTrang.tonKhoTheoKho.find(x => x.san_pham_id === phanTu.getAttribute("data-edit-sp"));
      duLieuTrang.suaSanPham = dong?.san_pham || null;
      duLieuTrang.hienHopThemSanPham = !!duLieuTrang.suaSanPham;
      hienThiTrang();
    };
  });
  const oSoLuongThem = document.getElementById("apQty");
  const oGiaVonThem = document.getElementById("apCost");
  const tongGiaVonThem = document.getElementById("apCostTotal");
  if (oSoLuongThem && oGiaVonThem && tongGiaVonThem) {
    const dongBoTongGiaVonThem = () => {
      const q = Number(oSoLuongThem.value) || 0, c = Number(oGiaVonThem.value) || 0;
      tongGiaVonThem.textContent = (q > 0 && c > 0) ? `= Tổng tiền lô này: ${dinhDangTien((q * c))} (${q} × ${dinhDangTien(c)})` : "";
    };
    oSoLuongThem.oninput = dongBoTongGiaVonThem; oGiaVonThem.oninput = dongBoTongGiaVonThem; dongBoTongGiaVonThem();
  }
  const nutGuiThem = document.getElementById("apSubmit");
  if (nutGuiThem) nutGuiThem.onclick = async () => {
    const { supabase, staff: nhanVien } = nguCanh;
    const thongSo = () => ({
      hang_san_xuat: document.getElementById("apBrand").value.trim() || null,
      duong_kinh_trong: soHoacNull(document.getElementById("apId").value),
      duong_kinh_ngoai: soHoacNull(document.getElementById("apOd").value),
      do_day: soHoacNull(document.getElementById("apTh").value),
      vat_lieu: document.getElementById("apMaterial").value.trim() || null
    });
    if (duLieuTrang.suaSanPham) {            // chế độ SỬA: cập nhật mã + thông số, không đụng tới kho/giá
      const maMoi = document.getElementById("apCode").value.trim();
      if (!maMoi) { hienThongBaoNhanh("Mã hàng không được để trống"); return; }
      const { data: trung } = await supabase.from("san_pham").select("id").eq("ma_san_pham", maMoi).neq("id", duLieuTrang.suaSanPham.id).limit(1);
      if (trung?.length) { hienThongBaoNhanh("Mã " + maMoi + " đã có sản phẩm khác dùng — không đổi được"); return; }
      const { error: loi } = await supabase.from("san_pham").update({ ma_san_pham: maMoi, ...thongSo() }).eq("id", duLieuTrang.suaSanPham.id);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("Đã cập nhật sản phẩm " + maMoi);
      duLieuTrang.hienHopThemSanPham = false; duLieuTrang.suaSanPham = null;
      taiDuLieu();
      return;
    }
    const ma = document.getElementById("apCode").value.trim();
    const maKho = document.getElementById("apWarehouse").value;
    const soLuong = Number(document.getElementById("apQty").value);
    const giaVon = document.getElementById("apCost").value;
    const ghi_chu = document.getElementById("apNote").value.trim();
    if (!ma) { hienThongBaoNhanh("Vui lòng nhập mã hàng"); return; }
    if (!soLuong || soLuong <= 0) { hienThongBaoNhanh("Số lượng nhập phải lớn hơn 0"); return; }
    if (giaVon === "" || Number(giaVon) < 0) { hienThongBaoNhanh("Vui lòng nhập giá nhập/đơn vị để hệ thống tính giá vốn"); return; }
    const { data: daCo } = await supabase.from("san_pham").select("id").eq("ma_san_pham", ma).maybeSingle();
    if (daCo) { hienThongBaoNhanh("Mã hàng này đã tồn tại — vào Sản phẩm để sửa ảnh/mô tả, hoặc Kho hàng để ghi thêm giao dịch nhập"); return; }
    const { data: sanPhamMoi, error: loiSanPham } = await supabase.from("san_pham").insert({
      ma_san_pham: ma, ...thongSo(), don_vi_tinh: 'Cái',
      so_luong_ton: 0, gia_le_vnd: 0
    }).select().single();
    if (loiSanPham) { hienThongBaoNhanh("Lỗi tạo sản phẩm: " + loiSanPham.message); return; }
    const soPhieu = await taoSoPhieuNhap(supabase);
    const { error: loiGiaoDich } = await supabase.from("giao_dich_kho").insert({
      san_pham_id: sanPhamMoi.id, kho_id: maKho, loai_giao_dich: 'import',
      so_luong: soLuong, don_gia_von: Number(giaVon), so_phieu: soPhieu, ghi_chu_tham_chieu: ghi_chu || CHUA_CO_HOA_DON, nguoi_tao: nhanVien.id
    });
    if (loiGiaoDich) { hienThongBaoNhanh("Đã tạo sản phẩm nhưng lỗi ghi giao dịch nhập: " + loiGiaoDich.message); duLieuTrang.hienHopThemSanPham = false; taiDuLieu(); return; }
    hienThongBaoNhanh(`Đã tạo sản phẩm ${ma} — phiếu nhập ${soPhieu}`);
    duLieuTrang.hienHopThemSanPham = false;
    taiDuLieu();
  };

  document.querySelectorAll("[data-save-price]").forEach(phanTu => {
    phanTu.onclick = async () => {
      const idSanPham = phanTu.getAttribute("data-save-price");
      const dong = duLieuTrang.tonKhoTheoKho.find(s => s.san_pham_id === idSanPham);
      const gia = Number(document.querySelector(`[data-price="${idSanPham}"]`).value);
      const giaCu = dong?.san_pham?.gia_le_vnd ?? 0;
      if (Number(giaCu) === gia) { hienThongBaoNhanh("Không có thay đổi nào để lưu"); return; }
      const { error: loi } = await nguCanh.supabase.from("san_pham").update({ gia_le_vnd: gia }).eq("id", idSanPham);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("Đã lưu giá bán");
      taiDuLieu();
    };
  });

  const guiGiaoDich = document.getElementById("tSubmit");
  if (guiGiaoDich) guiGiaoDich.onclick = async () => {
    const { supabase, staff: nhanVien } = nguCanh;
    const ma = document.getElementById("tCode").value.trim();
    const maKho = document.getElementById("tWarehouse").value;
    const soLuong = Number(document.getElementById("tQty").value);
    const lyDo = document.getElementById("tReason").value;
    const ghiThem = document.getElementById("tNote").value.trim();
    const ghi_chu = "Xuất kho không bán — " + lyDo + (ghiThem ? ": " + ghiThem : "");
    if (!ma) { hienThongBaoNhanh("Vui lòng nhập mã sản phẩm"); return; }
    if (!(soLuong >= 1)) { hienThongBaoNhanh("Số lượng phải từ 1 trở lên"); return; }
    const { data: sanPhamXet } = await supabase.from("san_pham").select("id, so_luong_ton").eq("ma_san_pham", ma).single();
    if (!sanPhamXet) { hienThongBaoNhanh("Không tìm thấy mã sản phẩm " + ma); return; }
    // Ghi lại giá vốn bình quân lúc xuất để lịch sử có số tiền (giá trị hàng rời kho). Không làm đổi giá vốn bình quân.
    const { data: giaVon } = await supabase.from("gia_von_san_pham").select("gia_von_binh_quan_vnd").eq("san_pham_id", sanPhamXet.id).maybeSingle();
    const goiDuLieu = {
      san_pham_id: sanPhamXet.id, kho_id: maKho, loai_giao_dich: "export",
      so_luong: soLuong, don_gia_von: giaVon?.gia_von_binh_quan_vnd ?? null, ghi_chu_tham_chieu: ghi_chu, nguoi_tao: nhanVien.id
    };
    const { error: loi } = await supabase.from("giao_dich_kho").insert(goiDuLieu);
    if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
    duLieuTrang.hienHopGiaoDich = false;
    hienThongBaoNhanh("Đã xuất kho");
    taiDuLieu();
  };
}
