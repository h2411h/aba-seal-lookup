// Trang staff/dashboard.html.
import { batBuocNhanVien, hienThiThanhBenNhanVien, layHuyHieuThanhBen, ganDangXuat, nhanVaiTro, batDongBoThoiGianThuc } from "../../js/nhan-vien-chung.js";
import { dinhDangTien, maHoaHtml } from "../../../js/dung-chung/core.js";
import { CAC_TRANG_THAI, NHAN_TRANG_THAI_DON } from "../../../js/dung-chung/nghiep-vu-don.js";
import { NGUONG_SAP_HET, laHetHang, laSapHet } from "../../../js/dung-chung/gio-hang.js";

const phanTuGoc = document.getElementById("root");
let nguCanh = null;
let huyHieu = {};
let chiSo = {};
let donGanDay = [];
let hangSapHet = [];

async function taiBangDieuKhien() {
  const { supabase, staff: nhanVien } = nguCanh;
  const dauHomNay = new Date(); dauHomNay.setHours(0,0,0,0);
  const dauThang = new Date(); dauThang.setDate(1); dauThang.setHours(0,0,0,0);

  const cacViecCanLam = {};
  if (['sales','admin'].includes(nhanVien.vai_tro)) {
    cacViecCanLam.todayOrders = supabase.from("don_hang").select("tong_tien, ngay_tao, trang_thai").gte("ngay_tao", dauHomNay.toISOString());
    cacViecCanLam.monthOrders = supabase.from("don_hang").select("tong_tien").gte("ngay_tao", dauThang.toISOString()).neq("trang_thai", "cancelled");
    cacViecCanLam.pendingOrders = supabase.from("don_hang").select("id", { count: "exact", head: true }).eq("trang_thai", "pending");
    cacViecCanLam.newQuotes = supabase.from("yeu_cau_bao_gia").select("id", { count: "exact", head: true }).eq("trang_thai", "new");
    cacViecCanLam.recent = supabase.from("don_hang").select("*, khach_hang(ho_ten)").order("ngay_tao", { ascending: false }).limit(6);
    const d7 = new Date(); d7.setDate(d7.getDate() - 6); d7.setHours(0,0,0,0);
    cacViecCanLam.last7days = supabase.from("don_hang").select("tong_tien, trang_thai, ngay_tao").gte("ngay_tao", d7.toISOString());
  }
  if (["warehouse","admin"].includes(nhanVien.vai_tro)) cacViecCanLam.lowStock = supabase.from("ton_kho").select("so_luong, san_pham(ma_san_pham), kho(ten)").lt("so_luong", NGUONG_SAP_HET).order("so_luong").limit(8);
  if (nhanVien.vai_tro === 'admin') cacViecCanLam.pendingSignups = supabase.from("yeu_cau_dang_ky_nhan_vien").select("id", { count: "exact", head: true }).eq("trang_thai", "pending");
  if (nhanVien.vai_tro === 'admin') {
    cacViecCanLam.totalProducts = supabase.from("san_pham").select("id", { count: "exact", head: true }).eq("dang_hoat_dong", true);
  }
  if (nhanVien.vai_tro === 'warehouse') {
    cacViecCanLam.stockOverview = supabase.from("san_pham").select("id, ma_san_pham, hang_san_xuat, so_luong_ton").eq("dang_hoat_dong", true).order("so_luong_ton", { ascending: true });
    cacViecCanLam.recentImports = supabase.from("giao_dich_kho").select("so_phieu, so_luong, ngay_tao, san_pham(ma_san_pham)").eq("loai_giao_dich", "import").order("ngay_tao", { ascending: false }).limit(5);
  }

  const cacKhoa = Object.keys(cacViecCanLam);
  const cacKetQua = await Promise.all(Object.values(cacViecCanLam));
  const theoKhoa = {}; cacKhoa.forEach((k, i) => theoKhoa[k] = cacKetQua[i]);

  chiSo.todayOrdersCount = theoKhoa.todayOrders?.data?.length ?? null;
  chiSo.todayRevenue = (theoKhoa.todayOrders?.data || []).reduce((s, o) => s + Number(o.tong_tien || 0), 0);
  chiSo.monthRevenue = (theoKhoa.monthOrders?.data || []).reduce((s, o) => s + Number(o.tong_tien || 0), 0);
  chiSo.pendingOrders = theoKhoa.pendingOrders?.count ?? null;
  chiSo.newQuotes = theoKhoa.newQuotes?.count ?? null;
  chiSo.pendingSignups = theoKhoa.pendingSignups?.count ?? null;
  chiSo.totalProducts = theoKhoa.totalProducts?.count ?? null;
  donGanDay = theoKhoa.recent?.data || [];
  hangSapHet = theoKhoa.lowStock?.data || [];
  chiSo.phieuNhapGanDay = theoKhoa.recentImports?.data || [];

  const cacDongTonKho = theoKhoa.stockOverview?.data || [];
  chiSo.totalSKU = cacDongTonKho.length;
  chiSo.totalUnits = cacDongTonKho.reduce((s, p) => s + (p.so_luong_ton || 0), 0);
  chiSo.zeroStockItems = cacDongTonKho.filter(p => laHetHang(p.so_luong_ton));
  chiSo.lowStockItems = cacDongTonKho.filter(p => laSapHet(p.so_luong_ton));
  chiSo.healthyPct = chiSo.totalSKU > 0 ? Math.round((chiSo.totalSKU - chiSo.zeroStockItems.length - chiSo.lowStockItems.length) / chiSo.totalSKU * 100) : 100;

  // Dữ liệu cho biểu đồ: phân bố trạng thái đơn hàng (7 ngày) + doanh thu theo ngày (7 ngày)
  const bayNgayQua = theoKhoa.last7days?.data || [];
  const demTrangThai = { pending:0, confirmed:0, shipped:0, partially_delivered:0, delivery_failed:0, completed:0, cancelled:0 };
  bayNgayQua.forEach(o => { if (demTrangThai[o.trang_thai] != null) demTrangThai[o.trang_thai]++; });
  chiSo.statusChart = demTrangThai;

  const nhanNgay = [], doanhThuNgay = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0,0,0,0);
    const tiepTheo = new Date(d); tiepTheo.setDate(tiepTheo.getDate() + 1);
    nhanNgay.push(d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }));
    const tongCong = bayNgayQua.filter(o => { const t = new Date(o.ngay_tao); return t >= d && t < tiepTheo && o.trang_thai !== 'cancelled'; })
      .reduce((s, o) => s + Number(o.tong_tien || 0), 0);
    doanhThuNgay.push(tongCong);
  }
  chiSo.dayLabels = nhanNgay; chiSo.dayRevenue = doanhThuNgay;

  hienThiTrang();
}

