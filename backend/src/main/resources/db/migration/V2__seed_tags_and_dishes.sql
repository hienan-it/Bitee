-- Seed data: tags + first 30 dishes (ROADMAP P0-7).
--
-- PLACEHOLDER IMAGES: every image_url points to /images/placeholder-{slug}.jpg (SPEC §8).
-- No real photos exist yet; the frontend must show a fallback when the file is missing.
-- Real images replace these in P2-1 via a later migration.
--
-- price_level is a rough relative estimate (1 = cheap street food, 3 = pricier sit-down),
-- not a researched price. Descriptions are short, general UI copy (Vietnamese).
-- See docs/adr/003-seed-data.md.

INSERT INTO tag (name, type) VALUES
    ('Bữa sáng',  'MEAL'),
    ('Bữa trưa',  'MEAL'),
    ('Bữa tối',   'MEAL'),
    ('Ăn vặt',    'MEAL'),
    ('Cay',       'TASTE'),
    ('Chua',      'TASTE'),
    ('Đậm đà',    'TASTE'),
    ('Thanh nhẹ', 'TASTE'),
    ('Món nước',  'STYLE'),
    ('Món khô',   'STYLE'),
    ('Món cuốn',  'STYLE'),
    ('Nướng',     'STYLE'),
    ('Chiên',     'STYLE');

