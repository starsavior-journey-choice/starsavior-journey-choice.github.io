/* 잠재력 편성 페이지 — 구원자 1명 + 아르카나 5장.
 *
 * resolved/potential_party.json 은 조인이 끝난 파일이다(starsavior-converter/
 * script/core/builders/resolved/potential_party.py). 아르카나 하나하나가 주는
 * 잠재력 전부(택1 그룹 포함), 구원자 공명 단계별 잠재력, 메인 스탯(JST_* enum)
 * 이 들어 있다. 여기서는 선택(구원자 1 + 아르카나 최대 5)·필터·그리기만 한다.
 */
import { mount as mountTheme } from "./theme.js?v=27";
import { setLang, t } from "./i18n.js?v=28";
import { injectFooter } from "./partials.js?v=1";

injectFooter();

const DATA_URL = "resolved/potential_party.json";
const MAX_PICK = 5;
/* 표시 순서가 고정되는 5 스탯. 데이터는 JST_* enum 으로 온다. */
const STAT_ORDER = ["JST_POWER", "JST_HEALTH", "JST_ENDURANCE", "JST_FOCUS", "JST_PROTECT"];

let STAT_ICONS = {};
let STAT_LABELS = {};   /* _stat_labels  JST_* -> 스탯 이름(5개 언어) */
let GROUPS = {};        /* _groups       일반/특수 잠재력 종류 이름(5개 언어) */
let ARCANAS = [];       /* 편성 대상 아르카나 전부 */
let SAVIORS = [];       /* 편성 대상 구원자 전부(공명 잠재력 포함) */
let repaintTheme = () => {};
let LANG = "ko-KR";
let saviorId = null;    /* 편성된 구원자 id — null 이면 미편성 */
let resoLevel = 10;     /* 공명 단계. 미지정이면 최대 — 전 단계 잠재력 */
let selectedIds = [];   /* 편성된 아르카나 id (선택 순서 유지) */
let potenFilter = null; /* 선택된 잠재력 id — null 이면 전체 */
let potenQuery = "";    /* 드롭다운 안의 검색 */
let saviorQuery = "";   /* 구원자 드롭다운 안의 검색 */
let searchQ = "";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** 5개국어 dict 에서 현재 언어. 빈 값이면 한국어로 떨어뜨린다. */
const L = (v) => (v && typeof v === "object" ? (v[LANG] || v["ko-KR"] || "") : (v || ""));
const plain = (s) => String(s || "").replace(/<[^>]+>/g, "").toLowerCase();
const byId = (id) => ARCANAS.find((a) => a.id === id);
const bySaviorId = (id) => SAVIORS.find((s) => s.id === id);
const selected = () => selectedIds.map(byId).filter(Boolean);
/* 잠재력 종류 표기. 데이터의 kind(special/normal) -> _groups 의 5개국어 이름. */
const kindLabel = (p) => L(GROUPS[p.kind]) || p.kind || "";

const rich = (s) => esc(s)
  .replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>")
  .replace(/&lt;br&gt;/g, "<br>")
  .replace(/&lt;color=(#[0-9A-Fa-f]{3,8})&gt;/g, '<span style="color:$1">')
  .replace(/&lt;\/color&gt;/g, "</span>");

/* 검색용 평문 — 태그를 떼고 소문자로. 태그 때문에 검색이 어긋나지 않게. */


/* ------------------------------------------------------------------
   검색 / 필터
   ------------------------------------------------------------------ */

function matches(arc) {
  if (potenFilter != null && !arc.potentials.some((p) => p.id === potenFilter)) return false;
  const q = searchQ.toLowerCase();
  if (!q) return true;
  /* 아르카나 이름·캐릭터·잠재력 이름(일반+특수 전부) — 5개 언어 대상. */
  const dicts = [arc.name, arc.char_name, ...arc.potentials.map((p) => p.name)];
  return dicts.some((v) => v && Object.values(v).some((s) => plain(s).includes(q)));
}

/* ------------------------------------------------------------------
   아르카나 선택 칸(5슬롯) — 이미지 + 이름 + 종류(SSR · 캐릭터)
   ------------------------------------------------------------------ */

function renderSlots() {
  const el = document.getElementById("slots");
  const cells = [];
  for (let i = 0; i < MAX_PICK; i++) {
    const arc = selected()[i];
    if (arc) {
      cells.push(`<button type="button" class="slot filled" data-id="${arc.id}"
        title="${esc(t("ap_remove"))}">
        <img src="${esc(arc.image)}" alt="">
        <span class="slot-name">${esc(L(arc.name))}</span>
        <span class="slot-sub">${esc(arc.rarity)} · ${esc(L(arc.char_name))}</span>
      </button>`);
    } else {
      cells.push(`<button type="button" class="slot" disabled><span class="slot-hint">＋</span></button>`);
    }
  }
  el.innerHTML = cells.join("");
  el.querySelectorAll(".slot.filled").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedIds = selectedIds.filter((id) => id !== Number(btn.dataset.id));
      render();
    });
  });
}

