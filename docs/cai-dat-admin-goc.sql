-- cai-dat-admin-goc.sql — CÀI ĐẶT DUY NHẤT cho tính năng "Admin gốc (chủ hệ thống)".
-- Chạy 1 lần trong Supabase -> SQL Editor (project "Aba s2"). Chạy lại nhiều lần vẫn an toàn.
--
-- THỨ TỰ: cập nhật mã giao diện (thư mục aba-v59 mới) TRƯỚC hoặc SAU đều được — giao diện cũ vẫn chạy với DB mới,
-- nhưng chỉ giao diện mới mới hiển thị khối "Admin gốc" riêng.
--
-- File này làm 6 việc, tất cả trong MỘT giao dịch (lỗi ở bất kỳ bước nào => không thay đổi gì):
--   1. Thêm cột ho_so_nhan_vien.la_chu_he_thong (mặc định false).
--   2. Gán cờ cho đúng 1 tài khoản: Admin (haha1@gmail.com) — kiểm tra kỹ trước khi gán.
--   3. Đảm bảo CHỈ CÓ 1 Admin gốc (chỉ mục duy nhất) và Admin gốc luôn là admin + đang làm việc (ràng buộc CHECK).
--   4. Viết lại trigger bao_ve_phan_quyen(): chặn mọi thao tác của người dùng ứng dụng làm mất/ảnh hưởng Admin gốc.
--   5. Thu hồi quyền ghi cột la_chu_he_thong của anon/authenticated (người dùng ứng dụng không thể gán cờ).
--   6. Tự kiểm tra kết quả; sai điều gì thì huỷ toàn bộ.
--
-- "Người dùng ứng dụng" = request đi qua API Supabase bằng khoá anon/đăng nhập (role anon / authenticated).
-- SQL Editor (postgres) và service_role (khoá bí mật phía máy chủ) KHÔNG phải người dùng ứng dụng: được qua trigger,
-- để chủ dự án luôn có đường khôi phục. Riêng ràng buộc CHECK + chỉ mục duy nhất áp dụng cho MỌI vai trò.
--
-- Hoàn tác: xem khối chú thích cuối file.

begin;

-- ============================================================
-- 1. CỘT CỜ
-- ============================================================
alter table public.ho_so_nhan_vien
  add column if not exists la_chu_he_thong boolean not null default false;

comment on column public.ho_so_nhan_vien.la_chu_he_thong is
  'true = Admin gốc / chủ hệ thống (duy nhất). Người dùng ứng dụng không gán/đổi được; chỉ SQL Editor hoặc service_role.';

-- ============================================================
-- 2. GÁN CỜ CHO ĐÚNG 1 TÀI KHOẢN (kiểm tra trước, sai thì dừng)
-- ============================================================
do $$
declare
  v_id    constant uuid := 'd0c5121d-0d73-4fd7-8e8b-c70de457951e';   -- tài khoản Admin (haha1@gmail.com) đang dùng làm chủ hệ thống
  v_email constant text := 'haha1@gmail.com';
begin
  if not exists (select 1 from public.ho_so_nhan_vien
                 where id = v_id and vai_tro = 'admin' and dang_lam_viec) then
    raise exception 'Dừng cài đặt: không thấy tài khoản % (id %) là Quản trị viên đang làm việc. Chưa thay đổi gì.', v_email, v_id;
  end if;

  if not exists (select 1 from auth.users where id = v_id and lower(email) = lower(v_email)) then
    raise exception 'Dừng cài đặt: id % không khớp email % trong auth.users. Chưa thay đổi gì.', v_id, v_email;
  end if;

  if exists (select 1 from public.ho_so_nhan_vien where la_chu_he_thong and id <> v_id) then
    raise exception 'Dừng cài đặt: đã có một Admin gốc khác. Không tự ý chuyển quyền chủ hệ thống.';
  end if;

  update public.ho_so_nhan_vien set la_chu_he_thong = true where id = v_id and not la_chu_he_thong;
end $$;

-- ============================================================
-- 3. CHỈ 1 ADMIN GỐC + LUÔN LÀ ADMIN ĐANG LÀM VIỆC (áp dụng cho mọi vai trò, kể cả SQL Editor)
-- ============================================================
create unique index if not exists ho_so_nhan_vien_chu_he_thong_duy_nhat
  on public.ho_so_nhan_vien ((true)) where la_chu_he_thong;

