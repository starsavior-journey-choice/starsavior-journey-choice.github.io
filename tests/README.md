# web/tests — 페이지 회귀 테스트

headless Chromium(Playwright)으로 실제 페이지를 띄워 검사한다. 데이터 자체의
불변식은 `starsavior-converter/script/verify/check_*.py` 가 담당하고, 여기는
"화면이 실제로 올바르게 나오는가"(렌더·필터·리스너·캐시)를 본다.

## 실행 (저장소 루트에서)

    venv-win/Scripts/python.exe web/tests/check_all.py             # 전체
    venv-win/Scripts/python.exe web/tests/check_all.py journey     # 이름 필터
    venv-win/Scripts/python.exe web/tests/check_journey.py         # 개별 실행

최초 1회:

    venv-win/Scripts/python.exe -m pip install playwright
    venv-win/Scripts/python.exe -m playwright install chromium

## 파일

| 파일 | 검사 대상 |
|---|---|
| `harness.py` | 공통 하네스 — 서버·브라우저 세션, js/count/has_text/search 헬퍼 |
| `check_index.py` | 랜딩 — V2 타이틀, 카드 링크 200, 저장 테마 적용 |
| `check_journey.py` | 여정 선택지 — 276/571, 난이도 필터(슬라포칼립스·비치발리볼 유지, 이지/노말 전용 숨김), 탭, 언어 전환 |
| `check_potential.py` | 잠재력 — 227, 버프 칩/상세 토글·중복 방지, 계수 0.25, 육각형, 스탯 탭 45, 테마 순환 |
| `check_potential_party.py` | 잠재력 편성 — 53, 구원자 검색(잠재력 이름), 공명 레벨 필터, 택1 묶음, 중복 병합 배지, 초기화, 필터 ✕ |
| `check_buff.py` | 버프 — 248(테스트 제외), 출혈 계수 0.25, 강화/약화 탭 |

## 규칙

- 페이지 조작은 locator 대신 `s.js()` (evaluate) 로 통일 — 한글 조합·
  actionability 대기로 인한 불안정을 피한다.
- 게임 업데이트로 수치(276/571/227/248 등)가 바뀌면 기대값을 갱신한다 —
  이 갱신 자체가 "데이터가 얼마나 변했는지"의 기록이 된다.
- 새 페이지를 추가하면 `check_<페이지>.py` 를 만들고 check_all.py 의
  FILES 에 등록한다.
