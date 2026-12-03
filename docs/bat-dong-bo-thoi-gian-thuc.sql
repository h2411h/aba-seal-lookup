-- bat-dong-bo-thoi-gian-thuc.sql — bật Realtime cho 7 bảng mà khu vực nhân viên cần theo dõi.
-- ĐÃ ĐƯỢC ÁP DỤNG trên Supabase "Aba s2" ngày 26/11/2026 (migration bat_dong_bo_thoi_gian_thuc_khu_vuc_nhan_vien).
-- File này chỉ để lưu trữ / cài cho project khác. (Bảng don_hang đã bật ở lần trước: docs/bat-realtime-don-hang.sql.)
--
-- LÝ DO: các trang nhân viên chỉ tải dữ liệu 1 lần lúc mở; muốn tự cập nhật phải được DB phát sự kiện. Trước đây publication
-- supabase_realtime chỉ có don_hang (sau lần sửa trước), yeu_cau_bao_gia và tin_nhan_ho_tro.
--
-- 7 BẢNG THÊM VÀO và trang dùng chúng:
--   ton_kho, giao_dich_kho ........ Kho hàng, Hạn lưu kho, Sản phẩm (tồn), Bảng điều khiển, số đỏ thanh bên
--   hang_cho_ve_kho, yeu_cau_tra_hang ... số đỏ thanh bên, Thông báo, Đơn hàng
--   khach_hang .................... Khách hàng
--   quy_tac_chiet_khau ............ Chiết khấu số lượng
--   yeu_cau_dang_ky_nhan_vien ..... Phân quyền, Thông báo, Bảng điều khiển, số đỏ thanh bên
--
-- CỐ Ý KHÔNG BẬT: san_pham (có cột giá nội bộ; sua-bao-mat-aba.sql hạn chế theo cột nhưng Realtime gửi cả dòng, không tôn trọng
-- quyền theo cột) và ho_so_nhan_vien. Hai bảng này cập nhật khi quay lại tab sau >1 phút hoặc sau thao tác của chính người dùng.
--
-- PHẠM VI ẢNH HƯỞNG: chỉ thêm bảng vào publication. KHÔNG đổi RLS, policy, trigger, quyền, schema. Realtime vẫn lọc theo RLS sẵn có
-- (đã kiểm tra: cả 8 bảng liên quan đều bật RLS): người nhận chỉ nhận những dòng mà SELECT thường cũng cho họ đọc.
-- Chạy lại nhiều lần an toàn.

do $$
declare b text;
begin
  foreach b in array array['ton_kho','giao_dich_kho','hang_cho_ve_kho','yeu_cau_tra_hang','khach_hang','quy_tac_chiet_khau','yeu_cau_dang_ky_nhan_vien']
  loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = b) then
      execute format('alter publication supabase_realtime add table public.%I', b);
    end if;
  end loop;
end $$;

-- KIỂM TRA: select tablename from pg_publication_tables where pubname = 'supabase_realtime' order by 1;
--   phải có: don_hang, giao_dich_kho, hang_cho_ve_kho, khach_hang, quy_tac_chiet_khau, tin_nhan_ho_tro, ton_kho, yeu_cau_bao_gia,
--   yeu_cau_dang_ky_nhan_vien, yeu_cau_tra_hang   — và KHÔNG có san_pham.

-- HOÀN TÁC (bỏ comment rồi chạy; các trang quay về chỉ cập nhật khi tải lại / quay lại tab sau >1 phút):
-- alter publication supabase_realtime drop table public.ton_kho, public.giao_dich_kho, public.hang_cho_ve_kho, public.yeu_cau_tra_hang,
--   public.khach_hang, public.quy_tac_chiet_khau, public.yeu_cau_dang_ky_nhan_vien;
