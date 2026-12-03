// core.js — nền tảng dùng chung: kết nối Supabase, hàm định dạng, kiểm tra URL ảnh, tìm kiếm sản phẩm, thông tin cửa hàng,
// hồ sơ khách, thông báo ngắn, tải ảnh lên.

// ===== KẾT NỐI SUPABASE (nơi duy nhất tạo client) =====
// Kết nối Supabase DUY NHẤT của cả trang: mọi file cần Supabase đều import `supabase` từ đây
// (trước kia mỗi file tự tạo một client riêng nên một trang có thể tạo tới 5 client cùng lúc).
// `daCauHinh` = false khi config.js chưa điền SUPABASE_ANON_KEY thật; lúc đó `supabase` là null.
const { SUPABASE_URL, SUPABASE_ANON_KEY } = window.APP_CONFIG || {};

export const daCauHinh = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY) && !SUPABASE_ANON_KEY.startsWith("DAN_");
export const supabase = daCauHinh ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

// ===== HÀM ĐỊNH DẠNG (tiền, ngày, chống XSS) =====
// Hàm định dạng dùng chung cho cả trang khách hàng và nhân viên.

// 1234567 -> "1.234.567₫" (rỗng/null -> "0₫")
export function dinhDangTien(n) { return Number(n || 0).toLocaleString("vi-VN") + "₫"; }

// ISO timestamp/date -> "dd/mm/yyyy" (rỗng -> "—")
export function dinhDangNgayVN(iso) { return iso ? new Date(iso).toLocaleDateString("vi-VN") : "—"; }

// Mã hóa ký tự đặc biệt của HTML. LUÔN bọc quanh chuỗi do người dùng nhập (tên, ghi chú, nội dung phản hồi...)
// trước khi ghép vào innerHTML, để không ai chèn được thẻ <script> vào trang.
export function maHoaHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ===== KIỂM TRA URL ẢNH =====
// Chỉ nhận địa chỉ https:// (ảnh ở Supabase Storage có dạng https://xxxx.supabase.co/storage/...); khi chạy thử trên máy
// thì nhận thêm http://localhost và http://127.0.0.1. Địa chỉ khác (javascript:, data:, ảnh rỗng...) bị loại.
// Trả về URL đã mã hóa HTML để đặt vào src="..." / href="..."; không hợp lệ thì trả về "" (nơi gọi hiện ảnh mặc định).
export function urlAnhAnToan(url) {
  if (typeof url !== "string") return "";
  let diaChi;
  try { diaChi = new URL(url.trim()); } catch (loi) { return ""; }
  const laHttps = diaChi.protocol === "https:";
  const laMayCucBo = diaChi.protocol === "http:" && (diaChi.hostname === "localhost" || diaChi.hostname === "127.0.0.1");
  if (!laHttps && !laMayCucBo) return "";
  return maHoaHtml(diaChi.href);
}

// ===== CỘT CỦA BẢNG san_pham MÀ GIAO DIỆN ĐƯỢC ĐỌC =====
// Cố ý KHÔNG có gia_si_usd và gia_si_vnd: database không cho khách và người đã đăng nhập đọc 2 cột giá sỉ này
// (xem docs/sua-bao-mat-aba.sql), nên mọi truy vấn đọc san_pham phải liệt kê cột thay vì dùng dấu *.
// Thêm cột mới vào san_pham: phải thêm vào đây VÀ chạy GRANT SELECT (cột_mới) ON public.san_pham TO anon, authenticated.
export const COT_SAN_PHAM = "id, ma_san_pham, loai_san_pham_id, duong_kinh_trong, duong_kinh_ngoai, do_day, vat_lieu, hang_san_xuat, gia_le_vnd, dang_hoat_dong, ngay_tao, ngay_cap_nhat, so_luong_ton, thu_tu_hien_thi, url_anh, ghi_chu, don_vi_tinh, khoa_gia_thu_cong";

// ===== TÌM KIẾM SẢN PHẨM (dùng chung cho Danh mục, Kho hàng, Sản phẩm) =====
// Kích thước lưu ở 3 cột số: duong_kinh_trong × duong_kinh_ngoai × do_day. Ví dụ 26 × 28 × 5 là trong 26, ngoài 28, dày 5.

