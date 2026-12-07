"""Preview helper for the High Demand RPL website (you don't need to upload this file).

    python main.py                         opens the website in your web browser
    python main.py --screenshot shot.png   saves a picture of the home page and exits
    python main.py --self-test result.json checks the menu, filter and Skills Check form and exits

Uses Microsoft Edge or Google Chrome in the background (no window, never takes focus).
"""
import html as html_lib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent


def find_browser():
    candidates = [
        os.path.expandvars(r"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"),
        os.path.expandvars(r"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"),
        os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe"),
        os.path.expandvars(r"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"),
        os.path.expandvars(r"%LocalAppData%\Google\Chrome\Application\chrome.exe"),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    ]
    for c in candidates:
        if c and os.path.isfile(c):
            return c
    for name in ("msedge", "google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"):
        p = shutil.which(name)
        if p:
            return p
    return None


def run_headless(args, timeout=120):
    browser = find_browser()
    if not browser:
        raise RuntimeError("No Edge or Chrome browser found")
    profile = tempfile.mkdtemp(prefix="hdrpl_")
    try:
        cmd = [browser, "--headless", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
               "--no-default-browser-check", "--mute-audio", f"--user-data-dir={profile}"] + args
        return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout,
                              encoding="utf-8", errors="replace")
    finally:
        shutil.rmtree(profile, ignore_errors=True)


def screenshot(out):
    out = Path(out).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        out.unlink()
    url = (HERE / "index.html").as_uri()
    attempts = [
        ["--window-size=1366,900", "--virtual-time-budget=4000", f"--screenshot={out}", url],
        ["--window-size=1366,900", "--virtual-time-budget=4000", f"--screenshot={out}", url],
        ["--headless=new", "--window-size=1366,900", f"--screenshot={out}", url],
    ]
    for args in attempts:
        try:
            run_headless(args)
        except subprocess.TimeoutExpired:
            pass
        for _ in range(50):  # the browser can finish writing a moment after it exits
            if out.exists() and out.stat().st_size > 0:
                break
            time.sleep(0.1)
        if out.exists() and out.stat().st_size > 0:
            break
    print("saved" if out.exists() else "failed", out)
    return 0 if out.exists() else 1


SELF_TEST_JS = r"""
(function () {
  var out = document.getElementById('out');
  var frame = document.getElementById('f');
  var steps = [];
  var BASE = %BASE%;
  var finished = false;
  function finish() {
    if (finished) return; finished = true;
    var json = JSON.stringify({ version: 1, steps: steps });
    out.textContent = json; document.title = 'SELFTEST:' + json;
  }
  function load(page, cb) {
    frame.onload = function () { setTimeout(function () { cb(frame.contentWindow, frame.contentDocument); }, 400); };
    frame.src = BASE + page;
  }
  function safe(name, fn) { try { fn(); } catch (e) { steps.push({ step: name, passed: false, detail: 'error: ' + e.message }); } }

  // HUD: header, logo, menu, CTA, contact details filled from settings.js, mobile call bar
  load('index.html', function (w, d) {
    safe('hud', function () {
      var S = w.SITE_SETTINGS || {};
      var phoneEl = d.querySelector('.site-header [data-site="phone"]');
      var checks = {
        logo: !!d.querySelector('.site-header .brand img.brand-logo') && d.querySelector('.site-header .brand img.brand-logo').naturalWidth > 0,
        menu: d.querySelectorAll('.main-nav > ul > li > a').length === 7 && d.querySelectorAll('.sub-menu a').length >= 9,
        cta: !!d.querySelector('.header-cta') && /Free Skills Check/.test(d.querySelector('.header-cta').textContent),
        phoneFromSettings: !!phoneEl && phoneEl.textContent === S.phone,
        abnInFooter: !!d.querySelector('.site-footer [data-site="abn"]'),
        callBar: !!d.querySelector('.call-bar') && /Call Now/.test(d.querySelector('.call-bar').textContent),
        heroHeadline: /Your Skills/.test(d.querySelector('h1').textContent) && !!d.querySelector('.hero-photo img') && d.querySelector('.hero-photo img').naturalWidth > 0,
        disclaimer: /non-RTO RPL support service/.test(d.querySelector('.footer-disclaimer').textContent)
      };
      var bad = Object.keys(checks).filter(function (k) { return !checks[k]; });
      steps.push({ step: 'hud', passed: bad.length === 0, detail: bad.length ? 'missing: ' + bad.join(', ') : 'logo image, poster hero photo, 7-link menu with qualifications drop-down, Free Skills Check button, phone/ABN from settings, Call Now bar, headline and disclaimer are drawn' });
    });

    // MOVE: follow the menu to Industries, then filter the list
    safe('move', function () {
      d.querySelector('.main-nav > ul > li > a[href="industries.html"]').click();
      frame.onload = function () {
        setTimeout(function () {
          var w2 = frame.contentWindow, d2 = frame.contentDocument;
          safe('move', function () {
            var onPage = /industries\.html/.test(w2.location.href);
            var total = d2.querySelectorAll('.qual-row:not(.qual-ask)').length;
            d2.querySelector('.filter-btn[data-filter="automotive"]').click();
            var shown = d2.querySelectorAll('.ind-section:not([hidden])').length;
            var autoRows = d2.querySelectorAll('.ind-section:not([hidden]) .qual-row:not([hidden])').length;
            var s = d2.getElementById('ind-search');
            d2.querySelector('.filter-btn[data-filter="all"]').click();
            s.value = 'carpentry'; s.dispatchEvent(new w2.Event('input'));
            var found = d2.querySelectorAll('.ind-section:not([hidden])');
            var lv = d2.getElementById('level-filter'); s.value = ''; s.dispatchEvent(new w2.Event('input'));
            lv.value = 'Diploma'; lv.dispatchEvent(new w2.Event('change'));
            var dip = d2.querySelectorAll('.qual-row:not([hidden])').length;
            var ok = onPage && total >= 80 && shown === 1 && autoRows >= 10 && found.length === 1 && found[0].id === 'building' && dip > 0 && dip < total;
            steps.push({ step: 'move', passed: ok, detail: 'menu link opened Qualifications=' + onPage + '; ' + total + ' qualifications; Automotive filter shows ' + shown + ' industry with ' + autoRows + ' qualifications; search "carpentry" finds ' + (found[0] ? found[0].id : 'none') + '; Diploma filter shows ' + dip });
          });
          actStep();
        }, 400);
      };
    });
  });

  // ACT: complete the 4-step Free Skills Check
  function actStep() {
    load('contact.html?industry=plumbing&qualification=CPC32420%20Certificate%20III%20in%20Plumbing', function (w, d) {
      safe('act', function () {
        var q = function (s) { return d.querySelector(s); };
        var api = w.__skillsCheck, log = [];
        log.push('prefilled=' + q('#industry').value + ' / ' + q('#qualification').value + '; suggestions=' + q('#qual-list').children.length);
        q('#industry').value = '';
        q('#btn-next').click();
        var blocked = api.getStep() === 1;
        q('#industry').value = 'building';
        q('#btn-next').click(); var s2 = api.getStep() === 2;
        q('#experience-10').click(); q('#btn-next').click(); var s3 = api.getStep() === 3;
        q('#documents-photos').click(); q('#documents-refs').click(); q('#btn-next').click(); var s4 = api.getStep() === 4;
        q('#name').value = 'Sam Example'; q('#phone').value = '0400 000 000'; q('#email').value = 'sam@example.com';
        q('#start-1m').click(); q('#consent').click();
        var valid = api.validate(4);
        var ok = blocked && s2 && s3 && s4 && valid && !q('#btn-submit').hidden;
        steps.push({ step: 'act', passed: ok, detail: log.join(' ') + '; empty step 1 blocked=' + blocked + '; reached steps 2,3,4=' + [s2, s3, s4].join(',') + '; finished form valid=' + valid });
      });
      finish();
    });
  }
  setTimeout(finish, 15000);
})();
"""


