"""Optional browser regression. Requires Python Playwright + installed Chromium.
Runs against loopback only, records no credentials, and makes no paid requests.
Set CHROMIUM_PATH to an installed browser binary if needed.
"""
from pathlib import Path
import os, subprocess, urllib.request, time
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
PORT="8793"
URL="http://127.0.0.1:"+PORT
def wait_server():
    for _ in range(50):
        try:
            with urllib.request.urlopen(URL,timeout=0.25) as r:
                if r.status==200:return
        except Exception:time.sleep(.1)
    raise RuntimeError("Local app unavailable")
def run(browser, viewport):
    page=browser.new_page(viewport=viewport,accept_downloads=True)
    calls=[];errors=[]
    page.on("request",lambda request:calls.append(request.url) if "/api/sarvam" in request.url else None)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(URL)
    assert "1,670" in page.locator(".metric-value").first.inner_text()
    page.locator('[data-action="tour"]').click()
    assert page.get_by_role("heading",name="Five products. One useful workflow.").is_visible()
    assert page.get_by_text("EXACT TRANSCRIPT",exact=True).is_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    if os.environ.get("DAY2_SCREENSHOTS"):
        page.screenshot(path=str(Path(os.environ["DAY2_SCREENSHOTS"])/f"tour-{viewport['width']}.png"),full_page=True)
    assert "Fictional test receipt" in page.locator("blockquote").first.inner_text()
    assert page.locator(".tour-receipt").evaluate("(img)=>img.complete&&img.naturalWidth>0")
    page.locator('[data-action="tour-practice"]').click()
    assert page.get_by_role("heading",name="Review & reconcile").is_visible()
    assert "Fictional example" in page.locator("#receiptBody").inner_text()
    page.keyboard.press("Escape")
    assert not page.locator("#receiptDialog").evaluate("(d)=>d.open")
    page.locator('[data-action="planner"]').last.click()
    page.locator('[data-action="plan-example"]').click()
    assert "451" in page.locator("#planTotals").inner_text()
    assert "1,879" in page.locator("#planTotals").inner_text()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    if os.environ.get("DAY2_SCREENSHOTS"):
        page.screenshot(path=str(Path(os.environ["DAY2_SCREENSHOTS"])/f"planner-{viewport['width']}.png"),full_page=True)
    assert page.locator("#planQty0").evaluate("(el)=>document.activeElement===el")
    page.locator("#planQty0").fill("1e2")
    assert "partial" in page.locator("#planTotals").inner_text()
    assert page.locator("#planQty0").get_attribute("aria-invalid")=="true"
    page.locator("#planQty0").fill("2")
    assert page.locator("#planQty0").get_attribute("aria-invalid")=="false"
    page.locator("#planQuote0").fill("")
    assert "2 of 3" in page.locator("#planTotals").inner_text()
    assert "201" in page.locator("#planTotals").inner_text()
    page.locator("#planQuote0").fill("250")
    page.locator("#planResult0 [data-action=detail]").click()
    assert "Nukkad Fresh Market" in page.locator("#receiptBody").inner_text()
    page.keyboard.press("Escape")
    with page.expect_download() as d:
        page.locator('[data-action="plan-export"]').click()
    text=Path(d.value.path()).read_text()
    assert "FICTIONAL DEMO" in text and "₹451" in text
    page.locator('[data-action="switch-mode"]').click()
    assert "No reviewed products yet" in page.locator("#main").inner_text()
    page.locator('[data-action="switch-mode"]').click()
    assert "451" in page.locator("#planTotals").inner_text()
    page.locator('.sidebar button[data-action="overview"]').click()
    assert "1,670" in page.locator(".metric-value").first.inner_text()
    assert not calls, calls
    assert not errors,errors
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print(viewport,"PASS actual local no-key tour, sample, shopping planner, arithmetic, keyboard, export and mode isolation")
    page.close()

if __name__=="__main__":
    server=subprocess.Popen(["node","scripts/dev.mjs"],cwd=ROOT,env={**os.environ,"PORT":PORT})
    try:
        wait_server()
        with sync_playwright() as p:
            options={"headless":True,"args":["--no-sandbox"]}
            if os.environ.get("CHROMIUM_PATH"):options["executable_path"]=os.environ["CHROMIUM_PATH"]
            browser=p.chromium.launch(**options)
            for viewport in [{"width":1440,"height":850},{"width":390,"height":844}]:run(browser,viewport)
            browser.close()
    finally:server.terminate();server.wait(timeout=5)
