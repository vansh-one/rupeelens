"""Actual loopback app regression, mocked API only. Requires Python Playwright/Chromium."""
from pathlib import Path
import os, subprocess, urllib.request, time, tempfile, json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
URL="http://127.0.0.1:8794"
NOTE="Verified the specific printed receipt line and exact amount against the original source."
PRIOR="Earlier reviewer confirmed the receipt source."

def wait_for(page,predicate,description):
    for _ in range(60):
        if predicate():return
        page.wait_for_timeout(50)
    raise AssertionError(description)

def backup_fixtures(directory):
    raw=subprocess.check_output(["node","--input-type=module","-e",'''import {encodeBackup} from "./public/core.js"; import {SAMPLE_LEDGER} from "./public/fixtures.js"; const x=JSON.parse(encodeBackup(SAMPLE_LEDGER,400000)); x.format="rupeelens-personal-v1"; for(const i of [0,1]){const r=x.receipts[i],it=r.items[0],q=it.label+" price "+(it.amount/100).toFixed(2);r.source=r.source.replace(it.evidence,q);it.evidence=q;}x.receipts[0].reviewNote="Earlier reviewer confirmed the receipt source."; console.log(JSON.stringify(x));'''],cwd=ROOT)
    old=Path(directory)/"legacy.json";old.write_bytes(raw)
    invalid=json.loads(raw);invalid["receipts"][0]["total"]+=1
    bad=Path(directory)/"invalid.json";bad.write_text(json.dumps(invalid))
    return old,bad

