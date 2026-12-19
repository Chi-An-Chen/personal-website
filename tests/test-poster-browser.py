"""Verify the poster, touch and keyboard paths against an Astro preview."""
import argparse
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def gesture(page, x, y, dx, dy):
    """Use real browser hit testing for drags that cross the switch bounds."""
    if page.context.browser.browser_type.name == "chromium" and page.viewport_size["width"] < 600:
        client = page.context.new_cdp_session(page)
        for i in range(9):
            client.send("Input.dispatchTouchEvent", {
                "type": "touchStart" if not i else "touchMove",
                "touchPoints": [{"x": x + dx*i/8, "y": y + dy*i/8, "id": 1}],
            })
        client.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        client.detach()
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+dx, y+dy, steps=9)
        page.mouse.up()


def check_poster(page, origin, lang, touch):
    home = origin + lang + "/"
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(home)
    cover = page.locator("#opening")
    switch = page.get_by_role("switch")
    expect(cover).to_be_visible()
    assert page.locator(".question").text_content().strip() == (
        "從一個問題開始。" if lang else "It starts with a question."
    )
    assert page.locator(".site-header").evaluate("el=>el.inert")
    if touch and page.context.browser.browser_type.name == "chromium":
        gesture(page, 190, 520, 0, -95)
    elif touch:
        page.touchscreen.tap(160, 260)
    else:
        page.mouse.wheel(0, 80)
    expect(page.locator("body")).to_have_class(re.compile("is-lifting"))
    expect(page.locator(".flying-period")).to_be_visible()
    expect(cover).to_be_hidden()
    expect(switch).to_have_attribute("aria-checked", "false")
    expect(page.locator("#hero-name")).to_be_focused()
    expect(page.locator(".profiles a")).to_have_count(0)
    expect(page.locator(".question-index li a")).to_have_count(5)
    expect(page.locator("#research em")).to_have_text("AI 如何運作。" if lang else "how AI works.")
    assert page.evaluate("window.scrollY") < 5
    knob = page.locator(".hyphen-knob").bounding_box()
    gesture(page, knob["x"]+knob["width"]/2, knob["y"]+knob["height"]/2, 128, 0)
    expect(switch).to_have_attribute("aria-checked", "true")
    expect(page.locator("#engineering")).to_be_visible()
    expect(page.locator("#engineering em")).to_have_text("人們的工作方式" if lang else "how people work.")
    expect(page.locator("#research")).to_be_hidden()
    expect(page.locator("body")).to_have_attribute("data-focus", "engineering")
    assert urlsplit(page.url).query == "mode=engineering"
    page.locator(".language-link").click()
    expect(switch).to_have_attribute("aria-checked", "true")
    expect(cover).to_be_hidden()
    assert urlsplit(page.url).path == urlsplit(origin + ("/" if lang else "/zh/")).path
    page.locator(".language-link").click()
    expect(switch).to_have_attribute("aria-checked", "true")
    switch.press("ArrowLeft")
    expect(switch).to_have_attribute("aria-checked", "false")
    switch.press("Space")
    expect(switch).to_have_attribute("aria-checked", "true")
    page.locator('[data-mode="research"]').click()
    expect(page.locator("#research")).to_be_visible()
    assert not urlsplit(page.url).query
    if touch:
        page.locator(".menu-button").tap()
        expect(page.locator("#mobile-nav")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator("#mobile-nav")).to_be_hidden()
    page.reload()
    expect(cover).to_be_hidden()
    page.locator(".replay-intro").click()
    expect(cover).to_be_visible()
    expect(page.locator(".opening-skip")).to_be_focused()
    page.keyboard.press("Escape")
    expect(cover).to_be_hidden()
    page.locator(".replay-intro").click()
    page.locator(".opening-enter").press("Enter")
    expect(cover).to_be_hidden()
    assert page.evaluate("window.scrollY") < 5
    page.locator("a.index-down" if not touch else ".site-header .nav-resume").click()
    if not touch:
        expect(page.locator("#exhibition-title")).to_be_in_viewport()
    else:
        expect(page.locator(".resume-download")).to_be_visible()
    assert not errors, errors


def check_compatibility(browser, origin):
    page = browser.new_page(java_script_enabled=False, viewport={"width": 390, "height": 844})
    page.goto(origin + "/")
    expect(page.locator("#opening")).to_be_hidden()
    expect(page.locator(".hero-name")).to_be_visible()
    expect(page.locator(".desktop-nav a")).to_have_count(4)
    page.locator('.question-index a[href$="#detail-crop"]').click()
    expect(page.locator("#detail-crop")).to_be_in_viewport()
    page.close()
    page = browser.new_page()
    page.add_init_script("""const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, options) {
          if (type.includes('webgl')) return null;
          return original.apply(this, arguments);
        };""")
    page.goto(origin + "/")
    expect(page.locator("#opening .fallback")).to_be_visible()
    page.locator(".opening-skip").click()
    expect(page.locator("#opening")).to_be_hidden()
    expect(page.locator(".hero-name")).to_be_visible()
    page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin", nargs="?", default="http://127.0.0.1:4321/personal-website")
    parser.add_argument("--engine", choices=["chrome", "webkit", "firefox"], default="chrome")
    args = parser.parse_args()
    origin = args.origin.rstrip("/")
    with sync_playwright() as p:
        browser = (p.chromium.launch(channel="chrome", chromium_sandbox=True) if args.engine=="chrome"
                   else getattr(p,args.engine).launch())
        for width, height in [(390, 844), (1440, 900)]:
            for lang in ["", "/zh"]:
                context = browser.new_context(
                    viewport={"width":width, "height":height}, has_touch=width < 600,
                    is_mobile=width<600 and args.engine!="firefox",
                    reduced_motion="reduce" if lang else "no-preference",
                )
                page = context.new_page()
                page.set_default_timeout(7500)
                check_poster(page, origin, lang, width<600)
                context.close()
                print(f"{args.engine} {width}px {lang or '/en'} poster and controls passed",flush=True)
        check_compatibility(browser, origin)
        browser.close()
        print("No-script, deep link and WebGL fallback passed.")


if __name__ == "__main__":
    main()
