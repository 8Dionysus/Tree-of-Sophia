import {digest} from './corpus.mjs';
import {entryProblem} from '../../src/entry-problem.mjs';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {libraryLocale} from '../../src/corpus-reader/public-links.mjs';
import {isAbsolute, join} from 'node:path';
import {BONSAI_LOCALES} from '../../../../bonsai/lib/locale-tag.mjs';

import {origin as ORIGIN,repository} from './html.mjs';
const WORDS = {
  en: {
    site: 'Tree of Sophia', tagline: 'Thought grown from the sources.', homeTitle: 'The Tree and its bonsai',
    homeDescription: 'One Tree, a branch for every bonsai.', library: 'Library',
    stands: 'Branches of the Tree', explore: 'Explore this branch in the library', allWorks: 'Browse the library',
    home: 'Home', languages: 'Languages', branch: 'A branch of the Tree of Sophia.',
  },
  ru: {
    site: 'Древо Софии', tagline: 'Мысль, выращенная из источников.', homeTitle: 'Древо и его бонсай',
    homeDescription: 'Одно Древо и ветвь для каждого бонсай.', library: 'Библиотека',
    stands: 'Ветви Древа', explore: 'Исследовать эту ветвь в библиотеке', allWorks: 'Открыть библиотеку',
    home: 'Главная', languages: 'Языки', branch: 'Ветвь Древа Софии.',
  },
  es: {
    site: 'Árbol de Sofía', tagline: 'Pensamiento que crece de las fuentes.', homeTitle: 'El Árbol y sus bonsáis',
    homeDescription: 'Un Árbol, una rama para cada bonsái.', library: 'Biblioteca',
    stands: 'Ramas del Árbol', explore: 'Explorar esta rama en la biblioteca', allWorks: 'Abrir la biblioteca',
    home: 'Inicio', languages: 'Idiomas', branch: 'Una rama del Árbol de Sofía.',
  },
  de: {
    site: 'Tree of Sophia', tagline: 'Denken, aus den Quellen gewachsen.', homeTitle: 'Der Baum und seine Bonsais',
    homeDescription: 'Ein Baum, ein Ast für jeden Bonsai.', library: 'Bibliothek',
    stands: 'Äste des Baums', explore: 'Diesen Ast in der Bibliothek erkunden', allWorks: 'Bibliothek öffnen',
    home: 'Startseite', languages: 'Sprachen', branch: 'Ein Ast des Tree of Sophia.',
  },
  'zh-Hans': {
    site: '智慧之树', tagline: '从原典中生长出的思想。', homeTitle: '智慧之树与它的盆景',
    homeDescription: '一棵树，为每一盆盆景留下一根枝条。', library: '图书馆',
    stands: '智慧之树的枝条', explore: '在图书馆中探索这根枝条', allWorks: '打开图书馆',
    home: '主页', languages: '语言', branch: '智慧之树的一根枝条。',
  },
};
const LANGUAGE_NAMES = {en: 'English', ru: 'Русский', es: 'Español', de: 'Deutsch', 'zh-Hans': '简体中文'};
const OG_LOCALES = {en: 'en_US', ru: 'ru_RU', es: 'es_ES', de: 'de_DE', 'zh-Hans': 'zh_CN'};
const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const absolute = path => `${ORIGIN}${path}`;

const localizedPath = (path, lang) => lang === 'en' ? path : `${path}?lang=${encodeURIComponent(lang)}`;
const queryPath = (path, lang) => `${path}?lang=${encodeURIComponent(lang)}`;
const safeId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(id);

function valuesFor(value, lang) {
  if (typeof value === 'string') return value;
  return value?.[lang] ?? value?.en ?? value?.ru ?? '';
}

function canonicalPath(path, lang) {
  return lang === 'en' ? path : queryPath(path, lang);
}

function alternates(path) {
  return [...BONSAI_LOCALES.map(lang => `<link rel="alternate" hreflang="${esc(lang)}" href="${esc(absolute(canonicalPath(path, lang)))}" data-public-entry-alternate>`),
    `<link rel="alternate" hreflang="x-default" href="${esc(absolute(path))}" data-public-entry-alternate>`].join('\n');
}

function languageNav(path, lang) {
  return `<nav class="entry-languages" aria-label="${esc(WORDS[lang].languages)}"><ul>${BONSAI_LOCALES.map(value => {
    const href = localizedPath(path, value);
    return `<li><a href="${esc(href)}" lang="${esc(value)}"${value === lang ? ' aria-current="page"' : ''}>${esc(LANGUAGE_NAMES[value])}</a></li>`;
  }).join('')}</ul></nav>`;
}

