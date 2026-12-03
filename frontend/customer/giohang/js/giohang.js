// Trang giohang.html.
import { taiHoSoKhach, supabase, daCauHinh, khoiThanhToanLienHe, maHoaHtml, dinhDangTien, hienThongBaoNhanh } from "../../../js/dung-chung/core.js";
import { NGUONG_MIEN_PHI_SHIP, THUE_SUAT_MAC_DINH, tinhPhiVanChuyen, taiQuyTacChietKhau, phanTramChietKhauTotNhat, tinhTongDonHang, chuyenGioHangCu, layGioHang, luuGioHang, soLuongGioHang, capNhatSoGioHangTrenMenu } from "../../../js/dung-chung/gio-hang.js";
import { taoDonHang } from "../../../js/dung-chung/nghiep-vu-don.js";
import { hienThiThongBaoGioLamViec, chuyenDenDangNhap } from "../../../js/dung-chung/ui-chung.js";
const phanTuGoc = document.getElementById("gh-root");

if (!daCauHinh) {
  phanTuGoc.innerHTML = `<div class="empty"><b>Chưa cấu hình.</b> Mở file <code>config.js</code>, điền SUPABASE_ANON_KEY thật rồi tải lại trang.</div>`;
  throw new Error("Chưa cấu hình config.js");
}
chuyenGioHangCu();

// Giỏ hàng lưu riêng theo TÀI KHOẢN đang đăng nhập (session.user.id) — xem lý do ở gio-hang.js.
// Trang này chỉ GỌI các hàm giỏ hàng ở gio-hang.js (luôn truyền session), không tự xử lý giỏ hàng.
function danhSachGioHang() { return Object.values(layGioHang(duLieuTrang.phien)); }
function giaCuoiSanPham(i) { return Number(i.gia_le_vnd || 0); }
// Lựa chọn sản phẩm để thanh toán (kiểu Shopee) — lưu riêng ở localStorage, không dùng để tính giỏ hàng,
// chỉ để nhớ khách đang muốn đặt món nào ngay, món nào để lại giỏ xem sau.
const KHOA_DA_CHON = "aba_cart_selected_v1";
function layDaChon() { try { return JSON.parse(localStorage.getItem(KHOA_DA_CHON) || "{}"); } catch { return {}; } }
function luuDaChon(dangChon) { localStorage.setItem(KHOA_DA_CHON, JSON.stringify(dangChon)); }
function daDuocChon(id) {
  const dangChon = layDaChon();
  return dangChon[id] !== undefined ? !!dangChon[id] : true; // mặc định: sản phẩm mới thêm vào giỏ được chọn sẵn
}
function doiChon(id) {
  const dangChon = layDaChon();
  dangChon[id] = !daDuocChon(id);
  luuDaChon(dangChon);
  hienThiTrang();
}
function doiChonTatCa(giaTri) {
  const dangChon = layDaChon();
  danhSachGioHang().forEach(i => { dangChon[i.id] = giaTri; });
  luuDaChon(dangChon);
  hienThiTrang();
}
function cacDongDaChon() { return danhSachGioHang().filter(i => daDuocChon(i.id)); }
function soDongDaChon() { return cacDongDaChon().reduce((s, i) => s + i.qty, 0); }
function tongTienDaChon() { return cacDongDaChon().reduce((s, i) => s + i.qty * giaCuoiSanPham(i), 0); }

let duLieuTrang = { phien: null, khachHang: null, dangMoThanhToan: false, dangGui: false, thanhCong: null,
  thanhToanMoi: null,
  loaiMucHang: {}, quyTacChietKhau: [] };

// ===== TẢI DỮ LIỆU =====
async function taiPhienDangNhap() {
  const { data: duLieu } = await supabase.auth.getSession();
  duLieuTrang.phien = duLieu.session;
  supabase.auth.onAuthStateChange((_e, s) => { duLieuTrang.phien = s; });
}
async function taiKhachHang() { duLieuTrang.khachHang = await taiHoSoKhach(supabase, duLieuTrang.phien); }

