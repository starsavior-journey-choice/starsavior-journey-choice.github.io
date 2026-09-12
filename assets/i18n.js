/* 화면 문구 — 이 프로젝트가 직접 쓴 텍스트.
 *
 * 여기에 두는 것과 두지 않는 것의 경계가 중요하다.
 *
 *   여기 둔다   버튼·라벨·안내문처럼 **클라이언트에 대응 문자열이 없는** 문구.
 *               "표기 설명", "조건에 맞는 이벤트가 없습니다" 같은 것들이다.
 *   두지 않는다 게임 용어와 조립 문구. 그건 journey_choice.json 이 5개 언어로
 *               싣고 온다 — 보상/조건 문장은 text[lang], 아이템 종류는
 *               _item_types, 스탯·보상 이름은 _labels, "{0}턴" 은 _templates.
 *               난이도(이지/노말/하드)도 데이터에서 뽑아 쓴다.
 *
 * 이 경계를 지키는 이유: 게임 용어를 여기 적으면 클라 원문과 두 벌이 되고,
 * 게임이 문구를 바꿀 때 한쪽만 낡는다.
 *
 * ko-KR 이 원문이고 나머지는 이 프로젝트가 옮긴 것이다.
 */

export const LANGS = ["ko-KR", "en-US", "ja-JP", "zh-TW", "zh-CN"];

