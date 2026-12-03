# Kiểm thử trang staff/don-hang.html trong Chromium với Supabase GIẢ (mock.js) — không chạm database thật.
# Dùng:  python3 chay.py http://localhost:PORT ket-qua.json   (chạy cho bản cũ và bản mới rồi so hai tệp JSON)
import json, sys, os
from playwright.sync_api import sync_playwright
MOCK = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mock.js"), encoding="utf-8").read()

def chay(base, ra):
    kq = {}
    with sync_playwright() as p:
        br = p.chromium.launch()
        def moi(vai_tro="sales", khong_dn=False):
            ctx = br.new_context(viewport={"width": 1400, "height": 900}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
            ctx.set_default_timeout(1200)
            ctx.add_init_script(f"window.__VAI_TRO={json.dumps(vai_tro)};window.__KHONG_DANG_NHAP={json.dumps(khong_dn)};" + MOCK)
            def route(r):
                u = r.request.url
                if u.startswith(base): r.continue_()
                elif "supabase-js" in u or "xlsx" in u: r.fulfill(status=200, content_type="application/javascript", body="")
                else: r.abort()
            ctx.route("**/*", route)
            pg = ctx.new_page(); pg.errs = []
            pg.on("pageerror", lambda e: pg.errs.append("pageerror: " + str(e)[:200]))
            pg.on("console", lambda m: pg.errs.append("console." + m.type + ": " + m.text[:200]) if m.type in ("error", "warning") else None)
            pg.on("requestfailed", lambda r: pg.errs.append("requestfailed: " + r.url) if r.url.startswith(base) else None)
            pg.on("response", lambda r: pg.errs.append(f"HTTP {r.status}: {r.url}") if r.url.startswith(base) and r.status >= 400 else None)
            return ctx, pg
        def snap(pg, ten):
            print("  bước:", ten, flush=True)
            d = pg.evaluate("""() => ({
              sidebar: document.getElementById('staffSidebar')?.innerHTML ?? null,
              noiDung: document.getElementById('noiDungTrang')?.innerHTML ?? null,
              oNhap: [...document.querySelectorAll('#noiDungTrang input, #noiDungTrang select, #khuVucModal input, #khuVucModal select, #khuVucModal textarea')].map(e => [e.tagName, [...e.attributes].filter(a => a.name.startsWith('data-') || a.name === 'id').map(a => a.name + '=' + a.value).join(','), e.type, e.value, e.checked]),
              modal: document.getElementById('khuVucModal')?.innerHTML ?? null,
              toast: [...document.body.children].filter(e => e.tagName !== 'SCRIPT' && e.tagName !== 'TEMPLATE' && e.id !== 'root').map(e => e.outerHTML.slice(0, 300)),
              log: window.__log.splice(0), alerts: window.__alerts.splice(0),
              hoaDon: window.__docs.splice(0).map(o => o.document._h.length + ':' + o.document._h.slice(0, 4000)),
              focus: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
              db: JSON.stringify(window.__themDB().don_hang.map(o => [o.id, o.trang_thai, o.don_vi_van_chuyen, o.ghi_chu_van_chuyen, o.phi_van_chuyen, o.tong_tien, o.ly_do_huy, (o.chi_tiet_don_hang||[]).map(i=>i.trang_thai_giao_hang+i.so_luong_da_giao)])),
              url: location.pathname + location.search })""")
            d["errs"] = pg.errs[:]; pg.errs.clear()
            pg.evaluate("window.__hanThongBao.splice(0).forEach(f => f())")
            kq[ten] = d
        def cho(pg, ms=250): pg.wait_for_timeout(ms)
        def A(pg, ten, *a, **k):
            try: return getattr(pg, ten)(*a, **k)
            except Exception as e: pg.errs.append("thaotac: " + ten + " " + str(a)[:60] + " " + str(e).split("\n")[0][:100])
        def clk(pg, sel, ms=250): A(pg, "click", sel); cho(pg, ms)
        def vao(vai_tro="sales", url="/staff/don-hang.html"):
            ctx, pg = moi(vai_tro); pg.goto(base + url); cho(pg, 1200); return ctx, pg
        def mo(pg, i):   # mở chi tiết đơn nếu đang đóng (không bấm 2 lần làm đóng lại)
            try:
                if "Chi tiết" in pg.locator(f"[data-expand^='{i}']").first.inner_text(timeout=1200): clk(pg, f"[data-expand^='{i}']", 400)
            except Exception as e: pg.errs.append("thaotac: mo " + i + " " + str(e).split("\n")[0][:80])
        def an(pg, ten): pg.evaluate(f"window.__confirmAns.push(...{json.dumps(ten)})")
        def prm(pg, ds): pg.evaluate(f"window.__promptAns.push(...{json.dumps(ds)})")

        # ===== A. tải trang, lọc, tìm kiếm, nhóm =====
        ctx, pg = vao(); snap(pg, "A01 tải trang")
        A(pg, "fill", "#fSearch", "KH0001"); cho(pg); snap(pg, "A02 tìm mã khách")
        A(pg, "fill", "#fSearch", "md03"); cho(pg); snap(pg, "A03 tìm mã đơn")
        A(pg, "fill", "#fSearch", "zzzz"); cho(pg); snap(pg, "A04 không thấy")
        clk(pg, "#btnClearFilters"); snap(pg, "A05 xóa lọc")
        A(pg, "fill", "#fDateFrom", "2026-11-01"); cho(pg); A(pg, "fill", "#fDateTo", "2026-11-29"); cho(pg); snap(pg, "A06 lọc ngày")
        for g in ["day", "month", "week", "none"]:
            A(pg, "select_option", "#fGroup", g); cho(pg); snap(pg, "A07 nhóm " + g)
        clk(pg, "#btnClearFilters")
        clk(pg, "[data-status='pending']"); snap(pg, "A08 chip pending")
        clk(pg, "[data-status='shipped']"); snap(pg, "A09 chip +shipped")
        clk(pg, "#btnStatusAll"); snap(pg, "A10 tất cả")
        clk(pg, "#btnChoXuLy"); snap(pg, "A11 chờ xử lý")
        clk(pg, "#btnPresetRevenue"); snap(pg, "A12 doanh thu thực")
        clk(pg, "#btnClearFilters"); snap(pg, "A13 xóa lọc 2")
        # ===== B. mở chi tiết từng đơn =====
        for i in range(1, 9):
            clk(pg, f"[data-expand^='d{i}']", 400); snap(pg, f"B{i:02d} mở d{i}")
        clk(pg, "[data-expand^='d8']"); snap(pg, "B09 thu gọn")
        # ===== C. in & xuất Excel =====
        clk(pg, "[data-expand^='d1']"); clk(pg, "[data-print-invoice]"); snap(pg, "C01 in hóa đơn")
        clk(pg, "#btnExport"); snap(pg, "C02 xuất tất cả")
        A(pg, "select_option", "#fGroup", "month"); cho(pg); clk(pg, "[data-export-group]"); snap(pg, "C03 xuất nhóm")
        A(pg, "fill", "#fSearch", "zzzz"); cho(pg); clk(pg, "#btnExport"); snap(pg, "C04 xuất rỗng")
        clk(pg, "#btnClearFilters")
        # ===== D. xác nhận đơn =====
        clk(pg, "[data-confirm-order^='d1']"); snap(pg, "D01 mở hộp xác nhận")
        A(pg, "click", "#confirmModalBg", position={"x": 5, "y": 5}); cho(pg); snap(pg, "D02 bấm nền")
        clk(pg, "[data-confirm-order^='d1']"); clk(pg, "#confirmModalCancel"); snap(pg, "D03 hủy")
        pg.evaluate("window.__fail={bang:'don_hang',op:'update',message:'RLS chặn'}")
        clk(pg, "[data-confirm-order^='d1']"); clk(pg, "#confirmModalOk"); snap(pg, "D04 lỗi ghi")
        clk(pg, "#confirmModalOk"); snap(pg, "D05 xác nhận thành công")
        # ===== E. hủy đơn =====
        clk(pg, "[data-cancel-order^='d2']"); snap(pg, "E01 mở hộp hủy")
        clk(pg, "#cancelModalOk"); snap(pg, "E02 thiếu lý do")
        A(pg, "check", "[data-cancel-reason-radio] >> nth=1"); A(pg, "fill", "#cancelReasonNote", " ghi <chú> "); cho(pg); snap(pg, "E03 chọn lý do")
        clk(pg, "#cancelModalBack"); snap(pg, "E04 quay lại")
        clk(pg, "[data-cancel-order^='d2']"); snap(pg, "E05 mở lại (reset)")
        A(pg, "click", "#cancelModalBg", position={"x": 5, "y": 5}); cho(pg); snap(pg, "E06 bấm nền")
        clk(pg, "[data-cancel-order^='d2']"); A(pg, "check", "[data-cancel-reason-radio] >> nth=0"); A(pg, "fill", "#cancelReasonNote", "abc"); cho(pg)
        pg.evaluate("window.__fail={bang:'don_hang',op:'update',message:'lỗi hủy'}"); clk(pg, "#cancelModalOk"); snap(pg, "E07 lỗi hủy")
        clk(pg, "#cancelModalOk"); snap(pg, "E08 hủy thành công")
        # ===== F. giao hàng + đơn vị vận chuyển =====
        clk(pg, "[data-ship-order^='d1']"); snap(pg, "F01 mở hộp vận chuyển")
        A(pg, "check", "[data-carrier-radio] >> nth=-1"); cho(pg); snap(pg, "F02 chọn Khác")
        clk(pg, "#carrierModalOk"); snap(pg, "F03 Khác nhưng trống")
        A(pg, "fill", "#carrierCustom", "Xe <tải> A"); A(pg, "fill", "#carrierTrackingNote", "MV01"); cho(pg); snap(pg, "F04 nhập")
        A(pg, "click", "#carrierModalBg", position={"x": 5, "y": 5}); cho(pg); snap(pg, "F05 bấm nền")
        clk(pg, "[data-ship-order^='d1']"); A(pg, "check", "[data-carrier-radio] >> nth=1"); clk(pg, "#carrierModalBack"); snap(pg, "F06 hủy")
        clk(pg, "[data-ship-order^='d1']"); A(pg, "check", "[data-carrier-radio] >> nth=-1"); A(pg, "fill", "#carrierCustom", "Xe tải A"); A(pg, "fill", "#carrierTrackingNote", "MV01"); clk(pg, "#carrierModalOk", 400); snap(pg, "F07 bắt đầu giao")
        mo(pg, "d1"); clk(pg, "[data-set-carrier^='d1']"); snap(pg, "F08 sửa đơn vị (đơn d1)")
        A(pg, "check", "[data-carrier-radio] >> nth=0"); pg.evaluate("window.__fail={bang:'don_hang',op:'update',message:'lỗi vc'}"); clk(pg, "#carrierModalOk"); snap(pg, "F09 lỗi lưu vc")
        clk(pg, "#carrierModalOk", 400); snap(pg, "F10 lưu vc")
        mo(pg, "d3"); clk(pg, "[data-set-carrier^='d3']"); snap(pg, "F11 sửa đơn vị d3")
        clk(pg, "#carrierModalBack")
        # ===== G. phí vận chuyển =====
        prm(pg, ["abc", None, "-5", "45000"])
        for k in range(4): clk(pg, "[data-edit-shipping^='d3']"); snap(pg, f"G0{k+1} sửa phí #{k+1}")
        # ===== H. kết quả giao hàng =====
        an(pg, [False, True]); clk(pg, "[data-complete-delivery^='d3']"); snap(pg, "H01 giao đủ (không xác nhận)")
        clk(pg, "[data-batch-delivery^='d3']"); snap(pg, "H02 mở giao hàng loạt")
        A(pg, "fill", "[data-batch-qty='i4']", "99"); cho(pg); snap(pg, "H03 vượt max")
        A(pg, "fill", "[data-batch-qty='i4']", "13"); A(pg, "fill", "[data-batch-reason='i4']", "hỏng <1>"); A(pg, "fill", "[data-batch-qty='i5']", "-4"); cho(pg); snap(pg, "H04 nhập 13 / -4")
        clk(pg, "#batchDeliveryCancel"); snap(pg, "H05 hủy")
        clk(pg, "[data-batch-delivery^='d3']"); A(pg, "click", "#batchDeliveryModalBg", position={"x": 5, "y": 5}); cho(pg); snap(pg, "H06 bấm nền")
        clk(pg, "[data-batch-delivery^='d3']"); A(pg, "fill", "[data-batch-qty='i4']", "13"); A(pg, "fill", "[data-batch-qty='i5']", "3")
        clk(pg, "#batchDeliverySave", 400); snap(pg, "H07 lưu thiếu lý do")
        mo(pg, "d3"); snap(pg, "H09 d3 sau lưu")
        # ===== I. trả hàng =====
        mo(pg, "d8"); clk(pg, "[data-post-return^='d8']"); snap(pg, "I01 mở hộp trả hàng")
        clk(pg, "#returnModalSave", 400); snap(pg, "I02 lưu trống")
        A(pg, "fill", "[data-return-qty='i12']", "9"); A(pg, "select_option", "[data-return-reason='i12']", "Lỗi sản phẩm"); cho(pg); clk(pg, "#returnModalSave", 500); snap(pg, "I03 lưu qty 9")
        clk(pg, "#returnModalCancel"); snap(pg, "I04 hủy")
        clk(pg, "[data-post-return^='d8']"); A(pg, "click", "#returnModalBg", position={"x": 5, "y": 5}); cho(pg); snap(pg, "I05 bấm nền")
        clk(pg, "[data-post-return^='d8']"); A(pg, "fill", "[data-return-qty='i12']", "1"); A(pg, "select_option", "[data-return-reason='i12']", "Giao sai sản phẩm"); clk(pg, "#returnModalSave", 600); snap(pg, "I06 tạo yêu cầu")
        clk(pg, "#returnModalCancel"); snap(pg, "I07 đóng hộp còn sót")
        # ===== J. nhận/từ chối trả hàng, nhận hàng về kho =====
        mo(pg, "d5"); an(pg, [True, True, False, True, True])
        clk(pg, "[data-receive-return='r1']", 500); snap(pg, "J01 nhận r1")
        clk(pg, "[data-receive-return='r2']", 500); snap(pg, "J02 nhận r2")
        clk(pg, "[data-reject-return='r1']", 500); snap(pg, "J03 từ chối r1")
        mo(pg, "d4"); clk(pg, "[data-receive-stock='w1']", 500); snap(pg, "J04 nhận hàng về kho w1")
        pg.evaluate("window.__failRpc=true"); clk(pg, "[data-receive-stock='w1']", 500); snap(pg, "J05 rpc lỗi")
        # ===== K. realtime =====
        pg.evaluate("window.__channel.handlers.forEach(h=>h.cb({eventType:'INSERT',new:{id:'x'}}))"); cho(pg, 500); snap(pg, "K01 INSERT")
        pg.evaluate("window.__channel.handlers.forEach(h=>h.cb({eventType:'UPDATE',new:{trang_thai:'cancelled',nguoi_huy:'customer'},old:{trang_thai:'pending'}}))"); cho(pg, 500); snap(pg, "K02 UPDATE khách hủy")
        A(pg, "fill", "#fSearch", "KH0002"); cho(pg)
        pg.evaluate("window.__channel.handlers.forEach(h=>h.cb({eventType:'UPDATE',new:{},old:{}}))"); cho(pg, 600); snap(pg, "K03 realtime khi đang gõ")
        ctx.close()
        # ===== L. mở thẳng đơn từ liên kết, vai trò, chưa đăng nhập =====
        ctx, pg = vao("sales", "/staff/don-hang.html?order=d3cccccc-3"); cho(pg, 600); snap(pg, "L01 mở đơn từ liên kết"); ctx.close()
        for vt in ["warehouse", "technical", "admin"]:
            ctx, pg = vao(vt); snap(pg, "L02 vai trò " + vt); ctx.close()
        ctx, pg = moi("sales", True); pg.goto(base + "/staff/don-hang.html"); cho(pg, 1000); snap(pg, "L05 chưa đăng nhập"); ctx.close()
        br.close()
    json.dump(kq, open(ra, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("ghi", ra, len(kq), "bước")
chay(sys.argv[1], sys.argv[2])