function datSoLuong(id, soLuong) {
  const gioHangKhach = layGioHang(duLieuTrang.phien);
  if (!gioHangKhach[id]) return;
  soLuong = Math.max(1, Math.min(gioHangKhach[id].so_luong_ton ?? 999, Number(soLuong) || 1));
  gioHangKhach[id].qty = soLuong;
  luuGioHang(duLieuTrang.phien, gioHangKhach);
  hienThiTrang();
}
function xoaDong(id) {
  const gioHangKhach = layGioHang(duLieuTrang.phien);
  delete gioHangKhach[id];
  luuGioHang(duLieuTrang.phien, gioHangKhach);
  const dangChon = layDaChon();
  delete dangChon[id];
  luuDaChon(dangChon);
  hienThiTrang();
}

// ===== HIỂN THỊ GIỎ HÀNG =====
function hienThiMatHang(i) {
  const vuotTonKho = (i.so_luong_ton ?? 999) < i.qty;
  const daTich = daDuocChon(i.id);
  const giaCuoi = Number(i.gia_le_vnd || 0);
  const tongDong = giaCuoi * i.qty;
  return `
    <div class="gh-item" data-item="${i.id}" style="${daTich ? '' : 'opacity:.55'}">
      <input type="checkbox" data-select="${i.id}" ${daTich ? 'checked' : ''} style="width:18px;height:18px;flex-shrink:0;margin-right:4px;cursor:pointer" title="Chọn để đặt hàng ngay"/>
      <div class="gh-item-icon">🛢️</div>
      <div class="gh-item-main">
        <div class="gh-item-code">${maHoaHtml(i.ma_san_pham)}</div>
        <div class="gh-item-meta">${maHoaHtml(i.hang_san_xuat) || '—'} · ${dinhDangTien(giaCuoi)} / sản phẩm</div>
        ${vuotTonKho ? `<div class="gh-item-warn">⚠ Chỉ còn ${i.so_luong_ton} trong kho, đã tự điều chỉnh số lượng</div>` : ''}
      </div>
      <div class="gh-qty-stepper">
        <button data-dec="${i.id}" type="button" ${i.qty <= 1 ? 'disabled' : ''}>−</button>
        <input type="number" value="${i.qty}" min="1" max="${i.so_luong_ton ?? 999}" data-qty-input="${i.id}" />
        <button data-inc="${i.id}" type="button" ${i.qty >= (i.so_luong_ton ?? 999) ? 'disabled' : ''}>+</button>
      </div>
      <div class="gh-item-price">${dinhDangTien(tongDong)}</div>
      <button class="gh-item-remove" data-remove="${i.id}" title="Bỏ khỏi giỏ" type="button">✕</button>
    </div>`;
}

