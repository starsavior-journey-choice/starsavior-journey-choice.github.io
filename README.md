# Star Savior DB

게임 **스타 세이비어**의 데이터를 정리한 정적 사이트입니다.
서비스가 종료된 *Star Savior DB* 를, 게임 클라이언트에서 직접 뽑은 데이터로
다시 만들었습니다.

**<https://starsavior-journey-choice.github.io/>**

## 이 저장소

빌드 단계가 없습니다. 여기 있는 파일이 그대로 사이트입니다.

| | |
|---|---|
| `journey-choice.html` | 여정 선택지 페이지 |
| `assets/` | 스타일 · 테마 · 5개국어 문구 · 페이지 로직 |
| `json/` | 표준 데이터 15개 (아르카나 · 구원자 · 몬스터 · 여정 …) |
| `resolved/` | 여정 선택지용 조인본 (문장 조립까지 끝난 것) |
| `images/` | 아이콘 · 일러스트 |

`json/` · `resolved/` · `images/` 는 변환 도구가 만든 산출물입니다. 직접 고치면
다음 배포에 덮어써집니다.

## 데이터를 쓰시려면

`json/` 아래 파일을 그대로 받아 쓰시면 됩니다. 전부 5개국어(ko-KR · en-US ·
ja-JP · zh-TW · zh-CN)를 담고 있습니다.

```
https://starsavior-journey-choice.github.io/json/saviors.json
https://starsavior-journey-choice.github.io/json/monsters.json
...
```

값은 게임 클라이언트에서 기계적으로 추출한 것입니다. 사람이 손으로 채운 값은
`equipments_sub_options.json` 뿐입니다(클라이언트에 없어 공지사항을 참고했습니다).

## 제보 / 문의

Discord `e_n_t_r_y`

## 라이선스 / 저작권

이 페이지는 게임 '스타 세이비어'의 비영리 팬 프로젝트입니다.

프로젝트에 사용된 모든 자산, 데이터, 이미지 및 텍스트의 소유권은 STUDIOBSIDE 에 있습니다.

© STUDIOBSIDE Co. Ltd All Rights Reserved.

## 큰 파일은 조각으로 나뉘어 있습니다

`monsters.json` 은 정적 호스팅의 파일당 한도(25 MiB)를 넘어서 조각으로 올립니다.

```
json/monsters.part01.json    조각 (각 20 MiB 이하)
json/monsters.part02.json
json/monsters.index.json     {"parts": [...], "records": 3727}
```

조각은 각자 유효한 JSON 배열이라 그대로 열어도 됩니다. 원본과 똑같이 쓰려면
순서대로 이어 붙이면 됩니다 — 합친 결과는 나누기 전과 완전히 동일합니다.

**jq**

```bash
jq -s 'add' monsters.part*.json > monsters.json
```

**파이썬 — 내려받은 파일**

```bash
python3 -c "
import json, glob
out = []
for f in sorted(glob.glob('monsters.part*.json')):
    out += json.load(open(f, encoding='utf-8'))
json.dump(out, open('monsters.json','w',encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(out), '레코드')"
```

**파이썬 — 사이트에서 바로**

```bash
python3 -c "
import json, urllib.request
B = 'https://<사이트주소>/json/'
idx = json.load(urllib.request.urlopen(B + 'monsters.index.json'))
out = []
for p in idx['parts']:
    out += json.load(urllib.request.urlopen(B + p))
assert len(out) == idx['records']
json.dump(out, open('monsters.json','w',encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(out), '레코드')"
```

조각 수는 데이터가 늘면 자동으로 늘어납니다. 개수를 가정하지 말고
`monsters.index.json` 의 `parts` 를 읽으세요.
