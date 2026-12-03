// Trang chi-tiet.html.
import { supabase, daCauHinh, taiHoSoKhach, khoiThanhToanLienHe, maHoaHtml, dinhDangTien, hienThongBaoNhanh, urlAnhAnToan, COT_SAN_PHAM } from "../../../js/dung-chung/core.js";
import { THUE_SUAT_MAC_DINH, taiQuyTacChietKhau, phanTramChietKhauTotNhat, tinhTongDonHang, chuyenGioHangCu, themVaoGioHang, capNhatSoGioHangTrenMenu, laHetHang, laSapHet } from "../../../js/dung-chung/gio-hang.js";
import { taoDonHang } from "../../../js/dung-chung/nghiep-vu-don.js";
import { hienThiThongBaoGioLamViec, chuyenDenDangNhap } from "../../../js/dung-chung/ui-chung.js";
const phanTuGoc = document.getElementById("detail-root");

// ===== LẤY HTML TỪ <template> =====
// HTML tĩnh của trang nằm trong các thẻ <template> ở cuối chi-tiet.html (thẻ <template> không hiển thị trên trang).
// Hàm này lấy HTML của một <template> và điền dữ liệu vào các chỗ {{ten}} — cùng cách với layHtmlTuMau của tai-khoan.js.
// - Chỉ quét MỘT lượt: nội dung vừa điền vào (kể cả khi tình cờ chứa chữ {{...}}) không bị điền lần nữa.
// - Giá trị được điền nguyên văn như khi dùng ${...} trước đây, nên nơi nào cần mã hóa thì phải gọi maHoaHtml TRƯỚC khi truyền vào.
function layHtmlTuMau(maMau, duLieu = {}) {
  const html = document.getElementById(maMau).innerHTML;
  return html.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (chuoiGoc, ten) => (ten in duLieu ? duLieu[ten] : chuoiGoc));
}

if (!daCauHinh) {
  phanTuGoc.innerHTML = layHtmlTuMau("mau-chua-cau-hinh");   // HTML nằm trong <template id="mau-chua-cau-hinh"> của chi-tiet.html
  throw new Error("Chưa cấu hình config.js");
}

chuyenGioHangCu();

const maSanPham = new URLSearchParams(window.location.search).get("code") || "";
const muaNgay = new URLSearchParams(window.location.search).get("buy") === "1";

let duLieuTrang = {
  dangTai: true, sanPham: null, khongTimThay: false,
  maTuongDuong: [], daTaiMaTuongDuong: false,
  phien: null, khachHang: null,
  dangMoDon: false, soLuongDat: 1, dangGui: false,
  dangMoBaoGia: false, quyTacChietKhau: [],
};

// Giỏ hàng: toàn bộ logic nằm ở js/dung-chung/gio-hang.js (mỗi tài khoản 1 giỏ riêng). Trang này chỉ gọi lại.
capNhatSoGioHangTrenMenu(duLieuTrang.phien);

const BIEU_TUONG = {
  oil_seal: layHtmlTuMau("mau-bieu-tuong-oil-seal"),
  packing: layHtmlTuMau("mau-bieu-tuong-packing"),
  default: layHtmlTuMau("mau-bieu-tuong-mac-dinh")
};

document.getElementById("crumbCode").textContent = maSanPham || "?";

// ===== TẢI DỮ LIỆU =====
async function taiKhachHang() { duLieuTrang.khachHang = await taiHoSoKhach(supabase, duLieuTrang.phien); }

function nhanTonKho(soLuong) {
  if (laHetHang(soLuong)) return layHtmlTuMau("mau-ton-kho-het-hang");
  if (laSapHet(soLuong)) return layHtmlTuMau("mau-ton-kho-sap-het", { soLuong });
  return layHtmlTuMau("mau-ton-kho-con-hang", { soLuong });
}

function theTuongDuong(p) {
  return layHtmlTuMau("mau-the-tuong-duong", {
    id: p.id,
    maSanPham: maHoaHtml(p.ma_san_pham),
    hangSanXuat: maHoaHtml(p.hang_san_xuat),
    duongKinhTrong: p.duong_kinh_trong,
    duongKinhNgoai: p.duong_kinh_ngoai,
    doDay: p.do_day,
    vatLieu: maHoaHtml(p.vat_lieu) || "—",
    kieu: p.loai_san_pham?.ma_loai ? layHtmlTuMau("mau-the-tuong-duong-kieu", { maLoai: maHoaHtml(p.loai_san_pham.ma_loai) }) : "",
    gia: dinhDangTien(Number(p.gia_le_vnd || 0)),
    tonKho: nhanTonKho(p.so_luong_ton ?? 0)
  });
}