def run(browser,viewport,old,bad):
    page=browser.new_page(viewport=viewport,accept_downloads=True)
    pending=[];calls=[];errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    def mock(route):
        body=route.request.post_data_json
        assert body["action"]=="translate",body
        assert set(body)=={"action","input","language","consent"} and body["consent"] is True
        assert route.request.headers["x-rupeelens-key"]=="test_key_not_real_123456789"
        calls.append(body);pending.append(route)
    page.route("**/api/sarvam",mock)
    page.goto(URL)
    button=page.locator('[data-action="translation"]')
    button.click();assert not calls
    page.locator("#translationConsent").check();button.click()
    page.locator("#apiKey").fill("test_key_not_real_123456789");page.locator('[data-action="save-key"]').click()
    assert not page.locator("#translationConsent").is_checked() and not calls
    # Check actual posted text equals the visible exact preview; no consent reuse.
    def dispatch(language,expected):
        if page.locator("#language").input_value()!=language:page.locator("#language").select_option(language)
        text=page.locator("#translationPreview").text_content()
        page.locator("#translationConsent").check();button.click()
        wait_for(page,lambda:len(calls)==expected,"mock request did not arrive")
        assert calls[-1]["input"]==text and calls[-1]["language"]==language
        assert not page.locator("#translationConsent").is_checked()
        return pending[-1]
    stale=dispatch("hi-IN",1)
    page.locator("#language").select_option("pa-IN")
    assert page.locator("#translated").is_hidden() and not page.locator("#translationConsent").is_checked()
    current=dispatch("pa-IN",2);current.fulfill(json={"translated":"ਪੰਜਾਬੀ ਮੌਜੂਦਾ ਨਤੀਜਾ"})
    page.locator("#translated").wait_for(state="visible")
    assert "Punjabi" in page.locator("#translated").inner_text()
    stale.fulfill(json={"translated":"STALE HINDI"});page.wait_for_timeout(200)
    assert "STALE HINDI" not in page.locator("#translated").inner_text()
    assert page.locator("#translated p[lang=pa-IN]").inner_text()=="ਪੰਜਾਬੀ ਮੌਜੂਦਾ ਨਤੀਜਾ"
    button.click();assert len(calls)==2
    # Switching mode away and back invalidates already-dispatched result.
    stale=dispatch("pa-IN",3);page.locator('[data-action="switch-mode"]').click();page.locator('[data-action="switch-mode"]').click()
    stale.fulfill(json={"translated":"STALE MODE"});page.wait_for_timeout(200);assert page.locator("#translated").is_hidden()
    assert not page.locator("#translationConsent").is_checked()
    # Saving a newly reviewed receipt changes the ledger; delayed result must not attach.
    stale=dispatch("hi-IN",4);page.locator('[data-action="add"]').first.click();page.locator('[data-action="sample"]').click();page.locator("#reviewConfirm").check();page.locator('#reviewForm button[type="submit"]').click()
    assert "1,950" in page.locator(".metric-value").first.inner_text()
    stale.fulfill(json={"translated":"STALE LEDGER"});page.wait_for_timeout(200);assert page.locator("#translated").is_hidden()
    assert not page.locator("#translationConsent").is_checked()
    # Legacy migration UI: preview only, reject missing per-receipt confirmation, no changes on invalid file.
    page.locator('[data-action="switch-mode"]').click();page.locator('[data-action="backup"]').first.click()
    page.locator("#backupFile").set_input_files(str(old));page.locator("#legacyNote0").wait_for()
    assert "2 earlier receipt(s)" in page.locator("#backupStatus").inner_text()
    assert "Original saved receipt text" in page.locator("#backupPreview").inner_text()
    assert PRIOR in page.locator("#backupPreview").inner_text()
    page.locator("#backupConfirm").check();page.locator('[data-action="backup-restore"]').click()
    assert "every newly flagged" in page.locator("#backupError").inner_text() or "Each newly flagged" in page.locator("#backupError").inner_text()
    assert page.locator("#navCount").inner_text()=="0"
    page.locator("#legacyNote0").fill(NOTE);page.locator("#legacyConfirm0").check();page.locator("#legacyNote1").fill(NOTE)
    page.locator('[data-action="backup-restore"]').click();assert "Each newly flagged" in page.locator("#backupError").inner_text()
    assert page.locator("#navCount").inner_text()=="0"
    page.locator("#backupFile").set_input_files(str(bad))
    wait_for(page,lambda:"fails reconciliation" in page.locator("#backupError").inner_text(),"invalid total not rejected")
    assert not page.locator("#backupConfirm").is_checked() and page.locator("#navCount").inner_text()=="0"
    page.locator("#backupFile").set_input_files(str(old));page.locator("#legacyNote0").wait_for()
    assert not page.locator("#legacyNote0").input_value() and not page.locator("#legacyConfirm0").is_checked()
    for i in [0,1]:page.locator(f"#legacyNote{i}").fill(NOTE);page.locator(f"#legacyConfirm{i}").check()
    page.locator("#backupConfirm").check();page.locator('[data-action="backup-restore"]').click()
    wait_for(page,lambda:page.locator("#navCount").inner_text()=="5","legacy restore failed")
    assert "1,670" in page.locator(".metric-value").first.inner_text()
    page.locator('[data-action="backup"]').first.click()
    with page.expect_download() as result:page.locator('[data-action="backup-download"]').click()
    saved=json.loads(Path(result.value.path()).read_text());assert saved["format"]=="rupeelens-personal-v2"
    assert saved["receipts"][0]["priorReviewNote"]==PRIOR and saved["receipts"][0]["reviewNote"]==NOTE
    assert saved["receipts"][1]["reviewNote"]==NOTE and saved["budgetPaise"]==400000
    assert "test_key_not_real" not in json.dumps(saved)
    assert not errors,errors;assert len(calls)==4
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print(viewport,"PASS translation exact consent, delayed language/mode/ledger invalidation; legacy per-receipt review, invalid-file atomic rejection, v2 export. Four mocked calls; zero provider calls.")
    page.close()

if __name__=="__main__":
    server=subprocess.Popen(["node","scripts/dev.mjs"],cwd=ROOT,env={**os.environ,"PORT":"8794"})
    try:
        for _ in range(50):
            try:
                with urllib.request.urlopen(URL,timeout=.25):break
            except Exception:time.sleep(.1)
        else:raise RuntimeError("Local app unavailable")
        with tempfile.TemporaryDirectory() as tmp:
            old,bad=backup_fixtures(tmp)
            with sync_playwright() as p:
                options={"headless":True,"args":["--no-sandbox"]}
                if os.environ.get("CHROMIUM_PATH"):options["executable_path"]=os.environ["CHROMIUM_PATH"]
                browser=p.chromium.launch(**options)
                for viewport in [{"width":1440,"height":850},{"width":390,"height":844}]:run(browser,viewport,old,bad)
                browser.close()
    finally:server.terminate();server.wait(timeout=5)
