/* 잠재력 페이지.
 *
 * resolved/potentials.json 은 조인과 프레임 판정이 끝난 파일이다(starsavior-
 * converter/script/core/builders/resolved/potentials.py). 일반·특수 잠재력과
 * 여정 스탯 인자가 5개국어 텍스트로 들어 있고, 구원자 전용의 주인 이름
 * (_saviors), 그룹 제목(_groups), 스탯 이름(_stat_labels), 설명이 가리키는
 * 전투 버프(buffs/_buffs, 강화/약화 라벨 _buff_kinds), 계수(_coeff_labels) 도
 * 데이터에 있다. 여기서는 그리기와 검색·탭 필터만 한다 — id 해석도 문구
 * 분기도 하지 않는다.
 */
import { mount as mountTheme } from "./theme.js?v=27";
import { setLang, t } from "./i18n.js?v=28";
import { injectFooter } from "./partials.js?v=1";

injectFooter();

const DATA_URL = "resolved/potentials.json";

let GROUPS = {};        /* _groups       일반/특수/스탯 잠재력 그룹 제목(5개 언어) */
let STAT_LABELS = {};   /* _stat_labels  JST_* -> 스탯 이름(5개 언어) */
let COEFF_LABELS = {};  /* _coeff_labels 계수 상자 제목 + 스탯별 "공격력 계수"(5개 언어) */
let SAVIORS = {};       /* _saviors      구원자 id -> { name, image } */
let BUFFS = {};         /* _buffs        버프 id -> { name, image, kind, desc } */
let BUFF_KINDS = {};    /* _buff_kinds   buff/debuff -> 강화/약화 효과(5개 언어) */
let POTENS = [];        /* 일반·특수 잠재력 */
let STAT_POTENS = [];   /* 여정 스탯 인자 */
let repaintTheme = () => {};
let LANG = "ko-KR";
/* 탭. all 을 제외한 값은 _groups 의 키다. */
let activeTab = "all";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** 5개국어 dict 에서 현재 언어. 빈 값이면 한국어로 떨어뜨린다. */
const L = (v) => (v && typeof v === "object" ? (v[LANG] || v["ko-KR"] || "") : (v || ""));

/* 클라 원문에 Unity 리치텍스트가 섞여 있다 — <b>, <color=#hex>, <br> 4종뿐이다.
   먼저 전부 이스케이프하고 그 4종만 되살린다. (journey-choice.js 와 같다) */
