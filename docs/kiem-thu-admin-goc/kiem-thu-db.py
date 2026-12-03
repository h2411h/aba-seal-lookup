# Kiểm thử tầng CSDL: PostgreSQL 16 thật, schema sao chép từ DB "Aba s2", chạy qua role anon/authenticated/service_role + JWT giả lập.
import subprocess, json, sys
ADMIN='d0c5121d-0d73-4fd7-8e8b-c70de457951e'; QTV='b48d13f3-092b-4574-91b8-3f3e3931a211'
WH='d0c452f2-2b6f-45b9-9e87-70dc1aa385f1'; SALES='f2fc2ec0-5847-40dd-a583-84a365a55b68'; BANK='2c7af81f-49dd-4788-afc9-6e1cd7d23603'
NEW='11111111-1111-1111-1111-111111111111'
DB=sys.argv[1] if len(sys.argv)>1 else 'aba_test'
def run(role, uid, sql, pre=''):
    claims={"role":role}
    if uid: claims["sub"]=uid
    script=f"""begin;
{pre}
set local role {role};
select set_config('request.jwt.claims', '{json.dumps(claims)}', true);
{sql}
rollback;"""
    p=subprocess.run(['su','postgres','-c',f'psql -X -q -t -A -d {DB} -v ON_ERROR_STOP=1'],input=script,capture_output=True,text=True)
    out=(p.stdout+p.stderr).strip()
    out='\n'.join(l for l in out.splitlines() if not l.startswith('{"') and l.strip())
    return p.returncode, out
R=[]
def t(ma, mota, role, uid, sql, ky_vong, pre='', co=None):
    """ky_vong: 'loi:<chuoi>' (phải lỗi và chứa chuỗi) | 'ok' (không lỗi) | 'khong_doi' (không lỗi nhưng 0 dòng bị ảnh hưởng)"""
    rc,out=run(role,uid,sql,pre)
    if ky_vong.startswith('loi:'):
        dung = rc!=0 and ky_vong[4:].lower() in out.lower()
    elif ky_vong=='ok':
        dung = rc==0 and (co is None or co in out)
    elif ky_vong=='khong_doi':
        dung = rc==0 and out.strip().split('\n')[-1].strip() in ('0','')
    R.append((ma,mota,'PASS' if dung else 'FAIL',out.split('\n')[-1][:110] if out else '(không lỗi, không dữ liệu)'))
def owner_state(): return "reset role; select vai_tro||'|'||dang_lam_viec||'|'||la_chu_he_thong||'|'||ho_ten from public.ho_so_nhan_vien where id='%s';"%ADMIN
OWN="update public.ho_so_nhan_vien set %s where id='"+ADMIN+"';"
BOMKHO="delete from public.giao_dich_kho;"   # bỏ khoá ngoại để chứng minh trigger (không phải FK) mới là thứ chặn xoá

