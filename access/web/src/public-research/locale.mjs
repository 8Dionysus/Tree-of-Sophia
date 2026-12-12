import {BONSAI_LOCALES,DEFAULT_LOCALE,resolveLocale,copyLocale,initialLocale,translationLanguage,shownLanguages,bonsaiTranslation,loadBonsaiCatalog} from '../../../../bonsai/lib/locales.mjs';

export {DEFAULT_LOCALE,resolveLocale,copyLocale,initialLocale,translationLanguage,shownLanguages};
export const PUBLIC_LOCALES=BONSAI_LOCALES;
export const LOCALE_NAMES=Object.freeze({en:'English',ru:'Русский',es:'Español',de:'Deutsch','zh-Hans':'简体中文'});
// The site's own catalog of a language comes with the bonsais' one, when a reader first chooses that language.
const sources={
  es:()=>import('./locales/es.json',{with:{type:'json'}}),
  de:()=>import('./locales/de.json',{with:{type:'json'}}),
  'zh-Hans':()=>import('./locales/zh-Hans.json',{with:{type:'json'}}),
};
const catalogs={ru:Object.freeze({'Interface language':'Язык интерфейса'})},loading={};
/** Bring the catalogs of `locale`; the page awaits it before it speaks that language. */
export function loadLocale(locale){
  const language=resolveLocale(locale);
  const own=catalogs[language]||!sources[language]?Promise.resolve():loading[language]??=sources[language]().then(module=>{catalogs[language]=Object.freeze(module.default);},error=>{delete loading[language];throw error;});
  return Promise.all([own,loadBonsaiCatalog(language)]).then(()=>{});
}
const translation=(source,language)=>{const catalog=catalogs[language];return catalog&&Object.hasOwn(catalog,source)?catalog[source]:bonsaiTranslation(source,language);};

/** Only call for authored presentation messages, never raw user/provider text. */
export function localeText(source,locale,values=[],context=null){
  const language=resolveLocale(locale);
  let template=(context?translation(`${context}:${source}`,language):undefined)??translation(source,language);
  // Bibliographic display lines are composed from authored forms. Translate
  // their components after identity construction, retaining the exact locator.
  if(template===undefined&&language!=='ru'&&language!=='en'&&source.includes(' · ')){
    template=source.split(' · ').map(part=>{
      const direct=translation(part,language);if(direct!==undefined)return direct;
      const section=/^(Book|Chapter|Section) (\d+)$/.exec(part);
      return section?localeText(`${section[1]} {0}`,language,[section[2]]):part;
    }).join(' · ');
  }
  template??=source;
  return template.replace(/\{(\d+)\}/g,(match,index)=>index<values.length?String(values[index]):match);
}

// A localized article needs authored wording. The display fallback to English
// is fine in an interface, but it cannot create a translated search result.
export function hasLocaleForm(value,language){
  return Boolean(value?.[language] || (value?.en && translation(value.en,language)!==undefined));
}

/** Localize explicit authored forms without changing their stored representation. */
export function localeValue(value,locale){
  if(typeof value==='string')return value;
  if(!value||typeof value!=='object')return '';
  const language=resolveLocale(locale);
  return value[language]??(value.en?localeText(value.en,language):value.ru)??'';
}

/** A dictionary of static UI labels. Do not pass workspace/source packets here. */
export function localeLabels(record,locale){
  if(typeof record==='string')return localeText(record,locale);
  if(Array.isArray(record))return record.map(value=>localeLabels(value,locale));
  if(record&&typeof record==='object')return Object.fromEntries(Object.entries(record).map(([key,value])=>[key,localeLabels(value,locale)]));
  return record;
}
