# web/ — 정적 페이지

빌드 단계가 없다. 파일을 그대로 올리면 동작한다(GitHub Pages 전제).

```
journey-choice.html      얇은 껍데기 — 마크업과 컨트롤만
assets/theme.css         공통 토큰 · 다크모드 · 컴포넌트
assets/theme.js          테마 토글 (시스템/라이트/다크, localStorage)
assets/i18n.js           화면 문구 5개국어
assets/journey-choice.js 이 페이지 로직
```

## 문구를 어디에 두는가

언어 드롭다운은 데이터뿐 아니라 **화면 문구까지** 바꾼다. 그래서 문구의 출처를
둘로 엄격히 나눈다.

| 출처 | 무엇 | 예 |
|---|---|---|
| `assets/i18n.js` | 클라이언트에 대응 문자열이 **없는** 우리 문구 | 버튼, 안내문, 소제목, 저작권 문장 |
| `resolved/journey_choice.json` | 게임 용어와 조립 문구 | `text[lang]`, `_labels`, `_item_types`, `_templates` |

게임 용어를 `i18n.js` 에 적으면 클라 원문과 두 벌이 되고 게임이 표기를 바꿀 때
한쪽만 낡는다. 그래서 이런 것들은 i18n 에 **없다**.

- 난이도(이지/노말/하드) — 카드에 실린 `difficulties` 에서 모아 드롭다운을 만든다
- `"3턴"` 같은 조립 문구 — `_templates.turn` 의 `{0}턴` / `{0}ターン` / `{0}回合`
- 아이템 종류·스탯 이름·보상 종류 — `_item_types` / `_labels`

새 문구를 넣을 때는 "클라에 이 말이 있는가" 를 먼저 확인한다. 있으면 변환기가
내려주게 하고(`export/make_fe_json.py`), 없을 때만 `i18n.js` 에 5개 언어로 적는다.
`i18n.js` 의 ko-KR 이 원문이고 나머지는 이 프로젝트가 옮긴 것이다.

새 페이지를 만들 때는 `theme.css` / `theme.js` 를 그대로 재사용하고
`assets/<페이지>.js` 만 새로 쓴다. 공통 스타일을 페이지마다 복사하지 말 것.

## 생성물 (손대지 말 것)

저장소 루트의 `./run.sh` 가 `starsavior-converter/result/` 에서 아래 두 폴더를
복사한다. **직접 고치면 다음 실행에 덮어쓴다.**

| 폴더 | 출처 |
|---|---|
| `resolved/journey_choice.json` | `starsavior-converter/script/export/make_fe_json.py`. **상세(아이템·버프·잠재력·스탯인자)까지 `_entities` 로 들어 있어 FE 가 다른 JSON 을 받지 않는다.** |
| `images/` | `starsavior-converter/result/images`. GitHub Pages 는 심볼릭 링크를 따라가지 않으므로 실제 파일을 복사한다. `.gitignore` 로 저장소에는 넣지 않는다 — 추출물에서 다시 만든다. |

두 폴더의 상대 위치가 `result/` 안에서와 같아야 JSON 의 `images/…` 경로가 맞는다.

### 왜 한 파일인가

`ref.kind` 가 어느 표의 id 인지 알려주고, `_entities[kind][id]` 에 상세가 있다.
FE 가 표를 고르지 않는다 — 예전에는 짐작하다가 버프 id 180 을 아이템으로 찾아
실패했다. 파일을 2개에서 1개로 줄였고 gzip 크기도 줄었다.

`indent=2` 로 쓴다 — 한 줄 compact 는 diff 를 볼 수 없어 리뷰가 불가능하다.
공백은 gzip 이 거의 흡수한다.

## 손으로 관리하는 것

| 파일 | 이유 |
|---|---|
| `equipments_sub_options.json` | 장비 보조 옵션 수치. **클라이언트에 없다** — 공지사항을 보고 만든 표다. 변환기가 만들지 않으므로 여기서 직접 관리한다. 2티어 깡공은 20~45 gap 5 (제작자 확인). |

## 아이콘

| 종류 | 아이콘 | 비고 |
|---|---|---|
| 아이템 | 118/118 ✓ | |
| 잠재력 | 122/122 ✓ | |
| 여정 버프 | 0/40 | png 미추출 — 아래 참고 |
| 스탯 인자 | 0/25 | png 미추출 — 아래 참고 |

### 여정 버프 · 스탯 인자 아이콘을 띄우려면