// ===== THANH TOÁN =====
function hienThiHopThanhToan() {
  const danhSachMucHang = duLieuTrang.thanhToanMoi || [];
  const { subtotal: tamTinh, qtyDiscount: chietKhauSoLuong, tax: thue, shippingFee: phiVanChuyen, total: tong } = tinhTongDonHang(danhSachMucHang, duLieuTrang.quyTacChietKhau);
  return `
    <div class="modal-bg" id="ghCheckoutBg">
      <div class="modal">
        <h2 style="font-size:17px;margin-top:0">Xác nhận đặt ${danhSachMucHang.length} sản phẩm</h2>
        <div class="gh-checkout-list">
          ${danhSachMucHang.map(i => {
            const phanTram = phanTramChietKhauTotNhat(duLieuTrang.quyTacChietKhau, i);
            return `<div class="gh-checkout-row"><span>${maHoaHtml(i.ma_san_pham)} × ${i.qty}${phanTram > 0 ? ` <span style="color:var(--ok);font-size:11px">(-${phanTram}% mua ${i.qty})</span>` : ''}</span><span>${dinhDangTien(Number(i.price*i.qty))}</span></div>`;
          }).join("")}
        </div>
        <div class="gh-summary-row" style="margin-top:10px"><span>Tạm tính (chưa VAT)</span><span>${dinhDangTien(tamTinh)}</span></div>
        ${chietKhauSoLuong > 0 ? `<div class="gh-summary-row" style="color:var(--ok)"><span>Chiết khấu mua số lượng</span><span>−${dinhDangTien(Math.round(chietKhauSoLuong))}</span></div>` : ''}
        <div class="gh-summary-row"><span>Thuế VAT (${THUE_SUAT_MAC_DINH}%)</span><span>${dinhDangTien(thue)}</span></div>
        <div class="gh-summary-row">
          <span>Phí vận chuyển</span>
          <span>${phiVanChuyen === 0 ? '<span style="color:var(--ok);font-weight:700">Miễn phí</span>' : phiVanChuyen.toLocaleString("vi-VN")+'₫'}</span>
        </div>
        ${phiVanChuyen > 0 ? `<p style="font-size:11px;color:var(--steel);margin:-4px 0 0">Mua thêm ${dinhDangTien((NGUONG_MIEN_PHI_SHIP - tamTinh))} (tạm tính) để được miễn phí vận chuyển.</p>` : ''}
        <p style="font-weight:700;text-align:right;margin:10px 0 16px">Tổng thanh toán: ${dinhDangTien(tong)}</p>
        ${hienThiThongBaoGioLamViec()}
        <p style="font-weight:700;font-size:13px;margin:14px 0 10px">Thông tin giao hàng</p>
        <div class="field"><label class="field-label">Người nhận</label><input id="ghRecipient" value="${maHoaHtml(duLieuTrang.khachHang?.ho_ten) || ''}" placeholder="Họ tên người nhận hàng" /></div>
        <div class="field"><label class="field-label">SĐT liên hệ giao hàng</label><input id="ghPhone" value="${maHoaHtml(duLieuTrang.khachHang?.so_dien_thoai) || ''}" placeholder="SĐT nhận hàng" /></div>
        <div class="field"><label class="field-label">Địa chỉ giao hàng *</label><textarea id="ghAddress" rows="2" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành">${maHoaHtml(duLieuTrang.khachHang?.dia_chi_mac_dinh) || ''}</textarea></div>
        <div class="row" style="justify-content:flex-end;gap:8px">
          <button class="btn ghost" id="ghCancel" type="button">Quay lại</button>
          <button class="btn" id="ghSubmit" type="button" ${duLieuTrang.dangGui ? 'disabled' : ''}>${duLieuTrang.dangGui ? 'Đang xử lý…' : 'Xác nhận đặt hàng'}</button>
        </div>
      </div>
    </div>`;
}

