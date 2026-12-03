delete from public.yeu_cau_dang_ky_nhan_vien; delete from public.giao_dich_kho;
delete from public.ho_so_nhan_vien;
insert into public.ho_so_nhan_vien(id,ho_ten,vai_tro,ngay_tao,la_chu_he_thong) values
('d0c5121d-0d73-4fd7-8e8b-c70de457951e','Admin','admin','2026-07-31 05:06:54',true);
insert into public.ho_so_nhan_vien(id,ho_ten,vai_tro,ngay_tao) values
('d0c452f2-2b6f-45b9-9e87-70dc1aa385f1','Thủ Kho','warehouse','2026-07-31 05:16:13'),
('b48d13f3-092b-4574-91b8-3f3e3931a211','Quản Trị Viên Test','admin','2026-07-31 05:16:13'),
('f2fc2ec0-5847-40dd-a583-84a365a55b68','Nhân Viên Kinh Doanh','sales','2026-07-31 05:16:13'),
('2c7af81f-49dd-4788-afc9-6e1cd7d23603','B','warehouse','2026-08-11 06:23:08');
insert into public.yeu_cau_dang_ky_nhan_vien(tai_khoan_id,ho_ten,email,vai_tro_de_xuat,ghi_chu) values ('11111111-1111-1111-1111-111111111111','Người Mới','moi@gmail.com','sales','xin vào làm');