-- Insert order defines the ids, and the deck is sorted by id before the seeded shuffle (SPEC §3).
INSERT INTO dish (name, description, image_url, region, price_level) VALUES
    ('Phở bò',           'Bánh phở trong nước dùng xương bò hầm, thịt bò tái hoặc chín, hành, rau thơm.',      '/images/placeholder-pho-bo.jpg',           'NORTH',      2),
    ('Bún chả',          'Chả và thịt heo nướng than, ăn với bún, rau sống và nước mắm chua ngọt.',              '/images/placeholder-bun-cha.jpg',          'NORTH',      2),
    ('Bún riêu cua',     'Bún với nước dùng riêu cua đồng, cà chua và đậu phụ.',                                 '/images/placeholder-bun-rieu-cua.jpg',     'NORTH',      1),
    ('Bánh cuốn',        'Bánh bột gạo hấp mỏng cuốn thịt băm và mộc nhĩ, chấm nước mắm.',                      '/images/placeholder-banh-cuon.jpg',        'NORTH',      1),
    ('Chả cá',           'Cá ướp nghệ nướng rồi áp chảo với thì là, ăn với bún, lạc rang và mắm tôm.',          '/images/placeholder-cha-ca.jpg',           'NORTH',      3),
    ('Bún thang',        'Bún với nước dùng gà trong, gà xé, trứng tráng thái sợi và giò lụa.',                 '/images/placeholder-bun-thang.jpg',        'NORTH',      2),
    ('Xôi xéo',          'Xôi nếp nghệ với đậu xanh nghiền và hành phi.',                                        '/images/placeholder-xoi-xeo.jpg',          'NORTH',      1),
    ('Nem rán',          'Nhân thịt, miến, mộc nhĩ cuốn bánh đa nem rồi chiên giòn, chấm nước mắm.',            '/images/placeholder-nem-ran.jpg',          'NATIONWIDE', 2),
    ('Bún bò Huế',       'Bún sợi to trong nước dùng sả và mắm ruốc, thịt bò, giò heo, sa tế.',                 '/images/placeholder-bun-bo-hue.jpg',       'CENTRAL',    2),
    ('Mì Quảng',         'Sợi mì vàng với ít nước dùng đậm, tôm, thịt, đậu phộng và bánh tráng.',              '/images/placeholder-mi-quang.jpg',         'CENTRAL',    2),
    ('Cao lầu',          'Món Hội An: sợi mì dai, thịt xá xíu, rau sống, rất ít nước.',                         '/images/placeholder-cao-lau.jpg',          'CENTRAL',    2),
    ('Bánh xèo',         'Bánh bột gạo chiên giòn nhân tôm, thịt, giá, cuốn rau chấm nước mắm.',                '/images/placeholder-banh-xeo.jpg',         'NATIONWIDE', 2),
    ('Bánh bèo',         'Bánh bột gạo hấp nhỏ với tôm chấy, mỡ hành, chan nước mắm.',                          '/images/placeholder-banh-beo.jpg',         'CENTRAL',    1),
    ('Bánh canh cua',    'Sợi bánh canh dày trong nước dùng sệt, thịt cua và chả.',                             '/images/placeholder-banh-canh-cua.jpg',    'SOUTH',      2),
    ('Cơm gà',           'Cơm nấu bằng nước luộc gà, gà xé trộn rau răm và hành.',                              '/images/placeholder-com-ga.jpg',           'CENTRAL',    2),
    ('Bún chả cá',       'Bún với chả cá trong nước dùng thanh nấu từ cá và rau củ.',                            '/images/placeholder-bun-cha-ca.jpg',       'CENTRAL',    1),
    ('Cơm tấm sườn',     'Cơm gạo tấm, sườn heo nướng, bì, chả trứng, nước mắm.',                               '/images/placeholder-com-tam-suon.jpg',     'SOUTH',      2),
    ('Hủ tiếu Nam Vang', 'Sợi hủ tiếu trong nước dùng xương, tôm, thịt băm và gan heo.',                        '/images/placeholder-hu-tieu-nam-vang.jpg', 'SOUTH',      2),
    ('Bánh mì thịt',     'Bánh mì giòn kẹp pate, thịt nguội, đồ chua và rau thơm.',                             '/images/placeholder-banh-mi-thit.jpg',     'NATIONWIDE', 1),
    ('Gỏi cuốn',         'Bánh tráng cuốn tôm, thịt luộc, bún và rau sống, chấm tương đậu.',                    '/images/placeholder-goi-cuon.jpg',         'SOUTH',      1),
    ('Bò lá lốt',        'Thịt bò băm cuốn lá lốt nướng, ăn với bún và mắm nêm.',                               '/images/placeholder-bo-la-lot.jpg',        'SOUTH',      2),
    ('Canh chua cá lóc', 'Canh chua me với cá lóc, thơm, cà chua, đậu bắp và giá.',                             '/images/placeholder-canh-chua-ca-loc.jpg', 'SOUTH',      2),
    ('Cá kho tộ',        'Cá kho trong nồi đất với nước màu và tiêu, ăn với cơm trắng.',                        '/images/placeholder-ca-kho-to.jpg',        'SOUTH',      2),
    ('Lẩu mắm',          'Lẩu nấu từ mắm cá, ăn với cá, thịt và nhiều loại rau miền Tây.',                      '/images/placeholder-lau-mam.jpg',          'SOUTH',      3),
    ('Bánh khọt',        'Bánh bột gạo nhỏ chiên giòn trong khuôn, nhân tôm, cuốn rau chấm nước mắm.',          '/images/placeholder-banh-khot.jpg',        'SOUTH',      2),
    ('Hột vịt lộn',      'Trứng vịt lộn luộc, ăn với rau răm và muối tiêu chanh.',                              '/images/placeholder-hot-vit-lon.jpg',      'NATIONWIDE', 1),
    ('Bún đậu mắm tôm',  'Bún lá, đậu phụ rán, chả cốm, thịt luộc, chấm mắm tôm.',                              '/images/placeholder-bun-dau-mam-tom.jpg',  'NORTH',      2),
    ('Phở cuốn',         'Bánh phở tấm cuốn thịt bò xào và rau thơm, chấm nước mắm chua ngọt.',                 '/images/placeholder-pho-cuon.jpg',         'NORTH',      2),
    ('Cháo lòng',        'Cháo gạo nấu nước luộc lòng, ăn với lòng heo, dồi và quẩy.',                          '/images/placeholder-chao-long.jpg',        'NATIONWIDE', 1),
    ('Bánh tráng trộn',  'Bánh tráng cắt sợi trộn khô bò, trứng cút, xoài xanh, rau răm và sa tế.',             '/images/placeholder-banh-trang-tron.jpg',  'SOUTH',      1);

-- Dish ↔ tag pairs by name, so no ids are hard-coded. A typo in a name must fail the
-- migration loudly instead of silently dropping the pair, hence the check below.
CREATE TEMPORARY TABLE seed_dish_tag (dish_name VARCHAR(200), tag_name VARCHAR(100)) ON COMMIT DROP;

