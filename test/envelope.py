"""Exercise the local envelope generator and playback without sharing anything."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import parse_qs, urlsplit

import fitz
from playwright.sync_api import sync_playwright

SITE = 'https://wedding-ivoire.vercel.app/'


def check_pdf(page, origin, first="", last="", lang="fr"):
    with page.expect_download() as download:
        page.click('#download')
    with fitz.open(download.value.path(), filetype='pdf') as pdf:
        assert len(pdf) == 1
        sheet = pdf[0]
        links = sheet.get_links()
        assert len(links) == 1
        link = links[0]['uri']
        assert link.split('#')[0] == SITE + ('?lang=en' if lang == 'en' else '')
        if not first and not last:
            assert '#' not in link
        assert links[0]['from'] == sheet.rect
        assert sheet.get_images()
    page.click('#copy')
    page.wait_for_function('async url => await navigator.clipboard.readText() === url', arg=link)
    invite = page.context.new_page()
    # Follow the actual PDF annotation, only swapping the domain in local runs.
    invite.goto(link.replace(SITE, origin + '/', 1))
    assert invite.locator('html').get_attribute('lang') == lang
    invite.click('#open')
    invite.click('#received')
    assert invite.input_value('[name=firstName]') == first
    assert invite.input_value('[name=lastName]') == last
    if first and last:
        assert invite.evaluate('document.activeElement.id') == 'confirm'
        outgoing = []
        def intercept(route):
            outgoing.append(route.request.url)
            route.fulfill(status=200, content_type='text/plain', body='Intercepted')
        invite.route('https://wa.me/**', intercept)
        # Confirm edits are respected, including after switching language.
        if lang == 'en':
            first = 'Lina'
            invite.fill('[name=firstName]', first)
            invite.click('#languages [lang=fr]')
        with invite.expect_navigation():
            invite.click('#confirm')
        message = parse_qs(urlsplit(outgoing[0]).query)['text'][0]
        assert message.endswith('\n' + first + ' ' + last)
    invite.close()


def check(page, origin):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/admin')
    check_pdf(page, origin)
    page.fill('#guest', ' Marie  Claire ')
    page.fill('#surname', ' El  Amrani ')
    check_pdf(page, origin, 'Marie Claire', 'El Amrani')
    page.fill('#surname', '')
    page.fill('#guest', 'Léa D’Haÿ')
    check_pdf(page, origin, 'Léa', 'D’Haÿ')
    page.fill('#guest', 'Léa')
    check_pdf(page, origin, 'Léa')
    page.fill('#guest', 'وِصال')
    page.fill('#surname', 'العمراني')
    page.locator('fieldset label').last.click()
    check_pdf(page, origin, 'وِصال', 'العمراني', 'en')
    page.fill('#surname', '')
    page.fill('#guest', '')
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
        context = browser.new_context(viewport={'width':390, 'height':844}, reduced_motion='reduce',
                                      permissions=['clipboard-read', 'clipboard-write'])
        page = context.new_page()
        check(page, os.getenv('TEST_ORIGIN', f'http://127.0.0.1:{server.server_port}'))
        browser.close()
        server.shutdown()
        print('Envelope and music OK')
