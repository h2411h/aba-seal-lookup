// Trang staff/bao-gia.html — VẼ GIAO DIỆN: chọn mẫu HTML trong bao-gia.html (thẻ <template>) và điền dữ liệu.
// File này KHÔNG chứa HTML dài: toàn bộ khung/mảnh giao diện nằm trong bao-gia.html; ở đây chỉ có logic chọn mẫu nào + dữ liệu điền vào.
import { ganDangXuat, hienThiThanhBenNhanVien } from "../../js/nhan-vien-chung.js";
import { LOAI_YEU_CAU, nhanLoaiYeuCau } from "../../../js/dung-chung/nghiep-vu-don.js";
import { dinhDangNgayVN, dinhDangTien } from "../../../js/dung-chung/core.js";
import { banDoNhanVien, dsNhanVien, duLieuTrang, huyHieu, nguCanh, tatCaSanPham } from "./bao-gia-state.js";
import { CAC_TRANG_THAI, TRANG_THAI_DANG_MO, layNhanTrangThai, lopNhanTrangThai, maDonNgan, nhanDonHang, nhanSanPham, yeuCauDaDong } from "./bao-gia-utils.js";
import { yeuCauDaLoc } from "./bao-gia-data.js";
import { hienThiTraoDoi } from "./bao-gia-tin-nhan.js";
import { cacDongSanPhamBaoHanh } from "./bao-gia-bao-hanh.js";
import { ganSuKienKetQua, ganSuKienThanhCongCu } from "./bao-gia-events.js";
import { dungMau, taoOption } from "./bao-gia-mau.js";

// ===== Ô CHỌN (option) + tóm tắt "Liên quan" =====
function luaChonSanPham(daChon = "", baoGomDongTrong = true) {
  return (baoGomDongTrong ? taoOption("", "— Chưa chọn sản phẩm —") : "") +
    tatCaSanPham.map(p => taoOption(p.id || "", nhanSanPham(p), String(daChon) === String(p.id))).join("");
}

function luaChonDonDaThanhToan(daChon = "", baoGomDongTrong = true) {
  return (baoGomDongTrong ? taoOption("", "— Chưa chọn đơn —") : "") +
    duLieuTrang.donDaThanhToan.map(o => taoOption(o.id, nhanDonHang(o), String(daChon) === String(o.id))).join("");
}

function tomTatLienQuan(q) {
  const duLieuLoaiYeuCau = q.du_lieu_loai || {};
  if (duLieuLoaiYeuCau.order_id) {
    const o = duLieuTrang.donDaThanhToan.find(x => String(x.id) === String(duLieuLoaiYeuCau.order_id));
    const soLuongDem = Array.isArray(duLieuLoaiYeuCau.products) ? duLieuLoaiYeuCau.products.length : (duLieuLoaiYeuCau.product_id ? 1 : 0);
    if (o) return `Đơn ${maDonNgan(o)}${soLuongDem ? ` · ${soLuongDem} SP` : ''}`;
  }
  if (Array.isArray(duLieuLoaiYeuCau.products) && duLieuLoaiYeuCau.products.length) return `${duLieuLoaiYeuCau.products.length} sản phẩm`;
  if (duLieuLoaiYeuCau.product_id) { const sanPhamTim = tatCaSanPham.find(x => String(x.id) === String(duLieuLoaiYeuCau.product_id)); if (sanPhamTim) return `SP ${sanPhamTim.ma_san_pham}`; }
  return '—';
}