// ===== VẼ TRANG =====
function hienThiTrang() {
  capNhatSoGioHangTrenMenu(duLieuTrang.phien);

  if (duLieuTrang.thanhCong) {
    phanTuGoc.innerHTML = `
      <div class="panel gh-success">
        <span class="big">🎉</span>
        <h2 style="margin:0 0 8px">Đặt hàng thành công!</h2>
        <p class="lead">Đã ghi nhận ${duLieuTrang.thanhCong.count} sản phẩm, tổng ${dinhDangTien(duLieuTrang.thanhCong.total)}.</p>
        <p style="font-size:13px;color:var(--steel);max-width:420px;margin:8px auto 0">
          Cửa hàng sẽ liên hệ xác nhận đơn với bạn trong giờ làm việc (7h30–17h30).
        </p>
        ${khoiThanhToanLienHe()}
        <div class="row" style="justify-content:center;margin-top:18px">
          <a href="danh-muc.html" class="btn ghost">← Tiếp tục xem sản phẩm</a>
          <a href="tai-khoan.html" class="btn">Xem đơn hàng của tôi</a>
        </div>
      </div>`;
    return;
  }

  const danhSachMucHang = danhSachGioHang();

  if (danhSachMucHang.length === 0) {
    phanTuGoc.innerHTML = `
      <div class="panel gh-empty">
        <span class="big">🛒</span>
        <p style="font-size:16px;font-weight:700;color:var(--graphite);margin:0 0 6px">Giỏ hàng đang trống</p>
        <p style="margin:0 0 18px">Vào Danh mục sản phẩm hoặc Tra cứu sản phẩm, bấm "➕ Thêm vào giỏ" ở sản phẩm bạn cần.</p>
        <a href="danh-muc.html" class="btn">Xem danh mục sản phẩm →</a>
      </div>`;
    return;
  }

  const mucDaChon = cacDongDaChon();
  const soDaChon = soDongDaChon();
  const tongDaChon = tongTienDaChon();
  const daChonHet = danhSachMucHang.length > 0 && danhSachMucHang.every(i => daDuocChon(i.id));

  phanTuGoc.innerHTML = `
    <div class="gh-grid">
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--steel);cursor:pointer">
            <input type="checkbox" id="ghSelectAll" ${daChonHet ? 'checked' : ''} style="width:16px;height:16px;cursor:pointer"/>
            Chọn tất cả (${soLuongGioHang(duLieuTrang.phien)} sản phẩm trong giỏ)
          </label>
          <span class="gh-clear-link" id="ghClearAll">Xoá tất cả</span>
        </div>
        ${danhSachMucHang.map(hienThiMatHang).join("")}
      </div>
      <div class="panel gh-summary">
        <p style="font-weight:800;font-size:14.5px;margin:0 0 12px">Tóm tắt đơn hàng</p>
        <div class="gh-summary-row"><span>Đã chọn</span><span>${soDaChon} sản phẩm</span></div>
        <div class="gh-summary-row"><span>Tạm tính</span><span>${dinhDangTien(tongDaChon)}</span></div>
        <div class="gh-summary-row"><span>Phí vận chuyển dự kiến</span><span>${tinhPhiVanChuyen(tongDaChon) === 0 ? '<span style="color:var(--ok);font-weight:700">Miễn phí</span>' : tinhPhiVanChuyen(tongDaChon).toLocaleString("vi-VN")+'₫'}</span></div>
        <div class="gh-summary-total"><span>Tổng cộng (tạm tính, chưa gồm VAT)</span><b>${dinhDangTien((tongDaChon + tinhPhiVanChuyen(tongDaChon)))}</b></div>
        <button class="btn" id="ghCheckoutBtn" style="width:100%;margin-top:16px" ${danhSachMucHang.length === 0 ? 'disabled' : ''}>${danhSachMucHang.length === 0 ? 'Giỏ hàng đang trống' : (mucDaChon.length === 0 ? 'Đặt hàng — chọn tất cả sản phẩm →' : `Đặt ${soDaChon} sản phẩm đã chọn →`)}</button>
        <p style="font-size:11px;color:var(--steel);margin:10px 0 0">Sản phẩm chưa chọn vẫn được lưu trong giỏ hàng, không bị mất. Số tồn kho được kiểm tra lại lần cuối ngay trước khi xác nhận đặt hàng. Miễn phí vận chuyển cho đơn từ ${dinhDangTien(NGUONG_MIEN_PHI_SHIP)}.</p>
      </div>
    </div>
    ${duLieuTrang.dangMoThanhToan && duLieuTrang.thanhToanMoi ? hienThiHopThanhToan() : ''}
  `;
  ganSuKien();
}

