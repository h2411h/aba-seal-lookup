# Kiểm thử giao diện thật: Chromium -> trang staff/phan-quyen.html (mã mới) -> PostgREST thật -> PostgreSQL thật có SQL cài đặt.
import json, time, hmac, hashlib, base64, subprocess, sys
from playwright.sync_api import sync_playwright
SECRET=b"super-secret-jwt-token-for-local-test-0123456789"
ADMIN='d0c5121d-0d73-4fd7-8e8b-c70de457951e'; QTV='b48d13f3-092b-4574-91b8-3f3e3931a211'; WH='d0c452f2-2b6f-45b9-9e87-70dc1aa385f1'; SALES='f2fc2ec0-5847-40dd-a583-84a365a55b68'
EMAIL={ADMIN:'haha1@gmail.com',QTV:'admin.test@aba.vn',WH:'warehouse.test@aba.vn',SALES:'sales.test@aba.vn'}
b64=lambda b: base64.urlsafe_b64encode(b).rstrip(b'=').decode()
def jwt(uid):
    h=b64(json.dumps({"alg":"HS256","typ":"JWT"}).encode()); exp=int(time.time())+86400
    p=b64(json.dumps({"sub":uid,"role":"authenticated","aud":"authenticated","exp":exp,"email":EMAIL[uid]}).encode())
    return f"{h}.{p}.{b64(hmac.new(SECRET,f'{h}.{p}'.encode(),hashlib.sha256).digest())}", exp
def sql(q):
    r=subprocess.run(['su','postgres','-c','psql -X -q -t -A -d aba_test'],input=q,capture_output=True,text=True); return (r.stdout+r.stderr).strip()
def cho_db(q,mong,t=6):
    d=time.time()+t; v=''
    while time.time()<d:
        v=sql(q)
        if v==mong: return v
        zz(0.3)
    return v
def reset(): sql(open('/home/claude/test/reset-du-lieu.sql').read())
SUPA_JS=open('/home/claude/test/node_modules/@supabase/supabase-js/dist/umd/supabase.js').read()
CONFIG='window.APP_CONFIG={SUPABASE_URL:"http://localhost:54321",SUPABASE_ANON_KEY:"test-anon-key"};'
KQ=[]
CUR=[None]
def zz(sec): CUR[0].wait_for_timeout(int(sec*1000))
def ghi(ma,mota,dung,chi_tiet=''): KQ.append((ma,mota,'PASS' if dung else 'FAIL',chi_tiet)); print(('PASS' if dung else 'FAIL'),ma,mota,('['+str(chi_tiet)[:140]+']') if chi_tiet else '',flush=True)