**파일명은 클라에 있고 파이프라인에 배선까지 끝나 있다** — png 24개만 추출물에
넣으면 코드 수정 없이 아이콘이 뜬다.

`JOURNEY_BUFF_TEMPLET.JourneyBuffIcon` (19종) / `STAT_POTENTIAL_TEMPLET.PotenIcon` (5종)
을 읽어 `journey_buffs.json` · `stat_potentials.json` 의 `img` 로 넣고,
`journey_choice.json` 의 `ref.img` / `_entities[*].img` 까지 흐른다. 지금은
`starsavior-extractor/engine/output/` 에 `textures` / `sprites` 폴더가 없어
`copy_asset()` 이 경로를 비우고 `report_missing_assets()` 가 목록을 낸다.

```
ICON_JOURNEY_BUFF_ARCANAPOINT_BONUS.png        ICON_JOURNEY_BUFF_POWER_TRAINING_HOLD.png
ICON_JOURNEY_BUFF_CONDITION_UP_HOLD.png        ICON_JOURNEY_BUFF_POWER_TRAINING_UP.png
ICON_JOURNEY_BUFF_ENDURANCE_TRAINING_DOWN.png  ICON_JOURNEY_BUFF_PROTECT_TRAINING_UP.png
ICON_JOURNEY_BUFF_ENDURANCE_TRAINING_HOLD.png  ICON_JOURNEY_BUFF_RECRUIT_DISCOUNT.png
ICON_JOURNEY_BUFF_ENDURANCE_TRAINING_UP.png    ICON_JOURNEY_BUFF_TRADE_DISCOUNT.png
ICON_JOURNEY_BUFF_FOCUS_TRAINING_DOWN.png      ICON_JOURNEY_BUFF_TRAINING_SUCCESS_DOWN.png
ICON_JOURNEY_BUFF_FOCUS_TRAINING_UP.png        ICON_JOURNEY_BUFF_TRAINING_SUCCESS_UP.png
ICON_JOURNEY_BUFF_HEALTH_TRAINING_DOWN.png     POTEN_STAT_ENDURANCE_ICON.png
ICON_JOURNEY_BUFF_HEALTH_TRAINING_HOLD.png     POTEN_STAT_FOCUS_ICON.png
ICON_JOURNEY_BUFF_HEALTH_TRAINING_UP.png       POTEN_STAT_HEALTH_ICON.png
ICON_JOURNEY_BUFF_POTENPOINT_BONUS.png         POTEN_STAT_POWER_ICON.png
ICON_JOURNEY_BUFF_POWER_TRAINING_DOWN.png      POTEN_STAT_PROTECT_ICON.png
```

버프 아이콘은 19종이 60개 버프를 공용하고(훈련 상승/하락/유지 등), 스탯 인자는
5종이 45개를 공용한다(스탯별).

## 아이콘 프레임

잠재력·스탯인자 아이콘은 **불투명 픽셀이 `#FFFFFF` 단 한 색인 순백 글리프**다
(`POTEN_1_RATE_DEF.png` 168x177 RGBA, 색 종류 1). 흰 배경 위에서는 보이지 않으므로
배지 색을 뒤에 깐다. 아이템 아이콘은 풀컬러(색 6,406종)라 프레임을 씌우지 않는다.

### 배경 종류는 사이트 로직 그대로

```
type == "일반 잠재력"  ->  yellow
type == "특수 잠재력"  ->  unitId != 0 ? red : class != "" ? blue : special
```

입력 세 필드(`type` / `unitId` / `class`)는 전부 `potentials.json` 의 클라 파생값이다.
분류: yellow 21 · red 9 · blue 14 · special 78. 판정은 만드는 쪽이 하고
`ref.frame`(색) · `ref.frame_bg`(문양 이미지 경로)로 실어 보낸다. FE 는 칠하기만 한다.

### 배경 문양 파일을 넣으면 정확해진다

실제 배경은 **문양이 있는 webp** 다(사이트1 `bg_blue.webp`,
사이트2 `potentials/backgrounds/special.red.webp`). 평면색으로는 같아지지 않는다.
아래 4개를 넣으면 문양이 그대로 나오고, 없으면 근사 색만 남는다.

```
web/images/potentials/bg/yellow.webp     일반 잠재력
web/images/potentials/bg/red.webp        특수 · 구원자 전용 (unitId != 0)
web/images/potentials/bg/blue.webp       특수 · 역할 전용   (class != "")
web/images/potentials/bg/special.webp    특수 · 범용
```