/* ------------------------------------------------------------------
   구원자 선택 칸(1) — 아르카나 슬롯과 같은 칸 모양을 쓴다.
   ------------------------------------------------------------------ */

function renderSaviorSlot() {
  const el = document.getElementById("savior-slot");
  const s = saviorId != null ? bySaviorId(saviorId) : null;
  el.innerHTML = s
    ? `<button type="button" class="slot filled" title="${esc(t("ap_remove"))}">
        <img src="${esc(s.image)}" alt="">
        <span class="slot-name">${esc(L(s.name))}</span>
        <span class="slot-sub">${esc(s.rank || "")}</span>
      </button>`
    : `<button type="button" class="slot" disabled><span class="slot-hint">＋</span></button>`;
  el.querySelector(".slot.filled")?.addEventListener("click", () => {
    saviorId = null;
    updateSaviorLabel();
    renderSaviorSlot();
    renderObtained();
  });
}

function updateSaviorLabel() {
  const s = saviorId != null ? bySaviorId(saviorId) : null;
  document.getElementById("savior-label").textContent =
    s ? `${t("ap_savior")}: ${L(s.name)}` : t("ap_pick_savior");
}

/* 구원자 드롭다운 — 잠재력 필터와 같은 검색(input 은 한 번만 만든다). */
function renderSaviorList() {
  const el = document.getElementById("savior-list");
  if (!el.querySelector(".poten-search")) {
    el.innerHTML = `<input type="search" class="poten-search"
        placeholder="${esc(t("search_savior"))}" autocomplete="off">
      <div class="savior-body"></div>`;
    el.querySelector(".poten-search").addEventListener("input", (ev) => {
      saviorQuery = ev.target.value;
      renderSaviorBody();
    });
  }
  renderSaviorBody();
}

function renderSaviorBody() {
  const el = document.getElementById("savior-list");
  const body = el.querySelector(".savior-body");
  const q = saviorQuery.toLowerCase();
  /* 검색 대상: 구원자 이름 + 그 구원자가 공명으로 얻는 잠재력 이름.
     "통찰의 솜씨 주는 구원자" 를 찾는 질문에 바로 답하게. */
  const potensOf = (s) => (s.resonance_potens || []).map((u) => u.poten).filter(Boolean);
  const rows = SAVIORS
    .filter((s) => !q ||
      Object.values(s.name).some((v) => plain(v).includes(q)) ||
      potensOf(s).some((p) => plain(L(p.name)).includes(q)))
    .sort((a, b) => L(a.name).localeCompare(L(b.name), LANG));
  body.innerHTML = (rows.map((s) =>
    `<button type="button" class="${saviorId === s.id ? "on" : ""}" data-id="${s.id}">
      <img src="${esc(s.image)}" alt="">
      <span class="savior-col">
        <span class="savior-line">${esc(L(s.name))}<span class="sub">${esc(s.rank || "")}</span></span>
        <span class="potens">${potensOf(s).map((p) => esc(L(p.name))).join(" · ")}</span>
      </span>
    </button>`).join("") || `<p class="status">${esc(t("empty"))}</p>`) +
    `<button type="button" data-id="__all__" class="${saviorId == null ? "on" : ""}">
      ${esc(t("tab_all"))}</button>`;
  body.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      saviorId = btn.dataset.id === "__all__" ? null : Number(btn.dataset.id);
      updateSaviorLabel();
      renderSaviorBody();
      renderSaviorSlot();
      renderObtained();
      document.getElementById("savior-select").removeAttribute("open");
    });
  });
}

