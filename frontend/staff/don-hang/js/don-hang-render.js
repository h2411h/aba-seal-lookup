// Trang staff/don-hang.html — VẼ GIAO DIỆN: thẻ thống kê, danh sách đơn theo nhóm, mặt hàng của từng đơn.
// Phần HTML cố định nằm trong <template> ở don-hang.html; file này chỉ chọn mẫu, điền dữ liệu và quyết định khối nào hiện.
// Không gắn sự kiện (việc đó của don-hang-su-kien.js).
import { NGUONG_TU_CHOI_THANG, NGUONG_TU_CHOI_TUAN } from "../../../js/dung-chung/nghiep-vu-don.js";
import { dinhDangTien, maHoaHtml } from "../../../js/dung-chung/core.js";
import { canhBaoKhach, duLieuTrang, layNhanTrangThai, lopNhanTrangThai, maDon, moTaLichSuDon, nhanCanhBao, nhanGiaoHangDong, sdtHienThi } from "./don-hang-data.js";
import { dienMau } from "./don-hang-modal.js";

// ===== THẺ THỐNG KÊ =====
export function hienThiTheThongKe(a) {
  const spBanChay = a.topProduct;
  const khachMuaNhieu = a.topCustomer;
  return dienMau("mau-the-thong-ke", {
    tongDon: a.totalOrders,
    doanhThu: dinhDangTien(a.totalRevenue),
    tieuDeMa: spBanChay ? spBanChay.code : '',
    maBanChay: spBanChay ? spBanChay.code : '—',
    nhanMa: spBanChay ? `Mã bán chạy nhất · SL ${spBanChay.qty}${spBanChay.hang_san_xuat ? ' · ' + maHoaHtml(spBanChay.hang_san_xuat) : ''}` : 'Mã hàng bán chạy nhất',
    tieuDeKhach: khachMuaNhieu ? khachMuaNhieu.name : '',
    tenKhach: khachMuaNhieu ? khachMuaNhieu.name : '—',
    nhanKhach: khachMuaNhieu ? `Mua nhiều nhất · ${dinhDangTien(khachMuaNhieu.revenue)} (${khachMuaNhieu.orderCount} đơn)` : 'Khách hàng mua nhiều nhất',
  });
}

// ===== PHẦN MỞ RỘNG CỦA MỘT ĐƠN (bấm "Chi tiết") =====
// Mỗi hàm dưới đây vẽ một khối; hienThiMatHangDonHang ghép các khối lại theo thứ tự.

function hienThiGiaoDen(o) {
  return dienMau("mau-don-giao-den", {
    maDonHang: o.id,
    tenNhan: maHoaHtml(o.ten_nguoi_nhan) || maHoaHtml(o.khach_hang?.ho_ten) || '—',
    sdtNhan: maHoaHtml(o.sdt_nguoi_nhan) || maHoaHtml(o.khach_hang?.so_dien_thoai) || '—',
    diaChi: maHoaHtml(o.dia_chi_giao_hang) || '<span style="color:#c0392b">Chưa có địa chỉ giao hàng (đơn đặt trước khi bổ sung tính năng này)</span>',
  });
}

function hienThiDongSanPham(it, duocDanhDauGiao) {
  const trangThai = it.trang_thai_giao_hang;
  const lyDoTuChoi = maHoaHtml(it.ly_do_tu_choi);
  const biTuChoiMotPhan = trangThai === 'refused' || trangThai === 'partially_delivered';
  return dienMau("mau-don-dong-san-pham", {
    kieuDong: trangThai === 'refused' ? 'opacity:.55' : '',
    maSanPham: maHoaHtml(it.san_pham?.ma_san_pham) || '—',
    hang: maHoaHtml(it.san_pham?.hang_san_xuat) || '—',
    soLuong: it.so_luong,
    donGia: dinhDangTien(Number(it.don_gia || 0)),
    thanhTien: dinhDangTien(Number(it.don_gia || 0) * it.so_luong),
    trangThaiGiao: trangThai,
    nhanGiao: nhanGiaoHangDong(trangThai),
    daNhan: trangThai === 'partially_delivered' ? `<div style="font-size:11.5px;color:var(--steel);margin-top:3px">Nhận ${it.so_luong_da_giao}/${it.so_luong}</div>` : '',
    lyDo: biTuChoiMotPhan && lyDoTuChoi ? `<div style="font-size:11.5px;color:var(--steel);margin-top:3px">Lý do: ${lyDoTuChoi}</div>` : '',
    oXuLy: duocDanhDauGiao ? dienMau("mau-don-o-xu-ly", { noiDung: trangThai === 'pending' ? 'Chờ ghi nhận ở nút bên dưới' : '—' }) : '',
  });
}

