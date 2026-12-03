-- bat-realtime-don-hang.sql — bật Realtime cho bảng don_hang.
-- ĐÃ ĐƯỢC ÁP DỤNG trên Supabase "Aba s2" ngày 26/11/2026 (migration bat_realtime_don_hang). File này chỉ để lưu trữ / cài cho project khác.
--
-- NGUYÊN NHÂN LỖI "đơn mới không tự hiện": publication supabase_realtime chỉ chứa yeu_cau_bao_gia và tin_nhan_ho_tro,
-- KHÔNG có don_hang. Code trang nhân viên (staff/don-hang/js/don-hang.js) và trang khách (customer/tai-khoan/js/tai-khoan.js) đã đăng ký
-- lắng nghe don_hang, nhưng DB không bao giờ phát sự kiện nên chỉ Ctrl+R (tải lại bằng truy vấn thường) mới thấy đơn.
--
-- PHẠM VI ẢNH HƯỞNG: chỉ thêm 1 bảng vào publication. KHÔNG đổi RLS, policy, trigger, quyền, schema.
-- Realtime vẫn lọc theo RLS sẵn có của don_hang: nhân viên sales/admin nhận mọi đơn, khách chỉ nhận đơn của mình, thủ kho/khách vãng lai không nhận gì.
-- Chạy lại nhiều lần an toàn.

do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'don_hang') then
    alter publication supabase_realtime add table public.don_hang;
  end if;
end $$;

-- KIỂM TRA: select tablename from pg_publication_tables where pubname = 'supabase_realtime';   -- phải có don_hang

-- HOÀN TÁC (bỏ comment rồi chạy; sau đó trang chỉ còn cập nhật khi tải lại như trước):
-- alter publication supabase_realtime drop table public.don_hang;
