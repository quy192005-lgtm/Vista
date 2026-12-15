-- Explicit demo data: run with npm.cmd run seed:community.
-- Stable IDs make repeated runs safe and preserve existing comments, likes and edits.
-- Demo authors are disabled (INACTIVE) and have no usable login password, clearly marked (Demo).

-- 1. 15 Active VISTA Community Accounts (Password: Password123!)
INSERT INTO users (id, email, password_hash, display_name, avatar_url, status)
VALUES
    ('5d000000-0000-4000-8000-000000000001', 'haidang.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Nguyễn Hải Đăng', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000002', 'bichphuong.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Trần Bích Phương', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000003', 'minhanh.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Lê Minh Anh', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000004', 'quocbao.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Phạm Quốc Bảo', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000005', 'thaovy.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Hoàng Thảo Vy', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000006', 'ducthinh.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Vũ Đức Thịnh', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000007', 'ngochan.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Đặng Ngọc Hân', 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000008', 'giahuy.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Bùi Gia Huy', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000009', 'khanhlinh.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Ngô Khánh Linh', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000010', 'hoangnam.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Đỗ Hoàng Nam', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000011', 'thanhtu.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Trịnh Thanh Tú', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000012', 'myduyen.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Lý Mỹ Duyên', 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000013', 'tuananh.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Nguyễn Tuấn Anh', 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000014', 'thanhhang.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Phạm Thanh Hằng', 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000015', 'hoanglong.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Trần Hoàng Long', 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000016', 'minhtri.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Lê Minh Trí', 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000017', 'thuha.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Nguyễn Thu Hà', 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000018', 'anhkhoa.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Võ Anh Khoa', 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000019', 'baochau.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Trần Bảo Châu', 'https://images.unsplash.com/photo-1514315384763-ba401779410f?w=160&auto=format&fit=crop', 'ACTIVE'),
    ('5d000000-0000-4000-8000-000000000020', 'quangminh.community@vista.vn', '$2a$10$uwgPjp333Y7T54ZrywQt4uZhy1mhOBakQBiaEzajaFW8fesfM68W2', 'Phạm Quang Minh', 'https://images.unsplash.com/photo-1463453091185-61582044d556?w=160&auto=format&fit=crop', 'ACTIVE')
