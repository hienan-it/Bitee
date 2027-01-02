-- First home dishes and recipes (ROADMAP P7-2a, ADR 015).
--
-- The recipes are the owner's; ChatGPT polished the wording, and the source says so.
-- "Thịt kho trứng" (V5) is the same dish as the owner's "Thịt kho tàu": renamed, not duplicated.
-- Rau cải thìa: Commons photo resized to 800 px WebP (ADR 011). Canh ngao rau ngót keeps a
-- placeholder: the only free clam soup photo found shows a different vegetable.

UPDATE dish SET name = 'Thịt kho tàu' WHERE name = 'Thịt kho trứng';

INSERT INTO dish (name, description, image_url, region, price_level, eat_out,
                  image_author, image_license, image_license_url, image_source_url) VALUES
    ('Rau cải thìa xào tỏi', 'Cải thìa xào nhanh trên lửa lớn với tỏi phi và dầu hào.', '/images/dishes/rau-cai-thia-xao-toi.webp', 'NATIONWIDE', 1, FALSE, 'Ralff Nestor Nacor', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Stir_Fried_Bok_Choy,_Aug_2025.jpg'),
    ('Canh ngao rau ngót', 'Canh rau ngót nấu với ngao, nước trong và ngọt thanh.', '/images/placeholder-canh-ngao-rau-ngot.jpg', 'NATIONWIDE', 1, FALSE, NULL, NULL, NULL, NULL);

INSERT INTO dish_tag (dish_id, tag_id)
SELECT d.id, t.id FROM (VALUES
    ('Rau cải thìa xào tỏi', 'Bữa tối'),
    ('Rau cải thìa xào tỏi', 'Thanh nhẹ'),
    ('Canh ngao rau ngót', 'Bữa tối'),
    ('Canh ngao rau ngót', 'Món nước'),
    ('Canh ngao rau ngót', 'Thanh nhẹ')
) AS v (dish_name, tag_name)
JOIN dish d ON d.name = v.dish_name
JOIN tag t ON t.name = v.tag_name;

INSERT INTO recipe (dish_id, role, servings_min, servings_max, minutes_min, minutes_max, time_note, note, source)
SELECT d.id, v.role, v.servings_min, v.servings_max, v.minutes_min, v.minutes_max, v.time_note, v.note,
       'Người làm Bitee tự viết, câu chữ được ChatGPT chỉnh lại'
FROM (VALUES
    ('Thịt kho tàu', 'MAIN', 2, 3, 90, 120, NULL, NULL),
    ('Rau cải thìa xào tỏi', 'VEGETABLE', 2, 3, 15, 15, NULL, 'Nên xào rau trên lửa lớn và trong thời gian ngắn để giữ màu xanh, độ giòn và hạn chế rau tiết nhiều nước.'),
    ('Canh ngao rau ngót', 'SOUP', 2, 3, 25, 30, 'chưa tính thời gian ngâm ngao', 'Không nên nấu rau ngót quá lâu vì rau sẽ mất màu xanh và giảm độ ngon. Nước luộc ngao cần được lọc kỹ để tránh cát làm ảnh hưởng đến món canh.')
) AS v (dish_name, role, servings_min, servings_max, minutes_min, minutes_max, time_note, note)
JOIN dish d ON d.name = v.dish_name;

INSERT INTO recipe_ingredient (dish_id, position, name, amount, note)
SELECT d.id, v.position, v.name, v.amount, v.note FROM (VALUES
    ('Thịt kho tàu', 1, 'Thịt ba chỉ', '500g', NULL),
    ('Thịt kho tàu', 2, 'Trứng gà hoặc trứng vịt', '4 quả', NULL),
    ('Thịt kho tàu', 3, 'Nước dừa tươi', '500ml', NULL),
    ('Thịt kho tàu', 4, 'Hành tím', '2 củ', NULL),
    ('Thịt kho tàu', 5, 'Tỏi', '3 tép', NULL),
    ('Thịt kho tàu', 6, 'Ớt', '1 quả', 'tùy chọn'),
    ('Thịt kho tàu', 7, 'Nước mắm', '3 muỗng canh', NULL),
    ('Thịt kho tàu', 8, 'Đường', '1,5 muỗng canh', NULL),
    ('Thịt kho tàu', 9, 'Nước màu', '1 muỗng cà phê', NULL),
    ('Thịt kho tàu', 10, 'Hạt nêm', '1 muỗng cà phê', NULL),
    ('Thịt kho tàu', 11, 'Tiêu xay', '1/2 muỗng cà phê', NULL),
    ('Thịt kho tàu', 12, 'Muối', '1/2 muỗng cà phê', NULL),
    ('Thịt kho tàu', 13, 'Dầu ăn', '1 muỗng canh', NULL),
    ('Rau cải thìa xào tỏi', 1, 'Cải thìa', '400g', NULL),
    ('Rau cải thìa xào tỏi', 2, 'Tỏi', '4 tép', NULL),
    ('Rau cải thìa xào tỏi', 3, 'Dầu ăn', '1,5 muỗng canh', NULL),
    ('Rau cải thìa xào tỏi', 4, 'Dầu hào', '1 muỗng canh', NULL),
    ('Rau cải thìa xào tỏi', 5, 'Nước mắm', '1/2 muỗng cà phê', NULL),
    ('Rau cải thìa xào tỏi', 6, 'Hạt nêm', '1/2 muỗng cà phê', NULL),
    ('Rau cải thìa xào tỏi', 7, 'Đường', '1/4 muỗng cà phê', NULL),
    ('Rau cải thìa xào tỏi', 8, 'Tiêu xay', 'một ít', NULL),
    ('Rau cải thìa xào tỏi', 9, 'Muối', '1/2 muỗng cà phê', 'dùng khi rửa rau'),
    ('Canh ngao rau ngót', 1, 'Ngao tươi', '500g', NULL),
    ('Canh ngao rau ngót', 2, 'Rau ngót', '250g', NULL),
    ('Canh ngao rau ngót', 3, 'Hành tím', '1 củ', NULL),
    ('Canh ngao rau ngót', 4, 'Gừng', '2 lát mỏng', NULL),
    ('Canh ngao rau ngót', 5, 'Nước lọc', '800ml', NULL),
    ('Canh ngao rau ngót', 6, 'Dầu ăn', '1 muỗng canh', NULL),
    ('Canh ngao rau ngót', 7, 'Nước mắm', '1 muỗng canh', NULL),
    ('Canh ngao rau ngót', 8, 'Hạt nêm', '1 muỗng cà phê', NULL),
    ('Canh ngao rau ngót', 9, 'Muối', '1/2 muỗng cà phê', NULL),
    ('Canh ngao rau ngót', 10, 'Tiêu xay', 'một ít', NULL)
) AS v (dish_name, position, name, amount, note)
JOIN dish d ON d.name = v.dish_name;

INSERT INTO recipe_step (dish_id, position, title, instruction)
SELECT d.id, v.position, v.title, v.instruction FROM (VALUES
    ('Thịt kho tàu', 1, 'Sơ chế thịt', 'Thịt ba chỉ rửa sạch với nước muối loãng, sau đó rửa lại bằng nước sạch. Có thể chần thịt trong nước sôi khoảng 2–3 phút để loại bỏ bọt bẩn và mùi hôi. Vớt ra để nguội, cắt thành miếng vuông khoảng 4–5cm.'),
    ('Thịt kho tàu', 2, 'Luộc trứng', 'Cho trứng vào nồi nước, luộc khoảng 8–10 phút kể từ khi nước sôi. Vớt trứng ra ngâm nước lạnh, bóc vỏ và để riêng.'),
    ('Thịt kho tàu', 3, 'Ướp thịt', 'Hành tím và tỏi bóc vỏ, băm nhỏ. Ướp thịt với hành tỏi, nước mắm, hạt nêm, đường, tiêu và nước màu. Trộn đều rồi để khoảng 20–30 phút cho thịt thấm gia vị.'),
    ('Thịt kho tàu', 4, 'Xào săn thịt', 'Đặt nồi lên bếp, thêm dầu ăn và phi thơm phần hành tỏi còn lại nếu có. Cho thịt vào đảo đều khoảng 5–7 phút đến khi thịt săn lại và hơi xém cạnh.'),
    ('Thịt kho tàu', 5, 'Kho thịt', 'Đổ nước dừa tươi vào nồi sao cho ngập mặt thịt. Đun sôi rồi hạ nhỏ lửa, hớt bọt nếu có. Đậy nắp hé và kho khoảng 45–60 phút cho thịt mềm.'),
    ('Thịt kho tàu', 6, 'Cho trứng vào', 'Khi thịt đã mềm, cho trứng đã bóc vỏ vào nồi. Tiếp tục kho thêm 15–20 phút để trứng thấm gia vị. Không nên cho trứng vào quá sớm vì trứng dễ bị chai và dai.'),
    ('Thịt kho tàu', 7, 'Nêm nếm', 'Nếm lại nước kho, điều chỉnh nước mắm hoặc đường cho vừa khẩu vị. Nếu thích cay, có thể thêm ớt nguyên quả.'),
    ('Thịt kho tàu', 8, 'Hoàn thành', 'Khi nước kho sánh nhẹ, thịt mềm béo và trứng có màu nâu đẹp thì tắt bếp. Rắc thêm tiêu xay và dùng nóng với cơm trắng.'),
    ('Rau cải thìa xào tỏi', 1, 'Sơ chế rau', 'Cải thìa cắt bỏ phần gốc già, tách từng bẹ và rửa sạch dưới vòi nước. Ngâm rau trong nước muối loãng khoảng 5 phút rồi rửa lại, để ráo. Có thể chẻ đôi những cây cải lớn theo chiều dọc.'),
    ('Rau cải thìa xào tỏi', 2, 'Sơ chế tỏi', 'Bóc vỏ tỏi, chia làm hai phần. Một phần băm nhỏ, phần còn lại thái lát mỏng để tạo mùi thơm khi xào.'),
    ('Rau cải thìa xào tỏi', 3, 'Pha gia vị', 'Trộn dầu hào, nước mắm, hạt nêm và đường trong một bát nhỏ. Thêm 1–2 muỗng canh nước lọc để gia vị dễ hòa quyện.'),
    ('Rau cải thìa xào tỏi', 4, 'Phi thơm tỏi', 'Đặt chảo lên bếp, cho dầu ăn vào đun nóng ở lửa vừa. Thêm tỏi thái lát và tỏi băm vào phi đến khi vàng nhẹ, dậy mùi thơm. Tránh phi quá lâu khiến tỏi bị cháy và đắng.'),
    ('Rau cải thìa xào tỏi', 5, 'Xào rau', 'Cho phần thân cải thìa vào chảo trước, đảo nhanh khoảng 1 phút. Tiếp tục cho phần lá vào, đảo đều trên lửa lớn khoảng 1–2 phút.'),
    ('Rau cải thìa xào tỏi', 6, 'Nêm gia vị', 'Rưới hỗn hợp gia vị đã pha vào chảo. Đảo đều để rau thấm gia vị, tiếp tục xào khoảng 2–3 phút. Nếu rau hơi khô, có thể thêm 1–2 muỗng canh nước lọc.'),
    ('Rau cải thìa xào tỏi', 7, 'Hoàn thành', 'Khi thân cải vừa mềm nhưng vẫn giữ được độ giòn, lá rau xanh và không bị nhũn thì tắt bếp. Rắc thêm một ít tiêu xay và trình bày ra đĩa.'),
    ('Canh ngao rau ngót', 1, 'Ngâm ngao', 'Ngao mua về rửa sạch vỏ, ngâm trong nước muối loãng khoảng 1–2 tiếng để ngao nhả bớt cát. Có thể thêm vài lát ớt vào nước ngâm. Sau đó rửa lại nhiều lần bằng nước sạch.'),
    ('Canh ngao rau ngót', 2, 'Sơ chế rau ngót', 'Tuốt lấy phần lá non, bỏ cọng già. Rửa sạch rau dưới vòi nước, để ráo. Dùng tay vò nhẹ rau để rau mềm và dễ tiết vị ngọt khi nấu canh.'),
    ('Canh ngao rau ngót', 3, 'Luộc ngao', 'Cho ngao vào nồi cùng 800ml nước và vài lát gừng. Đun ở lửa vừa đến khi ngao mở miệng. Trong quá trình đun, khuấy nhẹ để ngao mở đều.'),
    ('Canh ngao rau ngót', 4, 'Lọc nước luộc', 'Vớt ngao ra, giữ lại phần nước luộc. Để nước lắng vài phút rồi nhẹ nhàng lọc qua rây hoặc gạn sang nồi khác để loại bỏ cát và cặn dưới đáy.'),
    ('Canh ngao rau ngót', 5, 'Tách thịt ngao', 'Đợi ngao nguội bớt, tách lấy phần thịt bên trong, bỏ vỏ. Loại bỏ những con không mở miệng sau khi đã nấu chín.'),
    ('Canh ngao rau ngót', 6, 'Phi hành', 'Bóc vỏ hành tím, băm nhỏ. Đặt nồi lên bếp, cho dầu ăn vào đun nóng rồi phi thơm hành tím.'),
    ('Canh ngao rau ngót', 7, 'Xào ngao', 'Cho thịt ngao vào xào nhanh khoảng 1–2 phút. Nêm một ít nước mắm và hạt nêm để thịt ngao đậm đà hơn.'),
    ('Canh ngao rau ngót', 8, 'Nấu canh', 'Đổ phần nước luộc ngao đã lọc vào nồi. Đun sôi lại, sau đó cho rau ngót vào. Khuấy đều và nấu khoảng 3–5 phút đến khi rau chín mềm.'),
    ('Canh ngao rau ngót', 9, 'Nêm nếm', 'Thêm nước mắm, hạt nêm và muối tùy khẩu vị. Nếm lại nước canh, đảm bảo vị ngọt thanh tự nhiên từ ngao và rau ngót.'),
    ('Canh ngao rau ngót', 10, 'Hoàn thành', 'Tắt bếp, rắc thêm một ít tiêu xay. Múc canh ra tô, dùng nóng cùng cơm trắng.')
) AS v (dish_name, position, title, instruction)
JOIN dish d ON d.name = v.dish_name;
