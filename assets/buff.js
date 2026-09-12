/* 버프 페이지.
 *
 * resolved/buff.json 은 분류 조인이 끝난 파일이다(starsavior-converter/script/
 * core/builders/resolved/buff.py). 전투 버프/디버프가 5개국어 텍스트로 들어 있고,
 * 분류 제목(_kinds — 클라 원문 SI_BUFF/SI_DEBUFF)도 데이터에 있다. 여기서는
 * 그리기와 검색·탭 필터만 한다 — 분류 판정도 문구 분기도 하지 않는다.
 */
import { mount as mountTheme } from "./theme.js?v=27";
import { setLang, t } from "./i18n.js?v=28";
import { injectFooter } from "./partials.js?v=1";

injectFooter();

const DATA_URL = "resolved/buff.json";

let KINDS = {};     /* _kinds  buff/debuff -> 분류 제목(5개 언어, 클라 원문) */
let COEFF_LABELS = {};  /* _coeff_labels 계수 상자 제목 + 스탯별 "공격력 계수"(5개 언어) */
let BUFFS = [];     /* 버프/디버프 목록 */
let repaintTheme = () => {};
let LANG = "ko-KR";
/* 탭. all 을 제외한 값은 _kinds 의 키다. */
let activeTab = "all";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** 5개국어 dict 에서 현재 언어. 빈 값이면 한국어로 떨어뜨린다. */
const L = (v) => (v && typeof v === "object" ? (v[LANG] || v["ko-KR"] || "") : (v || ""));

/* 클라 원문에 Unity 리치텍스트가 섞여 있다 — <b>, <color=#hex>, <br> 4종뿐이다.
   먼저 전부 이스케이프하고 그 4종만 되살린다. (potential.js 와 같다) */
const rich = (s) => esc(s)
  .replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>")
  .replace(/&lt;br&gt;/g, "<br>")
  .replace(/&lt;color=(#[0-9A-Fa-f]{3,8})&gt;/g, '<span style="color:$1">')
  .replace(/&lt;\/color&gt;/g, "</span>");

/* 검색용 평문 — 태그를 떼고 소문자로. 태그 때문에 검색이 어긋나지 않게. */
const plain = (s) => String(s || "").replace(/<[^>]+>/g, "").toLowerCase();

/* 버프 아이콘은 풀컬러라 잠재력 같은 프레임(배경 문양)이 필요 없다 — 원본
   그대로 내보내는 게 이 아이콘의 원래 모양이다(potential.js 의 stat 아이콘과 같다). */
function cardHtml(row) {
  return `<article class="card">
    <div class="card-head">
      <img class="icon" src="${esc(row.image)}" alt="" loading="lazy" onerror="this.remove()">
      <div>
        <h3 class="card-name">${esc(L(row.name))}</h3>
        <div class="card-badges">
          <span class="badge-kind ${esc(row.kind)}">${esc(L(KINDS[row.kind]) || row.kind)}</span>
        </div>
      </div>
    </div>
    <p class="card-desc">${rich(row.desc?.[LANG] || row.desc?.["ko-KR"] || "")}</p>
    ${coeffsHtml(row)}
  </article>`;
}

/* 계수 상자 — 지속 피해(출혈/연소/빙결/중독)의 데미지 테이블 계수.
   라벨·제목은 데이터(_coeff_labels)에서 온다 — potential.js 의 coeffsHtml 과
   같은 마크업·같은 CSS(.coeffs 는 theme.css 공용). */
function coeffsHtml(row) {
  const list = row.coeffs || [];
  if (!list.length) return "";
  const title = L(COEFF_LABELS.title);
  const items = list.map((c) => {
    const label = L(COEFF_LABELS[c.stat]) || c.stat;
    return `<span class="coeff">${esc(label)} <b>${esc(c.value)}</b></span>`;
  }).join("");
  return `<div class="coeffs">${title ? `<span class="coeff-title">${esc(title)}</span>` : ""}${items}</div>`;
}

/** 검색 통과 여부. 이름·설명을 현재 언어와 한국어 둘 다 본다. */
function matches(row) {
  const q = document.getElementById("q").value.trim().toLowerCase();
  if (!q) return true;
  const fields = [row.name, row.desc];
  return fields.some((v) => v && (
    plain(v[LANG]).includes(q) || plain(v["ko-KR"]).includes(q)));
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

  /* 분류 순서는 buff -> debuff 로 고정한다 — _kinds 키 순서가 데이터 편집에
     흔들리지 않게. */
  let html = "";
  for (const kind of ["buff", "debuff"]) {
    if (!show(kind)) continue;
    const rows = BUFFS.filter((r) => r.kind === kind && matches(r));
    html += sectionHtml(L(KINDS[kind]) || kind, rows.length,
      `<div class="buff-grid">${rows.map(cardHtml).join("")}</div>`);
  }

  if (!html) {
    html = `<p class="status">${esc(t("empty"))}</p>`;
  }
  out.innerHTML = html;
}

/* ------------------------------------------------------------------
   상단 — 탭 / 문구 / 테마
   ------------------------------------------------------------------ */

function buildTabs() {
  const tabs = [
    ["all", t("tab_all")],
    ["buff", L(KINDS.buff) || "buff"],
    ["debuff", L(KINDS.debuff) || "debuff"],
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
  document.title = t("title_buff");
  const q = document.getElementById("q");
  q.placeholder = t("search_buff");
  q.setAttribute("aria-label", t("search_buff"));
  buildTabs();
}

/* 배포 시각. 다른 페이지와 같은 build-info.json 을 본다. */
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
    KINDS = doc._kinds || {};
    COEFF_LABELS = doc._coeff_labels || {};
    BUFFS = doc.buffs || [];
    document.getElementById("stat-count").textContent = String(BUFFS.length);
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
