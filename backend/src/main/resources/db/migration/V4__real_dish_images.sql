-- Real dish photos from Wikimedia Commons (ROADMAP P2-1a, ADR 011). Each file is the original
-- resized to 800 px wide and saved as WebP, served from frontend/public/images/dishes/{slug}.webp.
-- Dishes not listed here keep their V2 placeholder until an image with an allowed licence is found.
UPDATE dish d
SET image_url         = '/images/dishes/' || v.slug || '.webp',
    image_author      = v.author,
    image_license     = v.license,
    image_license_url = v.license_url,
    image_source_url  = v.source_url
FROM (VALUES
    ('banh-beo', 'Christopher Crouzet', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:B%C3%A1nh_B%C3%A8o,_Da_Nang,_Vietnam.jpg'),
    ('banh-canh-cua', 'bánh canh cu', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:Banhcanhcua.jpg'),
    ('banh-cuon', 'Ser Amantio di Nicolao', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Banh_cuon_nhan_thit_cha_lua,_Banh_Cuon_Thang_Long.jpg'),
    ('banh-khot', 'manda_wong', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0', 'https://commons.wikimedia.org/wiki/File:Brodard_-_Banh_khot.jpg'),
    ('banh-mi-thit', 'Junyu-K', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:20240704_%E8%B6%8A%E5%BC%8F%E7%83%A4%E8%B1%AC%E8%82%89%E6%B3%95%E5%9C%8B%E9%BA%B5%E5%8C%85.jpg'),
    ('banh-trang-tron', 'Memberofc1', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'https://commons.wikimedia.org/wiki/File:Vietnamese_%22banh_trang_tron%22.JPG'),
    ('banh-xeo', 'pelican from Tokyo, Japan', 'CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0', 'https://commons.wikimedia.org/wiki/File:B%C3%A1nh_x%C3%A8o_(15826153307).jpg'),
    ('bo-la-lot', 'SauceSupreme', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0', 'https://commons.wikimedia.org/wiki/File:Banh_Hoi_Bo_La_Lot.jpg'),
    ('bun-bo-hue', 'Beelerb', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:B%C3%BAn_b%C3%B2_Hu%E1%BA%BF_%E1%BB%9F_%C4%90%C3%A0_N%E1%BA%B5ng.jpg'),
    ('bun-cha', 'Ser Amantio di Nicolao', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Bun_cha,_Hai_Duong_restaurant,_Eden_Center.jpg'),
    ('bun-cha-ca', 'Phương Huy', 'Public domain', NULL, 'https://commons.wikimedia.org/wiki/File:B%C3%BAn_ch%E1%BA%A3_c%C3%A1,_th%C3%A1ng_8_n%C4%83m_2018.JPG'),
    ('bun-dau-mam-tom', 'trungnguyen299', 'CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0', 'https://commons.wikimedia.org/wiki/File:B%C3%BAn_%C4%91%E1%BA%ADu_m%E1%BA%AFm_t%C3%B4m.jpg'),
    ('bun-rieu-cua', 'Andy Li', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:Crab_noodle_soup_-_Pho_2025-11-12.jpg'),
    ('bun-thang', 'Nguyễn Thanh Quang', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'https://commons.wikimedia.org/wiki/File:B%C3%BAn_thang.JPG'),
    ('ca-kho-to', 'Charles Haynes', 'CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0', 'https://commons.wikimedia.org/wiki/File:C%C3%A1_kho_t%E1%BB%99,_c%C3%A1_h%C3%BA.jpg'),
    ('canh-chua-ca-loc', 'Jason Hutchens', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0', 'https://commons.wikimedia.org/wiki/File:Canhchua2.jpg'),
    ('cao-lau', 'Chainwit.', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:Cao_l%E1%BA%A7u_H%E1%BB%99i_An_(2024).jpg'),
    ('cha-ca', 'Phương Huy', 'Public domain', NULL, 'https://commons.wikimedia.org/wiki/File:Ch%E1%BA%A3_c%C3%A1_L%C3%A3_V%E1%BB%8Dng_H%C3%A0_N%E1%BB%99i.jpg'),
    ('chao-long', 'hongnhung106', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0', 'https://commons.wikimedia.org/wiki/File:Ch%C3%A1o_l%C3%B2ng.jpg'),
    ('com-ga', 'Đông Sơn', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'https://commons.wikimedia.org/wiki/File:C%C6%A1m_g%C3%A0_Tam_K%E1%BB%B3,_Qu%E1%BA%A3ng_Nam.JPG'),
    ('com-tam-suon', 'Christopher Crouzet', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:C%C6%A1m_T%E1%BA%A5m,_Da_Nang,_Vietnam.jpg'),
    ('goi-cuon', 'pelican from Tokyo, Japan', 'CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0', 'https://commons.wikimedia.org/wiki/File:Vietnamese_spring_rolls_(23691938909).jpg'),
    ('hot-vit-lon', 'Judgefloro', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:06749jfCuisine_Foods_Takoyaki_cooking_Balut_Penoy_Baliuag_Bulacanfvf_09.jpg'),
    ('hu-tieu-nam-vang', 'SauceSupreme', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0', 'https://commons.wikimedia.org/wiki/File:H%E1%BB%A7_ti%E1%BA%BFu_Nam_Vang.jpg'),
    ('mi-quang', 'Jpatokal', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mi_Quang_1A_Danang.jpg'),
    ('nem-ran', 'pelican from Tokyo, Japan', 'CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0', 'https://commons.wikimedia.org/wiki/File:Fried_spring_rolls_(13959454026).jpg'),
    ('pho-bo', 'pelican from Tokyo, Japan', 'CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0', 'https://commons.wikimedia.org/wiki/File:Beef_pho_(14698023972).jpg'),
    ('xoi-xeo', 'Viethavvh', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:X%C3%B4i_x%C3%A9o.jpg')
) AS v (slug, author, license, license_url, source_url)
WHERE d.image_url = '/images/placeholder-' || v.slug || '.jpg';