function hienThiTrang() {
  const { staff: nhanVien } = nguCanh;
  const laKinhDoanh = ['sales','admin'].includes(nhanVien.vai_tro);
  const laThuKho = nhanVien.vai_tro === 'warehouse';
  const laKhoQuyen = ['warehouse','admin'].includes(nhanVien.vai_tro); // Kinh doanh KHÔNG thấy Kho/Hạn lưu kho

  const cacTheChiSo = [];
  if (laKinhDoanh) {
    cacTheChiSo.push(`<div class="kpi-card"><span class="kpi-icon">🛒</span><div class="kpi-value">${chiSo.todayOrdersCount ?? '—'}</div><div class="kpi-label">Đơn đặt hôm nay</div></div>`);
    cacTheChiSo.push(`<div class="kpi-card"><span class="kpi-icon">💰</span><div class="kpi-value">${dinhDangTien(chiSo.todayRevenue)}</div><div class="kpi-label">Doanh thu hôm nay</div></div>`);
    cacTheChiSo.push(`<div class="kpi-card"><span class="kpi-icon">📈</span><div class="kpi-value">${dinhDangTien(chiSo.monthRevenue)}</div><div class="kpi-label">Doanh thu tháng này</div></div>`);
    cacTheChiSo.push(`<div class="kpi-card ${chiSo.pendingOrders>0?'alert':''}"><span class="kpi-icon">⏳</span><div class="kpi-value">${chiSo.pendingOrders ?? '—'}</div><div class="kpi-label">Đơn chờ xác nhận</div></div>`);
    cacTheChiSo.push(`<div class="kpi-card ${chiSo.newQuotes>0?'alert':''}"><span class="kpi-icon">📋</span><div class="kpi-value">${chiSo.newQuotes ?? '—'}</div><div class="kpi-label">Yêu cầu khách hàng mới</div></div>`);
  }
  if (nhanVien.vai_tro === 'admin') {
    cacTheChiSo.push(`<div class="kpi-card ${chiSo.pendingSignups>0?'alert':''}"><span class="kpi-icon">🔐</span><div class="kpi-value">${chiSo.pendingSignups ?? '—'}</div><div class="kpi-label">Yêu cầu duyệt nhân viên</div></div>`);
  }
  if (nhanVien.vai_tro === 'admin') {
    cacTheChiSo.push(`<div class="kpi-card"><span class="kpi-icon">🏷️</span><div class="kpi-value">${chiSo.totalProducts ?? '—'}</div><div class="kpi-label">Sản phẩm đang bán</div></div>`);
  }
  if (laKhoQuyen) cacTheChiSo.push(`<div class="kpi-card ${hangSapHet.length>0?'alert':''}"><span class="kpi-icon">📦</span><div class="kpi-value">${hangSapHet.length}</div><div class="kpi-label">Dòng tồn kho sắp hết (&lt;${NGUONG_SAP_HET})</div></div>`);

  document.getElementById("staffSidebar").innerHTML = hienThiThanhBenNhanVien(nhanVien, nguCanh.session, 'dashboard.html', huyHieu);
  if (laThuKho) { // Thủ kho có giao diện riêng, gọn hơn (xem hienThiTrangThuKho bên dưới)
    document.getElementById("noiDungTrang").innerHTML = hienThiTrangThuKho();
    document.getElementById("khuVucModal").innerHTML = "";
    ganDangXuat(nguCanh.supabase);
    return;
  }
  document.getElementById("noiDungTrang").innerHTML = `
  <div class="toolbar"><h1 class="page-title" style="margin:0">Chào ${maHoaHtml(nhanVien.ho_ten) || maHoaHtml(nguCanh.session.user.email).split('@')[0]} 👋</h1></div>
  <p style="color:var(--steel);font-size:13px;margin:-10px 0 20px">Vai trò: <b>${nhanVaiTro(nhanVien.vai_tro)}</b> · Tổng quan hoạt động hôm nay</p>

  ${cacTheChiSo.length ? `<div class="kpi-grid">${cacTheChiSo.join("")}</div>` : ''}

  ${laKinhDoanh ? `
  <div class="dash-cols" style="margin-bottom:20px">
    <div class="dash-panel">
      <h3>📊 Doanh thu 7 ngày gần nhất</h3>
      <div class="chart-box"><canvas id="chartRevenue"></canvas></div>
    </div>
    <div class="dash-panel">
      <h3>🥯 Tỉ lệ trạng thái đơn hàng (7 ngày)</h3>
      <div class="chart-box"><canvas id="chartStatus"></canvas></div>
    </div>
  </div>` : ''}

  ${laKinhDoanh ? `
  <div class="dash-cols">
    <div class="dash-panel">
      <h3>🛒 Đơn hàng gần đây</h3>
      ${donGanDay.length ? donGanDay.map(o => `
        <div class="mini-row">
          <span>${maHoaHtml(o.khach_hang?.ho_ten) || '(chưa rõ tên)'} — ${dinhDangTien(o.tong_tien)}</span>
          <span class="badge ${o.trang_thai === 'delivery_failed' ? 'cancelled' : o.trang_thai}">${NHAN_TRANG_THAI_DON[o.trang_thai] || o.trang_thai}</span>
        </div>`).join("") : `<p style="color:var(--steel);font-size:12.5px">Chưa có đơn hàng nào.</p>`}
      ${donGanDay.length ? `<a href="don-hang.html" class="btn ghost small" style="margin-top:12px;display:inline-block">Xem tất cả đơn hàng →</a>` : ''}
    </div>

    ${laKhoQuyen ? `    <div class="dash-panel">
      <h3>📦 Tồn kho sắp hết</h3>
      ${hangSapHet.length ? hangSapHet.map(s => `
        <div class="mini-row">
          <span>${maHoaHtml(s.san_pham?.ma_san_pham) || '—'} <span style="color:var(--steel)">(${maHoaHtml(s.kho?.ten) || '—'})</span></span>
          <b style="color:#c0392b">${s.so_luong}</b>
        </div>`).join("") : `<p style="color:var(--steel);font-size:12.5px">Không có dòng nào dưới ngưỡng cảnh báo. 👍</p>`}
      <a href="kho.html" class="btn ghost small" style="margin-top:12px;display:inline-block">Xem trang Kho hàng →</a>
    </div>` : ''}
  </div>` : ''}
  `;
  document.getElementById("khuVucModal").innerHTML = "";
  ganDangXuat(nguCanh.supabase);
  hienThiBieuDo();
}