// ===== FORM XỬ LÝ THEO LOẠI YÊU CẦU =====
// Dữ liệu xử lý được lưu khi bấm "Hoàn tất yêu cầu" (xem gomDuLieuXuLy trong bao-gia-events.js), nên form không có nút "Lưu" riêng.
function hienThiBieuMauTheoLoai(q) {
  const duLieu = q.du_lieu_loai || {};
  const sanPham = duLieu.product_id ? tatCaSanPham.find(p => String(p.id) === String(duLieu.product_id)) : null;
  const don = duLieu.order_id ? duLieuTrang.donDaThanhToan.find(o => String(o.id) === String(duLieu.order_id)) : null;
  const tenKhach = don?.khach_hang?.ho_ten || 'Khách';

  if (q.loai_yeu_cau === "product_inquiry") {
    return dungMau('tpl-form-hoi-san-pham', {
      luaChonSanPhamHtml: luaChonSanPham(duLieu.product_id),
      theSanPhamHtml: sanPham
        ? dungMau('tpl-the-san-pham', { ma: sanPham.ma_san_pham, hang: sanPham.hang_san_xuat || '—', gia: dinhDangTien(sanPham.gia_le_vnd), ton: sanPham.so_luong_ton ?? 0 })
        : 'Chưa chọn sản phẩm',
      noiDung: duLieu.reply_content
    });
  }

  if (q.loai_yeu_cau === "technical_advice") {
    return dungMau('tpl-form-tu-van-ky-thuat', {
      luaChonSanPhamHtml: luaChonSanPham(duLieu.product_id),
      luaChonDonHtml: luaChonDonDaThanhToan(duLieu.order_id),
      theDonHtml: don ? dungMau('tpl-the-don-ky-thuat', {
        maDon: maDonNgan(don), tenKhach, tien: dinhDangTien(don.tong_tien),
        sanPham: (don.chi_tiet_don_hang || []).map(i => `${i.san_pham?.ma_san_pham || '—'} × ${i.so_luong}`).join(' · ') || 'Không có sản phẩm'
      }) : '',
      noiDung: duLieu.reply_content
    });
  }

  if (q.loai_yeu_cau === "complaint") return dungMau('tpl-form-khieu-nai', { noiDung: duLieu.reply_content });

  if (q.loai_yeu_cau === "warranty") {
    return dungMau('tpl-form-bao-hanh', {
      // Đã gắn đơn → chỉ hiển thị (khóa); chưa có đơn mới hiện ô chọn.
      oDonHtml: don
        ? dungMau('tpl-bao-hanh-don-khoa', { maDon: maDonNgan(don), tenKhach, ngay: dinhDangNgayVN(don.ngay_tao) })
        : dungMau('tpl-bao-hanh-chon-don', { id: q.id, luaChonDonHtml: luaChonDonDaThanhToan(duLieu.order_id, false) }),
      theDonHtml: don
        ? dungMau('tpl-the-don-bao-hanh', { maDon: maDonNgan(don), tenKhach, ngay: dinhDangNgayVN(don.ngay_tao), tien: dinhDangTien(don.tong_tien), idDon: don.id })
        : 'Chọn đơn để xem sản phẩm',
      dongSanPhamHtml: cacDongSanPhamBaoHanh(don, duLieu)
    });
  }

  return dungMau('tpl-form-mac-dinh', { noiDung: duLieu.reply_content });
}

// Yêu cầu đã đóng: hiển thị CHỈ ĐỌC "đã xử lý đơn nào, sản phẩm nào, lỗi gì" — lấy từ du_lieu_loai
// (được lưu lúc bấm "Hoàn tất yêu cầu"). Phản hồi cho khách xem ở khung "Trao đổi" ngay phía trên.
function tomTatDaXuLy(q) {
  const duLieu = q.du_lieu_loai || {};
  const don = duLieu.order_id ? duLieuTrang.donDaThanhToan.find(o => String(o.id) === String(duLieu.order_id)) : null;

  // Không tìm thấy đơn trong danh sách thì vẫn hiện mã đơn lấy từ id
  const dongDon = duLieu.order_id ? dungMau('tpl-da-xu-ly-don', {
    maDon: maDonNgan(don || { id: duLieu.order_id }),
    thongTinKhach: don ? ` · ${don.khach_hang?.ho_ten || 'Khách'} · ${dinhDangNgayVN(don.ngay_tao)} · ${dinhDangTien(don.tong_tien)}` : '',
    idDon: duLieu.order_id
  }) : '';

  // Sản phẩm đã ghi nhận lỗi: mã SP × số lượng lỗi — mô tả lỗi
  const cacMuc = (Array.isArray(duLieu.products) ? duLieu.products : []).map(x => {
    const mucHang = (don?.chi_tiet_don_hang || []).find(i => String(i.id) === String(x.order_item_id));
    const ma = mucHang?.san_pham?.ma_san_pham || tatCaSanPham.find(p => String(p.id) === String(x.product_id))?.ma_san_pham || 'Sản phẩm';
    return dungMau('tpl-da-xu-ly-sp', { ma, soLuong: x.quantity_issue, moTa: x.issue_description || '' });
  }).join('');
  const dsSanPham = cacMuc ? dungMau('tpl-da-xu-ly-ds', { mucHtml: cacMuc }) : '';
  const noiDung = duLieu.reply_content ? dungMau('tpl-da-xu-ly-noi-dung', { noiDung: duLieu.reply_content }) : '';

  return dungMau('tpl-da-xu-ly', {
    trongHtml: (!dongDon && !dsSanPham && !noiDung) ? dungMau('tpl-da-xu-ly-trong') : '',
    dongDonHtml: dongDon, dsSanPhamHtml: dsSanPham, noiDungHtml: noiDung
  });
}