// ===== SỰ KIỆN =====
function ganSuKien() {
  const xoaTatCa = document.getElementById("ghClearAll");
  if (xoaTatCa) xoaTatCa.onclick = () => {
    if (!confirm("Xoá toàn bộ sản phẩm trong giỏ hàng?")) return;
    luuGioHang(duLieuTrang.phien, {}); hienThiTrang();
  };

  document.querySelectorAll("[data-remove]").forEach(nutBam => { nutBam.onclick = () => xoaDong(nutBam.getAttribute("data-remove")); });
  document.querySelectorAll("[data-inc]").forEach(nutBam => { nutBam.onclick = () => { const id = nutBam.getAttribute("data-inc"); datSoLuong(id, (layGioHang(duLieuTrang.phien)[id]?.qty || 0) + 1); }; });
  document.querySelectorAll("[data-dec]").forEach(nutBam => { nutBam.onclick = () => { const id = nutBam.getAttribute("data-dec"); datSoLuong(id, (layGioHang(duLieuTrang.phien)[id]?.qty || 0) - 1); }; });
  document.querySelectorAll("[data-qty-input]").forEach(oNhap => { oNhap.onchange = () => datSoLuong(oNhap.getAttribute("data-qty-input"), oNhap.value); });
  document.querySelectorAll("[data-select]").forEach(hamGoiLai => { hamGoiLai.onchange = () => doiChon(hamGoiLai.getAttribute("data-select")); });
  const chonTatCa = document.getElementById("ghSelectAll");
  if (chonTatCa) chonTatCa.onchange = () => doiChonTatCa(chonTatCa.checked);

  const nutThanhToan = document.getElementById("ghCheckoutBtn");
  if (nutThanhToan) nutThanhToan.onclick = async () => {
    if (!duLieuTrang.phien) { chuyenDenDangNhap("giohang.html"); return; }
    // Nếu người dùng bỏ chọn hết, không khóa nút đặt hàng. Một lần bấm sẽ chọn lại toàn bộ
    // sản phẩm đang có trong giỏ rồi mở ngay màn hình xác nhận.
    if (cacDongDaChon().length === 0) {
      doiChonTatCa(true);
      await taiKhachHang();
      await moThanhToan();
      return;
    }
    await taiKhachHang();
    await moThanhToan();
  };

  const ghHuy = document.getElementById("ghCancel");
  if (ghHuy) ghHuy.onclick = () => { duLieuTrang.dangMoThanhToan = false; hienThiTrang(); };
  const ghGui = document.getElementById("ghSubmit");
  if (ghGui) ghGui.onclick = guiDonHang;
}

// Lấy giá/tồn kho/category mới nhất cho từng sản phẩm trong giỏ trước khi mở modal thanh toán.

// ===== MỞ THANH TOÁN =====
async function moThanhToan() {
  const danhSachMucHang = cacDongDaChon();
  if (danhSachMucHang.length === 0) return;
  const cacId = danhSachMucHang.map(i => i.id);
  const [{ data: moiTai }, quyTacChietKhau] = await Promise.all([
    supabase.from("san_pham").select("id, ma_san_pham, gia_le_vnd, so_luong_ton, dang_hoat_dong, loai_san_pham_id, loai_san_pham(nhom_san_pham)").in("id", cacId),
    taiQuyTacChietKhau(supabase)
  ]);
  const banDoMoi = Object.fromEntries((moiTai || []).map(p => [p.id, p]));
  duLieuTrang.thanhToanMoi = danhSachMucHang.map(i => ({
    id: i.id, ma_san_pham: i.ma_san_pham, qty: i.qty,
    price: banDoMoi[i.id]?.gia_le_vnd ?? i.gia_le_vnd ?? 0,
    so_luong_ton: banDoMoi[i.id]?.so_luong_ton ?? 0,
    dang_hoat_dong: !!banDoMoi[i.id] && banDoMoi[i.id].dang_hoat_dong !== false,
    category: banDoMoi[i.id]?.loai_san_pham?.nhom_san_pham || null,
    loai_san_pham_id: banDoMoi[i.id]?.loai_san_pham_id || null
  }));
  duLieuTrang.quyTacChietKhau = quyTacChietKhau || [];
  duLieuTrang.dangMoThanhToan = true;
  hienThiTrang();
}