/* 공명 단계 선택. 데이터의 최대 step 이 상한이다(현재 10). */
function renderResoSelect() {
  const sel = document.getElementById("reso-level");
  const maxStep = Math.max(1, ...SAVIORS.flatMap((s) =>
    (s.resonance_potens || []).map((u) => u.step || 0)));
  if (resoLevel > maxStep) resoLevel = maxStep;   /* 기본값이 데이터보다 크면 정렬 */
  sel.innerHTML = Array.from({ length: maxStep }, (_, i) => maxStep - i)
    .map((n) => `<option value="${n}"${n === resoLevel ? " selected" : ""}>${n}</option>`)
    .join("");
}

/* ------------------------------------------------------------------
   메인 스탯 요약 — 우상단, [아이콘] 개수 이름 칩이 칸으로 분리된다.
   ------------------------------------------------------------------ */

function renderStatRow() {
  const row = document.getElementById("stat-row");
  const sel = selected();
  row.hidden = sel.length === 0;
  if (!sel.length) { row.innerHTML = ""; return; }
  row.innerHTML = STAT_ORDER.map((enumKey) => {
    const n = sel.filter((a) => a.main_stat === enumKey).length;
    return `<span class="stat-chip${n ? "" : " inactive"}" title="${esc(statLabel(enumKey))}">
      <img src="${esc(STAT_ICONS[enumKey])}" alt="">${n}${esc(statLabel(enumKey))}</span>`;
  }).join("");
}

const statLabel = (k) => L(STAT_LABELS[k]) || k;

/* ------------------------------------------------------------------
   획득 가능한 잠재력 — 편성(구원자+아르카나)에서 얻을 수 있는 잠재력 전부.
   potential_sets(이벤트별 선택 그룹)을 따라간다: 같은 이벤트의 선택지는
   여정에서 하나만 고르므로, 그 선택지들이 주는 잠재력은 택1. 택1 그룹은
   칩 하나로 묶어 "A 또는 B 중 택1" 로 보여주고, 누르면 갈림길 상세가 뜬다.
   단일 잠재력은 같은 것끼리 한 칩으로 합친다 — 칩에는 "이름 개수" 만 있고
   어느 아르카나/구원자 것인지는 눌렀을 때 팝업이 보여준다(칩이 깔끔하게).
   ------------------------------------------------------------------ */

/* 특수 잠재력은 기본 숨김 — 버튼으로 켠다(일반 잠재력이 편성의 주된 관심사).
   단, 택1 묶음 안의 특수 잠재력은 숨기지 않는다 — 하나를 가리면 택1 정보가
   깨져서 무엇을 포기하는지 알 수 없게 된다. */
let showSpecial = false;

