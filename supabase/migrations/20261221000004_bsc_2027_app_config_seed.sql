-- Seed exact Toppion B1-B3 detail values into app_config for 2027
INSERT INTO public.app_config (key, value)
VALUES (
  'bsc.strategy.plan.2027',
  '{
    "scaleCurrent": "Doanh thu 2024: 96 tỷ\nDoanh thu 2025: 116 tỷ\nDoanh thu 2026: 118 tỷ",
    "scaleFuture": "Năm 2027: Doanh thu 135.000.000.000 | Lợi nhuận: 12%\nNăm 2028: Doanh thu 160.000.000.000 | Lợi nhuận: 15%\nNăm 2029: Doanh thu 190.000.000.000 | Lợi nhuận: 15%",
    "marketCurrent": "Số đại lý có đơn năm 2026: hơn 400\nSố khách hàng nhà máy có đơn năm 2026: 120 khách hàng, Số đơn: 575, Giá trị: 6.160.000.000",
    "marketFuture": "Mở rộng độ phủ đại lý toàn quốc & tăng tỷ trọng kênh OEM/nhà máy năm 2027–2029.",
    "segmentsText": "1. Đại lý phân phối · 2. Nhà bán buôn, đại lý vòng bi và dây curoa · 3. Nhà máy sản xuất · 4. Doanh nghiệp sản xuất công nghiệp · 5. Đơn vị sửa chữa và bảo trì · 6. Xưởng cơ khí · 7. Người sử dụng máy nông nghiệp · 8. Chủ máy gặt, chủ máy nông nghiệp · 9. Nhà sản xuất thiết bị OEM · 10. Doanh nghiệp chế tạo máy và thiết bị",
    "coreProductsText": "1. Vòng bi phổ thông WIN, KYO · 2. Vòng bi công nghiệp NTN, NACHI, ROLECO, ASAHI · 3. Dây curoa truyền động công nghiệp YAMATACHI · 4. Dây curoa máy nông nghiệp TAKA · 5. Máy gặt MICHELIN Vòng bi chuyên dụng cho máy nông nghiệp NTN, NACHI",
    "strengths": [
      "Danh mục ngành hàng đa dạng",
      "Mô hình kinh doanh đa kênh: Online, Offline",
      "Năng lực ứng dụng công nghệ và dữ liệu, AI",
      "Năng lực xây dựng và phát triển thương hiệu riêng",
      "Hệ thống nhà cung cấp đa dạng phân khúc",
      "Văn hoá customer-centric"
    ],
    "advantages": [
      "Khả năng đáp ứng hàng hoá tốc độ và chi phí thấp",
      "Độ phủ thị trường và bán hàng đa kênh",
      "Năng lực kỹ thuật"
    ],
    "competitorStrengths": [
      "Quan hệ lâu năm với đại lý và khách hàng",
      "Nguồn nhập khẩu và quan hệ với nhà sản xuất",
      "Chính sách giá, chiết khấu và công nợ linh hoạt",
      "Chuyên môn hoá sâu theo ngành hàng",
      "Danh mục sản phẩm và tồn kho phong phú",
      "Uy tín của các thương hiệu quốc tế",
      "Kinh nghiệm và quan hệ của đội ngũ bán hàng"
    ],
    "competitors": [
      "Nhà nhập khẩu và phân phối chuyên ngành",
      "Nhà phân phối chính thức của thương hiệu quốc tế",
      "Nhà phân phối vật tư công nghiệp tổng hợp",
      "Nhà sản xuất bán hàng trực tiếp"
    ]
  }'
)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