def mo_trang(br, uid, rong=1280, cao=900):
    ctx=br.new_context(viewport={'width':rong,'height':cao}); tok,exp=jwt(uid)
    phien={"access_token":tok,"token_type":"bearer","expires_in":86400,"expires_at":exp,"refresh_token":"x","user":{"id":uid,"aud":"authenticated","role":"authenticated","email":EMAIL[uid],"app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}}
    ctx.add_init_script(f"localStorage.setItem('sb-localhost-auth-token', {json.dumps(json.dumps(phien))});")
    pg=ctx.new_page(); loi=[]; CUR[0]=pg
    pg.on('pageerror',lambda e: loi.append('pageerror: '+str(e)))
    pg.on('console',lambda m: loi.append('console.error: '+m.text) if m.type=='error' and 'Failed to load resource' not in m.text and 'ERR_' not in m.text else None)
    def route(r):
        u=r.request.url
        if 'cdn.jsdelivr.net/npm/@supabase/supabase-js' in u: return r.fulfill(status=200,content_type='application/javascript',body=SUPA_JS)
        if u.endswith('/config.js'): return r.fulfill(status=200,content_type='application/javascript',body=CONFIG)
        if u.startswith('http://127.0.0.1:8080') or u.startswith('http://localhost:8080') or u.startswith('http://localhost:54321'): return r.continue_()
        return r.abort()
    pg.route('**/*',route)
    pg.goto('http://localhost:8080/staff/phan-quyen.html'); return ctx,pg,loi
def cho_bang(pg):
    pg.wait_for_selector('.pq-table', timeout=15000); pg.wait_for_load_state('networkidle'); zz(1.0)
def tom_tat(pg): return pg.evaluate("""()=>({
  khoi: !!document.querySelector('#khoiAdminGoc'),
  khoiText: (document.querySelector('#khoiAdminGoc')||{}).innerText||'',
  khoiDieuKhien: document.querySelectorAll('#khoiAdminGoc select,#khoiAdminGoc button,#khoiAdminGoc [data-active],#khoiAdminGoc [data-role-select]').length,
  hang: [...document.querySelectorAll('.pq-table tbody tr')].map(r=>({ten:(r.querySelector('.pq-name')||{innerText:''}).innerText.replace(/\\n/g,' | '),
        select:[...r.querySelectorAll('select')].map(s=>[...s.options].map(o=>o.value+':'+o.text)), tuDoi:/Không tự đổi/.test(r.innerText),
        nghi: !!r.querySelector('[data-active]')}))})""")
BA_VAI_TRO=['admin:Quản trị viên','warehouse:Thủ kho','sales:Kinh doanh']

with sync_playwright() as p:
    br=p.chromium.launch()
    # ===== U1-U4: Admin gốc đăng nhập =====
    reset(); ctx,pg,loi=mo_trang(br,ADMIN); cho_bang(pg); s=tom_tat(pg)
    ghi('U1','Admin gốc: có khối "Admin gốc — Chủ hệ thống" riêng',s['khoi'] and 'Admin gốc' in s['khoiText'] and 'haha1@gmail.com' in s['khoiText'] and '(Bạn)' in s['khoiText'],s['khoiText'].replace('\n',' | '))
    ghi('U2','Khối Admin gốc không có nút/ô chọn thao tác nhân sự nào',s['khoiDieuKhien']==0,s['khoiDieuKhien'])
    ten=[h['ten'] for h in s['hang']]
    ghi('U3','Bảng nhân viên không chứa dòng Admin gốc; còn đủ 4 nhân viên khác',len(ten)==4 and not any('haha1' in t for t in ten),ten)
    drop=[h['select'] for h in s['hang'] if h['select']]
    ghi('U4','Dropdown đổi vai trò của MỌI nhân viên chỉ có đúng 3 vai trò: Quản trị viên, Thủ kho, Kinh doanh',len(drop)==4 and all(d==[BA_VAI_TRO] for d in drop),drop[:1])
    loc=pg.evaluate("[...document.querySelectorAll('#fRole option')].map(o=>o.value+':'+o.text)")
    ghi('U5','Ô lọc vai trò: Tất cả + đúng 3 vai trò, không vai trò nào khác',loc==['all:Tất cả vai trò']+BA_VAI_TRO,loc)
    pg.screenshot(path='/home/claude/test/anh-admin-goc-desktop.png',full_page=True)
    # đổi vai trò QTV Test bằng giao diện
    hang=pg.locator('.pq-table tbody tr',has_text='Quản Trị Viên Test'); hang.locator('select').focus(); pg.keyboard.press('ArrowDown'); pg.keyboard.press('ArrowDown'); zz(1.2)
    ghi('U6','UI: Admin gốc đổi vai trò Quản Trị Viên Test -> Kinh doanh (ghi vào DB)',cho_db(f"select vai_tro from public.ho_so_nhan_vien where id='{QTV}'",'sales')=='sales')
    cho_bang(pg); pg.on('dialog',lambda d: d.accept())
    pg.locator('.pq-table tbody tr',has_text='Quản Trị Viên Test').locator('[data-active]').click(); zz(1.2)
    ghi('U7','UI: Admin gốc cho Quản Trị Viên Test nghỉ việc',cho_db(f"select dang_lam_viec from public.ho_so_nhan_vien where id='{QTV}'",'f')=='f')
    pg.locator('.pq-nghi-box summary').click(); pg.locator('.pq-nghi-box tr',has_text='Quản Trị Viên Test').locator('[data-active]').click(); zz(1.2)
    ghi('U8','UI: khôi phục Quản Trị Viên Test sau khi nghỉ việc',cho_db(f"select dang_lam_viec from public.ho_so_nhan_vien where id='{QTV}'",'t')=='t')
    # duyệt nhân viên mới
    cho_bang(pg); pg.locator('[data-approve]').first.click(); zz(1.5)
    ghi('U9','UI: duyệt yêu cầu nhân viên mới -> có hồ sơ thường, không có cờ chủ hệ thống',cho_db("select vai_tro||'|'||la_chu_he_thong from public.ho_so_nhan_vien where ho_ten='Người Mới'",'sales|false')=='sales|false')
    cho_bang(pg)
    # tìm kiếm / lọc không làm lộ Admin gốc vào bảng
    pg.fill('#qStaff','Admin'); zz(0.4); t1=[h['ten'] for h in tom_tat(pg)['hang']]
    ghi('U10','Tìm "Admin": bảng không hiện Admin gốc (khối riêng vẫn ở trên)',not any('haha1' in x for x in t1) and tom_tat(pg)['khoi'],t1)
    pg.fill('#qStaff',''); pg.select_option('#fRole','admin'); zz(0.4); t2=[h['ten'] for h in tom_tat(pg)['hang']]
    ghi('U11','Lọc "Quản trị viên": chỉ còn admin thường, không có Admin gốc',len(t2)==0 or not any('haha1' in x for x in t2),t2)
    ghi('U12','Admin gốc: trang không có lỗi JS',not loi,loi); ctx.close()
    # ===== QTV Test (admin thường) =====
    reset(); ctx,pg,loi=mo_trang(br,QTV); cho_bang(pg); s=tom_tat(pg)
    ghi('V1','Quản Trị Viên Test: thấy khối Admin gốc, không có "(Bạn)", không có thao tác',s['khoi'] and '(Bạn)' not in s['khoiText'] and s['khoiDieuKhien']==0,s['khoiText'].replace('\n',' | '))
    ten=[h['ten'] for h in s['hang']]; tu=[h for h in s['hang'] if 'Quản Trị Viên Test' in h['ten']]
    ghi('V2','Quản Trị Viên Test: nằm trong bảng như nhân viên thường, không tự đổi vai trò mình',len(tu)==1 and tu[0]['tuDoi'] and not tu[0]['select'],tu)
    khac=[h for h in s['hang'] if 'Quản Trị Viên Test' not in h['ten']]
    ghi('V3','Quản Trị Viên Test: nhân viên khác có dropdown 3 vai trò + nút Cho nghỉ việc',len(khac)==3 and all(h['select']==[BA_VAI_TRO] and h['nghi'] for h in khac),[h['select'] for h in khac][:1])
    pg.screenshot(path='/home/claude/test/anh-qtv-desktop.png',full_page=True)
    pg.locator('.pq-table tbody tr',has_text='Nhân Viên Kinh Doanh').locator('select').focus(); pg.keyboard.press('ArrowUp'); zz(1.2)
    ghi('V4','UI: Quản Trị Viên Test đổi vai trò nhân viên khác',cho_db(f"select vai_tro from public.ho_so_nhan_vien where id='{SALES}'",'warehouse')=='warehouse')
    cho_bang(pg); pg.on('dialog',lambda d: d.accept()); pg.locator('.pq-table tbody tr',has_text='Nhân Viên Kinh Doanh').locator('[data-active]').click(); zz(1.2)
    ghi('V5','UI: Quản Trị Viên Test cho nhân viên khác nghỉ việc',cho_db(f"select dang_lam_viec from public.ho_so_nhan_vien where id='{SALES}'",'f')=='f')
    # TẤN CÔNG GỌI THẲNG API bằng đúng client + JWT của Quản Trị Viên Test
    atk=pg.evaluate("""async (admin)=>{
      const { supabase } = await import('/js/dung-chung/core.js'); const kq={};
      const bat=async(ten,p)=>{ const r=await p; kq[ten]={loi:r.error?r.error.message:null,soDong:(r.data||[]).length}; };
      await bat('doiVaiTro', supabase.from('ho_so_nhan_vien').update({vai_tro:'sales'}).eq('id',admin).select());
      await bat('nghiViec',  supabase.from('ho_so_nhan_vien').update({dang_lam_viec:false}).eq('id',admin).select());
      await bat('doiTen',    supabase.from('ho_so_nhan_vien').update({ho_ten:'Hacker'}).eq('id',admin).select());
      await bat('xoa',       supabase.from('ho_so_nhan_vien').delete().eq('id',admin).select());
      await bat('boCo',      supabase.from('ho_so_nhan_vien').update({la_chu_he_thong:false}).eq('id',admin).select());
      await bat('tuGanCo',   supabase.from('ho_so_nhan_vien').update({la_chu_he_thong:true}).eq('id','"""+QTV+"""').select());
      await bat('chenCo',    supabase.from('ho_so_nhan_vien').insert({id:'11111111-1111-1111-1111-111111111111',ho_ten:'X',vai_tro:'admin',la_chu_he_thong:true}).select());
      return kq; }""",ADMIN)
    for k,mota in (('doiVaiTro','đổi vai trò Admin gốc'),('nghiViec','cho Admin gốc nghỉ việc'),('doiTen','đổi họ tên Admin gốc'),('xoa','xoá Admin gốc'),('boCo','bỏ cờ chủ hệ thống'),('tuGanCo','tự gán cờ chủ hệ thống'),('chenCo','chèn hồ sơ có cờ chủ hệ thống')):
        ghi('W-'+k,f'API thật (JWT của Quản Trị Viên Test): {mota} -> bị từ chối',atk[k]['loi'] is not None and atk[k]['soDong']==0,atk[k]['loi'])
    st=sql(f"select ho_ten||'|'||vai_tro||'|'||dang_lam_viec||'|'||la_chu_he_thong from public.ho_so_nhan_vien where id='{ADMIN}'")
    ghi('W-bao-toan','Sau 7 đòn tấn công: Admin gốc nguyên vẹn trong DB',st=='Admin|admin|true|true',st)
    ghi('V6','Quản Trị Viên Test: trang không có lỗi JS',not loi,loi); ctx.close()
    # ===== Admin gốc gọi API thẳng để tự phá mình =====
    reset(); ctx,pg,loi=mo_trang(br,ADMIN); cho_bang(pg)
    atk=pg.evaluate("""async (admin)=>{ const { supabase } = await import('/js/dung-chung/core.js'); const kq={};
      const bat=async(ten,p)=>{ const r=await p; kq[ten]={loi:r.error?r.error.message:null,soDong:(r.data||[]).length}; };
      await bat('tuDoiVaiTro', supabase.from('ho_so_nhan_vien').update({vai_tro:'sales'}).eq('id',admin).select());
      await bat('tuNghi',      supabase.from('ho_so_nhan_vien').update({dang_lam_viec:false}).eq('id',admin).select());
      await bat('tuXoa',       supabase.from('ho_so_nhan_vien').delete().eq('id',admin).select());
      await bat('tuDoiTen',    supabase.from('ho_so_nhan_vien').update({ho_ten:'Admin (chủ)'}).eq('id',admin).select());
      return kq; }""",ADMIN)
    for k,mota,mong in (('tuDoiVaiTro','Admin gốc tự đổi vai trò',False),('tuNghi','Admin gốc tự nghỉ việc',False),('tuXoa','Admin gốc tự xoá mình',False),('tuDoiTen','Admin gốc tự đổi họ tên (được phép)',True)):
        ghi('X-'+k,f'API thật: {mota}',(atk[k]['loi'] is None and atk[k]['soDong']==1) if mong else (atk[k]['loi'] is not None),atk[k]['loi'])
    ctx.close()
    # ===== Nhân viên không phải admin =====
    reset(); ctx,pg,loi=mo_trang(br,WH); pg.wait_for_selector('.denied',timeout=15000)
    ghi('Y1','Thủ kho mở trang Phân quyền: bị chặn "Không đủ quyền", không thấy khối Admin gốc',('Không đủ quyền' in pg.inner_text('.denied')) and not pg.query_selector('#khoiAdminGoc'),pg.inner_text('.denied')[:60]); ctx.close()
    # ===== Điện thoại =====
    reset(); ctx,pg,loi=mo_trang(br,ADMIN,rong=390,cao=800); cho_bang(pg)
    rongTrang=pg.evaluate("document.documentElement.scrollWidth"); pg.evaluate("document.querySelector('#khoiAdminGoc').style.display='none'"); rongKhong=pg.evaluate("document.documentElement.scrollWidth"); pg.evaluate("document.querySelector('#khoiAdminGoc').style.display=''"); print('  (đo tràn ngang: có khối=',rongTrang,' ẩn khối=',rongKhong,')'); rk=pg.evaluate("document.querySelector('#khoiAdminGoc').getBoundingClientRect().right"); ghi('Z1','Màn 390px: khối Admin gốc hiển thị và nằm gọn trong màn hình (trang tràn ngang 618px là sẵn có do bảng, ẩn khối vẫn 618px)',pg.is_visible('#khoiAdminGoc') and rk<=390 and rongTrang==rongKhong,f'khối right={rk:.0f}, trang={rongTrang}, ẩn khối={rongKhong}')
    pg.screenshot(path='/home/claude/test/anh-admin-goc-dienthoai.png'); ctx.close(); br.close()
n=len(KQ); ok=sum(1 for k in KQ if k[2]=='PASS'); print(f"\nTỔNG UI: {ok}/{n} PASS, {n-ok} FAIL"); sys.exit(0 if ok==n else 1)
