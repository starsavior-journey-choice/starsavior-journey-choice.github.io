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
