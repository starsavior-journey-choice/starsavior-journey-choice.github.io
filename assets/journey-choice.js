/* 여정 선택지 페이지.
 *
 * journey_choice.json 은 조인과 문장 조립이 끝난 파일이다. 보상/조건마다
 * text[lang] 5개국어와 icon 이 들어 있어, 여기서는 id -> 이름 해석도,
 * 타입별 문구 분기도 하지 않는다.
 * (문구는 전부 클라 원문 — starsavior-converter/script/core/builders/resolved/journey_choice.py 참고)
 */
import { mount as mountTheme } from "./theme.js?v=27";
import { setLang, t } from "./i18n.js?v=28";
import { injectFooter } from "./partials.js?v=1";

injectFooter();

/* 루트 run.sh 가 starsavior-converter/result/{images,resolved} 를 여기로 복사한다.
   그래서 배포본의 상대경로(images/…)가 그대로 맞는다. */
const DATA_URL = "resolved/journey_choice.json";
const SRC_JOURNEY = "journey";
const SRC_ARCANA = "arcana";
/* 한 선택지의 '경우'(variants)가 이보다 많으면 접는다. */
const VARIANT_HEAD = 15;

let LABELS = {};
let ITEM_TYPES = {};
let TEMPLATES = {};
let ENTITIES = {};
/* SD_* -> 5개국어 라벨. 데이터에서 모은다 — 난이도 이름을 i18n 에 또 적지 않는다. */
let DIFFICULTIES = new Map();
let DIFFICULTY_KEYS = [];   /* SD_* 전체 — 배제 필터의 "숨길 난이도" 계산에 쓴다 */
let repaintTheme = () => {};
let renderTabs = () => {};
let CARDS = [];
let LANG = "ko-KR";
let activeSource = "";
/* 선택된 난이도(SD_*). 카드뿐 아니라 카드 **안의 경우**까지 걸러 낸다. */
let activeDiff = "";
/* 카드를 다시 그려도 열려 있던 상세가 유지되도록 여기 모아 둔다. */
const openItems = new Set();
const expandedChoices = new Set();
/* 부적 후보는 **기본이 펼침**이다. 그래서 "펼친 것" 이 아니라 "접은 것" 을 모은다.
   <details> 를 쓰던 때는 카드를 다시 그릴 때 open 속성이 날아가서, 후보 안의
   아이템을 눌러 상세를 열면 후보가 같이 닫혔다. 상태를 여기 두면 그 일이 없다. */
const closedOptions = new Set();

const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** 5개국어 dict 에서 현재 언어. 빈 값이면 한국어로 떨어뜨린다. */
const L = (v) => (v && typeof v === "object" ? (v[LANG] || v["ko-KR"] || "") : (v || ""));
const lb = (key) => (LABELS[key] ? L(LABELS[key]) : "");
/* 아이템 종류는 보상 쪽 라벨과 뜻이 다르다(NT_CHARM = 부적 ≠ 보상 선택).
   NT_COOK 은 클라에 문자열이 없어 접두만 떼고 보여준다. */
const itemType = (key) => (ITEM_TYPES[key] ? L(ITEM_TYPES[key]) : key.replace("NT_", ""));
/* "{0}턴" 처럼 숫자를 끼우는 클라 원문. 없으면 숫자만 — 낱말을 지어내지 않는다. */
const tpl = (name, n) => (TEMPLATES[name] ? L(TEMPLATES[name]).replace("{0}", n) : String(n));

/* 클라 원문에 Unity 리치텍스트가 섞여 있다 — <b>, <color=#hex>, <br> 4종뿐이다
   (전수 확인). 먼저 전부 이스케이프하고 그 4종만 되살린다. */