function standLinks(stands, current, lang) {
  return `<ul class="entry-stands">${stands.map(stand => {
    const path = stand.path;
    const title = valuesFor(stand.title, lang);
    return `<li><a href="${esc(localizedPath(path, lang))}"${stand.id === current ? ' aria-current="page"' : ''}>${esc(title)}</a></li>`;
  }).join('')}</ul>`;
}

function fallback({lang, path, stands, stand = null}) {
  const words = WORDS[lang];
  const readingLang = libraryLocale(stand?.id,lang);
  const homeUrl = localizedPath('/', lang);
  const libraryUrl = `/read/${lang}/`;
  const title = stand ? valuesFor(stand.title, lang) : words.site;
  const description = stand ? valuesFor(stand.summary, lang) || words.branch : words.homeDescription;
  const standLibraryUrl = stand ? `/read/${readingLang}/${encodeURIComponent(stand.id)}/` : null;
  const links = stand ? `<nav class="entry-stands-nav" aria-label="${esc(words.stands)}"><ul>
    <li>${`<a href="${esc(homeUrl)}">${esc(words.home)}</a>`}</li>
    ${stands.map(item => `<li><a href="${esc(localizedPath(item.path, lang))}"${item.id === stand.id ? ' aria-current="page"' : ''}>${esc(valuesFor(item.title, lang))}</a></li>`).join('')}
  </ul></nav>` : `<nav class="entry-stands-nav" aria-label="${esc(words.stands)}">${standLinks(stands, null, lang)}</nav>`;
  const h1 = stand ? title : words.homeTitle;
  const problem = entryProblem(lang,standLibraryUrl ?? libraryUrl);
  // The HTML parser decides before the first paint. A slow module must never expose a second page.
  return `<!-- public-entry-fallback:start -->
<noscript>
<main class="entry-fallback" data-public-entry-fallback aria-labelledby="public-entry-title" lang="${esc(lang)}">
  <div class="entry-shell">
    <div class="entry-top"><a class="entry-brand" href="${esc(homeUrl)}">${esc(words.site)}</a>${repository(lang)}</div>
    <p class="entry-kicker">${esc(words.tagline)}</p>
    <h1 id="public-entry-title">${esc(h1)}</h1>
    <p class="entry-description">${esc(description)}</p>
    <nav class="entry-primary" aria-label="${esc(words.library)}">
      <a href="${esc(libraryUrl)}">${esc(words.allWorks)}</a>${stand ? ` <a href="${esc(standLibraryUrl)}">${esc(words.explore)}</a>` : ''}
    </nav>
    ${links}
    ${languageNav(path, lang)}
  </div>
</main>
</noscript>
<template id="entry-problem">
  ${problem.content}
</template>
${problem.waiting}
<!-- public-entry-fallback:end -->`;
}

function replaceMeta(html, selector, value) {
  const escaped = esc(value);
  const pattern = new RegExp(`(<meta ${selector} content=")[^"]*(")`);
  if (!pattern.test(html)) throw new Error(`Expected ${selector} metadata in the built page`);
  return html.replace(pattern, `$1${escaped}$2`);
}