function renderObtained() {
  const el = document.getElementById("obtained");
  const sel = selected();
  const sv = saviorId != null ? bySaviorId(saviorId) : null;
  if (!sel.length && !sv) { el.innerHTML = ""; return; }

  /* 단일 칩 병합 — poten id 기준. sources 는 표시 순서(첫 등장)를 유지한다. */
  const singles = new Map();     /* poten id -> { p, sources: [이름] } */
  const addSingle = (p, src) => {
    if (p.kind !== "normal" && !showSpecial) return;
    let e = singles.get(p.id);
    if (!e) { e = { p, sources: [] }; singles.set(p.id, e); }
    if (!e.sources.includes(src)) e.sources.push(src);
  };
  const groups = [];
  for (const arc of sel) {
    for (const set of arc.potential_sets || []) {
      const opts = set.options
        .map((o) => ({ o, p: arc.potentials.find((x) => x.id === o.id) }))
        .filter(({ p }) => p);
      if (!opts.length) continue;
      if (opts.length > 1) { groups.push({ arc, set, opts }); continue; }
      addSingle(opts[0].p, L(arc.name));
    }
  }
  /* 구원자 공명 잠재력 — 지정한 공명 단계까지 도달한 것만. 아르카나 것과
     같은 잠재력이면 같은 칩으로 합쳐진다. */
  if (sv) {
    for (const u of sv.resonance_potens || []) {
      const p = u.poten;
      if (!p || (u.step ?? Infinity) > resoLevel) continue;
      addSingle(p, L(sv.name));
    }
  }

  /* 이름 오름차순. 단일과 택1 묶음을 한 목록에 섞는다 — 묶음의 대표 이름은
     옵션 중 사전순 첫 이름이다. */
  const entries = [...singles.values()]
    .map((e) => ({ type: "single", p: e.p, sources: e.sources, rep: L(e.p.name) }))
    .concat(groups.map((g) => ({
      type: "group", arc: g.arc, set: g.set, opts: g.opts.map((x) => x.p),
      rep: g.opts.map(({ p }) => L(p.name))
        .sort((a, b) => a.localeCompare(b, LANG))[0],
    })));
  entries.sort((a, b) => a.rep.localeCompare(b.rep, LANG));

  el.innerHTML = entries.map((e) => {
    if (e.type === "single") {
      const n = e.sources.length;
      const count = n > 1
        ? `<span class="count" title="${esc(t("ap_dup_title"))}">${n}</span>` : "";
      return `<button type="button" class="poten-chip" data-p="${e.p.id}">
        ${iconHtml(e.p)}
        ${esc(L(e.p.name))}${count}
      </button>`;
    }
    /* 택1 묶음 — [아이콘 통찰의 솜씨 또는 아이콘 파괴의 솜씨 중 택1] */
    const parts = e.opts.map((p) => `${iconHtml(p)}${esc(L(p.name))}`);
    return `<button type="button" class="poten-chip group" data-arc="${e.arc.id}"
        data-set="${e.set.event_id}">
      ${parts.join(`<span class="or">${esc(t("ap_or"))}</span>`)}
      <span class="alt">${esc(t("ap_pick_one_of"))}</span>
    </button>`;
  }).join("");

  /* 클릭 핸들러는 칩의 data-* 속성으로 대상을 찾는다(원래 스타일).
     병합 칩의 출처는 클릭 시점에 편성 전체를 훑어 모은다. */
  el.querySelectorAll(".poten-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      if (chip.classList.contains("group")) {
        const arc = byId(Number(chip.dataset.arc));
        const set = (arc.potential_sets || [])
          .find((st) => String(st.event_id) === chip.dataset.set);
        showGroupPop(arc, set);
        return;
      }
      const pid = Number(chip.dataset.p);
      const sources = [];
      let found = null;
      for (const arc of selected()) {
        const p = arc.potentials.find((x) => x.id === pid);
        if (p) { found = p; sources.push(L(arc.name)); }
      }
      const sv = saviorId != null ? bySaviorId(saviorId) : null;
      if (sv) {
        /* 렌더 때와 같은 조건 — 공명 단계가 resoLevel 이하인 변형만 출처다 */
        const u = (sv.resonance_potens || [])
          .find((x) => x.poten && x.poten.id === pid
                       && (x.step ?? Infinity) <= resoLevel);
        if (u) { found = u.poten; sources.push(L(sv.name)); }
      }
      showPop(found, sources);
    });
  });
}

/* ------------------------------------------------------------------
   잠재력 상세 팝오버 — 화면 아래 시트. 레이아웃을 흐트러뜨리지 않고
   설명만 얹는다. 배경을 누르면 닫힌다.
   ------------------------------------------------------------------ */

