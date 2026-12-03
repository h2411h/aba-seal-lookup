-- bảng rỗng mà thanh bên nhân viên đếm số việc (để trang chạy sạch, không lỗi 404)
create table if not exists public.don_hang (id uuid primary key default gen_random_uuid(), trang_thai text);
create table if not exists public.yeu_cau_tra_hang (id uuid primary key default gen_random_uuid(), trang_thai text);
create table if not exists public.hang_cho_ve_kho (id uuid primary key default gen_random_uuid(), trang_thai text);
create table if not exists public.yeu_cau_bao_gia (id uuid primary key default gen_random_uuid(), trang_thai text, tin_nhan_cuoi_luc timestamptz, nhan_vien_doc_luc timestamptz, tin_nhan_cuoi_boi text);
create table if not exists public.ton_kho (id uuid primary key default gen_random_uuid(), so_luong int);
grant select on public.don_hang, public.yeu_cau_tra_hang, public.hang_cho_ve_kho, public.yeu_cau_bao_gia, public.ton_kho to authenticated;
grant select on public.ho_so_nhan_vien to authenticator;
-- yêu cầu đăng ký chờ duyệt (để thử luồng Duyệt)
grant insert, update, select on public.yeu_cau_dang_ky_nhan_vien to authenticated;