// ===== PANEL CHI TIẾT CỦA MỘT YÊU CẦU =====
function chanTrangChiTiet(q) {
  if (!yeuCauDaDong(q)) return dungMau('tpl-nut-dang-xu-ly', { id: q.id });
  const hoanTat = q.trang_thai === 'resolved';
  return dungMau('tpl-ket-thuc', {
    id: q.id,
    nen: hoanTat ? '#f0f9f4' : '#fdf0f0',
    tieuDe: hoanTat ? '✅ Hoàn tất' : q.trang_thai === 'cancelled' ? '🚫 Đã hủy' : '⛔ Không xử lý được',
    phanHoiHtml: q.ket_qua_xu_ly ? dungMau('tpl-ket-thuc-phan-hoi', { noiDung: q.ket_qua_xu_ly }) : '',
    thoiGianHtml: q.ngay_xu_ly_xong ? dungMau('tpl-ket-thuc-thoi-gian', { luc: new Date(q.ngay_xu_ly_xong).toLocaleString("vi-VN") }) : ''
  });
}

function hienThiChiTietBaoGia(q) {
  const cacLuaChonNguoiPhuTrach = dsNhanVien.filter(s => ['sales', 'admin'].includes(s.vai_tro));
  const luaChonLoai = LOAI_YEU_CAU.map(t => taoOption(t, nhanLoaiYeuCau(t), q.loai_yeu_cau === t)).join("") +
    (!LOAI_YEU_CAU.includes(q.loai_yeu_cau) ? taoOption(q.loai_yeu_cau, nhanLoaiYeuCau(q.loai_yeu_cau), true) : "");

  return dungMau('tpl-chi-tiet', {
    id: q.id,
    luaChonLoaiHtml: luaChonLoai,
    nguoiXuLyHtml: q.nguoi_xu_ly
      ? dungMau('tpl-nguoi-xu-ly-da-nhan', { id: q.id, ten: banDoNhanVien[q.nguoi_xu_ly] || '(đã rời)', luaChonHtml: cacLuaChonNguoiPhuTrach.map(s => taoOption(s.id, s.ho_ten)).join("") })
      : dungMau('tpl-nguoi-xu-ly-chua-nhan', { id: q.id }),
    emailHtml: q.email_khach_hang ? dungMau('tpl-email-khach', { email: q.email_khach_hang }) : '',
    sdt: q.sdt_khach_hang,
    traoDoiHtml: hienThiTraoDoi(q),
    noiDungChinhHtml: yeuCauDaDong(q) ? tomTatDaXuLy(q) : hienThiBieuMauTheoLoai(q),
    chanTrangHtml: chanTrangChiTiet(q)
  });
}

// Khung trang (tiêu đề, KPI, bộ lọc, danh sách) nằm sẵn trong bao-gia.html.
// Hàm này chỉ điền phần ĐỘNG: sidebar, số KPI, <option> của bộ lọc rồi vẽ bảng.
function dienSoLieuKpi() {
  const ds = duLieuTrang.danhSachBaoGia;
  const soLieu = {
    tong: ds.length,
    mo: ds.filter(q => TRANG_THAI_DANG_MO.includes(q.trang_thai)).length,
    daGiaiQuyet: ds.filter(q => q.trang_thai === 'resolved').length,
    daHuy: ds.filter(q => q.trang_thai === 'cancelled').length
  };
  document.querySelectorAll('[data-kpi]').forEach(el => { el.textContent = soLieu[el.dataset.kpi] ?? 0; });
}

