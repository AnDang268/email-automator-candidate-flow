-- Seed System Templates
INSERT INTO "public"."printing_templates" ("name", "label_width", "label_height", "paper_width", "is_system")
VALUES
    ('1 Tem 50x50mm (Standard)', 50, 50, '105mm', true),
    ('2 Tem 35x22mm (Shop/Tạp hóa)', 35, 22, '75mm', true),
    ('2 Tem 50x30mm (Vận chuyển)', 50, 30, '105mm', true),
    ('3 Tem 35x22mm (Siêu thị)', 35, 22, '110mm', true);
