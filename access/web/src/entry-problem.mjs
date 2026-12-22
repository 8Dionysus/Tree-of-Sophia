// Shared by the public entry template and the Worker. The page works without the reader or external imagery.
import {resolveLocale} from '../../../bonsai/lib/locale-tag.mjs';

const messages = {
  ru: ['Древо Софии', 'Технические неполадки', 'Не удалось открыть страницу. Попробуйте ещё раз через несколько минут.', 'Повторить', 'К Древу', 'Библиотека', 'Загрузка затянулась'],
  en: ['Tree of Sophia', 'Technical difficulties', 'This page could not open. Please try again in a few minutes.', 'Try again', 'Back to the Tree', 'Library', 'Still loading'],
  es: ['Árbol de Sofía', 'Problemas técnicos', 'No se pudo abrir la página. Inténtalo de nuevo en unos minutos.', 'Reintentar', 'Volver al Árbol', 'Biblioteca', 'La carga está tardando'],
  de: ['Tree of Sophia', 'Technische Störung', 'Die Seite konnte nicht geöffnet werden. Bitte versuche es in wenigen Minuten erneut.', 'Erneut versuchen', 'Zum Baum', 'Bibliothek', 'Das Laden dauert länger'],
  'zh-Hans': ['智慧之树', '暂时遇到技术问题', '页面暂时无法打开，请稍后再试。', '重试', '返回智慧之树', '图书馆', '加载时间较长'],
};

export function entryProblem(language, branchLibrary, incident) {
  const lang=resolveLocale(language);
  const [site,title,text,retry,home,library,slow]=messages[lang];
  const root=lang==='en'?'/':'/?lang='+lang;
  const destination=branchLibrary??'/read/'+lang+'/';
  // Only the build supplies a branch path. The retry link uses the current document, never a reflected URL.
  if (!/^\/read\/(en|ru|de|es|zh-Hans)\/([a-z0-9-]+\/)?$/.test(destination)) throw new TypeError('Invalid library path');
  const content=`<main class="entry-load-error" lang="${lang}" aria-labelledby="problem-title" tabindex="-1">
    <section>
      <a class="problem-brand" href="${root}">${site}</a>
      <svg class="problem-sky" width="320" height="116" viewBox="0 0 320 116" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round">
        <path opacity=".4" d="M8 89 67 50 107 69 138 37M182 49 212 75 258 36 312 57M67 50 60 21M212 75 233 100"/>
        <path d="M138 37 Q161 23 182 49" stroke-dasharray="1 6" opacity=".6"/>
        <g fill="currentColor" stroke="none"><circle cx="8" cy="89" r="1.4"/><circle cx="60" cy="21" r="1.7"/><circle cx="107" cy="69" r="2"/><circle cx="138" cy="37" r="3"/><circle cx="182" cy="49" r="3"/><circle cx="212" cy="75" r="2"/><circle cx="233" cy="100" r="1.4"/><circle cx="312" cy="57" r="1.4"/>
          <path d="M67 39q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11M258 23q1 12 12 13-11 1-12 13-1-12-12-13 11-1 12-13"/></g>
        <circle cx="138" cy="37" r="8" opacity=".3"/><circle cx="182" cy="49" r="8" opacity=".3"/>
      </svg>
      <h1 id="problem-title">${title}</h1>
      <p>${text}</p>
      <div class="problem-actions">
        ${branchLibrary ? `<button type="button">${retry}</button>` : `<a class="problem-retry" href="">${retry}</a>`}
        <a href="${destination}">${library}</a>
        <a href="${root}">${home}</a>
      </div>
      ${/^[0-9a-f]{12}$/.test(incident) ? '<small class="problem-code">#'+incident+'</small>' : ''}
    </section>
  </main>`;
  const waiting=`<aside class="entry-wait" hidden lang="${lang}">
    <span role="status">${slow}</span>
    <a href="" data-entry-retry>${retry}</a><a href="${destination}">${library}</a>
  </aside>`;
  return {lang,title,site,content,waiting};
}
