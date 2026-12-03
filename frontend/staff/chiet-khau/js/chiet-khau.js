// Logic trang staff/chiet-khau.html — cấu hình chiết khấu theo SỐ LƯỢNG và/hoặc GIÁ TRỊ đơn hàng
// (mục 2 yêu cầu nghiệp vụ bổ sung). Không hard-code luật giảm giá trong code — mọi quy tắc nằm
// trong bảng discount_rules, admin cấu hình được số lượng tối thiểu / giá trị tối thiểu / % giảm /
// phạm vi áp dụng / thời gian áp dụng. Nếu nhiều quy tắc cùng đạt điều kiện, hệ thống (hàm SQL
// compute_best_discount) tự chọn mức % CAO NHẤT, không cộng dồn.
import { batBuocNhanVien, hienThiThanhBenNhanVien, layHuyHieuThanhBen, ganDangXuat, hienThongBaoNhanh, batDongBoThoiGianThuc } from "../../js/nhan-vien-chung.js";
import { maHoaHtml } from "../../../js/dung-chung/core.js";
import { dinhDangTien } from "../../../js/dung-chung/core.js";
const phanTuGoc = document.getElementById("root");
let nguCanh = null, huyHieu = {};
let duLieuTrang = { quyTac: [], loaiSanPham: [], hienFormThem: false, dangGui: false };

function coQuyenQuanLyChietKhau() { return ['sales', 'warehouse', 'admin'].includes(nguCanh.staff.vai_tro); } // Kinh doanh cũng được quản lý chiết khấu
// Nhận chuỗi yyyy-mm-dd của <input type="date">, trả null nếu rỗng (khác dinhDangNgayVN dùng chung, vốn nhận mốc giờ ISO).
function ngayYmdSangVN(d) { return d ? new Date(d + "T00:00:00").toLocaleDateString("vi-VN") : null; }

function trangThaiQuyTac(r) {
  const homNay = new Date().toISOString().slice(0, 10);
  if (!r.dang_hoat_dong) return { label: "Đã tắt", cls: "cancelled" };
  if (r.ngay_bat_dau && homNay < r.ngay_bat_dau) return { label: "Chưa bắt đầu", cls: "pending" };
  if (r.ngay_ket_thuc && homNay > r.ngay_ket_thuc) return { label: "Đã hết hạn", cls: "cancelled" };
  return { label: "Đang áp dụng", cls: "completed" };
}
function nhanPhamVi(r) {
  if (r.pham_vi === "all") return "Toàn bộ sản phẩm";
  if (r.pham_vi === "product_type") {
    const t = duLieuTrang.loaiSanPham.find(t => t.id === r.loai_san_pham_id);
    return t ? `Loại: ${maHoaHtml(t.hang_san_xuat)} ${maHoaHtml(t.ma_loai)}` : "Theo loại hình dáng";
  }
  return `${(r.danh_sach_ma_san_pham || []).length} mã: ${maHoaHtml((r.danh_sach_ma_san_pham || []).slice(0, 3).join(", "))}${(r.danh_sach_ma_san_pham || []).length > 3 ? '…' : ''}`;
}
function nhanDieuKien(r) {
  const cacPhan = [];
  if (r.so_luong_toi_thieu) cacPhan.push(`≥ ${r.so_luong_toi_thieu} sản phẩm cùng loại`);
  if (r.gia_tri_don_toi_thieu) cacPhan.push(`≥ ${dinhDangTien(r.gia_tri_don_toi_thieu)}`);
  return cacPhan.length ? cacPhan.join(" và ") : "Không điều kiện (áp dụng luôn)";
}

async function taiTatCa() {
  const [{ data: cacQuyTac }, { data: cacLoai }] = await Promise.all([
    nguCanh.supabase.from("quy_tac_chiet_khau").select("*").order("ngay_tao", { ascending: false }),
    nguCanh.supabase.from("loai_san_pham").select("id, hang_san_xuat, ma_loai")
  ]);
  duLieuTrang.quyTac = cacQuyTac || [];
  duLieuTrang.loaiSanPham = cacLoai || [];
  hienThiTrang();
}

// Khung HTML của form nằm trong <template id="mauThemQuyTac"> ở chiet-khau.html (không có dữ liệu động);
// mỗi lần hiện chỉ nhân bản lại, các ô nhập luôn trống như khi dựng bằng chuỗi.
// Trả về null nếu HTML của trang không có template (trình duyệt còn giữ HTML cũ mà đã nạp JS mới).
function hienThiBieuMauThem() {
  const mau = document.getElementById("mauThemQuyTac");
  return mau ? mau.content.cloneNode(true) : null;
}

