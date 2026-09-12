#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""잠재력 페이지 회귀 테스트. 단독 실행:
    venv-win/Scripts/python.exe web/tests/check_potential.py
"""

import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import WEB_DIR, Session  # noqa: E402

RESOLVED = os.path.join(WEB_DIR, "resolved")

src = json.load(open(os.path.join(RESOLVED, "potentials.json"), encoding="utf-8"))
N_ALL = len(src["potentials"]) + len(src["stat_potentials"])
N_STAT = len(src["stat_potentials"])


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
        s.load("potential.html")
        check("잠재력: 로딩 에러 없음", s.error_text() is None, str(s.error_text()))
        check("잠재력: footer 주입(partials)", s.count("footer.site-footer .foot-links") == 1)
        check(f"잠재력: 카드 {N_ALL} (화면==데이터)", s.count(".card") == N_ALL,
              str(s.count(".card")))

        # 회귀: 버프 참조 조인 누락(운명의 길 -> 지금이니!)
        s.search("운명의 길")
        check("잠재력/운명의 길: 버프 칩 지금이니!",
              s.count(".buff-chip") == 1
              and "지금이니!" in s.js("return document.querySelector('.buff-chip').textContent"))
        # 회귀: 버프 상세 중복 오픈 — 같은 칩 재클릭은 토글(열림→닫힘→열림)
        s.js("document.querySelector('.buff-chip').click();"
             "document.querySelector('.buff-chip').click();")
        check("잠재력/버프 상세: 같은 칩 재클릭 시 닫힘(토글)",
              s.count(".buff-detail") == 0)
        s.js("document.querySelector('.buff-chip').click();")
        check("잠재력/버프 상세: 재오픈", s.count(".buff-detail") == 1)

        # 회귀: 다른 칩 클릭 시 기존 상세가 닫히고 새 상세만 열린다(중복 없음)
        s.search("여유로운 응수")
        check("잠재력/여유로운 응수: 칩 2개", s.count(".buff-chip") == 2,
              str(s.count(".buff-chip")))
        s.js("[...document.querySelectorAll('.buff-chip')][0].click();"
             "[...document.querySelectorAll('.buff-chip')][1].click();")
        check("잠재력/여유로운 응수: 상세 중복 없음", s.count(".buff-detail") == 1)

        # 회귀: 출혈 계수(2단 조인) 누락
        s.search("확인 사살")
        check("잠재력/확인 사살: 출혈 칩", s.count(".buff-chip") == 1)
        check("잠재력/확인 사살: 출혈 계수 0.25",
              "공격력 계수 0.25" in s.js(
                  "return document.querySelector('.coeffs').textContent"))

        # 회귀: 스탯 인자 육각형 배경 누락
        s.search("힘 상승")
        check("잠재력/스탯 인자: 육각형 프레임", s.count(".icon-frame.stat-icon") >= 1)

        # 회귀: 존재하지 않는 검색어 — 0건 + 빈 화면 처리
        s.search("존재하지않는잠재력xyz")
        check("잠재력/없는 검색어: 0건", s.count(".card") == 0)

        # 검색 해제 — 227 복원
        s.search("")
        check("잠재력/검색 해제: 227 복원", s.count(".card") == N_ALL)

        def js_names():
            return s.js("return [...document.querySelectorAll('.card-name')]"
                        ".map(x => x.textContent)")

        # 데이터 누락 — JSON 의 모든 잠재력 이름이 화면에 있는지(다중set 일치)
        src = json.load(open(os.path.join(RESOLVED, "potentials.json"),
                             encoding="utf-8"))
        want = Counter(p["name"]["ko-KR"] for p in src["potentials"])              + Counter(p["name"]["ko-KR"] for p in src["stat_potentials"])
        got = Counter(js_names())
        check("잠재력/데이터 누락 없음", got == want,
              f"JSON {sum(want.values())} vs 화면 {sum(got.values())}")

        # 탭 — 전체 227 = 일반 + 특수 + 스탯(45)
        s.js("const t = [...document.querySelectorAll('.tab-button')]"
             ".find(b => b.textContent.includes('스탯')); t.click();")
        stat_n = s.count(".card")
        check("잠재력/스탯 탭: 스탯 인자 전체", stat_n == N_STAT, str(stat_n))

        # 언어 전환 — en 타이틀
        s.js("const l = document.getElementById('lang');"
             "l.value = 'en-US'; l.dispatchEvent(new Event('change'));")
        check("잠재력/언어 전환: en 타이틀", "Potentials" in s.page.title(),
              s.page.title())
        # 테마 토글 — 3상태 순환(시스템→라이트→다크): 속성이 실제로 바뀌는지
        s.js("localStorage.setItem('ss-theme', 'system');"
             "document.documentElement.removeAttribute('data-theme');"
             "const t = document.getElementById('theme'); t.click();")
        first = s.js("return document.documentElement.getAttribute('data-theme')")
        s.js("const t = document.getElementById('theme'); t.click();")
        second = s.js("return document.documentElement.getAttribute('data-theme')")
        check("잠재력/테마 토글", first == "light" and second == "dark",
              f"{first} -> {second}")

        check("잠재력: 페이지 JS 오류 없음",
              len(s.page_errors) == 0, "; ".join(s.page_errors[:2]))
        check("잠재력: 404 자원 없음", len(s.bad_responses) == 0,
              str(s.bad_responses[:2]))

    print(f"  [잠재력검사] {'실패 ' + str(len(failures)) + '건' if failures else '통과'}"
          f" — {cases} 케이스")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
