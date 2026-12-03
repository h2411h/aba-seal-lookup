// Trang customer/tai-khoan.html — FILE ĐIỀU PHỐI: khởi động, kiểm tra phiên đăng nhập, chọn màn hình để vẽ,
// khu vực "Tài khoản của bạn" và xử lý mọi nút bấm (xuLyBamNut).
//
// Các file cùng thư mục:
//   chung.js             trạng thái duLieuTrang, thông báo nhỏ, hàm vẽ từ <template>
//   xac-thuc.js          đăng nhập, đăng ký, quên / đặt lại mật khẩu
//   ho-so.js             thẻ hồ sơ, hộp sửa hồ sơ, lưu hồ sơ
//   don-hang.js          danh sách, chi tiết, theo dõi realtime, hủy, mua lại đơn
//   thong-bao-ho-tro.js  thông báo, yêu cầu hỗ trợ / bảo hành / khiếu nại, tin nhắn trao đổi
//
// Quy tắc của trang: đổi duLieuTrang xong thì gọi hienThiTrang() để vẽ lại.
import { supabase, dinhDangTien, maHoaHtml, taiHoSoKhach } from "../../../js/dung-chung/core.js";
import { CAC_TRANG_THAI, NHAN_TRANG_THAI_DON } from "../../../js/dung-chung/nghiep-vu-don.js";
import { dangKyHamDieuPhoi, duLieuTrang, layHtmlTuMau, maNguoiDungHienTai, phanTuGoc, xoaDuLieuTaiKhoan } from "./chung.js";
import { guiFormDangNhap, guiLinkQuenMatKhau, hienThiDangNhap, hienThiDatLaiMatKhau, hienThiQuenMatKhau, hienThiThongBaoDangKyNhanVien, luuMatKhauMoi, xuLySuKienXacThuc } from "./xac-thuc.js";
import { hienThiHopSuaHoSo, hienThiTheHoSo, luuHoSo } from "./ho-so.js";
import { chiSoTongQuanDon, donHangDaLoc, hienThiChipLoc, hienThiTheDonHang, huyDon, moRongDon, muaLaiDon, ngungTheoDoiDonHang, taiDonHang, theoDoiDonHangTrucTiep } from "./don-hang.js";
import { danhDauTatCaDaDoc, danhDauThongBaoDaDoc, guiTinNhanTiep, hienThiHopChiTietYeuCau, hienThiThongBao, hienThiYeuCauCuaToi, taiThongBao, taiTinNhanYeuCau, taiYeuCauCuaToi } from "./thong-bao-ho-tro.js";

// Khách bấm "Mua hàng" ở trang khác khi chưa đăng nhập sẽ bị chuyển về đây kèm ?next=...
// Đăng nhập xong (khách thường) thì quay lại đúng trang đó.
// Chỉ nhận địa chỉ cùng website này; địa chỉ web khác hoặc javascript:... bị bỏ (tránh open redirect).
function layDiaChiTiepTheo() {
  const giaTri = new URLSearchParams(window.location.search).get("next");
  if (!giaTri) return null;
  let diaChi;
  try { diaChi = new URL(giaTri, window.location.href); } catch (loi) { return null; }
  if (diaChi.origin !== window.location.origin) return null;
  return diaChi.href;
}
const diaChiTiepTheo = layDiaChiTiepTheo();

// Chip lọc đơn: [giá trị lọc, nhãn]. Nhóm "grp_awaiting" chỉ dùng để lọc hiển thị (gộp pending + confirmed),
// không phải trạng thái thật trong database. Bộ lọc nâng cao liệt kê đủ từng trạng thái gốc.
const NHAN_LOC_CHINH = [["today", "Hôm nay"], ["grp_awaiting", "Chờ xử lý"], ["shipped", "Đang giao"], ["completed", "Hoàn tất"], ["cancelled", "Đã hủy"], ["all", "Tất cả"]];
const NHAN_LOC_NANG_CAO = [["today", "Đơn đặt trong ngày"], ...CAC_TRANG_THAI.map(k => [k, NHAN_TRANG_THAI_DON[k]]), ["all", "Tất cả"]];

