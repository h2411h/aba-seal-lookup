// Trang staff/kho.html — NHẬP KHO NHANH (nhiều mã trong 1 phiếu nhập).
import { maHoaHtml } from "../../../js/dung-chung/core.js";
import { hienThongBaoNhanh } from "../../js/nhan-vien-chung.js";
import { CHUA_CO_HOA_DON, taiDuLieu, taoSoPhieuNhap } from "./kho-data.js";
import { dienOChonKho, duLieuTrang, hienThiTrang, nguCanh, nhanBanMau } from "./kho-state.js";

// ===== NHẬP KHO NHANH =====
// Nhập kho nhanh: gõ trực tiếp nhiều mã của CÙNG 1 phiếu nhập (cùng kho, cùng hóa đơn).
// Mã đã có -> chỉ ghi nhập kho (bỏ qua các cột thông số). Mã chưa có -> tự tạo sản phẩm mới từ các cột
// thông số (hãng, ĐK trong, ĐK ngoài, độ dày, vật liệu) rồi nhập kho luôn.
// Có thể dán nhiều dòng copy từ Excel vào ô "Mã" (8 cột: mã, số lượng, giá nhập, hãng, ĐK trong, ĐK ngoài, độ dày, vật liệu).
// Ghi giao dịch bằng MỘT lệnh insert; nếu lỗi thì xóa các sản phẩm mới vừa tạo để không để lại mã "trống".

const TOI_DA_DONG = 200;

// Thứ tự ô trên một dòng (cũng là thứ tự cột khi dán từ Excel)
const CAC_O = ["nk-ma", "nk-sl", "nk-gia", "nk-hang", "nk-trong", "nk-ngoai", "nk-day", "nk-vl"];

// Mẫu 1 dòng nằm trong staff/kho.html (template #mauDongNhapNhanh).
function motDong() { return document.getElementById("mauDongNhapNhanh").innerHTML; }

// Khung hộp thoại nằm trong staff/kho.html (template #mauHopNhapNhanh); ở đây điền ô chọn kho và 5 dòng đầu.
export function dungHopNhapNhanh() {
  const hop = nhanBanMau("mauHopNhapNhanh");
  dienOChonKho(hop.querySelector("#nkKho"));
  hop.querySelector("#nkBang").innerHTML = motDong() + motDong() + motDong() + motDong() + motDong();
  return hop;
}

function hienLoi(danhSach) {
  const o = document.getElementById("nkLoi");
  o.style.display = danhSach.length ? "block" : "none";
  o.innerHTML = danhSach.length ? `<b>Chưa lưu được — cần sửa:</b><br>` + danhSach.slice(0, 10).map(maHoaHtml).join("<br>") + (danhSach.length > 10 ? `<br>… và ${danhSach.length - 10} lỗi nữa` : "") : "";
}

