"""Check portfolio navigation against a served build with Python Playwright and Chrome."""
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def check_flows(page, origin, locale):
    other = "" if locale else "/zh"
    work = f"{origin}{locale}/work/"
    achievements = f"{origin}{locale}/achievements/"
    language = page.locator(".language-link")
    close = page.locator(".dialog-close")
    crop = page.locator('[data-project="crop"]')
    page.goto(f"{origin}{locale}/#top")
    page.locator('a[href$="/work/#detail-crop"]').first.press("Enter")
    page.wait_for_url(work + "#detail-crop", wait_until="load")
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    expect(close).to_be_focused()
    page.keyboard.press("Escape")
    expect(crop).to_be_focused()
    expect(crop).to_be_in_viewport(ratio=1)

    for opener in page.locator(".project-open").all():
        opener.press("Enter")
        expect(close).to_be_focused()
        page.keyboard.press("Escape")
        expect(opener).to_be_focused()

    page.locator('[data-filter="engineering"]').click()
    expect(page.locator(".project:visible")).to_have_count(2)
    language.click()
    page.wait_for_url(f"{origin}{other}/work/?category=engineering#work")
    expect(page.locator(".project:visible")).to_have_count(2)
    page.reload()
    expect(page.locator('[data-filter="engineering"]')).to_have_attribute("aria-pressed", "true")
    language.click()
    page.wait_for_url(work + "?category=engineering#work")
    page.locator('[data-filter="all"]').click()
    expect(page.locator(".project:visible")).to_have_count(5)
    assert not urlsplit(page.url).query

    page.goto(achievements + "#publications")
    search, year = page.locator("#paper-search"), page.locator("#paper-year")
    search.fill("LViT-CB")
    assert page.locator(".publication:visible").evaluate_all("xs => xs.map(x => x.id)") == [
        "paper-lvit-cb", "paper-lvit-cb-itaoi"
    ]
    year.select_option("2024")
    expect(page.locator(".empty-state")).to_be_visible()
    page.locator("#reset-papers").click()
    expect(page.locator(".publication:visible")).to_have_count(6)
    year.select_option("2024")
    expect(page.locator("#paper-count")).to_have_text("1 筆發表" if locale else "1 publication")
    language.click()
    page.wait_for_url(f"{origin}{other}/achievements/?year=2024#publications")
    expect(year).to_have_value("2024")
    expect(page.locator(".publication:visible")).to_have_count(1)
    year.select_option("all")
    expect(page.locator(".publication:visible")).to_have_count(6)
    assert not urlsplit(page.url).query


if __name__ == "__main__":
    origin = (sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173").rstrip("/")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", chromium_sandbox=True)
        for width, height in [(390, 844), (1440, 900)]:
            for locale in ["", "/zh"]:
                context = browser.new_context(viewport={"width": width, "height": height},
                                              has_touch=width == 390, is_mobile=width == 390)
                check_flows(context.new_page(), origin, locale)
                context.close()
                print(f"{width}px {locale or '/en'}: project focus, language filters and paper search passed")
        browser.close()
