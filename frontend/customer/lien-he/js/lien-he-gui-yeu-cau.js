// Trang lien-he.html — gửi yêu cầu: kiểm tra dữ liệu, chặn gửi liên tục, gọi RPC / insert Supabase, tải ảnh, đặt lại biểu mẫu.
import { supabase, hienThongBaoNhanh, taiNhieuAnhLen, xoaAnhDaTai } from "../../../js/dung-chung/core.js";
import { oChonSanPham } from "./lien-he-san-pham.js";
import { oChonDon, oTimDon, layDonDangChon, timDonTheoId, laySanPhamDon, veLuaChonDon } from "./lien-he-don-hang.js";
import { oSanPhamBaoHanh, thuThapSanPhamBaoHanh } from "./lien-he-bao-hanh.js";

const CAC_LOAI_YEU_CAU = ["product_inquiry", "technical_advice", "warranty", "complaint"];
const KHOA_LAN_GUI_CUOI = "aba_last_quote_submit";

const oTen = document.getElementById("cName");
const oSoDienThoai = document.getElementById("cPhone");
const oCongTy = document.getElementById("cCompany");
const oGhiChu = document.getElementById("cNote");
const oAnh = document.getElementById("cImages");
const nutGui = document.getElementById("cSubmit");
const nhanNutGuiGoc = nutGui?.textContent || "Gửi yêu cầu";

// Khách đã đăng nhập: điền sẵn họ tên / số điện thoại / công ty (chỉ điền ô đang trống)
export function dienSanThongTinKhach(khachHang) {
  if (!khachHang) return;
  if (khachHang.ho_ten && oTen && !oTen.value) oTen.value = khachHang.ho_ten;
  if (khachHang.so_dien_thoai && oSoDienThoai && !oSoDienThoai.value) oSoDienThoai.value = khachHang.so_dien_thoai;
  if (khachHang.ten_cong_ty && oCongTy && !oCongTy.value) oCongTy.value = khachHang.ten_cong_ty;
}

// ===== ĐỌC BIỂU MẪU =====
function docBieuMau(oChonLoai) {
  return {
    ten: oTen?.value.trim(),
    so_dien_thoai: oSoDienThoai?.value.trim(),
    congTy: oCongTy?.value.trim(),
    loai_yeu_cau: oChonLoai?.value,
    product_id: oChonSanPham?.value || "",
    order_id: oChonDon?.value || "",
    ghi_chu: oGhiChu?.value.trim(),
    donDangChon: layDonDangChon()
  };
}

// ===== KIỂM TRA DỮ LIỆU (giữ đúng thứ tự: lỗi nào hiện trước phụ thuộc thứ tự này) =====
// 1) loại yêu cầu, họ tên + SĐT, chống gửi liên tục 60 giây
function kiemTraBanDau({ ten, so_dien_thoai, loai_yeu_cau }) {
  if (!CAC_LOAI_YEU_CAU.includes(loai_yeu_cau)) {
    hienThongBaoNhanh("Loại yêu cầu không hợp lệ.");
    return false;
  }
  if (!ten || !so_dien_thoai) {
    hienThongBaoNhanh("Vui lòng nhập họ tên và số điện thoại.");
    return false;
  }
  const lanGuiCuoi = Number(localStorage.getItem(KHOA_LAN_GUI_CUOI) || 0);
  if (Date.now() - lanGuiCuoi < 60000) {
    hienThongBaoNhanh("Bạn vừa gửi yêu cầu này rồi, vui lòng đợi ít phút rồi thử lại.");
    return false;
  }
  return true;
}