const rich = (s) => esc(s)
  .replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>")
  .replace(/&lt;br&gt;/g, "<br>")
  .replace(/&lt;color=(#[0-9A-Fa-f]{3,8})&gt;/g, '<span style="color:$1">')
  .replace(/&lt;\/color&gt;/g, "</span>");

const entity = (ref) => (ref && ref.kind && ENTITIES[ref.kind])
  ? ENTITIES[ref.kind][String(ref.id)] : undefined;

const iconTag = (src, cls = "icon") => src
  ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">`
  : "";

/* 흰 글리프 아이콘은 프레임으로 받친다. 어느 종류에 어떤 색인지는
   journey_choice.json 의 ref.frame / ref.frame_bg 가 정한다 — FE 는 칠하기만 한다.
   아이템 아이콘은 원본이 풀컬러라 프레임을 씌우지 않는다(색 6,406종). */
function refIcon(ref, big) {
  if (!ref || !ref.image) return "";
  /* 배경은 항목마다 다르다 — 잠재력은 일반/구원자전용/역할전용/범용으로 갈리고
     그 판정은 만드는 쪽이 해서 frame(색) · frame_bg(문양 이미지)로 실어 보낸다.
     이미지가 없으면 브라우저가 그냥 안 그리고 색이 남는다. */
  if (!ref.frame && !ref.frame_bg) return iconTag(ref.image, big ? "icon icon-lg" : "icon");
  /* 배경 이미지가 있으면 그것만 쓴다 — 이미지에 둥근 모서리/투명부가 있어서
     아래에 색을 깔면 모서리로 색이 삐져나온다. 색은 이미지가 없을 때의 폴백이다.
     background-image 를 **직접** 넣는다. 커스텀 프로퍼티(--frame-bg)에 url() 을
     담으면 그 값을 쓰는 스타일시트(/assets/theme.css) 기준으로 해석돼서
     /assets/images/... 를 찾다가 404 가 났다. 인라인 속성에 직접 쓰면 문서 기준이다. */
  const style = ref.frame_bg
    ? `background-image:url('${ref.frame_bg}')`
    : `background-color:${ref.frame}`;
  return `<span class="icon-frame${big ? " lg" : ""}" ` +
         `style="${esc(style)}">${iconTag(ref.image, "icon")}</span>`;
}

/* ------------------------------------------------------------------
   보상 / 조건
   ------------------------------------------------------------------ */

/** 상세가 있는 항목은 버튼으로 감싼다. 그 외는 평문.
 *
 * 어느 표의 id 인지는 ref.kind 가 알려준다 — 만드는 쪽이 정한다. 예전에는
 * FE 가 짐작해서 버프 id 180(리세트와의 추억)을 아이템으로 찾다 실패했다.
 */
/* 열림 상태의 키는 **자리마다** 달라야 한다. 예전에는 `kind:id` 만 써서
   같은 잠재력(파괴의 감각 등)이 여러 카드에 나오면 하나를 누르면 전부 열렸다.
   그래서 카드/선택지/경우/보상 위치를 붙인 loc 을 키로 쓴다. 렌더가 다시
   돌아도 같은 자리는 같은 loc 이라 열림 상태가 유지된다. */
function nameCell(ref, text, loc) {
  const icon = refIcon(ref);
  const ent = entity(ref);
  if (!ent) return `${icon}<span>${esc(text)}</span>`;
  const k = `${loc}|${ref.kind}:${ref.id}`;
  return `<button type="button" class="item-link" data-ref="${esc(k)}" ` +
         `aria-expanded="${openItems.has(k)}">${icon}<span>${esc(text)}</span></button>`;
}

function optionsHtml(refs, loc) {
  if (!refs || !refs.length) return "";
  const open = !closedOptions.has(loc);
  const chips = refs.map((o, i) =>
    `<span class="option">${nameCell(o, L(o.name), `${loc}/o${i}`)}</span>`).join("");
  /* 후보 칩의 상세도 접히는 영역 **안**에 둔다. 밖에 두면 후보를 접었을 때
     칩은 사라지고 그 칩의 상세만 남아 어디에 딸린 설명인지 알 수 없다. */
  const details = detailSlots(refs.map((o, i) => [o, `${loc}/o${i}`]));
  return `<div class="options"><button type="button" class="options-toggle" ` +
         `data-options="${esc(loc)}" aria-expanded="${open}">` +
         `${esc(t("candidates"))} ${refs.length}</button>` +
         `<div class="option-body"${open ? "" : " hidden"}>` +
         `<div class="option-list">${chips}</div>${details}</div></div>`;
}

/** [ref, loc] 목록 중 열려 있는 것만 상세로 펼친다. */
function detailSlots(pairs) {
  return pairs.filter(([ref]) => ref)
    .map(([ref, loc]) => [`${loc}|${ref.kind}:${ref.id}`, ref])
    .filter(([k]) => openItems.has(k))
    .map(([, ref]) => `<div class="detail">${detailHtml(ref)}</div>`)
    .join("");
}

function rewardRow(r, isLast, loc) {
  const tail = isLast ? "" : `<span class="or">or</span>`;
  const body = r.ref
    ? nameCell(r.ref, L(r.text), loc)
    : `${iconTag(r.icon)}<span>${esc(L(r.text))}</span>`;
  /* 후보 칩의 상세는 optionsHtml 안에서 그린다 — 여기서는 보상 자신의 것만. */
  return `<div class="reward-row">${body}${tail}</div>` +
         optionsHtml(r.option_refs, loc) +
         detailSlots([[r.ref, loc]]);
}

/** 바깥 배열 = 함께 받는 보상, 안쪽 배열 = 택일 */
function rewardBlock(groups, kind, loc) {
  if (!groups || !groups.length) return "";
  const body = groups.map((g, gi) =>
    `<div class="reward-group">${
      g.map((r, i) => rewardRow(r, i === g.length - 1, `${loc}/${kind}${gi}.${i}`)).join("")
    }</div>`).join("");
  return `<div class="reward-block ${kind}">${body}</div>`;
}

/* 조건은 보상과 같은 크기의 상자로 그린다. 예전에는 알약(.badge)이라
   바로 아래 보상 상자보다 얇아서 "아이템 사용" 칸만 작아 보였다. */
function conditionBlock(c, loc) {
  const ref = c.target_ref;
  const inner = ref
    ? nameCell(ref, L(c.text), `${loc}/c`)
    : `${iconTag(c.icon)}<span>${esc(L(c.text))}</span>`;
  return `<div class="reward-block cond"><div class="reward-group">` +
         `<div class="reward-row">${inner}</div></div></div>` +
         detailSlots([[ref, `${loc}/c`]]);
}

function variantHtml(v, loc) {
  const head = []
    .concat((v.difficulties || []).map((d, i) =>
      `<span class="badge diff" data-d="${esc((v.difficulty_keys || [])[i] || "")}"` +
      `>${esc(L(d))}</span>`))
    .concat((v.battle_names || []).map((b) => `<span class="badge">${esc(L(b))}</span>`))
    .join("");

  const succ = rewardBlock(v.success_rewards, "success", loc);
  const fail = rewardBlock(v.failure_rewards, "failure", loc);
  const body = (succ + fail) || `<p class="empty">${esc(t("no_reward"))}</p>`;

  return `<div class="variant">${
    head ? `<div class="variant-head">${head}</div>` : ""
  }${v.condition ? conditionBlock(v.condition, loc) : ""}<div class="rewards">${body}</div></div>`;
}

/** 난이도를 고르면 선택한 난이도를 **포함하는 변형만** 남긴다.
 *
 * 예: 슬라포칼립스(이지/노말/하드 개별 변형) 하드 선택 -> 하드 변형만 표시.
 * 비치발리볼처럼 한 변형이 이지+노말+하드 를 모두 가리키는 경우도 있어서
 * (difficulty_keys = [E,N,H]) "숨길 키와 겹치면 숨김" 으로 하면 이런 변형이
 * 어떤 선택에서도 사라진다 — 포함 판정이 정답이다. 키가 없는 변형(난이도
 * 축이 아닌 선택지)은 항상 남긴다.
 *
 * 모든 변형이 가려진 선택지는 빈 목록을 돌려준다 — 이벤트 통째 숨김 여부는
 * render 와 cardHtml 이 판단한다.
 */
function visibleVariants(c) {
  const all = c.variants || [];
  if (!activeDiff) return all;
  return all.filter((v) => {
    const ks = v.difficulty_keys || [];
    return !ks.length || ks.includes(activeDiff);
  });
}

function choiceHtml(c, i, total, key) {
  const name = L(c.name);
  const head = name
    ? `<p class="choice-name"><span class="num">${i + 1}.</span> ${esc(name)}</p>`
    : (total > 1 ? `<p class="choice-name"><span class="num">${i + 1}.</span></p>` : "");

  const all = visibleVariants(c);
  const cid = `${key}#${i}`;
  const open = expandedChoices.has(cid) || all.length <= VARIANT_HEAD;
  const shown = open ? all : all.slice(0, VARIANT_HEAD);
  const rest = all.length - shown.length;

  const body = shown.map((v, vi) => variantHtml(v, `${cid}/v${vi}`))
    .join(`<div class="or-divider">or</div>`);
  const more = rest > 0
    ? `<button type="button" class="more-variants" data-choice="${esc(cid)}">` +
      `or ${rest}${esc(t("more_variants"))}</button>`
    : (open && all.length > VARIANT_HEAD
        ? `<button type="button" class="more-variants" data-choice="${esc(cid)}">${esc(t("collapse"))}</button>`
        : "");

  return `<div class="choice">${head}<div class="variants">${body}${more}</div></div>`;
}

function cardHtml(card) {
  const e = card.event;
  const meta = []
    .concat((e.times || []).map((t) => `<span class="badge time">${esc(t)}</span>`))
    .concat(e.type ? [`<span class="badge">${esc(L(e.type))}</span>`] : [])
    .join("");

  /* 난이도 필터로 변형이 모두 가려진 선택지는 아예 그리지 않는다 —
     빈 선택지 상자가 남으면 "선택지가 사라졌나" 착각을 준다. */
  const kept = (e.choices || []).filter((c) => visibleVariants(c).length);
  const choices = kept
    .map((c, i) => choiceHtml(c, i, kept.length, card.key)).join("");

  const ids = card.ids && card.ids.length ? ` title="EventGroupId ${card.ids.join(", ")}"` : "";
  return `<article class="event">
    <h3 class="event-name"${ids}>${esc(L(e.name))}</h3>
    ${card.sub ? `<span class="event-group">${esc(card.sub)}</span>` : ""}
    ${meta ? `<div class="event-conditions">${meta}</div>` : ""}
    <div class="choices">${choices}</div>
  </article>`;
}

/* ------------------------------------------------------------------
   아이템 상세
   ------------------------------------------------------------------ */

function statLine(type, value) {
  const label = lb(type);
  /* 라벨이 없는 enum 7종(UT_BUFF_* / UT_TRAINING_EXP_*)은 클라에 대응 문자열이
     없다. 지어내지 않고 원문 키를 흐리게 보여준다. */
  const shown = label || `<span class="or">${esc(type)}</span>`;
  return `${shown} ${value >= 0 ? "+" : ""}${esc(value)}`;
}

function sec(title, body) {
  return body ? `<div class="detail-sec"><h4>${esc(title)}</h4>${body}</div>` : "";
}

function itemDetail(it) {
  const ci = it.charm_info || {};
  const meta = [
    it.rarity ? `<span class="badge rarity" data-r="${esc(it.rarity)}">${esc(it.rarity.replace("IG_", ""))}</span>` : "",
    it.type ? `<span class="badge">${esc(itemType(it.type))}</span>` : "",
    it.req_coin ? `<span class="badge">${esc(lb("RT_COIN"))} ${esc(it.req_coin)}</span>` : "",
  ].join("");
  const stat = ci.stat_type
    ? `<div>${statLine(ci.stat_type, ci.stat_value)}${ci.pp ? " &middot; PP " + esc(ci.pp) : ""}</div>`
    : "";
  return { meta, body:
    sec(t("sec_effect"), (ci.se_list || []).length
      ? `<ul>${ci.se_list.map((x) => `<li>${rich(L(x))}</li>`).join("")}</ul>` : "") +
    sec(t("sec_charm"), stat) +
    sec(t("sec_use"), (it.stats || []).length
      ? `<div>${it.stats.map((x) => statLine(x.type, x.value)).join(" &middot; ")}</div>` : "") +
    sec(`${t("sec_source")} ${(it.events || []).length}`, (it.events || []).length
      ? `<ul class="detail-events">${it.events.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul>` : "") };
}

function buffDetail(bf) {
  /* JourneyBuffValue 는 만분율이 지배적(200=2% … 3000=30%)이고 JBT_AP_BONUS(2/4)만
     개수다. desc 문장에는 수치가 없으므로(클라 원문 "훈련 실패율이 증가합니다")
     이 값이 수치의 유일한 근거 — %로 환산해 배지로 보여준다. 증감 방향은
     이름·설명이 말하므로 부호는 붙이지 않는다. */
  const val = !bf.value ? ""
    : bf.type === "JBT_AP_BONUS" ? `+${bf.value}` : `${bf.value / 100}%`;
  const meta = [
    `<span class="badge">${esc(lb("RT_JOURNEY_BUFF" + (bf.isBuff ? "+" : "-")))}</span>`,
    bf.turn ? `<span class="badge">${esc(tpl("turn", bf.turn))}</span>` : "",
    val ? `<span class="badge">${esc(val)}</span>` : "",
  ].join("");
  const desc = bf.desc ? L(bf.desc) : "";
  return { meta, body: desc ? `<div>${rich(desc)}</div>` : "" };
}

function potenDetail(po) {
  const meta = [
    po.type ? `<span class="badge">${esc(po.type)}</span>` : "",
    po.class ? `<span class="badge">${esc(po.class)}</span>` : "",
  ].join("");
  /* req_pp 는 빼둔다 — 할인율이 붙는 항목이 있어 표시값이 실제와 어긋난다. */
  const rows = (po.levels || []).map((lv) =>
    `<li>Lv.${esc(lv.level)} ${rich(L(lv.desc))}</li>`).join("");
  return { meta, body: sec(t("sec_level"), rows ? `<ul>${rows}</ul>` : "") };
}

function statPotenDetail(sp) {
  const meta = sp.stat_type
    ? `<span class="badge">${esc(statLine(sp.stat_type, sp.stat_value))}</span>` : "";
  return { meta, body: sec(t("sec_ratio"), sp.ratio ? `<div>${esc(sp.ratio / 100)}%</div>` : "") };
}

const DETAIL = {
  RT_JOURNEY_ITEM: itemDetail,
  RT_JOURNEY_BUFF: buffDetail,
  RT_SE_POTEN: potenDetail,
  RT_STAT_POTEN: statPotenDetail,
};

/** ref -> 상세 패널. 종류별 렌더는 DETAIL 이 고른다. */
function detailHtml(ref) {
  const ent = entity(ref);
  if (!ent) return `<span class="or">${esc(t("no_detail"))} (${esc(ref.kind)} #${esc(ref.id)})</span>`;
  const { meta, body } = (DETAIL[ref.kind] || (() => ({ meta: "", body: "" })))(ent);
  return `<div class="detail-head">${refIcon({ ...ent, kind: ref.kind }, true)}<div>
      <div class="detail-name">${esc(L(ent.name))}</div>
      ${meta ? `<div class="detail-meta">${meta}</div>` : ""}
    </div></div>
    ${ent.desc ? `<div class="detail-desc">${rich(L(ent.desc))}</div>` : ""}
    ${ent.description ? `<div class="detail-desc">${rich(L(ent.description))}</div>` : ""}
    ${body}`;
}

/* ------------------------------------------------------------------
   카드 만들기 / 검색 색인
   ------------------------------------------------------------------ */

/* 검색은 5개 언어 전부를 대상으로 한다 — 언어를 바꿔도 색인을 다시 만들지 않는다. */
function searchText(event) {
  const parts = [];
  const push = (v) => {
    if (!v) return;
    if (typeof v === "string") parts.push(v);
    else Object.values(v).forEach((x) => typeof x === "string" && parts.push(x));
  };
  push(event.name); push(event.type);
  (event.times || []).forEach(push);
  (event.choices || []).forEach((c) => {
    push(c.name);
    (c.variants || []).forEach((v) => {
      (v.difficulties || []).forEach(push);
      (v.battle_names || []).forEach(push);
      if (v.condition) { push(v.condition.text); if (v.condition.target_ref) push(v.condition.target_ref.name); }
      ["success_rewards", "failure_rewards"].forEach((k) =>
        (v[k] || []).forEach((g) => g.forEach((r) => {
          push(r.text);
          if (r.ref) push(r.ref.name);
          (r.option_refs || []).forEach((o) => push(o.name));
        })));
    });
  });
  return parts.join(" ").toLowerCase();
}

/* 난이도 이름을 데이터에서 모은다.
   difficulty_keys[i] 와 difficulties[i] 가 같은 자리라 SD_* -> 5개국어 라벨이 나온다.
   i18n 에 "이지/노말/하드" 를 또 적지 않는 이유는, 그러면 클라 원문과 두 벌이 되고
   게임이 표기를 바꿀 때 드롭다운만 낡기 때문이다. */
function collectDifficulties(cards) {
  const out = new Map();
  for (const c of cards) {
    for (const ch of c.event.choices || []) {
      for (const v of ch.variants || []) {
        (v.difficulty_keys || []).forEach((k, i) => {
          if (k && !out.has(k) && (v.difficulties || [])[i]) out.set(k, v.difficulties[i]);
        });
      }
    }
  }
  return out;
}


function buildCards(doc) {
  const cards = [];
  Object.entries(doc.journeys || {}).forEach(([key, event]) => {
    const ids = event.ids || [];
    cards.push({
      key: `j:${key}`,
      source: SRC_JOURNEY,
      /* 내부 EventGroupId 는 읽는 사람에게 뜻이 없어 화면에 쓰지 않는다.
         대조할 때 필요하니 title 로만 남긴다. */
      sub: "",
      ids,
      event,
      s: searchText(event),
    });
  });
  (doc.arcanas || []).forEach((a) => {
    (a.events || []).forEach((event) => {
      cards.push({
        key: `a:${a.id}:${event.id}`,
        source: SRC_ARCANA,
        sub: `${L(a.name)}${a.char_name ? " · " + L(a.char_name) : ""}`,
        event,
        s: searchText(event) + " " +
           Object.values(a.name || {}).join(" ") + " " +
           Object.values(a.char_name || {}).join(" "),
      });
    });
  });
  return cards;
}

const variantCount = (event) =>
  (event.choices || []).reduce((n, c) => n + visibleVariants(c).length, 0);

/* ------------------------------------------------------------------
   렌더 / 이벤트
   ------------------------------------------------------------------ */

function render() {
  const q = document.getElementById("q").value.trim().toLowerCase();
  activeDiff = document.getElementById("difficulty").value;

  let events = 0, variants = 0;
  const html = [];
  for (const card of CARDS) {
    if (activeSource && card.source !== activeSource) continue;
    /* 난이도 배제로 보여줄 변형이 하나도 안 남으면 그때만 카드를 숨긴다 —
       이벤트가 난이도 필터로 통째로 사라지는 일은 없다. */
    if (activeDiff && variantCount(card.event) === 0) continue;
    if (q && !card.s.includes(q)) continue;
    events += 1;
    variants += variantCount(card.event);
    html.push(cardHtml(card));
  }

  document.getElementById("stat-events").textContent = events;
  document.getElementById("stat-variants").textContent = variants;
  document.getElementById("out").innerHTML =
    html.join("") || `<p class="status">${esc(t("empty"))}</p>`;
}

/* data-i18n 이 붙은 요소를 현재 언어로 채운다. */
/* 배포 시각. build-info.json 이 없으면(로컬 개발) 아무것도 보이지 않는다.
   값은 UTC ISO 로 싣고 보는 사람의 시간대로 그린다 — 서버 시간대를 강요하지 않는다. */
let BUILT_AT = null;

function paintBuilt() {
  const el = document.getElementById("built");
  if (!el) return;
  if (!BUILT_AT) { el.hidden = true; return; }
  const d = new Date(BUILT_AT);
  if (Number.isNaN(d.getTime())) { el.hidden = true; return; }
  el.textContent = `${t("foot_built")} ${d.toLocaleString(LANG, {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  })}`;
  el.hidden = false;
}

function paintChrome() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    /* 이 값은 i18n.js 의 우리 문구뿐이다 — 데이터에서 오지 않으므로 <b> 를 살린다. */
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  document.querySelectorAll("[data-i18n-label]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nLabel));
  });
  document.title = t("title");
  const q = document.getElementById("q");
  q.placeholder = t("search");
  q.setAttribute("aria-label", t("search"));

  /* 난이도 드롭다운 — 선택값을 지키면서 라벨만 다시 만든다. */
  const sel = document.getElementById("difficulty");
  const keep = sel.value;
  sel.setAttribute("aria-label", t("difficulty"));
  sel.innerHTML = [`<option value="">${esc(t("difficulty"))}</option>`]
    .concat([...DIFFICULTIES].map(([k, label]) =>
      `<option value="${esc(k)}">${esc(L(label))}</option>`)).join("");
  sel.value = keep;

  renderTabs();
  repaintTheme();
}


