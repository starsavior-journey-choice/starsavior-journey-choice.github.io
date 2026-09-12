#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""잠재력 편성 페이지 회귀 테스트. 단독 실행:
    venv-win/Scripts/python.exe web/tests/check_potential_party.py
"""

import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import WEB_DIR, Session  # noqa: E402

RESOLVED = os.path.join(WEB_DIR, "resolved")

src = json.load(open(os.path.join(RESOLVED, "potential_party.json"), encoding="utf-8"))
N_ARC = len(src["arcanas"])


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
        s.load("potential_party.html")
        check("편성: 로딩 에러 없음", s.error_text() is None, str(s.error_text()))
        check("편성: footer 주입(partials)", s.count("footer.site-footer .foot-links") == 1)
        check(f"편성: 아르카나 {N_ARC} (화면==데이터)", s.count(".arcana-card") == N_ARC,
              str(s.count(".arcana-card")))

        # 회귀: 구원자 검색이 잠재력 이름에도 걸리는지
        s.js("document.getElementById('savior-select')"
             ".setAttribute('open', '');"
             "const q = document.querySelector('#savior-list .poten-search');"
             "q.value = '통찰의 솜씨'; q.dispatchEvent(new Event('input'));")
        check("편성/구원자 검색: 잠재력으로 걸림",
              s.js("return [...document.querySelectorAll('#savior-list .savior-body button')]"
                   ".filter(b => b.dataset.id !== '__all__').length") >= 5)

        s.js("const sb = [...document.querySelectorAll('#savior-list .savior-body button')]"
             ".find(b => b.dataset.id && b.dataset.id !== '__all__');"
             "if (sb) sb.click();")
        reso_base = s.count(".poten-chip")
        check("편성/구원자: 공명 칩 노출", reso_base >= 3, f"reso_base={reso_base}")

        # 회귀: 공명 단계 필터 무동작 — 레벨 1이면 공명 칩이 모두 사라진다
        s.js("const r = document.getElementById('reso-level');"
             "r.value = '1'; r.dispatchEvent(new Event('change'));")
        check("편성/공명 레벨 1: 칩 감소", s.count(".poten-chip") == 0,
              str(s.count(".poten-chip")))
        s.js("const r = document.getElementById('reso-level');"
             "r.value = '10'; r.dispatchEvent(new Event('change'));")
        check("편성/공명 레벨 복귀: 칩 복원", s.count(".poten-chip") == reso_base,
              str(s.count(".poten-chip")))

        # 아르카나 2장 편성 — 회귀: 택1 미표시 / 중복 미병합
        s.search("꽃들에게 죽음을")
        s.js("[...document.querySelectorAll('.arcana-card')]"
             ".find(c => c.textContent.includes('꽃들에게 죽음을'))?.click();")
        s.search("오늘의 한 걸음")
        s.js("[...document.querySelectorAll('.arcana-card')]"
             ".find(c => c.textContent.includes('오늘의 한 걸음'))?.click();")
        s.search("")
        check("편성/택1 묶음: 통찰+파괴+중 택1",
              s.js("const g = document.querySelector('.poten-chip.group');"
                   "return g && g.textContent.includes('통찰의 솜씨') &&"
                   "g.textContent.includes('파괴의 솜씨') &&"
                   "g.querySelector('.alt') !== null"))
        check("편성/중복 병합: 파괴의 감각 배지 2 이상",
              s.js("const m = [...document.querySelectorAll('.poten-chip')]"
                   ".find(c => c.textContent.includes('파괴의 감각'));"
                   "return !!(m && m.querySelector('.count') &&"
                   "parseInt(m.querySelector('.count').textContent, 10) >= 2)"))

        # 묶음 칩 클릭 -> 갈림길 상세 — 회귀: 옵션 설명 미표시.
        # 옵션 수는 데이터(택1 세트 710050102 의 options)에서 유도한다.
        opts_n = len(next(st["options"] for a in src["arcanas"]
                          if a["name"]["ko-KR"] == "꽃들에게 죽음을"
                          for st in a["potential_sets"]
                          if st["event_id"] == 710050102))
        s.js("document.querySelector('.poten-chip.group')?.click();")
        check("편성/택1 상세: 옵션 2 + 설명",
              s.count(".poten-pop .pop-alts li") == opts_n
              and (s.js("const d = document.querySelector('.poten-pop .pop-opt-desc');"
                        "return d ? d.textContent.length : 0") or 0) > 0)
        s.js("document.querySelector('.poten-pop-back')?.remove();")

        # 초기화 버튼 — 아르카나 편성만 비운다(구원자 공명 칩은 유지)
        s.js("document.getElementById('reset').click();")
        check("편성/초기화: 슬롯 비움",
              s.count("#slots .slot.filled") == 0)
        check("편성/초기화: 구원자 공명 칩 유지",
              s.count(".poten-chip") == reso_base,
              f"{s.count('.poten-chip')} != {reso_base}")

        # 잠재력 필터 선택 -> ✕ 해제 — 회귀: 초기화 안 됨
        s.js("document.getElementById('poten-select')"
             ".setAttribute('open', '');"
             "const q = document.querySelector('#poten-list .poten-search');"
             "q.value = '공격의 감각'; q.dispatchEvent(new Event('input'));")
        s.js("[...document.querySelectorAll('#poten-list .poten-body button')]"
             ".find(b => b.textContent.includes('공격의 감각'))?.click();")
        check("편성/필터: ✕ 노출", s.js("return !document.getElementById('poten-clear').hidden"))
        s.js("document.getElementById('poten-clear').click();")
        check("편성/필터: ✕ 해제 동작",
              s.js("return document.getElementById('poten-clear').hidden &&"
                   "document.getElementById('poten-filter-label').textContent"
                   ".includes('잠재력 필터')"))

        # 데이터 누락 — JSON 의 모든 아르카나 이름이 목록에 있는지
        want = Counter(a["name"]["ko-KR"] for a in src["arcanas"])
        got = Counter(s.js("return [...document.querySelectorAll('.arcana-name')]"
                           ".map(x => x.textContent)"))
        check("편성/데이터 누락 없음", got == want,
              f"JSON {sum(want.values())} vs 화면 {sum(got.values())}")

        # 모바일 뷰포트 — 회귀: 5칸 그리드가 좁은 화면에서 깨짐
        mobile = s.new_page(viewport={"width": 390, "height": 844})
        s.load("potential_party.html", page=mobile)
        cols = mobile.evaluate(
            "getComputedStyle(document.getElementById('slots'))"
            ".gridTemplateColumns.split(' ').length")
        check("편성/모바일: 아르카나 3열", cols == 3, f"cols={cols}")
        mobile.close()

        check("편성: 페이지 JS 오류 없음",
              len(s.page_errors) == 0, "; ".join(s.page_errors[:2]))
        check("편성: 404 자원 없음", len(s.bad_responses) == 0,
              str(s.bad_responses[:2]))

    print(f"  [편성검사] {'실패 ' + str(len(failures)) + '건' if failures else '통과'}"
          f" — {cases} 케이스")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