async function moHopDatHang() {
  duLieuTrang.dangMoDon = true; hienThiTrang();
}

// ===== MUA HÀNG =====
function hienThiHopDatHang() {
  const p = duLieuTrang.sanPham;
  const c = duLieuTrang.khachHang;
  const giaCuoi = Number(p.gia_le_vnd || 0);
  const mucHang = { ma_san_pham: p.ma_san_pham, loai_san_pham_id: p.loai_san_pham_id, qty: duLieuTrang.soLuongDat, price: giaCuoi };
  const { subtotal: tamTinh, qtyDiscount: soTienChietKhauSoLuong, tax: thue, shippingFee: phiVanChuyen, total: tong } = tinhTongDonHang([mucHang], duLieuTrang.quyTacChietKhau);
  const phanTramChietKhauSoLuong = phanTramChietKhauTotNhat(duLieuTrang.quyTacChietKhau, mucHang);
  return layHtmlTuMau("mau-hop-dat-hang", {
    maSanPham: maHoaHtml(p.ma_san_pham),
    gia: dinhDangTien(giaCuoi),
    soLuongDat: duLieuTrang.soLuongDat,
    soLuongTon: p.so_luong_ton,
    nguoiNhan: maHoaHtml(c?.ho_ten) || '',
    sdtNguoiNhan: maHoaHtml(c?.so_dien_thoai),
    diaChi: maHoaHtml(c?.dia_chi_mac_dinh) || '',
    tamTinh: dinhDangTien(tamTinh),
    dongChietKhau: soTienChietKhauSoLuong > 0 ? layHtmlTuMau("mau-hop-dat-hang-chiet-khau", { phanTram: phanTramChietKhauSoLuong, soTien: dinhDangTien(soTienChietKhauSoLuong) }) : '',
    thueSuat: THUE_SUAT_MAC_DINH,
    thue: dinhDangTien(thue),
    phiVanChuyen: phiVanChuyen === 0 ? layHtmlTuMau("mau-hop-dat-hang-mien-phi") : phiVanChuyen.toLocaleString("vi-VN")+'₫',
    tong: dinhDangTien(tong),
    thongBaoGioLamViec: hienThiThongBaoGioLamViec()
  });
}

// ===== YÊU CẦU BÁO GIÁ =====
function hienThiHopBaoGia() {
  const c = duLieuTrang.khachHang;
  return layHtmlTuMau("mau-hop-bao-gia", {
    hoTen: maHoaHtml(c?.ho_ten),
    soDienThoai: maHoaHtml(c?.so_dien_thoai),
    tenCongTy: maHoaHtml(c?.ten_cong_ty),
    noiDungCanHoi: duLieuTrang.sanPham ? `Mã sản phẩm: ${maHoaHtml(duLieuTrang.sanPham.ma_san_pham)}` : ''
  });
}