function buildControls() {
  const counts = { [SRC_JOURNEY]: 0, [SRC_ARCANA]: 0 };
  CARDS.forEach((c) => { counts[c.source] += 1; });

  const tabs = document.getElementById("tabs");
  /* 라벨만 다시 그린다 — 선택 상태(activeSource)는 유지한다. */
  renderTabs = () => {
    tabs.innerHTML = [
      ["", "tab_all", CARDS.length],
      [SRC_JOURNEY, "tab_journey", counts[SRC_JOURNEY]],
      [SRC_ARCANA, "tab_arcana", counts[SRC_ARCANA]],
    ].map(([src, key, n]) =>
      `<button type="button" class="tab-button${src === activeSource ? " active" : ""}" ` +
      `data-src="${src}">${esc(t(key))} ${n}</button>`).join("");
  };
  renderTabs();
  tabs.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".tab-button");
    if (!btn) return;
    activeSource = btn.dataset.src;
    tabs.querySelectorAll(".tab-button").forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });

  /* 표기 설명 — 한 번 보고 닫는 내용이라 접어 둔다. 패널 아무 곳이나 눌러도 닫힌다. */
  const help = document.getElementById("help");
  const helpBtn = document.getElementById("help-toggle");
  const setHelp = (on) => {
    help.hidden = !on;
    helpBtn.setAttribute("aria-expanded", String(on));
  };
  helpBtn.addEventListener("click", () => setHelp(help.hidden));
  help.addEventListener("click", () => setHelp(false));

  /* 아이템 상세 · 경우 더보기 — 카드가 매번 다시 그려지므로 위임한다. */
  document.getElementById("out").addEventListener("click", (ev) => {
    const opt = ev.target.closest(".options-toggle");
    if (opt) {
      const k = opt.dataset.options;
      if (closedOptions.has(k)) closedOptions.delete(k); else closedOptions.add(k);
      render();
      return;
    }
    const link = ev.target.closest(".item-link");
    if (link) {
      const k = link.dataset.ref;
      if (openItems.has(k)) openItems.delete(k); else openItems.add(k);
      render();
      return;
    }
    const more = ev.target.closest(".more-variants");
    if (more) {
      const cid = more.dataset.choice;
      if (expandedChoices.has(cid)) expandedChoices.delete(cid);
      else expandedChoices.add(cid);
      render();
    }
  });
}

