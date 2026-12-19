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

    # One Back action returns from a sequence of detail views to its origin.
    crop.press("Enter")
    page.locator("#project-dialog .detail-next").press("Enter")
    page.wait_for_url(work + "#detail-veritool")
    expect(page.locator("#project-dialog .study-veritool")).to_be_visible()
    page.go_back()
    expect(crop).to_be_focused()
    expect(page.locator("#project-dialog")).to_be_hidden()

    for opener in page.locator(".project-open").all():
        opener.press("Enter")
        expect(close).to_be_focused()
        group = page.locator("#project-dialog .study-switch")
        for choice in group.locator("label").all():
            choice.click()
            value = group.locator("input:checked").input_value()
            expect(page.locator(f'#project-dialog [data-scene="{value}"]')).to_be_visible()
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


    # Mock both Clipboard outcomes to avoid changing a developer's clipboard.
    page.evaluate("""Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: {writeText: async text=>{window.testCitation=text}}
    })""")
    copy = page.locator(".copy-citation").first
    citation = copy.get_attribute("data-citation")
    copy.click()
    expect(copy).to_have_attribute("aria-label", "已複製引用" if other else "Citation copied")
    assert page.evaluate("window.testCitation") == citation
    page.evaluate("() => { navigator.clipboard.writeText=async()=>{throw new Error('denied')}; }")
    copy.click()
    field = page.locator(".citation-text")
    expect(field).to_be_focused()
    expect(field).to_have_value(citation)
    assert field.evaluate("e=>e.selectionEnd-e.selectionStart===e.value.length")
    field.press("Escape")
    expect(field).to_have_count(0)
    expect(copy).to_be_focused()

    year.select_option("2024")
    award = page.locator('.awards-list a[href^="#paper-"]').first
    award.click()
    expect(year).to_have_value("all")
    expect(page.locator(award.get_attribute('href'))).to_be_in_viewport()

    page.goto(f"{origin}{locale}/about/#credentials")
    expect(page.locator(".quote-bookmark blockquote")).to_have_text("One must imagine Sisyphus happy.")
    expect(page.locator(".quote-bookmark em")).to_have_text("happy.")
    expect(page.locator(".quote-bookmark cite")).to_have_text("The Myth of Sisyphus")
    portrait = page.locator(".portrait-toggle")
    expect(portrait).to_have_attribute("aria-pressed", "false")
    expect(portrait).to_be_visible()
    portrait.press("Space")
    expect(portrait).to_have_attribute("aria-pressed", "true")
    portrait.press("ArrowRight")
    expect(portrait).to_have_attribute("aria-pressed", "false")
    portrait.click()
    expect(portrait).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#period-journey")).to_have_attribute("d")
    pause = page.locator(".ascent-control")
    pause.press("Enter")
    expect(page.locator(".ascent-dot")).to_have_css("animation-play-state", "paused")
    pause.press("Enter")
    expect(page.locator(".ascent-dot")).to_have_css("animation-play-state", "running")
    for section in page.locator("details.credentials").all():
        summary = section.locator("summary")
        summary.press("Enter")
        expect(summary).to_have_attribute("aria-expanded", "false")
        summary.press("Enter")
        expect(summary).to_have_attribute("aria-expanded", "true")
        expect(section.locator(".disclosure-content")).to_be_visible()
    page.goto(f"{origin}{locale}/experience/#role-papago")
    role = page.locator("#role-papago summary")
    role.press("Enter")
    expect(role).to_have_attribute("aria-expanded", "false")
    role.press("Space")
    expect(role).to_have_attribute("aria-expanded", "true")
    page.goto(f"{origin}{locale}/resume/")
    pdf = page.locator(".resume-download").get_attribute("href")
    assert pdf.endswith("chi-an-chen-" + ("zh" if locale else "en") + ".pdf")
    with page.expect_download() as download:
        page.locator(".resume-download").click()
    assert download.value.failure() is None
    with download.value.path().open("rb") as downloaded:
        assert downloaded.read(5) == b"%PDF-"


if __name__ == "__main__":
    origin = (sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173").rstrip("/")
    with sync_playwright() as playwright:
        for width, height in [(390, 844), (1440, 900)]:
            browser = playwright.chromium.launch(channel="chrome", chromium_sandbox=True)
            for locale in ["", "/zh"]:
                context = browser.new_context(viewport={"width": width, "height": height},
                                              has_touch=width == 390, is_mobile=width == 390)
                check_flows(context.new_page(), origin, locale)
                context.close()
                print(f"{width}px {locale or '/en'}: projects, languages, papers, awards, portrait, quote, courses, roles and résumé passed")
            browser.close()