alter table public.ho_so_nhan_vien drop constraint if exists ho_so_nhan_vien_chu_he_thong_hop_le;
alter table public.ho_so_nhan_vien add constraint ho_so_nhan_vien_chu_he_thong_hop_le
  check (not la_chu_he_thong or (vai_tro = 'admin' and dang_lam_viec));

-- ============================================================
-- 4. TRIGGER BẢO VỆ (giữ tên cũ bao_ve_phan_quyen nên trigger trg_bao_ve_phan_quyen tự dùng bản mới)
--    Giữ NGUYÊN các luật cũ: chỉ admin được ghi; không tự xoá mình; không tự đổi vai trò/trạng thái của mình.
--    THÊM các luật về Admin gốc.
-- ============================================================
create or replace function public.bao_ve_phan_quyen()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_la_nguoi_dung_ung_dung boolean :=
        coalesce(current_setting('role', true), '') in ('anon', 'authenticated')
        or auth.uid() is not null;
begin
  -- SQL Editor (postgres) / service_role: không phải người dùng ứng dụng => cho qua.
  if not v_la_nguoi_dung_ung_dung then
    return coalesce(new, old);
  end if;

  -- Luật cũ: chỉ Quản trị viên đang làm việc mới được ghi bảng này.
  if auth.uid() is null or not public.la_quan_tri_hien_tai() then
    raise exception 'Không đủ quyền';
  end if;

  if tg_op = 'INSERT' then
    if new.la_chu_he_thong then
      raise exception 'Không ai được gán cờ chủ hệ thống (Admin gốc)';
    end if;
    return new;

  elsif tg_op = 'DELETE' then
    if old.la_chu_he_thong then
      raise exception 'Không thể xoá Admin gốc (chủ hệ thống)';
    end if;
    if old.id = auth.uid() then
      raise exception 'Không thể tự xoá chính mình';
    end if;
    return old;

  else -- UPDATE
    if new.la_chu_he_thong is distinct from old.la_chu_he_thong then
      raise exception 'Không ai được thêm, bỏ hay đổi cờ chủ hệ thống (Admin gốc)';
    end if;

    if old.la_chu_he_thong then
      -- Hồ sơ Admin gốc: người khác (kể cả Quản trị viên khác) không được sửa gì cả.
      if old.id is distinct from auth.uid() then
        raise exception 'Không thể sửa hồ sơ Admin gốc (chủ hệ thống)';
      end if;
      -- Chính Admin gốc cũng không được tự đổi mã tài khoản / vai trò / trạng thái làm việc.
      if new.id is distinct from old.id
         or new.vai_tro is distinct from old.vai_tro
         or new.dang_lam_viec is distinct from old.dang_lam_viec then
        raise exception 'Admin gốc không thể bị đổi vai trò, cho nghỉ việc hay đổi mã tài khoản';
      end if;
      return new;
    end if;

    -- Luật cũ: không tự đổi vai trò / trạng thái của chính mình.
    if (new.vai_tro is distinct from old.vai_tro or new.dang_lam_viec is distinct from old.dang_lam_viec)
       and old.id = auth.uid() then
      raise exception 'Không thể tự đổi vai trò / trạng thái của chính mình';
    end if;
    return new;
  end if;
end
$function$;

-- ============================================================
-- 5. QUYỀN CỘT: người dùng ứng dụng không ghi được la_chu_he_thong (lớp bảo vệ thứ 2, ngoài trigger)
--    anon không cần ghi bảng này (RLS vốn đã chặn) nên thu hồi hết quyền ghi; authenticated chỉ ghi 6 cột cũ.
-- ============================================================
revoke insert, update, delete, truncate on public.ho_so_nhan_vien from anon;
revoke insert, update, truncate on public.ho_so_nhan_vien from authenticated;   -- authenticated vẫn giữ DELETE (Quản trị viên xoá nhân viên; trigger + RLS kiểm soát)
grant insert (id, ho_ten, vai_tro, ngay_tao, dang_lam_viec, email),
      update (id, ho_ten, vai_tro, ngay_tao, dang_lam_viec, email)
  on public.ho_so_nhan_vien to authenticated;

