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
  const sp = (i, ma, hang) => ({ id: "p" + i, ma_san_pham: ma, hang_san_xuat: hang });
  const S = [sp(1, "NOK-AB101", "NOK"), sp(2, "SKF-<b>X2</b>", "SKF"), sp(3, "TRE-C303", "Trelleborg"), sp(4, "PAR-D404", null)];
  const nv = [{ id: "u1", ho_ten: "Nhân viên KD", email: "kd@aba.vn", vai_tro: window.__VAI_TRO || "sales" }, { id: "u2", ho_ten: "Quản trị <A>", email: "ad@aba.vn", vai_tro: "admin" }];
  const kh = (ten, ma, cty) => ({ ma_khach_hang: ma, ho_ten: ten, so_dien_thoai: "09" + ma.replace(/\D/g, "").padStart(8, "0"), ten_cong_ty: cty || null });
  const ct = (id, i, sl, gia, tt, dg, ly) => ({ id, so_luong: sl, don_gia: gia, phan_tram_chiet_khau: 0, tien_chiet_khau_dong: 0, trang_thai_giao_hang: tt || "pending", so_luong_da_giao: dg == null ? 0 : dg, ly_do_tu_choi: ly || null, san_pham: S[i] });
  const d = (id, ma, kid, ngay, tt, k, items, o) => ({ id, ma_don: ma, khach_hang_id: kid, ngay_tao: ngay, trang_thai: tt, tong_tien: 500000, tien_hang: 450000, tien_giam_gia: 0, tien_chiet_khau_so_luong: 0, tien_thue: 45000, thue_suat: 10, phi_van_chuyen: 0, khach_hang: k, ten_nguoi_nhan: "Người nhận " + id.slice(0, 2), sdt_nguoi_nhan: "0911111111", dia_chi_giao_hang: "Số 1 đường dài dòng văn tự để cắt chữ quá bốn mươi ký tự <x>", ghi_chu: null, don_vi_van_chuyen: null, ghi_chu_van_chuyen: null, ly_do_huy: null, chi_tiet_don_hang: items, hang_cho_ve_kho: [], yeu_cau_tra_hang: [], ...o });
  const K1 = kh("Khách Một", "KH0001", "Công ty <ABC>"), K2 = kh("Khách Hai", "KH0002");
  const don = [
    d("d1aaaaaa-1", "MD01", "c1", "2026-11-30T03:00:00Z", "pending", K1, [ct("i1", 0, 5, 50000), ct("i2", 1, 2, 80000)], { tien_giam_gia: 10000, tien_chiet_khau_so_luong: 5000 }),
    d("d2bbbbbb-2", "MD02", "c2", "2026-11-29T03:00:00Z", "confirmed", K2, [ct("i3", 2, 1, 120000)], { phi_van_chuyen: 30000, dia_chi_giao_hang: null }),
    d("d3cccccc-3", "MD03", "c1", "2026-11-28T03:00:00Z", "shipped", K1, [ct("i4", 0, 14, 50000), ct("i5", 3, 3, 30000)], { don_vi_van_chuyen: "Nội bộ ABA", ghi_chu_van_chuyen: "VTP1", ghi_chu: "Giao giờ hành chính" }),
    d("d4dddddd-4", "MD04", "c2", "2026-11-20T03:00:00Z", "partially_delivered", K2, [ct("i6", 0, 5, 50000, "partially_delivered", 3, "Hỏng <i>"), ct("i7", 1, 2, 80000, "delivered", 2), ct("i8", 2, 1, 1000, "refused", 0, "Từ chối")], { hang_cho_ve_kho: [{ id: "w1", chi_tiet_don_hang_id: "i6", san_pham_id: "p1", so_luong: 2, ly_do: "Hỏng", trang_thai: "pending", ngay_tao: "2026-11-21T03:00:00Z", ngay_nhan: null, san_pham: { ma_san_pham: "NOK-AB101", hang_san_xuat: "NOK" } }, { id: "w2", chi_tiet_don_hang_id: "i8", san_pham_id: "p3", so_luong: 1, ly_do: null, trang_thai: "received", ngay_tao: "2026-11-21T03:00:00Z", ngay_nhan: "2026-11-22T03:00:00Z", san_pham: { ma_san_pham: "TRE-C303", hang_san_xuat: "Trelleborg" } }] }),
    d("d5eeeeee-5", "MD05", "c1", "2026-10-05T03:00:00Z", "completed", K1, [ct("i9", 0, 4, 50000, "delivered", 4), ct("i10", 3, 6, 30000, "delivered", 6)], { yeu_cau_tra_hang: [{ id: "r1", chi_tiet_don_hang_id: "i9", san_pham_id: "p1", so_luong: 1, ly_do: "Lỗi <b>", trang_thai: "pending", ghi_chu: null, ngay_tao: "2026-10-10T03:00:00Z", san_pham: { ma_san_pham: "NOK-AB101", hang_san_xuat: "NOK" } }, { id: "r2", chi_tiet_don_hang_id: "i10", san_pham_id: "p4", so_luong: 2, ly_do: "Giao sai", trang_thai: "approved", ghi_chu: null, ngay_tao: "2026-10-11T03:00:00Z", san_pham: { ma_san_pham: "PAR-D404", hang_san_xuat: null } }, { id: "r3", chi_tiet_don_hang_id: "i10", san_pham_id: "p4", so_luong: 1, ly_do: "x", trang_thai: "received", ghi_chu: null, ngay_tao: "2026-10-12T03:00:00Z", san_pham: { ma_san_pham: "PAR-D404", hang_san_xuat: null } }, { id: "r4", chi_tiet_don_hang_id: "i10", san_pham_id: "p4", so_luong: 1, ly_do: "y", trang_thai: "rejected", ghi_chu: null, ngay_tao: "2026-10-13T03:00:00Z", san_pham: { ma_san_pham: "PAR-D404", hang_san_xuat: null } }] }),
    d("d6ffffff-6", "MD06", "c2", "2026-11-10T03:00:00Z", "cancelled", K2, [ct("i11", 1, 1, 80000)], { ly_do_huy: "Khách đổi ý — <u>x</u>" }),
    d("d7gggggg-7", null, "c1", "2026-09-15T03:00:00Z", "delivery_failed", K1, [], {}),
    d("d8hhhhhh-8", "MD08", "c2", "2026-11-29T05:00:00Z", "completed", K2, [ct("i12", 0, 2, 50000, "delivered", 2)], {}),
  ];
  const lichSu = [{ don_hang_id: "d3cccccc-3", trang_thai: "pending", ngay_thay_doi: "2026-11-28T03:00:00Z", nguoi_thay_doi: "u1" }, { don_hang_id: "d3cccccc-3", trang_thai: "confirmed", ngay_thay_doi: "2026-11-28T04:00:00Z", nguoi_thay_doi: "system" }, { don_hang_id: "d3cccccc-3", trang_thai: "shipped", ngay_thay_doi: "2026-11-28T05:00:00Z", nguoi_thay_doi: "u2" }, { don_hang_id: "d5eeeeee-5", trang_thai: "completed", ngay_thay_doi: "2026-10-06T05:00:00Z", nguoi_thay_doi: "u9" }];
  const DB = { ho_so_nhan_vien: nv, kho: [{ id: "k1", ten: "Kho HN", ngay_tao: "2026-01-01" }, { id: "k2", ten: "Kho HP", ngay_tao: "2026-01-02" }], don_hang: don, lich_su_don_hang: lichSu,
    customer_refusal_stats: [{ khach_hang_id: "c1", problem_orders_last_7d: 9, problem_orders_this_month: 20 }, { khach_hang_id: "c2", problem_orders_last_7d: 1, problem_orders_this_month: 2 }],
    chi_tiet_don_hang: [], yeu_cau_tra_hang: [], hang_cho_ve_kho: [] };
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
    rpc: async (ten, tham) => { window.__log.push(gioi({ rpc: ten, tham })); if (window.__failRpc) return { data: null, error: { message: "rpc lỗi" } }; return { data: null, error: null }; },
    auth: { getSession: async () => ({ data: { session: window.__KHONG_DANG_NHAP ? null : phien } }), signOut: async () => { window.__log.push("signOut"); }, onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
    channel: (ten) => { window.__log.push("channel:" + ten); const k = { on: (loai, cauHinh, cb) => { window.__channel.handlers.push({ bang: cauHinh.table, cb }); window.__log.push("on:" + cauHinh.table); return k; }, subscribe: (cb) => { window.__log.push("subscribe"); window.__channel.subscribed = true; setTimeout(() => cb("SUBSCRIBED"), 0); return k; } }; return k; },
    removeChannel: () => { window.__log.push("removeChannel"); }
  };
  window.supabase = { createClient: () => client };
  
  window.confirm = (m) => { const ans = window.__confirmAns.length ? window.__confirmAns.shift() : true; window.__alerts.push("confirm(" + ans + "):" + String(m)); return ans; };
  window.__themDB = () => DB;

  window.alert = (m) => window.__alerts.push("alert:" + String(m));
  window.__promptAns = [];
  window.prompt = (m, v) => { const a = window.__promptAns.length ? window.__promptAns.shift() : v; window.__alerts.push("prompt:" + m + "|" + v + "=>" + a); return a; };
  window.__docs = [];
  window.open = () => { const o = { document: { _h: "", write(h) { this._h += h; }, close() {}, open() {} }, focus() {}, print() {}, onload: null }; window.__docs.push(o); return o; };
  window.XLSX = { utils: { book_new: () => ({ s: [] }), aoa_to_sheet: (a) => ({ a }), json_to_sheet: (j) => ({ j }), book_append_sheet: (b, s, n) => b.s.push([n, s]) }, writeFile: (b, ten) => window.__log.push(gioi({ xlsx: ten, b })) };
})();