const rich = (s) => esc(s)
  .replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>")
  .replace(/&lt;br&gt;/g, "<br>")
  .replace(/&lt;color=(#[0-9A-Fa-f]{3,8})&gt;/g, '<span style="color:$1">')
  .replace(/&lt;\/color&gt;/g, "</span>");

/* 검색용 평문 — 태그를 떼고 소문자로. 태그 때문에 검색이 어긋나지 않게. */
const plain = (s) => String(s || "").replace(/<[^>]+>/g, "").toLowerCase();

/* 아이콘. 배경 문양(frame_bg)이 있으면 그것만 쓰고, 없으면 단색(frame) 폴백.
   background-image 를 인라인 속성에 직접 넣는 이유는 journey-choice.js 와 같다 —
   커스텀 프로퍼티로 주면 /assets/ 기준으로 풀려서 404 가 났었다. */
function iconHtml(row, big, noBorder = false) {
  if (!row.image) return "";
  const cls = big ? "icon icon-lg" : "icon";
  const img = `<img class="${cls}" src="${esc(row.image)}" alt="" loading="lazy" onerror="this.remove()">`;
  if (!row.frame && !row.frame_bg) return img;
  const style = row.frame_bg
    ? `background-image:url('${row.frame_bg}')`
    : `background-color:${row.frame}`;
  /* noBorder — 스탯 인자 아이콘은 테두리 없이 육각형 배경만 보이게 한다. */
  const ec = noBorder ? " no-border" : "";
  return `<span class="icon-frame${big ? " lg" : ""}${ec}" style="${esc(style)}">${img}</span>`;
}

function badges(row) {
  const out = [];
  if (row.unitId && SAVIORS[String(row.unitId)]) {
    const s = SAVIORS[String(row.unitId)];
    out.push(`<span class="badge-sub savior">${esc(t("excl_savior"))} · ${esc(L(s.name))}</span>`);
  }
  if (row["class"]) {
    out.push(`<span class="badge-sub">${esc(t("excl_class"))} · ${esc(row["class"])}</span>`);
  }
  return out.join("");
}

/* 계수 상자. 게임 잠재력 화면의 "계수 (공격력 계수 0.32 …)" 와 같은 모양으로,
   라벨·제목은 데이터(_coeff_labels)에서 온다 — 여기서 조립하지 않는다.
   레벨 목록 위에 카드당 한 번 그린다. 레벨마다 계수가 다르면 전부 나열한다
   (실측: 계수 잠재력은 전부 레벨 1개다). */
function coeffsHtml(row) {
  const seen = new Set();
  const list = [];
  for (const lv of row.levels || []) {
    for (const c of lv.coeffs || []) {
      const key = `${c.stat}/${c.value}`;
      if (!seen.has(key)) { seen.add(key); list.push(c); }
    }
  }
  if (!list.length) return "";
  const title = L(COEFF_LABELS.title);
  const items = list.map((c) => {
    const label = L(COEFF_LABELS[c.stat]) || c.stat;
    return `<span class="coeff">${esc(label)} <b>${esc(c.value)}</b></span>`;
  }).join("");
  return `<div class="coeffs">${title ? `<span class="coeff-title">${esc(title)}</span>` : ""}${items}</div>`;
}

function cardHtml(row) {
  const levels = (row.levels || []).map((lv) => {
    const pp = lv.req_pp ? `<span class="pp">${esc(lv.req_pp)} PP</span>` : "";
    const d = lv.desc ? `<div>${rich(lv.desc[LANG] || lv.desc["ko-KR"] || "")}</div>` : "";
    return `<li><span class="lv">Lv ${esc(lv.level ?? "?")}</span>${pp}${d}</li>`;
  }).join("");
  /* 스탯 인자(육각형)는 배경 + 글리프를 따로 그린다 — 원본 아이콘(POTEN_STAT_*)
     에는 사각 배경이 박혀 있어 통째로 쓰면 육각형이 잘리고 글리프가 차 보인다.
     글리프는 데이터의 image(POTEN_STAT_*_ICON)를 그대로 쓴다. */
  const icon = row.stat_type !== undefined
    ? `<span class="icon-frame stat-icon" style="${esc(row.frame_bg
        ? `background-image:url('${row.frame_bg}')`
        : `background-color:${row.frame || "transparent"}`)}">
        <img class="stat-glyph" src="${esc(row.image)}" alt="" loading="lazy" onerror="this.remove()">
      </span>`
    : iconHtml(row);
  return `<article class="card">
    <div class="card-head">
      ${icon}
      <div>
        <h3 class="card-name">${esc(L(row.name))}</h3>
        <div class="card-badges">${badges(row)}</div>
      </div>
    </div>
    <p class="card-desc">${rich(row.desc?.[LANG] || row.desc?.["ko-KR"] || "")}</p>
    ${coeffsHtml(row)}
    <ul class="levels">${levels}</ul>
    ${buffsHtml(row)}
  </article>`;
}

/* ------------------------------------------------------------------
   버프 연동 — 설명이 직접 가리키는 전투 버프(buffs/_buffs). journey-choice
   의 버프 표기와 같이 아이콘+이름 칩으로 보여주되, 클릭하면 팝업 대신 그
   카드 맨 아래에 상세가 열린다. 페이지에서 하나만 열린다(다시 누르면 닫힘).
   ------------------------------------------------------------------ */

function buffsHtml(row) {
  const refs = (row.buffs || []).map((id) => BUFFS[String(id)]).filter(Boolean);
  if (!refs.length) return "";
  return `<div class="buff-chips">${refs.map((b) =>
    `<button type="button" class="buff-chip" data-buff="${b.id}" title="${esc(t("pot_buff_hint"))}">
      <img src="${esc(b.image)}" alt="" loading="lazy" onerror="this.remove()">
      ${esc(L(b.name))}
    </button>`).join("")}</div>`;
}

function closeBuffDetails() {
  document.querySelectorAll("#out .buff-detail").forEach((n) => n.remove());
}

function toggleBuffDetail(card, buffId) {
  const open = card.querySelector(".buff-detail");
  const wasOpen = open && open.dataset.buff === String(buffId);
  /* 중복으로 안 열리게 — 어디든 열려 있으면 먼저 닫는다. 같은 칩이면 그걸로 끝. */
  closeBuffDetails();
  if (wasOpen) return;
  const b = BUFFS[String(buffId)];
  if (!b) return;
  const detail = document.createElement("div");
  detail.className = "buff-detail";
  detail.dataset.buff = buffId;
  detail.innerHTML = `<div class="buff-head">
      <img src="${esc(b.image)}" alt="" onerror="this.remove()">
      <span class="buff-name">${esc(L(b.name))}</span>
      <span class="buff-kind ${esc(b.kind)}">${esc(L(BUFF_KINDS[b.kind]) || b.kind)}</span>
    </div>
    <div class="buff-desc">${rich(b.desc?.[LANG] || b.desc?.["ko-KR"] || "")}</div>`;
  card.appendChild(detail);
}

const koLabel = (key) => (GROUPS[key] ? GROUPS[key]["ko-KR"] : "");

/** 검색 통과 여부. 이름·설명을 현재 언어와 한국어 둘 다 본다. */
function matches(row) {
  const q = document.getElementById("q").value.trim().toLowerCase();
  if (!q) return true;
  const fields = [row.name, row.desc,
    ...(row.levels || []).map((lv) => lv.desc)];
  if (fields.some((v) => v && (
    plain(v[LANG]).includes(q) || plain(v["ko-KR"]).includes(q)))) return true;
  /* 클래스 전용은 클래스명(어쌔신·서포터…), 구원자 전용은 주인 이름으로도
     찾을 수 있게 한다. 구원자 이름은 5개 언어 전부 본다 — 한국어 화면에서
     "Luna" 로 영어 이름을 찾는 경우도 막히지 않게. */
  if (row["class"] && plain(row["class"]).includes(q)) return true;
  if (row.unitId) {
    const s = SAVIORS[String(row.unitId)];
    if (s?.name && Object.values(s.name).some((v) => plain(v).includes(q))) return true;
  }
  return false;
}

function sectionHtml(title, small, body) {
  if (!body) return "";
  return `<section>
    <h2 class="sec-title">${esc(title)}<small>${esc(small)}</small></h2>
    ${body}
  </section>`;
}

function render() {
  const out = document.getElementById("out");
  const show = (key) => activeTab === "all" || activeTab === key;

  /* 일반·특수는 type 문자열로 가른다 — 클라 원문 비교는 make_journey_choice_json 이
     프레임을 정할 때 쓰던 방식과 같다. */
  const normals = POTENS.filter((r) => r.type === koLabel("normal") && matches(r));
  const normalsSp = POTENS.filter((r) => r.type !== koLabel("normal") && matches(r));

  /* 스탯 인자는 stat_type 별로 묶는다. 등장 순서를 유지한다. */
  const statGroups = [];
  const seen = new Map();
  for (const r of STAT_POTENS) {
    if (!matches(r)) continue;
    if (!seen.has(r.stat_type)) {
      seen.set(r.stat_type, []);
      statGroups.push([r.stat_type, seen.get(r.stat_type)]);
    }
    seen.get(r.stat_type).push(r);
  }

  let html = "";
  if (show("normal")) {
    html += sectionHtml(L(GROUPS.normal) || t("tab_all"), normals.length,
      `<div class="poten-grid">${normals.map(cardHtml).join("")}</div>`);
  }
  if (show("special")) {
    html += sectionHtml(L(GROUPS.special) || "", normalsSp.length,
      `<div class="poten-grid">${normalsSp.map(cardHtml).join("")}</div>`);
  }
  if (show("stat")) {
    /* 그룹마다 제목 + 자체 그리드. body 를 통째로 grid 에 넣지 않는다 —
       중첩되면 그룹 하나가 격자 한 칸으로 뭉친다. */
    const n = statGroups.reduce((a, [, r]) => a + r.length, 0);
    const body = statGroups.map(([stype, rows]) => {
      const label = L(STAT_LABELS[stype]) || stype;
      return `<h3 class="stat-sub">${esc(label)}<small> ${rows.length}</small></h3>
        <div class="poten-grid">${rows.map(cardHtml).join("")}</div>`;
    }).join("");
    html += sectionHtml(L(GROUPS.stat) || "", n, body);
  }

  if (!html) {
    html = `<p class="status">${esc(t("empty"))}</p>`;
  }
  out.innerHTML = html;

  out.querySelectorAll(".buff-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      toggleBuffDetail(chip.closest(".card"), chip.dataset.buff);
    });
  });
}

