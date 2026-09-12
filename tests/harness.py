"""web/tests/harness.py — 페이지 테스트 공통 하네스.

정적 서버 + 헤드리스 Chromium 세션을 관리하고, 검사 헬퍼(check/js/count/
has_text/error_text/load/search)를 제공한다. 페이지 테스트 파일
(check_<페이지>.py)은 이 모듈을 import 해서 쓴다.

의존성: playwright (venv-win 에 설치됨).
"""

import functools
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

WEB_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass  # 요청 로그 제외 — 결과만 보게


class Session:
    """정적 서버 + 헤드리스 Chromium. with 문으로 사용 후 finish() 호출.

    with Session() as s:
        s.load("potential.html")
        s.check("카드 227", s.count(".card") == 227)
    """

    def __init__(self, viewport={"width": 1280, "height": 720}):
        handler = functools.partial(_QuietHandler, directory=WEB_DIR)
        self._srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
        self.port = self._srv.server_address[1]
        self._thread = threading.Thread(target=self._srv.serve_forever, daemon=True)
        self._thread.start()

        self._pw = sync_playwright().start()
        self._browser = self._pw.chromium.launch()
        self.failures = []
        self.cases = 0
        # 페이지 JS 오류 / 404 응답 수집 — 페이지별 구간(mark)으로 비교한다.
        self.page_errors = []
        self.bad_responses = []
        self._mark_err = 0
        self._mark_bad = 0
        self.page = self.new_page(viewport)

    # ── 세션 수명 ─────────────────────────────────────────────────────
    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.finish()
        return False

    def finish(self):
        try:
            self.page.close()
            self._browser.close()
            self._pw.stop()
        finally:
            self._srv.shutdown()
            self._thread.join(timeout=2)

    # ── 이동/조작 ─────────────────────────────────────────────────────
    def new_page(self, viewport={"width": 1280, "height": 720}):
        """추가 페이지(모바일 뷰포트 등). 오류/404 도 세션 수집에 합친다."""
        page = self._browser.new_context(viewport=viewport).new_page()
        page.on("pageerror", self._on_pageerror)
        page.on("response", self._on_response)
        return page

    def _on_pageerror(self, error):
        msg = f"{type(error).__name__}: {error}"
        stack = getattr(error, "stack", "")
        if stack:
            msg += "\n" + stack
        self.page_errors.append(msg)

    def _on_response(self, response):
        if response.status >= 400:
            self.bad_responses.append((response.status, response.url))

    def load(self, path, wait_ms=1300, page=None):
        """페이지를 열고 새 구간을 연다 — 이후 js/count/check 들은 이
        구간의 오류·404 만 비교한다."""
        page = page or self.page
        self._mark_err = len(self.page_errors)
        self._mark_bad = len(self.bad_responses)
        page.goto(f"http://127.0.0.1:{self.port}/{path}")
        page.wait_for_load_state("domcontentloaded")
        page.wait_for_timeout(wait_ms)

    def js(self, body):
        """페이지에서 JS 실행, 마지막 식의 값을 돌려준다.

        값이 필요하면 body 안에서 return 을 쓴다 — 블록은 함수 몸통이라
        return 이 동작한다. undefined 는 None 이 된다. 조작(클릭·값 대입)
        만 하는 호출도 그대로 쓴다."""
        return self.page.evaluate(f"(() => {{ {body} }})()")

    def count(self, sel):
        return self.js(f"return document.querySelectorAll('{sel}').length")

    def error_text(self):
        """로딩 에러 배너 텍스트. 없으면 None."""
        return self.js(
            "const e = document.querySelector('.status.error');"
            "return e ? e.textContent : null")

    def has_text(self, sel, text):
        return self.js(
            f"return [...document.querySelectorAll('{sel}')]"
            f".filter(x => x.textContent.includes('{text}')).length")

    def wait(self, ms=300, page=None):
        (page or self.page).wait_for_timeout(ms)

    def text(self, sel):
        """요소의 텍스트. 없으면 None — 값 비교 assertion 이 ❌ 로 떨어지게
        (크래시가 아니라)."""
        return self.js(
            f"const e = document.querySelector('{sel}');"
            f"return e ? e.textContent : null")

    def search(self, text, sel="#q", page=None):
        """검색 input 에 값을 넣고 input 이벤트를 발생시킨다."""
        target = page or self.page
        target.evaluate(
            f"(() => {{ const q = document.querySelector('{sel}');"
            f"q.value = '{text}'; q.dispatchEvent(new Event('input')); }})()")