const UI = {
  /* 페이지 머리 */
  title:        ["여정 선택지", "Journey Choices", "旅の選択肢", "旅程選項", "旅程选项"],
  stat_events:  ["개 이벤트", " events", "件のイベント", "個事件", "个事件"],
  stat_variants:["개 경우", " cases", "件のケース", "種情況", "种情况"],

  /* 검색 / 필터 */
  search:       ["이벤트 명, 선택지, 보상, 아이템…",
                 "Event, choice, reward, item…",
                 "イベント名、選択肢、報酬、アイテム…",
                 "事件名稱、選項、獎勵、道具…",
                 "事件名称、选项、奖励、道具…"],
  difficulty:   ["난이도", "Difficulty", "難易度", "難度", "难度"],
  language:     ["언어", "Language", "言語", "語言", "语言"],

  /* 탭 */
  tab_all:      ["전체", "All", "全体", "全部", "全部"],
  tab_journey:  ["여정", "Journey", "救援の旅", "旅程", "旅程"],
  tab_arcana:   ["아르카나", "Arcana", "アルカナ", "阿爾卡那", "阿尔卡那"],

  /* 잠재력 페이지. 그룹 제목(일반/특수/스탯 잠재력)과 스탯 이름(힘/체력…)은
     게임 용어라 여기 두지 않는다 — resolved/potentials.json 의 _groups,
     _stat_labels 가 5개 언어로 싣고 온다. 아래는 우리 화면 문구뿐이다. */
  title_potential: ["잠재력", "Potentials", "潜在能力", "潛能", "潜能"],
  search_potential: ["잠재력 이름, 효과 검색…",
                     "Search potentials by name or effect…",
                     "潜在能力名、効果を検索…",
                     "搜尋潛能名稱、效果…",
                     "搜索潜能名称、效果…"],
  stat_potens:  ["개 잠재력", " potentials", "件の潜在能力", "個潛能", "个潜能"],
  excl_savior:  ["구원자 전용", "Savior-exclusive", "救世主限定", "救世主限定", "救世主限定"],
  excl_class:   ["클래스 전용", "Class-exclusive", "クラス限定", "職業限定", "职业限定"],
  /* 잠재력 편성 페이지. 스탯 이름(힘/체력…)은 게임 용어라 여기 두지 않는다 —
     resolved/potential_party.json 의 _stat_labels 가 5개 언어로 싣고 온다. */
  title_potential_party: ["잠재력 편성", "Potential Party", "潜在能力編成", "潛能編隊", "潜能编队"],
  stat_arcanas: ["개 아르카나", " arcanas", "件のアルカナ", "個阿爾卡那", "个阿爾卡那"],
  search_arcana: ["아르카나·캐릭터·잠재력 이름 검색…",
                  "Search arcana, character or potential…",
                  "アルカナ・キャラ・潜在能力名を検索…",
                  "搜尋阿爾卡那・角色・潛能名稱…",
                  "搜索阿爾卡那・角色・潜能名称…"],
  ap_party_title: ["편성", "Party", "編成", "編隊", "编队"],
  ap_savior:      ["구원자", "Savior", "救世主", "救世主", "救世主"],
  ap_pick_savior: ["구원자 선택", "Pick a savior", "救世主を選択", "選擇救世主", "选择救世主"],
  search_savior:  ["구원자·잠재력 이름 검색…", "Search saviors or potentials…",
                   "救世主・潜在能力名を検索…", "搜尋救世主・潛能名稱…", "搜索救世主・潜能名称…"],
  ap_resonance:   ["공명 레벨", "Resonance level", "共鳴レベル", "共鳴等級", "共鸣等级"],
  ap_resonance_hint: ["단계까지 도달한 공명 잠재력만 획득 목록에 더해집니다",
                      "Only resonance potentials up to this step are added",
                      "この段階までの共鳴潜在能力が獲得リストに加わります",
                      "僅加入到此階段為止的共鳴潛能",
                      "仅加入到此阶段为止的共鸣潜能"],
  ap_slots_title: ["아르카나", "Arcanas", "アルカナ", "阿爾卡那", "阿爾卡那"],
  ap_reset:       ["초기화", "Reset", "初期化", "重置", "重置"],
  ap_remove:      ["누르면 편성에서 뺍니다", "Click to remove", "クリックで編成から外す", "點擊以從編隊移除", "点击以从编队移除"],
  ap_obtained_title: ["획득 가능한 잠재력", "Obtainable potentials", "獲得可能な潜在能力", "可獲得潛能", "可获得潜能"],
  ap_poten_filter: ["잠재력 필터", "Potential filter", "潜在能力フィルタ", "潛能篩選", "潜能筛选"],
  ap_help_pick:    ["아래 목록에서 아르카나를 누르면 위 선택 칸에 들어갑니다. <b>최대 5개</b>까지.",
                   "Click an arcana in the list below to add it to the slots above — <b>up to 5</b>.",
                   "下のリストからアルカナを選ぶと上のスロットに入ります（<b>最大5枚</b>）。",
                   "點擊下方清單中的阿爾卡那即可加入上方選擇欄（<b>最多5個</b>）。",
                   "点击下方清单中的阿爾卡那即可加入上方选择栏（<b>最多5个</b>）。"],
  ap_help_savior:  ["구원자를 고르면 공명 단계에서 얻는 잠재력도 획득 목록에 더해집니다. 공명 레벨을 바꾸면 그 단계까지의 잠재력만 남습니다.",
                    "Pick a savior to add the potentials granted by resonance steps; lowering the resonance level trims the list.",
                    "救世主を選ぶと共鳴段階の潜在能力も獲得リストに加わります。共鳴レベルを下げるとその段階までに絞り込まれます。",
                    "選擇救世主後，共鳴階段的潛能也會加入獲得清單；調低共鳴等級則只保留該階段為止的潛能。",
                    "选择救世主后，共鸣阶段的潜能也会加入获得清单；调低共鸣等级则只保留该阶段为止的潜能。"],
  ap_help_remove:  ["선택 칸이나 목록에서 편성된 아르카나를 다시 누르면 빠집니다.",
                   "Click a picked arcana (in the slots or the list) to remove it.",
                   "選択済みのアルカナをもう一度押すと外れます。",
                   "再次點擊已編入的阿爾卡那即可移除。",
                   "再次点击已编入的阿爾卡那即可移除。"],
  ap_help_stat:    ["선택한 아르카나의 메인 스탯 개수를 아이콘으로 표시합니다. 흐린 아이콘은 0개입니다.",
                   "Icons show how many main stats your picks grant — a dimmed icon means zero.",
                   "選択したアルカナのメインステータス数をアイコンで表示（薄いアイコンは0）。",
                   "以圖示顯示所選阿爾卡那的主屬性數量，變暗代表 0 個。",
                   "以图示显示所选阿爾卡那的主属性数量，变暗代表 0 个。"],
  ap_help_search:  ["아르카나 이름·캐릭터·잠재력 이름으로 목록을 걸러 냅니다.",
                   "Filter the list by arcana, character or potential name.",
                   "アルカナ名・キャラ名・潜在能力名でリストを絞り込みます。",
                   "以阿爾卡那・角色・潛能名稱篩選清單。",
                   "以阿爾卡那・角色・潜能名称筛选清单。"],
  ap_help_dropdown: ["잠재력 필터에서 잠재력을 고르면 그 잠재력을 주는 아르카나만 남습니다.",
                    "Pick a potential in the filter to keep only arcanas that grant it.",
                    "フィルタで潜在能力を選ぶと、それを得られるアルカナだけが残ります。",
                    "在潛能篩選中選擇潛能，僅顯示可獲得該潛能的阿爾卡那。",
                    "在潜能筛选中选择潜能，仅显示可获得该潜能的阿爾卡那。"],
  ap_help_detail:  ["획득 목록의 잠재력을 누르면 아래에 설명이 열립니다.",
                   "Click a potential in the obtained list to open its description below.",
                   "獲得リストの潜在能力を押すと、下に説明が開きます。",
                   "點擊獲得清單中的潛能，會在下方展開說明。",
                   "点击获得清单中的潜能，会在下方展开说明。"],
  ap_obtained_hint: ["잠재력을 누르면 설명이 열립니다",
                     "Click a potential for details",
                     "潜在能力を押すと説明が開きます",
                     "點擊潛能以查看說明",
                     "点击潜能以查看说明"],
  ap_show_special: ["특수 잠재력", "Special potentials", "特殊潜在能力", "特殊潛能", "特殊潜能"],
  /* 선택지에 따라 갈라지는 잠재력 배지 — 같은 이벤트 선택지끼리 택1. */
  ap_pick_one: ["택1", "Pick one", "1つ選択", "擇一", "择一"],
  /* 택1 묶음 칩 — 옵션 사이 연결사와 칩 끝의 배지. */
  ap_or: ["또는", "or", "または", "或", "或"],
  ap_pick_one_of: ["중 택1", "— pick one", "この中から1つ選択", "中擇一", "中择一"],
  /* 중복 획득 칩 — 같은 잠재력이 여러 출처(아르카나/구원자)에서 오면 개수 배지. */
  ap_dup_title: ["같은 잠재력을 여러 곳에서 획득합니다 (누르면 출처를 보여줍니다)",
                 "The same potential is granted more than once (click for sources)",
                 "同じ潜在能力を複数回得られます（押すと入手元を表示）",
                 "同一潛能可從多處獲得（點擊以查看來源）",
                 "同一潜能可从多处获得（点击以查看来源）"],
  /* 팝업의 출처 표기. */
  ap_sources: ["출처", "Source", "入手元", "來源", "来源"],

  /* 잠재력 필터 해제 버튼(✕) — 선택된 필터를 지운다. */
  ap_filter_clear: ["필터 해제", "Clear filter", "フィルタ解除", "篩選解除", "筛选解除"],

  /* 잠재력 카드의 버프 칩 — 누르면 카드 아래에 버프 상세가 열린다. */
  pot_buff_hint: ["이 버프가 무엇인지 보려면 누르세요", "Click to see what this buff does",
                  "押すとこのバフの説明が開きます", "點擊以查看此增益說明", "点击以查看此增益说明"],

  /* 버프 페이지. 분류 제목(강화 효과/약화 효과)은 게임 용어라 여기 두지 않는다 —
     resolved/buff.json 의 _kinds 가 5개 언어로 싣고 온다(SI_BUFF / SI_DEBUFF). */
  title_buff:   ["버프", "Buffs", "バフ", "增益效果", "增益效果"],
  search_buff:  ["버프 이름, 효과 검색…",
                 "Search buffs by name or effect…",
                 "バフ名、効果を検索…",
                 "搜尋增益名稱、效果…",
                 "搜索增益名称、效果…"],
  stat_buffs:   ["개 버프", " buffs", "件のバフ", "個增益", "个增益"],



  /* 범례 / 도움말 */
  legend_success: ["성공 보상", "Success reward", "成功報酬", "成功獎勵", "成功奖励"],
  legend_fail:    ["실패 보상", "Failure reward", "失敗報酬", "失敗獎勵", "失败奖励"],
  help_toggle:    ["? 표기 설명", "? Legend", "? 表記の説明", "? 標記說明", "? 标记说明"],
  help_or_same:   ["같은 줄에 있으면 <b>택일</b> — 그중 하나만 받는다.",
                   "On the same line means <b>choose one</b> — you get only one of them.",
                   "同じ行にあるものは<b>いずれか一つ</b>だけ獲得する。",
                   "同一行代表<b>擇一</b> — 只會獲得其中一項。",
                   "同一行代表<b>择一</b> — 只会获得其中一项。"],
  help_or_split:  ["경우를 가르는 줄. <b>난이도/시나리오별</b>로 보상이 다르다.",
                   "A divider between cases — rewards differ <b>by difficulty or scenario</b>.",
                   "ケースを区切る線。<b>難易度・シナリオごと</b>に報酬が異なる。",
                   "分隔不同情況的線。<b>依難度或劇本</b>獎勵不同。",
                   "分隔不同情况的线。<b>依难度或剧本</b>奖励不同。"],
  help_underline_k:["밑줄", "Underline", "下線", "底線", "下划线"],
  help_underline: ["누르면 아래에 <b>상세</b>가 열린다. 다시 누르면 닫힌다.",
                   "Click to open <b>details</b> below. Click again to close.",
                   "押すと下に<b>詳細</b>が開く。もう一度押すと閉じる。",
                   "點擊可在下方展開<b>詳細資訊</b>，再次點擊收合。",
                   "点击可在下方展开<b>详细信息</b>，再次点击收起。"],
  help_cond_k:    ["조건", "Cost", "条件", "條件", "条件"],
  help_cond:      ["선택지를 고르기 위해 <b>내는 것</b>(스태미나·아이템 등)이다.",
                   "What you <b>pay</b> to take the choice (stamina, items, …).",
                   "選択肢を選ぶために<b>支払うもの</b>（スタミナ・アイテムなど）。",
                   "選擇該選項所需<b>付出的代價</b>（耐力、道具等）。",
                   "选择该选项所需<b>付出的代价</b>（耐力、道具等）。"],
  help_diff:      ["고르면 카드뿐 아니라 카드 안의 <b>경우까지</b> 그 난이도만 남는다.",
                   "Filters not only cards but also the <b>cases inside</b> each card.",
                   "カードだけでなくカード内の<b>ケースまで</b>その難易度だけを残す。",
                   "不只篩選卡片，也會篩掉卡片<b>內的情況</b>。",
                   "不只筛选卡片，也会筛掉卡片<b>内的情况</b>。"],
  help_close:     ["이 영역을 누르면 닫힙니다",
                   "Click anywhere here to close",
                   "この領域を押すと閉じます",
                   "點擊此區域即可關閉",
                   "点击此区域即可关闭"],

  /* 카드 내부 */
  no_reward:    ["보상 없음", "No reward", "報酬なし", "無獎勵", "无奖励"],
  candidates:   ["후보", "Candidates", "候補", "候選", "候选"],
  more_variants:["개 더 보기", " more", "件をさらに表示", "個更多", "个更多"],
  collapse:     ["접기", "Collapse", "折りたたむ", "收合", "收起"],
  no_detail:    ["상세 정보가 없습니다", "No details available", "詳細情報がありません",
                 "沒有詳細資訊", "没有详细信息"],

  /* 상세 패널 소제목 */
  sec_effect:   ["효과", "Effects", "効果", "效果", "效果"],
  sec_charm:    ["부적 스탯", "Charm stats", "呪物ステータス", "護符屬性", "护符属性"],
  sec_use:      ["사용 효과", "On use", "使用効果", "使用效果", "使用效果"],
  sec_source:   ["획득 경로", "Obtained from", "獲得経路", "獲得途徑", "获得途径"],
  sec_level:    ["레벨", "Levels", "レベル", "等級", "等级"],
  sec_ratio:    ["계승 확률", "Inherit chance", "継承確率", "繼承機率", "继承概率"],

  /* 상태 */
  loading:      ["불러오는 중…", "Loading…", "読み込み中…", "載入中…", "载入中…"],
  empty:        ["조건에 맞는 이벤트가 없습니다.", "No events match the filters.",
                 "条件に合うイベントがありません。", "沒有符合條件的事件。", "没有符合条件的事件。"],
  load_fail:    ["을 불러오지 못했습니다", " could not be loaded", "を読み込めませんでした",
                 " 無法載入", " 无法载入"],
  load_hint:    ["브라우저는 file:// 에서 로컬 JSON 읽기를 막습니다. 저장소 루트에서 <code>./run.sh --serve</code> 를 실행하세요.",
                 "Browsers block local JSON over file://. Run <code>./run.sh --serve</code> from the repository root.",
                 "ブラウザは file:// でのローカル JSON 読み込みを禁止します。リポジトリのルートで <code>./run.sh --serve</code> を実行してください。",
                 "瀏覽器會封鎖 file:// 的本機 JSON 讀取。請在儲存庫根目錄執行 <code>./run.sh --serve</code>。",
                 "浏览器会阻止 file:// 的本地 JSON 读取。请在仓库根目录执行 <code>./run.sh --serve</code>。"],

  /* 테마 토글 */
  theme_system: ["시스템", "System", "システム", "系統", "系统"],
  theme_light:  ["라이트", "Light", "ライト", "亮色", "亮色"],
  theme_dark:   ["다크", "Dark", "ダーク", "暗色", "暗色"],
  theme_label:  ["테마", "Theme", "テーマ", "主題", "主题"],

  /* 저작권 — 회사명과 © 줄은 원문 그대로 둔다(법적 표기). */
  foot_fan:     ["이 페이지는 게임 '스타 세이비어'의 비영리 팬 프로젝트입니다.",
                 "This page is a non-commercial fan project for the game 'Star Savior'.",
                 "このページはゲーム『スターセイバー』の非営利ファンプロジェクトです。",
                 "本頁面為遊戲《星之救世主》的非營利粉絲專案。",
                 "本页面为游戏《星之救世主》的非营利粉丝项目。"],
  foot_built:   ["데이터 기준", "Data as of", "データ基準", "資料基準", "数据基准"],
  foot_contact: ["제보/문의", "Contact", "報告・お問い合わせ", "回報／聯絡", "反馈／联系"],
  foot_hits:    ["방문 수", "Hits", "訪問数", "訪問數", "访问数"],
  foot_own:     ["프로젝트에 사용된 모든 자산, 데이터, 이미지 및 텍스트의 소유권은 STUDIOBSIDE 에 있습니다.",
                 "All assets, data, images and text used in this project are owned by STUDIOBSIDE.",
                 "本プロジェクトで使用したすべての資産・データ・画像・テキストの所有権は STUDIOBSIDE に帰属します。",
                 "本專案使用的所有資產、資料、圖片及文字之所有權均屬 STUDIOBSIDE。",
                 "本项目使用的所有资产、数据、图片及文字之所有权均属 STUDIOBSIDE。"],
};

let idx = 0;

/** 현재 언어를 정한다. 모르는 값이면 한국어. */
export function setLang(lang) {
  const i = LANGS.indexOf(lang);
  idx = i < 0 ? 0 : i;
}

/** 문구 하나. 없는 키는 키 자체를 돌려줘 눈에 띄게 한다(조용히 빈칸이 되지 않게). */
export function t(key) {
  const row = UI[key];
  return row ? (row[idx] || row[0]) : key;
}