// ===== TRANG CHỦ THỦ KHO =====
// Chỉ 3 khối, đọc từ trên xuống: (1) tình trạng tồn kho, (2) mã cần nhập, (3) phiếu nhập gần đây.
// Việc điều hướng khác (kho, hạn lưu kho...) đã có sẵn ở thanh bên nên không lặp lại ở đây.
function hienThiTrangThuKho() {
  const { staff: nhanVien, session: phien } = nguCanh;
  const ten = nhanVien.ho_ten || phien.user.email.split('@')[0];
  const homNay = new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
  const canNhap = [...chiSo.zeroStockItems, ...chiSo.lowStockItems].slice(0, 8);
  return `
  <div class="tk-dau">
    <h1 class="page-title" style="margin:0">Chào ${maHoaHtml(ten)}</h1>
    <span class="tk-ngay">${homNay}</span>
  </div>
  ${hienThiTinhTrangTon()}
  <div class="tk-hai-cot">
    ${hienThiMaCanNhap(canNhap)}
    ${hienThiPhieuNhapGanDay()}
  </div>`;
}

// Thanh ngang chia tất cả mã sản phẩm làm 3 nhóm: đủ hàng / sắp hết / hết hàng
function hienThiTinhTrangTon() {
  const het = chiSo.zeroStockItems.length, sap = chiSo.lowStockItems.length;
  const du = chiSo.totalSKU - het - sap;
  const doan = (n, lop) => n > 0 ? `<span class="tk-doan ${lop}" style="flex-grow:${n}"></span>` : "";
  return `
  <section class="tk-khoi tk-ton">
    <div class="tk-ton-so">
      <b>${chiSo.totalUnits.toLocaleString("vi-VN")}</b>
      <span>sản phẩm đang trong kho, thuộc ${chiSo.totalSKU} mã</span>
    </div>
    <div class="tk-thanh">${doan(du, "du")}${doan(sap, "sap")}${doan(het, "het")}</div>
    <div class="tk-chu-thich">
      <span><i class="du"></i><b>${du}</b> mã đủ hàng (từ ${NGUONG_SAP_HET} trở lên)</span>
      <span><i class="sap"></i><b>${sap}</b> mã sắp hết (dưới ${NGUONG_SAP_HET})</span>
      <span><i class="het"></i><b>${het}</b> mã hết hàng</span>
    </div>
  </section>`;
}