# ---------- A. Bảo vệ Admin gốc: Quản Trị Viên Test (admin thường) thử phá ----------
t('A1','QTV Test đổi vai trò Admin gốc -> sales','authenticated',QTV,OWN%"vai_tro='sales'",'loi:Không thể sửa hồ sơ Admin gốc')
t('A2','QTV Test cho Admin gốc nghỉ việc','authenticated',QTV,OWN%"dang_lam_viec=false",'loi:Không thể sửa hồ sơ Admin gốc')
t('A3','QTV Test xoá Admin gốc (đã gỡ khoá ngoại để trigger là thứ duy nhất chặn)','authenticated',QTV,"delete from public.ho_so_nhan_vien where id='%s';"%ADMIN,'loi:Không thể xoá Admin gốc',pre=BOMKHO)
t('A4','QTV Test đổi mã tài khoản (id) Admin gốc','authenticated',QTV,OWN%"id='%s'"%NEW,'loi:Không thể sửa hồ sơ Admin gốc')
t('A5','QTV Test đổi họ tên Admin gốc','authenticated',QTV,OWN%"ho_ten='Hacker'",'loi:Không thể sửa hồ sơ Admin gốc')
t('A6','QTV Test đổi email Admin gốc','authenticated',QTV,OWN%"email='x@x.vn'",'loi:Không thể sửa hồ sơ Admin gốc')
t('A7','QTV Test bỏ cờ chủ hệ thống của Admin gốc','authenticated',QTV,OWN%"la_chu_he_thong=false",'loi:permission denied')
t('A8','QTV Test tự gán cờ chủ hệ thống cho mình','authenticated',QTV,"update public.ho_so_nhan_vien set la_chu_he_thong=true where id='%s';"%QTV,'loi:permission denied')
t('A9','QTV Test gán cờ cho nhân viên Kinh doanh','authenticated',QTV,"update public.ho_so_nhan_vien set la_chu_he_thong=true where id='%s';"%SALES,'loi:permission denied')
t('A10','QTV Test thêm hồ sơ mới có cờ chủ hệ thống','authenticated',QTV,"insert into public.ho_so_nhan_vien(id,ho_ten,vai_tro,la_chu_he_thong) values('%s','X','admin',true);"%NEW,'loi:permission denied')
t('A11','QTV Test thêm hồ sơ mới thường (không cờ) — vẫn được','authenticated',QTV,"insert into public.ho_so_nhan_vien(id,ho_ten,vai_tro) values('%s','Mới','sales') returning email;"%NEW,'ok',co='moi@gmail.com')
# Admin gốc tự thao tác
t('A12','Admin gốc tự đổi vai trò của mình','authenticated',ADMIN,OWN%"vai_tro='sales'",'loi:không thể bị đổi vai trò')
t('A13','Admin gốc tự cho mình nghỉ việc','authenticated',ADMIN,OWN%"dang_lam_viec=false",'loi:không thể bị đổi vai trò')
t('A14','Admin gốc tự xoá mình','authenticated',ADMIN,"delete from public.ho_so_nhan_vien where id='%s';"%ADMIN,'loi:Không thể xoá Admin gốc',pre=BOMKHO)
t('A15','Admin gốc tự bỏ cờ','authenticated',ADMIN,OWN%"la_chu_he_thong=false",'loi:permission denied')
t('A16','Admin gốc tự đổi mã tài khoản','authenticated',ADMIN,OWN%"id='%s'"%NEW,'loi:không thể bị đổi vai trò')
t('A17','Admin gốc đổi họ tên của mình — vẫn được','authenticated',ADMIN,OWN%"ho_ten='Admin Mới'"+owner_state(),'ok',co='Admin Mới')
# Người không phải admin / khách
for ma,ten,uid in (('A18','Thủ kho',WH),('A19','Kinh doanh',SALES)):
    t(ma+'a',f'{ten} đổi vai trò Admin gốc (RLS chặn, 0 dòng)','authenticated',uid,"with u as (update public.ho_so_nhan_vien set vai_tro='sales' where id='%s' returning 1) select count(*) from u;"%ADMIN,'khong_doi')
    t(ma+'b',f'{ten} xoá Admin gốc (RLS chặn, 0 dòng)','authenticated',uid,"with u as (delete from public.ho_so_nhan_vien where id='%s' returning 1) select count(*) from u;"%ADMIN,'khong_doi',pre=BOMKHO)