function closePop() {
  document.querySelectorAll(".poten-pop-back").forEach((n) => n.remove());
}

function showPop(p, sources) {
  /* 단일 잠재력 상세 — journey-choice 와 같은 모양에 출처 줄을 얹는다.
     중복으로 합쳐진 칩이면 출처가 여러 개다. */
  closePop();
  const srcLine = sources && sources.length
    ? `<div class="pop-sources">${esc(t("ap_sources"))}: ${sources.map(esc).join(", ")}</div>`
    : "";
  const back = document.createElement("div");
  back.className = "poten-pop-back";
  back.innerHTML = `<div class="poten-pop" role="dialog" aria-modal="true">
    <div class="pop-head">
      <span class="icon-wrap">${iconHtml(p, true)}</span>
      <span>
        <span class="pop-name">${esc(L(p.name))}</span>
        <span class="pop-kind ${p.kind}">${esc(kindLabel(p))}</span>
      </span>
    </div>
    <div class="pop-desc">${rich(p.desc?.[LANG] || p.desc?.["ko-KR"] || "")}</div>
    ${srcLine}
  </div>`;
  const close = () => back.remove();
  const onDoc = (ev) => { if (!back.querySelector(".poten-pop").contains(ev.target)) close(); };
  back.addEventListener("click", onDoc);
  document.body.appendChild(back);
}

function showGroupPop(arc, set) {
  /* 택1 묶음 상세 — 이벤트 이름과 함께 갈림길마다 무슨 선택지가 무엇을
     주는지, 그 잠재력 설명까지 단일 칩 팝업과 같은 정보로 보여준다. */
  closePop();
  const rows = set.options.map((o) => {
    const q = (arc.potentials || []).find((x) => x.id === o.id);
    if (!q) return "";
    const choice = o.choices.length
      ? `<span class="choice"> — ${o.choices.map((c) => esc(L(c))).join(" / ")}</span>`
      : "";
    return `<li>
      <div class="pop-opt-head">${iconHtml(q)}<span class="pop-opt-name">${esc(L(q.name))}</span>${choice}</div>
      <div class="pop-opt-desc">${rich(q.desc?.[LANG] || q.desc?.["ko-KR"] || "")}</div>
    </li>`;
  }).join("");
  const back = document.createElement("div");
  back.className = "poten-pop-back";
  back.innerHTML = `<div class="poten-pop" role="dialog" aria-modal="true">
    <div class="pop-head">
      <span>
        <span class="pop-name">${esc(L(set.event_name))}</span>
        <span class="pop-kind">${esc(t("ap_pick_one"))}</span>
      </span>
    </div>
    <div class="pop-sources">${esc(t("ap_sources"))}: ${esc(L(arc.name))}</div>
    <ul class="pop-alts">${rows}</ul>
  </div>`;
  const close = () => back.remove();
  const onDoc = (ev) => { if (!back.querySelector(".poten-pop").contains(ev.target)) close(); };
  back.addEventListener("click", onDoc);
  document.body.appendChild(back);
}

function iconHtml(row, big) {
  if (!row.image) return "";
  const cls = big ? "icon icon-lg" : "icon";
  const img = `<img class="${cls}" src="${esc(row.image)}" alt="" loading="lazy" onerror="this.remove()">`;
  if (!row.frame && !row.frame_bg) return img;
  const style = row.frame_bg
    ? `background-image:url('${row.frame_bg}')`
    : `background-color:${row.frame}`;
  return `<span class="icon-frame${big ? " lg" : ""}" style="${esc(style)}">${img}</span>`;
}

/* ------------------------------------------------------------------
   아르카나 목록
   ------------------------------------------------------------------ */