// ===== ĐẶT HÀNG =====
async function guiDonHang() {
  if (duLieuTrang.dangGui) return;
  const danhSachMucHang = duLieuTrang.thanhToanMoi || [];
  if (danhSachMucHang.length === 0) return;
  const tenNguoiNhan = document.getElementById("ghRecipient").value.trim();
  const soDienThoaiNguoiNhan = document.getElementById("ghPhone").value.trim();
  const diaChi = document.getElementById("ghAddress").value.trim();
  if (!tenNguoiNhan || !soDienThoaiNguoiNhan || !diaChi) { hienThongBaoNhanh("Vui lòng nhập đầy đủ người nhận, SĐT và địa chỉ giao hàng"); return; }

  duLieuTrang.dangGui = true; hienThiTrang();

  const cacVanDe = [];
  for (const it of danhSachMucHang) {
    if (!it.dang_hoat_dong) cacVanDe.push(`${it.ma_san_pham}: sản phẩm hiện không còn bán`);
    else if (it.so_luong_ton < it.qty) cacVanDe.push(`${it.ma_san_pham}: chỉ còn ${it.so_luong_ton} sản phẩm (đang đặt ${it.qty})`);
  }
  if (cacVanDe.length > 0) {
    duLieuTrang.dangGui = false; hienThiTrang();
    hienThongBaoNhanh("Không thể đặt hàng — " + cacVanDe[0] + (cacVanDe.length > 1 ? ` (và ${cacVanDe.length - 1} mục khác)` : ""));
    return;
  }

  const ketQua = await taoDonHang(supabase, duLieuTrang.phien, { items: danhSachMucHang, rules: duLieuTrang.quyTacChietKhau, nguoiNhan: tenNguoiNhan, sdt: soDienThoaiNguoiNhan, diaChi: diaChi });
  if (!ketQua.ok) { duLieuTrang.dangGui = false; hienThiTrang(); hienThongBaoNhanh(ketQua.loi); return; }
  duLieuTrang.khachHang = ketQua.khach;
  const tong = ketQua.tien.total;

  const soLuongDem = danhSachMucHang.length;
  duLieuTrang.dangGui = false;
  duLieuTrang.dangMoThanhToan = false;
  duLieuTrang.thanhCong = { count: soLuongDem, total: tong };
  // Chỉ xoá khỏi giỏ những sản phẩm VỪA ĐẶT — sản phẩm chưa chọn vẫn được giữ lại trong giỏ hàng
  const gioHangConLai = layGioHang(duLieuTrang.phien);
  danhSachMucHang.forEach(i => delete gioHangConLai[i.id]);
  luuGioHang(duLieuTrang.phien, gioHangConLai);
  hienThiTrang();
}

(async () => {
  await taiPhienDangNhap();

  // Kiểm tra lại tồn kho mới nhất ngay khi mở trang, tự điều chỉnh nếu có món đã bán vượt quá
  const gioHangKhach = layGioHang(duLieuTrang.phien);
  const cacId = Object.keys(gioHangKhach);
  if (cacId.length > 0) {
    const { data: moiTai } = await supabase.from("san_pham").select("id, so_luong_ton, gia_le_vnd, loai_san_pham(nhom_san_pham)").in("id", cacId);
    let daDoi = false;
    (moiTai || []).forEach(f => {
      if (gioHangKhach[f.id]) {
        gioHangKhach[f.id].so_luong_ton = f.so_luong_ton;
        gioHangKhach[f.id].gia_le_vnd = f.gia_le_vnd;
        if (gioHangKhach[f.id].qty > f.so_luong_ton && f.so_luong_ton > 0) { gioHangKhach[f.id].qty = f.so_luong_ton; daDoi = true; }
      }
      duLieuTrang.loaiMucHang[f.id] = f.loai_san_pham?.nhom_san_pham || null;
    });
    if (daDoi) luuGioHang(duLieuTrang.phien, gioHangKhach);
  }
  hienThiTrang();
})();

// Bấm Back/Forward giữa các trang có thể khôi phục từ bộ nhớ đệm (bfcache) thay vì tải lại —
// tải lại để luôn thấy đúng giỏ hàng và tồn kho mới nhất.
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