// Sai số kích thước CHUNG cho cả 3 trang (Danh mục, Kho hàng, Sản phẩm): lệch tối đa ±0.5 mm thì vẫn khớp.
// Ví dụ sản phẩm 26 × 28 × 5.5: gõ 26x28x5, 26x28x5.5, 26x28x6 đều tìm thấy; 26x28x6.1 hoặc 26x30 thì không.
export const SAI_SO_KICH_THUOC_MM = 0.5;

// Đọc các số trong ô tìm kiếm (1 đến 3 số). Dấu nhân (× hoặc x/X hoặc *) và khoảng trắng đều là chỗ ngăn cách giữa các số.
//   "26 × 28 × 5", "26x28x5", "26 28 5" -> [26, 28, 5]     "26x28" -> [26, 28]     "28" -> [28]     chữ khác (tên, mã hàng) -> null
export function docSoKichThuocTuKhoa(tuKhoa) {
  const cacManh = String(tuKhoa || "").toLowerCase().replace(/[×x*]/g, " ").trim().split(/\s+/);
  if (cacManh.length < 1 || cacManh.length > 3) return null;
  const cacSo = [];
  for (const manh of cacManh) {
    if (!/^\d+([.,]\d+)?$/.test(manh)) return null;
    cacSo.push(Number(manh.replace(",", ".")));
  }
  return cacSo;
}

// Kích thước trong database có thể trống hoặc không phải số: coi như "chưa có kích thước" (null), không báo lỗi.
function soKichThuoc(giaTri) {
  if (giaTri === null || giaTri === undefined || giaTri === "") return null;
  const so = Number(giaTri);
  return Number.isFinite(so) ? so : null;
}

// Hai số coi là khớp khi lệch không quá SAI_SO_KICH_THUOC_MM (0.0001 chỉ để bù sai số làm tròn của máy tính).
function ganBang(soSanPham, soTimKiem) {
  return soSanPham !== null && Math.abs(soSanPham - soTimKiem) <= SAI_SO_KICH_THUOC_MM + 0.0001;
}

function khopKichThuocSanPham(sanPham, tuKhoa) {
  const cacSoTimKiem = docSoKichThuocTuKhoa(tuKhoa);
  if (!sanPham || !cacSoTimKiem) return false;
  const cacKichThuoc = [soKichThuoc(sanPham.duong_kinh_trong), soKichThuoc(sanPham.duong_kinh_ngoai), soKichThuoc(sanPham.do_day)];

  // 1 số: khớp nếu BẤT KỲ thông số nào (trong, ngoài hoặc dày) gần bằng số đó.
  if (cacSoTimKiem.length === 1) return cacKichThuoc.some(kichThuoc => ganBang(kichThuoc, cacSoTimKiem[0]));
  // 2 hoặc 3 số: so theo đúng thứ tự trong × ngoài × dày, mọi số gõ vào đều phải khớp.
  return cacSoTimKiem.every((so, i) => ganBang(cacKichThuoc[i], so));
}

// true nếu sản phẩm khớp từ khóa: từ khóa nằm trong 1 trong các chữ cho trước (mã hàng, hãng, kho...) HOẶC là kích thước của sản phẩm.
// Từ khóa trống thì khớp tất cả. `cacChuTimKiem` là danh sách chữ để tìm, ví dụ [p.ma_san_pham, p.hang_san_xuat].
export function khopTuKhoaSanPham(sanPham, tuKhoa, cacChuTimKiem) {
  const tuKhoaThuong = String(tuKhoa || "").trim().toLowerCase();
  if (!tuKhoaThuong) return true;
  for (const chu of cacChuTimKiem) {
    if (String(chu ?? "").toLowerCase().includes(tuKhoaThuong)) return true;
  }
  return khopKichThuocSanPham(sanPham, tuKhoaThuong);
}

// ===== GIỜ LÀM VIỆC (hằng số) =====
// Giờ làm việc của cửa hàng (dùng cho thông báo giờ làm việc và thông tin cửa hàng).
export const KHUNG_GIO_LAM_VIEC = {
  openHour: 7,
  openMinute: 30,
  closeHour: 17,
  closeMinute: 30
};