function dienBoLoc() {
  document.getElementById("fSearch").value = duLieuTrang.tuKhoaTim || "";
  document.getElementById("fType").innerHTML =
    taoOption("all", "Tất cả loại", duLieuTrang.locLoai === 'all') +
    LOAI_YEU_CAU.map(t => taoOption(t, nhanLoaiYeuCau(t), duLieuTrang.locLoai === t)).join("");
  document.getElementById("fStatus").innerHTML =
    taoOption("all", "Tất cả trạng thái", duLieuTrang.locTrangThai === 'all') +
    CAC_TRANG_THAI.map(s => taoOption(s, layNhanTrangThai(s), duLieuTrang.locTrangThai === s)).join("");
  document.getElementById("fAssignee").innerHTML =
    taoOption("all", "Tất cả", duLieuTrang.locNguoiPhuTrach === 'all') +
    taoOption("unassigned", "Chưa có người nhận", duLieuTrang.locNguoiPhuTrach === 'unassigned') +
    dsNhanVien.filter(s => ['sales', 'admin'].includes(s.vai_tro)).map(s => taoOption(s.id, s.ho_ten, duLieuTrang.locNguoiPhuTrach === s.id)).join("");
}

export function hienThiTrang() {
  document.getElementById("staffSidebar").innerHTML = hienThiThanhBenNhanVien(nguCanh.staff, nguCanh.session, 'bao-gia.html', huyHieu);
  dienSoLieuKpi();
  dienBoLoc();
  document.getElementById("khuVucModal").innerHTML = "";
  ganDangXuat(nguCanh.supabase);
  ganSuKienThanhCongCu();
  hienThiKetQua();
}

// ===== DANH SÁCH YÊU CẦU (bảng) =====
function dongYeuCau(q) {
  const ghiChu = q.ghi_chu || '';
  const hang = dungMau('tpl-dong-yeu-cau', {
    maKhachHtml: q.ma_khach_hang ? dungMau('tpl-khach-ma', { ma: q.ma_khach_hang }) : '',
    tenKhach: q.ten_khach_hang || '—',
    congTyHtml: q.ten_cong_ty ? dungMau('tpl-khach-cong-ty', { tenCongTy: q.ten_cong_ty }) : '',
    sdt: q.sdt_khach_hang || '—',
    loai: nhanLoaiYeuCau(q.loai_yeu_cau),
    ghiChuDayDu: ghiChu,
    ghiChuNgan: (ghiChu || 'Không có ghi chú').slice(0, 70) + (ghiChu.length > 70 ? '…' : ''),
    lienQuan: tomTatLienQuan(q),
    lopTrangThai: lopNhanTrangThai(q.trang_thai),
    nhanTrangThai: layNhanTrangThai(q.trang_thai),
    nguoiXuLyHtml: q.nguoi_xu_ly && banDoNhanVien[q.nguoi_xu_ly]
      ? dungMau('tpl-bang-nguoi-xu-ly', { ten: banDoNhanVien[q.nguoi_xu_ly] })
      : dungMau('tpl-bang-chua-nhan'),
    ngay: dinhDangNgayVN(q.ngay_tao),
    id: q.id,
    nhanNut: duLieuTrang.baoGiaDangMo === q.id ? 'Thu gọn' : 'Xử lý'
  });
  const mo = duLieuTrang.baoGiaDangMo === q.id ? dungMau('tpl-dong-mo-rong', { chiTietHtml: hienThiChiTietBaoGia(q) }) : '';
  return hang + mo;
}

export function hienThiKetQua() {
  const danhSach = yeuCauDaLoc();
  const thongBaoRong = duLieuTrang.danhSachBaoGia.length === 0 ? "Chưa có yêu cầu nào từ khách hàng" : "Không tìm thấy yêu cầu phù hợp với bộ lọc";
  dienSoLieuKpi();
  const goiYSoLuong = document.getElementById("requestCountHint");
  if (goiYSoLuong) goiYSoLuong.textContent = `${danhSach.length} yêu cầu đang hiển thị / ${duLieuTrang.danhSachBaoGia.length} yêu cầu.`;

  document.getElementById("bangYeuCau").innerHTML = danhSach.map(dongYeuCau).join("") || dungMau('tpl-dong-rong', { thongBao: thongBaoRong });
  ganSuKienKetQua();
}
