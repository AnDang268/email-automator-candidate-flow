"""Khảo sát màn hình web (chỉ đọc). Bạn tự đăng nhập và tự bấm menu; script chỉ ghi lại.

Cài đặt (1 lần):  pip install playwright && playwright install chromium
Chạy:             python scripts/khao_sat_man_hinh.py
"""
import json
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

URL = "https://topkpi.toppion.com.vn"
OUT = Path("ket_qua_khao_sat")

# Chỉ lấy nhãn giao diện, không lấy giá trị trong ô nhập và dữ liệu trong bảng
JS = r"""() => {
  const pick = sel => [...new Set([...document.querySelectorAll(sel)]
    .filter(e => e.getClientRects().length)
    .map(e => (e.innerText || e.getAttribute('placeholder') || e.getAttribute('title')
               || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' '))
    .filter(t => t && t.length < 100))];
  return {
    tieu_de: pick('h1,h2,h3,.page-title,.card-title,.modal-title,.ant-modal-title'),
    menu: pick('nav a, aside a, [role=menuitem], .sidebar a, .ant-menu-item, .ant-menu-submenu-title'),
    tab: pick('[role=tab], .nav-tabs a, .ant-tabs-tab'),
    nhan_truong: pick('label, input[placeholder], textarea[placeholder]'),
    nut: pick('button, [role=button], a.btn, input[type=submit]'),
    cot_bang: pick('th, [role=columnheader]'),
  };
}"""


def main():
    (OUT / "anh").mkdir(parents=True, exist_ok=True)
    api, ket_qua = set(), []

    def ghi_api(req):
        if req.resource_type in ("xhr", "fetch"):
            # Bỏ query string, không lấy header hay nội dung gửi đi
            api.add(f"{req.method} {urlsplit(req.url).path}")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        context.on("request", ghi_api)
        context.new_page().goto(URL)
        input("Đăng nhập trong cửa sổ trình duyệt, xong bấm Enter... ")
        api.clear()

        while True:
            ten = input("\nMở màn hình cần ghi, gõ đường dẫn menu (vd: KPI > Danh sách), q để thoát: ").strip()
            if ten.lower() == "q":
                break
            if not ten:
                continue
            page = context.pages[-1]
            page.wait_for_timeout(500)
            ma = f"SCR-{len(ket_qua) + 1:03d}"
            page.screenshot(path=str(OUT / "anh" / f"{ma}.png"), full_page=True)
            muc = {"ma": ma, "menu_path": ten, "url": page.url.split("?")[0], **page.evaluate(JS)}
            muc["api"] = sorted(api)
            api.clear()
            ket_qua.append(muc)
            (OUT / "man_hinh.json").write_text(
                json.dumps(ket_qua, ensure_ascii=False, indent=2), encoding="utf-8")
            print(f"Đã ghi {ma}")

        browser.close()
    print(f"Xong: {len(ket_qua)} màn hình trong thư mục {OUT}")


if __name__ == "__main__":
    main()
