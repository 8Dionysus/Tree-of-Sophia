// Plain, script-independent pages, with the same title and appearance as the reader.
import {localeText,localeValue,LOCALE_NAMES,PUBLIC_LOCALES} from '../../src/public-research/locale.mjs';
import {repositoryAttributes,repositoryIcon} from '../../src/repository-link.mjs';
export const origin = 'https://treeofsophia.com';
export const languages = PUBLIC_LOCALES;
export const select = (value, lang) => localeValue(value,lang);
export const text = lang => (ru,en) => lang === 'ru' ? ru : lang==='en'?en:localeText(en,lang);
export const site = lang => text(lang)('Древо Софии','Tree of Sophia');
export const library = lang => text(lang)('Библиотека','Library');
export const home = lang => `/read/${lang}/`;
// HTML normalizes literal CRLF before character references are decoded. Keep the
// separate CR so DOM text and citation offsets match the source code points.
export const html = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll('\r','&#13;');
export const jsonLd = value => `<script type="application/ld+json">${JSON.stringify(value).replaceAll('<','\\u003c')}</script>`;
export function external(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : null;
  } catch { return null; }
}
export function repository(lang) {
  const attrs=Object.entries(repositoryAttributes(lang)).map(([k,v])=>`${k}="${html(v)}"`).join(' ');
  return `<a ${attrs} class="gh-link"><img src="${repositoryIcon}" width="18" height="18" alt=""></a>`;
}
export function link(path, label, cls='') {
  return `<a href="${html(path)}"${cls ? ` class="${cls}"` : ''}>${html(label)}</a>`;
}
export const paragraph = (s,cls='') => s ? `<p${cls ? ` class="${cls}"` : ''}>${html(s)}</p>` : '';
export const section = (title,body,attr='') => body ? `<section${attr}><h2>${html(title)}</h2>${body}</section>` : '';
export const buttons = (...items) => `<div class="actions">${items.filter(Boolean).join('')}</div>`;
export function list(items,cls='directory') {
  const entries = items.filter(Boolean);
  return entries.length ? `<ul class="${cls}">${entries.map(item => `<li>${item}</li>`).join('')}</ul>` : '';
}
export function pairs(links) {
  return Object.entries(links).map(([lang,path]) =>
    `<link rel="alternate" hreflang="${lang}" href="${html(origin+path)}">`).join('\n');
}
export const excerpt = (s,n=180) => {
  const points = Array.from(s.trim().replace(/\s+/gu,' '));
  return points.length > n ? points.slice(0,n-1).join('').trimEnd()+'…' : points.join('');
};

// Keep the complete citation selectable when there is no script or clipboard.
export function citation(lang,path,parts,revision) {
  const t=text(lang),url=origin+path;
  const line=[...parts,site(lang),revision&&'SHA-256 '+revision].filter(Boolean).join(' · ');
  return `<details class="citation"${path.includes('/quote/')?' open':''}><summary>${t('Как сослаться','Citation')}</summary>
    <p>${html(line)}<br>${link(path,url)}</p>
    <button type="button" hidden data-copied="${t('Скопировано','Copied')}" data-select="${t('Выделено для копирования','Selected for copying')}">${t('Скопировать библиографическую ссылку','Copy citation')}</button>
    <span role="status"></span></details>`;
}

export function page({lang, path, title, head=title, label, summary, content, trail=[], alternates,
  entity, indexed=true, data, subjectLanguage=lang}) {
  const t=text(lang), name=site(lang), absolute=origin+path;
  const other=Object.entries(alternates??{}).filter(([code])=>code!==lang)
    .map(([code,url])=>`<a href="${html(url)}" lang="${code}">${html(LOCALE_NAMES[code])}</a>`);
  const switcher=other.length>1?`<details class="switch"><summary>${html(LOCALE_NAMES[lang])}</summary><div>${other.join('')}</div></details>`:other.join('');
  const nav = [[home(lang),library(lang)],...trail].filter(([href]) => href !== path);
  const description = excerpt(summary || head);
  const schema = {'@context':'https://schema.org','@type':'WebPage',url:absolute,name:head,
    description,inLanguage:lang,mainEntity:entity};
  return `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#070f1b"><title>${html(head)} · ${name}</title>
<meta name="description" content="${html(description)}">${indexed?'':'<meta name="robots" content="noindex, follow">'}
<link rel="canonical" href="${html(absolute)}">
${alternates ? pairs(alternates) : ''}
<link rel="alternate" type="application/json" href="${html(data ?? '/read/discovery.json')}">
<meta property="og:type" content="article"><meta property="og:url" content="${html(absolute)}">
<meta property="og:title" content="${html(head)}"><meta property="og:description" content="${html(description)}">
<meta property="og:site_name" content="${name}"><link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="/read/reading.css"><script src="/theme.js"></script>
${jsonLd(schema)}${content.includes('class="citation"')?'<script defer src="/read/citation.js"></script>':''}
</head><body id="top">
<a class="skip" href="#main">${t('К тексту','Skip to content')}</a>
<header><div class="bound bar"><a class="brand" href="/?lang=${lang}"><img src="/__research/tree-mark-noon.svg" width="36" height="36" alt="">${name}</a>
<nav>${path===home(lang)?'':link(home(lang),library(lang))}${switcher}</nav></div></header>
<main class="bound" id="main">
${nav.length ? `<nav class="trail" aria-label="${t('Путь','Breadcrumbs')}">${nav.map(([href,title])=>link(href,title)).join('<span aria-hidden="true">/</span>')}</nav>` : ''}
<article><div class="kicker">${html(label)}</div><h1 lang="${subjectLanguage}">${html(title)}</h1>${content}</article>
</main>
<footer class="bound">${link('/?lang='+lang,name)}${link(home(lang),library(lang))}${link('/read/discovery.json',t('Указатель для агентов','Agent index'))}
<div class="foot-end">${link('#top','↑ '+t('Наверх','Back to top'))}${repository(lang)}</div></footer>
</body></html>`;
}