// Không mở được form: đóng form, báo lỗi rõ ràng; phần còn lại của trang (bảng, bật/tắt, xóa) vẫn dùng bình thường.
function baoLoiBieuMauThem(lyDo) {
  duLieuTrang.hienFormThem = false;
  console.error("Chiết khấu: không mở được form thêm quy tắc — " + lyDo);
  hienThongBaoNhanh("Không mở được form thêm quy tắc (" + lyDo + "). Hãy tải lại trang bằng Ctrl+Shift+R.");
}

function hienThiBang() {
  return `
    <table><thead><tr><th>Tên quy tắc</th><th>Điều kiện</th><th>Giảm</th><th>Phạm vi</th><th>Thời gian</th><th>Trạng thái</th>${coQuyenQuanLyChietKhau() ? '<th></th>' : ''}</tr></thead>
    <tbody>${duLieuTrang.quyTac.map(r => {
      const thongKeKhach = trangThaiQuyTac(r);
      return `<tr>
        <td><b>${maHoaHtml(r.ten)}</b></td>
        <td style="font-size:12.5px">${nhanDieuKien(r)}</td>
        <td><b>${Number(r.phan_tram_chiet_khau)}%</b></td>
        <td>${nhanPhamVi(r)}</td>
        <td style="font-size:12px">${ngayYmdSangVN(r.ngay_bat_dau) || 'Ngay khi tạo'} → ${ngayYmdSangVN(r.ngay_ket_thuc) || 'Không giới hạn'}</td>
        <td><span class="badge ${thongKeKhach.cls}">${thongKeKhach.label}</span></td>
        ${coQuyenQuanLyChietKhau() ? `<td style="white-space:nowrap">
          <button class="btn small ghost" data-toggle="${r.id}">${r.dang_hoat_dong ? 'Tắt' : 'Bật'}</button>
          <button class="btn small ghost" data-delete="${r.id}" style="color:#c0392b">Xoá</button>
        </td>` : ''}
      </tr>`;
    }).join("") || `<tr><td colspan="7" class="empty">Chưa có quy tắc chiết khấu nào</td></tr>`}</tbody></table>`;
}

function hienThiTrang() {
  document.getElementById("staffSidebar").innerHTML = hienThiThanhBenNhanVien(nguCanh.staff, nguCanh.session, 'chiet-khau.html', huyHieu);
  document.getElementById("noiDungTrang").innerHTML = `
  <div class="toolbar"><h1 class="page-title" style="margin:0">Chiết khấu theo số lượng</h1>
    ${coQuyenQuanLyChietKhau() && !duLieuTrang.hienFormThem ? `<button class="btn" id="btnAdd">+ Thêm quy tắc</button>` : ''}
  </div>
  <p style="color:var(--steel);font-size:13px;margin:-10px 0 20px">
    Chiết khấu <b>tự động áp dụng</b> khi khách mua đủ số lượng/giá trị cùng 1 loại sản phẩm trong đơn — hiển thị rõ trên báo giá và đơn hàng. Nếu đạt nhiều quy tắc cùng lúc, hệ thống chỉ áp mức % <b>cao nhất</b>, không cộng dồn.
    ${!coQuyenQuanLyChietKhau() ? '<br/>🔒 Quản trị viên, Kinh doanh và Thủ kho được thêm/sửa/xoá quy tắc.' : ''}
  </p>
  ${hienThiBang()}
  `;
  // Form thêm (nếu đang mở) nằm giữa đoạn mô tả và bảng, đúng vị trí cũ.
  if (duLieuTrang.hienFormThem) {
    const bangDich = document.getElementById("noiDungTrang").querySelector("table");
    const bieuMau = hienThiBieuMauThem();
    if (!bieuMau || !bangDich) {
      baoLoiBieuMauThem(!bieuMau ? "thiếu khuôn form trong HTML, có thể trình duyệt còn giữ bản HTML cũ" : "không tìm thấy bảng để đặt form phía trên");
      hienThiTrang(); // vẽ lại với form đóng để nút "+ Thêm quy tắc" hiện lại
      return;
    }
    bangDich.before(bieuMau);
  }
  document.getElementById("khuVucModal").innerHTML = "";
  ganDangXuat(nguCanh.supabase);
  ganSuKien();
}