// 2) Bảo hành/Đổi trả: cần đăng nhập + đơn, ít nhất 1 sản phẩm, số lượng lỗi hợp lệ, có mô tả lỗi.
//    Trả về danh sách sản phẩm bảo hành ([] nếu không phải bảo hành), hoặc null nếu không hợp lệ.
function kiemTraBaoHanh({ loai_yeu_cau, order_id, donDangChon }, phien) {
  if (loai_yeu_cau !== "warranty") return [];
  if (!phien || !order_id || !donDangChon) {
    hienThongBaoNhanh("Bảo hành/Đổi trả cần đăng nhập và chọn đơn đã giao.");
    return null;
  }
  const warranty_products = thuThapSanPhamBaoHanh(donDangChon);
  if (!warranty_products.length) {
    hienThongBaoNhanh("Hãy chọn ít nhất một sản phẩm cần bảo hành/đổi trả.");
    return null;
  }
  const khongHopLe = warranty_products.find(x => x.quantity_issue < 1 || x.quantity_issue > x.quantity_ordered || !x.issue_description);
  if (khongHopLe) {
    hienThongBaoNhanh("Mỗi sản phẩm đã chọn phải có số lượng lỗi hợp lệ và mô tả lỗi.");
    return null;
  }
  return warranty_products;
}

// 3) Tư vấn kỹ thuật: phải chọn sản phẩm hoặc đơn; nếu chọn cả hai thì sản phẩm phải thuộc đơn
function kiemTraTuVanKyThuat({ loai_yeu_cau, product_id, order_id }) {
  if (loai_yeu_cau === "technical_advice" && !product_id && !order_id) {
    hienThongBaoNhanh("Tư vấn kỹ thuật: hãy chọn sản phẩm hoặc đơn đã giao.");
    return false;
  }
  if (loai_yeu_cau === "technical_advice" && order_id && product_id) {
    const thuoc = laySanPhamDon(timDonTheoId(order_id)).some(p => String(p.id) === String(product_id));
    if (!thuoc) {
      hienThongBaoNhanh("Sản phẩm đã chọn không nằm trong đơn đã chọn.");
      return false;
    }
  }
  return true;
}

// 4) nội dung yêu cầu + quyền gửi (khách vãng lai chỉ được "Hỏi sản phẩm")
function kiemTraNoiDungVaQuyenGui({ ghi_chu, loai_yeu_cau }, phien) {
  if (!ghi_chu) {
    hienThongBaoNhanh("Vui lòng nhập nội dung yêu cầu.");
    return false;
  }
  if (!phien && loai_yeu_cau !== "product_inquiry") {
    hienThongBaoNhanh("Vui lòng đăng nhập để gửi loại yêu cầu này (khách vãng lai chỉ gửi được \"Hỏi sản phẩm\").");
    return false;
  }
  return true;
}

// ===== GỬI LÊN SUPABASE (trả về lỗi nếu có, null nếu thành công) =====
// Khách đã đăng nhập: tạo yêu cầu + tin nhắn đầu tiên qua RPC (RLS không cho insert trực tiếp), rồi tải ảnh.
async function guiYeuCauDaDangNhap(phien, { ten, so_dien_thoai, congTy, loai_yeu_cau, ghi_chu }, du_lieu_loai, cacTep) {
  const { data: maYeuCau, error: loiRpc } = await supabase.rpc("tao_yeu_cau_ho_tro", {
    p_loai: loai_yeu_cau,
    p_noi_dung: ghi_chu,
    p_du_lieu: du_lieu_loai,
    p_ten: ten,
    p_sdt: so_dien_thoai,
    p_cong_ty: congTy || null
  });

  if (!loiRpc && cacTep.length) {
    let cacAnh = [];
    try {
      // taiNhieuAnhLen (core.js): ảnh nào lỗi thì các ảnh đã tải trong lần này bị xóa.
      cacAnh = await taiNhieuAnhLen(supabase, maYeuCau, "customer", cacTep);
      const { error: loiTinNhan } = await supabase.from("tin_nhan_ho_tro").insert({
        yeu_cau_id: maYeuCau, loai_nguoi_gui: "customer", nguoi_gui_id: phien.user.id,
        noi_dung: "Đã gửi ảnh đính kèm.", tep_dinh_kem: cacAnh
      });
      if (loiTinNhan) throw loiTinNhan;
    } catch (loiTaiLen) {
      await xoaAnhDaTai(supabase, cacAnh);   // lưu tin nhắn lỗi thì ảnh đã tải lên không còn ai dùng
      hienThongBaoNhanh("Đã gửi yêu cầu, nhưng ảnh chưa tải lên: " + (loiTaiLen.message || loiTaiLen));
    }
  }
  return loiRpc;
}