function cardHtml(arc) {
  const isSel = selectedIds.includes(arc.id);
  const stat = arc.main_stat && STAT_ICONS[arc.main_stat]
    ? `<img class="main-stat-ico" src="${esc(STAT_ICONS[arc.main_stat])}" alt="" title="${esc(statLabel(arc.main_stat))}">`
    : "";
  return `<button type="button" class="arcana-card${isSel ? " selected" : ""}"
    data-id="${arc.id}" ${isSel ? `title="${esc(t("ap_remove"))}"` : ""}>
    <img class="thumb" src="${esc(arc.image)}" alt="" loading="lazy">
    <span class="arcana-info">
      <span class="card-top">
        <span style="flex:1"></span>
        <span class="rarity ${esc(arc.rarity)}">${esc(arc.rarity)}</span>${stat}
      </span>
      <h3 class="arcana-name">${esc(L(arc.name))}</h3>
      <p class="arcana-char">${esc(L(arc.char_name))}</p>
    </span>
  </button>`;
}

function renderList() {
  const out = document.getElementById("out");
  const rows = ARCANAS.filter(matches);
  out.innerHTML = rows.length
    ? `<div class="arcana-grid">${rows.map(cardHtml).join("")}</div>`
    : `<p class="status">${esc(t("empty"))}</p>`;
  out.querySelectorAll(".arcana-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.id);
      if (selectedIds.includes(id)) {
        /* 목록에서 눌러도 선택 칸과 같게 빠진다. */
        selectedIds = selectedIds.filter((x) => x !== id);
      } else {
        if (selectedIds.length >= MAX_PICK) return; /* 꽉 찼으면 무시 — 도움말 참고 */
        selectedIds.push(id);
      }
      render();
    });
  });
}

function render() {
  renderSlots();
  renderStatRow();
  renderObtained();
  renderList();
  document.getElementById("reset").hidden = selectedIds.length === 0;
}

/* ------------------------------------------------------------------
   잠재력 드롭다운 — 일반/특수 절로 나뉘고, 안에서 이름 검색도 된다.
   잠재력을 고르면 그 잠재력을 주는 아르카나만 남는다.
   ------------------------------------------------------------------ */

function renderPotenList() {
  const el = document.getElementById("poten-list");
  /* 검색 input 은 딱 한 번 만든다. 목록을 다시 그릴 때마다 input 까지
     갈아끼우면 한글 조합 중에 포커스가 깨져 "ㄱㅗㅇㄱㅕㄱ" 처럼 풀어진다. */
  if (!el.querySelector(".poten-search")) {
    el.innerHTML = `<input type="search" class="poten-search"
        placeholder="${esc(t("search_potential"))}" autocomplete="off">
      <div class="poten-body"></div>`;
    el.querySelector(".poten-search").addEventListener("input", (ev) => {
      potenQuery = ev.target.value;
      renderPotenBody();
    });
  }
  renderPotenBody();
}

function renderPotenBody() {
  const el = document.getElementById("poten-list");
  const body = el.querySelector(".poten-body");
  /* 일반 절이 위, 특수 절이 아래. 각 절 안에서는 잠재력 이름 오름차순. */
  const specials = new Map();
  const normals = new Map();
  for (const a of ARCANAS) {
    for (const p of a.potentials) {
      if (p.kind === "special") specials.set(p.id, p);
      else normals.set(p.id, p);
    }
  }
  const q = potenQuery.toLowerCase();
  const pass = (p) => !q || plain(L(p.name)).includes(q) ||
    Object.values(p.name).some((s) => plain(s).includes(q));

  const sec = (label, entries) => {
    const rows = [...entries.values()].filter(pass)
      .sort((a, b) => L(a.name).localeCompare(L(b.name), LANG));
    if (!rows.length) return "";
    return `<div class="poten-sec">${esc(label)} ${rows.length}</div>` +
      rows.map((p) => `<button type="button" class="${potenFilter === p.id ? "on" : ""}"
        data-id="${p.id}">${iconHtml(p)}${esc(L(p.name))}</button>`).join("");
  };
  /* 일반이 위, 특수가 아래 — 잠재력 필터는 일반 쪽을 더 자주 본다. */
  body.innerHTML = sec(L(GROUPS.normal) || "normal", normals) +
    sec(L(GROUPS.special) || "special", specials) +
    `<button type="button" data-id="__all__" class="${potenFilter == null ? "on" : ""}">
      ${esc(t("tab_all"))}</button>`;

  body.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      potenFilter = id === "__all__" ? null : Number(id);
      updateFilterLabel();
      renderPotenBody();
      renderList();
      document.getElementById("poten-select").removeAttribute("open");
    });
  });
}

