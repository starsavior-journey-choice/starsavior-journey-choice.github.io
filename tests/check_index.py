#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""인덱스(랜딩) 페이지 회귀 테스트. 단독 실행:
    venv-win/Scripts/python.exe web/tests/check_index.py
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import Session  # noqa: E402


def main():
    failures = []
    cases = 0

    def check(name, ok, detail=""):
        nonlocal cases
        cases += 1
        if not ok:
            failures.append(f"{name} — {detail}")
            print(f"      ❌ {name}  {detail}")

    with Session() as s:
        s.load("index.html")
        check("인덱스: V2 타이틀", s.page.title() == "스타 세이비어 DB V2",
              s.page.title())
        check("인덱스: 랜딩 카드 4", s.count(".landing-card") == 4,
              str(s.count(".landing-card")))

        # 카드 링크 대상이 실제로 존재하는지(404 링크 회귀)
        hrefs = s.js("return [...document.querySelectorAll('.landing-card')]"
                     ".map(a => a.getAttribute('href'))")
        for href in hrefs or []:
            status = s.js(
                f"return fetch('{href}').then(r => r.status)")
            check(f"인덱스/링크 {href}", status == 200, f"status={status}")

        # 인덱스는 토글 버튼이 없고 저장된 테마만 적용한다 — 다크 저장 시 반영 확인
        s.js("localStorage.setItem('ss-theme', 'dark');")
        s.load("index.html")
        check("인덱스/테마 저장 적용",
              s.js("return document.documentElement.getAttribute('data-theme')") == "dark")
        s.js("localStorage.removeItem('ss-theme');")

    print(f"  [인덱스검사] {'실패 ' + str(len(failures)) + '건' if failures else '통과'}"
          f" — {cases} 케이스")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