function hienThiBangSanPham(o, duocDanhDauGiao) {
  const cacDong = (o.chi_tiet_don_hang || []).map(it => hienThiDongSanPham(it, duocDanhDauGiao)).join("")
    || dienMau("mau-don-dong-trong", { soCot: duocDanhDauGiao ? 7 : 6 });
  return dienMau("mau-don-bang-san-pham", {
    cotXuLy: duocDanhDauGiao ? '<th>Xử lý</th>' : '',
    cacDong,
  });
}

function hienThiGhiChuKhach(o) {
  if (!maHoaHtml(o.ghi_chu)) return '';
  return dienMau("mau-don-ghi-chu-khach", { ghiChu: maHoaHtml(o.ghi_chu) });
}

function hienThiTongTien(o) {
  const phiVanChuyen = Number(o.phi_van_chuyen || 0);
  return dienMau("mau-don-tong-tien", {
    maDonHang: o.id,
    tamTinh: dinhDangTien(Number(o.tien_hang || 0)),
    dongGiamGia: o.tien_giam_gia > 0 ? dienMau("mau-don-dong-giam", { nhan: 'Giảm giá', soTien: dinhDangTien(Number(o.tien_giam_gia)) }) : '',
    dongChietKhau: o.tien_chiet_khau_so_luong > 0 ? dienMau("mau-don-dong-giam", { nhan: 'Chiết khấu mua số lượng', soTien: dinhDangTien(Number(o.tien_chiet_khau_so_luong)) }) : '',
    thueSuat: o.thue_suat || 10,
    tienThue: dinhDangTien(Number(o.tien_thue || 0)),
    phiVanChuyen: phiVanChuyen === 0 ? 'Miễn phí' : phiVanChuyen.toLocaleString("vi-VN") + '₫',
    tongCong: dinhDangTien(Number(o.tong_tien || 0)),
  });
}

function hienThiVanChuyen(o) {
  const duocGanDonVi = ['shipped', 'partially_delivered', 'delivery_failed', 'completed'].includes(o.trang_thai);
  const phanNut = duocGanDonVi
    ? dienMau("mau-don-nut-van-chuyen", { maDonHang: o.id, hanhDong: o.don_vi_van_chuyen ? 'Sửa' : 'Gán' })
    : dienMau("mau-don-nhac-van-chuyen", {});
  return dienMau("mau-don-van-chuyen", {
    donVi: o.don_vi_van_chuyen || '<span style="color:var(--steel)">Chưa gán</span>',
    ghiChuVanDon: maHoaHtml(o.ghi_chu_van_chuyen) ? ` · Mã vận đơn/ghi chú: ${maHoaHtml(o.ghi_chu_van_chuyen)}` : '',
    phanNut,
  });
}

function hienThiCanhBaoKhach(o) {
  const canhBao = canhBaoKhach(o.khach_hang_id);
  if (!canhBao) return '';
  return dienMau("mau-don-canh-bao-khach", { canhBao, nguongTuan: NGUONG_TU_CHOI_TUAN, nguongThang: NGUONG_TU_CHOI_THANG });
}

// Dòng báo hàng khách không nhận đã/chưa được cộng vào kho.
function hienThiTinhTrangHangVeKho(o) {
  const coHangKhongNhan = (o.chi_tiet_don_hang || []).some(it => it.trang_thai_giao_hang === 'refused' || it.trang_thai_giao_hang === 'partially_delivered');
  if (!coHangKhongNhan) return '';
  const hangChoVeKho = o.hang_cho_ve_kho || [];
  // Đơn cũ (trước khi có quy trình chờ về kho): kho đã được cộng tự động lúc ghi kết quả giao
  if (hangChoVeKho.length === 0) return dienMau("mau-don-kho-don-cu", {});
  // Đơn theo quy trình mới: kho chỉ cộng khi bấm "Đã nhận hàng về kho"
  if (hangChoVeKho.some(w => w.trang_thai === 'pending')) return dienMau("mau-don-kho-dang-cho", {});
  return dienMau("mau-don-kho-da-ve", {});
}

function hienThiLyDoHuy(o) {
  if (!maHoaHtml(o.ly_do_huy)) return '';
  return dienMau("mau-don-ly-do-huy", { lyDo: maHoaHtml(o.ly_do_huy) });
}

function hienThiNutGiaoHang(o) {
  if (o.trang_thai !== 'shipped') return '';
  return dienMau("mau-don-nut-giao-hang", { maDonHang: o.id });
}

