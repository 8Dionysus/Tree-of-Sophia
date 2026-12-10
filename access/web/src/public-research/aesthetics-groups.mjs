// These are interface labels: the field identifies its four groups of areas only by letters, and a letter says nothing
// to a reader. Each name is one word for what its areas share, short enough to stand in a row over the crown: the
// categories themselves (the beautiful, the sublime, the comic…), the experience in which they are perceived, felt and
// judged, the art that gives them form, and the world beyond art (nature, the everyday, the sacred, ethics, power).
export const AESTHETICS_GROUP_TITLES=Object.freeze({
  A:Object.freeze({ru:'Категории',en:'Categories',es:'Categorías',de:'Kategorien','zh-Hans':'范畴'}),
  B:Object.freeze({ru:'Опыт',en:'Experience',es:'Experiencia',de:'Erfahrung','zh-Hans':'经验'}),
  C:Object.freeze({ru:'Искусство',en:'Art',es:'Arte',de:'Kunst','zh-Hans':'艺术'}),
  D:Object.freeze({ru:'Мир',en:'World',es:'Mundo',de:'Welt','zh-Hans':'世界'}),
});
export const aestheticsGroupTitle=group=>({...(AESTHETICS_GROUP_TITLES[group]??{ru:`Группа ${group}`,en:`Group ${group}`,es:`Grupo ${group}`,de:`Gruppe ${group}`,'zh-Hans':`${group}组`})});
