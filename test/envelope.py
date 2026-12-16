"""Exercise the local envelope generator and playback without sharing anything."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

import fitz
from playwright.sync_api import sync_playwright

SITE = 'https://wedding-ivoire.vercel.app/'


def check_pdf(page, link):
    with page.expect_download() as download:
        page.click('#download')
    with fitz.open(download.value.path(), filetype='pdf') as pdf:
        assert len(pdf) == 1
        sheet = pdf[0]
        links = sheet.get_links()
        assert len(links) == 1 and links[0]['uri'] == link
        assert links[0]['from'] == sheet.rect
        assert sheet.get_images()


def check(page, origin):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/admin')
    check_pdf(page, SITE)
    page.fill('#guest', 'عائلة العمراني')
    page.locator('fieldset label').last.click()
    check_pdf(page, SITE + '?lang=en')
    page.add_init_script("""Object.defineProperties(navigator, {
      canShare: {value: data => data.files[0].type === 'application/pdf'},
      share: {value: async data => {window.shared = data.files[0]}}
    })""")
    page.reload()
    page.fill('#guest', 'Famille Bennani')
    page.click('#share')
    assert page.evaluate('shared.size > 10000 && shared.name === "Invitation-Famille-Bennani.pdf"')

    page.goto(origin + '/?lang=en')
    assert page.locator('html').get_attribute('lang') == 'en'
    page.click('#open')
    page.wait_for_function("music.currentTime > 0 && music.src.endsWith('/titanic.mp3')")
    for event in ('blur', 'pagehide'):
        page.evaluate("event => window.dispatchEvent(new Event(event))", event)
        page.wait_for_function("music.paused && sound.getAttribute('aria-pressed') === 'false'")
        position = page.evaluate('music.currentTime')
        page.click('#sound')
        page.wait_for_function('t => music.currentTime > t', arg=position)
    page.evaluate("""Object.defineProperty(document, 'hidden', {value:true, configurable:true});
                     document.dispatchEvent(new Event('visibilitychange'));""")
    page.wait_for_function('music.paused')
    page.evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
    assert page.evaluate('music.paused')
    assert not errors, errors


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as runner:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = runner.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page(viewport={'width':390, 'height':844}, reduced_motion='reduce')
        check(page, f'http://127.0.0.1:{server.server_port}')
        browser.close()
        server.shutdown()
        print('Envelope and music OK')