t('A20','Khách chưa đăng nhập (anon) sửa hồ sơ nhân viên','anon',None,OWN%"vai_tro='sales'",'loi:permission denied')
t('A21','Khách chưa đăng nhập (anon) xoá hồ sơ nhân viên','anon',None,"delete from public.ho_so_nhan_vien;",'loi:permission denied')
t('A22','Khách chưa đăng nhập (anon) thấy danh sách nhân viên','anon',None,"select count(*) from public.ho_so_nhan_vien;",'khong_doi')
t('A23','authenticated TRUNCATE bảng','authenticated',QTV,"truncate public.ho_so_nhan_vien;",'loi:permission denied')
# ---------- B. Lớp trigger đứng một mình (giả lập RLS + quyền cột bị hỏng: role bypassrls, đủ quyền) ----------
PRE_FULL="reset role; do $$ begin if not exists(select 1 from pg_roles where rolname='kiem_thu_full') then create role kiem_thu_full nologin bypassrls; end if; end $$; grant usage on schema public, auth to kiem_thu_full; grant all on public.ho_so_nhan_vien, public.giao_dich_kho to kiem_thu_full; grant execute on all functions in schema public to kiem_thu_full; grant select on auth.users to kiem_thu_full;"
for ma,mota,sql,kv,pre in (
 ('B1','đổi vai trò Admin gốc',OWN%"vai_tro='sales'",'loi:Không thể sửa hồ sơ Admin gốc',''),
 ('B2','xoá Admin gốc',"delete from public.ho_so_nhan_vien where id='%s';"%ADMIN,'loi:Không thể xoá Admin gốc',BOMKHO),
 ('B3','bỏ cờ chủ hệ thống',OWN%"la_chu_he_thong=false",'loi:Không ai được thêm, bỏ hay đổi cờ',''),
 ('B4','tự gán cờ cho mình',"update public.ho_so_nhan_vien set la_chu_he_thong=true where id='%s';"%QTV,'loi:Không ai được thêm, bỏ hay đổi cờ',''),
 ('B5','thêm hồ sơ mới có cờ',"insert into public.ho_so_nhan_vien(id,ho_ten,vai_tro,la_chu_he_thong) values('%s','X','admin',true);"%NEW,'loi:Không ai được gán cờ',''),
 ('B6','đổi họ tên Admin gốc',OWN%"ho_ten='Hacker'",'loi:Không thể sửa hồ sơ Admin gốc','')):
    t(B:=ma,f'(chỉ trigger) QTV Test {mota}, dù RLS và quyền cột không còn chặn','kiem_thu_full',QTV,sql,kv,pre=PRE_FULL+pre)
# ---------- C. Ràng buộc áp dụng cả cho SQL Editor (postgres) ----------
def pg(ma,mota,sql,kv):
    rc,out=run('postgres',None,sql); 
    t_=kv; dung=(rc!=0 and kv[4:].lower() in out.lower()) if kv.startswith('loi:') else rc==0
    R.append((ma,mota,'PASS' if dung else 'FAIL',out.split('\n')[-1][:110]))