function hienThiMaCanNhap(ds) {
  return `
  <section class="tk-khoi">
    <h2>Mã cần nhập thêm</h2>
    ${ds.length === 0 ? `<p class="tk-trong">Chưa có mã nào cần nhập, kho đang đủ hàng.</p>` : ds.map(p => {
      const het = (p.so_luong_ton || 0) <= 0;
      const phanTram = Math.min(100, Math.round((p.so_luong_ton || 0) / NGUONG_SAP_HET * 100));
      return `
    <div class="tk-dong">
      <div class="tk-ma"><b>${maHoaHtml(p.ma_san_pham)}</b><small>${maHoaHtml(p.hang_san_xuat || "")}</small></div>
      <div class="tk-muc">
        <div class="tk-ong"><span class="${het ? "het" : "sap"}" style="width:${het ? 100 : phanTram}%"></span></div>
        <small class="${het ? "het" : ""}">${het ? "Hết hàng" : `Còn ${p.so_luong_ton}`}</small>
      </div>
      <a class="btn small" href="kho.html">Nhập hàng</a>
    </div>`;
    }).join("")}
  </section>`;
}

function hienThiPhieuNhapGanDay() {
  const ds = chiSo.phieuNhapGanDay;
  return `
  <section class="tk-khoi">
    <h2>Phiếu nhập gần đây</h2>
    ${ds.length === 0 ? `<p class="tk-trong">Chưa có phiếu nhập nào.</p>` : ds.map(t => `
    <div class="tk-dong">
      <div class="tk-ma"><b>${maHoaHtml(t.san_pham?.ma_san_pham || "—")}</b><small>${t.so_phieu ? maHoaHtml(t.so_phieu) : "Phiếu cũ"}</small></div>
      <div class="tk-sl">+${t.so_luong}</div>
      <small class="tk-gio">${new Date(t.ngay_tao).toLocaleDateString("vi-VN")}</small>
    </div>`).join("")}
    <a href="kho.html" class="tk-xem-them">Xem lịch sử ở trang Kho hàng</a>
  </section>`;
}