// ===== VẼ TRANG =====
function hienThiTrang() {
  // nên đọc nhầm giỏ "khách" rỗng) và không cập nhật lại sau khi session load xong. Gọi lại ở đây —
  // đầu mỗi lần hienThiTrang() — để badge luôn khớp đúng giỏ hàng của tài khoản đang đăng nhập.
  capNhatSoGioHangTrenMenu(duLieuTrang.phien);
  if (duLieuTrang.dangTai) { phanTuGoc.innerHTML = layHtmlTuMau("mau-dang-tai"); return; }
  if (duLieuTrang.khongTimThay || !duLieuTrang.sanPham) {
    // maSanPham lấy từ ?code= trên địa chỉ trang nên PHẢI mã hóa trước khi đưa vào innerHTML (bản cũ chèn thẳng, bị XSS).
    phanTuGoc.innerHTML = layHtmlTuMau("mau-khong-tim-thay", { maSanPham: maHoaHtml(maSanPham) });
    return;
  }
  const p = duLieuTrang.sanPham;
  phanTuGoc.innerHTML = `
    <div class="detail-grid">
      <div class="panel detail-image">
        ${urlAnhAnToan(p.url_anh) ? `<img src="${urlAnhAnToan(p.url_anh)}" alt="${maHoaHtml(p.ma_san_pham)}" />` : (BIEU_TUONG[p.loai_san_pham?.nhom_san_pham] || BIEU_TUONG.default)}
      </div>
      <div class="panel">
        <div class="detail-top-row"><span class="tag">${maHoaHtml(p.hang_san_xuat) || '—'}</span>${p.dang_hoat_dong === false ? `<span class="tag" style="background:var(--danger-soft);color:var(--danger)">Ngừng bán</span>` : ''}</div>
        <div class="detail-code">${maHoaHtml(p.ma_san_pham)}</div>
        <div class="detail-dims">⌀${p.duong_kinh_trong ?? '?'} (trong) × ⌀${p.duong_kinh_ngoai ?? '?'} (ngoài) × ${p.do_day ?? '?'}mm (dày) &nbsp;·&nbsp; Vật liệu ${maHoaHtml(p.vat_lieu) || '—'}${p.loai_san_pham?.ma_loai ? ` &nbsp;·&nbsp; Kiểu ${maHoaHtml(p.loai_san_pham.ma_loai)} (${maHoaHtml(p.loai_san_pham.hang_san_xuat)})` : ''}</div>
        <div class="detail-price">${dinhDangTien(Number(p.gia_le_vnd || 0))}</div>
        ${nhanTonKho(p.so_luong_ton ?? 0)}
        ${maHoaHtml(p.ghi_chu) ? `<div class="detail-note">${maHoaHtml(p.ghi_chu)}</div>` : ''}
        <div class="detail-qty-row">
          <label class="field-label" style="margin:0">Số lượng</label>
          <input type="number" id="qtyInput" value="1" min="1" max="${p.so_luong_ton}" ${((p.so_luong_ton ?? 0) <= 0) ? 'disabled' : ''} />
        </div>
        <div class="detail-actions">
          <button class="btn" id="buyBtn" ${((p.so_luong_ton ?? 0) <= 0) ? 'disabled' : ''}>🛒 Mua ngay</button>
          <button class="btn cart-add-btn" data-cart-qty="#qtyInput" data-cart-add='${JSON.stringify({id:p.id, ma_san_pham:p.ma_san_pham, hang_san_xuat:p.hang_san_xuat||null, gia_le_vnd:p.gia_le_vnd||0, so_luong_ton:p.so_luong_ton??0}).replace(/'/g,"&#39;")}' ${((p.so_luong_ton ?? 0) <= 0) ? 'disabled' : ''}>➕ Thêm vào giỏ</button>
          <button class="btn ghost" id="quoteBtn">🔍 Hỏi về sản phẩm</button>
        </div>
        ${layHtmlTuMau("mau-chu-thich-mua-hang")}
      </div>
    </div>
    <div id="eqZone" style="margin-top:8px">
      ${duLieuTrang.daTaiMaTuongDuong ? hienThiSanPhamTuongDuong() : ''}
    </div>
    ${duLieuTrang.dangMoDon ? hienThiHopDatHang() : ''}
    ${duLieuTrang.dangMoBaoGia ? hienThiHopBaoGia() : ''}
  `;
  ganSuKien();
}

function hienThiSanPhamTuongDuong() {
  return layHtmlTuMau("mau-ma-tuong-duong", {
    noiDung: duLieuTrang.maTuongDuong.length === 0 ? layHtmlTuMau("mau-ma-tuong-duong-rong") : duLieuTrang.maTuongDuong.map(theTuongDuong).join("")
  });
}