// ===== THÔNG TIN CỬA HÀNG =====
// Thông tin cửa hàng dùng chung — SỬA Ở ĐÂY MỘT LẦN, mọi nơi hiển thị khối "Thanh toán & liên hệ" sẽ tự cập nhật.
// Hệ thống chạy theo mô hình "đặt hàng → cửa hàng gọi xác nhận và hướng dẫn thanh toán" (nhận hàng trả tiền
// hoặc chuyển khoản), nên khách luôn được nhắc cách liên hệ ngay sau khi đặt và trong từng đơn hàng.

const THONG_TIN_CUA_HANG = {
  dienThoai: "(024) 3873 8055",
  email: "namktaba@gmail.com",
  // Điền thông tin tài khoản thật của công ty để khối bên dưới hiện cách chuyển khoản.
  // Để trống (như hiện tại) thì chỉ hiện dòng "cửa hàng sẽ hướng dẫn thanh toán qua điện thoại" — không bịa số.
  nganHang: { ten: "", soTaiKhoan: "", chuTaiKhoan: "" },
};

// 7h30 – 17h30: lấy từ KHUNG_GIO_LAM_VIEC (cùng nguồn với thông báo ngoài giờ làm việc) để không bao giờ lệch nhau.
const gio = (h, m) => (m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`);
const GIO_LAM_VIEC = `${gio(KHUNG_GIO_LAM_VIEC.openHour, KHUNG_GIO_LAM_VIEC.openMinute)} – ${gio(KHUNG_GIO_LAM_VIEC.closeHour, KHUNG_GIO_LAM_VIEC.closeMinute)}`;

// Trả về chuỗi HTML của khối "Thanh toán & liên hệ"; chèn vào bất kỳ template nào bằng ${khoiThanhToanLienHe()}.
export function khoiThanhToanLienHe() {
  const { dienThoai, email: thuDienTu, nganHang } = THONG_TIN_CUA_HANG;
  const coTaiKhoan = nganHang.soTaiKhoan && nganHang.ten;
  const chuyenKhoan = coTaiKhoan
    ? `<p>Chuyển khoản: <b>${nganHang.ten}</b> · STK <b>${nganHang.soTaiKhoan}</b>${nganHang.chuTaiKhoan ? ` · Chủ TK <b>${nganHang.chuTaiKhoan}</b>` : ""}.
       Nội dung: <b>Tên và số điện thoại đặt hàng</b>.</p>`
    : "";
  return `
    <div class="pay-box">
      <b>💳 Thanh toán &amp; liên hệ</b>
      <p>Cửa hàng sẽ gọi xác nhận đơn và hướng dẫn thanh toán (nhận hàng trả tiền hoặc chuyển khoản).</p>
      ${chuyenKhoan}
      <p>📞 <a href="tel:${dienThoai.replace(/\D/g, "")}">${dienThoai}</a> · ✉ ${thuDienTu} · ⏰ ${GIO_LAM_VIEC}</p>
    </div>`;
}

// ===== ĐẢM BẢO TÀI KHOẢN CÓ HỒ SƠ KHÁCH =====
// Đảm bảo tài khoản đang đăng nhập có hồ sơ trong bảng khach_hang.
// Lý do: don_hang.khach_hang_id và gio_hang.khach_hang_id là khóa ngoại tới khach_hang(id).
// Tài khoản tự đăng ký đã có hồ sơ (tai-khoan.js), nhưng tài khoản nhân viên do admin duyệt
// thì chưa có -> đặt hàng / thêm giỏ hàng lên server báo lỗi khóa ngoại. Hàm này tạo hồ sơ
// tối thiểu (chỉ cần id) nếu chưa có, rồi trả về hồ sơ. Trả về null nếu không tạo được.
export async function damBaoCoKhachHang(supabase, phien, phanThem = {}) {
  if (!phien || !phien.user) return null;
  const maNguoiDung = phien.user.id;

  const { data: daCo } = await supabase.from("khach_hang").select("*").eq("id", maNguoiDung).maybeSingle();
  if (daCo) return daCo;

  const thongTinThem = phien.user.user_metadata || {};
  const thuDienTu = phien.user.email || null;
  const dong = {
    id: maNguoiDung,
    ho_ten: phanThem.ho_ten || thongTinThem.full_name || thongTinThem.ho_ten || (thuDienTu ? thuDienTu.split("@")[0] : "Khách hàng"),
    so_dien_thoai: phanThem.so_dien_thoai || thongTinThem.phone || thongTinThem.so_dien_thoai || null,
    email: thuDienTu
  };
  const { data: duLieu, error: loi } = await supabase.from("khach_hang").insert(dong).select().single();
  if (!loi) return duLieu;

  // Hai nơi cùng tạo một lúc -> trùng khóa chính: đọc lại bản đã được tạo
  if (loi.code === "23505") {
    const { data: banDaTao } = await supabase.from("khach_hang").select("*").eq("id", maNguoiDung).maybeSingle();
    if (banDaTao) return banDaTao;
  }
  console.error("Không tạo được hồ sơ khach_hang:", loi.message);
  return null;
}

// Đọc hồ sơ khach_hang của tài khoản đang đăng nhập (null nếu chưa đăng nhập hoặc chưa có hồ sơ).
export async function taiHoSoKhach(supabase, phien) {
  if (!phien) return null;
  const { data: duLieu } = await supabase.from("khach_hang").select("*").eq("id", phien.user.id).maybeSingle();
  return duLieu || null;
}

// ===== THÔNG BÁO NGẮN (toast) — dùng chung khách và nhân viên =====
export function hienThongBaoNhanh(tinNhan) {
  const thongBaoNgan = document.createElement("div");
  thongBaoNgan.style.cssText = "position:fixed;bottom:20px;right:20px;background:var(--graphite);color:#fff;padding:12px 18px;border-radius:4px;font-size:13px;border-left:3px solid var(--amber);z-index:var(--z-toast)";
  thongBaoNgan.textContent = tinNhan;
  document.body.appendChild(thongBaoNgan);
  setTimeout(() => thongBaoNgan.remove(), 3000);
}

// ===== TẢI NHIỀU ẢNH LÊN BUCKET request-images (yêu cầu hỗ trợ, liên hệ, trả lời của nhân viên) =====
// Tối đa 3 ảnh, mỗi ảnh <= 5MB. Trả về [{ path, url, name }]. Lỗi thì ném ra (nơi gọi báo cho người dùng).
// Kiểm tra hết các ảnh TRƯỚC khi tải; nếu vẫn lỗi giữa chừng thì xóa các ảnh đã tải xong trong lần này (chỉ những ảnh đó).
// `nguoiGui` là "customer" hoặc "staff", dùng đặt tên tệp.
export async function taiNhieuAnhLen(supabase, maYeuCau, nguoiGui, cacTep) {
  const danhSachTep = Array.from(cacTep || []).slice(0, 3);
  for (const tep of danhSachTep) {
    if (!tep.type.startsWith("image/")) throw new Error("Chỉ được tải ảnh.");
    if (tep.size > 5 * 1024 * 1024) throw new Error("Mỗi ảnh tối đa 5MB.");
  }
  const cacAnh = [];
  try {
    for (const tep of danhSachTep) {
      const duoiTep = (tep.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const duongDan = `${maYeuCau}/${nguoiGui}-${Date.now()}-${Math.random().toString(36).slice(2)}.${duoiTep}`;
      const { error: loi } = await supabase.storage.from("request-images").upload(duongDan, tep, { upsert: false, contentType: tep.type });
      if (loi) throw loi;
      const { data: duLieu } = supabase.storage.from("request-images").getPublicUrl(duongDan);
      cacAnh.push({ path: duongDan, url: duLieu.publicUrl, name: tep.name });
    }
  } catch (loi) {
    await xoaAnhDaTai(supabase, cacAnh);
    throw loi;
  }
  return cacAnh;
}

// Xóa các ảnh vừa tải lên nhưng không còn dùng (ví dụ lưu tin nhắn thất bại). Chỉ xóa đúng danh sách được đưa vào.
// Nếu bucket không cho xóa (do quyền) thì chỉ ghi cảnh báo, không làm hỏng luồng đang chạy.
export async function xoaAnhDaTai(supabase, cacAnh) {
  if (!cacAnh || cacAnh.length === 0) return;
  const { error: loi } = await supabase.storage.from("request-images").remove(cacAnh.map(anh => anh.path));
  if (loi) console.warn("Không xóa được ảnh đã tải lên:", loi.message);
}