근사 색은 클라 문자열에 박혀 있는 값이다(`#F7BE45` 83,550회 / `#2A80D8` 9,571회 /
`#C92A2A` 294회). `special` 만 클라 대응이 없어 사이트 `--primary-color` 를 썼다.
색을 바꾸려면 `starsavior-converter/script/export/make_fe_json.py` 의 `POTEN_FRAME_ASSET` 을 고친다.

### 참고 — 사이트2 는 아이콘도 잠재력 id 로 찾는다

`images/potentials/icons/11003.webp` = `운명의 길`(id 11003). **우리 id 와 같은 체계**라
그 아이콘 세트가 있으면 파일명 변환 없이 바로 쓸 수 있다.

## 자산이 바뀌었는데 화면이 그대로일 때

빌드가 없어서 `theme.css` / `journey-choice.js` 는 브라우저가 오래 캐시한다.
`journey-choice.html` 의 `?v=N` 을 올리고(3곳: css / js / js 안의 theme.js import)
하드 리로드(⌘⇧R)한다.

## 로컬 실행

```bash
cd web && python3 -m http.server 8000
# http://localhost:8000/journey-choice.html
```

브라우저는 `file://` 에서 로컬 JSON 을 못 읽고 ES 모듈도 막으므로 서버가 필요하다.

## 저장소 크기

이미지는 이진 파일이라 델타 압축이 거의 듣지 않습니다. 커밋할 때마다 바뀐 만큼이
통째로 이력에 쌓이고, 지워도 줄지 않습니다 — git 은 과거 커밋의 blob 을 계속
들고 있습니다.

그래서 이미지가 쌓이는 곳을 **사이트 저장소 한 곳으로 몰아 두었습니다.**

| 저장소 | 이미지 | 커지면 |
|---|---|---|
| 소스 (private) | 없음 — `web` 은 커밋 포인터뿐 | 해당 없음 |
| 사이트 (public) | 176MB, 배포마다 쌓임 | **갈아엎어도 된다** (산출물 사본일 뿐) |

사이트 저장소는 이력에 가치가 없습니다. 커지면 저장소를 지우고 다시 만든 뒤
`./deploy.sh --setup` 으로 다시 물리면 됩니다. 그러면 소스 저장소에 기록된
과거 gitlink 는 못 따라가지만, 그건 "어느 소스가 어느 사이트를 냈나" 의
기록일 뿐 데이터가 아닙니다.

### 확인

```bash
git -C .. count-objects -vH | grep size-pack  # 소스 저장소
git count-objects -vH | grep size-pack        # 이 저장소 (사이트)
```

GitHub 기준은 저장소당 **1GB 권장**, 개별 파일 100MB 는 거부됩니다
(우리는 최대 34MB 라 해당 없음).

### 소스 저장소에 이미 들어간 이미지 정리 (한 번만)

서브모듈로 바꾸기 전에 커밋된 `web/**` 1,532개가 이력에 남아 있습니다. 현재
팩이 **141MB** 이고, 그중 대부분이 그것입니다. 지금 정리하는 것이 가장 쌉니다 —
커밋이 쌓일수록 비싸집니다.

**이력을 다시 쓰는 작업이라 되돌릴 수 없습니다.**

```bash
# 0) 백업. 유일한 되돌리기 수단이다.
git bundle create ../backup-$(date +%Y%m%d).bundle --all

# 1) 도구 설치 (표준 git 에 없다)
pip install git-filter-repo

# 2) 이력에서 옛 web/ 파일을 제거 (서브모듈 gitlink 는 경로가 달라 남는다)
git filter-repo --path web --invert-paths

# 3) 원격 재설정 (filter-repo 가 안전을 위해 지운다)
git remote add origin <소스 저장소 URL>

# 4) 서브모듈을 다시 물린다
git submodule add <사이트 저장소 URL> web

# 5) 강제로 올린다
git push --force origin main

# 6) 로컬 잔재 정리
git reflog expire --expire=now --all && git gc --prune=now
```

정리 후에는 다른 컴퓨터의 클론을 전부 버리고 다시 받아야 합니다. 이력이
갈라져 `git pull` 로는 맞출 수 없습니다. GitHub 쪽 용량은 force-push 직후
바로 줄지 않고, 서버가 자체 정리할 때까지 시간이 걸립니다.

**순서 주의**: 온전한 추출물이 있는 컴퓨터에서 배포를 한 번 성공시킨 다음에
하세요. 옛 이력에만 있는 이미지가 있다면 그게 마지막 사본입니다.
