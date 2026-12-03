// Supabase GIẢ trong bộ nhớ cho trang staff/bao-gia.html — chỉ để kiểm thử, không có kết nối mạng nào.
(function () {
  const FIXED = new Date("2026-12-01T09:30:00+07:00").getTime();
  const RealDate = Date;
  class FixedDate extends RealDate { constructor(...a) { if (a.length === 0) super(FIXED); else super(...a); } }
  FixedDate.now = () => FIXED;
  window.Date = FixedDate;
  let hat = 12345; Math.random = () => { hat = (hat * 16807) % 2147483647; return hat / 2147483647; };   // ngẫu nhiên có hạt giống: tên tệp ảnh giống nhau ở 2 lần chạy

  // Thông báo nổi (core.js) tự xóa sau 3000ms. Giữ chúng tới lần chụp kế tiếp để kết quả không phụ thuộc đồng hồ thật.
  const henGioGoc = window.setTimeout.bind(window); window.__hanThongBao = [];
  window.setTimeout = (fn, ms, ...a) => (ms === 3000 && typeof fn === "function") ? (window.__hanThongBao.push(fn), 0) : henGioGoc(fn, ms, ...a);
  const gioi = (v) => JSON.stringify(v);
  const sp = (i, ma, hang, gia, ton) => ({ id: "p" + i, ma_san_pham: ma, hang_san_xuat: hang, gia_le_vnd: gia, so_luong_ton: ton, dang_hoat_dong: true });
  const sanPham = [sp(1, "NOK-AB101", "NOK", 50000, 12), sp(2, "SKF-<b>X2</b>", "SKF", 80000, 0), sp(3, "TRE-C303", "Trelleborg", 120000, 7), sp(4, "PAR-D404", null, 15000, 3)];
  const khach = [{ id: "c1", ma_khach_hang: "KH0001" }, { id: "c2", ma_khach_hang: "KH00012" }];
  const nv = [
    { id: "u1", ho_ten: "Nhân viên KD", email: "kd@aba.vn", vai_tro: window.__VAI_TRO || "sales" },
    { id: "u2", ho_ten: "Quản trị <A>", email: "ad@aba.vn", vai_tro: "admin" },
    { id: "u3", ho_ten: "Thủ kho", email: "kho@aba.vn", vai_tro: "warehouse" },
    { id: "u4", ho_ten: "Kinh doanh B", email: "b@aba.vn", vai_tro: "sales" }];
  const tt = (i) => ({ id: sanPham[i].id, ma_san_pham: sanPham[i].ma_san_pham, hang_san_xuat: sanPham[i].hang_san_xuat });
  const don = [
    { id: "d1aaaaaa-1", ma_don: "MD01", khach_hang_id: "c1", ngay_tao: "2026-11-20T03:00:00Z", trang_thai: "completed", tong_tien: 450000, khach_hang: { ho_ten: "Khách Một", so_dien_thoai: "0900000001" },
      chi_tiet_don_hang: [{ id: "i1", so_luong: 5, don_gia: 50000, san_pham: tt(0) }, { id: "i2", so_luong: 2, don_gia: 80000, san_pham: tt(1) }, { id: "i3", so_luong: 1, don_gia: 120000, san_pham: tt(2) }] },
    { id: "d2bbbbbb-2", ma_don: null, khach_hang_id: "c2", ngay_tao: "2026-11-25T03:00:00Z", trang_thai: "partially_delivered", tong_tien: 90000, khach_hang: { ho_ten: "Khách <Hai>", so_dien_thoai: "0900000002" },
      chi_tiet_don_hang: [{ id: "i4", so_luong: 3, don_gia: 30000, san_pham: tt(3) }] },
    { id: "d3cccccc-3", ma_don: "MD03", khach_hang_id: "c1", ngay_tao: "2026-11-01T03:00:00Z", trang_thai: "pending", tong_tien: 1, khach_hang: { ho_ten: "Khách Một", so_dien_thoai: "0900000001" }, chi_tiet_don_hang: [] }];
  const yc = (id, ngay, o) => ({ id, ngay_tao: ngay, khach_hang_id: null, ten_khach_hang: "Khách " + id, sdt_khach_hang: "09" + id.slice(1).padStart(8, "0"), email_khach_hang: null, ten_cong_ty: null, ghi_chu: "Nội dung " + id,
    loai_yeu_cau: "product_inquiry", trang_thai: "new", nguoi_xu_ly: null, du_lieu_loai: {}, ket_qua_xu_ly: null, ngay_xu_ly_xong: null, tin_nhan_cuoi_boi: null, tin_nhan_cuoi_luc: null, nhan_vien_doc_luc: null, ...o });
  const yeuCau = [
    yc("y1", "2026-11-30T08:00:00Z", { khach_hang_id: "c1", ten_cong_ty: "Công ty <ABC>", email_khach_hang: "a@b.vn", du_lieu_loai: { product_id: "p1", reply_content: "đã tư vấn" } }),
    yc("y2", "2026-11-29T08:00:00Z", { loai_yeu_cau: "technical_advice", trang_thai: "processing", nguoi_xu_ly: "u1", du_lieu_loai: { order_id: "d1aaaaaa-1", product_id: "p3" } }),
    yc("y3", "2026-11-28T08:00:00Z", { loai_yeu_cau: "warranty", trang_thai: "processing", nguoi_xu_ly: "u2", khach_hang_id: "c2" }),
    yc("y4", "2026-11-27T08:00:00Z", { loai_yeu_cau: "warranty", trang_thai: "processing", nguoi_xu_ly: "u1", du_lieu_loai: { order_id: "d1aaaaaa-1", products: [{ order_item_id: "i2", product_id: "p2", quantity_issue: 2, issue_description: "rò dầu" }] } }),
    yc("y5", "2026-11-26T08:00:00Z", { loai_yeu_cau: "complaint", ghi_chu: "x".repeat(90), du_lieu_loai: { reply_content: "<i>xin lỗi</i>" } }),
    yc("y6", "2026-11-25T08:00:00Z", { loai_yeu_cau: "warranty", trang_thai: "resolved", nguoi_xu_ly: "u4", ket_qua_xu_ly: "Đã đổi mới", ngay_xu_ly_xong: "2026-11-26T08:00:00Z", du_lieu_loai: { order_id: "d1aaaaaa-1", products: [{ order_item_id: "i1", product_id: "p1", quantity_issue: 1, issue_description: "nứt <lỗi>" }], reply_content: "đổi 1" } }),
    yc("y7", "2026-11-24T08:00:00Z", { trang_thai: "cancelled", nguoi_xu_ly: "u9-da-roi" }),
    yc("y8", "2026-11-23T08:00:00Z", { loai_yeu_cau: "loai_cu_khac", trang_thai: "processing", nguoi_xu_ly: "u2", du_lieu_loai: { products: [{ product_id: "p1" }, { product_id: "p2" }] } }),
    yc("y9", "2026-11-22T08:00:00Z", { trang_thai: "processing", nguoi_xu_ly: "u1", tin_nhan_cuoi_boi: "customer", tin_nhan_cuoi_luc: "2026-11-30T10:00:00Z", nhan_vien_doc_luc: "2026-11-29T10:00:00Z", du_lieu_loai: { order_id: "d2bbbbbb-2" } }),
    yc("y10", "2026-11-21T08:00:00Z", { trang_thai: "resolved", loai_yeu_cau: "technical_advice", nguoi_xu_ly: "u2", du_lieu_loai: {} })];
  const tin = (id, y, ben, nd, ngay, anh) => ({ id, yeu_cau_id: y, loai_nguoi_gui: ben, noi_dung: nd, tep_dinh_kem: anh || [], ngay_tao: ngay });
  const tinNhan = [
    tin("m1", "y1", "customer", "Nội dung y1", "2026-11-30T08:00:00Z"),
    tin("m2", "y2", "customer", "Cần tư vấn <lắp>", "2026-11-29T08:00:00Z", [{ url: "https://x.supabase.co/storage/v1/object/public/request-images/y2/a.png", path: "y2/a.png", name: "a.png" }, { url: "javascript:alert(1)", path: "y2/b.png", name: "b.png" }]),
    tin("m3", "y2", "staff", "Đã nhận", "2026-11-29T09:00:00Z"),
    tin("m4", "y9", "customer", "Khách nhắn lại", "2026-11-30T10:00:00Z"),
    tin("m5", "y6", "customer", "Nội dung y6", "2026-11-25T08:00:00Z")];
  const chiTietYc = [{ id: "ci1", yeu_cau_bao_gia_id: "y1", san_pham_id: "p1", so_luong: 2, don_gia: 50000, phan_tram_chiet_khau: 5, san_pham: { ma_san_pham: "NOK-AB101", gia_le_vnd: 50000 } }];
  const DB = { ho_so_nhan_vien: nv, khach_hang: khach, san_pham: sanPham, don_hang: don, yeu_cau_bao_gia: yeuCau, tin_nhan_ho_tro: tinNhan, chi_tiet_yeu_cau_bao_gia: chiTietYc };

  window.__log = []; window.__alerts = []; window.__fail = null; window.__failList = window.__failList || []; window.__channel = { handlers: [], subscribed: false }; window.__confirmAns = [];
  let dem = 0;
  function Builder(bang) {
    const b = { bang, op: "select", cot: null, tuyChon: null, dl: null, loc: [], sapXep: null, gioiHan: null, kieu: "list" };
    const them = (t, ...a) => { b.loc.push([t, ...a]); return b; };
    b.select = (c, o) => { if (b.op === "select") { b.cot = c; b.tuyChon = o || null; } return b; };
    b.insert = (d) => { b.op = "insert"; b.dl = d; return b; };
    b.update = (d) => { b.op = "update"; b.dl = d; return b; };
    b.delete = () => { b.op = "delete"; return b; };
    b.eq = (c, v) => them("eq", c, v); b.in = (c, v) => them("in", c, v); b.lt = (c, v) => them("lt", c, v);
    b.order = (c, o) => { b.sapXep = [c, o]; return b; }; b.limit = (n) => { b.gioiHan = n; return b; };
    b.single = () => { b.kieu = "single"; return b; }; b.maybeSingle = () => { b.kieu = "maybe"; return b; };
    const khop = (r) => b.loc.every(([t, c, v]) => t === "eq" ? r[c] === v : t === "in" ? v.includes(r[c]) : t === "lt" ? r[c] < v : true);
    b.chay = () => {
      const bang_ = DB[bang] || [];
      window.__log.push(gioi({ bang, op: b.op, cot: b.cot, loc: b.loc, sapXep: b.sapXep, gioiHan: b.gioiHan, kieu: b.kieu, dl: b.dl, tuyChon: b.tuyChon }));
      const f = window.__fail;
      if (f && f.bang === bang && f.op === b.op) { const m = f.message; if (!f.giu) window.__fail = null; return { data: null, error: { message: m } }; }
      const fl = window.__failList.findIndex((x) => x.bang === bang && x.op === b.op);
      if (fl >= 0) { const m = window.__failList[fl].message; window.__failList.splice(fl, 1); return { data: null, error: { message: m } }; }
      if (b.tuyChon && b.tuyChon.head) return { data: null, count: 3, error: null };
      if (b.op === "insert") { const rows = (Array.isArray(b.dl) ? b.dl : [b.dl]).map((r) => ({ id: r.id || bang + "-moi" + (++dem), ngay_tao: "2026-12-01T02:30:00Z", ...r })); rows.forEach((r) => DB[bang].push(r)); return { data: null, error: null }; }
      if (b.op === "update") { bang_.filter(khop).forEach((r) => Object.assign(r, b.dl)); return { data: null, error: null }; }
      if (b.op === "delete") { DB[bang] = bang_.filter((r) => !khop(r)); return { data: null, error: null }; }
      let kq = bang_.filter(khop);
      if (b.sapXep) { const [c, o] = b.sapXep; kq = [...kq].sort((x, y) => (x[c] > y[c] ? 1 : x[c] < y[c] ? -1 : 0) * (o && o.ascending === false ? -1 : 1)); }
      if (b.gioiHan != null) kq = kq.slice(0, b.gioiHan);
      kq = JSON.parse(gioi(kq));
      if (b.kieu === "single") return kq.length ? { data: kq[0], error: null } : { data: null, error: { message: "Không có dòng nào" } };
      if (b.kieu === "maybe") return { data: kq[0] || null, error: null };
      return { data: kq, error: null };
    };
    b.then = (ok, ko) => Promise.resolve().then(b.chay).then(ok, ko);
    return b;
  }
  let soUpload = 0;
  const kho = { from: (bucket) => ({
    upload: async (duong, tep, tuyChon) => { soUpload++; window.__log.push(gioi({ storage: bucket, op: "upload", duong, ten: tep.name, loai: tep.type, tuyChon })); if (window.__failUploadN && soUpload === window.__failUploadN) { window.__failUploadN = 0; return { error: { message: "lỗi upload giả lập" } }; } return { error: null }; },
    getPublicUrl: (duong) => ({ data: { publicUrl: "https://x.supabase.co/storage/v1/object/public/" + bucket + "/" + duong } }),
    remove: async (cacDuong) => { window.__log.push(gioi({ storage: bucket, op: "remove", cacDuong })); return window.__failRemove ? { error: { message: "không xóa được" } } : { error: null }; } }) };
  const phien = { user: { id: window.__USER || "u1", email: "kd@aba.vn" } };
  const client = {
    from: (bang) => Builder(bang), storage: kho,
    auth: { getSession: async () => ({ data: { session: window.__KHONG_DANG_NHAP ? null : phien } }), signOut: async () => { window.__log.push("signOut"); }, onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
    channel: (ten) => { window.__log.push("channel:" + ten); const k = { on: (loai, cauHinh, cb) => { window.__channel.handlers.push({ bang: cauHinh.table, cb }); window.__log.push("on:" + cauHinh.table); return k; }, subscribe: (cb) => { window.__log.push("subscribe"); window.__channel.subscribed = true; setTimeout(() => cb("SUBSCRIBED"), 0); return k; } }; return k; },
    removeChannel: () => { window.__log.push("removeChannel"); }
  };
  window.supabase = { createClient: () => client };
  window.alert = (m) => window.__alerts.push("alert:" + String(m));
  window.confirm = (m) => { const ans = window.__confirmAns.length ? window.__confirmAns.shift() : true; window.__alerts.push("confirm(" + ans + "):" + String(m)); return ans; };
  window.__themDB = () => DB;

  // Móc kiểm thử: chèn thêm vài điều khiển vào vùng kết quả, để chạm tới các hàm xử lý sự kiện mà giao diện hiện tại không còn vẽ
  // (đổi trạng thái bằng ô chọn; lưu/xóa/thêm dòng sản phẩm của báo giá). Cả bản gốc và bản mới đều nhận cùng đoạn chèn này.
  const mo_ta = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
  Object.defineProperty(Element.prototype, "innerHTML", { get: mo_ta.get, set(v) {
    if (this.id === "resultsZone" && typeof v === "string" && window.__CHEN_MOC)
      v += `<div id="mocKiemThu"><select data-status-select="y1"><option value="new">n</option><option value="processing">p</option><option value="resolved">r</option></select><select data-status-select="y2"><option value="processing">p</option><option value="resolved">r</option></select>
        <input data-price="ci1" value="55000"><input data-discount="ci1" value="10"><input data-qty="ci1" value="3"><button data-save-item="ci1">luu</button><button data-delete-item="ci1">xoa</button>
        <input data-new-code="y1" value="NOK-AB101"><input data-new-qty="y1" value="4"><input data-new-price="y1" value=""><button data-add-item="y1">them</button>
        <input data-new-code="y2" value=""><input data-new-qty="y2" value=""><input data-new-price="y2" value=""><button data-add-item="y2">them2</button></div>`;
    mo_ta.set.call(this, v);
  } });
})();