function ganSuKien() {
  const nutThem = document.getElementById("btnAdd");
  if (nutThem) nutThem.onclick = () => { duLieuTrang.hienFormThem = true; hienThiTrang(); };
  const huyThem = document.getElementById("cancelAdd");
  if (huyThem) huyThem.onclick = () => { duLieuTrang.hienFormThem = false; hienThiTrang(); };

  const phamViNhapNhanh = document.getElementById("npScope");
  const khungMaSanPhamNhapNhanh = document.getElementById("npProductCodesWrap");
  if (phamViNhapNhanh) phamViNhapNhanh.onchange = () => {
    khungMaSanPhamNhapNhanh.style.display = phamViNhapNhanh.value === "products" ? "block" : "none";
  };

  const guiThem = document.getElementById("submitAdd");
  if (guiThem) guiThem.onclick = async () => {
    if (duLieuTrang.dangGui) return;
    const ten = document.getElementById("npName").value.trim();
    const phan_tram_chiet_khau = Number(document.getElementById("npPercent").value);
    const so_luong_toi_thieu = Number(document.getElementById("npMinQty").value) || null;
    const gia_tri_don_toi_thieu = Number(document.getElementById("npMinValue").value) || null;
    const pham_vi = document.getElementById("npScope").value;
    const danh_sach_ma_san_pham = pham_vi === "products"
      ? document.getElementById("npProductCodes").value.split(",").map(s => s.trim()).filter(Boolean)
      : null;
    // Ô ngày là <input type="date"> mặc định: .value là "yyyy-mm-dd" hoặc "" (để trống = không giới hạn).
    const ngay_bat_dau = document.getElementById("npStart").value || null;
    const ngay_ket_thuc = document.getElementById("npEnd").value || null;

    if (!ten) { hienThongBaoNhanh("Vui lòng nhập tên quy tắc"); return; }
    if (!phan_tram_chiet_khau || phan_tram_chiet_khau <= 0 || phan_tram_chiet_khau > 100) { hienThongBaoNhanh("Vui lòng nhập % giảm hợp lệ (0-100)"); return; }
    if (!so_luong_toi_thieu && !gia_tri_don_toi_thieu) { hienThongBaoNhanh("Cần ít nhất 1 điều kiện: số lượng tối thiểu hoặc giá trị tối thiểu"); return; }
    if (pham_vi === "products" && (!danh_sach_ma_san_pham || danh_sach_ma_san_pham.length === 0)) { hienThongBaoNhanh("Vui lòng nhập ít nhất 1 mã sản phẩm"); return; }
    if (ngay_bat_dau && ngay_ket_thuc && ngay_bat_dau > ngay_ket_thuc) { hienThongBaoNhanh("Ngày bắt đầu phải trước ngày kết thúc"); return; }

    duLieuTrang.dangGui = true;
    guiThem.disabled = true;
    guiThem.textContent = "Đang thêm…";
    try {
      const { error: loi } = await nguCanh.supabase.from("quy_tac_chiet_khau").insert({
        ten, phan_tram_chiet_khau, so_luong_toi_thieu, gia_tri_don_toi_thieu,
        pham_vi, danh_sach_ma_san_pham, ngay_bat_dau, ngay_ket_thuc, dang_hoat_dong: true, nguoi_tao: nguCanh.staff.id
      });
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("Đã thêm quy tắc chiết khấu");
      duLieuTrang.hienFormThem = false;
      taiTatCa();
    } catch (e) {
      hienThongBaoNhanh("Lỗi không xác định: " + e.message);
    } finally {
      duLieuTrang.dangGui = false;
    }
  };

  document.querySelectorAll("[data-toggle]").forEach(nutBam => {
    nutBam.onclick = async () => {
      const id = nutBam.getAttribute("data-toggle");
      const quyTacXet = duLieuTrang.quyTac.find(r => r.id === id);
      const { error: loi } = await nguCanh.supabase.from("quy_tac_chiet_khau").update({ dang_hoat_dong: !quyTacXet.dang_hoat_dong }).eq("id", id);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      taiTatCa();
    };
  });

  document.querySelectorAll("[data-delete]").forEach(nutBam => {
    nutBam.onclick = async () => {
      if (!confirm("Xoá vĩnh viễn quy tắc chiết khấu này?")) return;
      const id = nutBam.getAttribute("data-delete");
      const { error: loi } = await nguCanh.supabase.from("quy_tac_chiet_khau").delete().eq("id", id);
      if (loi) { hienThongBaoNhanh("Lỗi: " + loi.message); return; }
      hienThongBaoNhanh("Đã xoá quy tắc");
      taiTatCa();
    };
  });
}

(async () => {
  nguCanh = await batBuocNhanVien(phanTuGoc, { requireRole: ['sales', 'warehouse', 'admin'], activePage: "chiet-khau.html" });
  if (!nguCanh) return;
  huyHieu = await layHuyHieuThanhBen(nguCanh.supabase, nguCanh.staff);
  await taiTatCa();
  batDongBoThoiGianThuc(nguCanh, huyHieu, { trang: "chiet-khau.html", bang: ["quy_tac_chiet_khau"], lamMoi: taiTatCa, dangBan: () => duLieuTrang.hienFormThem || duLieuTrang.dangGui });
})();