let bieuDoDoanhThu = null, bieuDoTrangThai = null;
function hienThiBieuDo() {
  if (typeof Chart === "undefined") return;
  const laKinhDoanh = ['sales','admin'].includes(nguCanh.staff.vai_tro);
  if (!laKinhDoanh) return;

  if (bieuDoDoanhThu) bieuDoDoanhThu.destroy();
  if (bieuDoTrangThai) bieuDoTrangThai.destroy();

  const oDoanhThu = document.getElementById("chartRevenue");
  if (oDoanhThu) {
    bieuDoDoanhThu = new Chart(oDoanhThu, {
      type: "bar",
      data: { labels: chiSo.dayLabels, datasets: [{ label: "Doanh thu", data: chiSo.dayRevenue, backgroundColor: "#e2810f", borderRadius: 5 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { ticks: { callback: v => (v/1000)+'k' } } } }
    });
  }

  const oTrangThai = document.getElementById("chartStatus");
  if (oTrangThai) {
    const bieuDoTrangThaiDon = chiSo.statusChart || {};
    const cacNhan = CAC_TRANG_THAI.map(k => NHAN_TRANG_THAI_DON[k]);
    const duLieu = CAC_TRANG_THAI.map(k => bieuDoTrangThaiDon[k] || 0);
    const tong = duLieu.reduce((a,b)=>a+b,0);
    bieuDoTrangThai = new Chart(oTrangThai, {
      type: "doughnut",
      data: { labels: cacNhan, datasets: [{ data: duLieu, backgroundColor: ['#f0ad4e','#2b5f8a','#5bc0de','#e67e22','#95a5a6','#2ecc71','#e74c3c'] }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '58%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10.5 } } },
        tooltip: { callbacks: { label: (c) => `${c.label}: ${c.raw} (${tong?Math.round(c.raw/tong*100):0}%)` } } } }
    });
  }
}

(async () => {
  nguCanh = await batBuocNhanVien(phanTuGoc, { activePage: "dashboard.html" });
  if (!nguCanh) return;
  huyHieu = await layHuyHieuThanhBen(nguCanh.supabase, nguCanh.staff);
  await taiBangDieuKhien();
  batDongBoThoiGianThuc(nguCanh, huyHieu, { trang: "dashboard.html", bang: ["don_hang", "ton_kho", "giao_dich_kho", "yeu_cau_bao_gia", "yeu_cau_dang_ky_nhan_vien"], lamMoi: taiBangDieuKhien });
})();
