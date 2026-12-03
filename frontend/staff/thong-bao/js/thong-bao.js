// Trang staff/thong-bao.html — THÔNG BÁO của nhân viên.
import { dinhDangTien, maHoaHtml } from "../../../js/dung-chung/core.js";
import { NGUONG_SAP_HET } from "../../../js/dung-chung/gio-hang.js";
import { batBuocNhanVien, batDongBoThoiGianThuc, cacBangHuyHieu, ganDangXuat, hienThiThanhBenNhanVien, layHuyHieuThanhBen, nhanVaiTro } from "../../js/nhan-vien-chung.js";

// Trang THÔNG BÁO của nhân viên: gom các việc đang chờ xử lý vào một chỗ để đọc.
// Mỗi nhóm hiện số lượng + danh sách các mục (mới nhất trước); bấm vào dòng để mở đúng trang xử lý.
// Không có bảng riêng: dữ liệu lấy thẳng từ các bảng đơn hàng, yêu cầu, trả hàng, tồn kho.

const phanTuGoc = document.getElementById("root");
const nguCanh = {};
const huyHieu = {};
const SO_DONG = 50;     // số mục tối đa hiện trong mỗi nhóm (nhiều hơn thì mở trang xử lý để xem đủ)

const dem = (q) => q.then(({ data: duLieu, count: soLuongDem }) => ({ tong: soLuongDem || 0, dong: duLieu || [] }));

// Mỗi nhóm: tiêu đề, trang xử lý, vai trò được thấy, hàm lấy dữ liệu, cách hiện 1 dòng ({ chu, luc }).
const NHOM = [
  { tieuDe: "Đơn hàng chờ xử lý", href: "don-hang.html", vaiTro: ["sales", "admin"],
    lay: (coSoDuLieu) => dem(coSoDuLieu.from("don_hang").select("ten_nguoi_nhan, tong_tien, ngay_tao", { count: "exact" })
      .eq("trang_thai", "pending").order("ngay_tao", { ascending: false }).limit(SO_DONG)),
    dong: (d) => ({ chu: `${d.ten_nguoi_nhan || "Khách"} — ${dinhDangTien(d.tong_tien)}`, luc: d.ngay_tao }) },

  { tieuDe: "Yêu cầu khách hàng mới", href: "bao-gia.html", vaiTro: ["sales", "warehouse", "admin"],
    lay: (coSoDuLieu) => dem(coSoDuLieu.from("yeu_cau_bao_gia").select("ten_khach_hang, loai_yeu_cau, ngay_tao", { count: "exact" })
      .eq("trang_thai", "new").order("ngay_tao", { ascending: false }).limit(SO_DONG)),
    dong: (d) => ({ chu: `${d.ten_khach_hang || "Khách"} — ${d.loai_yeu_cau || "yêu cầu"}`, luc: d.ngay_tao }) },

  { tieuDe: "Khách hàng vừa phản hồi", href: "bao-gia.html", vaiTro: ["sales", "warehouse", "admin"],
    lay: async (coSoDuLieu) => {
      const { data: duLieu } = await coSoDuLieu.from("yeu_cau_bao_gia")
        .select("ten_khach_hang, tin_nhan_cuoi_luc, tin_nhan_cuoi_xem_truoc, nhan_vien_doc_luc")
        .eq("tin_nhan_cuoi_boi", "customer").order("tin_nhan_cuoi_luc", { ascending: false });
      // chưa đọc = nhân viên chưa mở, hoặc khách nhắn sau lần mở cuối
      const chuaDoc = (duLieu || []).filter(q => !q.nhan_vien_doc_luc || new Date(q.tin_nhan_cuoi_luc) > new Date(q.nhan_vien_doc_luc));
      return { tong: chuaDoc.length, dong: chuaDoc.slice(0, SO_DONG) };
    },
    dong: (d) => ({ chu: `${d.ten_khach_hang || "Khách"}: ${d.tin_nhan_cuoi_xem_truoc || ""}`, luc: d.tin_nhan_cuoi_luc }) },

  { tieuDe: "Hàng trả cần xử lý", href: "don-hang.html", vaiTro: ["sales", "admin"],
    lay: async (coSoDuLieu) => {
      const [a, b] = await Promise.all([
        dem(coSoDuLieu.from("yeu_cau_tra_hang").select("ly_do, so_luong, ngay_tao", { count: "exact" }).in("trang_thai", ["pending", "approved"]).order("ngay_tao", { ascending: false }).limit(SO_DONG)),
        dem(coSoDuLieu.from("hang_cho_ve_kho").select("ly_do, so_luong, ngay_tao", { count: "exact" }).eq("trang_thai", "pending").order("ngay_tao", { ascending: false }).limit(SO_DONG)),
      ]);
      const dong = [...a.dong, ...b.dong].sort((x, y) => new Date(y.ngay_tao) - new Date(x.ngay_tao)).slice(0, SO_DONG);
      return { tong: a.tong + b.tong, dong };
    },
    dong: (d) => ({ chu: `${d.ly_do || "Trả hàng"} — ${d.so_luong} sản phẩm`, luc: d.ngay_tao }) },

  { tieuDe: "Yêu cầu cấp quyền nhân viên", href: "phan-quyen.html", vaiTro: ["admin"],
    lay: (coSoDuLieu) => dem(coSoDuLieu.from("yeu_cau_dang_ky_nhan_vien").select("ho_ten, vai_tro_de_xuat, ngay_tao", { count: "exact" })
      .eq("trang_thai", "pending").order("ngay_tao", { ascending: false }).limit(SO_DONG)),
    dong: (d) => ({ chu: `${d.ho_ten || "Chưa có tên"} — xin vai trò ${nhanVaiTro(d.vai_tro_de_xuat)}`, luc: d.ngay_tao }) },

  { tieuDe: "Sắp hết hàng", href: "kho.html", vaiTro: ["warehouse", "admin"],
    lay: (coSoDuLieu) => dem(coSoDuLieu.from("ton_kho").select("so_luong, ngay_cap_nhat, san_pham(ma_san_pham), kho(ten)", { count: "exact" })
      .lt("so_luong", NGUONG_SAP_HET).order("so_luong").limit(SO_DONG)),
    dong: (d) => ({ chu: `${d.san_pham?.ma_san_pham || "?"} (${d.kho?.ten || "kho"}) — còn ${d.so_luong}`, luc: d.ngay_cap_nhat }) },
];