async function khoiDongTrang() {
  // Đăng ký lắng nghe TRƯỚC khi hỏi phiên để không lỡ sự kiện PASSWORD_RECOVERY (khách bấm link đặt lại mật khẩu).
  supabase.auth.onAuthStateChange(xuLySuKienXacThuc);
  const { data: duLieu } = await supabase.auth.getSession();
  await xuLyPhien(duLieu.session);
}

// Gọi khi mở trang và mỗi khi người dùng đăng nhập / đăng xuất / đổi tài khoản.
async function xuLyPhien(phien) {
  const maCu = maNguoiDungHienTai();
  duLieuTrang.phien = phien;
  const maMoi = maNguoiDungHienTai();
  if (maMoi !== maCu) xoaDuLieuTaiKhoan();   // đăng xuất hoặc đổi tài khoản
  if (!phien) {
    ngungTheoDoiDonHang();
    hienThiTrang();
    return;
  }
  if (duLieuTrang.cheDoDatLaiMatKhau) {   // đang đặt lại mật khẩu: không chuyển hướng đi đâu cả
    hienThiTrang();
    return;
  }

  // Tài khoản nhân viên / admin: chuyển thẳng sang khu vực nhân viên.
  const thongTinNhanVien = await kiemTraNhanVien(phien);
  if (maNguoiDungHienTai() !== maMoi) return;   // trong lúc chờ đã đăng xuất / đổi tài khoản: bỏ
  if (thongTinNhanVien) {
    window.location.replace("../staff/dashboard.html");
    return;
  }
  if (diaChiTiepTheo) {
    window.location.href = diaChiTiepTheo;
    return;
  }

  const yeuCauDangKy = await kiemTraYeuCauDangKy(phien);
  const khachHang = await taiHoSoKhach(supabase, phien);
  if (maNguoiDungHienTai() !== maMoi) return;
  duLieuTrang.yeuCauDangKy = yeuCauDangKy;
  duLieuTrang.khachHang = khachHang;
  const chuaCoThongBao = duLieuTrang.danhSachThongBao.length === 0;
  await Promise.all([taiDonHang(), taiThongBao(), taiYeuCauCuaToi()]);
  if (maNguoiDungHienTai() !== maMoi) return;
  hienThiTrang();

  // Link "#thong-bao" từ trang khác: cuộn tới khung thông báo sau khi tải lần đầu.
  if (chuaCoThongBao && duLieuTrang.danhSachThongBao.length > 0 && window.location.hash === "#thong-bao") {
    setTimeout(() => document.getElementById("thong-bao")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  }
  theoDoiDonHangTrucTiep(phien);
}

// Nhân viên ĐANG LÀM mới được coi là nhân viên; nhân viên đã nghỉ việc coi như khách thường
// (cùng quy tắc với js/dung-chung/ui-chung.js). Trả về null nếu là khách.
async function kiemTraNhanVien(phien) {
  try {
    const { data: duLieu, error: loi } = await supabase.from("ho_so_nhan_vien").select("vai_tro, dang_lam_viec").eq("id", phien.user.id).maybeSingle();
    if (loi) { console.error("Lỗi kiểm tra ho_so_nhan_vien:", loi); return null; }
    if (duLieu && duLieu.dang_lam_viec === false) return null;
    return duLieu;
  } catch (e) {
    console.error("Lỗi kiểm tra staff:", e);
    return null;
  }
}

async function kiemTraYeuCauDangKy(phien) {
  try {
    const { data: duLieu } = await supabase.from("yeu_cau_dang_ky_nhan_vien").select("*").eq("tai_khoan_id", phien.user.id).maybeSingle();
    return duLieu || null;
  } catch (e) { return null; }
}

// Chọn màn hình theo state. Mọi nút trong các màn hình đều có data-action (xem mục 5).
function hienThiTrang() {
  if (duLieuTrang.phien && !duLieuTrang.cheDoDatLaiMatKhau) { hienThiTaiKhoan(); return; }
  phanTuGoc.style.maxWidth = "480px";
  if (duLieuTrang.cheDoDatLaiMatKhau) hienThiDatLaiMatKhau();
  else if (duLieuTrang.tab === "forgot") hienThiQuenMatKhau();
  else hienThiDangNhap();
}

// ---- Màn hình sau khi đăng nhập ----
function hienThiTaiKhoan() {
  const chiSo = chiSoTongQuanDon();
  const hoTen = maHoaHtml(duLieuTrang.khachHang?.ho_ten);
  const loiChao = hoTen ? ", " + hoTen.split(" ").pop() : "";
  const phanYeuCauDangKy = duLieuTrang.yeuCauDangKy ? hienThiThongBaoDangKyNhanVien(duLieuTrang.yeuCauDangKy) : "";
  const phanYeuCau = duLieuTrang.yeuCauCuaToi.length > 0 ? layHtmlTuMau("mau-tai-khoan-yeu-cau", { noiDung: hienThiYeuCauCuaToi() }) : "";
  const thongBaoNho = duLieuTrang.thongBaoThaoTac;
  const mauVien = thongBaoNho?.type === "error" ? "var(--danger)" : "var(--ok)";
  const phanThongBaoNho = thongBaoNho ? layHtmlTuMau("mau-tai-khoan-thong-bao-nho", { mauVien: mauVien, noiDung: maHoaHtml(thongBaoNho.text) }) : "";

  // Phần "Đơn hàng của tôi": chưa có đơn nào / có đơn nhưng bộ lọc rỗng / danh sách thẻ đơn.
  // Các khung HTML cố định nằm trong <template> của tai-khoan.html; thẻ đơn (hienThiTheDonHang) vẫn do JS tạo vì chứa dữ liệu từng đơn.
  let phanDon = "";
  if (duLieuTrang.danhSachDon.length === 0) {
    phanDon = layHtmlTuMau("mau-tai-khoan-chua-co-don");
  } else {
    phanDon = layHtmlTuMau("mau-tai-khoan-bo-loc", {
      chipChinh: hienThiChipLoc(NHAN_LOC_CHINH, ""),
      nhanToggle: duLieuTrang.dangMoLocNangCao ? "▲ Ẩn bộ lọc nâng cao" : "▾ Bộ lọc nâng cao"
    });
    if (duLieuTrang.dangMoLocNangCao) {
      phanDon += layHtmlTuMau("mau-tai-khoan-bo-loc-nang-cao", { chipNangCao: hienThiChipLoc(NHAN_LOC_NANG_CAO, " small") });
    }
    const donDaLoc = donHangDaLoc();
    if (donDaLoc.length === 0) {
      phanDon += layHtmlTuMau("mau-tai-khoan-loc-rong");
    } else {
      phanDon += donDaLoc.map(hienThiTheDonHang).join("");
    }
  }

  phanTuGoc.style.maxWidth = "1200px";
  // Khung cả trang lấy từ <template id="mau-tai-khoan">; các khối con (thông báo, hồ sơ, modal...) vẫn do các hàm hienThi... tạo như cũ.
  phanTuGoc.innerHTML = layHtmlTuMau("mau-tai-khoan", {
    loiChao: loiChao,
    yeuCauDangKy: phanYeuCauDangKy,
    tongDon: chiSo.tongDon,
    tongChiTieu: dinhDangTien(chiSo.tongChiTieu),
    dangXuLy: chiSo.dangXuLy,
    thongBao: hienThiThongBao(),
    hoSo: hienThiTheHoSo(),
    yeuCau: phanYeuCau,
    phanDon: phanDon,
    hopChiTietYeuCau: duLieuTrang.maYeuCauDangXem ? hienThiHopChiTietYeuCau() : "",
    hopSuaHoSo: duLieuTrang.dangSuaHoSo ? hienThiHopSuaHoSo() : "",
    thongBaoNho: phanThongBaoNho
  });
}

async function xuLyBamNut(e) {
  const nut = e.target.closest("[data-action]");
  if (!nut) return;
  // Nền mờ của modal chỉ đóng khi bấm đúng vào nền, không đóng khi bấm vào bên trong hộp.
  if (nut.classList.contains("modal-bg") && e.target !== nut) return;
  const id = nut.dataset.id;

  switch (nut.dataset.action) {
    // Đăng nhập / đăng ký / quên mật khẩu
    case "chon-tab":
      duLieuTrang.tab = nut.dataset.giaTri;
      duLieuTrang.thongBao = null;
      hienThiTrang();
      break;
    case "gui-form": await guiFormDangNhap(); break;
    case "mo-quen-mat-khau":
      duLieuTrang.tab = "forgot";
      duLieuTrang.thongBao = null;
      hienThiTrang();
      break;
    case "ve-dang-nhap":
      duLieuTrang.tab = "signin";
      duLieuTrang.thongBao = null;
      hienThiTrang();
      break;
    case "gui-quen-mat-khau": await guiLinkQuenMatKhau(); break;
    case "luu-mat-khau-moi": await luuMatKhauMoi(); break;

    // Hồ sơ
    case "dang-xuat": await supabase.auth.signOut(); break;
    case "mo-sua-ho-so": duLieuTrang.banNhapHoSo = null; duLieuTrang.dangSuaHoSo = true; hienThiTrang(); break;
    case "dong-sua-ho-so": duLieuTrang.banNhapHoSo = null; duLieuTrang.dangSuaHoSo = false; hienThiTrang(); break;
    case "luu-ho-so": await luuHoSo(); break;

    // Thông báo
    case "doc-thong-bao": await danhDauThongBaoDaDoc(id); break;
    case "doc-het": await danhDauTatCaDaDoc(); break;
    case "bat-tat-thong-bao": duLieuTrang.moRongThongBao = !duLieuTrang.moRongThongBao; hienThiTrang(); break;

    // Yêu cầu hỗ trợ
    case "bat-tat-yeu-cau": duLieuTrang.moRongYeuCauCuaToi = !duLieuTrang.moRongYeuCauCuaToi; hienThiTrang(); break;
    case "xem-yeu-cau":
      duLieuTrang.maYeuCauDangXem = id;
      await taiTinNhanYeuCau(id);
      hienThiTrang();
      break;
    case "dong-yeu-cau": duLieuTrang.maYeuCauDangXem = null; hienThiTrang(); break;
    case "gui-tin-nhan": await guiTinNhanTiep(id); break;

    // Đơn hàng
    case "loc-don": duLieuTrang.locTrangThai = nut.dataset.giaTri; hienThiTrang(); break;
    case "xem-tat-ca-don": duLieuTrang.locTrangThai = "all"; hienThiTrang(); break;
    case "bat-tat-loc-nang-cao": duLieuTrang.dangMoLocNangCao = !duLieuTrang.dangMoLocNangCao; hienThiTrang(); break;
    case "mo-don": await moRongDon(id); break;
    case "mua-lai": await muaLaiDon(id); break;
    case "huy-don": await huyDon(id); break;
  }
}

// ===== XỬ LÝ SỰ KIỆN =====
// Toàn bộ giao diện nằm trong #root và được vẽ lại bằng innerHTML, nên chỉ gắn MỘT lần ở #root
// (không gắn lại sau mỗi lần vẽ). Mỗi nút có data-action cho biết nó làm gì, data-id / data-gia-tri là dữ liệu đi kèm.
phanTuGoc.onclick = xuLyBamNut;
phanTuGoc.onchange = (e) => {
  if (e.target.id === "fStaffMode") {   // tick "Tôi là nhân viên ABA" ở form đăng ký
    duLieuTrang.cheDoNhanVien = e.target.checked;
    hienThiTrang();
  }
};

// ===== CHẠY TRANG =====
dangKyHamDieuPhoi({ hienThiTrang, xuLyPhien });
window.addEventListener("beforeunload", ngungTheoDoiDonHang);
khoiDongTrang();
