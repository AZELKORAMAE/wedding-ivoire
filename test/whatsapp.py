"""Run against a local copy. Intercept all requests outside the test server."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright


def check(browser, origin, lang, fragment, first, last):
    page = browser.new_page(
        viewport={"width": 390 if lang == "fr" else 1280, "height": 844},
        reduced_motion="reduce",
    )
    page.set_default_timeout(5000)
    errors, outgoing = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def intercept(route):
        if route.request.url.startswith(origin + "/"):
            assert "/api/" not in route.request.url
            route.continue_()
        else:
            outgoing.append(route.request.url)
            route.fulfill(status=200, content_type="text/plain", body="Intercepted")

    page.route("**/*", intercept)
    page.goto(origin + "/" + fragment)
    page.click("#open")
    page.click(f'#languages button[lang="{lang}"]')
    assert not page.is_visible("#guest-form")
    page.click("#received")
    page.click("#confirm")
    assert not outgoing
    page.fill('[name="firstName"]', "   ")
    page.fill('[name="lastName"]', last)
    page.click("#confirm")
    assert page.is_visible("#invalid-name")
    assert not outgoing
    page.fill('[name="firstName"]', " " + first + " ")
    assert not page.is_visible("#invalid-name")
    with page.expect_navigation():
        page.click("#confirm")
    assert not errors, errors
    assert len(outgoing) == 1
    target = urlsplit(outgoing[0])
    assert target.scheme == "https" and target.netloc == "wa.me"
    assert target.path == "/212693700583"
    params = parse_qs(target.query)
    assert list(params) == ["text"]
    message = params["text"][0]
    assert message.startswith("Yes")
    assert ("Je confirme ma présence" if lang == "fr" else "I’ll be there") in message
    assert message.endswith("\n" + first + " " + last)
    print(lang, "OK")
    page.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as runner:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = runner.chromium.launch(executable_path=which("chromium"))
        origin = os.getenv("TEST_ORIGIN", f"http://127.0.0.1:{server.server_port}")
        check(browser, origin, "fr", "", "Léa", "D’Haÿ")
        check(browser, origin, "en", "#wa=123456789", "وِصال", "العمراني")
        browser.close()
        server.shutdown()