function updateFilterLabel() {
  const el = document.getElementById("poten-filter-label");
  const clear = document.getElementById("poten-clear");
  if (clear) clear.hidden = potenFilter == null;   /* 필터 없으면 ✕ 숨김 */
  if (potenFilter == null) { el.textContent = t("ap_poten_filter"); return; }
  for (const a of ARCANAS) {
    const p = a.potentials.find((x) => x.id === potenFilter);
    if (p) { el.textContent = `${t("ap_poten_filter")}: ${L(p.name)}`; return; }
  }
  el.textContent = t("ap_poten_filter");
}
/* ------------------------------------------------------------------
   상단 문구 / 도움말 / 테마
   ------------------------------------------------------------------ */

function paintChrome() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  document.querySelectorAll("[data-i18n-label]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nLabel));
  });
  document.title = t("title_potential_party");
  const q = document.getElementById("q");
  q.placeholder = t("search_arcana");
  q.setAttribute("aria-label", t("search_arcana"));
  updateFilterLabel();
}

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

fetch("build-info.json", { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : null))
  .then((info) => { BUILT_AT = info && info.built_at; paintBuilt(); })
  .catch(() => { /* 로컬 개발이거나 아직 배포 전 */ });

fetch(DATA_URL, { cache: "no-cache" })
  .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
  .then((doc) => {
    STAT_ICONS = doc._stat_icons || {};
    STAT_LABELS = doc._stat_labels || {};
    GROUPS = doc._groups || {};
    ARCANAS = doc.arcanas || [];
    SAVIORS = doc.saviors || [];
    document.getElementById("stat-count").textContent = String(ARCANAS.length);
    setLang(LANG);
    repaintTheme = mountTheme(document.getElementById("theme"));
    paintChrome();
    renderResoSelect();
    renderSaviorSlot();
    renderSaviorList();
    renderPotenList();
    render();

    /* 필터 해제(✕) — summary 안 버튼이라 details 토글과 겹리지 않게 stopPropagation. */
    document.getElementById("poten-clear").addEventListener("click", (ev) => {
      ev.stopPropagation();
      potenFilter = null;
      updateFilterLabel();
      renderPotenBody();
      renderList();
    });
    document.getElementById("reso-level").addEventListener("change", (ev) => {
      resoLevel = Number(ev.target.value) || 10;
      renderObtained();
    });

    document.getElementById("q").addEventListener("input", (ev) => {
      searchQ = ev.target.value;
      renderList();
    });
    document.getElementById("reset").addEventListener("click", () => {
      selectedIds = [];
      render();
    });
    document.getElementById("show-special").addEventListener("click", (ev) => {
      showSpecial = !showSpecial;
      ev.currentTarget.setAttribute("aria-pressed", String(showSpecial));
      renderObtained();
    });
    document.getElementById("lang").addEventListener("change", (ev) => {
      LANG = ev.target.value;
      setLang(LANG);
      document.documentElement.lang = LANG;
      paintChrome();
      paintBuilt();
      updateSaviorLabel();
      renderSaviorSlot();
      renderSaviorList();
      renderPotenList();
      render();
    });

    /* ? 도움말 — journey-choice 와 같은 접기 패널. 패널을 누르면 닫힌다. */
    const help = document.getElementById("help");
    const toggle = document.getElementById("help-toggle");
    toggle.addEventListener("click", () => {
      const open = help.hidden;
      help.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    });
    help.addEventListener("click", () => {
      help.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    });
  })
  .catch((err) => {
    setLang(LANG);
    document.getElementById("out").innerHTML =
      `<div class="status error">${esc(DATA_URL)} — ${esc(err.message)}<br>` +
      `${esc(t("load_fail"))}</div>`;
  });