function hienThiNutTraHangLoi(o) {
  if (o.trang_thai !== 'completed') return '';
  return dienMau("mau-don-tra-hang-loi", { maDonHang: o.id });
}

function hienThiHangChoVeKho(o) {
  const hangChoVeKho = o.hang_cho_ve_kho || [];
  if (hangChoVeKho.length === 0) return '';
  const cacDong = hangChoVeKho.map(w => dienMau("mau-don-dong-cho-ve-kho", {
    maSanPham: maHoaHtml(w.san_pham?.ma_san_pham) || '—',
    soLuong: w.so_luong,
    lyDo: maHoaHtml(w.ly_do) ? ' · ' + maHoaHtml(w.ly_do) : '',
    tinhTrang: w.trang_thai === 'pending' ? 'Đang chờ hàng về cửa hàng' : 'Đã nhận về kho lúc ' + new Date(w.ngay_nhan).toLocaleString('vi-VN'),
    nutNhan: w.trang_thai === 'pending' ? dienMau("mau-don-nut-nhan-kho", { maYeuCau: w.id, maDonHang: o.id }) : '',
  })).join('');
  return dienMau("mau-don-hang-cho-ve-kho", { cacDong });
}

function nhanTinhTrangYeuCau(trangThai) {
  if (trangThai === 'pending') return 'Đang chờ xử lý';
  if (trangThai === 'approved') return 'Đã duyệt, chờ nhận hàng';
  if (trangThai === 'received') return 'Đã nhận hàng';
  return 'Đã từ chối';
}

function hienThiYeuCauTraHang(o) {
  const cacYeuCau = o.yeu_cau_tra_hang || [];
  if (cacYeuCau.length === 0) return '';
  const cacDong = cacYeuCau.map(r => {
    let cacNut = '';
    if (r.trang_thai === 'pending') cacNut = dienMau("mau-don-nut-yeu-cau-cho", { maYeuCau: r.id, maDonHang: o.id });
    if (r.trang_thai === 'approved') cacNut = dienMau("mau-don-nut-yeu-cau-duyet", { maYeuCau: r.id, maDonHang: o.id });
    return dienMau("mau-don-dong-yeu-cau", {
      maSanPham: maHoaHtml(r.san_pham?.ma_san_pham) || '—',
      soLuong: r.so_luong,
      lyDo: maHoaHtml(r.ly_do),
      ngayTao: new Date(r.ngay_tao).toLocaleString('vi-VN'),
      tinhTrang: nhanTinhTrangYeuCau(r.trang_thai),
      cacNut,
    });
  }).join('');
  return dienMau("mau-don-yeu-cau-tra-hang", { cacDong });
}

function hienThiLichSuTrangThai() {
  const lichSu = duLieuTrang.lichSuDon;
  const noiDung = lichSu.length === 0
    ? dienMau("mau-don-lich-su-trong", {})
    : lichSu.map((l, i) => dienMau("mau-don-dong-lich-su", {
        ngay: new Date(l.ngay_thay_doi).toLocaleString("vi-VN"),
        moTa: moTaLichSuDon(l, i),
      })).join("");
  return dienMau("mau-don-lich-su", { soLuong: lichSu.length, noiDung });
}

function hienThiMatHangDonHang(o) {
  const duocDanhDauGiao = o.trang_thai === 'shipped' || o.trang_thai === 'partially_delivered';
  return hienThiGiaoDen(o)
    + hienThiBangSanPham(o, duocDanhDauGiao)
    + hienThiGhiChuKhach(o)
    + hienThiTongTien(o)
    + hienThiVanChuyen(o)
    + hienThiCanhBaoKhach(o)
    + hienThiTinhTrangHangVeKho(o)
    + hienThiLyDoHuy(o)
    + hienThiNutGiaoHang(o)
    + hienThiNutTraHangLoi(o)
    + hienThiHangChoVeKho(o)
    + hienThiYeuCauTraHang(o)
    + hienThiLichSuTrangThai();
}

// ===== DANH SÁCH ĐƠN =====

// Chỉ hiện đúng hành động hợp lệ tiếp theo của từng trạng thái — không cho nhảy trạng thái tùy ý.
function hienThiNutTrangThai(o) {
  if (o.trang_thai === 'pending') return dienMau("mau-nut-cho-xac-nhan", { maDonHang: o.id });
  if (o.trang_thai === 'confirmed') return dienMau("mau-nut-da-xac-nhan", { maDonHang: o.id });
  return dienMau("mau-nut-khong-co", {});
}