-- ============================================================
-- 6. TỰ KIỂM TRA (sai điều gì thì huỷ cả giao dịch, không thay đổi gì)
-- ============================================================
do $$
begin
  if (select count(*) from public.ho_so_nhan_vien where la_chu_he_thong) <> 1 then
    raise exception 'Tự kiểm tra thất bại: phải có đúng 1 Admin gốc';
  end if;
  if not exists (select 1 from public.ho_so_nhan_vien
                 where la_chu_he_thong and vai_tro = 'admin' and dang_lam_viec) then
    raise exception 'Tự kiểm tra thất bại: Admin gốc phải là admin đang làm việc';
  end if;
  if has_column_privilege('authenticated', 'public.ho_so_nhan_vien', 'la_chu_he_thong', 'update')
     or has_column_privilege('authenticated', 'public.ho_so_nhan_vien', 'la_chu_he_thong', 'insert')
     or has_column_privilege('anon', 'public.ho_so_nhan_vien', 'la_chu_he_thong', 'update')
     or has_column_privilege('anon', 'public.ho_so_nhan_vien', 'la_chu_he_thong', 'insert') then
    raise exception 'Tự kiểm tra thất bại: anon/authenticated vẫn ghi được cột la_chu_he_thong';
  end if;
  if not has_column_privilege('authenticated', 'public.ho_so_nhan_vien', 'vai_tro', 'update')
     or not has_column_privilege('authenticated', 'public.ho_so_nhan_vien', 'dang_lam_viec', 'update') then
    raise exception 'Tự kiểm tra thất bại: authenticated mất quyền ghi cột cũ (vai_tro/dang_lam_viec)';
  end if;
  if position('la_chu_he_thong' in pg_get_functiondef('public.bao_ve_phan_quyen()'::regprocedure)) = 0 then
    raise exception 'Tự kiểm tra thất bại: trigger bao_ve_phan_quyen chưa phải bản mới';
  end if;
  if not exists (select 1 from pg_trigger
                 where tgrelid = 'public.ho_so_nhan_vien'::regclass and tgname = 'trg_bao_ve_phan_quyen' and not tgisinternal) then
    raise exception 'Tự kiểm tra thất bại: thiếu trigger trg_bao_ve_phan_quyen';
  end if;
end $$;

commit;

-- KIỂM TRA SAU KHI CHẠY (Admin gốc phải đúng 1 dòng, là haha1@gmail.com):
-- select id, ho_ten, email, vai_tro, dang_lam_viec, la_chu_he_thong from public.ho_so_nhan_vien where la_chu_he_thong;

-- ============================================================
-- HOÀN TÁC (bỏ comment rồi chạy nếu muốn quay về như trước khi cài; đưa trigger về đúng bản cũ)
-- ============================================================
-- begin;
-- create or replace function public.bao_ve_phan_quyen() returns trigger language plpgsql security definer set search_path to 'public' as $f$
-- begin
--   if auth.uid() is null then return coalesce(new, old); end if;
--   if not public.la_quan_tri_hien_tai() then raise exception 'Không đủ quyền'; end if;
--   if tg_op = 'DELETE' then
--     if old.id = auth.uid() then raise exception 'Không thể tự xoá chính mình'; end if;
--     return old;
--   elsif tg_op = 'UPDATE' then
--     if (new.vai_tro is distinct from old.vai_tro or new.dang_lam_viec is distinct from old.dang_lam_viec)
--        and old.id = auth.uid() then
--       raise exception 'Không thể tự đổi vai trò / trạng thái của chính mình';
--     end if;
--     return new;
--   end if;
--   return new;
-- end $f$;
-- alter table public.ho_so_nhan_vien drop constraint if exists ho_so_nhan_vien_chu_he_thong_hop_le;
-- drop index if exists public.ho_so_nhan_vien_chu_he_thong_duy_nhat;
-- alter table public.ho_so_nhan_vien drop column if exists la_chu_he_thong;
-- grant insert, update, delete on public.ho_so_nhan_vien to anon;
-- grant insert, update on public.ho_so_nhan_vien to authenticated;
-- commit;