// ===== SỰ KIỆN TRANG CHI TIẾT =====
function ganSuKien() {
  const oNhapSoLuong = document.getElementById("qtyInput");

  const cacNutGioHang = document.querySelectorAll("[data-cart-add]");
  cacNutGioHang.forEach(nutBam => {
    nutBam.onclick = () => {
      let sanPham;
      try { sanPham = JSON.parse(nutBam.getAttribute("data-cart-add")); }
      catch { hienThongBaoNhanh("Không đọc được thông tin sản phẩm."); return; }
      const oSoLuong = nutBam.getAttribute("data-cart-qty") ? document.querySelector(nutBam.getAttribute("data-cart-qty")) : null;
      const soLuong = Math.max(1, Number(oSoLuong?.value || 1));
      const conCo = Number(sanPham.so_luong_ton ?? 0);
      if (conCo <= 0) { hienThongBaoNhanh("Sản phẩm hiện đã hết hàng."); return; }
      if (soLuong > conCo) { hienThongBaoNhanh(`Chỉ còn ${conCo} sản phẩm trong kho.`); return; }
      const soLuongMoi = themVaoGioHang(duLieuTrang.phien, sanPham, soLuong);
      hienThongBaoNhanh(`🛒 Đã thêm ${sanPham.ma_san_pham} vào giỏ (${soLuongMoi} sản phẩm).`);
    };
  });

  const nutMua = document.getElementById("buyBtn");
  if (nutMua) nutMua.onclick = async () => {
    if (!duLieuTrang.phien) {
      chuyenDenDangNhap(`chi-tiet.html?code=${maSanPham}&buy=1`);
      return;
    }
    const soLuong = Math.max(1, Number(oNhapSoLuong?.value || 1));
    const moiTai = await laySanPhamMoiNhat();
    if (!moiTai) { hienThongBaoNhanh("Không tải được tồn kho mới nhất."); return; }
    if (moiTai.so_luong_ton <= 0) { hienThongBaoNhanh("Sản phẩm hiện đã hết hàng."); return; }
    if (soLuong > moiTai.so_luong_ton) { hienThongBaoNhanh(`Chỉ còn ${moiTai.so_luong_ton} sản phẩm.`); return; }
    duLieuTrang.sanPham = { ...duLieuTrang.sanPham, ...moiTai };
    duLieuTrang.soLuongDat = soLuong;
    await taiKhachHang();
    duLieuTrang.dangMoDon = true;
    hienThiTrang();
  };

  const soLuongDat = document.getElementById("orderQty");
  if (soLuongDat) soLuongDat.onchange = () => {
    const toiDa = Number(duLieuTrang.sanPham?.so_luong_ton || 1);
    duLieuTrang.soLuongDat = Math.max(1, Math.min(toiDa, Number(soLuongDat.value) || 1));
    soLuongDat.value = duLieuTrang.soLuongDat;
  };

  const huyDon = document.getElementById("orderCancel");
  if (huyDon) huyDon.onclick = () => { duLieuTrang.dangMoDon = false; duLieuTrang.dangGui = false; hienThiTrang(); };

  const nutGuiDon = document.getElementById("orderSubmit");
  if (nutGuiDon) nutGuiDon.onclick = guiDonMuaNgay;

  const nutBaoGia = document.getElementById("quoteBtn");
  if (nutBaoGia) nutBaoGia.onclick = () => { duLieuTrang.dangMoBaoGia = true; hienThiTrang(); };

  const huyBaoGia = document.getElementById("qCancel");
  if (huyBaoGia) huyBaoGia.onclick = () => { duLieuTrang.dangMoBaoGia = false; hienThiTrang(); };

  const guiBaoGia = document.getElementById("qSubmit");
  if (guiBaoGia) guiBaoGia.onclick = guiYeuCauBaoGia;
}

async function laySanPhamMoiNhat() {
  const { data: duLieu, error: loi } = await supabase.from("san_pham")
    .select(COT_SAN_PHAM + ", loai_san_pham(nhom_san_pham, ma_loai, hang_san_xuat)")
    .eq("id", duLieuTrang.sanPham?.id)
    .maybeSingle();
  if (loi || !duLieu) return null;
  return duLieu;
}

