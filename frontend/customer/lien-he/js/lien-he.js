// Logic trang lien-he.html — luồng yêu cầu tinh gọn. File này chỉ khởi tạo và điều phối; nghiệp vụ nằm ở 4 file cùng thư mục:
//   lien-he-san-pham.js   : chọn sản phẩm (tải danh sách, ô tìm theo mã)
//   lien-he-don-hang.js   : chọn đơn đã giao (tải đơn, ô tìm theo mã đơn, sản phẩm thuộc đơn)
//   lien-he-bao-hanh.js   : sản phẩm bảo hành/đổi trả (tích chọn, số lượng lỗi, mô tả lỗi)
//   lien-he-gui-yeu-cau.js: kiểm tra dữ liệu, gửi lên Supabase, tải ảnh, đặt lại biểu mẫu
import { supabase, daCauHinh } from "../../../js/dung-chung/core.js";
import { khungChonSanPham, goiYChonSanPham, dienLuaChonSanPham, khoiTaoOTimSanPham, taiDanhSachSanPham } from "./lien-he-san-pham.js";
import { oChonDon, khungChonDon, goiYChonDon, oTimDon, dinhDangDon, layDonDangChon, laySanPhamDon, veLuaChonDon, khoiTaoOTimDon, taiDonDaGiao } from "./lien-he-don-hang.js";
import { khungSanPhamBaoHanh, veSanPhamBaoHanh } from "./lien-he-bao-hanh.js";
import { khoiTaoGuiYeuCau, dienSanThongTinKhach } from "./lien-he-gui-yeu-cau.js";

const LOAI_CAN_SAN_PHAM = ["product_inquiry", "technical_advice", "warranty"];
const LOAI_CAN_DON = ["technical_advice", "warranty"];

const oChonLoai = document.getElementById("cType");

let phienHienTai = null;
let danhSachSanPham = [];

// Hiện/ẩn các khung theo loại yêu cầu đang chọn
function veNguCanhYeuCau() {
  const loai = oChonLoai?.value || "product_inquiry";
  const canSanPham = LOAI_CAN_SAN_PHAM.includes(loai);
  const canDon = LOAI_CAN_DON.includes(loai);
  const donDangChon = layDonDangChon();

  if (khungChonDon) khungChonDon.style.display = canDon ? "block" : "none";
  if (khungChonSanPham) khungChonSanPham.style.display = (canSanPham && loai !== "warranty") ? "block" : "none";
  if (khungSanPhamBaoHanh) khungSanPhamBaoHanh.style.display = loai === "warranty" ? "block" : "none";

  if (!canDon && oChonDon) { oChonDon.value = ""; if (oTimDon) oTimDon.value = ""; }

  if (loai === "warranty") {
    if (!phienHienTai) {
      if (goiYChonDon) goiYChonDon.textContent = "Đăng nhập để hệ thống hiển thị đơn đã giao.";
      veSanPhamBaoHanh(null);
    } else if (!donDangChon) {
      if (goiYChonDon) goiYChonDon.textContent = "Bắt buộc chọn đơn đã giao.";
      veSanPhamBaoHanh(null);
    } else {
      if (goiYChonDon) goiYChonDon.textContent = `Đã chọn ${dinhDangDon(donDangChon)}.`;
      veSanPhamBaoHanh(donDangChon);
    }
    return;
  }

  if (loai === "technical_advice") {
    if (donDangChon) {
      const sanPhamTrongDon = laySanPhamDon(donDangChon);
      dienLuaChonSanPham(sanPhamTrongDon, sanPhamTrongDon.length ? "— Chọn sản phẩm trong đơn —" : "— Đơn không có sản phẩm —");
      if (goiYChonSanPham) goiYChonSanPham.textContent = "Đã chọn đơn: chọn sản phẩm trực tiếp trong đơn để kỹ thuật không phải tra cứu lại.";
      if (goiYChonDon) goiYChonDon.textContent = `Đã chọn ${dinhDangDon(donDangChon)}.`;
    } else {
      dienLuaChonSanPham(danhSachSanPham);
      if (goiYChonSanPham) goiYChonSanPham.textContent = "Có thể chọn sản phẩm trực tiếp; hoặc chọn đơn đã giao để lọc theo sản phẩm đã mua.";
      if (goiYChonDon) goiYChonDon.textContent = "Không bắt buộc. Chọn đơn nếu vấn đề liên quan đến sản phẩm đã mua.";
    }
    return;
  }
  if (loai === "product_inquiry") {
    dienLuaChonSanPham(danhSachSanPham);
    if (goiYChonSanPham) goiYChonSanPham.textContent = "Chọn sản phẩm để nhân viên xem đúng mã hàng và thông tin kỹ thuật.";
  }
}

// Tải dữ liệu ban đầu: lượt 1 (sản phẩm + phiên đăng nhập) chạy song song, lượt 2 (hồ sơ khách + đơn đã giao) chạy song song
async function taiLuaChonYeuCau() {
  const [duLieuSanPham, ketQuaPhien] = await Promise.all([
    taiDanhSachSanPham(),
    supabase.auth.getSession()
  ]);

  danhSachSanPham = duLieuSanPham;
  phienHienTai = ketQuaPhien?.data?.session || null;

  if (phienHienTai) {
    const [{ data: khachHang }] = await Promise.all([
      supabase.from("khach_hang").select("ho_ten, so_dien_thoai, ten_cong_ty").eq("id", phienHienTai.user.id).maybeSingle(),
      taiDonDaGiao(phienHienTai.user.id)
    ]);
    dienSanThongTinKhach(khachHang);
  }

  veLuaChonDon("");
  veNguCanhYeuCau();
}

if (daCauHinh) {
  khoiTaoOTimSanPham();
  khoiTaoOTimDon();

  oChonLoai?.addEventListener("change", veNguCanhYeuCau);
  oChonDon?.addEventListener("change", () => {
    if (oChonLoai?.value === "technical_advice" || oChonLoai?.value === "warranty") veNguCanhYeuCau();
  });

  taiLuaChonYeuCau();
  khoiTaoGuiYeuCau({ oChonLoai, veNguCanhYeuCau });
}
