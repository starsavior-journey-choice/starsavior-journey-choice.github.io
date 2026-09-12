#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""버프 페이지 회귀 테스트. 단독 실행:
    venv-win/Scripts/python.exe web/tests/check_buff.py
"""

import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import WEB_DIR, Session  # noqa: E402

RESOLVED = os.path.join(WEB_DIR, "resolved")

src = json.load(open(os.path.join(RESOLVED, "buff.json"), encoding="utf-8"))
N_ALL = len(src["buffs"])
N_BUFF = sum(1 for b in src["buffs"] if b["kind"] == "buff")
N_DEBUFF = N_ALL - N_BUFF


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
        s.load("buff.html")
        check("버프: 로딩 에러 없음", s.error_text() is None, str(s.error_text()))
        check("버프: footer 주입(partials)", s.count("footer.site-footer .foot-links") == 1)
        # 회귀: 테스트 버프 42건 포함(270 -> 248)
        check(f"버프: 카드 {N_ALL} (테스트 제외)", s.count(".card") == N_ALL,
              str(s.count(".card")))

        s.search("테스트", sel="input[type=search]")
        check("버프: '테스트' 검색 0건", s.count(".card") == 0)

        s.search("출혈", sel="input[type=search]")
        check("버프/출혈: 카드 1", s.count(".card") == 1, str(s.count(".card")))
        check("버프/출혈: 약화 효과 배지", s.count(".badge-kind.debuff") == 1)
        check("버프/출혈: 계수 0.25",
              "공격력 계수 0.25" in s.js(
                  "return document.querySelector('.coeffs').textContent"))

        # 검색 해제 — 248 복원 (탭 테스트는 검색 없는 상태에서)
        s.search("", sel="input[type=search]")
        check("버프/검색 해제: 복원", s.count(".card") == N_ALL)

        # 탭 — 강화 효과 / 약화 효과
        s.js("const t = [...document.querySelectorAll('.tab-button')]"
             ".find(b => b.textContent.includes('강화')); t.click();")
        buff_n = s.count(".card")
        s.js("const t = [...document.querySelectorAll('.tab-button')]"
             ".find(b => b.textContent.includes('약화')); t.click();")
        debuff_n = s.count(".card")
        check("버프/탭: 강화/약화 분리", buff_n == N_BUFF and debuff_n == N_DEBUFF,
              f"강화={buff_n}(기대 {N_BUFF}) 약화={debuff_n}(기대 {N_DEBUFF})")

        # 데이터 누락 — 탭을 전체로, 언어를 한국어로 복귀 후 비교
        s.js("const t = [...document.querySelectorAll('.tab-button')]"
             ".find(b => b.textContent.includes('전체')); t.click();")
        s.js("const l = document.getElementById('lang');"
             "l.value = 'ko-KR'; l.dispatchEvent(new Event('change'));")
        s.wait(300)
        src = json.load(open(os.path.join(RESOLVED, "buff.json"),
                             encoding="utf-8"))
        want = Counter(b["name"]["ko-KR"] for b in src["buffs"])
        got = Counter(s.js("return [...document.querySelectorAll('.card-name')]"
                           ".map(x => x.textContent)"))
        check("버프/데이터 누락 없음", got == want,
              f"JSON {sum(want.values())} vs 화면 {sum(got.values())}")

        # 없는 검색어 — 0건
        s.search("존재하지않는버프xyz", sel="input[type=search]")
        check("버프/없는 검색어: 0건", s.count(".card") == 0)

        # 언어 전환 — en 타이틀
        s.js("const l = document.getElementById('lang');"
             "l.value = 'en-US'; l.dispatchEvent(new Event('change'));")
        check("버프/언어 전환: en 타이틀", "Buffs" in s.page.title(), s.page.title())

        check("버프: 페이지 JS 오류 없음",
              len(s.page_errors) == 0, "; ".join(s.page_errors[:2]))
        check("버프: 404 자원 없음", len(s.bad_responses) == 0,
              str(s.bad_responses[:2]))

    print(f"  [버프검사] {'실패 ' + str(len(failures)) + '건' if failures else '통과'}"
          f" — {cases} 케이스")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