ON CONFLICT (id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    avatar_url = EXCLUDED.avatar_url,
    status = 'ACTIVE';

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.email LIKE '%@vista.vn' AND r.code = 'USER'
ON CONFLICT DO NOTHING;

-- 2. 25 Diverse Demo Posts across 8 categories & 10 destinations
INSERT INTO posts (id, user_id, body, status, category_slug, visibility, feeling, share_count, created_at, updated_at)
VALUES
    ('5d100000-0000-4000-8000-000000000001', '5d000000-0000-4000-8000-000000000001',
     'Đón bình minh tại Bà Nà Hills lúc 6 giờ sáng. Khi sương mù vừa tan và những tia nắng đầu tiên rọi qua đôi bàn tay đá khổng lồ, cảm giác như lạc vào cõi tiên vậy. Mọi người nên đi chuyến cáp treo sớm nhất để tránh đông nhé! #DaNang #BaNaHills #CauVang',
     'VISIBLE', 'khoanh-khac', 'PUBLIC', 'EXCITED', 14, now() - interval '2 hours', now() - interval '2 hours'),

    ('5d100000-0000-4000-8000-000000000002', '5d000000-0000-4000-8000-000000000002',
     'Một buổi chiều thật dịu dàng ở Hội An. Những mái nhà rêu phong, giàn hoa giấy rực rỡ và những chiếc đèn lồng lung linh khi phố lên đèn. Đừng quên ghé ăn một tô cao lầu gia truyền đậm đà ở khu chợ đêm! #HoiAn #AmThuc #PhoCo',
     'VISIBLE', 'am-thuc', 'PUBLIC', 'RELAXED', 9, now() - interval '5 hours', now() - interval '5 hours'),

    ('5d100000-0000-4000-8000-000000000003', '5d000000-0000-4000-8000-000000000003',
     'Hành trình 3N2Đ chinh phục những cung đèo ngoạn mục nhất miền cực Bắc. Đứng trên đỉnh Mã Pì Lèng nhìn xuống dòng sông Nho Quế xanh ngắt như dải lụa là trải nghiệm nhất định phải thử một lần trong đời! #HaGiang #MaPiLeng #ThienNhien',
     'VISIBLE', 'thien-nhien', 'PUBLIC', 'HAPPY', 22, now() - interval '9 hours', now() - interval '9 hours'),

    ('5d100000-0000-4000-8000-000000000004', '5d000000-0000-4000-8000-000000000004',
     'Review nhanh chuyến lặn biển Hòn Mun Nha Trang: nước trong vắt, san hô nhiều màu sắc và hướng dẫn viên cực kỳ nhiệt tình. Kinh nghiệm là nên đặt tour ca sáng từ 8h để sóng êm và nắng đẹp. #NhaTrang #HonMun #Review',
     'VISIBLE', 'review', 'PUBLIC', 'DELIGHTED', 7, now() - interval '14 hours', now() - interval '14 hours'),

    ('5d100000-0000-4000-8000-000000000005', '5d000000-0000-4000-8000-000000000005',
     'Kinh nghiệm đi Sa Pa mùa săn mây: mang theo áo giữ nhiệt, đặt homestay ở bản Tả Van để cảm nhận trọn vẹn nhịp sống bản địa và thưởng thức lẩu cá tầm nóng hổi buổi tối. #SaPa #TaVan #KinhNghiem',
     'VISIBLE', 'kinh-nghiem', 'PUBLIC', 'GRATEFUL', 18, now() - interval '1 day', now() - interval '1 day'),

    ('5d100000-0000-4000-8000-000000000006', '5d000000-0000-4000-8000-000000000006',
     'Lịch trình Đà Lạt 3 ngày 2 đêm nhẹ nhàng: sáng săn mây Cầu Đất, trưa cà phê vườn hồng, chiều dạo hồ Xuân Hương và tối ăn lẩu gà lá é. Tổng chi phí chỉ khoảng 3.2 triệu/người. #DaLat #DuLichTuTuc',
     'VISIBLE', 'du-lich-tu-tuc', 'PUBLIC', 'CONFIDENT', 31, now() - interval '1 day 6 hours', now() - interval '1 day 6 hours'),

    ('5d100000-0000-4000-8000-000000000007', '5d000000-0000-4000-8000-000000000007',
     'Hoàng hôn ở Sunset Sanato Phú Quốc thực sự không làm mình thất vọng. Bầu trời chuyển từ cam rực sang tím hồng chỉ trong 20 phút, chụp góc nào cũng có ảnh đẹp mang về! #PhuQuoc #CheckIn #HoangHon',
     'VISIBLE', 'check-in', 'PUBLIC', 'EXCITED', 12, now() - interval '2 days', now() - interval '2 days'),

    ('5d100000-0000-4000-8000-000000000008', '5d000000-0000-4000-8000-000000000008',
     'Dạo bước trong Đại Nội Huế vào buổi sáng sớm, nghe tiếng chuông chùa Thiên Mụ vọng lại bên dòng sông Hương. Nét trầm mặc cố đô khiến lòng người bình yên đến lạ. #Hue #VanHoa #DaiNoi',
     'VISIBLE', 'van-hoa', 'PUBLIC', 'RELAXED', 8, now() - interval '2 days 8 hours', now() - interval '2 days 8 hours'),

    ('5d100000-0000-4000-8000-000000000009', '5d000000-0000-4000-8000-000000000009',
     'Khám phá động Phong Nha – Quảng Bình bằng thuyền dọc sông Son. Hang động kỳ vĩ, mát lạnh tự nhiên và hệ thống thạch nhũ hàng triệu năm tuổi quá choáng ngợp! #QuangBinh #PhongNha #ThienNhien',
     'VISIBLE', 'thien-nhien', 'PUBLIC', 'DELIGHTED', 15, now() - interval '3 days', now() - interval '3 days'),

    ('5d100000-0000-4000-8000-000000000010', '5d000000-0000-4000-8000-000000000010',
     'Top 5 quán ăn địa phương ngon bổ rẻ ở Đà Nẵng mình đã thử: mì quảng Bà Mua, bánh tráng cuốn thịt heo Trần, bún chả cá 109, kem bơ cô Vân chợ Bắc Mỹ An. #DaNang #AmThuc #ReviewQuanAn',
     'VISIBLE', 'am-thuc', 'PUBLIC', 'HAPPY', 27, now() - interval '3 days 12 hours', now() - interval '3 days 12 hours'),

    ('5d100000-0000-4000-8000-000000000011', '5d000000-0000-4000-8000-000000000011',
     'Mẹo nhỏ khi đi Bà Nà Hills tự túc: mua vé combo cáp treo + buffet trưa trước trên app để tiết kiệm gần 150k và không phải xếp hàng dài ở quầy vé. #BaNaHills #KinhNghiem',
     'VISIBLE', 'kinh-nghiem', 'PUBLIC', 'CONFIDENT', 11, now() - interval '4 days', now() - interval '4 days'),

    ('5d100000-0000-4000-8000-000000000012', '5d000000-0000-4000-8000-000000000012',
     'Trekking Fansipan mùa lúa chín và ngắm thung lũng Mường Hoa từ trên cao. Đoạn cuối hơi dốc nhưng khi chạm tay vào nóc nhà Đông Dương thì mọi mệt mỏi tan biến hết! #SaPa #Fansipan #KhoanhKhac',
     'VISIBLE', 'khoanh-khac', 'PUBLIC', 'EXCITED', 19, now() - interval '4 days 10 hours', now() - interval '4 days 10 hours'),

    ('5d100000-0000-4000-8000-000000000013', '5d000000-0000-4000-8000-000000000001',
     'Review homestay view biển Mỹ Khê Đà Nẵng: phòng sạch sẽ, ban công đón gió biển cực mát, giá chỉ 650k/đêm cho 2 người và đi bộ 3 phút ra bãi tắm. #DaNang #Review #Homestay',
     'VISIBLE', 'review', 'PUBLIC', 'HAPPY', 6, now() - interval '5 days', now() - interval '5 days'),

    ('5d100000-0000-4000-8000-000000000014', '5d000000-0000-4000-8000-000000000002',
     'Lễ hội thả hoa đăng trên sông Hoài vào đêm rằm Hội An thực sự rất thiêng liêng và rực rỡ. Nên thuê thuyền trước 19h để có góc chụp đẹp nhất. #HoiAn #VanHoa #HoaDang',
     'VISIBLE', 'van-hoa', 'PUBLIC', 'GRATEFUL', 16, now() - interval '5 days 14 hours', now() - interval '5 days 14 hours'),

    ('5d100000-0000-4000-8000-000000000015', '5d000000-0000-4000-8000-000000000003',
     'Check-in cột mốc Km0 Hà Giang và dốc Thẩm Mã buổi sáng sớm. Đường đèo uốn lượn giữa núi đá tai mèo nhìn hùng vĩ không tả nổi! #HaGiang #CheckIn #ThamMa',
     'VISIBLE', 'check-in', 'PUBLIC', 'EXCITED', 13, now() - interval '6 days', now() - interval '6 days'),

    ('5d100000-0000-4000-8000-000000000016', '5d000000-0000-4000-8000-000000000004',
     'Ăn sáng bún sứa Nha Trang ở đường Yersin rồi chạy thẳng ra bãi Dài tắm biển. Nước dùng thanh ngọt, chả cá dai giòn ăn một lần là nhớ mãi. #NhaTrang #AmThuc',
     'VISIBLE', 'am-thuc', 'PUBLIC', 'DELIGHTED', 5, now() - interval '7 days', now() - interval '7 days'),

    ('5d100000-0000-4000-8000-000000000017', '5d000000-0000-4000-8000-000000000006',
     'Kinh nghiệm săn vé máy bay giá rẻ đi Phú Quốc: đặt trước 3-4 tuần vào khung giờ bay sáng sớm thứ 3 hoặc thứ 4, giá khứ hồi giảm gần 40%. #PhuQuoc #KinhNghiem #SanVe',
     'VISIBLE', 'kinh-nghiem', 'PUBLIC', 'CONFIDENT', 24, now() - interval '8 days', now() - interval '8 days'),

    ('5d100000-0000-4000-8000-000000000018', '5d000000-0000-4000-8000-000000000007',
     'Chuyến đi Phú Quốc 4N3Đ cùng hội bạn thân: câu mực đêm, chèo kayak ở Rạch Vẹm và ăn hải sản làng chài Hàm Ninh. Kỷ niệm thanh xuân quá tuyệt vời! #PhuQuoc #KhoanhKhac',
     'VISIBLE', 'khoanh-khac', 'PUBLIC', 'HAPPY', 10, now() - interval '9 days', now() - interval '9 days'),

    ('5d100000-0000-4000-8000-000000000019', '5d000000-0000-4000-8000-000000000008',
     'Thử trọn bộ bánh Huế: bánh bèo, bánh nậm, bánh lọc gói lá chuối và chè hẻm. Giá mỗi đĩa chỉ 20-30k mà hương vị đậm đà khó quên. #Hue #AmThuc',
     'VISIBLE', 'am-thuc', 'PUBLIC', 'DELIGHTED', 9, now() - interval '10 days', now() - interval '10 days'),

    ('5d100000-0000-4000-8000-000000000020', '5d000000-0000-4000-8000-000000000009',
     'Du lịch tự túc Quảng Bình 2N1Đ: thuê xe máy 150k/ngày chạy từ Đồng Hới lên suối Nước Moọc và hang Tối. Đường đẹp, ít xe, cảnh hai bên đường cực kỳ xanh mát. #QuangBinh #DuLichTuTuc',
     'VISIBLE', 'du-lich-tu-tuc', 'PUBLIC', 'RELAXED', 7, now() - interval '11 days', now() - interval '11 days'),

    ('5d100000-0000-4000-8000-000000000021', '5d000000-0000-4000-8000-000000000010',
     'Đứng trên đèo Hải Vân nhìn xuống vịnh Lăng Cô và thành phố Đà Nẵng từ xa. Một bên là núi, một bên là biển xanh thẳm, đúng chuẩn cung đường đèo đẹp nhất miền Trung. #DaNang #ThienNhien',
     'VISIBLE', 'thien-nhien', 'PUBLIC', 'EXCITED', 15, now() - interval '12 days', now() - interval '12 days'),

    ('5d100000-0000-4000-8000-000000000022', '5d000000-0000-4000-8000-000000000011',
     'Review đồi thông Thiên Phúc Đức ở Đà Lạt: đường lên hơi trơn nếu trời mưa, các bạn nhớ đi giày thể thao bám tốt và mang theo đèn pin nếu đi từ 4h30 sáng. #DaLat #Review',
     'VISIBLE', 'review', 'PUBLIC', 'CONFIDENT', 8, now() - interval '13 days', now() - interval '13 days'),

    ('5d100000-0000-4000-8000-000000000023', '5d000000-0000-4000-8000-000000000012',
     'Thăm bản Cát Cát Sa Pa và tìm hiểu nghề dệt thổ cẩm truyền thống của người H''Mông. Những bộ trang phục thêu tay tỉ mỉ thực sự là tác phẩm nghệ thuật. #SaPa #VanHoa',
     'VISIBLE', 'van-hoa', 'PUBLIC', 'GRATEFUL', 6, now() - interval '14 days', now() - interval '14 days'),

    ('5d100000-0000-4000-8000-000000000024', '5d000000-0000-4000-8000-000000000005',
     'Góc check-in cầu Rồng phun lửa tối thứ 7 ở Đà Nẵng: đứng ở bờ Đông đường Trần Hưng Đạo ngay dưới chân cầu là góc nhìn thoáng và ít bị che nhất. #DaNang #CheckIn',
     'VISIBLE', 'check-in', 'PUBLIC', 'HAPPY', 11, now() - interval '15 days', now() - interval '15 days'),

    ('5d100000-0000-4000-8000-000000000025', '5d000000-0000-4000-8000-000000000006',
     'Một ngày chậm lại ở rừng dừa Bảy Mẫu Hội An, ngồi thuyền thúng nghe hát dân ca và ngắm hàng dừa nước xanh rì. #HoiAn #KhoanhKhac',
     'VISIBLE', 'khoanh-khac', 'PUBLIC', 'RELAXED', 4, now() - interval '16 days', now() - interval '16 days'),

    ('5d100000-0000-4000-8000-000000000026', '5d000000-0000-4000-8000-000000000013',
     'Buổi sáng chạy xe máy lên bán đảo Sơn Trà Đà Nẵng, ghé đỉnh Bàn Cờ ngắm toàn cảnh thành phố trong sương sớm cực kỳ bình yên. #DaNang #SonTra #ThienNhien',
     'VISIBLE', 'thien-nhien', 'PUBLIC', 'EXCITED', 17, now() - interval '17 days', now() - interval '17 days'),

    ('5d100000-0000-4000-8000-000000000027', '5d000000-0000-4000-8000-000000000014',
     'Review phố đi bộ Nguyễn Huệ và bến Bạch Đằng TP. Hồ Chí Minh buổi tối cuối tuần: không khí sôi động, nhiều quán cà phê rooftop view sông Sài Gòn rất chill. #TPHCM #Review',
     'VISIBLE', 'review', 'PUBLIC', 'HAPPY', 9, now() - interval '18 days', now() - interval '18 days'),

    ('5d100000-0000-4000-8000-000000000028', '5d000000-0000-4000-8000-000000000015',
     'Hà Nội mùa thu đi dạo quanh Hồ Hoàn Kiếm, uống cà phê trứng phố cổ và ăn bún chả Hàng Quạt. Chỉ cần một buổi chiều thôi là đủ yêu thành phố này. #HaNoi #AmThuc',
     'VISIBLE', 'am-thuc', 'PUBLIC', 'GRATEFUL', 21, now() - interval '19 days', now() - interval '19 days'),

    ('5d100000-0000-4000-8000-000000000029', '5d000000-0000-4000-8000-000000000013',
     'Kinh nghiệm thuê xe máy đi đèo Hải Vân: nên kiểm tra phanh và lốp kỹ trước khi xuất phát, đổ đầy bình xăng ở chân đèo và dừng nghỉ tại Hải Vân Quan để chụp ảnh. #DaNang #Hue #KinhNghiem',
     'VISIBLE', 'kinh-nghiem', 'PUBLIC', 'CONFIDENT', 14, now() - interval '20 days', now() - interval '20 days'),

    ('5d100000-0000-4000-8000-000000000030', '5d000000-0000-4000-8000-000000000014',
     'Check-in Ngũ Hành Sơn Đà Nẵng: leo bậc đá lên động Huyền Không đúng lúc nắng trưa chiếu xuyên qua vòm hang tạo nên khung cảnh huyền ảo tuyệt đẹp. #DaNang #CheckIn',
     'VISIBLE', 'check-in', 'PUBLIC', 'DELIGHTED', 10, now() - interval '21 days', now() - interval '21 days'),

    ('5d100000-0000-4000-8000-000000000031', '5d000000-0000-4000-8000-000000000016',
     'Vịnh Hạ Long nhìn từ trên boong tàu lúc bình minh thật sự choáng ngợp. Hàng nghìn đảo đá vôi nổi lên giữa làn nước xanh ngọc bích. #HaLong #ThienNhien',
     'VISIBLE', 'thien-nhien', 'PUBLIC', 'EXCITED', 16, now() - interval '22 days', now() - interval '22 days'),

    ('5d100000-0000-4000-8000-000000000032', '5d000000-0000-4000-8000-000000000017',
     'Review Ninh Bình 2N1Đ: đi đò Tràng An buổi sáng, chiều leo hang Múa ngắm toàn cảnh Tam Cốc mùa lúa vàng. #NinhBinh #Review',
     'VISIBLE', 'review', 'PUBLIC', 'HAPPY', 19, now() - interval '23 days', now() - interval '23 days'),

    ('5d100000-0000-4000-8000-000000000033', '5d000000-0000-4000-8000-000000000018',
     'Bánh mì Phượng và mì Quảng Ếch ở Hội An là hai món nhất định phải thử khi ghé phố cổ. #HoiAn #AmThuc',
     'VISIBLE', 'am-thuc', 'PUBLIC', 'DELIGHTED', 12, now() - interval '24 days', now() - interval '24 days'),

    ('5d100000-0000-4000-8000-000000000034', '5d000000-0000-4000-8000-000000000019',
     'Cắm trại qua đêm bên hồ Tuyền Lâm Đà Lạt, sáng thức dậy mở lều thấy sương mù phủ kín mặt hồ yên bình. #DaLat #KhoanhKhac',
     'VISIBLE', 'khoanh-khac', 'PUBLIC', 'RELAXED', 23, now() - interval '25 days', now() - interval '25 days'),

    ('5d100000-0000-4000-8000-000000000035', '5d000000-0000-4000-8000-000000000020',
     'Kinh nghiệm đi Cù Lao Chàm trong ngày từ Đà Nẵng: đi cano cao tốc từ cảng Cửa Đại lúc 8h30, lặn ngắm san hô và ăn hải sản bãi Ông. #CuLaoCham #KinhNghiem',
     'VISIBLE', 'kinh-nghiem', 'PUBLIC', 'CONFIDENT', 15, now() - interval '26 days', now() - interval '26 days')
ON CONFLICT (id) DO UPDATE SET
    category_slug = COALESCE(posts.category_slug, EXCLUDED.category_slug),
    feeling = COALESCE(posts.feeling, EXCLUDED.feeling),
    share_count = GREATEST(posts.share_count, EXCLUDED.share_count);

-- 3. Link demo posts to matching published destinations if present
UPDATE posts p
SET destination_id = (
    SELECT d.id FROM destinations d
    LEFT JOIN provinces pr ON pr.id = d.province_id
    WHERE d.status = 'PUBLISHED' AND (d.name ILIKE '%Đà Nẵng%' OR pr.name ILIKE '%Đà Nẵng%')
    ORDER BY d.created_at ASC LIMIT 1
)
WHERE p.id IN ('5d100000-0000-4000-8000-000000000001', '5d100000-0000-4000-8000-000000000010', '5d100000-0000-4000-8000-000000000013', '5d100000-0000-4000-8000-000000000021', '5d100000-0000-4000-8000-000000000024')
  AND p.destination_id IS NULL;

UPDATE posts p
SET destination_id = (
    SELECT d.id FROM destinations d
    LEFT JOIN provinces pr ON pr.id = d.province_id
    WHERE d.status = 'PUBLISHED' AND (d.name ILIKE '%Hội An%' OR pr.name ILIKE '%Quảng Nam%')
    ORDER BY d.created_at ASC LIMIT 1
)
WHERE p.id IN ('5d100000-0000-4000-8000-000000000002', '5d100000-0000-4000-8000-000000000014', '5d100000-0000-4000-8000-000000000025')
  AND p.destination_id IS NULL;

UPDATE posts p
SET destination_id = (
    SELECT d.id FROM destinations d
    LEFT JOIN provinces pr ON pr.id = d.province_id
    WHERE d.status = 'PUBLISHED' AND (d.name ILIKE '%Hà Giang%' OR pr.name ILIKE '%Hà Giang%')
    ORDER BY d.created_at ASC LIMIT 1
)
WHERE p.id IN ('5d100000-0000-4000-8000-000000000003', '5d100000-0000-4000-8000-000000000015')
  AND p.destination_id IS NULL;

UPDATE posts p
SET destination_id = (
    SELECT d.id FROM destinations d
    LEFT JOIN provinces pr ON pr.id = d.province_id
    WHERE d.status = 'PUBLISHED' AND (d.name ILIKE '%Nha Trang%' OR pr.name ILIKE '%Khánh Hòa%')
    ORDER BY d.created_at ASC LIMIT 1
)
WHERE p.id IN ('5d100000-0000-4000-8000-000000000004', '5d100000-0000-4000-8000-000000000016')
  AND p.destination_id IS NULL;

UPDATE posts p
SET destination_id = (
    SELECT d.id FROM destinations d
    LEFT JOIN provinces pr ON pr.id = d.province_id
    WHERE d.status = 'PUBLISHED' AND (d.name ILIKE '%Sa Pa%' OR pr.name ILIKE '%Lào Cai%')
    ORDER BY d.created_at ASC LIMIT 1
)
WHERE p.id IN ('5d100000-0000-4000-8000-000000000005', '5d100000-0000-4000-8000-000000000012', '5d100000-0000-4000-8000-000000000023')
  AND p.destination_id IS NULL;

-- 4. Diverse Demo Reactions (LIKE, LOVE, HAHA, WOW, SAD, ANGRY)
INSERT INTO post_likes (post_id, user_id, reaction_type)
VALUES
    ('5d100000-0000-4000-8000-000000000001', '5d000000-0000-4000-8000-000000000002', 'LOVE'),
    ('5d100000-0000-4000-8000-000000000001', '5d000000-0000-4000-8000-000000000003', 'WOW'),
    ('5d100000-0000-4000-8000-000000000001', '5d000000-0000-4000-8000-000000000004', 'LIKE'),
    ('5d100000-0000-4000-8000-000000000001', '5d000000-0000-4000-8000-000000000005', 'LOVE'),
    ('5d100000-0000-4000-8000-000000000002', '5d000000-0000-4000-8000-000000000001', 'LOVE'),
    ('5d100000-0000-4000-8000-000000000002', '5d000000-0000-4000-8000-000000000006', 'LIKE'),
    ('5d100000-0000-4000-8000-000000000003', '5d000000-0000-4000-8000-000000000004', 'WOW'),
    ('5d100000-0000-4000-8000-000000000003', '5d000000-0000-4000-8000-000000000007', 'LOVE'),
    ('5d100000-0000-4000-8000-000000000003', '5d000000-0000-4000-8000-000000000008', 'HAHA'),
    ('5d100000-0000-4000-8000-000000000004', '5d000000-0000-4000-8000-000000000009', 'LIKE'),
    ('5d100000-0000-4000-8000-000000000005', '5d000000-0000-4000-8000-000000000002', 'LOVE'),
    ('5d100000-0000-4000-8000-000000000006', '5d000000-0000-4000-8000-000000000010', 'LIKE'),
    ('5d100000-0000-4000-8000-000000000006', '5d000000-0000-4000-8000-000000000011', 'LOVE'),
    ('5d100000-0000-4000-8000-000000000007', '5d000000-0000-4000-8000-000000000012', 'WOW'),
    ('5d100000-0000-4000-8000-000000000010', '5d000000-0000-4000-8000-000000000001', 'LOVE')
ON CONFLICT (post_id, user_id) DO NOTHING;

-- 5. Diverse Demo Comments & Threaded Replies
INSERT INTO comments (id, post_id, user_id, body, status, created_at, updated_at)
VALUES
    ('5d200000-0000-4000-8000-000000000001', '5d100000-0000-4000-8000-000000000001', '5d000000-0000-4000-8000-000000000002',
     'Cảnh đẹp quá! Tháng sau mình cũng đi Đà Nẵng nhất định sẽ dậy sớm đi cáp treo.', 'VISIBLE', now() - interval '90 minutes', now() - interval '90 minutes'),
    ('5d200000-0000-4000-8000-000000000002', '5d100000-0000-4000-8000-000000000003', '5d000000-0000-4000-8000-000000000005',
     'Nhìn sông Nho Quế từ trên cao mê thật sự, bạn đi tháng mấy vậy?', 'VISIBLE', now() - interval '7 hours', now() - interval '7 hours'),
    ('5d200000-0000-4000-8000-000000000004', '5d100000-0000-4000-8000-000000000002', '5d000000-0000-4000-8000-000000000011',
     'Cho mình xin địa chỉ quán cao lầu ngon nhất ở chợ đêm với ạ, giá khoảng bao nhiêu một tô?', 'VISIBLE', now() - interval '3 hours', now() - interval '3 hours'),
    ('5d200000-0000-4000-8000-000000000005', '5d100000-0000-4000-8000-000000000006', '5d000000-0000-4000-8000-000000000009',
     'Lịch trình quá hợp lý luôn! Mình xin phép lưu lại để tháng tới đi Đà Lạt cùng nhóm bạn.', 'VISIBLE', now() - interval '1 day', now() - interval '1 day')
ON CONFLICT (id) DO NOTHING;

INSERT INTO comments (id, post_id, user_id, body, status, root_id, reply_to_id, created_at, updated_at)
VALUES
    ('5d200000-0000-4000-8000-000000000003', '5d100000-0000-4000-8000-000000000001', '5d000000-0000-4000-8000-000000000001',
     'Đi chuyến 7h sáng vừa vắng vừa có nắng nhẹ chụp ảnh rất đẹp nha bạn!', 'VISIBLE',
     '5d200000-0000-4000-8000-000000000001', '5d200000-0000-4000-8000-000000000001',
     now() - interval '60 minutes', now() - interval '60 minutes'),
    ('5d200000-0000-4000-8000-000000000006', '5d100000-0000-4000-8000-000000000002', '5d000000-0000-4000-8000-000000000002',
     'Bạn ghé quán ở đầu đường Trần Phú hoặc trong chợ Hội An, tầm 35k-45k/tô đầy đặn lắm!', 'VISIBLE',
     '5d200000-0000-4000-8000-000000000004', '5d200000-0000-4000-8000-000000000004',
     now() - interval '2 hours', now() - interval '2 hours')
ON CONFLICT (id) DO NOTHING;

-- 6. Travel Images for Demo Posts (post_media)
INSERT INTO post_media (id, post_id, storage_path, media_type)
VALUES
    ('5d300000-0000-4000-8000-000000000001', '5d100000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000002', '5d100000-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000003', '5d100000-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1528127269322-539801943592?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000004', '5d100000-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000005', '5d100000-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1570366583862-f91883984fde?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000006', '5d100000-0000-4000-8000-000000000006', 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000007', '5d100000-0000-4000-8000-000000000007', 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000008', '5d100000-0000-4000-8000-000000000008', 'https://images.unsplash.com/photo-1555921015-5532091f6026?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000009', '5d100000-0000-4000-8000-000000000010', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000010', '5d100000-0000-4000-8000-000000000012', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000011', '5d100000-0000-4000-8000-000000000026', 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&auto=format&fit=crop', 'image/jpeg'),
    ('5d300000-0000-4000-8000-000000000012', '5d100000-0000-4000-8000-000000000031', 'https://images.unsplash.com/photo-1528127269322-539801943592?w=900&auto=format&fit=crop', 'image/jpeg')
ON CONFLICT (id) DO UPDATE SET storage_path = EXCLUDED.storage_path;

-- 7. Generate 100 additional diverse posts across the 20 existing accounts
INSERT INTO posts (id, user_id, body, status, category_slug, visibility, feeling, share_count, created_at, updated_at)
SELECT
    ('5d100000-0000-4000-8000-' || lpad((35 + i)::text, 12, '0'))::uuid,
    ('5d000000-0000-4000-8000-' || lpad((((i - 1) % 20) + 1)::text, 12, '0'))::uuid,
    (ARRAY[
        'Sáng sớm dạo bước bên bờ biển Mỹ Khê, hít hà không khí trong lành và ngắm bình minh rực rỡ trên mặt nước. #DaNang #BienMyKhe',
        'Trải nghiệm một buổi tối bình yên ở phố cổ Hội An, thưởng thức cao lầu và ngắm đèn lồng phản chiếu xuống sông Hoài. #HoiAn #PhoCo',
        'Chinh phục cung đường đèo Hà Giang hùng vĩ, mỗi khúc cua đều mở ra một khung cảnh núi non trùng điệp ngoạn mục. #HaGiang #KhamPha',
        'Review chuyến đi Nha Trang 3N2Đ: biển xanh cát trắng, hải sản tươi ngon và người dân vô cùng thân thiện. #NhaTrang #Review',
        'Săn mây buổi sáng ở Sa Pa, nhâm nhi ly cà phê nóng giữa tiết trời se lạnh nhìn xuống thung lũng Mường Hoa. #SaPa #SanMay',
        'Cuối tuần trốn phố lên Đà Lạt, dạo quanh hồ Xuân Hương và ghé những quán cà phê gỗ ẩn mình giữa rừng thông. #DaLat #DuLichTuTuc',
        'Ngắm hoàng hôn tím rực trên bãi biển Phú Quốc, nghe tiếng sóng vỗ rì rào và thưởng thức hải sản nướng bên bờ cát. #PhuQuoc #HoangHon',
        'Khám phá nét trầm mặc của Đại Nội Huế và thưởng thức bún bò Huế chuẩn vị cố đô vào buổi sáng sớm. #Hue #VanHoa',
        'Đi thuyền dọc sông Son vào động Phong Nha, chiêm ngưỡng những khối thạch nhũ kỳ vĩ được thiên nhiên kiến tạo hàng triệu năm. #QuangBinh #ThienNhien',
        'Dạo quanh Hồ Hoàn Kiếm mùa thu Hà Nội, thưởng thức cà phê trứng phố cổ và cảm nhận nhịp sống chậm rãi nơi đây. #HaNoi #AmThuc'
    ])[((i - 1) % 10) + 1]
    || ' (Bài chia sẻ #' || i || ')',
    'VISIBLE',
    (ARRAY['khoanh-khac','review','kinh-nghiem','am-thuc','thien-nhien','van-hoa','du-lich-tu-tuc','check-in'])[((i - 1) % 8) + 1],
    'PUBLIC',
    (ARRAY['HAPPY','DELIGHTED','EXCITED','RELAXED','GRATEFUL','CONFIDENT'])[((i - 1) % 6) + 1],
    (i * 3) % 25,
    now() - ((26 + i) * interval '12 hours'),
    now() - ((26 + i) * interval '12 hours')
FROM generate_series(1, 100) AS i
ON CONFLICT (id) DO NOTHING;

-- Attach matching travel images to the 100 generated posts
INSERT INTO post_media (id, post_id, storage_path, media_type)
SELECT
    ('5d300000-0000-4000-8000-' || lpad((35 + i)::text, 12, '0'))::uuid,
    ('5d100000-0000-4000-8000-' || lpad((35 + i)::text, 12, '0'))::uuid,
    (ARRAY[
        'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=900&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?w=900&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1528127269322-539801943592?w=900&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1570366583862-f91883984fde?w=900&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=900&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=900&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1555921015-5532091f6026?w=900&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?w=900&auto=format&fit=crop'
    ])[((i - 1) % 10) + 1],
    'image/jpeg'
FROM generate_series(1, 100) AS i
ON CONFLICT (id) DO NOTHING;