// Khách vãng lai: chỉ được gửi "Hỏi sản phẩm"; không .select() vì khách chưa đăng nhập không có quyền đọc lại dòng vừa tạo
async function guiYeuCauKhachVangLai({ ten, so_dien_thoai, congTy, loai_yeu_cau, ghi_chu }, du_lieu_loai, cacTep) {
  const { error: loiKhach } = await supabase.from("yeu_cau_bao_gia").insert({
    ten_khach_hang: ten,
    sdt_khach_hang: so_dien_thoai,
    ten_cong_ty: congTy || null,
    ghi_chu,
    khach_hang_id: null,
    loai_yeu_cau,
    du_lieu_loai
  });
  if (!loiKhach && cacTep.length) hienThongBaoNhanh("Ảnh đính kèm chỉ gửi được khi đăng nhập. Yêu cầu của bạn vẫn đã được gửi.");
  return loiKhach;
}

// ===== SAU KHI GỬI THÀNH CÔNG: ghi nhớ lần gửi + đặt lại biểu mẫu =====
function datLaiBieuMau(oChonLoai, veNguCanhYeuCau) {
  localStorage.setItem(KHOA_LAN_GUI_CUOI, String(Date.now()));
  oTen.value = "";
  oSoDienThoai.value = "";
  oCongTy.value = "";
  oGhiChu.value = "";
  if (oAnh) oAnh.value = "";
  if (oChonSanPham) oChonSanPham.value = "";
  if (oChonDon) oChonDon.value = "";
  if (oTimDon) { oTimDon.value = ""; veLuaChonDon(""); }
  if (oSanPhamBaoHanh) oSanPhamBaoHanh.innerHTML = "";
  if (oChonLoai) oChonLoai.value = "product_inquiry";
  veNguCanhYeuCau();
}

// oChonLoai và veNguCanhYeuCau do lien-he.js truyền vào (module này không import ngược về lien-he.js)
export function khoiTaoGuiYeuCau({ oChonLoai, veNguCanhYeuCau }) {
  nutGui.onclick = async () => {
    if (nutGui.disabled) return;

    const bieuMau = docBieuMau(oChonLoai);
    const { product_id, order_id } = bieuMau;

    if (!kiemTraBanDau(bieuMau)) return;

    const { data: { session: phien } } = await supabase.auth.getSession();

    const warranty_products = kiemTraBaoHanh(bieuMau, phien);
    if (!warranty_products) return;
    if (!kiemTraTuVanKyThuat(bieuMau)) return;
    if (!kiemTraNoiDungVaQuyenGui(bieuMau, phien)) return;

    nutGui.disabled = true;
    nutGui.textContent = "Đang gửi...";

    const du_lieu_loai = {
      product_id: product_id || null,
      order_id: order_id || null,
      products: warranty_products,
    };
    const cacTep = oAnh?.files || [];

    const loi = phien
      ? await guiYeuCauDaDangNhap(phien, bieuMau, du_lieu_loai, cacTep)
      : await guiYeuCauKhachVangLai(bieuMau, du_lieu_loai, cacTep);

    if (loi) {
      hienThongBaoNhanh("Lỗi: " + loi.message);
      nutGui.disabled = false;
      nutGui.textContent = nhanNutGuiGoc;
      return;
    }

    datLaiBieuMau(oChonLoai, veNguCanhYeuCau);

    nutGui.textContent = "✓ Đã gửi";
    hienThongBaoNhanh("Đã gửi yêu cầu! Chúng tôi sẽ liên hệ sớm.");
    setTimeout(() => {
      nutGui.disabled = false;
      nutGui.textContent = nhanNutGuiGoc;
    }, 5000);
  };
}