function renderPage(template, {lang, path, stands, stand = null, status}) {
  const words = WORDS[lang];
  const title = stand ? `${valuesFor(stand.title, lang)} · ${words.site}` : words.site;
  const description = stand ? valuesFor(stand.summary, lang) || words.branch : `${words.tagline} ${words.homeDescription}`;
  const siteName = words.site;
  let html = template
    .replace(/<html\s+lang="[^"]*"/i, `<html lang="${esc(lang)}"`)
    .replace(/<title>[^<]*<\/title>/i, `<title>${esc(title)}</title>`)
    .replace(/(<meta property="og:site_name" content=")[^"]*(")/i, `$1${esc(siteName)}$2`)
    .replace(/(<meta property="og:locale" content=")[^"]*(")/i, `$1${esc(OG_LOCALES[lang])}$2`);
  html = replaceMeta(html, 'name="description"', description);
  html = replaceMeta(html, 'property="og:title"', title);
  html = replaceMeta(html, 'property="og:description"', description);
  html = html.replace(/\sdata-public-entry="enabled"/g, '')
    .replace(/\s*<!-- public-entry-fallback:start -->[\s\S]*?<!-- public-entry-fallback:end -->\s*/g, '')
    .replace(/\s*<link rel="canonical"[^>]*data-public-entry-canonical[^>]*>/g, '')
    .replace(/\s*<link rel="alternate"[^>]*data-public-entry-alternate[^>]*>/g, '')
    .replace(/\s*<script type="application\/ld\+json" data-public-entry-jsonld>[\s\S]*?<\/script>/g, '');
  // Vite also emits shared chunks as module scripts. Only the application entry owns startup.
  html = html.replace(/\sdata-entry-main(?=[\s>])/g, '')
    .replace(/\s*<(?:link|script) data-entry-status[^>]*>(?:<\/script>)?/g, '');
  const main = stand ? /\/app(?:-[\w-]{8}\.js|\.mjs)$/ : /\/(?:home-index-[\w-]{8}\.js|home\.mjs)$/;
  html = html.replace(/<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*>/g,
    (tag,src) => main.test(src) ? tag.replace(/>$/, ' data-entry-main>') : tag);
  if (html.match(/ data-entry-main>/g)?.length !== 1) throw new Error('Missing or ambiguous startup module on '+path);
  html = html.replace(/<head>/i, `<head>
<link data-entry-status rel="stylesheet" href="${status.css}">
<script data-entry-status defer src="${status.js}"></script>`);
  const head = `<link rel="canonical" href="${esc(absolute(canonicalPath(path, lang)))}" data-public-entry-canonical>\n${alternates(path)}\n`;
  const schemaMarkup = `<script type="application/ld+json" data-public-entry-jsonld>${JSON.stringify(stand
    ? {'@context': 'https://schema.org', '@type': 'WebPage', url: absolute(canonicalPath(path, lang)), name: valuesFor(stand.title, lang),
      description, inLanguage: lang, isPartOf: {'@type': 'WebSite', name: siteName, url: absolute('/')}}
    : {'@context': 'https://schema.org', '@type': 'WebSite', url: absolute(canonicalPath(path, lang)), name: siteName,
      description, inLanguage: lang, hasPart: stands.map(item => ({'@type': 'WebPage', name: valuesFor(item.title, lang), url: absolute(localizedPath(item.path, lang))}))})
    .replaceAll('<', '\\u003c')}</script>`;
  html = html.replace(/<\/head>/i, `${head}</head>`);
  html = html.replace(/<body(\s[^>]*)?>/i, match => match.replace(/>$/, ' data-public-entry="enabled">'));
  html = html.replace(/<body(?:\s[^>]*)?>/i, match => `${match}\n${fallback({lang, path, stands, stand})}\n`);
  html = html.replace(/<\/head>/i, `${schemaMarkup}\n</head>`);
  return html;
}

/** Generate five crawlable, no-JavaScript entry pages per public route and return their canonical sitemap paths. */
export function writeEntries({repo, out, stands}) {
  if (!isAbsolute(repo) || !isAbsolute(out)) throw new TypeError('repo and out must be absolute paths');
  if (!Array.isArray(stands) || stands.length === 0) throw new TypeError('stands must be a non-empty array from readWorld(repo)');
  const seen = new Set();
  for (const stand of stands) {
    if (!stand || !safeId(stand.id) || stand.id === 'home' || stand.path !== `/${stand.id}/` || seen.has(stand.id)) {
      throw new TypeError(`invalid public stand identity: ${stand?.id ?? 'unknown'}`);
    }
    seen.add(stand.id);
  }
  // Even an older offline worker serves content-addressed helpers for this exact document.
  mkdirSync(join(out,'assets'), {recursive:true});
  const status = {};
  for (const ext of ['js','css']) {
    const bytes = readFileSync(new URL(`../../public/entry-status.${ext}`,import.meta.url));
    const name = `entry-status-${digest(bytes).slice(0,16)}.${ext}`;
    writeFileSync(join(out,'assets',name),bytes);
    status[ext] = '/__research/assets/'+name;
  }
  const pages = [{id: 'home', path: '/', stand: null}, ...stands.map(stand => ({id: stand.id, path: stand.path, stand}))];
  const templates = new Map(pages.map(page => [page.id, readFileSync(join(out, page.id, 'index.html'), 'utf8')]));
  const sitemapPaths = [];
  for (const page of pages) {
    for (const lang of BONSAI_LOCALES) {
      const html = renderPage(templates.get(page.id), {...page, lang, stands, status});
      if (lang === 'en') {
        writeFileSync(join(out, page.id, 'index.html'), html);
        sitemapPaths.push(page.path);
      }
      const destination = join(out, '_entry', page.id, lang);
      mkdirSync(destination, {recursive: true});
      writeFileSync(join(destination, 'index.html'), html);
      if (lang !== 'en') sitemapPaths.push(canonicalPath(page.path, lang));
    }
  }
  return sitemapPaths;
}