/* 배포 시각은 있으면 좋은 값이라, 실패해도 페이지를 막지 않는다. */
fetch("build-info.json", { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : null))
  .then((info) => { BUILT_AT = info && info.built_at; paintBuilt(); })
  .catch(() => { /* 로컬 개발이거나 아직 배포 전 */ });

fetch(DATA_URL)
  .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
  .then((doc) => {
    LABELS = doc._labels || {};
    ITEM_TYPES = doc._item_types || {};
    TEMPLATES = doc._templates || {};
    ENTITIES = doc._entities || {};
    CARDS = buildCards(doc);
    DIFFICULTIES = collectDifficulties(CARDS);
    DIFFICULTY_KEYS = [...DIFFICULTIES.keys()];
    setLang(LANG);
    repaintTheme = mountTheme(document.getElementById("theme"));
    buildControls();
    paintChrome();
    render();
    document.getElementById("q").addEventListener("input", render);
    document.getElementById("difficulty").addEventListener("change", render);
    document.getElementById("lang").addEventListener("change", (ev) => {
      LANG = ev.target.value;
      setLang(LANG);
      /* 지역까지 붙인 전체 태그를 넣는다. "zh" 로 자르면 번체·간체가 구분되지
         않아 브라우저가 글리프 변형(한자 자형)을 아무 쪽으로 고른다. */
      document.documentElement.lang = LANG;
      paintChrome();        // 화면 문구까지 같이 바뀌어야 한다
      paintBuilt();         // 라벨과 날짜 형식이 LANG 에 달려 있다
      render();
    });
  })
  .catch((err) => {
    setLang(LANG);
    document.getElementById("out").innerHTML =
      `<div class="status error">${esc(DATA_URL)}${esc(t("load_fail"))} — ${esc(err.message)}<br>` +
      `${t("load_hint")}</div>`;
  });
