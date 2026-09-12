#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""여정 선택지 페이지 회귀 테스트. 단독 실행:
    venv-win/Scripts/python.exe web/tests/check_journey.py

기대값은 web/resolved/journey_choice.json 에서 **유도**한다 — 게임 업데이트로
데이터가 늘어나면 기대값이 같이 늘어나 통과하고, 화면 쪽 누락/삭제만 실패다.
"""

import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import WEB_DIR, Session  # noqa: E402

RESOLVED = os.path.join(WEB_DIR, "resolved")


def main():
    failures = []
    cases = 0

    def check(name, ok, detail=""):
        nonlocal cases
        cases += 1
        if not ok:
            failures.append(f"{name} — {detail}")
            print(f"      ❌ {name}  {detail}")

    # 기대값 — resolved JSON 에서 유도
    src = json.load(open(os.path.join(RESOLVED, "journey_choice.json"),
                         encoding="utf-8"))
    # journeys 는 {이벤트명: 접힌 이벤트} — 값 하나가 이벤트 카드 하나다.
    ev_total = len(src["journeys"])
    arc_total = sum(len(a["events"]) for a in src["arcanas"])
    total = ev_total + arc_total
    variants = sum(len(c.get("variants") or [])
                   for ev in src["journeys"].values()
                   for c in ev.get("choices") or [])
    variants += sum(len(c.get("variants") or [])
                    for a in src["arcanas"] for ev in a.get("events") or []
                    for c in ev.get("choices") or [])

    with Session() as s:
        s.load("journey-choice.html")
        check("여정: 로딩 에러 없음", s.error_text() is None, str(s.error_text()))
        check("여정: footer 주입(partials)", s.count("footer.site-footer .foot-links") == 1)
        check(f"여정: 이벤트 {total} (화면==데이터)", s.count("#out article") == total,
              str(s.count("#out article")))
        check(f"여정: 변형 {variants} (화면==데이터)",
              s.js("return document.getElementById('stat-variants').textContent")
              == str(variants))

        # 회귀 A: 배제 방식이 슬라포칼립스(3단 공통)를 통째로 숨겼었다
        # 회귀 B: 3키 공통 변형(비치발리볼 결승전)이 모든 선택에서 사라졌었다
        s.js("const s = document.getElementById('difficulty');"
             "s.value = 'SD_HARD'; s.dispatchEvent(new Event('change'));")
        s.wait(300)
        check("여정/하드: 슬라포칼립스 유지",
              s.has_text("#out article", "슬라포칼립스") >= 1)
        check("여정/하드: 슬라포칼립스 카드에 하드 배지",
              s.js("return [...document.querySelectorAll('#out article')]"
                   ".filter(a => a.textContent.includes('슬라포칼립스'))"
                   ".some(a => [...a.querySelectorAll('.badge.diff')]"
                   ".some(b => b.textContent.includes('하드')))"))
        check("여정/하드: 하드 배지 존재",
              s.has_text("#out .badge.diff", "하드") >= 1)
        check("여정/하드: 이지·노말 전용(단원과의 식사) 숨김",
              s.has_text("#out article", "단원과의 식사") == 0)
        check("여정/하드: 비치발리볼 결승전 유지",
              s.has_text("#out article", "비치발리볼 대회 결승전") >= 1)
        s.js("const s = document.getElementById('difficulty');"
             "s.value = 'SD_EASY'; s.dispatchEvent(new Event('change'));")
        check("여정/이지: 단원과의 식사 표시",
              s.has_text("#out article", "단원과의 식사") == 1)
        check("여정/이지: 비치발리볼 결승전 유지",
              s.has_text("#out article", "비치발리볼 대회 결승전") >= 1)
        s.js("const s = document.getElementById('difficulty');"
             "s.value = ''; s.dispatchEvent(new Event('change'));")
        check("여정/필터 해제: 전체 복원", s.count("#out article") == total,
              str(s.count("#out article")))

        # 검색 — 이벤트명/보상 텍스트로 걸러지는지
        s.search("운명의 길")
        check("여정/검색: 운명의 길", s.has_text("#out article", "운명의 길") >= 1)
        s.search("")
        check("여정/검색 해제: 전체 복원", s.count("#out article") == total)

        # 탭 — 여정 / 아르카나
        s.js("const t = [...document.querySelectorAll('.tab-button')]"
             ".find(b => b.textContent.includes('아르카나')); t.click();")
        check("여정/아르카나 탭: 아르카나 이벤트만", s.count("#out article") == arc_total,
              str(s.count("#out article")))
        s.js("const t = [...document.querySelectorAll('.tab-button')]"
             ".find(b => b.textContent.includes('여정')); t.click();")
        check("여정/여정 탭: 여정 이벤트만", s.count("#out article") == ev_total,
              str(s.count("#out article")))
        s.js("const t = [...document.querySelectorAll('.tab-button')]"
             ".find(b => b.textContent.includes('전체')); t.click();")
        check("여정/전체 탭 복귀", s.count("#out article") == total)

        # 데이터 누락 — JSON 의 모든 이벤트 이름이 화면에 있는지(다중집합 일치)
        src = json.load(open(os.path.join(RESOLVED, "journey_choice.json"),
                             encoding="utf-8"))
        want = Counter()
        for ev in src["journeys"].values():
            want[ev["name"]["ko-KR"]] += 1
        for arc in src["arcanas"]:
            for ev in arc["events"]:
                want[ev["name"]["ko-KR"]] += 1
        got = Counter(s.js("return [...document.querySelectorAll('#out .event-name')]"
                           ".map(x => x.textContent)"))
        check("여정/데이터 누락 없음", got == want,
              f"JSON {sum(want.values())} vs 화면 {sum(got.values())}")

        # 회귀: 같은 이름 이벤트의 난이도 변형은 한 카드로 접힌다
        # (리세트의 유혹 3엔트리 -> 1카드, 안에 or 변형 3)
        s.search("리세트의 유혹")
        check("여정/리세트의 유혹: 1카드로 접힘", s.count("#out article") == 1)

        # 언어 전환 — en 타이틀
        s.js("const l = document.getElementById('lang');"
             "l.value = 'en-US'; l.dispatchEvent(new Event('change'));")
        check("여정/언어 전환: en 타이틀", "Journey Choices" in s.page.title(),
              s.page.title())

        check("여정: 페이지 JS 오류 없음",
              len(s.page_errors) == 0, "; ".join(s.page_errors[:2]))
        check("여정: 404 자원 없음", len(s.bad_responses) == 0,
              str(s.bad_responses[:2]))

    print(f"  [여정검사] {'실패 ' + str(len(failures)) + '건' if failures else '통과'}"
          f" — {cases} 케이스")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