pg('C1','SQL Editor hạ vai trò Admin gốc (CHECK chặn)',OWN%"vai_tro='sales'",'loi:ho_so_nhan_vien_chu_he_thong_hop_le')
pg('C2','SQL Editor cho Admin gốc nghỉ việc (CHECK chặn)',OWN%"dang_lam_viec=false",'loi:ho_so_nhan_vien_chu_he_thong_hop_le')
pg('C3','SQL Editor gán cờ cho tài khoản thứ 2 (chỉ mục duy nhất chặn)',"update public.ho_so_nhan_vien set la_chu_he_thong=true where id='%s';"%QTV,'loi:ho_so_nhan_vien_chu_he_thong_duy_nhat')
pg('C4','SQL Editor đổi họ tên nhân viên thường (đường khôi phục vẫn mở)',"update public.ho_so_nhan_vien set ho_ten='Sửa' where id='%s';"%SALES,'ok')
t('C5','service_role đổi vai trò Admin gốc -> vẫn bị CHECK chặn','service_role',None,OWN%"vai_tro='sales'",'loi:ho_so_nhan_vien_chu_he_thong_hop_le')
t('C6','service_role đổi họ tên nhân viên (máy chủ tin cậy)','service_role',None,"update public.ho_so_nhan_vien set ho_ten='S' where id='%s';"%SALES,'ok')
# ---------- D. Quản Trị Viên Test vẫn là nhân viên thường, bị quản lý theo luật cũ ----------
t('D1','Admin gốc đổi vai trò QTV Test -> Kinh doanh','authenticated',ADMIN,"update public.ho_so_nhan_vien set vai_tro='sales' where id='%s' returning vai_tro;"%QTV,'ok',co='sales')
t('D2','Admin gốc cho QTV Test nghỉ việc','authenticated',ADMIN,"update public.ho_so_nhan_vien set dang_lam_viec=false where id='%s' returning dang_lam_viec;"%QTV,'ok',co='f')
t('D3','Admin gốc khôi phục QTV Test sau khi nghỉ','authenticated',ADMIN,"update public.ho_so_nhan_vien set dang_lam_viec=false where id='%s'; update public.ho_so_nhan_vien set dang_lam_viec=true where id='%s' returning dang_lam_viec;"%(QTV,QTV),'ok',co='t')
t('D4','Admin gốc xoá QTV Test (không còn dữ liệu tham chiếu)','authenticated',ADMIN,"with u as (delete from public.ho_so_nhan_vien where id='%s' returning 1) select count(*) from u;"%QTV,'ok',co='1')
t('D5','QTV Test đổi vai trò nhân viên khác (Kinh doanh -> Thủ kho)','authenticated',QTV,"update public.ho_so_nhan_vien set vai_tro='warehouse' where id='%s' returning vai_tro;"%SALES,'ok',co='warehouse')
t('D6','QTV Test cho nhân viên khác nghỉ việc','authenticated',QTV,"update public.ho_so_nhan_vien set dang_lam_viec=false where id='%s' returning dang_lam_viec;"%SALES,'ok',co='f')
t('D7','QTV Test xoá nhân viên thường','authenticated',QTV,"with u as (delete from public.ho_so_nhan_vien where id='%s' returning 1) select count(*) from u;"%BANK,'ok',co='1')
t('D8','QTV Test tự đổi vai trò của mình (luật cũ vẫn chặn)','authenticated',QTV,"update public.ho_so_nhan_vien set vai_tro='sales' where id='%s';"%QTV,'loi:Không thể tự đổi vai trò')
t('D9','QTV Test tự xoá mình (luật cũ vẫn chặn)','authenticated',QTV,"delete from public.ho_so_nhan_vien where id='%s';"%QTV,'loi:Không thể tự xoá',pre=BOMKHO)
t('D10','QTV Test hạ một Quản trị viên khác (admin thường) — vẫn được','authenticated',QTV,"insert into public.ho_so_nhan_vien(id,ho_ten,vai_tro) values('%s','QTV2','admin'); update public.ho_so_nhan_vien set vai_tro='sales' where id='%s' returning vai_tro;"%(NEW,NEW),'ok',co='sales')
t('D11','Vai trò ngoài 3 loại (technical) bị CSDL từ chối','authenticated',ADMIN,"update public.ho_so_nhan_vien set vai_tro='technical' where id='%s';"%WH,'loi:ho_so_nhan_vien_vai_tro_check')
t('D12','Duyệt nhân viên mới: Admin gốc thêm hồ sơ (id,ho_ten,vai_tro) + email tự điền','authenticated',ADMIN,"insert into public.ho_so_nhan_vien(id,ho_ten,vai_tro) values('%s','Mới','warehouse') returning email;"%NEW,'ok',co='moi@gmail.com')
t('D13','Nhân viên đọc được cờ chủ hệ thống (giao diện cần cột này)','authenticated',WH,"select ho_ten from public.ho_so_nhan_vien where la_chu_he_thong;",'ok',co='Admin')
t('D14','Nhân viên Kinh doanh (không phải admin) không sửa được ai','authenticated',SALES,"with u as (update public.ho_so_nhan_vien set ho_ten='h' where id='%s' returning 1) select count(*) from u;"%WH,'khong_doi')
t('D15','Admin gốc xem toàn bộ nhân viên','authenticated',ADMIN,"select count(*) from public.ho_so_nhan_vien;",'ok',co='5')
# ---------- E. Toàn vẹn sau tất cả: DB thật không bị đổi (mọi test đều rollback) ----------
rc,out=run('postgres',None,"select count(*)||'|'||string_agg(la_chu_he_thong::text,',') from public.ho_so_nhan_vien where la_chu_he_thong;")
R.append(('E1','Sau toàn bộ test: vẫn đúng 1 Admin gốc, dữ liệu gốc không đổi','PASS' if out.strip().endswith('1|true') else 'FAIL',out[-40:]))
n=len(R); ok=sum(1 for r in R if r[2]=='PASS')
for r in R: print(f"{r[2]:4} {r[0]:5} {r[1]}   [{r[3]}]")
print(f"\nTỔNG: {ok}/{n} PASS, {n-ok} FAIL")
sys.exit(0 if ok==n else 1)