/* ------------------------------------------------------------------
   상단 — 탭 / 문구 / 테마
   ------------------------------------------------------------------ */

function buildTabs() {
  const tabs = [
    ["all", t("tab_all")],
    ["normal", L(GROUPS.normal) || t("tab_all")],
    ["special", L(GROUPS.special) || ""],
    ["stat", L(GROUPS.stat) || ""],
  ];
  document.getElementById("tabs").innerHTML = tabs.map(([key, label]) =>
    `<button type="button" class="tab-button${key === activeTab ? " active" : ""}"
       data-tab="${key}">${esc(label)}</button>`).join("");
  document.querySelectorAll("#tabs .tab-button").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      buildTabs();
      render();
    });
  });
}

function paintChrome() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-label]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nLabel));
  });
  document.title = t("title_potential");
  const q = document.getElementById("q");
  q.placeholder = t("search_potential");
  q.setAttribute("aria-label", t("search_potential"));
  buildTabs();
}

/* 배포 시각. journey-choice.js 와 같은 build-info.json 을 본다. */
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
    GROUPS = doc._groups || {};
    STAT_LABELS = doc._stat_labels || {};
    COEFF_LABELS = doc._coeff_labels || {};
    SAVIORS = doc._saviors || {};
    BUFFS = doc._buffs || {};
    BUFF_KINDS = doc._buff_kinds || {};
    POTENS = doc.potentials || [];
    STAT_POTENS = doc.stat_potentials || [];
    document.getElementById("stat-count").textContent =
      String(POTENS.length + STAT_POTENS.length);
    setLang(LANG);
    repaintTheme = mountTheme(document.getElementById("theme"));
    paintChrome();
    render();
    document.getElementById("q").addEventListener("input", render);
    document.getElementById("lang").addEventListener("change", (ev) => {
      LANG = ev.target.value;
      setLang(LANG);
      /* 지역까지 붙인 전체 태그를 넣는다 — 번체·간체 글리프 구분용. */
      document.documentElement.lang = LANG;
      paintChrome();
      paintBuilt();
      render();
    });
  })
  .catch((err) => {
    setLang(LANG);
    document.getElementById("out").innerHTML =
      `<div class="status error">${esc(DATA_URL)} — ${esc(err.message)}<br>` +
      `${esc(t("load_fail"))}</div>`;
  });
