-- Mô phỏng nền Supabase + schema thật (sao chép từ DB "Aba s2" qua truy vấn chỉ-đọc)
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
  if not exists (select 1 from pg_roles where rolname='authenticator') then create role authenticator login password 'pw' noinherit; end if;
end $$;
grant anon, authenticated, service_role to authenticator;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'))::text $$;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

create table public.ho_so_nhan_vien (
  id uuid primary key references auth.users(id),
  ho_ten text, vai_tro text not null default 'sales',
  ngay_tao timestamptz not null default now(),
  dang_lam_viec boolean not null default true, email text,
  constraint ho_so_nhan_vien_vai_tro_check check (vai_tro = any (array['sales','warehouse','admin'])));
alter table public.ho_so_nhan_vien enable row level security;
grant select, insert, update, delete on public.ho_so_nhan_vien to anon, authenticated, service_role;

create function public.is_staff() returns boolean language sql stable security definer set search_path to 'public' as $$ select exists (select 1 from public.ho_so_nhan_vien where id = auth.uid() and dang_lam_viec); $$;
create function public.staff_role() returns text language sql stable security definer set search_path to 'public' as $$ select vai_tro from public.ho_so_nhan_vien where id = auth.uid() and dang_lam_viec; $$;
create function public.la_quan_tri_hien_tai() returns boolean language sql stable security definer set search_path to 'public' as $$ select coalesce((select true from public.ho_so_nhan_vien where id = auth.uid() and vai_tro = 'admin' and dang_lam_viec), false); $$;
create function public.dien_email_ho_so_nhan_vien() returns trigger language plpgsql security definer set search_path to 'public','auth' as $$ begin if new.email is null then select email into new.email from auth.users where id = new.id; end if; return new; end; $$;
create function public.bao_ve_phan_quyen() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then return coalesce(new, old); end if;
  if not public.la_quan_tri_hien_tai() then raise exception 'Không đủ quyền'; end if;
  if tg_op = 'DELETE' then
    if old.id = auth.uid() then raise exception 'Không thể tự xoá chính mình'; end if;
    return old;
  elsif tg_op = 'UPDATE' then
    if (new.vai_tro is distinct from old.vai_tro or new.dang_lam_viec is distinct from old.dang_lam_viec) and old.id = auth.uid() then
      raise exception 'Không thể tự đổi vai trò / trạng thái của chính mình'; end if;
    return new;
  end if;
  return new;
end $$;
create trigger trg_bao_ve_phan_quyen before insert or delete or update on public.ho_so_nhan_vien for each row execute function public.bao_ve_phan_quyen();
create trigger trg_dien_email_ho_so_nhan_vien before insert on public.ho_so_nhan_vien for each row execute function public.dien_email_ho_so_nhan_vien();
create policy staff_profiles_admin_delete on public.ho_so_nhan_vien for delete to public using (staff_role() = 'admin');
create policy staff_profiles_admin_insert on public.ho_so_nhan_vien for insert to public with check (staff_role() = 'admin');
create policy staff_profiles_admin_update on public.ho_so_nhan_vien for update to public using (staff_role() = 'admin');
create policy staff_profiles_all_staff_select on public.ho_so_nhan_vien for select to public using (is_staff());
create policy staff_profiles_self_select on public.ho_so_nhan_vien for select to public using ((select auth.uid()) = id);

-- bảng phụ có khoá ngoại tới ho_so_nhan_vien (giống DB thật)
create table public.giao_dich_kho (id serial primary key, nguoi_tao uuid references public.ho_so_nhan_vien(id));
create table public.yeu_cau_dang_ky_nhan_vien (id uuid primary key default gen_random_uuid(), tai_khoan_id uuid, ho_ten text, email text, vai_tro_de_xuat text, ghi_chu text, trang_thai text default 'pending', nguoi_duyet uuid references public.ho_so_nhan_vien(id), ngay_duyet timestamptz, ngay_tao timestamptz default now());
alter table public.yeu_cau_dang_ky_nhan_vien enable row level security;
grant select, insert, update on public.yeu_cau_dang_ky_nhan_vien to authenticated;
create policy yc_admin_all on public.yeu_cau_dang_ky_nhan_vien for all to authenticated using (la_quan_tri_hien_tai()) with check (la_quan_tri_hien_tai());

-- dữ liệu thật (id, email, vai trò) lấy từ DB thật
insert into auth.users(id,email) values
('d0c5121d-0d73-4fd7-8e8b-c70de457951e','haha1@gmail.com'),
('d0c452f2-2b6f-45b9-9e87-70dc1aa385f1','warehouse.test@aba.vn'),
('b48d13f3-092b-4574-91b8-3f3e3931a211','admin.test@aba.vn'),
('f2fc2ec0-5847-40dd-a583-84a365a55b68','sales.test@aba.vn'),
('2c7af81f-49dd-4788-afc9-6e1cd7d23603','bank@gmail.com'),
('11111111-1111-1111-1111-111111111111','moi@gmail.com');
insert into public.ho_so_nhan_vien(id,ho_ten,vai_tro,ngay_tao) values
('d0c5121d-0d73-4fd7-8e8b-c70de457951e','Admin','admin','2026-07-31 05:06:54'),
('d0c452f2-2b6f-45b9-9e87-70dc1aa385f1','Thủ Kho','warehouse','2026-07-31 05:16:13'),
('b48d13f3-092b-4574-91b8-3f3e3931a211','Quản Trị Viên Test','admin','2026-07-31 05:16:13'),
('f2fc2ec0-5847-40dd-a583-84a365a55b68','Nhân Viên Kinh Doanh','sales','2026-07-31 05:16:13'),
('2c7af81f-49dd-4788-afc9-6e1cd7d23603','B','warehouse','2026-08-11 06:23:08');
insert into public.giao_dich_kho(nguoi_tao) values ('d0c5121d-0d73-4fd7-8e8b-c70de457951e');