// Phần HTML cố định của hộp/khối này nằm trong <template id="..."> ở thong-bao.html.
// dienMau() lấy mẫu theo id rồi thay từng {{ten}} bằng giá trị cùng tên (thay một lượt, nên dữ liệu có chứa "{{...}}" không bị thay lần hai).
function dienMau(idMau, giaTri) {
  return document.getElementById(idMau).innerHTML.replace(/\{\{(\w+)\}\}/g, (_, ten) => giaTri[ten]);
}

function hienThiNhom(n, ketQua) {
  if (ketQua.tong === 0) return dienMau("mau-thong-bao-trong", { tieuDe: n.tieuDe });
  return `
  <section class="kho-card">
    <div class="kho-card-head">
      <div><h2>${n.tieuDe} (${ketQua.tong})</h2></div>
      <a href="${n.href}" class="btn small ghost">Mở trang xử lý</a>
    </div>
    <div class="tb-danh-sach">${ketQua.dong.map(d => { const r = n.dong(d); return `
    <a class="tb-dong" href="${n.href}"><span>${maHoaHtml(r.chu)}</span><small>${r.luc ? new Date(r.luc).toLocaleString("vi-VN") : ""}</small></a>`; }).join("")}</div>
    ${ketQua.tong > SO_DONG ? `<div class="kho-note">Đang hiện ${SO_DONG} mục mới nhất, còn ${ketQua.tong - SO_DONG} mục nữa. Mở trang xử lý để xem đủ.</div>` : ""}
  </section>`;
}

async function hienThiTrang() {
  const { supabase, staff: nhanVien, session: phien } = nguCanh;
  document.getElementById("staffSidebar").innerHTML = hienThiThanhBenNhanVien(nhanVien, phien, "thong-bao.html", huyHieu);
  ganDangXuat(supabase);

  const nhomCuaToi = NHOM.filter(n => n.vaiTro.includes(nhanVien.vai_tro));
  const ketQua = await Promise.all(nhomCuaToi.map(n => n.lay(supabase)));
  const tatCa = nhomCuaToi.map((n, i) => ({ n, kq: ketQua[i] }));

  document.getElementById("noiDungTrang").innerHTML = `
  <section class="kho-hero">
    <div>
      <h1 class="page-title">Thông báo</h1>
      <p class="kho-subtitle">Các việc đang chờ bạn xử lý. Bấm vào một dòng để mở trang xử lý.</p>
    </div>
  </section>
  ${tatCa.map(x => hienThiNhom(x.n, x.kq)).join("")}`;
}

async function chayTrangThongBao() {
  const dangNhap = await batBuocNhanVien(phanTuGoc, { requireRole: ["sales", "warehouse", "admin"], activePage: "thong-bao.html" });
  if (!dangNhap) return;
  Object.assign(nguCanh, dangNhap);
  Object.assign(huyHieu, await layHuyHieuThanhBen(nguCanh.supabase, nguCanh.staff));
  hienThiTrang();
  // Trang này hiển thị đúng các việc đang chờ => nghe các bảng tạo số đỏ, và tải lại cả nội dung (hienThiTrang tự tải dữ liệu).
  batDongBoThoiGianThuc(nguCanh, huyHieu, { trang: "thong-bao.html", bang: cacBangHuyHieu(nguCanh.staff.vai_tro), lamMoi: hienThiTrang });
}

// ===== CHẠY TRANG =====
chayTrangThongBao();