def read_title_result(url, profile, wait=90):
    """Open url in a background browser and wait until its page title holds the result."""
    browser = find_browser()
    if not browser:
        raise RuntimeError("No Edge or Chrome browser found")
    profile.mkdir(parents=True, exist_ok=True)
    proc = subprocess.Popen([browser, "--headless", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
                             "--no-default-browser-check", "--mute-audio", f"--user-data-dir={profile}",
                             "--remote-debugging-port=0", "--allow-file-access-from-files",
                             "--window-size=1366,900", url],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        port_file = profile / "DevToolsActivePort"
        end = time.time() + wait
        port = None
        while time.time() < end:
            if port is None and port_file.exists():
                first = port_file.read_text().splitlines()[:1]
                port = first[0].strip() if first and first[0].strip() else None
            if port:
                try:
                    with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=3) as r:
                        for t in json.loads(r.read().decode("utf-8")):
                            if t.get("type") == "page" and t.get("title", "").startswith("SELFTEST:"):
                                return html_lib.unescape(t["title"][len("SELFTEST:"):])
                except OSError:
                    pass
            time.sleep(0.4)
        return None
    finally:
        if os.name == "nt":
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(proc.pid)], capture_output=True)
        else:
            proc.kill()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            pass


def self_test(out):
    out = Path(out).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="hdrpl_test_"))
    result = {"version": 1, "steps": []}
    try:
        base = HERE.as_uri() + "/"
        html = ("<!doctype html><html><body><pre id='out'>pending</pre>"
                "<iframe id='f' style='width:1366px;height:900px'></iframe><script>"
                + SELF_TEST_JS.replace("%BASE%", json.dumps(base)) + "</script></body></html>")
        page = tmp / "selftest.html"
        page.write_text(html, encoding="utf-8")
        text = read_title_result(page.as_uri(), tmp / "profile")
        if text:
            result = json.loads(text)
        else:
            result["steps"].append({"step": "run", "passed": False, "detail": "browser gave no result"})
    except Exception as e:  # noqa: BLE001
        result["steps"].append({"step": "run", "passed": False, "detail": str(e)})
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    names = {s["step"] for s in result["steps"]}
    for need in ("move", "act", "hud"):
        if need not in names:
            result["steps"].append({"step": need, "passed": False, "detail": "did not run"})
    out.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps(result, indent=2))
    return 0 if all(s["passed"] for s in result["steps"]) else 1


def main(argv):
    if "--screenshot" in argv:
        return screenshot(argv[argv.index("--screenshot") + 1])
    if "--self-test" in argv:
        return self_test(argv[argv.index("--self-test") + 1])
    webbrowser.open((HERE / "index.html").as_uri())
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