async function luuPhieu() {
  const { supabase, staff: nhanVien } = nguCanh;
  const nut = document.getElementById("nkLuu");
  const idKho = document.getElementById("nkKho").value;
  const ghiChu = document.getElementById("nkGhiChu").value.trim();
  const dieuChinh = document.getElementById("nkLoai").value === "dieuchinh"; // điều chỉnh tăng: không cần giá, lấy giá vốn hiện tại

  // Đọc các dòng đang gõ (bỏ dòng để trống hoàn toàn)
  const dong = [...document.querySelectorAll("#nkBang tr")].map((dongBang, i) => ({
    so: i + 1,
    ma: dongBang.querySelector(".nk-ma").value.trim(),
    slText: dongBang.querySelector(".nk-sl").value.trim(),
    giaText: dongBang.querySelector(".nk-gia").value.trim(),
    hang: dongBang.querySelector(".nk-hang").value.trim(),
    trongText: dongBang.querySelector(".nk-trong").value.trim(),
    ngoaiText: dongBang.querySelector(".nk-ngoai").value.trim(),
    dayText: dongBang.querySelector(".nk-day").value.trim(),
    vatLieu: dongBang.querySelector(".nk-vl").value.trim()
  })).filter(d => d.ma || d.slText || d.giaText);

  const danhSachLoi = [];
  if (!idKho) danhSachLoi.push("Chưa chọn kho");
  if (dong.length === 0) danhSachLoi.push("Chưa nhập dòng nào");
  if (dong.length > TOI_DA_DONG) danhSachLoi.push(`Tối đa ${TOI_DA_DONG} dòng mỗi phiếu`);
  dong.forEach(d => {
    d.sl = /^\d+$/.test(d.slText) ? Number(d.slText) : 0;
    d.gia = Number(d.giaText.replace(/\D/g, "")); // "90.000", "90,000" hay "90.000 đ" đều -> 90000
    if (!d.ma) danhSachLoi.push(`Dòng ${d.so}: thiếu mã sản phẩm`);
    if (d.sl <= 0) danhSachLoi.push(`Dòng ${d.so}: số lượng phải là số nguyên lớn hơn 0`);
    if (!d.gia && !dieuChinh) danhSachLoi.push(`Dòng ${d.so}: thiếu giá nhập`);
  });
  if (danhSachLoi.length) return hienLoi(danhSachLoi);

  nut.disabled = true;
  // Đối chiếu mã sản phẩm (chỉ hỏi đúng các mã đã gõ)
  const { data: sanPham, error: loi } = await supabase.from("san_pham").select("id, ma_san_pham").in("ma_san_pham", [...new Set(dong.map(d => d.ma))]);
  if (loi) { nut.disabled = false; return hienLoi(["Không kiểm tra được mã sản phẩm: " + loi.message]); }
  const timSanPham = new Map(sanPham.map(p => [p.ma_san_pham, p.id]));

  if (dieuChinh) { // Điều chỉnh tăng chỉ dùng cho mã đã có và đã có giá vốn (giá vốn bình quân sẽ không đổi)
    dong.forEach(d => {
      const id = timSanPham.get(d.ma);
      if (!id) return danhSachLoi.push(`Dòng ${d.so}: mã "${d.ma}" chưa có trong hệ thống — hãy dùng "Nhập hàng mua" để tạo mã mới`);
      d.gia = Number(duLieuTrang.giaVon[id]);
      if (!d.gia) danhSachLoi.push(`Dòng ${d.so}: mã "${d.ma}" chưa có giá vốn — hãy dùng "Nhập hàng mua" và điền giá nhập`);
    });
    if (danhSachLoi.length) { nut.disabled = false; return hienLoi(danhSachLoi); }
  }

  // Mã chưa có -> sẽ tạo mới; dòng đầu tiên của mã đó cung cấp thông số. Bắt buộc có đủ 3 kích thước.
  const so = (t) => (t === "" || isNaN(Number(t)) ? null : Number(t));
  const maMoi = new Map();
  dong.forEach(d => {
    if (timSanPham.has(d.ma) || maMoi.has(d.ma)) return;
    const sp = { ma_san_pham: d.ma, hang_san_xuat: d.hang || null, duong_kinh_trong: so(d.trongText), duong_kinh_ngoai: so(d.ngoaiText),
      do_day: so(d.dayText), vat_lieu: d.vatLieu || null, don_vi_tinh: "Cái", so_luong_ton: 0, gia_le_vnd: 0 };
    if (sp.duong_kinh_trong == null || sp.duong_kinh_ngoai == null || sp.do_day == null)
      danhSachLoi.push(`Dòng ${d.so}: mã "${d.ma}" chưa có trong hệ thống — cần điền đủ ĐK trong, ĐK ngoài, độ dày để tạo sản phẩm mới`);
    maMoi.set(d.ma, sp);
  });
  if (danhSachLoi.length) { nut.disabled = false; return hienLoi(danhSachLoi); }

  let idMoi = [];
  if (maMoi.size) {
    const { data: tao, error: loiTao } = await supabase.from("san_pham").insert([...maMoi.values()]).select("id, ma_san_pham");
    if (loiTao) { nut.disabled = false; return hienLoi(["Không tạo được sản phẩm mới, chưa ghi gì: " + loiTao.message]); }
    tao.forEach(p => { timSanPham.set(p.ma_san_pham, p.id); idMoi.push(p.id); });
  }

  // Ghi cả phiếu 1 lần: hoặc vào hết, hoặc không vào dòng nào. Mọi dòng của phiếu dùng chung 1 số phiếu.
  const soPhieu = await taoSoPhieuNhap(supabase);
  const { error: loiGhi } = await supabase.from("giao_dich_kho").insert(dong.map(d => ({
    san_pham_id: timSanPham.get(d.ma), kho_id: idKho, loai_giao_dich: "import",
    so_luong: d.sl, don_gia_von: d.gia, so_phieu: soPhieu, ghi_chu_tham_chieu: dieuChinh ? "Điều chỉnh tăng kho — " + (ghiChu || "kiểm kê thừa") : (ghiChu || CHUA_CO_HOA_DON), nguoi_tao: nhanVien.id
  })));
  if (loiGhi) {
    if (idMoi.length) await supabase.from("san_pham").delete().in("id", idMoi); // gỡ sản phẩm vừa tạo, không để mã trống
    nut.disabled = false; return hienLoi(["Không ghi được, chưa nhập dòng nào: " + loiGhi.message]);
  }

  duLieuTrang.hienNhapNhanh = false;
  hienThongBaoNhanh(`Đã lưu phiếu ${soPhieu} — nhập kho ${dong.length} dòng` + (maMoi.size ? ` (tạo mới ${maMoi.size} sản phẩm — nhớ đặt giá bán ở bảng tồn kho)` : ""));
  taiDuLieu();
}

