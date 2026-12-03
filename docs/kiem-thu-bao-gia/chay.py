# Chạy kịch bản kiểm thử trang staff/bao-gia.html trong Chromium với Supabase GIẢ (mock.js). Không chạm database thật.
# Cách dùng:  python3 chay.py http://localhost:PORT ket-qua.json   (chạy cho bản cũ và bản mới rồi so hai tệp JSON)
import json, sys, os
from playwright.sync_api import sync_playwright
MOCK = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mock.js"), encoding="utf-8").read()
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")

def chay(base, ra):
    kq = {}
    with sync_playwright() as p:
        br = p.chromium.launch()
        def moi(vai_tro="sales", khong_dang_nhap=False, truoc=""):
            ctx = br.new_context(viewport={"width": 1400, "height": 900}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
            ctx.set_default_timeout(3000)
            ctx.add_init_script(f"window.__VAI_TRO={json.dumps(vai_tro)};window.__KHONG_DANG_NHAP={json.dumps(khong_dang_nhap)};{truoc}" + MOCK)
            def route(r):
                u = r.request.url
                if u.startswith(base): r.continue_()
                elif "supabase-js" in u: r.fulfill(status=200, content_type="application/javascript", body="")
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
              oNhap: [...document.querySelectorAll('#noiDungTrang input, #noiDungTrang select, #noiDungTrang textarea')].map(e => [e.tagName, [...e.attributes].filter(a => a.name.startsWith('data-') || a.name === 'id').map(a => a.name + '=' + a.value).join(','), e.type, e.value, e.checked, e.disabled]),
              nut: [...document.querySelectorAll('#noiDungTrang button')].map(b => [b.textContent, b.disabled]),
              modal: document.getElementById('khuVucModal')?.innerHTML ?? null,
              toast: [...document.body.children].filter(e => e.tagName !== 'SCRIPT' && e.id !== 'root').map(e => e.outerHTML.slice(0, 300)),
              log: window.__log.splice(0), alerts: window.__alerts.splice(0),
              focus: document.activeElement ? (document.activeElement.id || document.activeElement.className || document.activeElement.tagName) : null,
              sel: document.activeElement && document.activeElement.selectionStart,
              url: location.pathname + location.search })""")
            d["errs"] = pg.errs[:]; pg.errs.clear()
            pg.evaluate("window.__hanThongBao.splice(0).forEach(f => f())")   # xóa các thông báo nổi đã chụp
            kq[ten] = d
        def cho(pg, ms=250): pg.wait_for_timeout(ms)
        def thu(pg, f):   # không để lỗi thao tác làm dừng kịch bản; ghi lại để so giữa 2 bản
            try: f()
            except Exception as e: pg.errs.append("thaotac: " + str(e).split("\n")[0][:160])
        def A(pg, ten, *a):
            try: return getattr(pg, ten)(*a)
            except Exception as e: pg.errs.append("thaotac: " + ten + " " + str(e).split("\n")[0][:120])
        def mo(pg, y, ms=300):
            thu(pg, lambda: A(pg, "click", f"[data-expand-quote='{y}']")); cho(pg, ms)
        def abre(pg, y, ms=300):
            if pg.locator(f"[data-request-detail='{y}']").count() == 0: mo(pg, y, ms)
        def vao(vai_tro="sales", truoc=""):
            ctx, pg = moi(vai_tro, False, truoc); pg.goto(base + "/staff/bao-gia.html"); pg.wait_for_selector("#fSearch", timeout=8000); cho(pg, 800); return ctx, pg

        # ===== A. Danh sách, tìm kiếm, lọc =====
        ctx, pg = vao(); snap(pg, "A01 tải trang")
        A(pg, "fill", "#fSearch", "KH0001"); cho(pg); snap(pg, "A02 tìm mã khách chính xác")
        A(pg, "fill", "#fSearch", "KH000"); cho(pg); snap(pg, "A03 mã khách chưa đủ (không khớp)")
        A(pg, "fill", "#fSearch", "khách y3"); cho(pg); snap(pg, "A04 tìm theo tên")
        A(pg, "fill", "#fSearch", "0900000001"); cho(pg); snap(pg, "A05 tìm theo SĐT")
        A(pg, "fill", "#fSearch", "<ABC>"); cho(pg); snap(pg, "A06 tìm theo công ty (ký tự đặc biệt)")
        A(pg, "fill", "#fSearch", "zzz"); cho(pg); snap(pg, "A07 không có kết quả")
        A(pg, "click", "#btnClearFilters"); cho(pg); snap(pg, "A08 xóa bộ lọc")
        A(pg, "select_option", "#fType", "warranty"); cho(pg); snap(pg, "A09 lọc loại bảo hành")
        A(pg, "select_option", "#fStatus", "processing"); cho(pg); snap(pg, "A10 + lọc đang xử lý")
        A(pg, "select_option", "#fType", "all"); A(pg, "select_option", "#fStatus", "all"); A(pg, "select_option", "#fAssignee", "unassigned"); cho(pg); snap(pg, "A11 chưa có người nhận")
        A(pg, "select_option", "#fAssignee", "u2"); cho(pg); snap(pg, "A12 người xử lý u2")
        A(pg, "select_option", "#fStatus", "cancelled"); A(pg, "select_option", "#fAssignee", "all"); cho(pg); snap(pg, "A13 trạng thái đã hủy")
        A(pg, "click", "#btnClearFilters"); cho(pg)
        pg.focus("#fSearch"); pg.keyboard.type("09"); cho(pg); snap(pg, "A14 gõ từng phím (vị trí con trỏ)")
        pg.press("#fSearch", "ArrowLeft"); pg.keyboard.type("0"); cho(pg); snap(pg, "A15 chèn giữa chuỗi (con trỏ)")
        A(pg, "click", "#btnClearFilters"); cho(pg)

        # ===== B. Mở chi tiết từng loại yêu cầu =====
        for i, y in enumerate(["y1", "y2", "y3", "y4", "y5", "y6", "y7", "y8", "y9", "y10"], 1):
            mo(pg, y); snap(pg, f"B{i:02d} mở {y}")
        mo(pg, "y10"); snap(pg, "B11 thu gọn y10")
        mo(pg, "y2"); mo(pg, "y4"); snap(pg, "B12 mở y2 rồi y4 (chỉ 1 dòng mở)")

        # ===== C. Nhận xử lý, phân công, đổi loại =====
        abre(pg, "y1"); thu(pg, lambda: A(pg, "click", "[data-claim='y1']")); cho(pg, 400); snap(pg, "C01 nhận xử lý y1 (new → processing)")
        abre(pg, "y1"); snap(pg, "C02 mở lại y1 sau khi nhận")
        thu(pg, lambda: A(pg, "select_option", "[data-reassign='y1']", "u2")); cho(pg, 400); snap(pg, "C03 chuyển y1 cho u2")
        abre(pg, "y1"); thu(pg, lambda: A(pg, "select_option", "[data-type-select='y1']", "complaint")); cho(pg, 400); snap(pg, "C04 đổi loại y1 → khiếu nại")
        abre(pg, "y5"); thu(pg, lambda: A(pg, "click", "[data-claim='y5']")); cho(pg, 400); snap(pg, "C05 nhận xử lý y5")
        pg.evaluate("window.__fail={bang:'yeu_cau_bao_gia',op:'update',message:'lỗi giả lập cập nhật'}")
        abre(pg, "y5"); thu(pg, lambda: A(pg, "select_option", "[data-type-select='y5']", "warranty")); cho(pg, 400); snap(pg, "C06 đổi loại gặp lỗi ghi (mã gốc vẫn báo đã lưu)")

        # ===== D. Tin nhắn, ảnh, chống gửi trùng =====
        abre(pg, "y2"); snap(pg, "D00 mở y2 (có tin + ảnh khách)")
        thu(pg, lambda: A(pg, "click", "[data-send-request-reply='y2']")); cho(pg); snap(pg, "D01 gửi rỗng")
        A(pg, "fill", "[data-request-reply='y2']", "Dạ ABA đã nhận <b>thông tin</b>"); thu(pg, lambda: A(pg, "click", "[data-send-request-reply='y2']")); cho(pg, 500); snap(pg, "D02 gửi chữ")
        abre(pg, "y2")
        pg.evaluate("document.querySelector(\"[data-request-reply='y2']\") || null"); cho(pg)
        thu(pg, lambda: pg.set_input_files("[data-request-images='y2']", [{"name": "a.png", "mimeType": "image/png", "buffer": PNG}, {"name": "b.JPG", "mimeType": "image/jpeg", "buffer": PNG}]))
        thu(pg, lambda: A(pg, "click", "[data-send-request-reply='y2']")); cho(pg, 600); snap(pg, "D03 gửi 2 ảnh, không chữ")
        abre(pg, "y2") if pg.locator("[data-request-reply='y2']").count() == 0 else None
        thu(pg, lambda: pg.set_input_files("[data-request-images='y2']", [{"name": f"{k}.png", "mimeType": "image/png", "buffer": PNG} for k in range(4)]))
        A(pg, "fill", "[data-request-reply='y2']", "4 ảnh chỉ lấy 3"); thu(pg, lambda: A(pg, "click", "[data-send-request-reply='y2']")); cho(pg, 600); snap(pg, "D04 chọn 4 ảnh (lấy 3)")
        thu(pg, lambda: pg.set_input_files("[data-request-images='y2']", [{"name": "x.pdf", "mimeType": "application/pdf", "buffer": b"%PDF"}]))
        thu(pg, lambda: A(pg, "click", "[data-send-request-reply='y2']")); cho(pg, 400); snap(pg, "D05 tệp không phải ảnh")
        thu(pg, lambda: pg.set_input_files("[data-request-images='y2']", [{"name": "lon.png", "mimeType": "image/png", "buffer": b"0" * (5 * 1024 * 1024 + 1)}]))
        thu(pg, lambda: A(pg, "click", "[data-send-request-reply='y2']")); cho(pg, 600); snap(pg, "D06 ảnh quá 5MB")
        pg.evaluate("window.__failUploadN = 2")
        thu(pg, lambda: pg.set_input_files("[data-request-images='y2']", [{"name": "1.png", "mimeType": "image/png", "buffer": PNG}, {"name": "2.png", "mimeType": "image/png", "buffer": PNG}, {"name": "3.png", "mimeType": "image/png", "buffer": PNG}]))
        thu(pg, lambda: A(pg, "click", "[data-send-request-reply='y2']")); cho(pg, 600); snap(pg, "D07 ảnh thứ 2 tải lỗi (xóa ảnh 1)")
        pg.evaluate("window.__fail={bang:'tin_nhan_ho_tro',op:'insert',message:'lỗi giả lập lưu tin'}")
        thu(pg, lambda: pg.set_input_files("[data-request-images='y2']", [{"name": "1.png", "mimeType": "image/png", "buffer": PNG}, {"name": "2.png", "mimeType": "image/png", "buffer": PNG}]))
        A(pg, "fill", "[data-request-reply='y2']", "tin sẽ lỗi"); thu(pg, lambda: A(pg, "click", "[data-send-request-reply='y2']")); cho(pg, 600); snap(pg, "D08 lưu tin lỗi (dọn ảnh đã tải)")
        pg.evaluate("window.__fail={bang:'tin_nhan_ho_tro',op:'insert',message:'new row violates row-level security policy'}; window.__failRemove=true")
        thu(pg, lambda: pg.set_input_files("[data-request-images='y2']", [{"name": "1.png", "mimeType": "image/png", "buffer": PNG}]))
        A(pg, "fill", "[data-request-reply='y2']", "bị RLS"); thu(pg, lambda: A(pg, "click", "[data-send-request-reply='y2']")); cho(pg, 600); snap(pg, "D09 RLS chặn + xóa ảnh cũng lỗi")
        pg.evaluate("window.__failRemove=false")
        abre(pg, "y2") if pg.locator("[data-request-reply='y2']").count() == 0 else None
        A(pg, "fill", "[data-request-reply='y2']", "gửi 2 lần liền")
        pg.evaluate("() => { const b = document.querySelector(\"[data-send-request-reply='y2']\"); b.click(); b.click(); }"); cho(pg, 100); snap(pg, "D10 bấm 2 lần liền: nút khóa, 'Đang gửi...'"); cho(pg, 600); snap(pg, "D11 sau khi gửi xong")
        abre(pg, "y10"); snap(pg, "D12 yêu cầu đã đóng: khung trao đổi chỉ đọc")

        # ===== E. Bảo hành / đổi trả =====
        abre(pg, "y3"); snap(pg, "E01 mở y3 (chưa gắn đơn)")
        pg.evaluate("window.__confirmAns=[false]"); thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y3']")); cho(pg, 300); snap(pg, "E02 hoàn tất khi chưa trả lời khách, từ chối confirm: không ghi gì")
        pg.evaluate("window.__confirmAns=[true]")
        thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y3']")); cho(pg, 400); snap(pg, "E03 đồng ý hoàn tất nhưng chưa tick SP (bỏ qua, vẫn hoàn tất)")
        abre(pg, "y3"); snap(pg, "E04 y3 sau E03")
        pg.evaluate("window.__confirmAns=[]")
        thu(pg, lambda: A(pg, "click", "[data-reopen='y3']")); cho(pg, 400); snap(pg, "E05 mở lại y3")
        abre(pg, "y3"); thu(pg, lambda: A(pg, "select_option", "[data-warranty-order='y3']", "d1aaaaaa-1")); cho(pg); snap(pg, "E06 chọn đơn (vẽ lại danh sách SP)")
        thu(pg, lambda: pg.check("[data-warranty-check='i1']")); cho(pg); snap(pg, "E07 tick SP i1 (mở ô SL/mô tả)")
        thu(pg, lambda: pg.check("[data-warranty-check='i2']")); thu(pg, lambda: pg.uncheck("[data-warranty-check='i1']")); cho(pg); snap(pg, "E08 tick i2, bỏ i1")
        pg.evaluate("window.__confirmAns=[true]")
        thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y3']")); cho(pg, 400); snap(pg, "E09 thiếu mô tả lỗi")
        thu(pg, lambda: A(pg, "fill", "[data-warranty-qty='i2']", "9")); thu(pg, lambda: A(pg, "fill", "[data-warranty-issue='i2']", "hỏng <1>"))
        pg.evaluate("window.__confirmAns=[true]"); thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y3']")); cho(pg, 400); snap(pg, "E10 số lượng lỗi vượt số đã mua")
        thu(pg, lambda: A(pg, "fill", "[data-warranty-qty='i2']", "0"))
        pg.evaluate("window.__confirmAns=[true]"); thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y3']")); cho(pg, 400); snap(pg, "E11 số lượng lỗi = 0")
        thu(pg, lambda: A(pg, "fill", "[data-warranty-qty='i2']", "2")); thu(pg, lambda: pg.check("[data-warranty-check='i3']")); thu(pg, lambda: A(pg, "fill", "[data-warranty-issue='i3']", "nứt"))
        pg.evaluate("window.__confirmAns=[false]"); thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y3']")); cho(pg, 300); snap(pg, "E12 từ chối confirm: không ghi gì")
        pg.evaluate("window.__confirmAns=[true]"); pg.evaluate("window.__fail={bang:'yeu_cau_bao_gia',op:'update',message:'lỗi giả lập hoàn tất'}"); thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y3']")); cho(pg, 400); snap(pg, "E13 hoàn tất gặp lỗi ghi")
        pg.evaluate("window.__confirmAns=[true]"); thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y3']")); cho(pg, 500); snap(pg, "E14 hoàn tất thành công (2 SP lỗi)")
        abre(pg, "y3"); snap(pg, "E15 y3 đã đóng: tóm tắt nội dung đã xử lý")
        pg.evaluate("window.__confirmAns=[false]"); thu(pg, lambda: A(pg, "click", "[data-reopen='y3']")); cho(pg, 300); snap(pg, "E16 từ chối mở lại")
        pg.evaluate("window.__confirmAns=[true]"); thu(pg, lambda: A(pg, "click", "[data-reopen='y3']")); cho(pg, 500); snap(pg, "E17 mở lại: SP đã ghi nhận được tick sẵn")
        abre(pg, "y4"); snap(pg, "E18 y4: đơn đã khóa, SP lưu sẵn được tick")
        abre(pg, "y6"); snap(pg, "E19 y6 đã đóng: tóm tắt"); thu(pg, lambda: A(pg, "click", "[data-reopen='y6']")); cho(pg, 500); snap(pg, "E20 mở lại y6 (confirm tự đồng ý)")

        # ===== F. Hoàn tất / hủy các loại khác =====
        abre(pg, "y2"); thu(pg, lambda: A(pg, "fill", "[data-td='reply_content']", "Kết quả tư vấn <ok>")); thu(pg, lambda: A(pg, "select_option", "[data-td='product_id']", "p3")); cho(pg); snap(pg, "F01 điền form tư vấn kỹ thuật")
        thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y2']")); cho(pg, 500); snap(pg, "F02 hoàn tất y2 (đã có phản hồi nhân viên)")
        abre(pg, "y8"); thu(pg, lambda: A(pg, "click", "[data-confirm-resolve='y8']")); cho(pg, 500); snap(pg, "F03 hoàn tất y8 (loại cũ, confirm đồng ý)")
        abre(pg, "y9"); thu(pg, lambda: A(pg, "click", "[data-mark-cancelled='y9']")); cho(pg, 400); snap(pg, "F04 hủy y9 (confirm đồng ý)")
        abre(pg, "y5"); pg.evaluate("window.__confirmAns=[false]"); thu(pg, lambda: A(pg, "click", "[data-mark-cancelled='y5']")); cho(pg, 300); snap(pg, "F05 từ chối hủy y5")
        pg.evaluate("window.__fail={bang:'yeu_cau_bao_gia',op:'update',message:'lỗi giả lập hủy'}"); thu(pg, lambda: A(pg, "click", "[data-mark-cancelled='y5']")); cho(pg, 400); snap(pg, "F06 hủy y5 gặp lỗi ghi")
        thu(pg, lambda: A(pg, "click", "[data-mark-cancelled='y5']")); cho(pg, 500); snap(pg, "F07 hủy y5 thành công")
        abre(pg, "y7"); thu(pg, lambda: A(pg, "click", "[data-reopen='y7']")); cho(pg, 500); snap(pg, "F08 mở lại y7 (chưa có người xử lý → gán u1)")
        pg.evaluate("window.__confirmAns=[true]")
        abre(pg, "y1"); thu(pg, lambda: A(pg, "fill", "[data-td='reply_content']", "")); snap(pg, "F09 mở y1 (khiếu nại sau đổi loại)")
        ctx.close()

        # ===== G. Báo giá (các hàm xử lý chỉ chạm được nhờ móc kiểm thử) =====
        ctx, pg = vao(truoc="window.__CHEN_MOC=true;")
        pg.evaluate("window.__CHEN_MOC=true"); A(pg, "click", "#btnClearFilters"); cho(pg); abre(pg, "y1"); snap(pg, "G00 có móc kiểm thử")
        thu(pg, lambda: A(pg, "select_option", "[data-status-select='y1']", "resolved")); cho(pg, 400); snap(pg, "G01 đổi trạng thái y1 (gán người xử lý nếu chưa có)")
        thu(pg, lambda: A(pg, "select_option", "[data-status-select='y2']", "resolved")); cho(pg, 400); snap(pg, "G02 đổi trạng thái y2 (đã có người xử lý)")
        abre(pg, "y1"); thu(pg, lambda: A(pg, "click", "[data-save-item='ci1']")); cho(pg, 400); snap(pg, "G03 lưu dòng sản phẩm (giá, chiết khấu, SL)")
        pg.evaluate("window.__fail={bang:'chi_tiet_yeu_cau_bao_gia',op:'update',message:'lỗi giả lập dòng'}"); thu(pg, lambda: A(pg, "click", "[data-save-item='ci1']")); cho(pg, 400); snap(pg, "G04 lưu dòng gặp lỗi")
        pg.evaluate("window.__confirmAns=[false]"); thu(pg, lambda: A(pg, "click", "[data-delete-item='ci1']")); cho(pg, 300); snap(pg, "G05 từ chối xóa dòng")
        pg.evaluate("window.__confirmAns=[true]"); pg.evaluate("window.__fail={bang:'chi_tiet_yeu_cau_bao_gia',op:'delete',message:'lỗi giả lập xóa'}"); thu(pg, lambda: A(pg, "click", "[data-delete-item='ci1']")); cho(pg, 400); snap(pg, "G06 xóa dòng gặp lỗi")
        thu(pg, lambda: A(pg, "click", "[data-add-item='y1']")); cho(pg, 400); snap(pg, "G07 thêm dòng (mã có trong kho: lấy giá lẻ)")
        thu(pg, lambda: A(pg, "fill", "[data-new-code='y1']", "MA-LA-CHUA-CO")); thu(pg, lambda: A(pg, "fill", "[data-new-price='y1']", "777")); thu(pg, lambda: A(pg, "click", "[data-add-item='y1']")); cho(pg, 400); snap(pg, "G08 thêm dòng mã văn bản (không có trong kho)")
        thu(pg, lambda: A(pg, "click", "[data-add-item='y2']")); cho(pg, 300); snap(pg, "G09 thêm dòng khi chưa nhập mã")
        pg.evaluate("window.__confirmAns=[true]"); thu(pg, lambda: A(pg, "click", "[data-delete-item='ci1']")); cho(pg, 400); snap(pg, "G10 xóa dòng thành công")
        ctx.close()

        # ===== H. Lỗi tải dữ liệu lần đầu =====
        for ten, bang, op in [("H01 lỗi tải yêu cầu", "yeu_cau_bao_gia", "select"), ("H02 lỗi tải đơn đã giao", "don_hang", "select")]:
            ctx, pg = vao(truoc=f"window.__failList=[{{bang:{json.dumps(bang)},op:{json.dumps(op)},message:'lỗi giả lập tải'}}];")
            snap(pg, ten); ctx.close()
        ctx, pg = vao(truoc="window.__failList=[{bang:'tin_nhan_ho_tro',op:'select',message:'lỗi giả lập tin nhắn'}];"); snap(pg, "H03 lỗi tải tin nhắn"); ctx.close()
        ctx, pg = vao(truoc="window.__failList=[{bang:'khach_hang',op:'select',message:'lỗi giả lập mã khách'}];"); snap(pg, "H04 lỗi tải mã khách hàng"); ctx.close()

        # ===== I. Thời gian thực =====
        ctx, pg = vao(); snap(pg, "I00 tải trang")
        pg.evaluate("window.__themDB().yeu_cau_bao_gia.push({id:'y11',ngay_tao:'2026-12-01T01:00:00Z',ten_khach_hang:'Khách Mới',sdt_khach_hang:'0911',ghi_chu:'mới',loai_yeu_cau:'complaint',trang_thai:'new',nguoi_xu_ly:null,du_lieu_loai:{}})")
        pg.evaluate("window.__channel.handlers.filter(h => h.bang === 'yeu_cau_bao_gia').forEach(h => h.cb({}))"); cho(pg, 2500); snap(pg, "I01 realtime: yêu cầu mới hiện ngay")
        abre(pg, "y2"); A(pg, "fill", "[data-request-reply='y2']", "chữ gõ dở")
        pg.evaluate("window.__channel.handlers.filter(h => h.bang === 'tin_nhan_ho_tro').forEach(h => h.cb({}))"); cho(pg, 2500); snap(pg, "I02 realtime khi đang gõ dở trong y2")
        ctx.close()

        # ===== J. Vai trò / đăng nhập =====
        for ten, vt in [("J01 vai trò kho (được vào)", "warehouse"), ("J02 vai trò admin", "admin"), ("J03 vai trò kỹ thuật (bị chặn)", "technical")]:
            ctx, pg = moi(vt); pg.goto(base + "/staff/bao-gia.html"); cho(pg, 1000); snap(pg, ten); ctx.close()
        ctx, pg = moi("sales", True); pg.goto(base + "/staff/bao-gia.html"); cho(pg, 1000); snap(pg, "J04 chưa đăng nhập"); ctx.close()
        br.close()
    json.dump(kq, open(ra, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    print(len(kq), "bước →", ra)

if __name__ == "__main__":
    chay(sys.argv[1], sys.argv[2])
