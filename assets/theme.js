/* 테마 토글 — 시스템 / 라이트 / 다크 3상태.
 *
 * CSS 쪽은 토큰만 세 군데에 정의해 두었고(:root, prefers-color-scheme,
 * [data-theme="dark"]) 여기서는 루트의 data-theme 만 갈아끼운다.
 * "시스템" 은 스탬프를 지우는 것이라 prefers-color-scheme 가 살아난다.
 *
 * 모듈을 body 뒤에서 불러도 첫 프레임이 깜빡이지 않도록, HTML <head> 에
 * 인라인으로 apply(read()) 를 먼저 한 줄 실행한다(theme-boot).
 */
import { t } from "./i18n.js?v=22";

const KEY = "ss-theme";
const ORDER = ["system", "light", "dark"];
// 글리프는 언어와 무관하고, 낱말은 i18n 에서 가져온다.
const GLYPH = { system: "◐", light: "☀", dark: "☾" };
const I18N_KEY = { system: "theme_system", light: "theme_light", dark: "theme_dark" };

export function read() {
  try {
    const v = localStorage.getItem(KEY);
    return ORDER.includes(v) ? v : "system";
  } catch {
    // 프라이빗 모드 등에서 접근 자체가 던진다. 기본값으로 계속 동작한다.
    return "system";
  }
}

export function apply(mode) {
  if (mode === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", mode);
}

function write(mode) {
  try { localStorage.setItem(KEY, mode); } catch { /* 저장만 실패, 화면은 바뀐다 */ }
}

/** 버튼 하나를 3상태 토글로 붙인다. repaint() 로 언어 변경을 반영한다. */
export function mount(button) {
  let mode = read();
  const paint = () => {
    const label = `${GLYPH[mode]} ${t(I18N_KEY[mode])}`;
    button.textContent = label;
    button.setAttribute("aria-label", `${t("theme_label")}: ${label}`);
  };
  apply(mode);
  paint();
  button.addEventListener("click", () => {
    mode = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];
    apply(mode);
    write(mode);
    paint();
  });
  return paint;                 // 언어가 바뀌면 호출자가 다시 그린다
}