async function guiDonMuaNgay() {
  if (duLieuTrang.dangGui || !duLieuTrang.phien || !duLieuTrang.sanPham) return;
  const tenNguoiNhan = document.getElementById("orderRecipient")?.value.trim();
  const soDienThoaiNguoiNhan = document.getElementById("orderRecipientPhone")?.value.trim();
  const diaChi = document.getElementById("orderAddress")?.value.trim();
  if (!tenNguoiNhan || !soDienThoaiNguoiNhan || !diaChi) { hienThongBaoNhanh("Vui lòng nhập đầy đủ người nhận, SĐT và địa chỉ giao hàng."); return; }

  duLieuTrang.dangGui = true;
  hienThiTrang();

  const moiTai = await laySanPhamMoiNhat();
  if (!moiTai || !moiTai.dang_hoat_dong) { duLieuTrang.dangGui = false; duLieuTrang.dangMoDon = false; hienThiTrang(); hienThongBaoNhanh("Sản phẩm không còn bán."); return; }
  if (duLieuTrang.soLuongDat > Number(moiTai.so_luong_ton || 0)) {
    duLieuTrang.dangGui = false;
    duLieuTrang.sanPham = { ...duLieuTrang.sanPham, ...moiTai };
    hienThiTrang();
    hienThongBaoNhanh(`Không đủ hàng. Tồn thực tế hiện tại: ${moiTai.so_luong_ton}.`);
    return;
  }

  const mucHang = { id: moiTai.id, ma_san_pham: moiTai.ma_san_pham, loai_san_pham_id: moiTai.loai_san_pham_id, qty: duLieuTrang.soLuongDat, price: Number(moiTai.gia_le_vnd || 0) };
  const ketQua = await taoDonHang(supabase, duLieuTrang.phien, { items: [mucHang], rules: duLieuTrang.quyTacChietKhau, nguoiNhan: tenNguoiNhan, sdt: soDienThoaiNguoiNhan, diaChi: diaChi });
  if (!ketQua.ok) { duLieuTrang.dangGui = false; hienThiTrang(); hienThongBaoNhanh(ketQua.loi); return; }
  duLieuTrang.khachHang = ketQua.khach;
  const tong = ketQua.tien.total;

  duLieuTrang.dangGui = false;
  duLieuTrang.dangMoDon = false;
  phanTuGoc.innerHTML = layHtmlTuMau("mau-dat-hang-thanh-cong", {
    soLuongDat: duLieuTrang.soLuongDat,
    maSanPham: maHoaHtml(moiTai.ma_san_pham),
    tong: dinhDangTien(tong),
    khoiThanhToan: khoiThanhToanLienHe()
  });
}

async function guiYeuCauBaoGia() {
  if (!duLieuTrang.sanPham) return;
  const ten = document.getElementById("qName")?.value.trim();
  const soDienThoai = document.getElementById("qPhone")?.value.trim();
  const congTy = document.getElementById("qCompany")?.value.trim();
  const ghiChu = document.getElementById("qNote")?.value.trim();
  if (!ten || !soDienThoai) { hienThongBaoNhanh("Vui lòng nhập họ tên và số điện thoại."); return; }

  let maYeuCau;
  if (duLieuTrang.phien?.user?.id) {
    // Khách đã đăng nhập: RLS không cho insert trực tiếp, dùng RPC (tạo yêu cầu + tin nhắn đầu tiên)
    const { data: maYeuCauNgan, error: loiRpc } = await supabase.rpc("tao_yeu_cau_ho_tro", {
      p_loai: "product_inquiry",
      p_noi_dung: ghiChu || `Tôi muốn hỏi về sản phẩm ${duLieuTrang.sanPham.ma_san_pham}.`,
      p_du_lieu: { product_id: duLieuTrang.sanPham.id },
      p_ten: ten, p_sdt: soDienThoai, p_cong_ty: congTy || null
    });
    if (loiRpc || !maYeuCauNgan) { hienThongBaoNhanh("Không gửi được yêu cầu báo giá: " + (loiRpc?.message || "lỗi không xác định")); return; }
    maYeuCau = maYeuCauNgan;
  } else {
    // Khách vãng lai: tự sinh id phía client, không .select() vì chưa đăng nhập thì không có quyền đọc lại dòng vừa tạo
    maYeuCau = crypto.randomUUID();
    const { error: loiKhach } = await supabase.from("yeu_cau_bao_gia").insert({
      id: maYeuCau, ten_khach_hang: ten, sdt_khach_hang: soDienThoai, ten_cong_ty: congTy || null,
      ghi_chu: ghiChu || null, khach_hang_id: null,
      loai_yeu_cau: "product_inquiry", du_lieu_loai: { product_id: duLieuTrang.sanPham.id }
    });
    if (loiKhach) { hienThongBaoNhanh("Không gửi được yêu cầu báo giá: " + loiKhach.message); return; }
  }

  // Dòng chi tiết chỉ để nhân viên thấy sản phẩm; nếu lỗi vẫn giữ yêu cầu (khách không có quyền xóa) vì du_lieu_loai đã chứa product_id
  const { error: loiChiTiet } = await supabase.from("chi_tiet_yeu_cau_bao_gia").insert({
    yeu_cau_bao_gia_id: maYeuCau, san_pham_id: duLieuTrang.sanPham.id, so_luong: 1
  });
  if (loiChiTiet) console.warn("Không lưu được dòng chi tiết yêu cầu:", loiChiTiet.message);

  duLieuTrang.dangMoBaoGia = false;
  hienThiTrang();
  hienThongBaoNhanh("🔍 Đã gửi câu hỏi về sản phẩm cho ABA.");
}

