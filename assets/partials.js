/* 공통 페이지 꼬리(footer).
 *
 * journey-choice / potential / potential_party / buff 네 페이지가 똑같은
 * footer 를 쓴다 — 한 벌만 두려고 여기 뒀다(2026-09, 페이지 수가 늘어서).
 * index.html 은 랜딩용 짧은 .foot 을 쓰므로 대상이 아니다.
 *
 * 사용법: 페이지 js 에서
 *   import { injectFooter } from "./partials.js?v=1";
 *   injectFooter();                       // 모듈 최상위에서 1회. paintChrome() 이
 * html 쪽에는 자리만 남긴다:
 *   <footer class="site-footer" data-site-footer></footer>
 *
 *  data-i18n 문구를 채우기 전에 footer 가 있어야 한다.
방문 수(hits.sh)의 카운터 키를
 * 바꾸면 지금까지 센 숫자가 0 부터 다시 시작한다 — 손대지 않는다.
 */
const FOOTER_HTML = `
    <p data-i18n="foot_fan"></p>
    <p data-i18n="foot_own"></p>
    <p>&copy; STUDIOBSIDE Co. Ltd All Rights Reserved.</p>
    <p class="foot-built" id="built" hidden></p>
    <p class="foot-links">
      <span class="foot-contact"><span data-i18n="foot_contact"></span>
        Discord <code>e_n_t_r_y</code></span>
      <a href="https://github.com/starsavior-journey-choice/starsavior-journey-choice.github.io" data-i18n-label="foot_hits"
         target="_blank" rel="noopener noreferrer">
        <img class="foot-hits" alt="" loading="lazy" onerror="this.remove()"
             src="https://hits.sh/github.com/starsavior-journey-choice/starsavior-journey-choice-clone-starsavior-database.svg?style=flat-square&amp;label=hits&amp;color=555555"></a>
    </p>`;

export function injectFooter() {
  document.querySelectorAll("footer[data-site-footer]").forEach((el) => {
    el.innerHTML = FOOTER_HTML;
  });
}