// Đơn đã "Hoàn tất" nhưng còn yêu cầu trả hàng chưa xử lý -> hiện nhãn cam để nhân viên không bỏ sót.
function nhanTraHangCho(o) {
  const n = (o.yeu_cau_tra_hang || []).filter(r => r.trang_thai === 'pending' || r.trang_thai === 'approved').length;
  const w = (o.hang_cho_ve_kho || []).filter(r => r.trang_thai === 'pending').length;
  let ketQua = '';
  if (n) {
    ketQua += ' ' + dienMau("mau-nhan-cho-xu-ly", {
      tieuDe: `Có ${n} yêu cầu trả hàng chưa xử lý — mở Chi tiết để nhận hàng/từ chối`,
      noiDung: `↩ Chờ xử lý trả hàng${n > 1 ? ' (' + n + ')' : ''}`,
    });
  }
  if (w) {
    ketQua += ' ' + dienMau("mau-nhan-cho-xu-ly", {
      tieuDe: 'Hàng khách không nhận còn trên đường về — mở Chi tiết, khi hàng về tới cửa hàng bấm Đã nhận hàng về kho',
      noiDung: `📦 Chờ hàng về kho${w > 1 ? ' (' + w + ')' : ''}`,
    });
  }
  return ketQua;
}

function htmlDongDonHang(o) {
  const maKhach = o.khach_hang?.ma_khach_hang ? `<span style="font-family:monospace;font-size:12px;color:var(--steel)">${maHoaHtml(o.khach_hang.ma_khach_hang)}</span> · ` : '';
  const tenCongTy = maHoaHtml(o.khach_hang?.ten_cong_ty) ? ` <span class="role-badge">${maHoaHtml(o.khach_hang.ten_cong_ty)}</span>` : '';
  let diaChi = '<span style="color:#c0392b">Chưa có</span>';
  if (o.dia_chi_giao_hang) diaChi = maHoaHtml(o.dia_chi_giao_hang.length > 40 ? o.dia_chi_giao_hang.slice(0, 40) + '…' : o.dia_chi_giao_hang);
  const dangMo = duLieuTrang.maDonDangMo === o.id;
  const dongDon = dienMau("mau-dong-don-hang", {
    maDon: maDon(o),
    ngayDat: new Date(o.ngay_tao).toLocaleString("vi-VN"),
    khachHang: maKhach + (maHoaHtml(o.khach_hang?.ho_ten) || '(chưa cập nhật tên)') + tenCongTy + nhanCanhBao(o.khach_hang_id),
    soDienThoai: sdtHienThi(o) || '—',
    diaChi,
    tongTien: dinhDangTien(Number(o.tong_tien)),
    lopTrangThai: lopNhanTrangThai(o.trang_thai),
    nhanTrangThai: layNhanTrangThai(o.trang_thai),
    nhanTraHang: nhanTraHangCho(o),
    cacNut: hienThiNutTrangThai(o),
    maDonHang: o.id,
    nhanNutChiTiet: dangMo ? 'Thu gọn' : 'Chi tiết',
  });
  if (!dangMo) return dongDon;
  return dongDon + dienMau("mau-dong-mo-rong", { noiDung: hienThiMatHangDonHang(o) });
}

export function hienThiNhomDonHang(cacNhom) {
  if (duLieuTrang.danhSachDon.length === 0) {
    return dienMau("mau-don-trong", { bieuTuong: '🛒', noiDung: 'Chưa có đơn hàng nào' });
  }
  const khongRong = cacNhom.filter(g => g.orders.length > 0);
  if (khongRong.length === 0) {
    return dienMau("mau-don-trong", { bieuTuong: '🔍', noiDung: 'Không tìm thấy đơn hàng phù hợp với bộ lọc' });
  }
  // state.groupsCache lưu tạm để nút "Excel" của từng nhóm lấy đúng danh sách đơn của nhóm đó khi
  // được bấm, không cần lọc lại (nhóm đã tính sẵn ở dungNhom()).
  duLieuTrang.groupsCache = new Map(khongRong.map(g => [g.key, g]));
  return khongRong.map(g => dienMau("mau-nhom-don-hang", {
    tieuDeNhom: g.label ? dienMau("mau-tieu-de-nhom", {
      nhan: g.label,
      soDon: g.orders.length,
      tongTien: dinhDangTien(g.orders.reduce((s, o) => s + Number(o.tong_tien || 0), 0)),
      khoa: g.key,
    }) : '',
    cacDong: g.orders.map(o => htmlDongDonHang(o)).join(""),
  })).join("");
}