INSERT INTO seed_dish_tag (dish_name, tag_name) VALUES
    ('Phở bò', 'Bữa sáng'), ('Phở bò', 'Món nước'), ('Phở bò', 'Thanh nhẹ'),
    ('Bún chả', 'Bữa trưa'), ('Bún chả', 'Nướng'), ('Bún chả', 'Đậm đà'),
    ('Bún riêu cua', 'Bữa sáng'), ('Bún riêu cua', 'Món nước'), ('Bún riêu cua', 'Chua'),
    ('Bánh cuốn', 'Bữa sáng'), ('Bánh cuốn', 'Món cuốn'), ('Bánh cuốn', 'Thanh nhẹ'),
    ('Chả cá', 'Bữa tối'), ('Chả cá', 'Chiên'), ('Chả cá', 'Đậm đà'),
    ('Bún thang', 'Bữa sáng'), ('Bún thang', 'Món nước'), ('Bún thang', 'Thanh nhẹ'),
    ('Xôi xéo', 'Bữa sáng'), ('Xôi xéo', 'Món khô'),
    ('Nem rán', 'Bữa tối'), ('Nem rán', 'Chiên'),
    ('Bún bò Huế', 'Bữa sáng'), ('Bún bò Huế', 'Món nước'), ('Bún bò Huế', 'Cay'), ('Bún bò Huế', 'Đậm đà'),
    ('Mì Quảng', 'Bữa trưa'), ('Mì Quảng', 'Món khô'), ('Mì Quảng', 'Đậm đà'),
    ('Cao lầu', 'Bữa trưa'), ('Cao lầu', 'Món khô'),
    ('Bánh xèo', 'Bữa tối'), ('Bánh xèo', 'Chiên'), ('Bánh xèo', 'Ăn vặt'),
    ('Bánh bèo', 'Ăn vặt'), ('Bánh bèo', 'Thanh nhẹ'),
    ('Bánh canh cua', 'Bữa sáng'), ('Bánh canh cua', 'Món nước'), ('Bánh canh cua', 'Đậm đà'),
    ('Cơm gà', 'Bữa trưa'), ('Cơm gà', 'Món khô'),
    ('Bún chả cá', 'Bữa sáng'), ('Bún chả cá', 'Món nước'), ('Bún chả cá', 'Thanh nhẹ'),
    ('Cơm tấm sườn', 'Bữa sáng'), ('Cơm tấm sườn', 'Bữa trưa'), ('Cơm tấm sườn', 'Nướng'),
    ('Hủ tiếu Nam Vang', 'Bữa sáng'), ('Hủ tiếu Nam Vang', 'Món nước'), ('Hủ tiếu Nam Vang', 'Thanh nhẹ'),
    ('Bánh mì thịt', 'Bữa sáng'), ('Bánh mì thịt', 'Ăn vặt'), ('Bánh mì thịt', 'Món khô'),
    ('Gỏi cuốn', 'Ăn vặt'), ('Gỏi cuốn', 'Món cuốn'), ('Gỏi cuốn', 'Thanh nhẹ'),
    ('Bò lá lốt', 'Bữa tối'), ('Bò lá lốt', 'Nướng'),
    ('Canh chua cá lóc', 'Bữa tối'), ('Canh chua cá lóc', 'Món nước'), ('Canh chua cá lóc', 'Chua'),
    ('Cá kho tộ', 'Bữa tối'), ('Cá kho tộ', 'Đậm đà'),
    ('Lẩu mắm', 'Bữa tối'), ('Lẩu mắm', 'Món nước'), ('Lẩu mắm', 'Đậm đà'),
    ('Bánh khọt', 'Ăn vặt'), ('Bánh khọt', 'Chiên'),
    ('Hột vịt lộn', 'Ăn vặt'),
    ('Bún đậu mắm tôm', 'Bữa trưa'), ('Bún đậu mắm tôm', 'Chiên'), ('Bún đậu mắm tôm', 'Đậm đà'),
    ('Phở cuốn', 'Ăn vặt'), ('Phở cuốn', 'Món cuốn'),
    ('Cháo lòng', 'Bữa sáng'), ('Cháo lòng', 'Món nước'),
    ('Bánh tráng trộn', 'Ăn vặt'), ('Bánh tráng trộn', 'Cay'), ('Bánh tráng trộn', 'Chua');

DO $$
DECLARE
    unmatched TEXT;
BEGIN
    SELECT string_agg(s.dish_name || ' / ' || s.tag_name, ', ')
    INTO unmatched
    FROM seed_dish_tag s
    LEFT JOIN dish d ON d.name = s.dish_name
    LEFT JOIN tag t ON t.name = s.tag_name
    WHERE d.id IS NULL OR t.id IS NULL;

    IF unmatched IS NOT NULL THEN
        RAISE EXCEPTION 'Seed dish_tag pairs reference unknown dish or tag: %', unmatched;
    END IF;
END $$;

INSERT INTO dish_tag (dish_id, tag_id)
SELECT d.id, t.id
FROM seed_dish_tag s
JOIN dish d ON d.name = s.dish_name
JOIN tag t ON t.name = s.tag_name;
