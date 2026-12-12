// The same repository and accessible name in the interactive views and plain HTML.
// The logo lives on this site. Opening a page never contacts GitHub.
const labels={
  en:'Tree of Sophia on GitHub (opens in a new tab)',
  ru:'Древо Софии на GitHub (в новой вкладке)',
  es:'Árbol de Sofía en GitHub (se abre en una pestaña nueva)',
  de:'Tree of Sophia auf GitHub (öffnet einen neuen Tab)',
  'zh-Hans':'智慧之树的 GitHub 仓库（在新标签页中打开）',
};
export const repositoryIcon='/__research/github.svg';
export function repositoryAttributes(lang) {
  const title=Object.hasOwn(labels,lang)?labels[lang]:labels.en;
  return {href:'https://github.com/8Dionysus/Tree-of-Sophia',target:'_blank',rel:'noopener noreferrer',title,'aria-label':title};
}
export function repositoryLink({menu=false}={}) {
  const a=document.createElement('a'),img=document.createElement('img');
  a.className=menu?'gh-link experience-button':'gh-link';
  img.src=repositoryIcon;img.width=img.height=18;img.alt='';
  a.append(img);
  if(menu)a.append('GitHub');
  return a;
}
export function labelRepository(link,lang) {
  for(const [name,value] of Object.entries(repositoryAttributes(lang)))link.setAttribute(name,value);
}