export function ganSuKienNhapNhanh() {
  const nutMo = document.getElementById("btnNhapNhanh");
  if (nutMo) nutMo.onclick = () => { duLieuTrang.hienNhapNhanh = true; hienThiTrang(); };

  const bang = document.getElementById("nkBang");
  if (!bang) return; // hộp đang đóng
  const themDong = () => { bang.insertAdjacentHTML("beforeend", motDong()); return bang.lastElementChild; };

  document.getElementById("nkHuy").onclick = () => { duLieuTrang.hienNhapNhanh = false; hienThiTrang(); };
  document.getElementById("nkThem").onclick = () => themDong().querySelector(".nk-ma").focus();
  document.getElementById("nkLuu").onclick = luuPhieu;
  document.getElementById("nkLoai").onchange = (e) => { // đổi nhãn ô ghi chú cho đúng loại nhập
    const laDieuChinh = e.target.value === "dieuchinh";
    document.getElementById("nkNhanGhiChu").textContent = laDieuChinh ? "Lý do điều chỉnh (không bắt buộc)" : "Số hóa đơn của nhà cung cấp (không bắt buộc)";
    document.getElementById("nkGhiChu").placeholder = laDieuChinh ? "VD: kiểm kê thừa 10 cái; hoặc phiếu PN-20261101-001 ghi thiếu" : "VD: HĐ 00123 — để trống nếu chưa có hóa đơn";
  };

  // Xóa dòng (còn 1 dòng thì chỉ làm trống)
  bang.addEventListener("click", (e) => {
    if (!e.target.classList.contains("nk-xoa")) return;
    const dongBang = e.target.closest("tr");
    if (bang.children.length === 1) dongBang.querySelectorAll("input").forEach(i => { i.value = ""; });
    else dongBang.remove();
  });

  // Enter ở ô giá = xuống dòng tiếp theo (dòng cuối thì tự thêm dòng mới)
  bang.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !e.target.classList.contains("nk-gia")) return;
    e.preventDefault();
    const dongBang = e.target.closest("tr");
    (dongBang.nextElementSibling || themDong()).querySelector(".nk-ma").focus();
  });

  // Dán nhiều dòng từ Excel vào ô mã: mỗi dòng gồm tối đa 8 cột cách nhau bằng Tab (xem CAC_O)
  bang.addEventListener("paste", (e) => {
    if (!e.target.classList.contains("nk-ma")) return;
    const chu = e.clipboardData.getData("text").trim();
    if (!/[\t\n]/.test(chu)) return; // dán 1 mã bình thường thì để trình duyệt tự xử lý
    e.preventDefault();
    let dongBang = e.target.closest("tr");
    for (const dongDan of chu.split(/\r?\n/)) {
      const cot = dongDan.split("\t");
      if (!dongBang) dongBang = themDong();
      CAC_O.forEach((lop, i) => { dongBang.querySelector("." + lop).value = (cot[i] ?? "").trim(); });
      dongBang = dongBang.nextElementSibling;
    }
  });
}