// ===== SẢN PHẨM TƯƠNG ĐƯƠNG =====
async function taiMaTuongDuong() {
  const sanPham = duLieuTrang.sanPham;
  const { data: tuongDuongA } = await supabase.from("quy_doi_tuong_duong").select("loai_b_id").eq("loai_a_id", sanPham.loai_san_pham_id);
  const { data: tuongDuongB } = await supabase.from("quy_doi_tuong_duong").select("loai_a_id").eq("loai_b_id", sanPham.loai_san_pham_id);
  const cacMaLoai = [...(tuongDuongA||[]).map(r=>r.loai_b_id), ...(tuongDuongB||[]).map(r=>r.loai_a_id)];
  if (cacMaLoai.length === 0) { duLieuTrang.maTuongDuong = []; duLieuTrang.daTaiMaTuongDuong = true; hienThiTrang(); return; }
  const saiSo = 0.5;
  const { data: cacUngVien } = await supabase.from("san_pham").select(COT_SAN_PHAM + ", loai_san_pham(nhom_san_pham, ma_loai, hang_san_xuat)").in("loai_san_pham_id", cacMaLoai)
    .gte("duong_kinh_trong", sanPham.duong_kinh_trong - saiSo).lte("duong_kinh_trong", sanPham.duong_kinh_trong + saiSo)
    .gte("duong_kinh_ngoai", sanPham.duong_kinh_ngoai - saiSo).lte("duong_kinh_ngoai", sanPham.duong_kinh_ngoai + saiSo)
    .gte("do_day", sanPham.do_day - saiSo).lte("do_day", sanPham.do_day + saiSo);
  duLieuTrang.maTuongDuong = cacUngVien || [];
  duLieuTrang.daTaiMaTuongDuong = true;
  hienThiTrang();
}

// ===== TẢI SẢN PHẨM =====
async function taiSanPham(kichHoatMuaTuDong) {
  duLieuTrang.dangTai = true; hienThiTrang();
  const { data: duLieu, error: loi } = await supabase.from("san_pham").select(COT_SAN_PHAM + ", loai_san_pham(nhom_san_pham, ma_loai, hang_san_xuat)").eq("ma_san_pham", maSanPham).maybeSingle();
  duLieuTrang.dangTai = false;
  if (loi || !duLieu) { duLieuTrang.khongTimThay = true; hienThiTrang(); return; }
  duLieuTrang.sanPham = duLieu; duLieuTrang.khongTimThay = false;
  hienThiTrang();
  taiMaTuongDuong();
  if (kichHoatMuaTuDong && muaNgay) {
    if (!duLieuTrang.phien) { chuyenDenDangNhap(`chi-tiet.html?code=${maSanPham}&buy=1`); return; }
    duLieuTrang.soLuongDat = 1; moHopDatHang();
  }
}

if (!maSanPham) {
  duLieuTrang.dangTai = false; duLieuTrang.khongTimThay = true; hienThiTrang();
} else if (daCauHinh) {
  taiQuyTacChietKhau(supabase).then(cacQuyTac => { duLieuTrang.quyTacChietKhau = cacQuyTac; hienThiTrang(); });
  supabase.auth.getSession().then(async ({ data: duLieu }) => {
    duLieuTrang.phien = duLieu.session;
    await taiKhachHang();
    await taiSanPham(true);
  });
  supabase.auth.onAuthStateChange(async (_suKien, phien) => {
    const cungNguoiDung = (phien?.user?.id || null) === (duLieuTrang.phien?.user?.id || null);
    duLieuTrang.phien = phien;
    if (cungNguoiDung) return; // làm mới token hoặc quay lại tab: không tải lại hồ sơ, không vẽ lại trang (tránh mất chữ khách đang gõ)
    await taiKhachHang();
    hienThiTrang();
  });
}

// Bấm nút Back của trình duyệt sau khi đặt hàng ở giohang.html có thể khiến trang này được khôi
// phục từ bộ nhớ đệm (bfcache) thay vì tải lại — lúc đó số tồn kho hiển thị có thể đã cũ.
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
