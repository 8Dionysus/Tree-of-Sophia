import {touchControls} from '../view-gestures.mjs';
import {preparedFog} from './map-preparation.mjs';
import {copyText,downloadText,shareableUrl} from '../platform/android.mjs';
import {PUBLIC_LOCALES,LOCALE_NAMES,resolveLocale,copyLocale,localeText,localeValue} from './locale.mjs';
import {mountConstructorSky} from '../../constructor/sky.mjs';
import {LENSES, RELATIONS, lensHasStars, makeLensView, shortestPath} from '../../constructor/atlas-view.mjs';
import {yieldToPage} from './prepare.mjs';
import {createConstructorModel} from '../../constructor/model.mjs';
import {INQUIRY_FOUNDATION, LENS_INQUIRY} from '../../constructor/inquiry-foundation.mjs';
import {mountCollectionView} from './collection-view.mjs';
import {upgradePublicGraph} from './graph-transfer.mjs';
import {localizePublicJourney} from './journey-i18n.mjs';
import {displayPublicError,hypothesisTitle,proposalDisplay} from './presentation-i18n.mjs';
import {describeSourceLocator} from './source-address.mjs';
import {personalKind,readPersonalKinds,thoughtThreads} from './personal-kind.mjs';
import {isAuthoredTransition,ladderRung,nodeForm,partName,relationStyle,routeVoices,searchScore,sourceLine,stepWitness} from './space-legibility.mjs';
import {antiquityTimeline,aestheticsTimeline,formatDating,formatYears,stepTimeline,trajectory,zarathustraTimeline} from './space-timeline.mjs';
import {bonsaiFor,depthOf,lensPositions,loadMedia} from './bonsai.mjs';
import {createMediaView,linkGroups} from './media-view.mjs';
import {createTerms,termForms,termMatcher,termNodes} from './term-view.mjs';
import {SYSTEM_NAME,SYSTEM_THEME,THEMES,applyTheme,currentTheme,paint,themeChoice} from './site-theme.mjs';
import {hasIcon,iconElement,iconMarkup} from './space-icons.mjs';
import {VOLUME_REST,proximityVolume,spaceVolume,timeVolume} from './space-volumes.mjs';
import {bookSpiral,colonnade,imageDome,meaningTiers,tensionScales} from './space-gatherings.mjs';
import {citationId,citedPlaces} from './research-index.mjs';
import {readChronology} from '../../../../bonsai/lib/chronology.mjs';
import {readPlaces} from '../../../../bonsai/lib/places.mjs';
import {clipLinesRight,planeOfPlaces} from './space-geography.mjs';
import {AREA_TITLES,SCHOOL_ERA,TREE_LABEL_FROM,antiquityTree,treeVia} from './space-tree.mjs';
import {aestheticsTree,aestheticsSourceGroups} from './aesthetics-tree.mjs';
import {populationTree} from './population-tree.mjs';
import {populationEyebrow,populationKindWord,populationSignKind,renderPopulationCard} from './population-card.mjs';
import {populationTimeline} from './population-time.mjs';
import {PART_TITLES,zarathustraTree} from './space-tree-zarathustra.mjs';
import {aestheticsBook,antiquityBook,populationBook,zarathustraBook} from './reference-outline.mjs';
import {createReferenceBook} from './reference-book.mjs';
import {articleBody} from './reference-articles.mjs';
import zarathustraWitnesses from '../../../../bonsai/zarathustra/witnesses.json' with {type:'json'};
import {proximityCriteria,proximityLayout} from './space-proximity.mjs';
import {datingKind,measureAntiquity,measureZarathustra} from './space-measure.mjs';
import {keyLabel} from './control-prefs.mjs';
import {nearCount,nearLevel} from './near-reading.mjs';
import {depthLayout} from './space-depth.mjs';
import {aspectLayout} from './space-aspect.mjs';
import {mountHints,setHint} from './space-hints.mjs';
import {mountContextActions} from './context-actions.mjs';
import {layBench} from './space-bench.mjs';
import {createBench} from './bench/index.mjs';
import {sameSelection} from './bench/model.mjs';
import {signElement,starKind,starGlyph} from './space-glyphs.mjs';
import {controlsDismissed,controlsShouldOpen,mountControls} from './space-controls.mjs';
import {besidePosition,disputes,ownTitle,readingsAround,restsOn,routeStars,routeWithRecords,threadsIntoDark,pathThrough} from './space-play.mjs';
import {chapterName,citesOf,createFragments} from './fragments.mjs';
import {passageAddress,wordsOf} from './bench/place.mjs';
import {createStandOrigin} from './word-origin-menu.mjs';
import {coreContext} from './core-projection.mjs';
import {appendReading,distinctPlaces,readingWord} from './link-reading.mjs';
import {batchOfRow} from './population-library.mjs';
import {createCoreView} from './core-view.mjs';
import '../../constructor/style.css';
import './public-space.css';
import './space-icons.css';
import {lensMembers,lensPointer} from './lens-preview.mjs';

const el=(tag,cls='',value)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=value;return node;};
const button=(value,cls='')=>{const node=el('button',cls,value);node.type='button';return node;};
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const translations={
  ru:{space:'Пространство исследования',profiles:'Профили',kickerZarathustra:'ЗАРАТУСТРА · ПУБЛИЧНЫЕ ИЗДАНИЯ',kickerAntiquity:'АНТИЧНЫЙ МИР · ПУБЛИЧНЫЕ ИЗДАНИЯ',search:'Искать тексты, понятия и вопросы…',lenses:'ЛИНЗЫ',tree:'Древо',read:'Читать',library:'Библиотека',routes:'Маршруты',grow:'Вырастить ветвь',research:'Моё исследование',new:'Новая мысль',connect:'Связать мысли',compare:'Сравнить',fit:'Вписать всё',undo:'Отменить',redo:'Вернуть',fullscreen:'На весь экран',filter:'Связи',all:'Все связи',sources:'Источники',readings:'Прочтения',question:'Вопрос исследования',searchResults:'Найдено',emptySearch:'Совпадений нет.',select:'Выберите звезду или линию, чтобы открыть её основание и точный источник.',selected:'Выбрано',kind:'Тип',posture:'Статус',demo:'Предложенное прочтение для исследования · не канон',personal:'Личная гипотеза · сохранена в общем исследовании',sourceExact:'Точная версия и место доступны в публичном чтении.',sourceWork:'Публичная запись произведения; точный фрагмент не закреплён.',sourceMissing:'Для этой ссылки полный текст здесь не представлен.',openExact:'Открыть точное место',openWork:'Открыть произведение',sourceRefs:'Указатели на источник',body:'Прочтение',questionLabel:'Вопрос',connections:'Связи',related:'Перейти к узлу',relation:'Тип связи',edgeBody:'Обоснование связи',readRoute:'Начать чтение',routeStart:'Маршрут исследования',routeNext:'Следующий шаг',routePrevious:'Предыдущий шаг',step:'Шаг',noRoutes:'Для этого профиля ещё нет маршрутов.',growTitle:'Ветви исследования',growIntro:'Добавьте подготовленную линию в личное пространство или начните собственную.',createBranch:'Создать свою мысль',save:'Сохранить',cancel:'Отмена',title:'Название',text:'Текст мысли',newNode:'Новая мысль',newEdge:'Связать две мысли',chooseFirst:'Выберите первую звезду, затем вторую.',chooseSecond:'Теперь выберите вторую звезду.',edgeLabel:'Коротко объясните, что связывает мысли',chooseRelation:'Вид связи',connected:'Связь добавлена.',saved:'Сохранено в личном исследовании и графе.',saveError:'Не удалось сохранить мысль в общем исследовании.',comparePick:'Выберите две звезды для сопоставления.',comparison:'Сопоставление',start:'Открыть',empty:'В этом пространстве пока нет узлов.',countNodes:'узлов',countEdges:'связей',record:'Записано в этом браузере',close:'Закрыть',linkOnly:'Только библиографическая ссылка',resetRoute:'Закрыть маршрут',imagine:'Линза задаёт способ чтения; она не меняет исходное Древо.',unavailable:'Источник не удалось открыть.',export:'Экспорт пространства',import:'Импорт пространства',source:'Источник',work:'Произведение',part:'Часть',fragment:'Фрагмент',chapter:'Глава',concept:'Понятие',interpretation:'Прочтение',question:'Вопрос',note:'Заметка',dossier:'Досье',figure:'Мыслитель',tradition:'Традиция',symbol:'Образ'},
  en:{space:'Research space',profiles:'Profiles',kickerZarathustra:'ZARATHUSTRA · PUBLIC EDITIONS',kickerAntiquity:'ANCIENT WORLDS · PUBLIC EDITIONS',search:'Search texts, concepts and questions…',lenses:'LENSES',tree:'The tree',read:'Read',library:'Library',routes:'Routes',grow:'Grow a branch',research:'My research',new:'New thought',connect:'Connect thoughts',compare:'Compare',fit:'Fit all',undo:'Undo',redo:'Redo',fullscreen:'Fullscreen',filter:'Relations',all:'All relations',sources:'Sources',readings:'Readings',question:'Research question',searchResults:'Results',emptySearch:'No matches.',select:'Select a star or line to open its reading and source.',selected:'Selected',kind:'Type',posture:'Status',demo:'Proposed reading for exploration · not canon',personal:'Personal hypothesis · saved in shared research',sourceExact:'The exact version and place are available in the public reader.',sourceWork:'Public work record; no exact passage is bound.',sourceMissing:'Full text for this reference is not supplied here.',openExact:'Open exact passage',openWork:'Open work',sourceRefs:'Source references',body:'Reading',questionLabel:'Question',connections:'Connections',related:'Open node',relation:'Relation type',edgeBody:'Why these thoughts are connected',readRoute:'Start reading',routeStart:'Research paths',routeNext:'Next step',routePrevious:'Previous step',step:'Step',noRoutes:'No routes are available for this profile yet.',growTitle:'Research branches',growIntro:'Add a prepared line to your space or begin your own.',createBranch:'Create your own thought',save:'Save',cancel:'Cancel',title:'Title',text:'Thought',newNode:'New thought',newEdge:'Connect two thoughts',chooseFirst:'Choose the first star, then the second.',chooseSecond:'Now choose the second star.',edgeLabel:'Briefly explain what connects these thoughts',chooseRelation:'Relation type',connected:'Connection added.',saved:'Saved in personal research and the graph.',saveError:'Could not save this thought in shared research.',comparePick:'Choose two stars to compare.',comparison:'Comparison',start:'Open',empty:'This space has no nodes yet.',countNodes:'nodes',countEdges:'relations',record:'Saved in this browser',close:'Close',linkOnly:'Bibliographic link only',resetRoute:'Close route',imagine:'A lens offers a way to read; it does not change the source tree.',unavailable:'The source could not be opened.',export:'Export space',import:'Import space',source:'Source',work:'Work',part:'Part',fragment:'Passage',chapter:'Chapter',concept:'Concept',interpretation:'Interpretation',question:'Question',note:'Note',dossier:'Dossier',figure:'Thinker',tradition:'Tradition',symbol:'Image'},
};
const tr=localeValue;
const termWorks=record=>[...new Set([record?.workId,record?.source?.workId,...citedPlaces(record).map(cite=>cite.w)].filter(Boolean))].join(' ');
// A title's middle dot stays at the end of its line, never at the start of the next.
const keepDots=text=>String(text??'').replace(/ · /g,'\u00a0· ');
const extraTranslations={
  ru:{addToSpace:'Добавить в пространство',removeFromSpace:'Убрать из пространства',removedFromSpace:'Узел убран из пространства. Отмена восстановит его связи; текст остаётся в библиотеке.',previewOnly:'Просмотр материала · пространство не изменено',authorWorks:'Произведения автора',visibleCount:'В текущей выборке',recordScope:'Древо и личные мысли сохранены в этом браузере',routeScope:'Маршрут и шаг сохранены в адресе страницы',lensInquiry:'Как исследовать этот вопрос',lensMethod:'Способ чтения',lensLimit:'Что остаётся вне линзы',argument:'Ход мысли',counterReading:'Другое прочтение',readingQuestion:'Вопрос к этому чтению',bookAnswer:'Ответ книги',theme:'Тема',stepQuestion:'Вопрос, который ход оставляет открытым',experiment:'Попробовать при чтении',perspectives:'Детали чтения',example:'Проверить на примере',relationWarrant:'На чём держится переход',relationLimit:'Предел этого сопоставления',nextRelation:'Следующий переход',routeEnd:'К чему пришли',routeStarting:'С чем начинаем',routeStakes:'Почему это меняет ответ',routeCarry:'Что проверить дальше',practice:'Практика',chooseQuestion:'Выберите вопрос',graphSaveError:'Не удалось сохранить граф в этом браузере. Он пока доступен в открытой вкладке.',steps:'шагов',stepsOne:'шаг',stepsFew:'шага',graphUndo:'Отменить действие в пространстве',graphRedo:'Вернуть действие в пространстве',bibliographicOnly:'Только библиографическое указание',externalBibliographic:'Внешняя библиографическая ссылка · доступ к полному тексту не заявлен',openExternal:'Открыть внешнюю библиографическую ссылку',basedOn:'Основано на',groundsFor:'Основание для',endpointSource:'Источник узла',endpointRelatedSources:'Ссылки связанных предложений',personalGrounds:'Основания личного исследования',personalRelations:'Предложения и связи',personalObjection:'Возражение к предложению',openGround:'Открыть основание',readWithin:'Читать в составе',containedSource:'Текст доступен внутри существующего издания',sourceLoading:'Сведения об источнике…'},
  en:{addToSpace:'Add to space',removeFromSpace:'Remove from space',removedFromSpace:'Node removed from the space. Undo restores its relations; the text remains in the library.',previewOnly:'Material preview · your space has not changed',authorWorks:'Works by this author',visibleCount:'In current selection',recordScope:'Tree and personal thoughts saved in this browser',routeScope:'Route and step are kept in the page address',lensInquiry:'How to investigate this question',lensMethod:'A way of reading',lensLimit:'What the lens leaves outside',argument:'The argument',counterReading:'Another reading',readingQuestion:'A question for this reading',bookAnswer:'The book’s answer',theme:'Theme',stepQuestion:'The question this move leaves open',experiment:'Try while reading',perspectives:'Details to follow',example:'Try an example',relationWarrant:'What grounds this transition',relationLimit:'Limits of this comparison',nextRelation:'The next transition',routeEnd:'What we have reached',routeStarting:'Where we begin',routeStakes:'Why this changes the answer',routeCarry:'What to examine next',practice:'Practice',chooseQuestion:'Choose a question',graphSaveError:'Could not save the graph in this browser. It remains available in this tab.',steps:'steps',stepsOne:'step',stepsFew:'steps',graphUndo:'Undo a space action',graphRedo:'Redo a space action',bibliographicOnly:'Bibliographic reference only',externalBibliographic:'External bibliographic link · full-text access is not asserted',openExternal:'Open external bibliographic link',basedOn:'Based on',groundsFor:'Grounds',endpointSource:'Source of the endpoint',endpointRelatedSources:'Sources from related proposals',personalGrounds:'Grounds of this personal inquiry',personalRelations:'Proposals and relations',personalObjection:'Objection to proposal',openGround:'Open ground',readWithin:'Read within',containedSource:'This text is available within an existing edition',sourceLoading:'Source details…'},
};
Object.assign(extraTranslations.ru,{moreLenses:'Ещё',moreLensesLabel:'Ещё линзы',moreActions:'Ещё действия',zoomIn:'Увеличить Древо',zoomOut:'Уменьшить Древо',mapSearch:'Искать в пространстве…',mapSearchShort:'Поиск',mapSearchHint:'Поиск по названиям и описаниям пространства; полный текст ищите в Чтении.',personal:'Личная запись',personalUnknown:'Вид записи не указан',pendingProposal:'Личное предложение · ожидает проверки · не канон',growEmpty:'Создайте собственную мысль в этом пространстве.',routeQuestion:'Вопрос маршрута',generalQuestion:'Общий вопрос',lensQuestion:'Вопрос этого взгляда',modeCancel:'Отменить выбор',modeFirst:'Выберите первую звезду',modeSecond:'Выберите вторую звезду',modeCompare:'Сопоставление',modeConnect:'Связь',stepName:'Шаг',voice:'Голос'});
Object.assign(extraTranslations.en,{moreLenses:'More',moreLensesLabel:'More lenses',moreActions:'More actions',zoomIn:'Zoom in on the tree',zoomOut:'Zoom out on the tree',mapSearch:'Search this space…',mapSearchShort:'Search',mapSearchHint:'Searches space titles and descriptions; search full text in the reader.',personal:'Personal record',personalUnknown:'Record type not specified',pendingProposal:'Personal proposal · pending review · not canon',growEmpty:'Create your own thought in this space.',routeQuestion:'Route question',generalQuestion:'General question',lensQuestion:'Question for this view',modeCancel:'Cancel selection',modeFirst:'Choose the first star',modeSecond:'Choose the second star',modeCompare:'Compare',modeConnect:'Connect',stepName:'Step',voice:'Voice'});
Object.assign(extraTranslations.ru,{excerpt:'Выдержка',proposalGrounds:'Основания этого предложения',manualOrigin:'Ручной ввод',agentOrigin:'Ответ внешнего агента',personalOrigin:'Личное предложение',pending:'Ожидает проверки',notCanon:'Не канон',postureShort:'Прочтения · не канон'});
Object.assign(extraTranslations.ru,{turn:'Повернуть пространство',turnRest:'Вернуть пространство к исходному повороту',turnRestNote:'Нажатие возвращает исходный поворот',controls:'Управление',transition:'Переход',branch:'Ветвь',journey:'Маршрут',chooseBranch:'Выберите ветвь или маршрут',walkBranch:'Пройти ветвь',openSection:'Открыть раздел издания',sectionSource:'Открывается раздел издания, где стоит это место; точная фраза не размечена.',moveOne:'ход',moveFew:'хода',moveMany:'ходов'});
Object.assign(extraTranslations.en,{turn:'Turn the space',turnRest:'Bring the space back to its resting turn',turnRestNote:'Pressing it brings back the resting turn',controls:'Controls',transition:'Link',branch:'Branch',journey:'Route',chooseBranch:'Choose a branch or a route',walkBranch:'Walk this branch',openSection:'Open the edition section',sectionSource:'Opens the edition section that contains this passage; the exact sentence is not marked.',moveOne:'move',moveFew:'moves',moveMany:'moves'});
Object.assign(extraTranslations.ru,{dating_medium:'опора — обзор исследований',dating_low:'опора — источник без ссылок на исследования',lifeLine:'Годы автора',journeys:'Маршруты чтения',researchActions:'Исследование',orientation:'Где вы в Древе',mapTools:'Управление картой',openColumn:'Панель',collapseColumn:'Свернуть панель',toOverview:'Ко всему пространству',backToRoute:'назад к маршруту',onMap:'На карте',selectedLink:'Выбрана связь',lensWord:'линза',statusTitle:'Статус',formSource:'Источник',formSourceHint:'Произведение, место, автор или традиция — то, на что опираются прочтения',formProposal:'Прочтение',formProposalHint:'Авторское прочтение, понятие, вопрос или ветвь — предложено для исследования, не канон',formPersonal:'Личное',formPersonalHint:'Ваша мысль или связь, сохранённая в этом браузере',
  ladderLabel:'Ступень толкования',ladderHint:'Древо различает источник, его прочтение и сопоставление прочтений; каждая ступень возвращается к источнику.',rung_source:'Источник',rung_reading:'Прочтение',rung_comparison:'Сопоставление',rungPersonal:'Личная запись',ownPlaceholder:'Как вы это читаете? Одной строкой',ownWrite:'Записать',ownMine:'Ваше прочтение',ownAround:'Прочтения рядом',ownNearest:'Ближе всего к вашему',ownNone:'Ни к одному',ownRestsOn:'Опирается на',ownDisputed:'С этим спорит',ownWritten:'Ваше прочтение встало в пространство',threadNote:'ещё не в пространстве',threadAdded:'Звезда вошла в пространство',
  basisContains:'Структура: часть и целое.',basisGround:'Прочтение опирается на это место источника.',basisEditorial:'Редакторское сопоставление двух прочтений · предложено, не канон · не утверждает исторического влияния.',basisProposed:'Связь предложена для исследования · не канон · сходство не означает влияния.',basisPersonal:'Личная связь из вашего исследования.'});
Object.assign(extraTranslations.en,{dating_medium:'rests on a summary of scholarship',dating_low:'rests on a source that cites no study',lifeLine:'Author’s years',journeys:'Reading routes',researchActions:'Research',orientation:'Where you are in the tree',mapTools:'Map controls',openColumn:'Panel',collapseColumn:'Collapse panel',toOverview:'To the whole space',backToRoute:'back to the route',onMap:'On the map',selectedLink:'Selected link',lensWord:'lens',statusTitle:'Status',formSource:'Source',formSourceHint:'A work, passage, author or tradition: what readings rest on',formProposal:'Reading',formProposalHint:'An authored reading, concept, question or branch: proposed for inquiry, not canon',formPersonal:'Personal',formPersonalHint:'Your own thought or link, saved in this browser',
  ladderLabel:'Step of interpretation',ladderHint:'The tree tells a source, its reading and a comparison of readings apart; each step returns to the source.',rung_source:'Source',rung_reading:'Reading',rung_comparison:'Comparison',rungPersonal:'Personal record',ownPlaceholder:'How do you read it? One line',ownWrite:'Write it down',ownMine:'Your reading',ownAround:'Readings nearby',ownNearest:'Nearest to yours',ownNone:'None of them',ownRestsOn:'Rests on',ownDisputed:'Disputed by',ownWritten:'Your reading has taken its place in the space',threadNote:'not yet in the space',threadAdded:'The star has entered the space',
  basisContains:'Structure: a part and its whole.',basisGround:'The reading rests on this place in the source.',basisEditorial:'An editorial comparison of two readings · proposed, not canon · not a claim of historical influence.',basisProposed:'A relation proposed for inquiry · not canon · similarity is not influence.',basisPersonal:'A personal link from your research.'});
Object.assign(extraTranslations.ru,{modernSpelling:'в современной орфографии',groundOpen:'Открыть место целиком',groundClose:'Свернуть место',routeOne:'путь',routeFew:'пути',routeMany:'путей',fragmentOriginal:'Оригинал',fragmentTranslation:'Перевод',fragmentWhole:'Читать в целом произведении',refBook:'Книга {n}',refChapter:'Глава {n}',refSection:'Раздел {n}',refFragment:'Фрагмент {n}',refLines:'Строки от {n}',refArrian:'Предисловие Арриана',fragmentQuoted:'Откуда взята цитата',fragmentBook:'Об издании книги',fragmentEdition:'Открыть в читателе',fragmentOmitted:'В этом издании перевода места нет',fragmentUnavailable:'Текст этого места сейчас недоступен',parallelPrevious:'Предыдущая глава',parallelNext:'Следующая глава'});
Object.assign(extraTranslations.en,{modernSpelling:'in modern spelling',groundOpen:'Open the whole passage',groundClose:'Fold the passage',routeOne:'route',routeMany:'routes',fragmentOriginal:'Original',fragmentTranslation:'Translation',fragmentWhole:'Read in the whole work',refBook:'Book {n}',refChapter:'Chapter {n}',refSection:'Section {n}',refFragment:'Fragment {n}',refLines:'Lines from {n}',refArrian:'Arrian’s preface',fragmentQuoted:'Where the quotation is taken from',fragmentBook:'About the book’s edition',fragmentEdition:'Open in the reader',fragmentOmitted:'This edition of the translation lacks the place',fragmentUnavailable:'The text of this place is unavailable now',parallelPrevious:'Previous chapter',parallelNext:'Next chapter'});
extraTranslations.ru.fragmentTranslationUnavailable='Перевод этого места на выбранный язык пока недоступен.';
extraTranslations.en.fragmentTranslationUnavailable='The translation of this passage into the selected language is not available yet.';
extraTranslations.ru.fragmentTranslationUnavailableMany='Перевод этих мест на выбранный язык пока недоступен.';
extraTranslations.en.fragmentTranslationUnavailableMany='The translation of these passages into the selected language is not available yet.';
Object.assign(extraTranslations.en,{excerpt:'Excerpt',proposalGrounds:'Grounds of this proposal',manualOrigin:'Manual entry',agentOrigin:'External agent response',personalOrigin:'Personal proposal',pending:'Pending review',notCanon:'Not canon',postureShort:'Readings · not canon'});
// The measuring lenses and the measure panel speak in few words; the map shows the rest.
Object.assign(extraTranslations.ru,{"traceTitle": "Понятие во времени", "traceLink": "след понятия", "traceLabel": "Понятие", "nearTitle": "Близость по", "nearIsCenter": "центр", "nearClosest": "ближе всех", "nearFrom": "от", "nearNotMeasured": "не измеряется", "nearSharedConcepts": "общих понятий", "nearSharedGrounds": "общих оснований", "dateUnknown": "дата неизвестна", "duringLifeShort": "в пределах жизни автора", "duringActivityShort": "в годы деятельности автора", "placeUnknown": "место не установлено", "placeActivityShort": "здесь жил автор", "certainty_exact": "точно", "certainty_approximate": "приблизительно", "certainty_uncertain": "под вопросом", "certainty_unknown": "неизвестно", "certainty_none": "без датировки", "measureKind_date-assertion": "своя дата", "measureKind_interval-assertion": "свой интервал", "measureKind_relative-phase": "внутри периода", "measureKind_relative-life": "в пределах жизни автора", "measureKind_relative-activity": "в годы деятельности автора", "measureKind_relative-order": "относительно другого события", "measureKind_unknown-date": "дата неизвестна", "measureKind_none": "без датировки", "footing_high": "исследование", "footing_medium": "обзор исследований", "footing_low": "без ссылок на исследования", "placeBasis_composition": "место написания", "placeBasis_event": "место события", "placeBasis_activity": "место жизни автора", "placeBasis_unknown": "не установлено", "measureAction": "Мера и полнота", "measureDating": "Датировки", "measureCertainty": "Точность", "measureFooting": "Опора", "measurePlaces": "Места", "measureEras": "Эпохи", "measureConcepts": "Понятия", "measureBranches": "Ветви во времени", "measureLifeOnly": "Без собственной датировки", "measurePlaceless": "Без места", "measureGrounding": "Опора звёзд", "measureInBook": "главы книги", "measureOutside": "другие тексты", "measureChapters": "Главы", "measureOutsideTexts": "Тексты вне книги", "measureRoutes": "Маршруты по книге"});
Object.assign(extraTranslations.en,{"traceTitle": "A concept through time", "traceLink": "concept trace", "traceLabel": "Concept", "nearTitle": "Proximity by", "nearIsCenter": "centre", "nearClosest": "nearest", "nearFrom": "from", "nearNotMeasured": "not measured", "nearSharedConcepts": "shared concepts", "nearSharedGrounds": "shared grounds", "dateUnknown": "date unknown", "duringLifeShort": "within the author’s life", "duringActivityShort": "within the author’s years of activity", "placeUnknown": "place unknown", "placeActivityShort": "where the author lived", "certainty_exact": "exact", "certainty_approximate": "approximate", "certainty_uncertain": "uncertain", "certainty_unknown": "unknown", "certainty_none": "no dating", "measureKind_date-assertion": "a date of its own", "measureKind_interval-assertion": "an interval of its own", "measureKind_relative-phase": "within a phase", "measureKind_relative-life": "within the author’s life", "measureKind_relative-activity": "within the author’s years of activity", "measureKind_relative-order": "relative to another event", "measureKind_unknown-date": "date unknown", "measureKind_none": "no dating", "footing_high": "a study", "footing_medium": "a summary of scholarship", "footing_low": "no study cited", "placeBasis_composition": "place of writing", "placeBasis_event": "place of the event", "placeBasis_activity": "where the author lived", "placeBasis_unknown": "unknown", "measureAction": "Measure and completeness", "measureDating": "Datings", "measureCertainty": "Precision", "measureFooting": "Grounds", "measurePlaces": "Places", "measureEras": "Eras", "measureConcepts": "Concepts", "measureBranches": "Branches in time", "measureLifeOnly": "No dating of their own", "measurePlaceless": "No place", "measureGrounding": "What the stars rest on", "measureInBook": "chapters of the book", "measureOutside": "other texts", "measureChapters": "Chapters", "measureOutsideTexts": "Texts outside the book", "measureRoutes": "Routes through the book"});
Object.assign(extraTranslations.ru,{nearEarlier:"раньше",nearLater:"позже",gatherText:"текст",gatherReadings:"прочтения",gatherConcepts:"понятия",gatherQuestions:"вопросы"});Object.assign(extraTranslations.en,{nearEarlier:"earlier",nearLater:"later",gatherText:"text",gatherReadings:"readings",gatherConcepts:"concepts",gatherQuestions:"questions"});
const materialMap=library=>new Map((library?.nodes??[]).map(item=>[item.id,item]));
const graphIdForMaterial=id=>`material:${id}`;
// The workbench's sign: a bench with something laid on it.
const BENCH_ADD_ICON='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12.5h18M6 12.5V19M18 12.5V19M8.5 9.5h7M12 5.5v7"/></svg>';
const sourceKey=binding=>binding?[binding.documentId,binding.versionId,binding.unitId].join('\u0000'):'';
const copyPosition=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite)?value:null;

// The host contains both the map and the shared header, including search and language controls.
// The workbench: the card of a star or a link over the whole space, its columns the steps of interpretation.
Object.assign(extraTranslations.ru,{fragmentBench:'На верстак',fragmentBenched:'На верстаке',bench:'Верстак',openBench:'Развернуть карточку на весь экран',closeBench:'Свернуть карточку обратно к небу',myWork:'Моя работа',workHelp:'Заметка, тезис или возражение к этому предмету',continueResearch:'Продолжить исследование',benchSource:'Источник — слова самого текста.',benchReading:'Прочтение — то, что Древо видит в источнике.',benchComparison:'Сопоставление — встреча этого прочтения с другими.',benchLink:'Сопоставление — то, что связывает два предмета.'});
Object.assign(extraTranslations.en,{fragmentBench:'To the workbench',fragmentBenched:'On the workbench',bench:'Workbench',openBench:'Expand the card over the whole screen',closeBench:'Fold the card back beside the sky',myWork:'My work',workHelp:'A note, thesis or objection about this subject',continueResearch:'Continue research',benchSource:'The source: the words of the text itself.',benchReading:'The reading: what the tree sees in the source.',benchComparison:'The comparison: this reading meeting others.',benchLink:'The comparison: what joins the two subjects.'});
// The kinds of stars every bonsai shares, the ways along a branch, the reader's trail and the quotation taken away.
Object.assign(extraTranslations.ru,{kind_era:'Эпоха',kind_branch:'Ветвь',kind_path:'Путь',kind_step:'Ход',kind_author:'Мыслитель',kind_figure:'Фигура',kind_translator:'Переводчик',kind_school:'Традиция',kind_work:'Произведение',kind_version:'Издание',kind_chapter:'Глава',kind_passage:'Фрагмент',kind_concept:'Понятие',kind_term:'Термин',kind_image:'Образ',kind_question:'Вопрос',kind_personal:'Личная запись',previousMove:'Предыдущий ход',nextMove:'Следующий ход',trail:'След исследования',trailBack:'Назад по следу',trailForward:'Вперёд по следу',trailBackWord:'Назад',trailForwardWord:'Вперёд',benchWord:'Верстак',benchFoldWord:'Свернуть',fragmentCopy:'Копировать цитату',fragmentCopied:'Скопировано'});
Object.assign(extraTranslations.en,{kind_era:'Era',kind_branch:'Branch',kind_path:'Path',kind_step:'Move',kind_author:'Thinker',kind_figure:'Figure',kind_translator:'Translator',kind_school:'Tradition',kind_work:'Work',kind_version:'Edition',kind_chapter:'Chapter',kind_passage:'Passage',kind_concept:'Concept',kind_term:'Term',kind_image:'Image',kind_question:'Question',kind_personal:'Personal record',previousMove:'Previous move',nextMove:'Next move',trail:'Research trail',trailBack:'Back along the trail',trailForward:'Forward along the trail',trailBackWord:'Back',trailForwardWord:'Forward',benchWord:'Workbench',benchFoldWord:'Fold',fragmentCopy:'Copy quotation',fragmentCopied:'Copied'});
// The images on a card: what each is for, and the words of its caption and viewer.
Object.assign(extraTranslations.ru,{'media_author-portrait':'Портрет автора','media_book-response':'Отклик на книгу',media_motif:'Совпадение мотива',mediaPublicDomain:'Общественное достояние',mediaCommonsPublicDomain:'Общественное достояние · Wikimedia Commons',mediaOpenAccess:'Открытый доступ','media_era-material':'Материал эпохи','media_object-of-analysis':'Предмет анализа',media_comparison:'Для сравнения',mediaOpen:'Открыть изображение во всех подробностях',mediaInscribed:'Надпись на предмете',mediaSeries:'Серия',mediaSize:'{0} × {1} мм',mediaMissing:'Изображение не загрузилось с сервиса держателя.',mediaZoomIn:'Приблизить',mediaZoomOut:'Отдалить',mediaWhole:'Показать целиком'});
// The keyboard's way through the sky (F2) and the actions a star's hint names (A6).
// Listening to the original in the chapter window (H2).
Object.assign(extraTranslations.ru,{agentReplay:'Проигрывается работа',agentsHere:'Сейчас здесь работают агенты',agentsBoard:'Доска «Агенты»',agentRoute:'Маршрут предложен агентом',trialLens:'Пробная линза агента',trialLensOff:'Снять',nearReading:'Чтение вблизи',nearSentence:'место, на котором стоит звезда',nearPlaces:'её места',voiceListen:'Слушать оригинал',voicePause:'Пауза',voiceResume:'Продолжить чтение',voiceRate:'Скорость чтения',voiceSynthetic:'Синтезированный голос',voiceSentence:'Предложение {0} из {1}',voiceSilent:'немецкого голоса в этом браузере нет: свет идёт в темпе чтения'});
Object.assign(extraTranslations.en,{agentReplay:'Replaying the work of',agentsHere:'Agents at work here now',agentsBoard:'The board “Agents”',agentRoute:'A route an agent proposed',trialLens:'An agent\'s trial lens',trialLensOff:'Take off',nearReading:'Reading up close',nearSentence:'the place the star rests on',nearPlaces:'its places',voiceListen:'Listen to the original',voicePause:'Pause',voiceResume:'Resume reading',voiceRate:'Pace of reading',voiceSynthetic:'Synthetic voice',voiceSentence:'Sentence {0} of {1}',voiceSilent:'this browser has no German voice: the light moves at the pace of reading'});
Object.assign(extraTranslations.ru,{ownSkyOn:'Моё небо: открытое в познании выделено',ownSkyOff:'Моё небо скрыто',compareWith:'Сравнить с другой звездой',connectWith:'Связать с другой мыслью',hintCard:'карточка',hintActions:'все действия',hintLinks:'связи звезды',hintClick:'Щелчок',noLinksHere:'У этой звезды на карте нет связей',walkLink:'Связь {0} из {1}'});
Object.assign(extraTranslations.en,{ownSkyOn:'My sky: what learning opened stands out',ownSkyOff:'My sky is hidden',compareWith:'Compare with another star',connectWith:'Link with another thought',hintCard:'card',hintActions:'every action',hintLinks:'links of the star',hintClick:'Click',noLinksHere:'This star has no links on the map',walkLink:'Link {0} of {1}'});
Object.assign(extraTranslations.en,{'media_author-portrait':'Portrait of the author','media_book-response':'A response to the book',media_motif:'A shared motif',mediaPublicDomain:'Public domain',mediaCommonsPublicDomain:'Public domain · Wikimedia Commons',mediaOpenAccess:'Open access','media_era-material':'Material of the era','media_object-of-analysis':'Object of analysis',media_comparison:'For comparison',mediaOpen:'Open the image in full detail',mediaInscribed:'Inscribed on the object',mediaSeries:'Series',mediaSize:'{0} × {1} mm',mediaMissing:'The image did not load from the holder’s service.',mediaZoomIn:'Zoom in',mediaZoomOut:'Zoom out',mediaWhole:'Show whole'});
extraTranslations.ru.cosmos='Рассмотреть Вселенную';
extraTranslations.en.cosmos='Explore the universe';
export function toggleResearchFullscreen(host,doc=document){
  if(doc.fullscreenElement)return doc.exitFullscreen().catch(()=>{});
  return host.requestFullscreen?.().catch(()=>{});
}

/** A public adapter over the existing constructor scene and its Rust graph owner. */
export async function mountPublicResearchSpace({host,header,profile,locale=()=> 'ru',library,bindings=new Map(),documentBindings=new Map(),groundTargets=()=>[],routeGroundTargets=()=>null,graphPredecessors=[],api,workspace,shelf,question,addToQuestion,saveState,status,personalOwnerRoot,agentOwnerRoot,journeys=[],index=null,controlPrefs=null}={}){
  if(!host||!library||!api)throw new TypeError('The public space needs a host, library, and reader API.');
  // Antiquity calls its authored routes branches, as the earlier tree did.
  const profileWords={antiquity:{ru:{routes:'Ветви',stepName:'Ход',backToRoute:'назад к ветви',routeNext:'Следующий ход',routePrevious:'Предыдущий ход'},en:{routes:'Branches',stepName:'Move',backToRoute:'back to the branch',routeNext:'Next move',routePrevious:'Previous move'}}}[profile]??{};
  const t=key=>{const lang=copyLocale(locale);return localeText(profileWords[lang]?.[key]??extraTranslations[lang][key]??translations[lang][key]??key,locale);};
  const quote=text=>{const language=resolveLocale(locale);return language==='de'?`„${text}“`:['ru','es'].includes(language)?`«${text}»`:`“${text}”`;};
  const openPublicAddress=address=>api.open(Object.fromEntries(Object.entries(address).filter(([key])=>['documentId','versionId','unitId','revision','reference'].includes(key))));
  // The work's own text in place of a retelling: cited places, opened in the whole work.
  const fragments=createFragments({profile,locale,cardPassage,t:key=>t(key),provider:api.provider,openAddress:openPublicAddress,hint:(element,text)=>setHint(element,text),onError:()=>notify(t('unavailable')),host:()=>shell,decorate:node=>terms.mark(node)});
  // A word of the book selected in a quotation or the parallel reading offers its origin.
  const standOrigin=profile==='zarathustra'?createStandOrigin({root:document.body,locale,renderings:bonsaiFor(profile)?.renderings,terms:bonsaiFor(profile)?.terms,fragment:cite=>fragments.fragment(cite),
    openPlace:place=>void fragments.showChapter(place.chapter,place.language==='de'?{w:'also-sprach-zarathustra',c:place.chapter,u:[place.unitId,place.unitId],s:place.start,e:place.end}:null).catch(()=>notify(t('unavailable')))}):null;
  // The reader offers the same renderings for a word its layer reads.
  api.reader?.setSelectionActions?.(standOrigin?.readerActions??[]);
  const materials=materialMap(library),atlas=library.atlas??{},routes=library.space?.routes??atlas.routes??[];
  const mediaView=createMediaView({t,locale,hint:(element,text)=>setHint(element,text)});
  const materialTitle=id=>materials.get(id)?.title;
  const core=library.space?.core,coreView=core?createCoreView({core,materialTitle,renderings:bonsaiFor(profile)?.renderings,locale,fragments,signOf:materialId=>signOf(previewMaterials.get(materialId)),hint:(element,text)=>setHint(element,text),onNode:id=>previewMaterial(id),onRelation:id=>selectEdge(drawnRelation(id)),onAction:detail=>coreAction(detail),onRoute:id=>{const item=routeItems().find(item=>item.id===id);if(item)startRoute(item);}}):null;
  // The book reads the same core: its own words lead and the book's places stand beside them.
  const coreBook=core?createCoreView({core,materialTitle,renderings:bonsaiFor(profile)?.renderings,locale,fragments,signOf:materialId=>signOf(previewMaterials.get(materialId)),hint:(element,text)=>setHint(element,text),onNode:id=>openInBook(index?.resolveId?.(id)??id),onRelation:id=>openInBook(id),onAction:detail=>shell.dispatchEvent(new CustomEvent('public-research-action',{bubbles:true,detail})),onRoute:id=>openInBook(String(id).replace(/^core:/,'')),book:true}):null;
  const collectionMaterials=new Map((library.space?.collection??[]).map(item=>[item.materialId??item.id,{...item,id:item.materialId??item.id,kind:({author:'figure',school:'tradition'})[item.kind]??item.kind}]));
  const previewMaterials=new Map([...collectionMaterials,...materials]);
  const entryByLegacyId=new Map([...previewMaterials.values()].map(item=>[item.legacyId??item.id,item]));
  // Authors and works by their collection ids, for the witness line of a move.
  const collectionByLegacyId=new Map((library.space?.collection??[]).map(item=>[item.legacyId??item.id,item]));
  // The shared library's entries from another stand come after this stand's first view; the library and the search
  // take them in when they arrive, and the library waits for them when it is opened first.
  const moreCollection=typeof library.space?.loadCollection==='function'?library.space.loadCollection:null;
  let collectionReady=!moreCollection,collectionLoad;
  function absorbCollection(){
    for(const [id,value]of bindings instanceof Map?bindings:Object.entries(bindings??{}))if(!sourceMap.has(id))sourceMap.set(id,value);
    for(const [id,value]of documentBindings instanceof Map?documentBindings:Object.entries(documentBindings??{}))if(!workMap.has(id))workMap.set(id,value);
    for(const item of library.space?.collection??[]){
      const id=item.materialId??item.id,legacy=item.legacyId??item.id;
      if(!collectionMaterials.has(id)){const value={...item,id,kind:({author:'figure',school:'tradition'})[item.kind]??item.kind};collectionMaterials.set(id,value);if(!previewMaterials.has(id))previewMaterials.set(id,value);}
      if(!entryByLegacyId.has(legacy))entryByLegacyId.set(legacy,previewMaterials.get(id));
      if(!collectionByLegacyId.has(legacy))collectionByLegacyId.set(legacy,item);
    }
  }
  const loadMoreCollection=()=>collectionLoad??=moreCollection().then(()=>{
    if(destroyed)return;
    absorbCollection();collectionReady=true;
    if(searchValue)renderSearch();
  }).catch(error=>{collectionLoad=null;throw error;});
  // The stand's bonsai: its chronology, places, and how each of its lenses reads.
  const bonsai=bonsaiFor(profile);
  // A term that names a node of the stand is a link to it wherever a card, an article or the book says it.
  const termNode=termNodes({stand:profile,materialIds:core?.materialIds,has:id=>previewMaterials.has(id)});
  // The node's opening line: the first sentence of what it says, or the question it asks when it speaks through its sources.
  const termLead=material=>{const text=String(tr(material?.body,locale())||tr(material?.question,locale())||'').replace(/\s+/g,' ').trim();if(!text)return '';const first=text.match(/^.+?[.!?…](?=\s|$)/u)?.[0]??text;return first.length>240?`${first.slice(0,239).trimEnd()}…`:first;};
  const terms=createTerms({module:bonsai?.terms??null,locale,nodeOf:termNode,
    describe:id=>{const material=previewMaterials.get(id);return material?{kind:partName(profile,material,locale(),{moveIds})||kindName(material.kind),title:keepDots(label(material)),lead:termLead(material)}:null;},
    hrefOf:id=>{const url=new URL(location.href);url.searchParams.set('item',index?.resolveId?.(id)??id);if(index?.revision)url.searchParams.set('revision',index.revision);return url.href;},
    // The node opens where the reader is: in the experience when it holds the page, on the map otherwise; an open book gives way to it.
    openNode:id=>{const book=fragments.reader?.dialog;if(book?.open)book.close();if(shell.dispatchEvent(new CustomEvent('public-research-open',{bubbles:true,cancelable:true,detail:{id}})))openResearch(id);}});
  // The lens "Time" exists where the data dates or orders its material: Antiquity by the years its bonsai gives the writings, Zarathustra by the order of the book.
  const timeline=profile==='aesthetics'?aestheticsTimeline({field:bonsai.field,library,chronology:bonsai.chronology}):profile==='antiquity'?antiquityTimeline({routes,entries:library.space?.collection??[],chronology:bonsai?.chronology}):profile==='zarathustra'?zarathustraTimeline({materials:[...materials.values()],references:atlas.references??{},clusters:atlas.clusters??[],chronology:bonsai?.chronology})
    :profile==='population'&&bonsai?.population?populationTimeline({population:bonsai.population,chronology:bonsai.chronology}):null;
  // What a star's dating and place are about: the writing of its passage or work (Antiquity), of the text it first rests on (Zarathustra).
  const situationOf=materialId=>profile==='aesthetics'?(materials.get(materialId)?.dating??bonsai?.chronology?.compositions?.works?.[materials.get(materialId)?.workId]??materials.get(materialId)?.life??null):profile==='antiquity'?timeline?.timeOf?.(materialId)?.composition??null:bonsai?.chronology?.compositions?.references?.[timeline?.firstGround?.(materialId)]??bonsai?.chronology?.book?.parts?.find(item=>item.part===timeline?.placeOf?.(materialId)?.part)?.writing??null;
  const placesReader=bonsai?.places?readPlaces(bonsai.places):null;
  const placeOf=materialId=>{const situation=situationOf(materialId),own=situation?placesReader?.at(situation):null;return own?{...own,situation}:null;};
  const placeEntryOf=materialId=>{const situation=situationOf(materialId);return situation?placesReader?.entry(situation)??null:null;};
  const starIds=timeline?[...timeline.positions.keys()]:[];
  // The lens "The tree" lays the whole bonsai out: the texts in the roots, words, images and concepts in the trunk, the
  // branches or paths and their questions in the crown. Antiquity's tree grows from its collection, Zarathustra's from its
  // library and core. It is a view; the saved graph keeps its own places.
  const treeLayout=profile==='antiquity'&&bonsai?.collection?antiquityTree({collection:bonsai.collection,chronology:bonsai.chronology,
    materialOf:legacy=>{const id=collectionByLegacyId.get(legacy)?.materialId;return id&&materials.has(id)?id:null;}})
    :profile==='zarathustra'&&library?.space?.core?zarathustraTree({library}):profile==='aesthetics'&&bonsai?.field?aestheticsTree({library,field:bonsai.field,catalog:bonsai.library,chronology:bonsai.chronology})
    :profile==='population'&&bonsai?.population?populationTree({library}):null;
  // The lens "Space" exists where the bonsai places the material; a star without a sourced place stands apart from the map.
  const geography=bonsai?.places?planeOfPlaces({stars:starIds,placeOf,places:bonsai.places.places}):null;
  // The lens "Proximity" measures from one star by one criterion its bonsai names; its direction groups by branch or circle.
  const nearGroups=profile==='aesthetics'?['A','B','C','D'].map(id=>({id,title:{ru:id,en:id}})):profile==='antiquity'?routes.map(item=>({id:item.id,title:item.title})):(atlas.clusters??[]).map(cluster=>({id:cluster.id,title:cluster.title}));
  const nearGroupOf=new Map();
  if(profile==='aesthetics')for(const item of bonsai.field.conceptions){const group=bonsai.field.areas.find(area=>area.id===item.areas[0])?.group;if(group)nearGroupOf.set(`aesthetics:reading:${item.id}`,group);}
  else if(profile==='antiquity')for(const item of routes)for(const step of item.steps??[]){const id=step.nodeId??step.graphNodeId;if(id&&!nearGroupOf.has(id))nearGroupOf.set(id,item.id);}
  else for(const material of materials.values())if(material.cluster)nearGroupOf.set(material.id,material.cluster);
  const starSet=new Set(starIds),nearEdges=[];
  // The proximity lens measures hops over this list; it is filled again in place when the atlas's links change.
  const gatherNearEdges=()=>{nearEdges.length=0;for(const edge of [...(atlas.edges??[]),...(core?.edges??[])])if(starSet.has(edge.from)&&starSet.has(edge.to)&&edge.kind!=='contains')nearEdges.push([edge.from,edge.to]);};
  gatherNearEdges();
  const passageOf=materialId=>collectionByLegacyId.get(String(materialId).replace(/^antiquity:reading:/,''));
  const distances=proximityCriteria({conceptsOf:id=>profile==='aesthetics'?materials.get(id)?.concepts??null:passageOf(id)?.concepts??null,groundsOf:id=>timeline?.groundsOf?.(id)??null,edges:nearEdges,spanOf:id=>timeline?.spanOf?.(id)??null,pointOf:id=>placeOf(id)?.point??null,chapterOf:id=>timeline?.placeOf?.(id)?.chapter??null});
  const criteria=(bonsai?.manifest?.lenses?.proximity?.criteria??[]).filter(item=>distances[item.id]&&(!item.requires||(item.requires==='places'?!!geography:item.requires==='chronology'?timeline?.kind==='years':true)));
  const timeLens=timeline?{id:'time',icon:'◷',title:{ru:'Время',en:'Time'},description:profile==='aesthetics'?{ru:'Годы написания; строки — группы областей',en:'Years of writing; rows are groups of areas'}:profile==='population'?{ru:'Годы жизни или деятельности; строки — регионы',en:'Years of life or activity; rows are regions'}:timeline.kind==='years'?{ru:'Годы написания; строки — ветви',en:'Years of writing; rows are branches'}:{ru:'Порядок книги, от Пролога до четвёртой части; строки — круги карты',en:'The order of the book, from the Prologue to Part Four; rows are the map’s circles'}}:null;
  const spaceLens=geography?{id:'space',icon:'⌖',title:{ru:'Пространство',en:'Space'},description:{ru:'Где написан текст или где жил его автор',en:'Where the text was written, or where its author lived'}}:null;
  const proximityLens=starIds.length&&criteria.length?{id:'proximity',icon:'⊙',title:{ru:'Близость',en:'Proximity'},description:{ru:'Расстояние от выбранной звезды',en:'Distance from the chosen star'}}:null;
  // A lens with no stars of its own in this library is not offered.
  const lenses=[...(Array.isArray(library.space?.lenses)?library.space.lenses:LENSES.filter(item=>lensHasStars(library,item.id))),...(profile==='aesthetics'?[{id:'sources',icon:'⌘',title:{ru:'Источники',en:'Sources'},description:{ru:'От произведения к месту и прочтению',en:'From a work to a passage and its reading'}}]:[]),...[timeLens,spaceLens,proximityLens].filter(Boolean)].map(item=>({...item,positions:lensPositions(profile,item.id)}));
  // A measuring lens lays the stars out itself; the others keep the map's own arrangement.
  // A lens measures where its bonsai has the measure; it stands in volume as the tree does (space-volumes.mjs), but an open
  // branch on the scale of time keeps its own flat order, read top to bottom. A flat lens is a measured one.
  const measuredData=id=>(id==='time'&&!!timeline)||(id==='space'&&!!geography)||(id==='proximity'&&!!proximityLens);
  const volumeLens=id=>measuredData(id)&&!(id==='time'&&(profile==='aesthetics'||profile==='population'||stepView()));
  const measuredLens=id=>measuredData(id)&&!volumeLens(id);
  // The lenses that gather stand in volume as the tree does, each in the form of what it gathers (space-gatherings.mjs).
  const GATHERING=new Set(['sources','meaning','tensions','images']),gatherings=new Map();
  const gatherView=(id=lens)=>!!treeLayout&&GATHERING.has(id)&&!!gatheringNow(id);
  // The tree lays the whole bonsai out in space by its own layout; it turns, and it measures nothing.
  const treeView=()=>lens==='tree'&&!!treeLayout;
  const relationKinds=[...new Set([...(Array.isArray(library.space?.relationKinds)?library.space.relationKinds:Object.keys(RELATIONS)),'relates'])].filter(key=>RELATIONS[key]);
  // Relation words, colours and line patterns: the profile's own vocabulary where it has one.
  const styleOf=key=>relationStyle(profile,key,RELATIONS[key]??{});
  // Atlas edge ids may carry the 'atlas:' prefix once in the library and again in the graph copy.
  const bareEdgeId=id=>String(id??'').replace(/^(?:atlas:)+/,'');
  const atlasEdgeById=new Map([...(atlas.edges??[]),...(core?.edges??[])].map(edge=>[bareEdgeId(edge.id),edge]));
  const atlasEdgeFor=id=>atlasEdgeById.get(bareEdgeId(id));
  const moveIds=new Set(routes.flatMap(item=>(item.steps??[]).map(step=>step.nodeId??step.graphNodeId)).filter(Boolean));
  const relationWord=key=>tr(styleOf(key),locale());
  // One word per kind of path: Antiquity walks branches by moves, every other space walks routes by steps.
  const routeWord=item=>t(profile==='antiquity'&&item?.source==='atlas'?'branch':'journey');
  const routeSize=(item,count)=>profile==='antiquity'&&item?.source==='atlas'?countMoves(count):countSteps(count);
  const kindName=kind=>t(({work:'work',part:'part',chapter:'chapter',fragment:'fragment',concept:'concept',interpretation:'interpretation',question:'question',note:'note',excerpt:'excerpt',thought:'personalUnknown',dossier:'dossier',figure:'figure',tradition:'tradition',symbol:'symbol'})[kind]??'source');
  const publicTitle=()=>profile==='zarathustra'?(tr(materials.get('demo:recurrence')?.title,locale())||tr(library.space?.title,locale())||t('space')):(tr(library.space?.title,locale())||t('space'));
  const countUnit=(value,kind)=>{const n=Math.abs(Number(value)||0);if((copyLocale(locale())==='en'))return localeText(kind==='nodes'?(n===1?'node':'nodes'):(n===1?'relation':'relations'),locale);const mod100=n%100,mod10=n%10;if(kind==='nodes')return mod100>=11&&mod100<=14?'узлов':mod10===1?'узел':mod10>=2&&mod10<=4?'узла':'узлов';return mod100>=11&&mod100<=14?'связей':mod10===1?'связь':mod10>=2&&mod10<=4?'связи':'связей';};
  const countText=(value,kind)=>`${value} ${countUnit(value,kind)}`;
  const countMoves=value=>{const n=Math.abs(Number(value)||0),mod100=n%100,mod10=n%10;return `${n} ${(copyLocale(locale())==='en')?(n===1?t('moveOne'):t('moveMany')):mod100>=11&&mod100<=14?t('moveMany'):mod10===1?t('moveOne'):mod10>=2&&mod10<=4?t('moveFew'):t('moveMany')}`;};
  const countSteps=value=>{const n=Number(value)||0;if((copyLocale(locale())==='en'))return `${n} ${n===1?t('stepsOne'):t('steps')}`;const mod100=Math.abs(n)%100,mod10=Math.abs(n)%10;return `${n} ${mod100>=11&&mod100<=14?t('steps'):mod10===1?t('stepsOne'):mod10>=2&&mod10<=4?t('stepsFew'):t('steps')}`;};
  // Keep the input queue moving between the projection, the native graph
  // session and construction of the controls. No partial graph is published.
  await yieldToPage();
  const spaceKey=`tos.public-research.graph.v1.${profile}.${library.fingerprint}`;
  let pristinePacket;
  const pristineGraphs={
    get [spaceKey](){
      if(pristinePacket!==undefined)return pristinePacket;
      const baselineModel=createConstructorModel(library,{storage:null});
      try{baselineModel.seedAtlas();return pristinePacket=baselineModel.exportPacket();}
      finally{baselineModel.dispose();}
    },
  };
  let upgradeError=null;
  try{upgradePublicGraph(localStorage,{profile,fingerprint:library.fingerprint,predecessors:graphPredecessors,get pristineGraph(){return pristineGraphs[spaceKey];},validate:packet=>{const verifier=createConstructorModel(library,{storage:null});try{verifier.importPacket(packet);return verifier.exportPacket();}finally{verifier.dispose();}}});}catch(error){upgradeError=error;}
  const model=createConstructorModel(library,{key:spaceKey});
  try{if(!model.getState().nodes.length)model.seedAtlas();}catch{}
  await yieldToPage();
  // A link may name its lens, so a view on the scale of time can be shared as it is.
  const linkedLens=new URLSearchParams(location.search).get('treeLens'),defaultLens=lenses.some(item=>item.id==='tree')?'tree':lenses[0]?.id??'tree';
  let state=model.getState(),lens=lenses.some(item=>item.id===linkedLens)?linkedLens:defaultLens,enabled=new Set(relationKinds),selected=null,selectedEdge=null,searchValue='',route=null,routeIndex=0,compareIds=[],connectIds=[],interaction=null,panelMode='detail',personalState=workspace?.getState?.()??null,destroyed=false,routeDockTouched=false;
  // The lens pointed at in the rail, and the stars each lens shows, kept until the space's state changes.
  let previewing=null,memberState=null;const memberCache=new Map();
  // The pointer and the keyboard each hold a lens; the preview follows the pointer's, else the keyboard's.
  const lensAt=lensPointer(id=>previewLens(id));
  // A measuring lens can be linked with what it measures by: the proximity criterion, the concept traced through time.
  const linkedCriterion=new URLSearchParams(location.search).get('treeCriterion'),linkedConcept=new URLSearchParams(location.search).get('treeConcept');
  let criterion=criteria.some(item=>item.id===linkedCriterion)?linkedCriterion:criteria[0]?.id??null,traceConcept=linkedConcept||null,measureOpen=false,nearCenter=null;
  // Other surfaces add their own blocks to the measure panel (research-trail.mjs adds the frontier).
  const measureBlocks=new Set();
  const extendMeasure=()=>{for(const render of measureBlocks){try{render(panelContent,{bars});}catch(error){console.error('Measure block',error);}}};
  const desktopMode=window.matchMedia('(min-width: 761px)');
  // A narrow bar gives the search a short word, so it is read whole.
  const narrowBar=window.matchMedia('(max-width: 900px)');narrowBar.addEventListener?.('change',()=>{placeSearch();});
  // The search names its whole scope when the bar gives it the room, and only "Search" when it does not.
  const placeSearch=()=>{search.placeholder=t(narrowBar.matches||(searchBox.isConnected&&searchBox.getBoundingClientRect().width<205)?'mapSearchShort':'mapSearch');};
  let browsingRoutes=false,columnOpen=true,routeStepNode=null;
  const routeDetailState=new Map();
  const personalPositions=new Map();
  const materializedHypotheses=new Map(),managedDrafts=new Map(),researchUndoneOwners=new Set();let syncingOwner=false;
  const positionsKey=`tos.public-research.graph-positions.v1.${profile}`;
  const ownersKey=`${spaceKey}.owners`;
  try{const saved=JSON.parse(localStorage.getItem(ownersKey)||'{}');if(object(saved))for(const [ownerId,graphId]of Object.entries(saved))if(typeof graphId==='string'&&state.nodes.some(node=>node.id===graphId))materializedHypotheses.set(ownerId,graphId);}catch{}
  let ownersPersistenceError=false,positionsPersistenceError=false;
  function bindHypothesis(ownerId,graphId){for(const [previousOwner,previousGraph]of materializedHypotheses)if(previousOwner!==ownerId&&previousGraph===graphId)materializedHypotheses.delete(previousOwner);materializedHypotheses.set(ownerId,graphId);}
  function saveOwnerBindings(){try{localStorage.setItem(ownersKey,JSON.stringify(Object.fromEntries(materializedHypotheses)));ownersPersistenceError=false;}catch{ownersPersistenceError=true;notify(t('graphSaveError'));}}
  try{const saved=JSON.parse(localStorage.getItem(positionsKey)||'{}');if(object(saved))for(const [key,value]of Object.entries(saved)){const p=copyPosition(value);if(p)personalPositions.set(key,p);}}catch{}
  const shell=el('section','pr-public-space');shell.id='tree';shell.dataset.profile=profile;shell.dataset.ready='false';shell.dataset.reading='false';shell.dataset.column='overview';shell.dataset.columnOpen='true';
  const canvas=document.createElement('canvas');canvas.className='tree-sky';canvas.setAttribute('aria-label',t('space'));
  // The header is the page's one bar: it stays above the space in every mode, so it lives beside the space, not in it.
  if(header){header.classList.add('header','ps-header');header.id='research-bar';}
  shell.append(canvas);
  const contextLabel=(ru,en)=>copyLocale(locale)==='ru'?ru:localeText(en,locale);
  const contextActions=mountContextActions(shell,()=>contextLabel('Действия','Actions'));
  // One search for the whole space sits in the header row; '/' opens it.
  const searchBox=el('div','ps-search-box');
  const search=document.createElement('input');search.type='search';search.className='ps-search';search.autocomplete='off';placeSearch();search.setAttribute('aria-label',t('mapSearch'));
  const searchKey=el('kbd','ps-search-key','/');searchKey.setAttribute('aria-hidden','true');
  const searchResults=el('div','ps-search-results');searchResults.hidden=true;
  searchBox.append(search,searchKey,searchResults);
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>placeSearch()).observe(searchBox);
  // The left rail holds the two ways into the tree: lenses say how to look, research actions what to do.
  const lensRail=el('nav','lens-rail ps-lens-rail');lensRail.setAttribute('aria-label',t('lenses'));
  const lensTitle=el('p','eyebrow ps-rail-title',t('lenses')),lensList=el('div','lens-list');
  const actionsTitle=el('p','eyebrow ps-rail-title',t('researchActions')),mainActions=el('div','ps-main-actions');mainActions.setAttribute('role','group');mainActions.setAttribute('aria-label',t('researchActions'));
  lensRail.append(lensTitle,lensList,actionsTitle,mainActions);
  // The lenses unfolded under "More" fold back on Escape and on a press anywhere outside the bar.
  const foldLenses=()=>{if(lensRail.dataset.open!=='true')return false;delete lensRail.dataset.open;lensList.querySelector('[data-more]')?.setAttribute('aria-expanded','false');return true;};
  lensRail.addEventListener('keydown',event=>{if(event.key==='Escape'&&foldLenses()){event.preventDefault();event.stopPropagation();lensList.querySelector('[data-more]')?.focus({preventScroll:true});}});
  const foldOutside=event=>{if(!lensRail.contains(event.target))foldLenses();};document.addEventListener('pointerdown',foldOutside,true);
  // Comparing and linking start from a star, so they stand on its card (J2), not again in the rail; the way to
  // investigate a question shows while a route puts that question (reflect()).
  for(const [key,icon,action] of [['routes','⌁',()=>toggleRoutes()],['lensInquiry','?',()=>showInquiry()],['grow','✣',()=>openGrow()],['research','◎',()=>togglePersonal()],['new','＋',()=>openNewThought()],['measureAction','∑',()=>openMeasure()]]){const b=button('','ps-top-action');b.dataset.spaceAction=key;setHint(b,t(key));b.append(hasIcon(key)?iconElement(document,key,'ps-action-icon',18):el('span','ps-action-icon',icon),el('span','ps-action-label',t(key)));b.addEventListener('click',action);mainActions.append(b);}
  // Orientation: where in the tree the reader stands, from the whole space down to the chosen star.
  const heading=el('header','view-heading ps-orientation');
  const kicker=el('p','view-kicker');
  const crumbRow=el('div','ps-crumb-row'),titleHeading=el('h1','ps-space-title'),titleButton=button('','ps-crumb ps-crumb-root');titleHeading.append(titleButton);
  const crumbNav=el('nav','ps-crumbs');crumbNav.setAttribute('aria-label',t('orientation'));const crumbList=el('ol','ps-crumb-list');crumbNav.append(crumbList);
  crumbRow.append(titleHeading,crumbNav);heading.append(kicker,crumbRow);
  const mapTools=el('div','ps-map-tools');mapTools.setAttribute('role','toolbar');mapTools.setAttribute('aria-label',t('mapTools'));
  touchControls(mapTools,'[data-tool=zoomIn],[data-tool=zoomOut],[data-tool=fit]');
  const deck=el('section','ps-route-dock');deck.hidden=true;
  const relationBar=el('section','relation-bar ps-relations');
  const relationToggle=button(t('filter'),'relation-toggle');
  const relationChips=el('div','relation-chips'),statusLegend=el('div','ps-status-legend');relationBar.append(relationToggle,relationChips,statusLegend);
  // The research layer's highlight categories name their channel here (highlight-categories.mjs, TOS-D-0082).
  const highlightLegend=el('div','ps-highlight-legend');highlightLegend.hidden=true;relationBar.append(highlightLegend);
  // The agents' sky (C7, sky-agents.mjs) names its marks here.
  const agentsLegend=el('div','ps-highlight-legend ps-agents-legend');agentsLegend.hidden=true;relationBar.append(agentsLegend);
  const footer=el('footer','footer ps-footer');
  const footerTools=el('div','footer-tools');
  // The footer speaks only when something happened: a saved change, an error.
  const statusLabel=el('span','save-state');statusLabel.setAttribute('role','status');
  // The reading column holds the space's overview, an open branch or route, or the chosen star.
  // On a narrow screen it becomes a sheet whose top bar always stays in reach.
  const reading=el('aside','reading ps-panel ps-column');reading.hidden=true;
  touchControls(reading,'.ps-column-title,button[data-layer-close],.ps-trail-step,.ps-card-navigation summary,.ps-link-row-verb,.ps-link-row-end,.ps-link-end,.ps-reading-options button,.ps-ground-step,.ps-inquiry-trigger,.ps-grounded .ps-fragment-tools button');
  const panelTop=el('div','reading-top'),panelTitle=button('','eyebrow ps-column-title'),panelClose=button('×','icon');panelClose.setAttribute('aria-label',t('close'));panelClose.dataset.layerClose='';
  // The card of a star or a link expands over the whole screen and folds back beside the sky.
  const panelBench=button('','icon ps-bench-toggle'),panelTools=el('div','ps-column-tools');panelBench.hidden=true;panelBench.addEventListener('click',()=>toggleBench());
  // The card goes onto the workbench, where it is worked on beside the text, the word and the reader's own thought.
  const panelAdd=button('','icon ps-bench-add');panelAdd.hidden=true;panelAdd.innerHTML=BENCH_ADD_ICON;panelAdd.addEventListener('click',()=>layOnBench());
  // Tools that need a subject stand at the subject (J2): the open star is compared or linked from its own card.
  const subjectTool=(key,action)=>{const node=button('','icon ps-subject-tool');node.dataset.subjectTool=key;node.hidden=true;node.append(iconElement(document,key,'ps-tool-symbol',16));node.addEventListener('click',()=>{const first=selected;if(first)action(first);});return node;};
  const panelCompare=subjectTool('compare',first=>beginCompare(first)),panelConnect=subjectTool('connect',first=>beginConnect(first));
  panelTools.append(panelCompare,panelConnect,panelAdd,panelBench,panelClose);panelTop.append(panelTitle,panelTools);
  const panelContent=el('div','ps-panel-content');
  // A card points at the live map. Only a click follows the link or changes the camera.
  let cardPoint=null,linkReading=null;
  function pointFromCard(target){
    const next=target?.closest?.('[data-card-edge]')??null;
    if(next===cardPoint)return;
    cardPoint=next;
    sky?.previewCard(next?.dataset.cardEdge??null,next?.dataset.cardStar??null);
  }
  panelContent.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')pointFromCard(e.target);});
  panelContent.addEventListener('pointerout',e=>{if(e.pointerType!=='touch')pointFromCard(e.relatedTarget);});
  panelContent.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))pointFromCard(e.target);});
  panelContent.addEventListener('focusout',()=>pointFromCard(null));
  // A measuring lens keeps its own controls at the top of the column: the concept traced through time, the criterion of proximity.
  const lensControls=el('div','ps-lens-controls');lensControls.hidden=true;
  // The reader's own path through the cards, as the research history keeps it: the cards laid before this one, and the
  // way back and forward along them.
  const trailBar=el('nav','ps-trail');trailBar.hidden=true;trailBar.setAttribute('aria-label',t('trail'));let trail=null;
  // The same subject can be visited twice from different links. Keep the
  // return point with that visit, out of the notebook and shared addresses.
  const cardVisits=new WeakMap();
  panelContent.addEventListener('click',event=>{
    const row=event.target.closest('[data-card-edge]');
    if(!row||!trail?.entry||interaction)return;
    cardVisits.set(trail.entry,{subject:columnSubject,lens,edge:row.dataset.cardEdge,star:row.dataset.cardStar,
      filter:row.closest('details')?.querySelector('.ps-card-filter')?.value,
      top:row.getBoundingClientRect().top-reading.getBoundingClientRect().top,
      width:shell.clientWidth,height:shell.clientHeight,sheetFull,
      pose:treeView()?sky.capturePose():null,open:!!row.closest('details[open]'),
      counter:!linkReading&&!!panelContent.querySelector('.ps-reading-options button:last-child[aria-pressed=true]'),
      keyboard:event.detail===0,verb:!!event.target.closest('.ps-link-row-verb')});
  },true);
  reading.append(panelTop,trailBar,lensControls,deck,panelContent);
  const columnTab=button('','ps-column-tab');columnTab.hidden=true;columnTab.append(el('span',''));
  const personal=el('aside','reading ps-panel ps-personal');personal.hidden=true;
  const personalTop=el('div','reading-top');const personalClose=button('×','icon');personalClose.setAttribute('aria-label',t('close'));personalClose.dataset.layerClose='';personalTop.append(el('span','eyebrow',t('research')),personalClose);
  const personalContent=el('div','ps-personal-content');
  const canInquire=profile==='zarathustra'&&!!(core&&index&&workspace&&shelf);
  const inquiryList=button('','ps-inquiry-list'),inquiryMenu=button('','experience-button ps-inquiry-menu');
  if(canInquire){
    for(const entry of [inquiryList,inquiryMenu])entry.addEventListener('click',()=>void openThoughtInquiry({list:true},entry));
    personalContent.append(inquiryList);
  }
  if(question)personalContent.append(question);
  if(saveState)personalContent.append(saveState);
  if(status)personalContent.append(status);
  const workspaceRoot=el('div','ps-workspace-owner'),agentRoot=el('div','ps-agent-owner');
  if(personalOwnerRoot){personalOwnerRoot.classList.add('ps-workspace-owner');workspaceRoot.append(personalOwnerRoot);}
  if(agentOwnerRoot){agentOwnerRoot.classList.add('ps-agent-owner');agentRoot.append(agentOwnerRoot);}
  personalContent.append(workspaceRoot,agentRoot);
  if(personalContent.childNodes.length)personal.append(personalTop,personalContent);
  const compareBar=el('div','ps-compare-bar');compareBar.hidden=true;
  const modeBanner=el('section','ps-pick-mode');modeBanner.hidden=true;modeBanner.setAttribute('aria-live','polite');
  const modeText=el('span'),modeCancel=button(t('modeCancel'),'text-button');modeCancel.addEventListener('click',()=>cancelInteraction());modeBanner.append(modeText,modeCancel);
  const dialog=document.createElement('dialog');dialog.className='ps-dialog';
  const sourceMap=new Map((bindings instanceof Map?bindings.entries():Object.entries(bindings??{})).map(([id,value])=>[id,value]));
  const workMap=new Map((documentBindings instanceof Map?documentBindings.entries():Object.entries(documentBindings??{})).map(([id,value])=>[id,value]));
  let journeyList=Array.isArray(journeys)?journeys:[];
  const importInput=document.createElement('input');importInput.type='file';importInput.accept='application/json,.json';importInput.hidden=true;importInput.setAttribute('aria-label',t('import'));
  shell.append(lensRail,heading,mapTools,relationBar,footer,reading,columnTab,personal,compareBar,modeBanner,dialog,importInput);
  if(header){const tools=header.querySelector('.main-tools, .pr-toolbar');header.insertBefore(searchBox,tools??null);}else shell.append(searchBox);
  if(header)host.prepend(header);host.append(shell);

  const langButton=localeButtonContainer();
  if(header){const toolbar=header.querySelector('.main-tools, .pr-toolbar');if(toolbar)toolbar.append(langButton);}
  function localeButtonContainer(){
    const group=el('div','language ps-language');
    const select=document.createElement('select');select.className='ps-locale-select';select.setAttribute('aria-label',localeText('Interface language',locale));for(const value of PUBLIC_LOCALES){const option=document.createElement('option');option.value=value;option.lang=value;option.textContent=LOCALE_NAMES[value];select.append(option);}select.value=resolveLocale(locale);select.addEventListener('change',()=>header?.dispatchEvent(new CustomEvent('public-space-locale',{detail:{locale:select.value}})));group.append(select);
    // The page's theme stands beside its language; the reader's choice holds on every page of the site.
    const theme=document.createElement('select');theme.className='ps-locale-select ps-theme-select';
    theme.setAttribute('aria-label',t('theme'));for(const value of [{id:SYSTEM_THEME,name:SYSTEM_NAME},...THEMES]){const option=document.createElement('option');option.value=value.id;option.textContent=tr(value.name,locale());theme.append(option);}
    theme.value=themeChoice();theme.addEventListener('change',()=>applyTheme(theme.value));group.append(theme);
    return group;
  }
  function setLocaleState(){
    const value=resolveLocale(locale);
    shell.dataset.locale=value;document.documentElement.lang=value;
    for(const select of document.querySelectorAll('.ps-locale-select:not(.ps-theme-select)')){select.value=value;select.setAttribute('aria-label',localeText('Interface language',locale));}
    for(const select of document.querySelectorAll('.ps-theme-select')){select.setAttribute('aria-label',t('theme'));for(const option of select.options)option.textContent=tr(THEMES.find(theme=>theme.id===option.value)?.name??SYSTEM_NAME,locale());select.value=themeChoice();}
    placeSearch();search.setAttribute('aria-label',t('mapSearch'));searchResults.setAttribute('aria-label',t('searchResults'));
    lensTitle.textContent=t('lenses');actionsTitle.textContent=t('researchActions');lensRail.setAttribute('aria-label',t('lenses'));mainActions.setAttribute('aria-label',t('researchActions'));importInput.setAttribute('aria-label',t('import'));
    crumbNav.setAttribute('aria-label',t('orientation'));mapTools.setAttribute('aria-label',t('mapTools'));
    for(const b of mainActions.querySelectorAll('[data-space-action]')){b.querySelector('.ps-action-label').textContent=t(b.dataset.spaceAction);setHint(b,t(b.dataset.spaceAction));}
    relationToggle.textContent=t('filter');relationToggle.setAttribute('aria-label',t('filter'));canvas.setAttribute('aria-label',t('space'));
    for(const item of uiActions)paintTool(item);
    for(const b of menuFiles)b.textContent=t(b.dataset.fileAction);
    clearTimeout(notify.timer);notify.timer=null;statusLabel.textContent=savedStatus();
    personalTop.querySelector('.eyebrow').textContent=t('research');
    inquiryMenu.textContent=readingWord('inquiries',locale());inquiryList.textContent=inquiryMenu.textContent+' →';
    panelClose.setAttribute('aria-label',t('close'));personalClose.setAttribute('aria-label',t('close'));
    controls?.refresh();hints?.hide();
    modeCancel.textContent=t('modeCancel');voiceCache.clear();paintLenses();paintRelations();if(searchValue)renderSearch();if(!compareBar.hidden)renderComparison();reflect();
  }
  const uiActions=[],menuFiles=[];
  let turnGlobe=null,lastPose=null;
  function globe(){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','-12 -12 24 24');svg.setAttribute('aria-hidden','true');
    const shape=(tag,attrs)=>{const node=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attrs))node.setAttribute(key,value);svg.append(node);return node;};
    shape('circle',{r:'9',fill:'none',stroke:'currentColor','stroke-width':'1.2'});
    turnGlobe={meridian:shape('ellipse',{rx:'3',ry:'9',fill:'none',stroke:'currentColor','stroke-width':'.9',opacity:'.75'}),equator:shape('ellipse',{rx:'9',ry:'2',fill:'none',stroke:'currentColor','stroke-width':'.9',opacity:'.75'}),front:shape('circle',{r:'1.9',fill:'currentColor'})};
    paintTurn(lastPose);
    return svg;
  }
  // The globe shows the space's turn: its meridian and equator open as the space turns, its dot is the space's front.
  // Reading up close (J1): the nearer the reader comes to a chosen star, the more of its text stands beside it in the
  // sky: first the sentence it rests on, then its places, each with the original and the translation. Moving away
  // lets them go; the card and the reader stay where they were.
  const nearReading=el('aside','ps-closeup');nearReading.hidden=true;nearReading.setAttribute('aria-label',t('nearReading'));
  const nearFolder=el('details','ps-node-places'),nearCaption=el('summary','');
  nearFolder.append(nearCaption);
  let nearKey='';
  function nearCites(id){
    const material=previewMaterials.get(String(id).replace(/^material:/,''))??null,record=material?.coreId?index?.get(material.coreId)?.record:material;
    return citedPlaces(record).filter(cite=>cite?.w&&(cite.u?.length||cite.loc||Number.isInteger(cite.s)));
  }
  function paintNear(pose=lastPose){
    const level=nearLevel({zoom:pose?.zoom??1,selected,route:Boolean(route),measured:measuredLens(lens),bench});
    if(!level&&nearReading.hidden)return;
    // When the card is open, keep the passages and original/translation
    // controls by its title, clear of the links the reader just magnified.
    const title=treeView()&&columnOpen&&!reading.hidden&&panelContent.querySelector('h1');
    const key=`${selected}|${level}|${locale()}|${!!title}`;
    if(title&&key===nearKey&&nearFolder.isConnected)return;
    const star=level?shell.querySelector(`.tree-star[data-node="${CSS.escape(selected)}"]`):null;
    const cites=star?nearCites(selected).slice(0,nearCount(level)):[];
    if(!cites.length){nearReading.hidden=true;nearFolder.remove();nearKey='';return;}
    if(key!==nearKey){
      const caption=t(level===1?'nearSentence':'nearPlaces');
      nearCaption.textContent=caption;
      nearReading.replaceChildren(...cites.map(cite=>fragments.fragment(cite)));
      if(!title)nearReading.prepend(el('p','ps-closeup-title',`${label(matForNode(graphState().nodes.find(node=>node.id===selected)))} · ${caption}`));
      nearKey=key;
    }
    nearReading.hidden=false;nearReading.dataset.level=String(level);
    if(title){
      if(nearFolder.dataset.subject!==selected){nearFolder.dataset.subject=selected;nearFolder.open=false;}
      nearReading.removeAttribute('style');nearFolder.append(nearReading);title.after(nearFolder);return;
    }
    nearFolder.remove();
    if(nearReading.parentNode!==shell)shell.append(nearReading);
    // Beside the star, inside the free part of the map, on the side with more room.
    const box=star.getBoundingClientRect(),own=shell.getBoundingClientRect(),area=freeArea({width:shell.clientWidth,height:shell.clientHeight})??{left:8,right:shell.clientWidth-8,top:8,bottom:shell.clientHeight-8};
    const x=box.left+box.width/2-own.left,y=box.top+box.height/2-own.top,width=Math.min(420,Math.max(240,(area.right-area.left)*.42));
    const right=area.right-x>x-area.left,left=right?Math.min(area.right-width,x+28):Math.max(area.left,x-28-width);
    nearReading.style.width=`${Math.round(width)}px`;nearReading.style.left=`${Math.round(Math.max(area.left,left))}px`;
    nearReading.style.top=`${Math.round(Math.min(Math.max(area.top,y-60),Math.max(area.top,area.bottom-nearReading.offsetHeight)))}px`;
  }
  function paintTurn(pose){
    lastPose=pose;if(!turnGlobe||!pose)return;
    const yaw=pose.yaw,pitch=pose.pitch;
    turnGlobe.meridian.setAttribute('rx',Math.max(.7,Math.abs(Math.sin(yaw))*9).toFixed(2));
    turnGlobe.equator.setAttribute('ry',Math.max(.7,Math.abs(Math.sin(pitch))*9).toFixed(2));
    turnGlobe.front.setAttribute('cx',(Math.sin(yaw)*7.6).toFixed(2));turnGlobe.front.setAttribute('cy',(-Math.sin(pitch)*7.6).toFixed(2));
    // The space turns all the way round: a front turned away is drawn hollow, on the far side of the globe.
    const behind=Math.cos(yaw)<0;turnGlobe.front.setAttribute('fill',behind?'none':'currentColor');turnGlobe.front.setAttribute('stroke',behind?'currentColor':'none');turnGlobe.front.setAttribute('stroke-width',behind?'.9':'0');
  }
  function paintTool({button:b,key,label,labelled}){
    // The globe is named by what pressing it does; its title says how the space turns.
    if(key==='turn'){b.replaceChildren(globe());setHint(b,t(key),['←','↑','→','↓'],{note:t('turnRestNote')});b.setAttribute('aria-label',t('turnRest'));return;}
    if(key==='controls'){b.replaceChildren(iconElement(document,'controls','ps-tool-symbol',18));setHint(b,t(key));b.setAttribute('aria-label',t(key));return;}
    b.replaceChildren(hasIcon(key)?iconElement(document,key,'ps-tool-symbol',18):el('span','ps-tool-symbol',label));
    if(key==='routes'||key==='research'||labelled)b.append(el('span','ps-tool-label',t(key)));
    // A tool names its key; the overview also says how the map is moved.
    const keyHint={zoomIn:'+',zoomOut:'−',fit:'O'}[key];
    setHint(b,t(key),keyHint);b.setAttribute('aria-label',t(key));
  }
  function addTool(key,label,action,cls='',target=footerTools){
    const b=button('',cls),item={button:b,key,label,labelled:target===footerTools};b.dataset.tool=key;paintTool(item);b.addEventListener('click',action);target.append(b);uiActions.push(item);return b;
  }
  // The footer carries the narrow screen's research actions; a wide screen keeps them, labelled, in the rail.
  addTool('lensInquiry','?',()=>showInquiry(),'icon');
  addTool('routes','⌁',()=>toggleRoutes(),'icon');
  addTool('grow','✣',()=>openGrow(),'icon');
  addTool('research','◎',()=>togglePersonal(),'icon');
  addTool('new','＋',()=>openNewThought(),'icon');
  // Moving the map is its own small group at the map's corner; the globe turns the space and brings it back to rest.
  // The click that ends a drag of the globe belongs to the drag; a new press starts clean, and the keyboard always brings the space back.
  let turnDragged=false;
  const turnButton=addTool('turn','',event=>{if(event.detail!==0&&turnDragged){turnDragged=false;return;}sky?.turnToRest?.();},'icon ps-globe',mapTools);
  {
    let turning=null;
    turnButton.addEventListener('pointerdown',event=>{turnDragged=false;if(event.button!==0)return;turning={id:event.pointerId,x:event.clientX,y:event.clientY,last:[event.clientX,event.clientY],moved:false};turnButton.setPointerCapture(event.pointerId);});
    turnButton.addEventListener('pointermove',event=>{
      if(!turning||event.pointerId!==turning.id)return;
      if(!turning.moved&&Math.hypot(event.clientX-turning.x,event.clientY-turning.y)<3)return;
      turning.moved=true;const [x,y]=turning.last;turning.last=[event.clientX,event.clientY];sky?.turnBy?.((event.clientX-x)*.008,(event.clientY-y)*.008);
    });
    const done=event=>{if(!turning||event.pointerId!==turning.id)return;turnDragged=turning.moved&&event.type==='pointerup';turning=null;};
    turnButton.addEventListener('pointerup',done);turnButton.addEventListener('pointercancel',done);
  }
  addTool('zoomOut','−',()=>sky?.zoomBy(1/1.25),'icon',mapTools);
  addTool('zoomIn','+',()=>sky?.zoomBy(1.25),'icon',mapTools);
  addTool('fit','⌖',()=>frameSky(),'icon',mapTools);
  if(window.tosCosmos?.explore)addTool('cosmos','✧',()=>window.tosCosmos.explore({coverMap}),'icon',mapTools);
  addTool('fullscreen','⛶',()=>void toggleFullscreen(),'icon',mapTools);
  // The controls window comes back from here, after it has closed for good.
  let controls=null,hints=null;
  const controlsButton=addTool('controls','',()=>{if(controls?.open)controls.close();else{controls?.show({focus:true});placeControls();}},'icon ps-controls-tool',mapTools);
  footerTools.append(el('i'));
  const undoButton=addTool('graphUndo','↶',()=>{model.undo();checkGraphPersistence();},'icon');
  const redoButton=addTool('graphRedo','↷',()=>{model.redo();checkGraphPersistence();},'icon');
  // Saving the space to a file and opening one are seldom done: they stand in words under "more" (experience-view.mjs),
  // not as glyphs at the foot of the map.
  const fileAction=(key,run)=>{const b=button('','experience-button ps-file-action');b.dataset.fileAction=key;b.addEventListener('click',run);menuFiles.push(b);return b;};
  fileAction('export',async()=>{try{await downloadText(`tos-${profile}-research-tree.json`,model.exportPacket(),'application/json');}catch(error){notify(displayPublicError(error,locale));}});
  fileAction('import',()=>importInput.click());
  importInput.addEventListener('change',async()=>{const file=importInput.files?.[0];if(!file)return;try{if(file.size>1_000_000)throw new Error('constructor packet exceeds the 1 MB storage limit');model.importPacket(await file.text());selected=null;selectedEdge=null;notifyGraphResult(t('saved'));frameSky();}catch(error){notify(displayPublicError(error,locale));}finally{importInput.value='';}});
  // On a phone the tool bar keeps the two ways in (routes, one's own research) and folds the rest under "More actions",
  // which opens them, named, above it: nothing waits off the edge of a strip that scrolls.
  const toolsMore=addTool('moreActions','⋯',()=>{const open=footer.dataset.open!=='true';if(open)footer.dataset.open='true';else delete footer.dataset.open;toolsMore.setAttribute('aria-expanded',String(open));if(open)footerTools.querySelector('.icon:not([data-tool=routes]):not([data-tool=research]):not([data-tool=moreActions]):not([hidden])')?.focus({preventScroll:true});},'icon ps-tools-more');
  toolsMore.setAttribute('aria-expanded','false');
  // The Tree's strip (sound, help, decisions; shell.mjs) lies in this bar on a phone instead of floating as a second one.
  const stripDock=el('span','ps-strip-dock');stripDock.dataset.appDock='';stripDock.setAttribute('aria-hidden','true');footerTools.insertBefore(stripDock,toolsMore);
  const foldTools=()=>{if(footer.dataset.open!=='true')return false;delete footer.dataset.open;toolsMore.setAttribute('aria-expanded','false');return true;};
  footerTools.addEventListener('click',event=>{const tool=event.target.closest('[data-tool]');if(tool&&tool!==toolsMore)foldTools();});
  footer.addEventListener('keydown',event=>{if(event.key==='Escape'&&foldTools()){event.preventDefault();event.stopPropagation();toolsMore.focus({preventScroll:true});}});
  const foldToolsOutside=event=>{if(!footer.contains(event.target))foldTools();};document.addEventListener('pointerdown',foldToolsOutside,true);
  relationToggle.addEventListener('click',()=>toggleRelations());
  footer.append(statusLabel,footerTools);
  titleButton.addEventListener('click',()=>goOverview());
  panelClose.addEventListener('click',()=>closeColumnLayer());personalClose.addEventListener('click',closePersonal);
  panelTitle.addEventListener('click',()=>toggleSheet());columnTab.addEventListener('click',()=>openColumn());
  // Only a reader opening the library or using search needs the shared
  // collection. An idle frame during the flight is still part of the flight.
  const requestCollection=()=>{if(!collectionReady)void loadMoreCollection().catch(()=>{});};
  search.addEventListener('focus',requestCollection);
  search.addEventListener('input',()=>{searchValue=search.value.trim();requestCollection();renderSearch({open:true});});
  // Escape clears the search and leaves it, so the keys of the space answer again at once; when it cleared a query
  // or its list it is spent there, so Android Back does not also leave the page.
  search.addEventListener('keydown',event=>{if(event.key==='Escape'){const acted=Boolean(search.value)||!searchResults.hidden;search.value='';searchValue='';searchResults.hidden=true;search.blur();if(acted)event.preventDefault();}if(event.key==='Enter')searchResults.querySelector('button')?.click();});
  // The list of matches goes with the search: a press elsewhere, or the focus passing to another control, puts it away.
  // A press on a match itself keeps it (some browsers give a pressed button no focus, so the field's blur alone says nothing).
  const leaveSearch=event=>{const into=event.type==='focusout'?event.relatedTarget:event.target;if(into instanceof Node&&!searchBox.contains(into))searchResults.hidden=true;};
  searchBox.addEventListener('focusout',leaveSearch);document.addEventListener('pointerdown',leaveSearch,true);
  search.addEventListener('focus',()=>{if(searchValue&&searchResults.hidden)renderSearch({open:true});});
  document.addEventListener('keydown',keyboard);
  // With nothing focused, arrows turn the space while the map is what was last pressed; after a press elsewhere they are the page's again.
  let mapActive=true;
  const notePress=event=>{mapActive=!!event.target?.closest?.('#tree canvas.tree-sky,#tree .tree-stars,#tree .edge-labels,#tree .tree-clusters,#tree .ps-map-tools');};
  document.addEventListener('pointerdown',notePress,{capture:true});

  function savedStatus(){return model.persistenceError?.()||ownersPersistenceError||positionsPersistenceError?t('graphSaveError'):'';}
  function notify(message){statusLabel.textContent=message;clearTimeout(notify.timer);notify.timer=setTimeout(()=>{notify.timer=null;statusLabel.textContent=savedStatus();},3800);}
  function persistView(){
    const url=new URL(location.href);
    if(route){url.searchParams.set('treeRoute',`${route.source}:${route.id}`);url.searchParams.set('treeStep',String(routeIndex+1));}
    else{url.searchParams.delete('treeRoute');url.searchParams.delete('treeStep');}
    if(lens!==defaultLens)url.searchParams.set('treeLens',lens);else url.searchParams.delete('treeLens');
    if(lens==='proximity'&&criterion&&criterion!==criteria[0]?.id)url.searchParams.set('treeCriterion',criterion);else url.searchParams.delete('treeCriterion');
    if(lens==='time'&&traceConcept)url.searchParams.set('treeConcept',traceConcept);else url.searchParams.delete('treeConcept');
    history.replaceState(history.state,'',url);
    if(!notify.timer)statusLabel.textContent=savedStatus();
  }
  function checkGraphPersistence(){if(model.persistenceError?.()||ownersPersistenceError||positionsPersistenceError)notify(t('graphSaveError'));}
  function notifyGraphResult(successMessage){if(model.persistenceError?.()||ownersPersistenceError||positionsPersistenceError)notify(t('graphSaveError'));else notify(successMessage);}
  function humanEdgeLabel(edge){const value=tr(edge?.label,locale()).trim();if(!value||/^[a-z0-9][a-z0-9_.-]*(?::[a-z0-9][a-z0-9_.-]*)+$/i.test(value))return '';return value;}
  function label(item){return tr(item?.title,locale())||item?.title||item?.id||'';}
  function preferredGroundTarget(ref,contextId){
    const targets=groundTargets(ref,contextId),language=['ru','de'].includes(resolveLocale(locale))?'de':'en';
    return targets.find(target=>target.language===language&&target.scope==='passage')??targets.find(target=>target.language===language)??targets[0]??null;
  }
  function appendGrounds(parent,grounds,contextId,heading=null){
    if(!grounds?.length)return false;
    const section=el('section','ps-grounds');section.append(heading??el('h2','minor-title',t('sourceRefs')));
    for(const ground of grounds){
      const source=atlas.references?.[ground.ref],target=preferredGroundTarget(ground.ref,contextId),binding=sourceForRef(ground.ref)??sourceMap.get(ground.ref);
      const title=tr(target?.title,locale())||[tr(source?.author,locale()),tr(source?.work,locale()),tr(source?.locator,locale())].filter(Boolean).join(' · ')||ground.ref;
      const detail=el('details','textual-ground');detail.append(el('summary','',title));
      for(const cite of citesOf(ground))detail.append(fragments.fragment(cite));
      if(ground.focus)detail.append(el('p','ground-focus',tr(ground.focus,locale())));
      const address=citesOf(ground).length?null:target?.address??binding;
      if(address){const open=button(`↗ ${t(address.unitId?'openExact':'openWork')}`,'text-button');open.addEventListener('click',()=>void openPublicAddress(address).catch(()=>notify(t('unavailable'))));detail.append(open);}
      else if(!citesOf(ground).length&&typeof source?.url==='string'&&/^https?:\/\//.test(source.url)){const link=el('a','source-link',`${title} ↗`);link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';detail.append(link);}
      section.append(detail);
    }
    parent.append(section);return true;
  }
  function appendSourcePointers(parent,material){return appendGrounds(parent,material?.inquiry?.grounds,material?.id);}
  function inquiryDetail(parent,title,value,open=false){if(!value||!fragments.hasAuthored(value))return null;const detail=el('details','inquiry-detail');detail.open=open;detail.append(el('summary','',title));fragments.render(detail,value,{className:''});parent.append(detail);return detail;}
  function inquiryQuestion(parent,value,kind='readingQuestion'){
    if(!value||!fragments.hasAuthored(value))return;
    const card=el('section','ps-question-card'),own=tr(value,locale()).trim();
    // A question asked by the work is a quotation, not our own research prompt.
    if(own)card.append(el('span','eyebrow',t(kind)),el('p','',own));
    for(const cite of citesOf(value))card.append(fragments.fragment(cite));
    parent.append(card);
  }
  // Where the book answers a question in another place, the answer joins the two places: both stand here in the
  // book's own words, and a relation of the core that holds the same answer opens from here.
  function appendAnswer(parent,answer){
    if(!answer||!fragments.hasAuthored(answer))return;
    const card=el('section','ps-answer-card');card.append(el('span','eyebrow',t('bookAnswer')));
    fragments.render(card,answer,{className:''});
    const relation=answer.relation&&core?.links?.find(link=>link.id===answer.relation);
    if(relation){
      const row=button('','connection-target');row.append(el('small','',`→ ${tr(relation.verb,locale())}`),el('span','',`${label(core.records?.[relation.from])} → ${label(core.records?.[relation.to])}`));
      row.addEventListener('click',()=>selectEdge(drawnRelation(relation.id)));card.append(row);
    }
    parent.append(card);
  }
  // The learning mode asks: the question a riddle of the book or a route's step puts to a star, and the reader's own
  // line about it. The prompt is drawn again whenever the space changes, so a written line shows at once.
  let promptHost=null,promptId=null;
  function readingPrompt(parent,id){
    promptHost=parent;promptId=id;parent.replaceChildren();delete parent.dataset.termNode;
    const item=index?.get?.(id),materialId=[item?.materialId,item?.id,id].find(value=>value&&materials.has(value));if(!materialId)return false;
    // The star's own name above its questions is no link to itself.
    const material=materials.get(materialId),asks=[];parent.dataset.termNode=materialId;
    if(material.kind==='question')asks.push(material.inquiry?.question??material.question);
    if(profile!=='antiquity')for(const route of routes)for(const step of route.steps??[]){const raw=step.nodeId??step.graphNodeId;if(step.question&&raw&&raw.replace(/^material:/,'')===materialId)asks.push(step.question);}
    const questions=[...new Map(asks.map(value=>[tr(value,locale()).trim(),value]).filter(([text])=>text)).values()];
    if(!questions.length)return false;
    // A riddle's title is its question; another star is named above the questions put to it.
    const name=label(material);if(!questions.some(value=>tr(value,locale()).trim()===name.trim()))parent.append(el('p','eyebrow',name));
    for(const value of questions)inquiryQuestion(parent,value);
    ownReadingBlock(parent,materialId);return true;
  }
  function showInquiry(){
    const current=route?.source==='atlas'?routes.find(item=>item.id===route.id):null;
    const journey=route?.source==='manifest'?localizePublicJourney(journeyList.find(item=>item.id===route.id),locale()):null;
    const foundation=library.space?.inquiryFoundation??library.inquiryFoundation??(profile==='zarathustra'?INQUIRY_FOUNDATION:null);
    const inquiry=current?.investigation??library.space?.lensInquiry?.[lens]??library.lensInquiry?.[lens]??(profile==='zarathustra'?LENS_INQUIRY[lens]:null);
    dialog.replaceChildren();const content=makeDialog(t('lensInquiry'));
    const routeQuestion=tr(current?.question??journey?.question,locale());
    const lensQuestion=tr(inquiry?.question,locale());const generalQuestion=tr(foundation?.question,locale());
    if(routeQuestion)content.append(el('h3','minor-title',t('routeQuestion')),el('p','inquiry-leading',routeQuestion));
    if(lensQuestion&&lensQuestion!==routeQuestion)content.append(el('h3','minor-title',t('lensQuestion')),el('p','inquiry-leading',lensQuestion));
    if(generalQuestion&&generalQuestion!==routeQuestion&&generalQuestion!==lensQuestion)content.append(el('h3','minor-title',t('generalQuestion')),el('p','inquiry-leading',generalQuestion));
    if(!routeQuestion&&!lensQuestion&&!generalQuestion){const description=tr(lenses.find(item=>item.id===lens)?.description,locale());if(description)content.append(el('p','inquiry-leading',description));}
    if(foundation?.orientation)fragments.render(content,foundation.orientation,{className:''});
    for(const [field,key] of [['method','lensMethod'],['blindSpot','lensLimit'],['startingPoint','routeStarting'],['stakes','routeStakes'],['carryForward','routeCarry']])if(inquiry?.[field]&&fragments.hasAuthored(inquiry[field])){content.append(el('h3','minor-title',t(key)));fragments.render(content,inquiry[field],{className:''});}
    for(const item of foundation?.distinctions??[])inquiryDetail(content,tr(item.title,locale()),item.body);
    if(foundation?.practice)inquiryDetail(content,t('practice'),foundation.practice);
    appendGrounds(content,current?.grounds??inquiry?.grounds??foundation?.grounds);
    dialog.showModal();
  }
  function sourceForMaterial(material,node=null){
    const ids=[material?.materialId,material?.id,node?.sourceNodeId,material?.sourceNodeId].filter(Boolean);
    for(const id of ids){const binding=sourceMap.get(id);if(binding?.unitId)return {binding,exact:binding.precision!=='section-entry',containerTitle:binding.containerTitle,containerLocator:binding.containerLocator};}
    if(material?.publicAddress)return {binding:material.publicAddress,exact:material.publicAddress.precision!=='section-entry'};
    if(material?.kind!=='work')for(const ground of material?.inquiry?.grounds??[]){const target=preferredGroundTarget(ground.ref,material.id);if(target)return {binding:target.address,exact:true};}
    for(const id of ids){const binding=workMap.get(id);if(binding?.documentId&&binding?.versionId)return {binding,exact:false};}
    for(const id of ids){const source=materials.get(id);if(source?.publicDocumentId&&source?.publicVersionId)return {binding:{documentId:source.publicDocumentId,versionId:source.publicVersionId},exact:false};}
    if(material?.publicDocumentId&&material?.publicVersionId)return {binding:{documentId:material.publicDocumentId,versionId:material.publicVersionId},exact:false};
    return null;
  }
  function routeSource(step){
    const target=profile==='zarathustra'?routeGroundTargets(route?.id,routeIndex,['ru','de'].includes(resolveLocale(locale))?'de':'en'):null;
    if(target){
      if(target.kind==='exact')return {binding:target.address,exact:true};
      const reference=atlas.references?.[target.ref];
      let externalUrl=target.kind==='external'&&/^https?:\/\//.test(reference?.url??'')?reference.url:null;
      if(externalUrl&&/^#page=\d+$/.test(target.fragment??'')){const url=new URL(externalUrl);url.hash=target.fragment;externalUrl=url.href;}
      return {reference,externalUrl};
    }
    const exact=(step?.grounds??[]).map(value=>sourceForRef(value.ref)).find(Boolean);
    if(exact)return {binding:exact,exact:true};
    const ids=[step?.sourceNodeId,step?.nodeId,step?.graphNodeId].filter(Boolean);
    for(const id of ids){const binding=sourceMap.get(id);if(binding?.unitId)return {binding,exact:binding.precision!=='section-entry',containerTitle:binding.containerTitle,containerLocator:binding.containerLocator};}
    for(const id of ids){const material=materials.get(id)??materials.get(id.replace(/^material:/,''));const source=sourceForMaterial(material,{sourceNodeId:step?.sourceNodeId});if(source)return source;}
    return null;
  }
  // A section entry opens the edition section that contains the passage; say so instead of 'open the work'.
  const sectionEntry=source=>!source?.exact&&!!source?.binding?.unitId;
  function sourceActionLabel(source){return source.containerTitle?`${t('readWithin')} ${tr(source.containerTitle,locale())} · ${tr(source.containerLocator,locale())}`:t(source.exact?'openExact':sectionEntry(source)?'openSection':'openWork');}
  function isBasedOn(edge){
    return edge.kind==='supports'&&/^(antiquity|aesthetics):reading-source:/.test(bareEdgeId(edge.id));
  }
  function relationName(edge,inverse=false){if(edge.proposalId||edge.coreRecord||edge.routeStep)return tr(edge.label,locale());return isBasedOn(edge)?t(inverse?'groundsFor':'basedOn'):relationWord(edge.kind)||t('relation');}
  function personalProposals(ownerId){
    if(!ownerId)return [];
    return (workspace?.getState?.()?.proposals??personalState?.proposals??[]).filter(item=>item.parentHypothesisId===ownerId||item.targetId===ownerId||item.fromId===ownerId||item.toId===ownerId);
  }
  function appendThread(parent,id){
    const thread=button(readingWord('thread',locale())+' →','ps-inquiry-list');
    thread.addEventListener('click',()=>void openThoughtInquiry({saved:id},thread));parent.append(thread);
  }
  function appendPersonalGrounds(parent,proposals,heading='personalGrounds'){
    const refs=[...new Set(proposals.flatMap(item=>[...(item.sourceRefs??[]),...(item.evidenceRefs??[])]))];
    if(!refs.length)return;
    const section=el('section','ps-personal-grounds');section.append(el('h2','minor-title',t(heading)));parent.append(section);
    for(const locator of refs){
      const open=button(t('sourceLoading'),'text-button');open.disabled=true;section.append(open);
      void describeSourceLocator(locator,shelf,api.provider,locale()).then(result=>{
        if(!section.isConnected)return;
        open.textContent=`↗ ${t('openGround')} · ${result.label}`;open.disabled=result.status!=='exact';
        if(result.reference)open.addEventListener('click',()=>void openPublicAddress({documentId:result.reference.target.workId,versionId:result.reference.versionId,unitId:result.reference.unitId,revision:result.reference.target.textLayerSha256,reference:result.reference}).catch(()=>notify(t('unavailable'))));
      }).catch(()=>{if(section.isConnected)open.textContent=t('sourceMissing');});
    }
  }
  function proposalStatus(proposal){
    const parts=[t(proposal.actorOrigin==='agent'?'agentOrigin':proposal.actorOrigin==='human'?'manualOrigin':'personalOrigin')];
    if(proposal.reviewStatus==='pending_review')parts.push(t('pending'));
    return parts.join(' · ');
  }
  function appendPersonalProposals(parent,proposals){
    if(!proposals.length)return;
    const list=el('section','ps-personal-proposals'),articles=new Map();list.append(el('h2','minor-title',t('personalRelations')));
    for(const proposal of proposals){
      const article=el('article','ps-personal-proposal');articles.set(proposal.id,article);
      article.append(el('p','posture',proposalStatus(proposal)),el('p','body',proposalDisplay(proposal,locale())));
      const target=proposals.find(item=>item.id===proposal.targetId);
      if(target){const link=button(`${t('personalObjection')}: ${proposalDisplay(target,locale()).slice(0,110)}`,'text-button');link.addEventListener('click',()=>articles.get(target.id)?.scrollIntoView({block:'nearest'}));article.append(link);}
      appendPersonalGrounds(article,[proposal],'proposalGrounds');list.append(article);
    }
    parent.append(list);
  }
  function matForNode(node){return node?.materialId?previewMaterials.get(node.materialId):null;}
  const thoughtInk=role=>role==='objection'?'#f0ac9c':role==='thesis'?'#e7c880':'#a7dbc4';
  function liveWorkspaceNodes(){
    const ownerState=workspace?.getState?.()??personalState;
    personalState=ownerState;
    const byOwnerId=new Map((ownerState?.hypotheses??[]).map(item=>[item.id,item]));
    if(!byOwnerId.size&&!ownerState?.proposals?.length)return {nodes:[],edges:[],byOwnerId};
    const stored=new Map(state.nodes.map(node=>[node.id,node]));
    const boundKinds=readPersonalKinds(localStorage);
    const graphId=ownerId=>{
      const mapped=materializedHypotheses.get(ownerId);
      return mapped&&stored.has(mapped)?mapped:stored.has(ownerId)?ownerId:`personal:${ownerId}`;
    };
    const materialNodes=[],steps=canInquire?thoughtThreads(ownerState).steps:null;
    for(const hypothesis of byOwnerId.values()){
      const id=graphId(hypothesis.id),saved=stored.get(id);
      const position=personalPositions.get(id)??personalPositions.get(`personal:${hypothesis.id}`)??saved?.position??[((materialNodes.length%5)-2)*130,240+Math.floor(materialNodes.length/5)*115,25];
      const step=steps?.get(hypothesis.id),role=step?.role;
      const title=role&&role!=='thesis'?readingWord(role,locale())+' · '+hypothesis.body:hypothesisTitle(hypothesis,locale());
      materialNodes.push({...saved,id,kind:personalKind(hypothesis,boundKinds,saved?.kind),title,rawTitle:hypothesis.title,
        body:hypothesis.body,sourceIds:saved?.sourceIds??[],position,localOnly:true,workspaceHypothesisId:hypothesis.id,
        ownerType:'personal-hypothesis',major:true,color:role?thoughtInk(role):'#b3d9c4',personalRole:role,personalStep:step?.number,personalTarget:hypothesis.targetId});
    }
    const extraEdges=[];
    const resolve=id=>!id?null:byOwnerId.has(id)?graphId(id):state.nodes.find(node=>node.id===id||node.materialId===id)?.id;
    for(const hypothesis of byOwnerId.values()){
      const id=graphId(hypothesis.id),target=resolve(hypothesis.targetId);
      if(target&&target!==id)extraEdges.push({id:`personal-edge:${hypothesis.id}`,from:id,to:target,kind:'relates',label:copyLocale(locale)==='en'?localeText('Personal link',locale):'Личная связь',body:hypothesis.body,color:RELATIONS.relates.color,ownerType:'personal-hypothesis'});
      const from=resolve(hypothesis.fromId),to=resolve(hypothesis.toId);
      if(from&&to&&from!==to)extraEdges.push({id:`personal-relation:${hypothesis.id}`,from,to,kind:'relates',label:hypothesis.predicateLabel||(copyLocale(locale)==='en'?localeText('Personal relation',locale):'Личная связь'),body:hypothesis.body,color:RELATIONS.relates.color,ownerType:'personal-hypothesis'});
    }
    // An own reading set beside a reading stands linked to it, in the reader's own view only.
    for(const record of ownReadings.values()){
      if(!record.near||!byOwnerId.has(record.id))continue;
      const from=graphId(record.id),to=resolve(record.near.startsWith('material:')?record.near.slice(9):record.near);
      if(to&&to!==from)extraEdges.push({id:`personal-near:${record.id}`,from,to,kind:'relates',label:t('ownNearest'),color:RELATIONS.relates.color,ownerType:'personal-hypothesis'});
    }
    // These are projections of existing proposal relations, never new claims
    // written into the user's graph or admitted to the prepared library.
    for(const proposal of ownerState?.proposals??[]){
      if(proposal.kind!=='relation')continue;
      const from=resolve(proposal.fromId),to=resolve(proposal.toId);
      if(!from||!to||from===to)continue;
      const step=steps?.get(proposal.toId);
      if(step?.proposal===proposal){
        const objection=step.role==='objection';
        extraEdges.push({id:'personal-proposal:'+proposal.id,from,to,kind:'relates',
          label:readingWord(objection?'objected':'revised',locale()),proposalId:proposal.id,
          personalRole:step.role,color:thoughtInk(step.role),ownerType:'personal-hypothesis'});
        continue;
      }
      const revision=proposal.id.startsWith('revision-link');
      const objection=proposal.id.startsWith('objection-link'),kind='relates';
      extraEdges.push({id:`personal-proposal:${proposal.id}`,from,to,kind,label:copyLocale(locale)==='en'?(revision?'Receives a reply or revision':objection?'Has an objection':'Personal relation'):(revision?'Получает ответ или пересмотр':objection?'Имеет возражение':'Личная связь'),body:proposalDisplay(proposal,locale()),proposalId:proposal.id,color:RELATIONS[kind].color,ownerType:'personal-hypothesis'});
    }
    return {nodes:materialNodes,edges:extraEdges,byOwnerId};
  }
  function connectPersonalNodes(fromId,toId,kind,reason){
    const before=graphState(),nextBindings=[];
    const candidate=createConstructorModel(library,{storage:null});
    try{
      candidate.importPacket(model.exportPacket());
      const materialize=id=>{
        const node=before.nodes.find(item=>item.id===id);
        if(!node)throw new Error('A selected thought is no longer available.');
        if(node.routeContext)return candidate.addMaterial(node.materialId);
        if(node.ownerType!=='personal-hypothesis'||state.nodes.some(item=>item.id===id))return id;
        const graphId=candidate.addDraft({kind:node.kind,title:node.rawTitle??node.title,body:node.body,position:node.position});
        nextBindings.push([node.workspaceHypothesisId,graphId]);return graphId;
      };
      const from=materialize(fromId),to=materialize(toId),edgeId=candidate.connect(from,to,kind,reason);
      // Commit the fully validated operation once: cancellation and a failed
      // connection never materialize nodes, and one graph Undo reverses Save.
      model.importPacket(candidate.exportPacket());
      for(const [ownerId,graphId]of nextBindings)bindHypothesis(ownerId,graphId);
      saveOwnerBindings();reflect();checkGraphPersistence();return edgeId;
    }finally{candidate.dispose();}
  }
  function graphState(){
    const nodes=[...state.nodes],edges=[...state.edges],owner=liveWorkspaceNodes();
    const nodeIndex=new Map(nodes.map((node,index)=>[node.id,index]));
    // An open branch and the scale of time both read prepared material the saved graph may not hold yet.
    const context=[];
    const coreViewContext=coreContext(core,{materialId:selected?.replace(/^material:/,''),edgeId:selectedEdge,chainId:routes.find(item=>item.id===route?.id)?.coreChainId});
    context.push(...coreViewContext.materialIds);
    if(route?.source==='atlas')for(const step of routes.find(item=>item.id===route.id)?.steps??[])context.push(step.nodeId??step.graphNodeId);
    if((lens==='tree'||GATHERING.has(lens))&&treeLayout)context.push(...treeLayout.positions.keys());else if(measuredData(lens))context.push(...starIds);
    if(context.length){
      for(const materialId of context){const material=materials.get(materialId),id=graphIdForMaterial(materialId);if(!material||nodeIndex.has(id))continue;
        const node={id,materialId,kind:material.kind,title:tr(material.title,locale()),body:tr(material.body,locale()),position:material.position??[0,0,0],sourceIds:[],routeContext:true};
        nodeIndex.set(id,nodes.length);nodes.push(node);}
      const existing=new Set(edges.map(edge=>edge.id));
      for(const edge of [...(atlas.edges??[]),...coreViewContext.edges]){const from=graphIdForMaterial(edge.from),to=graphIdForMaterial(edge.to),id=`atlas:${edge.id}`;if(existing.has(id)||!nodeIndex.has(from)||!nodeIndex.has(to))continue;edges.push({...edge,id,from,to});existing.add(id);}
    }
    for(const node of owner.nodes){
      const index=nodeIndex.get(node.id);
      if(index===undefined){nodeIndex.set(node.id,nodes.length);nodes.push(node);}
      else nodes[index]={...nodes[index],...node};
    }
    const existingEdges=new Set(edges.map(edge=>edge.id));
    for(const edge of owner.edges)if(!existingEdges.has(edge.id))edges.push(edge);
    return {...state,nodes,edges};
  }
  function visibleState(current=graphState()){
    // A trace's lines exist only in the view that draws them.
    traceLinks.clear();
    // A route keeps showing the reader's own records about its stars, including one just written on a step.
    const measuredView=measuredData(lens),gathered=gatherView(),routePath=interaction||!compareBar.hidden?null:routeWithRecords(route?.path??null,current);
    const projected=makeLensView(current,library,{lens:measuredView||gathered?'tree':lens,enabled:enabled.size===relationKinds.length?null:enabled,path:routePath});
    // A chosen star brings its whole neighbourhood into a lens that groups: the links and stars the lens leaves out are
    // added where the tree has them, so the map never shows less of the star than its card does.
    if(selected&&!measuredView&&!gathered&&!routePath&&lens!=='tree'&&projected.nodes.some(node=>node.id===selected)){
      const whole=makeLensView(current,library,{lens:'tree',enabled:enabled.size===relationKinds.length?null:enabled});
      const have=new Set(projected.nodes.map(node=>node.id)),linked=new Set(projected.edges.map(edge=>edge.id));
      for(const edge of whole.edges){
        if(linked.has(edge.id)||(edge.from!==selected&&edge.to!==selected))continue;
        const missing=[edge.from,edge.to].filter(id=>!have.has(id)).map(id=>whole.nodes.find(node=>node.id===id));
        if(missing.some(node=>!node))continue;
        projected.nodes.push(...missing);for(const node of missing)have.add(node.id);
        projected.edges.push(edge);linked.add(edge.id);
      }
    }
    const clusterNames=profile==='antiquity'?{routes:{title:{ru:'Ветви',en:'Branches'},subtitle:{ru:'Вопросы, с которых начинается исследование',en:'Questions where an inquiry begins'}}}:{};
    projected.clusters=(projected.clusters??[]).map(cluster=>({...cluster,title:tr(clusterNames[cluster.id]?.title??cluster.title,locale()),subtitle:tr(clusterNames[cluster.id]?.subtitle??cluster.subtitle,locale())}));
    projected.edges=projected.edges.map(edge=>{
      if(edge.personalRole)return {...edge,color:thoughtInk(edge.personalRole)};
      const next={...edge,label:isBasedOn(edge)?relationName(edge):humanEdgeLabel(edge)||humanEdgeLabel(atlasEdgeFor(edge.id))||relationName(edge)};
      const style=styleOf(edge.kind),word=relationWord(edge.kind);
      // Core verbs are the authored relation. A neutral visual family must
      // not replace them with a generic tag when the map compacts labels.
      if(edge.coreRecord)return {...next,dash:style.dash,weight:style.weight??1,tag:''};
      if(profile!=='antiquity'){
        // Every authored link names its kind on the map; its line and weight follow the kind's family.
        const tagged=!edge.ownerType&&edge.kind!=='contains'&&!!word&&next.label!==word;
        return {...next,dash:style.dash,weight:style.weight??1,...(tagged?{tag:word}:{})};
      }
      // Antiquity's authored transitions carry their kind as a word, a line pattern and a weight.
      const authored=isAuthoredTransition(edge);
      return {...next,color:edge.ownerType?edge.color:style.color??edge.color,dash:style.dash,weight:authored?style.weight:1,...(authored?{tag:word,baseAlpha:.42}:{})};
    });
    const routeIds=new Set(route?.path?.nodeIds??[]),selectedIds=new Set([selected].filter(Boolean));
    projected.nodes=projected.nodes.map(node=>{
      const material=matForNode(node);
      if(node.personalRole)return {...node,form:'personal',color:thoughtInk(node.personalRole),accessibilityLabel:node.title};
      if(node.ownerType==='personal-hypothesis')return {...node,title:node.title,body:node.body,form:'personal'};
      const next={...node,title:label(material)??node.title,color:node.color??material?.color,form:nodeForm({material,node})};
      // A move names its witness; in the crowded overview only the chosen move does.
      const line=profile==='antiquity'&&partName(profile,material,locale(),{moveIds})&&(routeIds.has(node.id)||selectedIds.has(node.id))?sourceLine(material,{materials:previewMaterials,entryByLegacyId:collectionByLegacyId,locale:locale()}):'';
      return line?{...next,subtitle:line,labelLines:2,labelMaxWidth:210,accessibilityLabel:`${label(material)} · ${line}`}:next;
    });
    if(lens==='time'&&timeline){if(volumeLens('time'))applyTimeVolume(projected);else applyTimeline(projected,routePath);}
    else if(lens==='space'&&geography){if(volumeLens('space'))applyVolume(projected,spaceVolumeNow());else applyPlane(projected);}
    else if(lens==='proximity'&&proximityLens)applyProximity(projected);
    else if(lens==='tree'&&treeLayout)applyTree(projected);
    else if(gathered)applyGathering(projected,gatheringNow(lens));
    else applyDepth(projected);
    if(profile==='population')dotMembers(projected);
    // A choice turns the space toward itself on the lenses that group; a measure keeps its axes, a route its way and a
    // comparison or a new link its stars where the reader set them.
    aspect=null;
    if(!measuredView&&!gathered&&!treeView()&&!routePath&&!interaction&&compareBar.hidden&&(selected||selectedEdge)){
      // A free area too narrow for rows on both sides of the star holds the aspect in one column.
      // Rows past what its height holds close into their families; a column, whose names take two lines, keeps wider rows.
      let narrow=false,budget=Infinity,width=Infinity;try{const area=freeArea({width:shell.clientWidth,height:shell.clientHeight});width=area.right-area.left;narrow=width<Math.max(1000,(area.bottom-area.top)*1.2);budget=narrow?Math.max(3,Math.floor((area.bottom-area.top-90)/40)):Math.max(5,Math.floor((area.bottom-area.top-60)/28));}catch{}
      const turned=aspectLayout(projected,{nodeId:selected,edgeId:selectedEdge,open:aspectOpen,narrow,budget,width,label:value=>tr(value,locale())});
      if(turned.aspect){Object.assign(projected,turned);aspect=turned.aspect;}
    }
    // A new record rises out of what it is about, and a star a thread brings in out of the star it was followed from.
    if(rising.size)projected.nodes=projected.nodes.map(node=>rising.has(node.id)?{...node,from:rising.get(node.id)}:node);
    if(selectedEdge)projected.selectedEdgeId=selectedEdge;
    return projected;
  }
  // A space that groups is read in depth as its bonsai declares, by the step of interpretation; see space-depth.mjs.
  const depth=depthOf(profile);
  // The aspect the view was last turned to, and the focus it was last framed for.
  // The family of links the reader opened on each side of the aspect; a new choice closes them.
  let aspect=null,aspectKey='',aspectOpen={};
  function applyDepth(projected){
    const laid=depthLayout(projected.nodes,{stepOf:node=>ladderRung({material:matForNode(node),node}),depth,locale:locale()});
    projected.nodes=laid.nodes;projected.planes=laid.planes;
  }
  // ── The play of knowing: nothing is scored and nothing hidden; what grows is the reader's own understanding. ──
  const rising=new Map();
  const playEdges=()=>{
    const out=(atlas.edges??[]).map(edge=>({from:graphIdForMaterial(edge.from),to:graphIdForMaterial(edge.to),kind:edge.kind}));
    for(const edge of state.edges??[])if(!edge.ownerType)out.push({from:edge.from,to:edge.to,kind:edge.kind});
    return out;
  };
  const materialOfGraph=id=>typeof id==='string'&&id.startsWith('material:')?materials.get(id.slice(9))??previewMaterials.get(id.slice(9))??null:null;
  const rungOfGraph=id=>{const material=materialOfGraph(id);return material?ladderRung({material,node:{kind:material.kind}}):null;};
  // From the chosen star on the whole tree, threads lead into the dark toward the stars the space does not hold yet.
  const threadKinds=new Map();
  function darkThreads(id){
    if(lens!=='tree'||treeView()||measuredLens(lens)||route?.path||interaction||!compareBar.hidden||!id||!materialOfGraph(id))return [];
    const current=graphState();
    const held=new Set(current.nodes.map(node=>node.id));
    const positionOf=graphId=>{const node=current.nodes.find(item=>item.id===graphId);if(Array.isArray(node?.position))return node.position;const position=materialOfGraph(graphId)?.position;return Array.isArray(position)&&position.length>=2?position:null;};
    return threadsIntoDark(id,{edges:playEdges(),shown:held,positionOf}).filter(thread=>materials.has(thread.id.slice(9))).map(thread=>{threadKinds.set(`thread:${thread.id}`,thread.kind);return {id:`thread:${thread.id}`,from:id,direction:thread.direction,color:styleOf(thread.kind)?.color??RELATIONS[thread.kind]?.color,label:`${label(materialOfGraph(thread.id))} · ${t('threadNote')}`};});
  }
  function threadHint(threadId){
    const graphId=String(threadId).replace(/^thread:/,''),material=materialOfGraph(graphId);if(!material)return null;
    const kind=threadKinds.get(threadId);
    return {eyebrow:[kind?relationWord(kind):'',kindName(material.kind)].filter(Boolean).join(' · '),title:keepDots(label(material)),lines:[t('threadNote')]};
  }
  // A star brought into the space comes with its prepared links to the stars the space already holds,
  // as growing a branch brings them, so the thread it was followed by stays drawn.
  function growWith(materialId){
    const held=new Set(state.nodes.map(node=>node.materialId).filter(Boolean));held.add(materialId);
    const edgeIds=(atlas.edges??[]).filter(edge=>edge.id&&((edge.from===materialId&&held.has(edge.to))||(edge.to===materialId&&held.has(edge.from)))).map(edge=>edge.id);
    model.growAtlas({nodeIds:[materialId],...(edgeIds.length?{edgeIds}:{})});state=model.getState();
    return graphIdForMaterial(materialId);
  }
  // Following a thread brings its star into the space, out of the star it was followed from.
  function followThread(threadId){
    const graphId=String(threadId).replace(/^thread:/,''),materialId=graphId.slice(9),from=selected;
    // The rising is set before the star exists: adding it draws the space at once.
    if(from)rising.set(graphId,from);
    try{const added=growWith(materialId);selectActual(added);notifyGraphResult(t('threadAdded'));reflect();sky?.reveal(added);}
    catch(error){rising.delete(graphId);notify(displayPublicError(error,locale));}
  }
  // Your own reading first. Where a step or a riddle asks, one line of your own is written before the readings open;
  // it becomes your star in front of what it is about, and can then stand beside the reading you find nearest.
  // The record keeps your words and what they are about; where it stands, and beside which reading, is your view of it.
  const ownKey=`tos.public-research.own-readings.v1.${profile}`,ownReadings=new Map(),ownDrafts=new Map();
  try{const saved=JSON.parse(localStorage.getItem(ownKey)||'{}');if(object(saved))for(const [key,value]of Object.entries(saved)){const record=typeof value==='string'?{id:value}:object(value)&&typeof value.id==='string'?{id:value.id,...(typeof value.near==='string'?{near:value.near}:{})}:null;if(record)ownReadings.set(key,record);}}catch{}
  const saveOwnReadings=()=>{try{localStorage.setItem(ownKey,JSON.stringify(Object.fromEntries(ownReadings)));}catch{}};
  const savePersonalPositions=()=>{try{localStorage.setItem(positionsKey,JSON.stringify(Object.fromEntries(personalPositions)));positionsPersistenceError=false;}catch{positionsPersistenceError=true;}};
  const hypothesesNow=()=>workspace?.getState?.()?.hypotheses??personalState?.hypotheses??[];
  const ownReadingOf=targetId=>{const record=ownReadings.get(targetId);return record?hypothesesNow().find(item=>item.id===record.id)??null:null;};
  // The star of a record: its graph node once it was joined to the graph, otherwise its own.
  const nodeOfOwn=id=>{const mapped=materializedHypotheses.get(id);return mapped&&state.nodes.some(node=>node.id===mapped)?mapped:state.nodes.some(node=>node.id===id)?id:`personal:${id}`;};
  const placeOfGraph=graphId=>graphState().nodes.find(node=>node.id===graphId)?.position??materialOfGraph(graphId)?.position??null;
  // After the block is drawn again, the keyboard is where it acted.
  function focusOwn(targetId,selector){requestAnimationFrame(()=>{const box=[...shell.querySelectorAll('.ps-own'),...(promptHost?.querySelectorAll('.ps-own')??[])].find(item=>item.dataset.target===targetId);box?.querySelector(selector)?.focus({preventScroll:true});});}
  function writeOwnReading(targetId,text){
    if(!workspace?.addHypothesis)return;
    const id=`space:${profile}:own:${crypto.randomUUID()}`,nodeId=`personal:${id}`,targetGraph=graphIdForMaterial(targetId),at=placeOfGraph(targetGraph);
    // Its place and its rising are set before the record exists, so the first view of it already stands in front of its question.
    if(at){personalPositions.set(nodeId,besidePosition(at,0));savePersonalPositions();}
    rising.set(nodeId,targetGraph);ownReadings.set(targetId,{id});saveOwnReadings();
    try{workspace.addHypothesis({id,kind:'interpretation',title:ownTitle(text),body:text,targetId});personalState=workspace.getState?.()??personalState;notifyGraphResult(t('ownWritten'));}
    catch(error){ownReadings.delete(targetId);saveOwnReadings();rising.delete(nodeId);notify(displayPublicError(error,locale));}
    reflect();focusOwn(targetId,'.ps-own-line');
  }
  // Setting your star beside a reading moves it there and links it to that reading in your view; the record itself is untouched,
  // so the workspace's own undo never splits it.
  function standNearest(targetId,readingGraph){
    const record=ownReadings.get(targetId),mine=ownReadingOf(targetId);if(!record||!mine)return;
    if((record.near??null)===(readingGraph??null))return;
    // A reading the space does not hold comes into it first, so the record can stand beside it and be linked to it.
    if(readingGraph&&!state.nodes.some(node=>node.id===readingGraph)){try{growWith(readingGraph.slice(9));}catch(error){notify(displayPublicError(error,locale));return;}}
    const nodeId=nodeOfOwn(mine.id),index=readingGraph?[...ownReadings.values()].filter(item=>item!==record&&item.near===readingGraph).length:0,at=placeOfGraph(readingGraph??graphIdForMaterial(targetId));
    if(at){personalPositions.set(nodeId,besidePosition(at,index));savePersonalPositions();}
    if(readingGraph)record.near=readingGraph;else delete record.near;saveOwnReadings();
    reflect();focusOwn(targetId,'.ps-own-choice[aria-pressed="true"]');
  }
  function ownReadingBlock(parent,targetId){
    if(!workspace?.addHypothesis||!targetId)return null;
    const targetGraph=graphIdForMaterial(targetId),mine=ownReadingOf(targetId),edges=playEdges();
    const around=readingsAround(targetGraph,{edges,rungOf:rungOfGraph}).filter(item=>materialOfGraph(item.id));
    const box=el('section','ps-own');box.dataset.state=mine?'written':'open';box.dataset.target=targetId;
    const nameOf=graphId=>keepDots(label(materialOfGraph(graphId)));
    const row=(graphId,small)=>{const b=button('','connection-target');b.append(el('small','',small),el('span','',nameOf(graphId)));b.addEventListener('click',()=>selectNode(graphId));return b;};
    if(!mine){
      const form=document.createElement('form');form.className='ps-own-form';
      const input=document.createElement('textarea');input.rows=2;input.maxLength=600;input.placeholder=t('ownPlaceholder');input.setAttribute('aria-label',t('ownPlaceholder'));
      // A line being written survives the column being drawn again, with its caret.
      const draft=ownDrafts.get(targetId);if(draft){input.value=draft.text;if(draft.focused)requestAnimationFrame(()=>{if(input.isConnected){input.focus({preventScroll:true});input.setSelectionRange(draft.start,draft.end);}});}
      const keep=()=>{ownDrafts.set(targetId,{text:input.value,start:input.selectionStart,end:input.selectionEnd,focused:document.activeElement===input});};
      input.addEventListener('input',keep);input.addEventListener('select',keep);input.addEventListener('keyup',keep);input.addEventListener('blur',()=>{const value=ownDrafts.get(targetId);if(value)value.focused=false;});
      const write=document.createElement('button');write.type='submit';write.className='primary ps-own-write';write.textContent=t('ownWrite');
      form.append(input,write);
      form.addEventListener('submit',event=>{event.preventDefault();const text=input.value.trim();if(!text){input.focus();return;}ownDrafts.delete(targetId);writeOwnReading(targetId,text);});
      // Enter writes the line; Shift+Enter breaks it.
      input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();form.requestSubmit();}});
      box.append(form);
      // The readings wait folded beneath, a click away, until you have written your own.
      if(around.length){const later=document.createElement('details');later.className='ps-own-around';later.append(el('summary','',`${t('ownAround')} · ${around.length}`));for(const item of around)later.append(row(item.id,relationWord(item.kind)||kindName(materialOfGraph(item.id)?.kind)));box.append(later);}
      parent.append(box);return box;
    }
    const own=button('','ps-own-line');own.append(el('span','eyebrow',t('ownMine')),el('span','ps-own-text',mine.body));
    own.addEventListener('click',()=>selectNode(nodeOfOwn(mine.id)));box.append(own);
    if(around.length){
      const near=el('div','ps-own-near');near.setAttribute('role','group');near.append(el('p','eyebrow',t('ownNearest')));
      const chosen=ownReadings.get(targetId)?.near??null;
      for(const item of around){const b=button('','ps-own-choice');b.append(el('span','',nameOf(item.id)),el('small','',relationWord(item.kind)||kindName(materialOfGraph(item.id)?.kind)));b.setAttribute('aria-pressed',String(chosen===item.id));b.addEventListener('click',()=>standNearest(targetId,chosen===item.id?null:item.id));near.append(b);}
      const none=button(t('ownNone'),'ps-own-choice ps-own-none');none.setAttribute('aria-pressed',String(!chosen));none.addEventListener('click',()=>standNearest(targetId,null));near.append(none);
      box.append(near);
      // What follows from standing there: what that reading rests on, and what disputes it.
      if(chosen&&materialOfGraph(chosen)){
        // A reading rests first on its grounds in the source, else on the sources it is linked to; it is disputed
        // by what answers it otherwise or puts it in question, and by the other reading authored against it.
        const reading=materialOfGraph(chosen),rests=el('div','ps-own-follows'),against=el('div','ps-own-follows');
        if(!appendGrounds(rests,reading?.inquiry?.grounds,reading?.id,el('p','eyebrow',t('ownRestsOn')))){const linked=restsOn(chosen,{edges,rungOf:rungOfGraph}).filter(materialOfGraph);if(linked.length){rests.append(el('p','eyebrow',t('ownRestsOn')));for(const id of linked)rests.append(row(id,t(`rung_${rungOfGraph(id)??'source'}`)));}}
        const others=disputes(chosen,{edges}).filter(id=>materialOfGraph(id)&&id!==targetGraph),counter=reading?.inquiry?.counterReading?.text;
        if(others.length||counter){against.append(el('p','eyebrow',t('ownDisputed')));for(const id of others)against.append(row(id,relationWord(edges.find(edge=>(edge.from===chosen&&edge.to===id)||(edge.to===chosen&&edge.from===id))?.kind)||''));if(counter)inquiryDetail(against,t('counterReading'),counter);}
        for(const part of [rests,against])if(part.childElementCount)box.append(part);
      }
    }
    parent.append(box);return box;
  }
  // ── The lenses that measure, in volume (space-volumes.mjs). A volume is worked out once for a language.
  const volumes=new Map();
  const volumeMemo=(key,make)=>{const id=`${key}:${locale()}`;if(!volumes.has(id))volumes.set(id,make());return volumes.get(id);};
  const timeVolumeNow=()=>volumeMemo('time',()=>timeVolume(timeline,{locale:locale()}));
  const spaceVolumeNow=()=>volumeMemo('space',()=>spaceVolume(geography,{xOfTime:id=>timeline?.xOf(id)??null,timeBounds:timeline?.bounds??null,timeLabels:timeline?.labels(locale())??[],basemap:geographyBackdrop(),locale:locale()}));
  function applyVolume(projected,volume){
    if(!volume){projected.nodes=[];projected.edges=[];projected.clusters=[];return;}
    const place=node=>node.materialId?volume.positions.get(node.materialId):null;
    projected.nodes=projected.nodes.filter(node=>place(node)).map(node=>({...node,position:[...place(node)]}));
    // A volume keeps its measure clear: a link shows while one of its stars is pointed at or chosen, as on the tree.
    const ids=new Set(projected.nodes.map(node=>node.id));projected.edges=projected.edges.filter(edge=>ids.has(edge.from)&&ids.has(edge.to)).map(edge=>edge.highlight?edge:{...edge,latent:true});
    scaleChoice=selected;projected.clusters=[...volume.names];projected.backdrop=volume.lines;
  }
  // Time in volume keeps the trace of a concept: a thread through the stars that carry it, in the order of the years.
  function applyTimeVolume(projected){applyVolume(projected,timeVolumeNow());if(traceConcept)traceThrough(projected,[],null);}

  // ── The lenses that gather, in volume. A form is worked out once for a language, from the tree's stars and their links.
  // How far a star stands from the text: the text and its people, the readings, the concepts and images, the questions.
  const GATHER_TIER={work:0,chapter:0,passage:0,version:0,author:0,translator:0,era:0,school:0,step:1,concept:2,term:2,image:2,figure:2,question:3,branch:3};
  const GROUNDING=new Set(['supports','develops','interprets','echoes','image-presents-conception','thought-uses-image']),OPPOSING=new Set(['contrasts','questions']);
  function gatheringNow(id){const key=`${id}:${locale()}`;if(!gatherings.has(key))gatherings.set(key,gatheringFor(id));return gatherings.get(key);}
  const coreMaterial=key=>core?.materialIds instanceof Map?core.materialIds.get(key):core?.materialIds?.[key];
  // The links between the tree's stars by their material, once each: the core's with its verdict, the tree's, the atlas's.
  let gatherLinksMemo=null;
  function gatherLinks(){
    if(gatherLinksMemo)return gatherLinksMemo;
    const out=[],seen=new Set(),add=(from,to,kind,verdict=null)=>{if(!from||!to||from===to||!treeLayout.roles.has(from)||!treeLayout.roles.has(to))return;const key=`${from}|${to}|${kind}`;if(seen.has(key))return;seen.add(key);out.push({from,to,kind,verdict});};
    for(const link of core?.links??[])add(coreMaterial(link.from),coreMaterial(link.to),String(link.relation??'').replace(/^tos\.relation\./,''),link.assessment?.verdict??null);
    for(const edge of treeLayout.edges)add(edge.from,edge.to,edge.kind);
    for(const edge of [...(atlas.edges??[]),...(core?.edges??[])])add(edge.from,edge.to,edge.kind);
    return gatherLinksMemo=out;
  }
  function gatheringFor(id){
    if(!treeLayout)return null;
    const stars=[...treeLayout.roles.keys()],role=star=>treeLayout.roles.get(star)??null,links=gatherLinks();
    const names=new Map((timeline?.labels?.(locale())??[]).map(item=>[item.id,item.title]));
    if(id==='sources'&&timeline?.kind==='book')return bookSpiral({stars,chapterOf:star=>timeline.placeOf(star),rungOf:star=>GATHER_TIER[role(star)]??1,chapterName:chapter=>names.get(`time:ch${chapter}`)??String(chapter),partName:part=>names.get(`time:part${part}`)??String(part)});
    if(id==='sources'&&profile==='aesthetics')return colonnade({authors:aestheticsSourceGroups({library,chronology:bonsai.chronology})});
    if(id==='sources'){
      // A passage, a version and a reading belong to the work that contains or translates them, a work to its author.
      const parent=new Map();for(const edge of treeLayout.edges)if((edge.kind==='contains'||edge.kind==='translates')&&!parent.has(edge.to))parent.set(edge.to,edge.from);
      const workOf=star=>{let at=parent.get(star);for(let k=0;at&&role(at)!=='work'&&k<4;k++)at=parent.get(at);return role(at)==='work'?at:null;};
      const authors=new Map(),works=new Map(),loose=[];
      const workEntry=work=>{if(!works.has(work)){const author=role(parent.get(work))==='author'?parent.get(work):null;if(!authors.has(author))authors.set(author,[]);const entry={id:work,up:[],front:[]};authors.get(author).push(entry);works.set(work,entry);}return works.get(work);};
      for(const star of stars){
        const r=role(star);
        if(r==='author'){if(!authors.has(star))authors.set(star,[]);}
        else if(r==='work')workEntry(star);
        else if(r==='passage'||r==='version'||r==='step'){const work=workOf(star);if(work)workEntry(work)[r==='step'?'front':'up'].push(star);else loose.push(star);}
        else if(r==='translator')loose.push(star);
      }
      // Authors stand in the order of their lives, else of their earliest writing, and works in the order of their writing.
      const earliest=list=>{const xs=list.map(star=>timeline?.xOf?.(star)).filter(Number.isFinite);return xs.length?Math.min(...xs):Infinity;};
      const workAt=work=>earliest([work.id,...work.up,...work.front]);
      const lifeAt=author=>{const life=timeline?.lifeSpan?.(String(author).replace(/^.*:/,''))??timeline?.lifeSpan?.(author);return life&&Number.isFinite(life.from)&&timeline.xOfYear?timeline.xOfYear(life.from):Infinity;};
      const list=[...authors].filter(([,own])=>own.length).map(([author,own])=>{own.sort((a,b)=>workAt(a)-workAt(b)||a.id.localeCompare(b.id));const life=author===null?Infinity:lifeAt(author);return {id:author,works:own,at:author===null?Infinity:Number.isFinite(life)?life:Math.min(...own.map(workAt))};}).sort((a,b)=>a.at-b.at||String(a.id).localeCompare(String(b.id)));
      return colonnade({authors:list,loose});
    }
    if(id==='meaning'){
      const material=star=>materials.get(star)??previewMaterials.get(star);
      const circles=new Map((atlas.clusters??[]).map(item=>[item.id,tr(item.title,locale())]));
      return meaningTiers({stars,tierOf:star=>GATHER_TIER[role(star)]??null,groupOf:star=>material(star)?.cluster??null,links,tierNames:[t('gatherText'),t('gatherReadings'),t('gatherConcepts'),t('gatherQuestions')],groupNames:circles});
    }
    if(id==='tensions'){
      // A star is disputed where a link opposes it or its reading is revised; what grounds, develops or echoes it stands with it.
      const pivots=new Map(),entry=star=>{if(!pivots.has(star))pivots.set(star,{id:star,grounds:[],against:[]});return pivots.get(star);};
      for(const link of links){
        if(role(link.from)==='branch'||role(link.to)==='branch')continue;
        if(OPPOSING.has(link.kind)||link.verdict==='revise'||link.verdict==='rejected'){entry(link.from).against.push(link.to);entry(link.to).against.push(link.from);}
        else if(GROUNDING.has(link.kind)&&link.verdict!=='reconstruction'){entry(link.from).grounds.push(link.to);entry(link.to).grounds.push(link.from);}
      }
      // A reading rests on the passage it reads; a concept is answered by the voices the book sets against it.
      for(const star of stars){const passage=role(star)==='step'?timeline?.timeOf?.(star)?.passageId:null,ground=passage&&[passage,`antiquity:catalog:${passage}`].find(item=>treeLayout.roles.has(item));if(ground&&pivots.has(star))pivots.get(star).grounds.push(ground);}
      for(const concept of core?.concepts??[])for(const voice of concept.counter_voices??[]){const a=coreMaterial(concept.id),b=coreMaterial(voice.speaker);if(a&&b&&role(a)&&role(b))entry(a).against.push(b);}
      return tensionScales({pivots:[...pivots.values()]});
    }
    if(id==='images'){
      const images=stars.filter(star=>role(star)==='image');if(images.length<2)return null;
      const reach=new Map(),near=new Map();
      for(const link of links)for(const [image,other] of [[link.from,link.to],[link.to,link.from]]){if(role(image)!=='image'||!['concept','figure','term'].includes(role(other)))continue;if(!near.has(other))near.set(other,new Set());if(!near.get(other).has(image)){near.get(other).add(image);reach.set(image,(reach.get(image)??0)+1);}}
      const most=Math.max(1,...reach.values()),parts=new Map();
      for(const star of stars){const place=timeline?.placeOf?.(star);if(place&&Number.isFinite(place.part)&&(!parts.has(place.part)||place.chapter<parts.get(place.part)))parts.set(place.part,place.chapter);}
      return imageDome({images:images.map(image=>({id:image,chapter:timeline?.placeOf?.(image)?.chapter??null,reach:(reach.get(image)??0)/most})),concepts:[...near].map(([concept,own])=>({id:concept,images:[...own],low:role(concept)==='figure'})),maxChapter:timeline?.domain?.max??80,chapterName:chapter=>names.get(`time:ch${chapter}`)??String(chapter),marks:[...parts].map(([part,chapter])=>({id:`part${part}`,chapter,title:names.get(`time:part${part}`)??String(part)}))});
    }
    return null;
  }
  // A form is a view as well: stars take its places, and its links wait until one of their stars is reached, except those
  // the form is about: the concepts' own links in the shells of meaning, the images' in their dome.
  function applyGathering(projected,gathering){
    const placed=placeRecords(projected,gathering.positions);
    const roleOf=id=>treeLayout.roles.get(id),tierOf=id=>GATHER_TIER[roleOf(id)]??0;
    const about=gathering.kind==='meaning'?(a,b)=>tierOf(a)>=2&&tierOf(b)>=2:gathering.kind==='images'?(a,b)=>roleOf(a)==='image'||roleOf(b)==='image':()=>false;
    projected.nodes=projected.nodes.filter(node=>placed.has(node.id)).map(node=>{const role=roleOf(node.materialId);return {...node,position:[...placed.get(node.id)],...(role?{labelFrom:gathering.lead?.has(node.materialId)?0:TREE_LABEL_FROM[role]??0,major:['author','figure','concept','branch','era','image'].includes(role)}:{})};});
    const shown=new Set(projected.nodes.map(node=>node.id)),materialOf=new Map(projected.nodes.map(node=>[node.id,node.materialId])),pairs=new Set();
    const atRest=edge=>about(materialOf.get(edge.from),materialOf.get(edge.to));
    projected.edges=projected.edges.filter(edge=>shown.has(edge.from)&&shown.has(edge.to)).map(edge=>{pairs.add(`${edge.from}|${edge.to}`);pairs.add(`${edge.to}|${edge.from}`);return edge.highlight?edge:atRest(edge)?{...edge,baseAlpha:.16}:{...edge,latent:true};});
    const all=enabled.size===relationKinds.length;
    for(const edge of treeLayout.edges){
      const from=graphIdForMaterial(edge.from),to=graphIdForMaterial(edge.to);
      if(!shown.has(from)||!shown.has(to)||pairs.has(`${from}|${to}`)||(!all&&!enabled.has(edge.kind)))continue;
      pairs.add(`${from}|${to}`);pairs.add(`${to}|${from}`);
      const style=styleOf(edge.kind),rest=about(edge.from,edge.to);
      projected.edges.push({id:edge.id,from,to,kind:edge.kind,routeStep:edge.routeStep,voice:edge.voice,label:tr(edge.label,locale()),color:style.color??RELATIONS[edge.kind]?.color,dash:style.dash,weight:1,...(rest?{baseAlpha:.16}:{latent:true})});
    }
    scaleChoice=selected;
    projected.clusters=gathering.names.map(name=>({...name}));projected.backdrop=gathering.lines;projected.shade=gathering.shade??null;
  }
  // Time is a view: stars take places the scale gives them, the saved graph keeps its own.
  function applyTimeline(projected,routePath){
    const current=stepView(routePath)?routes.find(item=>item.id===route.id):null;
    const stepIds=current?(current.steps??[]).map(step=>step.nodeId??step.graphNodeId).filter(Boolean):null;
    const steps=stepIds?stepTimeline(stepIds,id=>timeline.xOf(id)):null;
    const place=node=>node.materialId?(steps?steps.get(node.materialId):timeline.positions.get(node.materialId)):null;
    projected.nodes=projected.nodes.filter(node=>place(node)).map(node=>({...node,position:[...place(node)]}));
    const ids=new Set(projected.nodes.map(node=>node.id));projected.edges=projected.edges.filter(edge=>ids.has(edge.from)&&ids.has(edge.to));
    // An open branch reads top to bottom in its own order, so the rows' names and threads step aside.
    const labels=timeline.labels(locale(),{laneWidth:laneStrip()-24}).filter(label=>!steps||(label.variant!=='lane'&&label.variant!=='thread'));
    // The chosen move shows on the scale the span its writing is dated to, in the bonsai's own kind of dating.
    scaleChoice=selected;
    const chosen=projected.nodes.find(node=>node.id===selected),span=chosen&&timeline.kind==='years'?timeline.spanOf(chosen.materialId):null;
    if(span){
      const time=timeline.timeOf(chosen.materialId),work=time?.workId?collectionByLegacyId.get(time.workId):null,own=datingWords(time.composition);
      const words=`${own?.when||formatYears(span,locale())}${own?.kind==='relative-life'||own?.kind==='relative-activity'?` · ${own.context}`:''}`;
      const xs=[timeline.xOfYear(span.from),timeline.xOfYear(span.to)];
      labels.push({id:'time:span',variant:'span',strip:timeline.rows.side,span:xs,title:`${work?`${quote(tr(work.title,locale()))} · `:''}${words}`,subtitle:'',maxWidth:360,center:[(xs[0]+xs[1])/2,0,0]});
    }
    if(traceConcept)traceThrough(projected,labels,span);
    projected.clusters=labels;
  }
  // A traced concept joins the stars that carry it in the order of the scale; the rest step back.
  function conceptsOfStar(materialId){
    if(profile==='aesthetics')return materials.get(materialId)?.concepts??[];
    if(profile==='antiquity')return passageOf(materialId)?.concepts??[];
    const own=materials.get(materialId)?.kind==='concept'?[materialId]:[];
    return [...own,...(atlas.edges??[]).filter(edge=>edge.kind!=='contains'&&(edge.from===materialId||edge.to===materialId)).map(edge=>edge.from===materialId?edge.to:edge.from).filter(id=>materials.get(id)?.kind==='concept')];
  }
  function traceableConcepts(){
    const counts=new Map();for(const id of starIds)for(const concept of new Set(conceptsOfStar(id)))counts.set(concept,(counts.get(concept)??0)+1);
    const title=id=>profile==='antiquity'?collectionByLegacyId.get(id)?.title:profile==='aesthetics'?materials.get(`aesthetics:catalog:${id}`)?.title:materials.get(id)?.title;
    return [...counts.entries()].filter(([,n])=>n>=2).map(([id,n])=>({id,n,title:title(id)??id})).sort((a,b)=>b.n-a.n||tr(a.title,locale()).localeCompare(tr(b.title,locale())));
  }
  // The trace's lines by id: a chosen one names its concept and its two ends, whatever colons their ids hold.
  const traceLinks=new Map();
  const traceName=concept=>tr(traceableConcepts().find(item=>item.id===concept)?.title,locale())||concept;
  function traceThrough(projected,labels,chosenSpan){
    const members=new Set(projected.nodes.filter(node=>conceptsOfStar(node.materialId).includes(traceConcept)).map(node=>node.id));
    if(!members.size)return;
    // A star off the scale carries the concept too, but has no place in its order: it joins no line.
    const onScale=new Set(projected.nodes.filter(node=>members.has(node.id)&&!timeline.isOutside(node.materialId)).map(node=>node.id));
    const at=new Map(projected.nodes.map(node=>[node.id,node.position[0]])),line=trajectory([...onScale],id=>at.get(id));
    projected.nodes=projected.nodes.map(node=>members.has(node.id)?{...node,prominent:true}:{...node,dim:true});
    for(const [from,to] of line.links){const id=`trace:${traceConcept}:${from}:${to}`;traceLinks.set(id,{concept:traceConcept,from,to});projected.edges.push({id,from,to,kind:'relates',label:t('traceLink'),color:'#efd28a',dash:'dotted',weight:1.5,highlight:true});}
    if(!chosenSpan&&line.ids.length>1){
      const xs=[at.get(line.ids[0]),at.get(line.ids.at(-1))];
      labels.push({id:'time:trace',variant:'span',strip:timeline.rows.side,span:xs,title:`${t('traceLabel')} ${quote(traceName(traceConcept))} · ${members.size}`,subtitle:'',maxWidth:360,center:[(xs[0]+xs[1])/2,0,0]});
    }
  }
  // The tree is a view as well: every star of the bonsai stands where the tree grows it.
  const TREE_LINES={root:{color:'#8ea2ba',alpha:.5,weight:1.7},ground:{color:'#8ea2ba',alpha:.55,weight:1.6},era:{alpha:.8,weight:3},trunk:{color:'#9fb3cc',alpha:.67,weight:3.2},limb:{alpha:.7,weight:7},bough:{alpha:.62,weight:3.8}};
  let treeLines=null;
  const treeBackdrop=()=>treeLines??=treeLayout.lines.map(line=>({...TREE_LINES[line.tone],...(line.color?{color:line.color}:{}),points:line.points}));
  // Noon is the night turned over; its links and lines are inked stronger, so that they stand as clearly on the day's paper.
  const inkTheme=()=>sky?.setInk?.(THEMES.find(theme=>theme.id===currentTheme())?.dark?1:1.7);
  // A reader may address a link as a whole. Anchor the note between
  // its visible endpoints without asserting two new relations to them.
  function placeRecords(projected,positions,atRoots=false){
    const placed=new Map(),centres=new Map(),beside=new Map();
    for(const node of projected.nodes){
      const at=node.materialId&&positions.get(node.materialId);
      if(at)placed.set(node.id,at);
    }
    let free=0;
    for(const node of projected.nodes){
      if(placed.has(node.id)||!(node.ownerType==='personal-hypothesis'||String(node.id).startsWith('personal:')))continue;
      const edge=projected.edges.find(item=>(item.from===node.id&&placed.has(item.to))||(item.to===node.id&&placed.has(item.from)));
      let anchor=edge?placed.get(edge.from===node.id?edge.to:edge.from):null;
      const target=!anchor&&node.personalTarget&&index?.get(node.personalTarget);
      if(target?.kind==='relation'){
        const a=placed.get(graphIdForMaterial(coreMaterial(target.record.from)));
        const b=placed.get(graphIdForMaterial(coreMaterial(target.record.to)));
        if(a&&b&&!centres.has(target.id))centres.set(target.id,a.map((x,i)=>(x+b[i])/2));
        anchor=centres.get(target.id);
      }
      if(anchor){
        const n=beside.get(anchor)??0;beside.set(anchor,n+1);
        // Turning to face a star hides radial offsets. Let a personal thread
        // grow across the line of sight, with siblings on alternate sides.
        if(node.personalRole){
          const yaw=Math.atan2(anchor[0],anchor[2]),side=n%2?-1:1;
          const across=side*(96+Math.floor(n/2)*42);
          placed.set(node.id,[anchor[0]+across*Math.cos(yaw),anchor[1]-64,anchor[2]-across*Math.sin(yaw)]);
          continue;
        }
        placed.set(node.id,[anchor[0]+22+n*14,anchor[1]-22-n*12,atRoots?0:anchor[2]]);
      }else if(atRoots)placed.set(node.id,[treeLayout.bounds.x[1]-90,-70-34*free++,0]);
    }
    return placed;
  }
  function applyTree(projected){
    projected.bonsai=true;
    const placed=placeRecords(projected,treeLayout.positions,true);
    projected.nodes=projected.nodes.filter(node=>placed.has(node.id)).map(node=>{
      const role=treeLayout.roles.get(node.materialId),side=treeLayout.sides.get(node.materialId);
      const glyph=starGlyph(kindOfStar(matForNode(node),node));
      return {...node,glyph,position:[...placed.get(node.id)],...(side?{labelSide:side}:{}),...(role?{labelFrom:profile==='aesthetics'&&role==='step'?Number.MAX_SAFE_INTEGER:TREE_LABEL_FROM[role]??0,major:['author','figure','concept','branch','era'].includes(role)}:{})};
    });
    // Only a branch's own transitions stand at rest; every other link waits until one of its stars is reached.
    const shown=new Set(projected.nodes.map(node=>node.id)),pairs=new Set();
    projected.edges=projected.edges.filter(edge=>shown.has(edge.from)&&shown.has(edge.to)).map(edge=>{pairs.add(`${edge.from}|${edge.to}`);pairs.add(`${edge.to}|${edge.from}`);return Number.isFinite(edge.baseAlpha)?edge:profile==='aesthetics'&&String(edge.id).includes('aesthetics:relation:')?{...edge,baseAlpha:.8}:{...edge,latent:true};});
    const all=enabled.size===relationKinds.length;
    for(const edge of treeLayout.edges){
      const from=graphIdForMaterial(edge.from),to=graphIdForMaterial(edge.to);
      if(!shown.has(from)||!shown.has(to)||pairs.has(`${from}|${to}`)||(!all&&!enabled.has(edge.kind)))continue;
      const style=styleOf(edge.kind),rest=Number.isFinite(edge.rest)?edge.rest:null;
      projected.edges.push({id:edge.id,from,to,kind:edge.kind,routeStep:edge.routeStep,voice:edge.voice,label:tr(edge.label,locale()),color:style.color??RELATIONS[edge.kind]?.color,dash:style.dash,weight:style.weight??1,via:edge.via,...(rest===null?{latent:true}:{baseAlpha:rest})});
    }
    scaleChoice=selected;
    projected.clusters=treeLayout.names.map(name=>({id:name.id,title:tr(name.title,locale()),subtitle:'',center:name.center,...(name.anchor?{guide:{point:name.anchor,color:name.color}}:{}),...(name.color?{color:paint(name.color)}:{}),tone:name.kind,...(name.kind==='stratum'?{variant:'edge'}:name.kind==='group'?{}:{recede:true}),...(name.kind==='path'?{yields:true}:{})}));
    projected.backdrop=treeBackdrop();
    projected.shade=treeShade();
  }
  // The Population's members are too many for a star each: in every lens they stand as dots on the sky, and a member
  // gets a star when it is chosen or compared, so its card, its threads and its name come with it.
  function dotMembers(projected){
    const keep=new Set([selected,...compareIds,...connectIds].filter(Boolean)),dots=[];
    projected.nodes=projected.nodes.filter(node=>{
      if(!String(node.materialId??'').startsWith('population:member:')||keep.has(node.id))return true;
      dots.push({id:node.id,position:node.position,kind:node.kind,title:label(matForNode(node)??node)});return false;
    });
    const starIds=new Set(projected.nodes.map(node=>node.id));
    projected.edges=projected.edges.filter(edge=>starIds.has(edge.from)&&starIds.has(edge.to));
    projected.points=dots;
  }
  // The tree's ground, where its shadow lies in the day: the centre and radius of its ground circle.
  let treeShadeMemo;
  function treeShade(){
    if(treeShadeMemo!==undefined)return treeShadeMemo;
    const ground=treeLayout.lines.find(line=>line.tone==='ground')?.points??[];
    if(ground.length<3)return treeShadeMemo=null;
    const center=[0,1,2].map(i=>ground.reduce((sum,p)=>sum+(p[i]??0),0)/ground.length);
    return treeShadeMemo={center,radius:Math.max(...ground.map(p=>Math.hypot(p[0]-center[0],(p[2]??0)-center[2])))};
  }
  // Space is a view as well: stars stand at the place of their writing, the saved graph keeps its own positions.
  function applyPlane(projected){
    const place=node=>node.materialId?geography.positions.get(node.materialId):null;
    projected.nodes=projected.nodes.filter(node=>place(node)).map(node=>({...node,position:[...place(node)]}));
    // A line joins two places on the map; a star without a place stands apart and draws none across it.
    const ids=new Set(projected.nodes.filter(node=>!geography.isOutside(node.materialId)).map(node=>node.id));projected.edges=projected.edges.filter(edge=>ids.has(edge.from)&&ids.has(edge.to));
    scaleChoice=selected;
    projected.clusters=geography.labels(locale());
    projected.backdrop=geographyBackdrop();
  }
  // The coastlines lie under the map of places in its own projection; computed once.
  let backdropLines=null;
  function geographyBackdrop(){return backdropLines??=clipLinesRight((bonsai?.basemap?.lines??[]).map(line=>line.map(point=>geography.toXY(point))),geography.map.x[1]);}
  // Proximity is measured from one star: the chosen one, else the open step, else the last centre.
  function nearCenterId(){
    const own=String(selected??'').replace(/^material:/,''),step=String(routeStepNode??'').replace(/^material:/,'');
    if(starSet.has(own))nearCenter=own;else if(!nearCenter&&starSet.has(step))nearCenter=step;
    return nearCenter??=starIds[0]??null;
  }
  const nearCriterion=()=>criteria.find(item=>item.id===criterion)??criteria[0];
  // A distance in words: the share in common for concepts and grounds, else the number with its unit in the right form.
  const UNIT_FORMS={relations:{ru:['шаг','шага','шагов'],en:['step','steps']},time:{ru:['год','года','лет'],en:['year','years']}};
  function nearValue(item,value){
    if(!Number.isFinite(value))return '';
    if(item.id==='concepts'||item.id==='grounds')return `${Math.round((1-value)*100)}\u00a0%`;
    const n=Math.round(value),forms=UNIT_FORMS[item.id],en=(copyLocale(locale())==='en');
    const word=forms?(en?localeText(forms.en[n===1?0:1],locale):forms.ru[n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2]):tr(item.unit,locale());
    return word?`${n}\u00a0${word}`:String(n);
  }
  function applyProximity(projected){
    const center=nearCenterId(),item=nearCriterion();
    if(!center||!item){projected.nodes=[];projected.edges=[];projected.clusters=[];return;}
    const nearLayout=proximityLayout({center,stars:starIds,distance:distances[item.id](center),groupOf:id=>nearGroupOf.get(id)??null,groups:nearGroups,integer:item.id==='relations'||item.id==='chapters'});
    // In volume the rings lie on the ground round the chosen star and the height is the time: earlier below, later above.
    if(volumeLens('proximity')){
      const volume=proximityVolume(nearLayout,{xOfTime:id=>timeline?.xOf(id)??null,format:value=>nearValue(item,value),locale:locale(),unmeasuredLabel:{ru:t('nearNotMeasured'),en:t('nearNotMeasured')},words:{earlier:t('nearEarlier'),later:t('nearLater')}});
      applyVolume(projected,volume);
      const ids=new Set(projected.nodes.map(node=>node.id));projected.edges=projected.edges.filter(edge=>ids.has(edge.from)&&ids.has(edge.to)&&(edge.from===graphIdForMaterial(center)||edge.to===graphIdForMaterial(center)));
      projected.nodes=projected.nodes.map(node=>node.materialId===center?{...node,prominent:true}:node);
      return;
    }
    const place=node=>node.materialId?nearLayout.positions.get(node.materialId):null;
    projected.nodes=projected.nodes.filter(node=>place(node)).map(node=>({...node,position:[...place(node)],...(node.materialId===center?{prominent:true}:{})}));
    const ids=new Set(projected.nodes.map(node=>node.id));projected.edges=projected.edges.filter(edge=>ids.has(edge.from)&&ids.has(edge.to)&&(edge.from===graphIdForMaterial(center)||edge.to===graphIdForMaterial(center)));
    scaleChoice=selected;
    projected.clusters=nearLayout.labels(locale(),{format:value=>nearValue(item,value),unmeasuredLabel:{ru:t('nearNotMeasured'),en:t('nearNotMeasured')}});
  }
  // A measuring lens fills its free area and shows its whole extent; other lenses frame the sky as the constructor does.
  function frameSky(){
    if(!sky)return;
    // The tree frames itself whole, or an open branch's moves where they grow on it, seen a little from above.
    if(treeView()){sky.setRest?.(null);sky.frame(profile==='aesthetics'?{x:treeLayout.bounds.x,y:treeLayout.bounds.y}:{});sky.turnTo?.(null,-.2);}
    // A lens that measures in volume is framed whole and seen from its own rest, a little from above and from its left.
    else if(volumeLens(lens)){const rest=VOLUME_REST[lens];sky.setRest?.(rest.yaw,rest.pitch);sky.frame();sky.turnTo?.(rest.yaw,rest.pitch);}
    // A lens that gathers is framed whole from the rest its form is best read from.
    else if(gatherView()){const rest=gatheringNow(lens).rest;sky.setRest?.(rest.yaw,rest.pitch);sky.frame();sky.turnTo?.(rest.yaw,rest.pitch);}
    else if(lens==='time'&&timeline)sky.frame({fill:true,x:timeline.bounds});
    // A plane keeps one unit on both axes: the map of places and the rings of proximity are never stretched.
    else if(lens==='space'&&geography)sky.frame({fill:true,plane:true,x:geography.bounds.x,y:geography.bounds.y});
    else if(lens==='proximity'&&proximityLens)sky.frame({fill:true,plane:true,x:[-NEAR_EXTENT,NEAR_EXTENT],y:[-NEAR_EXTENT,NEAR_EXTENT]});
    else{sky.setRest?.(null);sky.frame();if(aspect)sky.revealAll(aspect.ids);}
  }
  // An open branch or route on the scale of time reads in its own rows, top to bottom.
  function stepView(routePath=interaction||!compareBar.hidden?null:route?.path??null){return !!(routePath&&route?.source==='atlas');}
  // The rows' names keep a strip at the map's left, as wide as the longest name needs; an open branch has no such rows.
  // Its type follows the page's widths: 13px on a wide screen, 12px on a middle one, 11px on a phone.
  let laneMeasure=null;
  function laneStrip(){
    if(!(lens==='time'&&timeline)||stepView()||volumeLens('time'))return 0;
    const width=shell.clientWidth||innerWidth,[size,cap]=width>1180?[13,248]:width>760?[12,176]:[11,162];
    laneMeasure??=document.createElement('canvas').getContext('2d');if(!laneMeasure)return cap;
    laneMeasure.font=`${size}px ${getComputedStyle(shell).getPropertyValue('--ps-serif').trim()||'Georgia,serif'}`;
    const widest=Math.max(0,...timeline.lanes.map(lane=>laneMeasure.measureText(tr(lane.title,locale())).width));
    return Math.round(Math.min(cap,Math.max(72,widest+34)));
  }
  let sky,scaleChoice;
  const NEAR_EXTENT=530;
  // The layout a measuring lens shows, and the strip its scale keeps above the map.
  const layoutKind=()=>volumeLens(lens)?null:lens==='time'&&timeline?timeline.kind:lens==='space'&&geography?'plane':lens==='proximity'&&proximityLens?'proximity':null;
  const layoutStrip=()=>volumeLens(lens)?0:lens==='time'&&timeline?timeline.strip:lens==='space'&&geography?geography.strip:0;
  let shownView=null;
  // My sky (I1): what the person opened in the learning mode stands out in the original one, the rest steps back.
  const OWN_SKY_KEY=`tos.public-research.own-sky.v1.${profile}`;
  let ownSky=null,ownSkyOn=(()=>{try{return localStorage.getItem(OWN_SKY_KEY)==='on';}catch{return false;}})();
  function withOwnSky(view){
    if(!ownSkyOn||!ownSky?.known.size||!view)return view;
    const opened=new Set([...ownSky.known].flatMap(id=>[id,coreMaterial(id)].filter(Boolean)));
    const mine=node=>opened.has(node.materialId)||opened.has(String(node.id).replace(/^material:/,''))||opened.has(node.coreId);
    return {...view,nodes:view.nodes.map(node=>mine(node)?{...node,prominent:true,dim:false}:{...node,dim:true,prominent:false}),
      edges:view.edges.map(edge=>ownSky.found.has(edge.coreRecord?.id)?{...edge,highlight:true}:edge)};
  }
  // An agent's trial lens (L3): its members stand out, the rest steps back, and a chip names the lens until it is taken off.
  let trialLens=null;
  const trialChip=el('div','ps-trial-lens');trialChip.hidden=true;
  function withTrialLens(view){
    if(!trialLens||!view)return view;
    const mine=node=>trialLens.members.has(node.materialId)||trialLens.members.has(String(node.id).replace(/^material:/,''))||trialLens.members.has(node.coreId);
    return {...view,nodes:view.nodes.map(node=>mine(node)?{...node,prominent:true,dim:false}:{...node,dim:true,prominent:false})};
  }
  function setTrialLens(spec){
    if(!spec&&!trialLens)return false;
    trialLens=spec?{title:spec.title,members:new Set((spec.members??[]).flatMap(id=>[id,coreMaterial(id)].filter(Boolean)))}:null;
    if(!trialChip.isConnected)shell.append(trialChip);
    trialChip.hidden=!trialLens;trialChip.replaceChildren();
    if(trialLens){const off=button(t('trialLensOff'),'text-button');off.addEventListener('click',()=>setTrialLens(null));trialChip.append(el('span','ps-trial-name',`${t('trialLens')}: ${spec.title}`),off);}
    refreshSky();return Boolean(trialLens);
  }
  // An agent's routes (L4) join the stand's own and are walked by the same walker; each is the agent's proposal.
  // Routes from agents' work: the field's routes (L4) and replays of an agent's or a squad's work (C9), each group
  // replaced on its own.
  function setAgentRoutes(list,group='field'){
    for(let i=routes.length-1;i>=0;i--)if(routes[i].agent===group)routes.splice(i,1);
    for(const item of list??[])routes.push({...item,source:'atlas',agent:group,steps:(item.steps??[]).map(step=>({...step,nodeId:coreMaterial(step.nodeId)??step.nodeId}))});
    if(browsingRoutes||route)renderRoutes();return routes.filter(item=>item.agent===group).length;
  }
  // One highlight category at a time (A2): its links take brightness and line weight, the stars at their ends and its own
  // stars stand out, the rest steps back. The legend names what the channel shows.
  let highlight=null;
  function withHighlight(view){
    if(!highlight||!view)return view;
    const edges=view.edges.map(edge=>highlight.edges.has(edge.coreRecord?.id)||highlight.edges.has(edge.id)?{...edge,highlight:true}:edge);
    const ends=new Set(edges.filter(edge=>edge.highlight&&(highlight.edges.has(edge.coreRecord?.id)||highlight.edges.has(edge.id))).flatMap(edge=>[edge.from,edge.to]));
    const own=node=>ends.has(node.id)||highlight.nodes.has(node.materialId)||highlight.nodes.has(String(node.id).replace(/^material:/,''))||highlight.nodes.has(node.coreId);
    return {...view,edges,nodes:view.nodes.map(node=>own(node)?{...node,prominent:true,dim:false}:{...node,dim:true,prominent:false})};
  }
  // Agents at work by star (C7): {address: {count, roles}}, read from the journal's presence fold.
  let agentPresence=null;
  const agentsAtNode=node=>agentPresence&&node?agentPresence.get(node.coreId)??agentPresence.get(node.materialId)??agentPresence.get(String(node.id).replace(/^material:/,''))??agentPresence.get(node.id)??null:null;
  function withAgents(view){
    if(!agentPresence||!view)return view;
    return {...view,nodes:view.nodes.map(node=>{const agents=agentsAtNode(node);return agents?{...node,agents}:node;})};
  }
  // The same agents in the star's card (C3): who works here now, the way to the board that shows them all.
  function paintAgentsHere(id){
    const agents=agentsAtNode(graphState().nodes.find(node=>node.id===id));
    if(!agents)return;
    const line=el('p','ps-card-voices ps-agents-here');line.dataset.agents=String(agents.count);
    line.append(el('span','',`${t('agentsHere')}: ${agents.count}${agents.roles.length?` · ${agents.roles.slice(0,4).join(', ')}`:''}`));
    const board=button(t('agentsBoard'),'text-button');board.addEventListener('click',()=>shell.dispatchEvent(new CustomEvent('public-research-agents-board',{bubbles:true})));line.append(board);
    panelContent.prepend(line);
  }
  function setAgentPresence(value){
    if(!agentPresence&&!value?.size)return false;
    agentPresence=value&&value.size?new Map([...value].flatMap(([id,row])=>[[id,row],[coreMaterial(id),row]].filter(([key])=>key))):null;refreshSky();
    const here=panelContent.querySelector('.ps-agents-here');
    here?.remove();if(columnMode()==='node'&&selected)paintAgentsHere(selected);
    return Boolean(agentPresence);
  }
  function setHighlight(value){
    if(!value&&!highlight)return false;
    highlight=value?{edges:new Set(value.edges??[]),nodes:new Set([...(value.nodes??[])].flatMap(id=>[id,coreMaterial(id)].filter(Boolean)))}:null;
    refreshSky();return Boolean(highlight);
  }
  function setOwnSky(on){ownSkyOn=Boolean(on);try{localStorage.setItem(OWN_SKY_KEY,ownSkyOn?'on':'off');}catch{}shell.dataset.ownSky=String(ownSkyOn);notify(t(ownSkyOn?'ownSkyOn':'ownSkyOff'));refreshSky();}
  function refreshSky(){
    // The reader detaches the stand before closing its tools. Clearing a
    // highlight or a trial lens then must not rebuild the departing map.
    if(!sky||destroyed||!host.isConnected)return;
    sky.setCloseIn?.(treeView()||gatherView());sky.setZoomCeiling?.(treeView()||gatherView()?14:4);
    const current=graphState();
    let view=visibleState(current);
    // An aspect is framed whole once, when its choice is made: the chosen star or link and the rows beside it.
    const key=aspect?`${aspect.kind}:${aspect.focus.join('|')}`:'';
    const changed=key!==aspectKey;
    if(changed){const was=aspectKey,hadOpenRows=Object.values(aspectOpen).some(Boolean);aspectKey=key;aspectOpen={};
      // An aspect is read straight on; letting it go returns the space to its resting turn.
      if(aspect){sky.faceFront();if(hadOpenRows)view=visibleState(current);}else if(was)sky.turnToRest();}
    shownView=withAgents(withHighlight(withTrialLens(withOwnSky(view))));
    sky.update(shownView,Object.fromEntries(current.nodes.map(node=>[node.id,
      node.personalStep>1?node.personalStep+' · '+readingWord(node.personalRole,locale()):label(matForNode(node)??node)])));
    rising.clear();sky.select(selected);sky.selectEdge(selectedEdge);
    if(changed&&aspect)sky.revealAll(aspect.ids);
  }
  function reflect(){
    if(destroyed)return;state=model.getState();
    for(const b of shell.querySelectorAll('[data-space-action="lensInquiry"],[data-tool="lensInquiry"]'))b.hidden=!route;
    requestAnimationFrame(()=>{if(!destroyed)paintNear();});
    if(promptHost?.isConnected&&promptId)readingPrompt(promptHost,promptId);
    // The scale of time rearranges the map's frame: its tools join the heading and its strips take their room.
    const kind=layoutKind();if(kind)shell.dataset.scale=kind;else delete shell.dataset.scale;
    turnButton.hidden=measuredLens(lens);controlsButton.hidden=measuredLens(lens);
    if(measuredLens(lens)&&controls?.open)controls.close({remember:false});
    else if(!measuredLens(lens)&&controls&&!arriving&&!controlsDone&&!controlsTimer&&!controls.open)controlsTimer=setTimeout(()=>openControlsOnce(),900);
    refreshSky();
    // On a phone a chosen star takes the lower half: the card of the controls steps aside until the next visit.
    if(controls?.open){if(!desktop()&&(selected||selectedEdge||route))controls.close({remember:false});else placeControls();}
    undoButton.disabled=!model.canUndo();redoButton.disabled=!model.canRedo();
    if(!notify.timer)statusLabel.textContent=savedStatus();
    if(personal.hidden)renderColumn();
    renderOrientation();renderSearch();renderInteraction();
  }
  // The stars a lens would show (lens-preview.mjs), kept per state and language; the space lights them while the lens
  // is pointed at. The lens already chosen previews nothing.
  function lensMembersOf(id){
    if(memberState!==state){memberCache.clear();memberState=state;}
    const key=`${id}:${locale()}`;if(memberCache.has(key))return memberCache.get(key);
    const graph=graphState();
    const members=lensMembers(id,{graph,timeline,geography,starIds,gathering:gatherView(id)?gatheringNow(id):null,view:()=>makeLensView(graph,library,{lens:id})});
    memberCache.set(key,members);return members;
  }
  function previewLens(id){
    const next=id&&id!==lens?id:null;if(next===previewing)return;previewing=next;
    try{sky?.preview?.(next?lensMembersOf(next):null);}catch{sky?.preview?.(null);}
  }
  function chooseLens(item,refocus){previewLens(null);lens=item.id;delete lensRail.dataset.open;
      // An open branch reads on the tree, on the scale of time and on the map of places; other lenses look at the whole space.
      if(route&&!['tree','time','space'].includes(lens)){route=null;routeStepNode=null;shell.dataset.journey='false';}browsingRoutes=false;persistView();paintLenses();reflect();frameSky();
      // A chosen star the new lens does not show is let go, so its card does not speak of a star that is gone;
      // one it shows is brought into the free area.
      if(selected&&!shownView?.nodes?.some(node=>node.id===selected))closePanel();else if(selected)sky?.reveal(selected);
      // The lenses are drawn again; the keyboard stays on the one it chose.
      // A chosen lens folded out of sight (a phone's closed overflow) hands the keyboard to More; a visible one keeps it.
      if(refocus){const pressed=lensList.querySelector('.lens[aria-pressed="true"]');(pressed&&!pressed.getClientRects().length?lensList.querySelector('[data-more]'):pressed)?.focus({preventScroll:true});}}
  function paintLenses(){
    // The lenses are laid again: a lens pointed at before is gone, and so is its preview.
    lensAt.clear();previewLens(null);
    lensList.replaceChildren();
    // Lenses that only group come first; those that measure follow apart, and show their scale on the map.
    let previous=null;
    // A phone's navigation bar shows four lenses and "More" (Material 3 keeps three to five destinations in it); "More"
    // unfolds the others above the bar. A wide screen lists them all in its rail and never shows "More".
    const overflow=lenses.length>5;lensRail.dataset.overflow=String(overflow);if(!overflow)delete lensRail.dataset.open;
    for(const [rank,item] of lenses.entries()){
      const kind=item.positions?.positions==='measure'?'measure':'group';
      if(previous==='group'&&kind==='measure')lensList.append(el('span','ps-lens-divider'));previous=kind;
      const b=button('', 'lens');b.setAttribute('aria-pressed',String(lens===item.id));b.dataset.positions=kind;b.dataset.lens=item.id;if(overflow&&rank>=4)b.dataset.extra='true';
      b.append(hasIcon(item.id)?iconElement(document,item.id,'lens-icon',18):el('span','lens-icon',item.icon),el('span','lens-name',tr(item.title,locale())));
      setHint(b,tr(item.description,locale()));
      // A lens chosen by a pointer is lit at once, and the space is drawn for it after that frame is painted.
      b.addEventListener('click',event=>{
        const turn=++lensTurn,refocus=event.detail===0||lensList.contains(document.activeElement);
        const change=()=>{if(turn===lensTurn&&!destroyed)chooseLens(item,refocus);};
        if(event.detail>0&&typeof requestAnimationFrame==='function'&&item.id!==lens){
          for(const other of lensList.querySelectorAll('.lens'))other.setAttribute('aria-pressed',String(other===b||(other.dataset.more!==undefined&&b.dataset.extra==='true')));
          afterPaint(()=>{if(turn===lensTurn&&!destroyed)lensTransition(change);});return;}
        lensTransition(change);});
      // Pointing at a lens, or reaching it by the keyboard, lights in the space the stars it would show.
      // Only a hovering pointer or the keyboard previews a lens: a finger's tap chooses it, and a preview first would only delay the answer.
      b.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')lensAt.enter(item.id);});b.addEventListener('pointerleave',()=>lensAt.leave(item.id));
      b.addEventListener('focus',()=>{if(b.matches?.(':focus-visible')!==false)lensAt.focus(item.id);});b.addEventListener('blur',()=>lensAt.blur(item.id));
      lensList.append(b);}
    if(overflow){
      const chosenExtra=lenses.findIndex(item=>item.id===lens)>=4,more=button('','lens lens-more');more.dataset.more='true';
      more.setAttribute('aria-expanded',String(lensRail.dataset.open==='true'));more.setAttribute('aria-pressed',String(chosenExtra));
      more.setAttribute('aria-label',t('moreLensesLabel'));more.append(el('span','lens-icon','⋯'),el('span','lens-name',t('moreLenses')));
      more.addEventListener('click',()=>{const open=lensRail.dataset.open!=='true';if(open)lensRail.dataset.open='true';else delete lensRail.dataset.open;more.setAttribute('aria-expanded',String(open));if(open)lensList.querySelector('[data-extra]')?.focus({preventScroll:true});});
      lensList.append(more);
    }
    // On a phone the lenses scroll in one row; the chosen one stays in sight, also when a link opened it.
    const chosen=lensList.querySelector('[aria-pressed="true"]');
    if(chosen&&lensList.scrollWidth>lensList.clientWidth&&(chosen.offsetLeft<lensList.scrollLeft||chosen.offsetLeft+chosen.offsetWidth>lensList.scrollLeft+lensList.clientWidth))lensList.scrollLeft=chosen.offsetLeft-(lensList.clientWidth-chosen.offsetWidth)/2;
  }
  function paintRelations(){
    relationChips.replaceChildren();relationBar.dataset.filtered=String(enabled.size<relationKinds.length);
    const all=button(t('all'),'relation-chip');all.setAttribute('aria-pressed',String(enabled.size===relationKinds.length));all.addEventListener('click',()=>{enabled=new Set(relationKinds);reflect();paintRelations();});relationChips.append(all);
    for(const key of relationKinds){const value=styleOf(key),b=button(tr(value,locale()),'relation-chip');b.style.setProperty('--relation-color',paint(value.color));b.dataset.dash=value.dash??'solid';b.style.setProperty('--relation-weight',String(value.weight??1));if(value.hint)setHint(b,tr(value.hint,locale()));b.setAttribute('aria-pressed',String(enabled.has(key)));b.addEventListener('click',()=>{if(enabled.has(key))enabled.delete(key);else enabled.add(key);reflect();paintRelations();});relationChips.append(b);}
    // The legend also says what a star's form means: what the tree stands on, what is proposed, what is yours.
    const forms=el('div','ps-status-items');statusLegend.replaceChildren(el('span','ps-legend-title',t('statusTitle')),forms);
    for(const [form,key] of [['source','formSource'],['proposal','formProposal'],['personal','formPersonal']]){const chip=el('span','ps-form-chip');chip.dataset.form=form;setHint(chip,t(`${key}Hint`));chip.append(el('i'),el('span','',t(key)));forms.append(chip);}
  }
  // ------------------------------------------------------------ measure and completeness
  function openMeasure(){measureOpen=true;selectedEdge=null;browsingRoutes=false;personal.hidden=true;columnOpen=true;sky?.selectEdge(null);reflect();keepInColumn(panelContent.firstElementChild);}
  function bars(parent,title,rows,{total=null}={}){
    const box=el('section','ps-measure-block');box.append(el('h2','minor-title',title));
    const max=Math.max(1,total??Math.max(0,...rows.map(row=>row.n)));
    for(const row of rows){
      const line=el(row.action?'button':'div','ps-bar');if(row.action){line.type='button';line.addEventListener('click',row.action);}
      const whole=row.total??total,track=el('span','ps-bar-track'),fill=el('i');fill.style.width=`${Math.max(row.n?2:0,Math.round(row.n/(whole??max)*100))}%`;track.append(fill);
      line.append(el('span','ps-bar-label',row.label),track,el('span','ps-bar-n',row.total?`${row.n} / ${row.total}`:String(row.n)));
      if(row.detail)setHint(line,row.detail);
      box.append(line);
    }
    parent.append(box);
  }
  // A path drawn on a shared scale: each step at its value, joined in its own order; a step back is drawn apart.
  function sparkline(values,min,max){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),w=200,h=18,x=value=>4+(value-min)/Math.max(1e-9,max-min)*(w-8);
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.setAttribute('class','ps-spark');svg.setAttribute('aria-hidden','true');
    const line=(x1,x2,cls)=>{const l=document.createElementNS(ns,'line');l.setAttribute('x1',x1.toFixed(1));l.setAttribute('x2',x2.toFixed(1));l.setAttribute('y1',String(h/2));l.setAttribute('y2',String(h/2));l.setAttribute('class',cls);svg.append(l);};
    line(4,w-4,'ps-spark-base');
    const known=values.filter(Number.isFinite);
    for(let i=1;i<known.length;i++){const a=x(known[i-1]),b=x(known[i]);if(Math.abs(b-a)<.5)continue;const arc=document.createElementNS(ns,'path'),mid=(a+b)/2,lift=b<a?-6:6;arc.setAttribute('d',`M${a.toFixed(1)} ${h/2} Q${mid.toFixed(1)} ${h/2+lift} ${b.toFixed(1)} ${h/2}`);arc.setAttribute('class',b<a?'ps-spark-back':'ps-spark-step');svg.append(arc);}
    for(const value of known){const dot=document.createElementNS(ns,'circle');dot.setAttribute('cx',x(value).toFixed(1));dot.setAttribute('cy',String(h/2));dot.setAttribute('r','2');dot.setAttribute('class','ps-spark-dot');svg.append(dot);}
    return svg;
  }
  function pathRows(parent,title,rows,{min,max,ends}){
    const box=el('section','ps-measure-block');box.append(el('h2','minor-title',title));
    for(const row of rows){
      const item=routeItems().find(entry=>entry.source==='atlas'&&entry.id===row.id),b=button('','ps-path-row');
      const head=el('span','ps-path-head');head.append(el('span','ps-path-title',tr(row.title,locale())),el('span','ps-path-count',`${row.size}${row.returns?` · ↺ ${row.returns}`:''}`));
      b.append(head,sparkline(row.values,min,max));if(item)b.addEventListener('click',()=>{measureOpen=false;startRoute(item);});box.append(b);
    }
    const scale=el('div','ps-path-scale');scale.append(el('span','',ends[0]),el('span','',ends[1]));box.append(scale);
    parent.append(box);
  }
  function renderMeasure(){
    panelContent.replaceChildren(el('h1','',publicTitle()));
    const words=(prefix,map,order)=>order.filter(key=>map[key]).map(key=>({label:t(`${prefix}${key}`),n:map[key]}));
    if(profile==='antiquity'){
      const m=measureAntiquity({routes,entries:library.space?.collection??[],timeline,placeOf});if(!m)return;
      bars(panelContent,`${t('measureDating')} · ${countMoves(m.total)}`,words('measureKind_',m.dating.kinds,['date-assertion','interval-assertion','relative-phase','relative-life','relative-activity','unknown-date','none']),{total:m.total});
      bars(panelContent,t('measureCertainty'),words('certainty_',m.dating.certainty,['exact','approximate','uncertain','unknown']),{total:m.total});
      bars(panelContent,t('measureFooting'),words('footing_',m.dating.footing,['high','medium','low']),{total:m.total});
      if(geography)bars(panelContent,t('measurePlaces'),words('placeBasis_',m.places.bases,['composition','event','activity','unknown']),{total:m.total});
      bars(panelContent,t('measureEras'),m.eras.map(row=>({label:tr(row.title,locale()),n:row.n})),{total:m.total});
      // A concept opens its trace on the scale of time.
      bars(panelContent,t('measureConcepts'),m.concepts.map(row=>({label:tr(row.title,locale()),n:row.n,detail:t('traceTitle'),action:()=>{traceConcept=row.id;lens='time';measureOpen=false;persistView();paintLenses();reflect();frameSky();}})));
      const middle=id=>{const span=timeline.spanOf(id);return span?(span.from+span.to)/2:NaN;};
      pathRows(panelContent,t('measureBranches'),routes.map(item=>{const ids=(item.steps??[]).map(step=>step.nodeId??step.graphNodeId).filter(id=>timeline.positions.has(id)),row=m.branches.find(value=>value.id===item.id);return {id:item.id,title:item.title,size:countMoves(ids.length),returns:row?.returns??0,values:ids.map(middle)};}),
        {min:timeline.domain.min,max:timeline.domain.max,ends:timeline.scaleEnds(locale())});
      const gaps=el('section','ps-measure-block');
      const list=(title,rows)=>{if(!rows.length)return;gaps.append(el('h2','minor-title',title),el('p','ps-measure-list',rows.map(row=>`${quote(tr(row.title,locale()))} · ${row.n}`).join(' · ')));};
      list(t('measureLifeOnly'),m.gaps.lifeOnly);if(geography)list(t('measurePlaceless'),m.gaps.placeless);
      if(gaps.childElementCount)panelContent.append(gaps);
      extendMeasure();return;
    }
    const m=measureZarathustra({routes,timeline,book:bonsai?.chronology?.book,placeOf,materials:[...materials.values()]});if(!m)return;
    bars(panelContent,`${t('measureGrounding')} · ${m.total}`,[{label:t('measureInBook'),n:m.inBook},{label:t('measureOutside'),n:m.outside}],{total:m.total});
    // Each part says when and where it was written, as its bonsai dates and places it.
    const partWords=row=>{const span=row.writing?chronologyReader?.span(row.writing):null,place=row.writing?placesReader?.at(row.writing):null;return [span?formatYears({...span,certainty:'exact'},locale()):'',place?tr(placesReader.place(place.place)?.label,locale()):''].filter(Boolean);};
    if(m.chapters.total)bars(panelContent,`${t('measureChapters')} · ${m.chapters.cited} / ${m.chapters.total}`,m.parts.map(row=>({label:[`${copyLocale(locale)==='en'?localeText('Part',locale):'Часть'} ${['I','II','III','IV'][row.part-1]??row.part}`,...partWords(row)].join(' · '),n:row.cited,total:row.total})));
    if(m.outsideTexts.length)bars(panelContent,t('measureOutsideTexts'),m.outsideTexts.map(row=>({label:tr(atlas.references?.[row.ref]?.work,locale())||row.work||'—',n:row.n})));
    if(geography)bars(panelContent,t('measurePlaces'),words('placeBasis_',m.places.bases,['composition','event','activity','unknown']),{total:m.total});
    const chapterOf=id=>timeline.placeOf(id)?.chapter??NaN;
    pathRows(panelContent,t('measureRoutes'),routes.map(item=>{const ids=(item.steps??[]).map(step=>step.nodeId??step.graphNodeId).filter(id=>timeline.positions.has(id)),row=m.routes.find(value=>value.id===item.id);return {id:item.id,title:item.title,size:countSteps(row?.steps??ids.length),returns:row?.returns??0,values:ids.map(chapterOf)};}),
      {min:0,max:timeline.domain.max,ends:timeline.scaleEnds(locale())});
    extendMeasure();
  }
  function renderWelcome(){panelContent.replaceChildren();}
  function renderLensControls(mode){
    lensControls.replaceChildren();
    if(mode!=='measure'){if(lens==='time'&&timeline)appendTraceControls(lensControls);if(lens==='proximity'&&proximityLens)appendProximityControls(lensControls);}
    lensControls.hidden=!lensControls.childElementCount;
  }
  let traceOpen=false;
  function appendTraceControls(parent){
    const concepts=traceableConcepts();if(!concepts.length)return;
    const box=el('section','ps-trace');box.append(el('h2','minor-title',t('traceTitle')));
    // The most frequent concepts and the traced one show at once; the rest open on demand, or scroll in one row on a phone.
    const chips=el('div','ps-chip-row');chips.dataset.open=String(traceOpen);
    const extra=concepts.filter((concept,index)=>index>=6&&concept.id!==traceConcept).length;
    concepts.forEach((concept,index)=>{const chip=button('','ps-trace-chip');if(index>=6&&concept.id!==traceConcept)chip.classList.add('ps-chip-extra');chip.append(el('span','',tr(concept.title,locale())),el('small','',String(concept.n)));chip.setAttribute('aria-pressed',String(traceConcept===concept.id));chip.addEventListener('click',()=>{traceConcept=traceConcept===concept.id?null:concept.id;persistView();reflect();});chips.append(chip);});
    if(extra){const more=button(traceOpen?'−':`+${extra}`,'ps-trace-chip ps-chip-more');more.setAttribute('aria-expanded',String(traceOpen));more.setAttribute('aria-label',t('traceTitle'));more.addEventListener('click',()=>{traceOpen=!traceOpen;renderLensControls(columnMode());});chips.append(more);}
    box.append(chips);parent.append(box);
  }
  function appendProximityControls(parent){
    const item=nearCriterion(),box=el('section','ps-near');box.append(el('h2','minor-title',t('nearTitle')));
    const chips=el('div','ps-chip-row');chips.setAttribute('role','radiogroup');chips.setAttribute('aria-label',t('nearTitle'));
    for(const value of criteria){const chip=button(tr(value.label,locale()),'ps-near-chip');chip.setAttribute('role','radio');chip.setAttribute('aria-checked',String(value.id===item?.id));chip.setAttribute('aria-pressed',String(value.id===item?.id));setHint(chip,tr(value.measure,locale()));chip.addEventListener('click',()=>{criterion=value.id;persistView();reflect();
      // Another criterion lays the stars out anew, so the map is framed again around what it now shows.
      frameSky();if(selected)sky?.reveal(selected);});chips.append(chip);}
    box.append(chips);parent.append(box);
  }
  function ladderLine(rung){
    const wrap=el('p','ps-ladder');setHint(wrap,t('ladderHint'));wrap.setAttribute('aria-label',t('ladderLabel'));
    if(rung==='personal'){const item=el('span','ps-rung',t('rungPersonal'));item.setAttribute('aria-current','true');wrap.append(item);return wrap;}
    ['source','reading','comparison'].forEach((key,index)=>{if(index)wrap.append(el('span','ps-rung-sep','›'));const item=el('span','ps-rung',t(`rung_${key}`));item.dataset.rung=key;if(key===rung)item.setAttribute('aria-current','true');wrap.append(item);});
    return wrap;
  }
  const chronologyReader=bonsai?.chronology?readChronology(bonsai.chronology):null;
  // A star's facts sit under its title as short lines, each marked with its lens's sign:
  // ◷ when its text was written, ⌖ where, ⊙ how near it stands. Each opens to what it rests on.
  function datingWords(situationId){
    const situation=chronologyReader?.situation(situationId);if(!situation)return null;
    const span=chronologyReader.span(situationId),kind=datingKind(situationId,chronologyReader),dating=situation.dating;
    const anchor=dating?.kind==='relative-order'?chronologyReader.situation(dating.relative?.anchor_ref):null;
    const when=tr(situation.display,locale())||formatDating(dating,locale(),{span})||t('dateUnknown');
    // Antiquity's star already names its work; Zarathustra's star rests on a text it names here.
    const context=kind==='relative-phase'?tr(anchor?.label,locale()):kind==='relative-life'?t('duringLifeShort'):kind==='relative-activity'?t('duringActivityShort'):profile==='antiquity'?'':tr(situation.label,locale());
    return {situation,span,kind,when,context,certainty:span?.certainty??dating?.certainty};
  }
  function fact(icon,value,context,{kind=''}={}){
    const fold=document.createElement('details');fold.className='ps-fact';if(kind)fold.dataset.kind=kind;
    const summary=el('summary');summary.append(el('span','ps-fact-icon',icon),el('span','ps-fact-value',value));if(context)summary.append(el('span','ps-fact-context',context));
    const body=el('div','ps-fact-body');fold.append(summary,body);return {fold,body};
  }
  function sourceRow(parent,sources,extra=[]){
    const row=el('p','ps-fact-sources');
    for(const source of [...sources,...extra]){const link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=`${source.short} ↗`;setHint(link,source.title??'');row.append(link);}
    if(row.childElementCount)parent.append(row);
  }
  // A star's images live in the bonsai that owns it: a subject of the Antiquity collection in Antiquity's, on either stand
  // that shows it, a star of Zarathustra in Zarathustra's, named by its core record or, without one, by its own id, and a
  // record of the Aesthetics field in Aesthetics': an area, a concept, an author, a work or a reading.
  // They come after the card has drawn, into the place kept for them; a card that has moved on by then takes none.
  function mediaOwner(material){
    const id=material?.id;if(typeof id!=='string')return null;
    if(id.startsWith('antiquity:catalog:'))return {profile:'antiquity',subject:material.legacyId??id.slice('antiquity:catalog:'.length)};
    if(id.startsWith('antiquity:'))return null;
    const field=/^aesthetics:(catalog|route|reading):(.+)$/.exec(id);
    if(field)return {profile:'aesthetics',subject:material.legacyId??field[2]};
    if(id.startsWith('aesthetics:'))return null;
    return profile==='zarathustra'?{profile:'zarathustra',subject:material.coreId??id}:null;
  }
  // The map stays mounted while the reader inspects a route. Keep private readings
  // local to this stand instance, separate from the saved graph and the learning mode.
  let readingView;
  async function openReading(selection){
    const current=()=>!destroyed&&!shell.classList.contains('experience-space-inactive')&&
      (!selection.ground||columnOpen&&linkReading?.current===selection.ground);
    try{
      const {createReadingView}=await import('./reading-view.mjs');
      if(!current())return;
      readingView??=createReadingView({host:shell,core,locale,fragments,bench:benchView,controlPrefs,contextActions,
        crossings:bonsaiFor(profile)?.crossings?.items,
        onVisibility:open=>pauseMap('reader',open),
        openMaterial:id=>previewMaterial(id),routes,material:id=>previewMaterials.get(id),stepMaterial,stepWitnesses});
      await readingView.open(selection,current);
    }catch{if(current())notify(t('unavailable'));}
  }
  const readingName=()=>contextLabel('Карта чтения','Reading map');
  // The card opens its argument. A citation opens these exact words, even
  // when the displayed translation spans a longer sentence.
  function cardPassage(object,cite,chapter,tools,whole,ground,options){
    if(!core?.records[object]&&!ground)return;
    const origin={item:ground?.id??object,token:ground?.token??'',revision:index?.revision,...options};
    const address=passageAddress(cite,chapter),go=()=>void openReading(ground?{ground,passage:cite}:{object,passage:cite});
    const link=button(ground?readingName():readingName()+' · '+address,'text-button ps-fragment-map');
    link.addEventListener('click',go);
    whole.setAttribute('aria-label',t('fragmentWhole'));
    whole.textContent='↗ '+contextLabel('Глава','Chapter');
    const group=contextActions.attach(link,()=>{
      const text=wordsOf(cite,chapter),swap=tools.querySelector('.ps-fragment-swap');
      const actions=[{label:readingName(),run:go},{label:t('fragmentWhole'),run:()=>whole.click()}];
      if(swap)actions.push({label:swap.textContent,run:()=>swap.click()});
      if(ground){
        const current=()=>!destroyed&&linkReading?.current===ground&&tools.isConnected;
        const run=fn=>()=>void fn().catch(()=>{if(current())notify(t('unavailable'));});
        if(index?.get(ground.id))actions.push({label:readingWord('copyPlace',locale()),run:run(async()=>{
          const url=new URL(location.pathname,location.origin);
          url.search=new URLSearchParams({lang:resolveLocale(locale()),experience:'original',item:ground.id,
            revision:index.revision,ground:ground.token+(ground.original?'-de':'')});
          await copyText(shareableUrl(url));notify(contextLabel('Ссылка скопирована','Link copied'));
        })});
        if(benchView&&current())actions.push({label:readingWord('think',locale()),run:run(async()=>{
          const language=tools.parentElement.querySelector('blockquote')?.lang;
          const opened=await benchView.thinkAt(cite,language,api.getQuestion?.()??'',current,origin);
          if(!opened&&current())notify(t('unavailable'));
        })});
        if(addToQuestion&&current())actions.push({label:readingWord('ask',locale()),run:run(async()=>{
          const range=await fragments.sourceSelection(cite);
          const title=[ground.title,ground.label,address].join(' · ');
          if(!current()||!await addToQuestion(range,{title,current}))return;
          if(personal.hidden)togglePersonal();
          personal.scrollTop=0;question?.querySelector('textarea')?.focus({preventScroll:true});
        })});
      }
      return {caption:address+' · DE',title:chapterName(chapter,locale()),
        detail:text.length>160?text.slice(0,160).replace(/\s+\S*$/,'')+'…':text,actions};
    },{split:true});
    tools.prepend(group,whole);
    if(canInquire&&benchView&&(!ground||linkReading?.current===ground)){
      const action=button('','ps-inquiry-trigger');
      action.addEventListener('click',()=>void openThoughtInquiry({cite,origin},action));
      const host=ground?.actions??tools;
      host.querySelector('.ps-inquiry-trigger')?.remove();
      host.append(action);
      inquiryActions.set(action,{cite,origin});
      paintInquiryAction(action);
      if(!ground&&returnPlace?.item===origin.item&&sameSelection(returnPlace.cite,cite)){
        const pending=returnPlace;
        requestAnimationFrame(()=>{
          if(!action.isConnected||returnPlace!==pending)return;
          if(pending.original!==origin.original&&tools.querySelector('.ps-fragment-swap')){
            tools.querySelector('.ps-fragment-swap').click();return;
          }
          returnPlace=null;
          const part=tools.closest('.ps-fragment');
          for(let group=part?.closest('details');group;group=group.parentElement?.closest('details'))group.open=true;
          part?.scrollIntoView?.({block:'center',behavior:'instant'});
        });
      }
    }
  }
  function readingButton(parent,selection){
    const go=button(readingName()+' →','ps-reading-open');
    go.addEventListener('click',()=>void openReading(selection));
    if(selection.object){
      parent.querySelector('.ps-kernel-header')?.after(go);
      if(readingView?.returnFromStar(selection.object)){
        const back=button('↩ '+contextLabel('К месту на Древе','Back to the passage on the Tree'),'text-button ps-reading-resume');
        back.addEventListener('click',()=>void readingView.resumeSpace());go.before(back);
      }
    }
    else parent.append(go);
  }
  function appendMedia(parent,material){
    const owner=mediaOwner(material);if(!owner)return;
    const slot=el('div','ps-media-slot');parent.append(slot);
    void loadMedia(owner.profile).then(media=>{
      const items=media?.forSubject(owner.subject)??[];
      if(slot.isConnected&&items.length)mediaView.render(slot,items);else slot.remove();
    }).catch(()=>slot.remove());
  }
  // A link's images: its own, which the bonsai binds to the link, else those of its two ends, each under the end's name.
  function appendLinkMedia(parent,{own=null,ends=[]}){
    const owners=ends.map(material=>({material,owner:mediaOwner(material)})).filter(item=>item.owner);
    const ownOwner=own&&profile==='zarathustra'?{profile:'zarathustra',subject:own}:null;
    if(!owners.length&&!ownOwner)return;
    const slot=el('div','ps-media-slot');parent.append(slot);
    const profiles=[...new Set([...owners.map(item=>item.owner.profile),...(ownOwner?[ownOwner.profile]:[])])];
    void Promise.all(profiles.map(name=>loadMedia(name).then(media=>[name,media]))).then(pairs=>{
      const media=Object.fromEntries(pairs);
      const groups=linkGroups({
        own:ownOwner?media[ownOwner.profile]?.forSubject(ownOwner.subject)??[]:[],
        ends:owners.map(({material,owner})=>({label:label(material),items:media[owner.profile]?.forSubject(owner.subject)??[]})),
      });
      if(slot.isConnected&&groups.length)mediaView.renderStrip(slot,groups);else slot.remove();
    }).catch(()=>slot.remove());
  }
  function appendDating(parent,materialId){
    if(!materialId||!chronologyReader)return;
    const situationId=situationOf(materialId),words=situationId?datingWords(situationId):null;if(!words)return;
    const {fold,body}=fact('◷',words.when,words.context,{kind:words.kind});
    const said=[tr(words.situation.statement,locale()),tr(words.situation.note,locale())].filter(Boolean).join(' ');if(said)body.append(el('p','',said));
    if(words.situation.footing!=='high')body.append(el('p','ps-fact-footing',t(`dating_${words.situation.footing}`)));
    sourceRow(body,chronologyReader.sources(situationId));
    // A dating within a life or a phase shows that span too, with its own source.
    const authorId=profile==='antiquity'?timeline?.timeOf?.(materialId)?.authorId:null,lifeId=authorId?chronologyReader.lifeOf(authorId):null,life=lifeId?chronologyReader.span(lifeId):null;
    if(life){const line=el('p','ps-fact-life',`${tr(chronologyReader.situation(lifeId)?.label,locale())} · ${formatYears(life,locale())}`);body.append(line);sourceRow(body,chronologyReader.sources(lifeId));}
    parent.append(fold);
  }
  function appendPlace(parent,materialId){
    if(!materialId||!geography||!starSet.has(materialId))return;
    // An entry may name a place, or say why the sources leave it open.
    const entry=placeEntryOf(materialId),place=entry?.place?placesReader.place(entry.place):null;
    const {fold,body}=fact('⌖',place?tr(place.label,locale()):t('placeUnknown'),entry?.basis==='activity'&&place?t('placeActivityShort'):'',{kind:place?entry.basis:'unknown'});
    if(entry?.statement)body.append(el('p','',tr(entry.statement,locale())));
    if(entry?.footing&&entry.footing!=='high')body.append(el('p','ps-fact-footing',t(`dating_${entry.footing}`)));
    const situation=situationOf(materialId);
    sourceRow(body,situation?placesReader.sources(situation):[],(place?.gazetteer??[]).map(item=>({short:item.scheme==='pleiades'?'Pleiades':item.scheme==='wikidata'?'Wikidata':item.scheme,url:item.url,title:item.url})));
    if(!body.childElementCount)fold.classList.add('ps-fact-plain');
    parent.append(fold);
  }
  function appendDistance(parent,materialId){
    const center=nearCenterId(),item=nearCriterion();if(!materialId||!center||!item||!starSet.has(materialId))return;
    // Distances are measured here from the current centre, never read back from the map last drawn.
    const measure=distances[item.id](center),distanceOf=id=>{const value=measure(id);return Number.isFinite(value)?value:null;};
    // The centre lists the stars nearest to it by the criterion; choosing one moves the centre there.
    if(materialId===center){
      const nearest=starIds.filter(id=>id!==center&&distanceOf(id)!==null).sort((a,b)=>distanceOf(a)-distanceOf(b)).slice(0,6);
      const {fold,body}=fact('⊙',tr(item.label,locale()),nearest.length?t('nearClosest'):t('nearIsCenter'));fold.dataset.zone='comparison';
      for(const id of nearest){const row=button('','connection-target');row.append(el('small','',nearValue(item,distanceOf(id))),el('span','',label(previewMaterials.get(id))));row.addEventListener('click',()=>selectNode(graphIdForMaterial(id)));body.append(row);}
      if(!body.childElementCount)fold.classList.add('ps-fact-plain');
      parent.append(fold);return;
    }
    // By shared concepts or grounds the fact counts what the two stars share, and names it.
    const own=item.id==='concepts'?id=>conceptsOfStar(id):item.id==='grounds'?id=>timeline?.groundsOf?.(id)??[]:null;
    const shared=own?[...new Set(own(materialId))].filter(id=>new Set(own(center)).has(id)):[];
    const value=distanceOf(materialId);
    const words=value===null?t('nearNotMeasured'):own?`${t(item.id==='concepts'?'nearSharedConcepts':'nearSharedGrounds')}: ${shared.length}`:nearValue(item,value);
    const {fold,body}=fact('⊙',words,`${t('nearFrom')} ${quote(label(previewMaterials.get(center)))}`);
    const name=id=>item.id==='concepts'?tr(collectionByLegacyId.get(id)?.title,locale())||tr(materials.get(id)?.title,locale())||id:[tr(atlas.references?.[id]?.work,locale()),tr(atlas.references?.[id]?.locator,locale())].filter(Boolean).join(' · ')||id;
    if(shared.length)body.append(el('p','',shared.map(name).join(' · ')));
    if(!body.childElementCount)fold.classList.add('ps-fact-plain');
    parent.append(fold);
  }
  // ------------------------------------------------------------ the kinds of stars
  // Every bonsai's stars fall into the kinds the tree grows by (space-glyphs.mjs). Each kind has one sign and one name
  // wherever a star is named, and the sign takes the star's own colour on the sky.
  function kindOfStar(material,node=null){
    const personal=node?.ownerType==='personal-hypothesis';
    if(!personal&&profile==='population'&&material)return populationSignKind(material);
    return starKind({role:material?.id?treeLayout?.roles?.get(material.id):null,kind:material?.kind??node?.kind,personal});
  }
  function kindWord(material,node=null){if(profile==='population'&&material)return populationKindWord(material,value=>tr(value,locale()));const kind=kindOfStar(material,node);return kind?t(`kind_${kind}`):(partName(profile,material,locale(),{moveIds})||kindName(material?.kind??node?.kind));}
  function signOf(material,node=null,kind=kindOfStar(material,node)){const mark=signElement(document,kind),color=node?.color??material?.color;if(mark&&color)mark.style.color=paint(color);return mark;}
  // What a star holds in a line: its thesis or question, else the start of its own words.
  function glimpse(material){if(!material)return '';const text=(material.coreId&&coreView?.glimpse?.(material.coreId))||tr(material.question,locale())||tr(material.atlasBody??material.body,locale());const line=String(text??'').replace(/\s+/g,' ').trim();return line.length>220?`${line.slice(0,219).replace(/\s+\S*$/,'')}…`:line;}
  function kindLine(material,node=null,cls='eyebrow'){const line=el('p',cls,kindWord(material,node)),mark=signOf(material,node);if(mark)line.prepend(mark);return line;}
  // A star that is a move of a branch or a step of a path names it and its place in it, and leads to the moves before
  // and after it; the name walks the whole branch from this move.
  const stepMaterial=step=>{const id=step?.nodeId??step?.graphNodeId;return id&&(materials.has(id)||previewMaterials.has(id))?id:String(id??'').replace(/^material:/,'');};
  function appendPaths(parent,material){
    if(!material?.id)return;
    const held=[];
    for(const item of routeItems()){if(item.source!=='atlas')continue;const index=(item.steps??[]).findIndex(step=>stepMaterial(step)===material.id);if(index>=0)held.push({item,index});if(held.length>=3)break;}
    if(!held.length)return;
    const box=el('section','ps-paths');
    for(const {item,index} of held){
      const steps=item.steps,row=el('div','ps-path'),name=button('','ps-path-name');
      name.append(signElement(document,'branch'),el('span','',`${routeWord(item)} «${tr(shownRoute(item)?.title,locale())}»`));
      name.addEventListener('click',()=>{startRoute(item);goRouteStep(index);});
      const near=(offset,glyph,word)=>{const target=steps[index+offset],go=button(glyph,'ps-path-step');go.setAttribute('aria-label',word);go.disabled=!target;
        if(target){const id=stepMaterial(target);setHint(go,`${word}: ${label(previewMaterials.get(id))||tr(target.title,locale())}`);go.addEventListener('click',()=>previewMaterial(id));}return go;};
      row.append(name,near(-1,'‹',t('previousMove')),el('span','ps-path-place',`${index+1} / ${steps.length}`),near(1,'›',t('nextMove')));box.append(row);
    }
    // In the column the first way stands and the others wait behind their count; the bench lays out all of them.
    if(held.length>1){const more=button(`+${held.length-1}`,'ps-paths-more');more.setAttribute('aria-expanded','false');more.addEventListener('click',()=>{const open=box.dataset.open!=='true';box.dataset.open=String(open);more.setAttribute('aria-expanded',String(open));more.textContent=open?'−':`+${held.length-1}`;});box.firstChild.append(more);}
    parent.append(box);
  }
  // The card is drawn into the column, or into a window of the workbench (`into`), where what it names opens on the bench (`pane`).
  function lineStyle(element,edge){
    const style=styleOf(edge.kind);
    element.style.setProperty('--relation-color',paint(edge.color??style.color??'#a5b7cf'));
    element.style.setProperty('--relation-dash',edge.dash??style.dash??'solid');
    element.style.setProperty('--relation-width',Math.max(1,Math.round(edge.weight??style.weight??1))+'px');
  }
  function nodeName(node){return label(node?.ownerType==='personal-hypothesis'?node:matForNode(node)??node);}
  const readingLabel=key=>readingWord(key,locale());
  // Preview and open the very same directed record. A source link can
  // identify one passage of a longer reading, never all its siblings.
  function cardSource(edge){
    const move=edge.routeStep?.move;
    return atlasEdgeFor(move?.edgeId??edge.id)??move??edge;
  }
  function linkBasis(edge){
    if(edge.ownerType||edge.proposalId)return null;
    const source=cardSource(edge),record=edge.coreRecord??source.coreRecord;
    const from=materialOfGraph(edge.from),to=materialOfGraph(edge.to);
    if(record)return coreView?.linkPreview(record);
    if(profile==='population'){
      if(to?.batch&&from?.region===to.region)return {kind:readingLabel('register'),reason:readingLabel('region')+' · '+to.batch};
      const member=bonsai?.population?.members?.[(from?.batch?to:from)?.legacyId],batch=from?.batch??to?.batch;
      const rows=member?.grew_from?.filter(row=>batchOfRow(row)===batch);
      if(rows?.length)return {kind:readingLabel('register'),reason:readingLabel('rows')+' · '+rows.join(', ')};
    }
    if(isBasedOn(edge)&&to&&(from?.sourceNodeId===to.id||from?.sourceNodeIds?.includes(to.id))){
      const cites=profile==='aesthetics'?citesOf(to.body):citesOf(from.body);
      return {kind:readingLabel('reading'),reason:tr(from.body,locale()),places:distinctPlaces(cites)};
    }
    const body=source.body??edge.body,inquiry=source.inquiry??edge.inquiry;
    const warrant=tr(inquiry?.warrant,locale()),statement=tr(body,locale());
    const grounds=inquiry?.grounds??[];
    const places=distinctPlaces(citesOf(inquiry?.warrant),citesOf(body),grounds.flatMap(citesOf));
    // If the comparison itself is only a pair of citations, the route
    // supplies a question and the two readings. Keep their attribution.
    if(!warrant&&!statement&&isAuthoredTransition(edge)){
      const branch=routes.find(item=>item.transitions?.some(turn=>turn.id===bareEdgeId(edge.id)));
      const steps=[from,to].map(node=>branch?.steps?.find(item=>item.nodeId===node?.id));
      const question=tr(steps[0]?.question,locale())||tr(branch?.question,locale());
      if(question)return {reason:question,kind:readingLabel('comparison')+' · '+t('questionLabel'),places,steps};
    }
    const reason=warrant||statement||tr(edge.voice,locale());
    if(!reason&&!places.length&&!inquiry&&edge.routeStep?.title)
      return {kind:readingLabel('route'),reason:readingLabel('routeNote')+' «'+tr(edge.routeStep.title,locale())+'».'};
    return {reason,places,inquiry,also:warrant&&statement!==warrant?statement:'',
      kind:source.posture==='proposed editorial comparison'||isAuthoredTransition(edge)?readingLabel('comparison'):''};
  }
  let basisSerial=0;
  function addBasisPreview(row,verb,edge){
    const basis=linkBasis(edge);
    if(!basis)return;
    if(basis.alternative)row.dataset.counter='';
    const line=[basis.kind,basis.reason].filter(part=>part&&part!==verb.textContent).join(' · ');
    if(!line)return;
    const note=el('label','ps-link-note',line);
    note.htmlFor=verb.id='ps-link-why-'+(++basisSerial);
    verb.setAttribute('aria-description',line);
    row.append(note);
  }
  // Count the directed links in this view, including multiple arguments for
  // the same neighbour. Filtering the list leaves the map and camera alone.
  function narrowConnections(list,nodes){
    const rows=[...list.querySelectorAll('.ps-link-row[data-card-star]')];
    const counts=new Map();
    let two=0;
    for(const {dataset} of rows){
      counts.set(dataset.cardStar,(counts.get(dataset.cardStar)??0)+1);
      if(dataset.counter!==undefined)two++;
    }
    const compare=two>0&&two<rows.length;
    if(counts.size<2&&!compare)return;
    const select=el('select','ps-card-filter');
    select.setAttribute('aria-label',readingLabel(compare?'filter':'allEnds'));
    select.append(new Option(readingLabel('allEnds'),''));
    if(compare)select.append(new Option(readingLabel('two')+' · '+two,'two'));
    const ends=[...counts].map(([id,n])=>[nodeName(nodes.get(id)),id,n]);
    const order=new Intl.Collator(resolveLocale(locale()));
    ends.sort(([a],[b])=>order.compare(a,b));
    for(const [name,id,n] of ends)select.append(new Option(name+' · '+n,'node:'+id));
    select.addEventListener('change',()=>{
      const value=select.value;
      pointFromCard(null);
      list.classList.toggle('is-single',value==='two'?two===1:counts.get(value.slice(5))===1);
      for(const row of rows)row.hidden=value==='two'?row.dataset.counter===undefined:!!value&&value!=='node:'+row.dataset.cardStar;
      for(const group of list.querySelectorAll('.ps-relation-group')){
        const n=group.querySelectorAll('.ps-link-row:not([hidden])').length;
        group.hidden=!n;
        group.querySelector('.ps-relation-kind span').textContent=String(n);
      }
    });
    list.querySelector('summary').after(select);
  }
  // Reuse the map's directed edges, including projected branch steps. Don't build a
  // button and a context menu for every neighbour until the reader asks for them.
  function cardConnections(id,graph,material,into,pane,anchor){
    const onMap=!bench&&!pane&&shownView?.nodes.some(node=>node.id===id);
    const view=onMap?shownView:graph;
    const linked=(bench||pane)&&material?.coreId&&core?new Set((core.links??[]).filter(link=>link.from===material.coreId||link.to===material.coreId).map(link=>graphIdForMaterial(core.materialIds?.[link.from===material.coreId?link.to:link.from]))):null;
    const edges=view.edges.filter(edge=>(edge.from===id||edge.to===id)&&!edge.muted&&!linked?.has(edge.from===id?edge.to:edge.from));
    if(!edges.length)return;
    const folded=!pane&&!bench,list=el(folded?'details':'section','ps-card-relations');
    list.dataset.zone='comparison';
    function fill(){
      const nodes=new Map(view.nodes.map(node=>[node.id,node])),groups=new Map();
      for(const edge of edges){
        const incoming=edge.to===id,kind=edge.routeStep?readingLabel('route'):isBasedOn(edge)?t(incoming?'groundsFor':'basedOn'):relationWord(edge.kind)||t('relation');
        const key=(incoming?'← ':'→ ')+kind;
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(edge);
      }
      for(const [key,items] of groups){
        const group=el('div','ps-relation-group');
        lineStyle(group,items[0]);
        const heading=el('h3','ps-relation-kind',key+' · ');
        heading.append(el('span','',String(items.length)));group.append(heading);
        for(const edge of items){
          const incoming=edge.to===id,otherId=incoming?edge.from:edge.to,other=nodes.get(otherId);
          const name=nodeName(other),caption=humanEdgeLabel(edge)||humanEdgeLabel(atlasEdgeFor(edge.id));
          const said=caption&&caption!==name?caption:relationName(edge);
          const row=el('div','ps-link-row'),verb=button(said,'ps-link-row-verb'),end=button(name,'ps-link-row-end');
          const mark=signOf(other?.ownerType==='personal-hypothesis'?null:matForNode(other),other);
          if(mark)end.prepend(mark);
          const openOther=()=>pane?pane.subject({kind:'node',id:otherId}):selectNode(otherId);
          const inspect=()=>pane?pane.subject({kind:'edge',id:edge.id}):selectEdge(edge.id);
          verb.addEventListener('click',inspect);end.addEventListener('click',openOther);
          verb.setAttribute('aria-label',[nodeName(nodes.get(edge.from)),said,nodeName(nodes.get(edge.to))].join(' → '));
          if(onMap){row.dataset.cardEdge=edge.id;row.dataset.cardStar=otherId;}
          contextActions.attach(end,()=>({
            caption:said||key,title:end.textContent,detail:glimpse(matForNode(other)),
            actions:[
              {label:contextLabel('Открыть карточку','Open card'),run:openOther},
              {label:contextLabel('Разобрать связь','Inspect relation'),run:inspect},
            ],
          }));
          if(incoming)row.classList.add('is-incoming');
          row.append(...(incoming?[end,verb]:[verb,end]));
          if(folded)addBasisPreview(row,verb,edge);
          group.append(row);
        }
        list.append(group);
      }
      if(folded&&onMap)narrowConnections(list,nodes);
    }
    if(!folded){list.append(el('h2','minor-title',t('connections')));fill();into.append(list);return;}
    const summary=el('summary','',t('connections'));
    summary.append(el('span','',String(edges.length)));summary.setAttribute('aria-label',t('connections')+' · '+edges.length);list.append(summary);
    list.addEventListener('toggle',()=>{
      if(list.open&&list.childElementCount===1)fill();
      if(!list.open)pointFromCard(null);
    });
    const tools=el('div','ps-card-navigation'),read=into.querySelector('.ps-reading-open');
    tools.append(list);if(read)tools.append(read);
    anchor.after(tools);
  }
  function renderNode(id,{into=panelContent,pane=null}={}){
    const materialId=id.startsWith('material:')?id.slice(9):null;
    const preview=materialId&&previewMaterials.get(materialId);
    const graph=graphState(),node=graph.nodes.find(item=>item.id===id)??(preview?{id,materialId,kind:preview.kind,sourceIds:[]}:null);if(!node){if(pane)return false;selected=null;return renderWelcome();}
    const inSavedGraph=state.nodes.some(item=>item.id===id);
    const material=matForNode(node),ownerHyp=(personalState?.hypotheses??[]).find(item=>item.id===node.workspaceHypothesisId||item.id===node.id||materializedHypotheses.get(item.id)===node.id);
    into.replaceChildren();into.dataset.termNode=material?.id??'';
    if(profile==='antiquity')into.dataset.termWorks=termWorks(material);
    // A Population star says what kind of entry it is (an author, a research node, a region), not a step of reading.
    const peopled=profile==='population'&&!!material;
    const nodeTitle=nodeName(node),part=partName(profile,material,locale(),{moveIds});
    const step=node.personalRole&&ownerHyp&&thoughtThreads(personalState).steps.get(ownerHyp.id);
    const heading=peopled?populationEyebrow(material,value=>tr(value,locale())):kindLine(material,node);
    const personalTitle=step&&(step.role!=='thesis'||ownerHyp.body.startsWith(ownerHyp.title))?readingWord(step.role,locale()):nodeTitle;
    const title=el('h1','',keepDots(node.ownerType==='personal-hypothesis'&&personalTitle.length>120?kindName(node.kind):personalTitle));
    into.append(heading,title);
    // A move names its author, work and place right under its title.
    const witness=part&&!material?.route&&!peopled?sourceLine(material,{materials:previewMaterials,entryByLegacyId:collectionByLegacyId,locale:locale()}):'';if(witness)into.append(el('p','ps-source-line',witness));
    const compact=material?.coreId&&coreView&&!bench&&!pane&&node.ownerType!=='personal-hypothesis';
    if(!peopled&&!compact){
      // An author's portrait stands right under the name; every image a bonsai binds to this subject follows in the order of its role.
      appendMedia(into,material);
      // A star names when and where its text was written, in the bonsai's own kinds of dating and with their sources;
      // on the lens of proximity, how far it stands from the centre and by what.
      appendDating(into,material?.id);appendPlace(into,material?.id);
    }
    if(lens==='proximity'&&proximityLens)appendDistance(into,material?.id);
    if(!peopled&&!compact&&!step){into.append(ladderLine(ladderRung({material,node})));appendPaths(into,material);}
    const branchRoute=profile!=='zarathustra'?routeItems().find(item=>item.source==='atlas'&&(item.id===material?.route?.id||`${profile}:route:${item.id}`===material?.id)):null;
    if(branchRoute?.steps?.length&&!pane)readingButton(into,{branch:branchRoute.id});
    if(branchRoute&&!pane){const walk=button(`${t('walkBranch')} · ${countMoves(branchRoute.steps?.length??0)} →`,'primary ps-walk-branch');walk.addEventListener('click',()=>{closePanel();startRoute(branchRoute);});into.append(walk);}if(node.ownerType==='personal-hypothesis'&&personalTitle.length>120)into.append(el('p','ps-personal-title',personalTitle));
    if(node.ownerType==='personal-hypothesis'){
      if(node.body)into.append(el('p','body',node.body));
      if(ownerHyp?.targetId){
        const item=index?.get(ownerHyp.targetId);
        if(item){
          const name=key=>tr(index.get(key)?.title,locale());
          const text=item.kind==='relation'?[name(item.record.from),name(item.record.to)].filter(Boolean).join(' → '):tr(item.title,locale());
          const go=button((text||t('related'))+' ↗','text-button');
          go.addEventListener('click',()=>openResearch(item.id));into.append(go);
        }else into.append(el('p','muted',`${t('related')}: ${ownerHyp.targetId}`));
      }
      const proposals=personalProposals(ownerHyp?.id??node.workspaceHypothesisId);
      if(step){
        appendThread(heading,step.id);
        into.append(el('p','posture',proposalStatus(step.proposal)));
        appendPersonalGrounds(into,[step.proposal]);
        const inThread=new Set(step.thread.map(row=>row.proposal.id));
        appendPersonalProposals(into,proposals.filter(p=>!inThread.has(p.id)));
      }else appendPersonalProposals(into,proposals);
    }else if(material?.coreId&&coreView){
      const reading=compact?(box,context)=>{
        const record=core.records[material.coreId],title=tr(record.title,locale());
        if(title&&title.replace(/\s+/g,' ')!==nodeTitle.replace(/\s+/g,' '))box.prepend(el('p','ps-reading-alias',title));
        readingButton(box,{object:material.coreId});
        appendMedia(box,material);
        const info=el('details','ps-reading-context');
        info.append(el('summary','',copyLocale(locale)==='ru'?'Роль, место и время':localeText('Role, place and time',locale)),context);
        appendDating(info,material.id);appendPlace(info,material.id);
        if(info.childElementCount>1)box.append(info);
        box.append(ladderLine(ladderRung({material,node})));
        appendPaths(box,material);
      }:null;
      (pane?paneCore(pane):coreView).node(into,material.coreId,{bench:pane?false:bench,reading,heading:compact?heading:null});appendResearchReferences(into,material.coreId);
    }else if(peopled&&renderPopulationCard(into,{material,bonsai,tr:value=>tr(value,locale()),open:materialId=>previewMaterial(materialId)})){
      // The Population's own card: names, years with their sources and footing, the verdict, the register rows.
    }else if(material){
      const source=sourceForMaterial(material,node);
      if(source?.exact){const open=button(`↗ ${sourceActionLabel(source)}`,'primary ps-source-open');open.addEventListener('click',()=>void openPublicAddress(source.binding).catch(()=>notify(t('unavailable'))));into.append(open);}
      else if(source?.binding){const open=button(`↗ ${sourceActionLabel(source)}`,'primary ps-source-open');open.addEventListener('click',()=>void openPublicAddress(source.binding).catch(()=>notify(t('unavailable'))));into.append(open);}
      const body=material.atlasBody??material.body;
      // A body that only says the card's own name again (a thinker whose record holds just the name) is left out.
      if(body&&!(profile==='aesthetics'&&material.route))fragments.render(into,body,{className:'body',unless:nodeTitle});
      if(profile==='aesthetics'&&material.voice)fragments.render(into,material.voice,{className:'body'});
      if(profile==='aesthetics'&&material.workId&&material.kind==='interpretation'){
        const work=previewMaterials.get(`aesthetics:catalog:${material.workId}`);
        const authors=(material.agents??[]).map(id=>previewMaterials.get(`aesthetics:catalog:${id}`)).filter(Boolean);
        const authorText=authors.map(author=>{const life=chronologyReader?.span(author.life);return [tr(author.title,locale()),life?formatYears(life,locale()):''].filter(Boolean).join(' · ');}).join(', ');
        const line=el('p','ps-source-line',[tr(work?.title,locale()),authorText,material.locus].filter(Boolean).join(' · '));into.append(line);
        void Promise.all((material.body?.cite??[]).map(cite=>fragments.placeLabel(cite))).then(labels=>{const places=[...new Set(labels.filter(Boolean))].join(' · ')||material.locus;line.textContent=[tr(work?.title,locale()),authorText,places].filter(Boolean).join(' · ');}).catch(()=>{});
      }
      if(profile==='aesthetics'&&material.route){const list=el('section','ps-branch-list');for(const step of material.route.steps){const open=button(tr(step.title,locale()),'connection-target');open.addEventListener('click',()=>previewMaterial(step.nodeId));list.append(open);}into.append(list);}
      // The map shows what the book says. A question of the book is the star's title, and the book's answer stands
      // under it; the reader's own line about it is written in the learning mode (readingPrompt).
      const asked=tr(material.question,locale()).trim();
      if(asked&&asked!==nodeTitle.trim()&&!material.inquiry?.question){const questionCard=el('section','ps-question-card');questionCard.append(el('span','eyebrow',t('questionLabel')),el('p','',tr(material.question,locale())));into.append(questionCard);}
      const inquiry=material.inquiry;
      if(inquiry){
        inquiryDetail(into,t('argument'),inquiry.thesis??inquiry.argument,true);
        appendGrounds(into,inquiry.grounds,material.id);
        appendAnswer(into,inquiry.answer);
        if(inquiry.counterReading){const alternative=inquiryDetail(into,t('counterReading'),inquiry.counterReading.text,true);if(alternative)appendGrounds(alternative,inquiry.counterReading.grounds,material.id);}
        if(material.kind!=='question')inquiryQuestion(into,inquiry.question);
        if(inquiry.experiment){const experiment=inquiryDetail(into,t('experiment'),inquiry.experiment.setup);if(experiment&&inquiry.experiment.question)experiment.append(el('p','inquiry-prompt',tr(inquiry.experiment.question,locale())));}
      }
      if(material.perspectives?.length){into.append(el('h2','minor-title',t('perspectives')));for(const item of material.perspectives)inquiryDetail(into,tr(item.title,locale()),item.body);}
      if(material.example)inquiryDetail(into,t('example'),material.example);
      if(!material.inquiry?.grounds?.length&&material.sourceRefs?.length){const refs=el('section','ps-source-refs');refs.dataset.zone='source';refs.append(el('h2','minor-title',t('sourceRefs')));for(const ref of material.sourceRefs){const address=typeof ref==='string'?ref:ref.url??ref.ref;const labelText=typeof ref==='string'?ref:tr(ref.label,locale())||ref.title||address;if(typeof address==='string'&&/^https?:\/\//.test(address)){const a=el('a','source-link',`${labelText} ↗`);a.href=address;a.target='_blank';a.rel='noopener noreferrer';refs.append(a);}else if(labelText)refs.append(el('p','muted',labelText));}into.append(refs);}
    }else if(node.body)into.append(el('p','body',node.body));
    const authorId=material?.legacyId??material?.id,works=material?.kind==='figure'?[...previewMaterials.values()].filter(item=>item.kind==='work'&&((material.works??[]).includes(item.legacyId??item.id)||(authorId&&item.author===authorId))):[];
    if(works.length){const shelf=el('section','ps-author-works');shelf.dataset.zone='source';shelf.append(el('h2','minor-title',t('authorWorks')));for(const work of works){const open=button(label(work),'connection-target'),mark=signOf(work);if(mark)open.prepend(mark);open.addEventListener('click',()=>pane?pane.subject({kind:'node',id:graphIdForMaterial(work.id)}):previewMaterial(work.id));shelf.append(open);}into.append(shelf);}
    cardConnections(id,graph,material,into,pane,witness?title.nextElementSibling:title);
    // The reader's own work on the star closes the card: a note, a thesis or an objection, and the star kept in their own space.
    const work=material&&!(material.coreId&&coreView)?el('section','ps-kernel-personal ps-card-work'):null;
    if(work){work.append(el('h3','minor-title',t('myWork')),el('p','muted',t('workHelp')));const go=button(t('continueResearch'),'ps-kernel-action');go.addEventListener('click',()=>shell.dispatchEvent(new CustomEvent('public-research-action',{bubbles:true,detail:{action:'continue',recordId:material.id,kind:'node',record:material}})));work.append(go);}
    if(material&&materials.has(material.id)){
      const edit=button(t(inSavedGraph?'removeFromSpace':'addToSpace'),'text-button');edit.dataset.zone='work';
      edit.addEventListener('click',()=>{try{if(inSavedGraph){model.removeNode(id);selected=id;notifyGraphResult(t('removedFromSpace'));}else{const added=model.addMaterial(material.id);state=model.getState();selectActual(added);notifyGraphResult(t('saved'));}reflect();}catch(error){notify(displayPublicError(error,locale));}});(work??into).append(edit);
    }
    // Comparing and linking the open star stand once, at the top of its card (J2), not again at its foot.
    if(work)into.append(work);return true;
  }
  function researchSelection(){const id=selectedEdge??selected?.replace(/^material:/,'');return id?{id:index?.resolveId(id)??id,kind:selectedEdge?'relation':'node',lens,route:route?.id??null,step:routeIndex,scroll:reading.scrollTop}:null;}
  // A core relation is drawn on the map as a context link; its address, a record id or an edge id, names that link.
  function drawnRelation(id){const drawn=core?.edges?.find(edge=>edge.id===id||edge.coreRecord?.id===id||`atlas:${edge.id}`===id);return drawn?`atlas:${drawn.id}`:id;}
  function openResearch(id){
    const item=index?.get(id);
    // Atlas links and projected branch steps can have a map address only.
    if(!item){
      if(traceLinks.has(id)||findEdge(id)){selectEdge(id);return true;}
      if(shownView?.nodes.some(node=>node.id===id)){selectActual(id,{reveal:true});return true;}
      return false;
    }
    // A relation opened by its address is chosen as the link the map draws for it, so that the map turns to both its stars.
    if(item.kind==='relation'){selectEdge(drawnRelation(item.record?.id??item.id));return true;}
    if(item.kind==='chain'){const chain=routeItems().find(route=>route.coreChainId===item.id);if(chain){startRoute(chain);return true;}}
    if(item.kind==='statement')return openResearch(item.parentId);
    if(item.materialId){previewMaterial(item.materialId);return true;}
    if(materials.has(item.id)||previewMaterials.has(item.id)){previewMaterial(item.id);return true;}
    if(item.kind==='passage'){panelContent.replaceChildren(fragments.fragment(item.record));columnOpen=true;reading.hidden=false;return true;}
    return false;
  }
  // ------------------------------------------------------------ the reference as a book
  // The book reads the stand's own outline (reference-outline.mjs): its contents from the crown to the roots and its
  // library. An article opens where the reader is: in the reference when it holds the page.
  function openInBook(id){if(id)shell.dispatchEvent(new CustomEvent('public-research-open',{bubbles:true,cancelable:true,detail:{id}}));}
  let bookOutline=null,book=null;
  const has=id=>!!(id&&index?.get?.(id));
  const catalogId=legacy=>{if(!legacy)return null;const own=collectionByLegacyId.get(legacy)?.materialId;if(has(own))return own;for(const id of [`antiquity:catalog:${legacy}`,`antiquity:reading:${legacy}`])if(has(id))return id;return null;};
  // A place of a work opens at its reading where a branch reads it, and at the passage itself otherwise.
  const passageId=legacy=>{if(!legacy)return null;for(const id of [`antiquity:reading:${legacy}`,`antiquity:source:${legacy}`])if(has(id))return id;return catalogId(legacy);};
  function outline(){
    if(bookOutline)return bookOutline;
    if(profile==='antiquity'&&bonsai?.collection){
      const chronology=bonsai.chronology,lifeStart=id=>{const year=parseInt(chronology?.situations?.[chronology?.lives?.[id]]?.dating?.interval?.start,10);return Number.isFinite(year)?year:null;};
      const passages=new Set((bonsai.collection.passages??[]).map(item=>item.id));
      bookOutline=antiquityBook({routes,collection:bonsai.collection,materialOf:legacy=>passages.has(legacy)?passageId(legacy):catalogId(legacy),areaTitles:AREA_TITLES,schoolEra:SCHOOL_ERA,lifeStart});
    }else if(profile==='zarathustra'&&core){
      const cited=new Map(),subjects=new Set([...(core.concepts??[]),...(core.figures??[]),...(core.proposed??[])].map(record=>record.id));
      for(const item of index?.items?.values?.()??[]){
        if(item.kind!=='passage'||item.record?.w!=='also-sprach-zarathustra'||!item.record?.c)continue;
        for(const reference of index.references(item.id)){const subject=reference.kind==='statement'?reference.parentId:reference.id;if(!subjects.has(subject))continue;if(!cited.has(item.record.c))cited.set(item.record.c,new Set());cited.get(item.record.c).add(subject);}
      }
      // The core's own routes are read under the subject they start from; the paths of the atlas stand in the crown.
      bookOutline=zarathustraBook({core,routes:routes.filter(route=>!String(route.id).startsWith('core:')),questions:[...materials.values()].filter(item=>item.kind==='question'),chapters:(zarathustraWitnesses.chapters??[]).map(chapter=>({key:chapter.key,titles:Object.fromEntries(PUBLIC_LOCALES.map(language=>[language,chapterName(chapter,language)]))})),partTitles:PART_TITLES,idOf:id=>index?.resolveId?.(id)??id,citing:key=>[...(cited.get(key)??[])]});
    }else if(profile==='aesthetics'){
      bookOutline=aestheticsBook(library.nodes,aestheticsSourceGroups({library,chronology:bonsai.chronology}));
    }else if(profile==='population'){
      bookOutline=populationBook(library.nodes);
    }
    return bookOutline;
  }
  // A work bound to its public record is read in the book by the collection's own description: its line, the places
  // it opens on and its concepts.
  let collectionByMaterial=null;
  const bookMaterial=id=>{
    const item=index?.get?.(id),material=previewMaterials.get(item?.materialId??id)??previewMaterials.get(id)??null;if(material?.kind!=='work')return material;
    collectionByMaterial??=new Map([...collectionByLegacyId.values()].map(entry=>[entry.materialId,entry]));
    const entry=collectionByMaterial.get(material.id);
    return entry?{...material,author:entry.author??material.author,meta:entry.meta??material.meta,body:entry.body??material.body,concepts:entry.concepts??material.concepts}:material;
  };
  const bookBranch=id=>bonsai?.collection?.branches?.find(branch=>`antiquity:route:${branch.id}`===id)??null;
  const bookRoute=id=>profile==='aesthetics'?bookMaterial(id)?.route:profile==='antiquity'?routes.find(route=>`antiquity:route:${route.id}`===id)??null:null;
  function bookTitle(id){const item=index?.get?.(id);return (item?.owner==='bonsai/core'&&coreBook?.title(id))||tr(item?.title,locale())||label(bookMaterial(id))||'';}
  function bookKind(id){
    const item=index?.get?.(id),material=bookMaterial(id);
    if(item?.owner==='bonsai/core'&&coreBook)return {word:coreBook.kindWord(id)||kindWord(material),sign:()=>material?signOf(material):null};
    if(material)return {word:kindWord(material),sign:()=>signOf(material)};
    return {word:item?.kind==='passage'?t('fragment'):item?.kind==='bibliographic-pointer'?t('source'):'',sign:()=>null};
  }
  function bookSourceLine(id){
    const material=bookMaterial(id);if(!material||material.lexical)return '';
    const branch=bookBranch(material.id);if(branch)return tr(branch.title,locale());
    if(profile==='antiquity'&&(String(material.id).startsWith('antiquity:reading:')||material.kind==='fragment')){const line=sourceLine(material,{materials:previewMaterials,entryByLegacyId:collectionByLegacyId,locale:locale()});if(line)return line;}
    if(profile==='aesthetics'&&material.kind==='interpretation')return [tr(collectionByLegacyId.get(material.workId)?.title,locale()),material.locus].filter(Boolean).join(' · ');
    if(material.kind==='work'){const author=collectionByLegacyId.get(material.author)?.title;return [tr(author,locale()),tr(material.meta,locale())].filter(Boolean).join(' · ');}
    return tr(material.meta,locale());
  }
  // The links of a subject: the core's own links with the book's verbs, and the map's links with their kind.
  function bookRelations(id){
    const out=[],record=core?.records?.[id],materialId=index?.get?.(id)?.materialId??id;
    if(record){
      for(const item of core.links??[]){
        if(item.admission==='rejected'||(item.from!==id&&item.to!==id))continue;
        const other=item.from===id?item.to:item.from;if(!has(other))continue;
        const family=tr(item.relation_family?.family_label,locale())||relationWord('relates');
        out.push({group:`family:${family}`,word:family,color:paint(styleOf('relates').color??'#a5b7cf'),dash:'solid',direction:item.from===id?'out':'in',other,verb:tr(item.verb,locale()),relationId:item.id});
      }
    }
    for(const edge of atlas.edges??[]){
      if(edge.from!==materialId&&edge.to!==materialId)continue;
      const otherMaterial=edge.from===materialId?edge.to:edge.from,other=index?.resolveId?.(otherMaterial)??otherMaterial;if(!has(other)||other===id)continue;
      const based=isBasedOn(edge),inverse=edge.to===materialId,style=styleOf(edge.kind);
      const word=based?t(inverse?'groundsFor':'basedOn'):relationWord(edge.kind)||t('relation');
      const said=humanEdgeLabel(edge);
      out.push({group:based?`based:${inverse}`:`kind:${edge.kind}`,word,hint:tr(style.hint,locale()),color:paint(style.color??'#a5b7cf'),dash:style.dash??'solid',direction:inverse?'in':'out',other,verb:said&&said!==word?said:''});
    }
    return out;
  }
  // Where a subject is mentioned beyond its own article: one entry per name, without the routes that start from it,
  // which its article already reads.
  function bookMentions(id){
    const seen=new Set([id]),names=new Set(),out=[];
    for(const reference of index?.references?.(id)??[]){
      const subject=reference.kind==='statement'?reference.parentId:reference.kind==='relation'?null:reference.id;
      if(!subject||seen.has(subject)||!has(subject)||(reference.kind==='chain'&&reference.record?.from===id))continue;seen.add(subject);
      const name=bookTitle(subject);if(names.has(name))continue;names.add(name);out.push(subject);if(out.length>=40)break;
    }
    return out;
  }
  function bookSources(id){
    const material=bookMaterial(id);
    return (material?.sourceRefs??[]).map(ref=>{const address=typeof ref==='string'?ref:ref.url??ref.ref;const name=typeof ref==='string'?ref:tr(ref.label,locale())||ref.title||address;return {label:name,url:typeof address==='string'&&/^https:\/\//.test(address)?address:null};}).filter(ref=>ref.label);
  }
  const countRoutes=value=>{const n=Math.abs(Number(value)||0),mod100=n%100,mod10=n%10;return `${n} ${copyLocale(locale())==='en'?(n===1?t('routeOne'):t('routeMany')):mod100>=11&&mod100<=14?t('routeMany'):mod10===1?t('routeOne'):mod10>=2&&mod10<=4?t('routeFew'):t('routeMany')}`;};
  function referenceBook(){
    if(book)return book;
    const shape=outline();if(!shape)return null;
    const data={locale,profile,fragments,coreBook,coreRecord:id=>core?.records?.[id]??null,material:bookMaterial,route:bookRoute,branch:bookBranch,has,idOf:id=>index?.resolveId?.(id)??id,
      sourceLine:bookSourceLine,glimpse:id=>glimpse(bookMaterial(id))||coreView?.glimpse?.(id)||'',
      turnStyle:turn=>{const kind=turn.kind??atlasEdgeFor(turn.edgeId)?.kind??'supports',style=styleOf(kind);return {word:relationWord(kind),color:paint(style.color??'#a5b7cf'),dash:style.dash};},
      passageOf:passageId,catalogId:legacy=>catalogId(String(legacy??'').replace(/^lexical:/,'lexical:')),
      questionsOf:id=>shape.home(id)?.entry?.questions??[],
      readingsOf:id=>{
        const concept=profile==='aesthetics'&&bookMaterial(id)?.kind==='concept'?bookMaterial(id).legacyId:null;
        return [...materials.values()].filter(item=>concept?item.concepts?.includes(concept):item.sourceNodeId===id||item.sourceNodeIds?.includes(id)).map(item=>item.id);
      },
      workTitle:slug=>tr(collectionByLegacyId.get(slug)?.title,locale()),
      worksOf:material=>{const authorId=material.legacyId??material.id;return [...previewMaterials.values()].filter(item=>item.kind==='work'&&((material.works??[]).includes(item.legacyId??item.id)||(authorId&&item.author===authorId))).map(item=>item.id).filter(has);},
      placesOf:id=>(shape.home(id)?.entry?.children??[]).map(entry=>entry.id).filter(Boolean),
      // An era of the library is read by who wrote in it and the schools of its time.
      eraOf:id=>(shape.library?.find(entry=>`antiquity:catalog:${entry.key}`===id)?.children??[]).map(entry=>entry.id).filter(has)};
    book=createReferenceBook({profile,index,book:shape,locale,intro:{title:library.space?.title},
      layout:treeLayout,lineColor:line=>paint(line.color??TREE_LINES[line.tone]?.color??'#8ea2ba'),via:treeVia,treeId:id=>index?.get?.(id)?.materialId??id,
      fragments,markTerms:node=>terms.mark(node),showChapter:key=>fragments.showChapter(key).catch(()=>notify(t('unavailable'))),
      title:bookTitle,kind:bookKind,glimpse:data.glimpse,sourceLine:bookSourceLine,status:id=>{if(profile==='population')return '';const item=index?.get?.(id);if(item?.owner==='bonsai/core')return coreBook?.statusWord(id)??'';if(item?.kind==='bibliographic-pointer')return t('linkOnly');const material=bookMaterial(id);if(!material)return '';const rung=ladderRung({material});return rung&&rung!=='personal'?t(`rung_${rung}`):'';},
      facts:(parent,id)=>{const materialId=index?.get?.(id)?.materialId??id;appendDating(parent,materialId);appendPlace(parent,materialId);},
      ends:id=>{const ends=coreBook?.ends(id);if(!ends||!has(ends.from)||!has(ends.to))return null;return {...ends,word:ends.family,color:paint(styleOf('relates').color??'#a5b7cf'),dash:'solid'};},
      // Population cards list their members and founding rows themselves.
      relations:profile==='population'?()=>[]:bookRelations,mentions:profile==='population'?()=>[]:bookMentions,sources:bookSources,apparatus:(parent,id)=>coreBook?.bookApparatus(parent,id),
      countSteps:value=>profile==='antiquity'?countMoves(value):countSteps(value),countRoutes,
      body:context=>profile==='population'
        ?renderPopulationCard(context.body,{material:bookMaterial(context.id),bonsai,tr:value=>tr(value,locale()),open:openInBook})
        :articleBody(context,data)});
    return book;
  }
  function renderContents(parent,options={}){const own=referenceBook();if(!own)return false;own.contents(parent,options);return true;}
  function renderResearch(parent,id){
    const item=index?.get(id);if(!item)return false;
    // A claim is read in the article it belongs to, at its own words.
    if(item.kind==='statement'&&has(item.parentId)){const done=renderResearch(parent,item.parentId);if(done)markClaim(parent,tr(item.record,locale()));return done;}
    if(profile==='antiquity')parent.dataset.termWorks=termWorks(item.record);
    parent.dataset.termNode=item.materialId??(previewMaterials.has(item.id)?item.id:'');
    return !!referenceBook()?.article(parent,item.id);
  }
  function markClaim(parent,words){
    const said=String(words??'').replace(/\s+/g,' ').trim();if(!said)return;
    const node=[...parent.querySelectorAll('.rb-claim-text,.rb-lead-text,.ps-authored,p')].find(item=>item.textContent.replace(/\s+/g,' ').includes(said));if(!node)return;
    const claim=node.closest('.rb-claim')??node;claim.classList.add('is-cited');
    requestAnimationFrame(()=>requestAnimationFrame(()=>claim.scrollIntoView({block:'center'})));
  }
  function appendResearchReferences(parent,id){
    const item=index?.get(id);if(!item)return;
    const fold=el('details','ps-core-fold'),summary=el('summary','',copyLocale(locale())==='en'?'References and dependencies':'Ссылки и зависимости');fold.append(summary);fold.dataset.zone='comparison';
    const own=el('a','source-link',copyLocale(locale())==='en'?'Copyable link to this item':'Точная ссылка на этот предмет');
    const url=new URL(location.href);url.searchParams.set('item',item.id);url.searchParams.set('revision',index.revision);own.href=url.href;fold.append(own);
    const rows=[...item.dependencies.map(reference=>index.get(typeof reference==='string'?reference:reference.id)),...index.references(id)].filter(Boolean);
    // One line per name: several places of one work read as that work once.
    const named=new Map();for(const row of rows){const name=tr(row.title,locale());if(name&&!named.has(name))named.set(name,row);}
    for(const [name,entry] of [...named].slice(0,40)){const target=button(name,'connection-target');target.addEventListener('click',()=>shell.dispatchEvent(new CustomEvent('public-research-open',{bubbles:true,detail:{id:entry.id}})));fold.append(target);}
    parent.append(fold);
  }
  function findEdge(id,graph=graphState()){
    const drawn=graph.edges.find(edge=>edge.id===id);if(drawn)return drawn;
    // The tree can show a route step or a book's own containment link
    // without a saved graph record. Open exactly that projected link.
    if(treeView()&&String(id).startsWith('tree:'))return shownView?.edges.find(edge=>edge.id===id)??null;
    const item=index?.get(id);
    return item?.kind==='relation'?{id,from:graphIdForMaterial(core?.materialIds?.[item.record.from]??item.record.from),to:graphIdForMaterial(core?.materialIds?.[item.record.to]??item.record.to),kind:'relates',label:item.record.verb,coreRecord:item.record}:null;
  }
  // A chosen line the view no longer draws (a trace turned off, a lens changed) is let go, and the column is drawn anew without it.
  function dropEdge(){selectedEdge=null;sky?.selectEdge(null);renderColumn();renderOrientation();refreshSky();}
  function renderEdge(id,{into=panelContent,pane=null}={}){
    const graph=graphState(),trace=traceLinks.get(id),drawn=shownView?.edges.find(item=>item.id===id);
    // A traced concept marks two occurrences. It never asserts a relation between them.
    const edge=String(id).startsWith('trace:')?trace:findEdge(id,graph);
    if(!edge)return pane?false:dropEdge();
    into.replaceChildren();
    const endpoint=key=>graph.nodes.find(node=>node.id===key)??shownView?.nodes.find(node=>node.id===key);
    const from=endpoint(edge.from),to=endpoint(edge.to);
    function sentence(verb){
      const ends=el('div','edge-endpoints ps-link-sentence');
      lineStyle(ends,drawn??edge);
      for(const key of [edge.from,edge.to]){
        const node=key===edge.from?from:to;
        const material=matForNode(node)??materialOfGraph(key);
        const name=nodeName(node)||label(material);
        const end=button(name,'ps-link-end'),mark=signOf(material,node);
        if(mark)end.prepend(mark);
        if(drawn&&!pane&&!bench){end.dataset.cardEdge=id;end.dataset.cardStar=key;}
        end.addEventListener('click',()=>pane?pane.subject({kind:'node',id:key}):selectNode(key));
        if(ends.childElementCount)ends.append(el('span','ps-link-verb',verb));
        ends.append(end);
      }
      return ends;
    }
    if(trace){
      into.append(el('p','eyebrow',t('traceTitle')),el('h1','',quote(traceName(trace.concept))),sentence(t('traceLink')));
      return true;
    }
    const record=edge.coreRecord??cardSource(edge).coreRecord;
    if(record&&coreView){
      const end=coreId=>previewMaterials.get(core?.materialIds?.[coreId]??coreId);
      // Reveal the words inside the sheet without moving the camera.
      const reveal=focus=>requestAnimationFrame(()=>{
        if(linkReading?.current!==focus||destroyed||reading.hidden||!columnOpen||selectedEdge!==id)return;
        const section=panelContent.querySelector('.ps-grounded'),quote=section?.querySelector('.ps-fragment-text');
        if(!quote)return;
        const tray=section.closest('.ps-bench-tray');
        const view=tray&&getComputedStyle(tray).overflowY==='auto'?tray:reading;
        const inset=8,frame=view.getBoundingClientRect(),bottom=frame.bottom-inset;
        const top=view===reading?panelTop.getBoundingClientRect().bottom:frame.top;
        const start=section.getBoundingClientRect().top;
        const excerpt=quote.getBoundingClientRect(),room=bottom-top;
        const end=section.querySelector('.ps-fragment-map')?.getBoundingClientRect().bottom??excerpt.bottom;
        const refit=focus.reveal==='layout'||focus.reveal==='context';
        followLayout=true;
        if(start>=top&&end<=bottom)return;
        if(!refit&&start<top)return;
        const claim=section.closest('.ps-link-reading').getBoundingClientRect().top;
        // Switching readings asks for the argument. A step or a saved link asks for
        // the words. Measure the passage so two phrases in it share a stable row.
        const argument=focus.reveal==='claim';
        const height=argument?start-claim:excerpt.bottom-start;
        if(height>room&&!bench&&!desktop()&&!sheetFull){
          raiseSheet(true);
          reveal(focus);
          return;
        }
        let anchor=claim;
        if(!argument&&excerpt.bottom-claim>room){
          const words=quote.querySelector('mark')?.getBoundingClientRect()??excerpt;
          anchor=(words.bottom-start<=room?start:words.top)-inset;
        }
        const delta=anchor-top;
        if((refit?Math.abs(delta):delta)<1)return;
        followingGround=view===reading;
        const instant=refit||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        view.scrollBy({top:delta,behavior:instant?'instant':'smooth'});
      });
      const point=(focus,stars)=>{
        if(linkReading?.current!==focus||selectedEdge!==id||destroyed)return;
        sky?.showGround?.(id,stars.map(graphIdForMaterial));
        if(focus.reveal)reveal(focus);
      };
      const change=focus=>{
        if(linkReading?.current===focus&&selectedEdge===id&&!destroyed)
          shell.dispatchEvent(new CustomEvent('public-research-ground',{bubbles:true,detail:linkReading.snapshot()}));
      };
      const reader=(pane?paneCore(pane):coreView).link(into,record,{point,change,reveal,routeTitle:edge.routeStep?.title,bench:pane?false:bench,sentence:drawn&&!bench&&!pane?sentence:null,media:box=>appendLinkMedia(box,{own:record.id??null,ends:[end(record.from),end(record.to)]})});
      if(!pane)linkReading=reader;
      appendResearchReferences(into,record.id??edge.routeStep?.move?.edgeId??id);return true;
    }
    const atlasEdge=atlasEdgeFor(id);
    // The graph copy of an atlas edge may carry only an id; the authored label lives on the atlas edge.
    const relationLabel=relationName(edge),edgeLabel=humanEdgeLabel(edge)||humanEdgeLabel(atlasEdge);
    // A transition is a link a branch or route actually walks; elsewhere it is a relation.
    const openRoute=route?.source==='atlas'?routes.find(item=>item.id===route.id):null,plainId=bareEdgeId(edge.id);
    const authored=profile==='antiquity'?isAuthoredTransition(edge):(openRoute?.transitions??[]).some(item=>bareEdgeId(item.edgeId??item.id)===plainId);
    const title=!isBasedOn(edge)&&edgeLabel&&edgeLabel!==relationLabel&&edgeLabel!==nodeName(from)&&edgeLabel!==nodeName(to);
    const kinds=[from,to].map(node=>node&&kindWord(matForNode(node),node));
    into.append(el('p','eyebrow',authored?t('transition'):kinds.every(Boolean)?kinds.join(' → '):t('relation')));
    if(title&&edgeLabel.length<=120)into.append(el('h1','',edgeLabel));
    into.append(sentence(relationLabel));
    if(title&&edgeLabel.length>120)into.append(el('p','body',edgeLabel));
    const basis=linkBasis(edge),inquiry=basis?.inquiry;
    if(basis){
      const {reason,places,also,kind}=basis;
      if(basis.steps){
        const context=el('section','ps-link-context');
        context.append(el('h3','ps-reading-label',kind),el('p','ps-reading-claim',reason));
        for(const step of basis.steps){
          const line=tr(step?.body,locale());if(!line)continue;
          const note=el('p','ps-card-evidence',line);
          note.prepend(el('strong','',tr(step.title,locale())));context.append(note);
        }
        into.append(context);
      }
      appendReading(into,{reason:basis.steps?'':reason,places,title:kind||undefined},fragments,locale());
      if(also)into.append(el('p','ps-card-evidence',also));
      // Retain bibliographic pointers and notes, without printing a
      // quotation a second time merely because its reference recurs.
      if(inquiry){
        appendGrounds(into,inquiry.grounds?.filter(item=>!citesOf(item).length||item.focus));
        inquiryDetail(into,t('relationLimit'),inquiry.limit);
        inquiryQuestion(into,inquiry.question);
        // Some questions have a separately recorded answer in another
        // chapter. It belongs to the question, not to the edge's warrant.
        const target=matForNode(to);
        if(target?.kind==='question'&&target.inquiry?.answer)appendAnswer(into,target.inquiry.answer);
      }
      const readings=profile==='aesthetics'?(atlasEdge?.grounds??[]).map(key=>previewMaterials.get(key)).filter(Boolean):[];
      if(readings.length){
        into.append(el('h3','ps-reading-label',readingLabel('check')));
        for(const item of readings){
          const open=button(label(item),'connection-target');
          open.addEventListener('click',()=>previewMaterial(item.id));into.append(open);
          fragments.render(into,item.body,{className:'body'});
        }
      }
      // Endpoint context stays explicitly separate from a warrant for the line.
      if(!reason&&!places?.length&&!readings.length&&!bench&&!pane){
        if(!inquiry?.grounds?.length&&!['contains','translates'].includes(edge.kind)&&!String(id).startsWith('tree:'))
          into.append(el('p','muted',readingLabel('gap')));
        const context=el('section','ps-link-context');
        for(const node of [from,to]){
          const material=matForNode(node);if(!material||node.ownerType)continue;
          const line=bookSourceLine(material.id)||glimpse(material);
          if(!line||[nodeName(node),edgeLabel,relationLabel].includes(line))continue;
          if(!context.childElementCount)context.append(el('h3','ps-reading-label',readingLabel('context')));
          const note=el('p','ps-card-evidence',line);
          note.prepend(el('strong','',nodeName(node)));context.append(note);
        }
        if(context.childElementCount)into.append(context);
      }
    }else if(edge.body)fragments.render(into,edge.body,{className:'body'});
    if(!from?.ownerType&&!to?.ownerType)appendLinkMedia(into,{ends:[matForNode(from),matForNode(to)].filter(Boolean)});
    if(!edge.ownerType&&edge.kind!=='contains'&&!isBasedOn(edge)&&!edge.routeStep)into.append(ladderLine('comparison'));
    const proposal=(workspace?.getState?.()?.proposals??[]).find(item=>item.id===edge.proposalId);
    const thread=canInquire&&proposal&&thoughtThreads(personalState).steps.get(proposal.toId);
    if(proposal){
      if(thread)appendThread(into,thread.id);
      into.append(el('p','posture',proposalStatus(proposal)));appendPersonalGrounds(into,[proposal],'proposalGrounds');
    }
    for(const endpoint of [from,to]){
      if(endpoint?.ownerType==='personal-hypothesis'){
        const section=el('section','ps-endpoint-source');section.dataset.end=endpoint===from?'from':'to';section.append(el('h2','minor-title',`${t('endpointRelatedSources')}: ${label(endpoint)}`));
        if(thread&&thread.proposal.id===proposal.id){
          if(endpoint===to)continue;
          appendPersonalGrounds(section,[thread.parent.proposal]);
        }else appendPersonalGrounds(section,personalProposals(endpoint.workspaceHypothesisId));
        into.append(section);continue;
      }
      const source=sourceForMaterial(matForNode(endpoint),endpoint);
      if(!source)continue;
      const section=el('section','ps-endpoint-source');section.dataset.end=endpoint===from?'from':'to';section.append(el('h2','minor-title',`${t('endpointSource')}: ${label(matForNode(endpoint)??endpoint)}`));
      const open=button(`↗ ${sourceActionLabel(source)}`,'text-button');open.addEventListener('click',()=>void openPublicAddress(source.binding).catch(()=>notify(t('unavailable'))));section.append(open);into.append(section);
    }
    if(pane)return true;
    const actions=el('div','reading-actions'),compare=button(t('compare'),'text-button');compare.addEventListener('click',()=>{closePanel();beginCompare(from?.id,to?.id);});actions.append(compare);into.append(actions);return true;
  }
  function selectNode(id,{fromMap=false}={}){
    if(interaction==='connect'){const nextId=id;if(!connectIds.length){connectIds=[nextId];renderInteraction();return;}if(nextId===connectIds[0])return;connectIds=[connectIds[0],nextId];interaction=null;renderInteraction();openRelationDialog();return;}
    if(interaction==='compare'){if(!compareIds.includes(id))compareIds.push(id);if(compareIds.length===2){interaction=null;renderInteraction();renderComparison();}else renderInteraction();return;}
    selectActual(id,{reveal:!fromMap,paintFirst:fromMap});
  }
  function renderInteraction(){
    modeBanner.hidden=!interaction;const first=(interaction==='connect'?connectIds:compareIds)[0];
    if(!interaction){sky?.link(null);return;}
    const node=first&&graphState().nodes.find(item=>item.id===first);
    modeText.textContent=`${t(interaction==='connect'?'modeConnect':'modeCompare')}: ${first?`${label(node?.ownerType==='personal-hypothesis'?node:matForNode(node)??node)} → ${t('modeSecond')}`:t('modeFirst')}`;
    sky?.link(first??null);
  }
  function cancelInteraction(){
    const wasCompare=interaction==='compare';interaction=null;connectIds=[];compareIds=[];renderInteraction();
    refreshSky();renderColumn();
  }
  function previewMaterial(materialId){measureOpen=false;const id=graphIdForMaterial(materialId);selected=id;selectedEdge=null;browsingRoutes=false;searchValue='';search.value='';searchResults.hidden=true;search.blur();personal.hidden=true;columnOpen=true;sky?.selectEdge(null);if(graphState().nodes.some(item=>item.id===id)){sky?.select(id);sky?.reveal(id);}reflect();sky?.refresh();}
  // Choosing a star on the map leaves the map where it is. Choosing it from a list,
  // a link or a step brings it into view only if it would otherwise stay hidden.
  // A star tapped on the map lights at once, and its card is laid after that frame is painted: the response to the
  // finger comes first, the reading a moment after (INP, the time from an input to the next paint).
  let selectTurn=0,lensTurn=0;
  const afterPaint=fn=>requestAnimationFrame(()=>setTimeout(fn,0));
  // A new lens morphs the heading and the reading column into their new state (a view transition); the sky itself
  // switches at once and keeps moving, so the stars are never frozen in a snapshot. Without the platform's view
  // transitions, or when the reader asks for less motion, the lens simply changes.
  let lensMotion=null;
  function endLensMotion(motion){
    if(motion&&motion===lensMotion){lensMotion=null;document.documentElement.classList.remove('tos-lens-vt');}
  }
  function lensTransition(update){
    if(typeof document.startViewTransition!=='function'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){update();return;}
    const root=document.documentElement;
    root.classList.add('tos-lens-vt');
    try{lensMotion=document.startViewTransition(update);}
    catch{root.classList.remove('tos-lens-vt');update();return;}
    // An interrupted transition settles independently of the one that replaced it.
    const motion=lensMotion,finish=()=>endLensMotion(motion);
    motion.finished.then(finish,finish);
  }
  function frameThought(id){
    const neighbours=linksOf(id).map(e=>e.from===id?e.to:e.from);
    if(neighbours.length)sky?.revealAll([id,...neighbours]);
    else sky?.reveal(id);
  }
  function selectActual(id,{reveal=false,paintFirst=false}={}){
    const turn=++selectTurn;
    // Light the star immediately. Frame its neighbourhood only once the
    // reading column and the turn toward that star have their final targets.
    if(paintFirst&&id!==selected&&typeof requestAnimationFrame==='function'){sky?.select(id,{frame:!treeView()});sky?.selectEdge(null);afterPaint(()=>{if(turn===selectTurn&&!destroyed)selectActual(id,{reveal});});return;}
    const changed=id!==selected;measureOpen=false;selected=id;selectedEdge=null;browsingRoutes=false;personal.hidden=true;columnOpen=true;
    // In a lens that groups, the map is drawn again so that the chosen star's whole neighbourhood is on it; on the
    // Population's tree a chosen member is drawn again as a star, out of the dots.
    if(changed&&(profile==='population'||(!measuredLens(lens)&&(core||lens!=='tree'))))refreshSky();
    sky?.setCloseIn?.(treeView()||gatherView());sky?.select(id,treeView()?{frame:changed}:undefined);sky?.selectEdge(null);renderColumn();
    // On the tree a chosen star turns to face the reader, with what grew from it and what it grew from.
    if(changed&&(treeView()||gatherView())){
      const node=shownView?.nodes?.find(node=>node.id===id),at=node?.position;
      if(at&&Math.hypot(at[0],at[2])>1)sky?.turnTo?.(Math.atan2(at[0],at[2]));
      if(node?.personalRole)frameThought(id);
    }
    // A newly chosen star's card opens at its beginning, not where the previous card was scrolled to.
    if(changed){reading.scrollTop=0;panelContent.scrollTop=0;}
    renderOrientation();sky?.refresh();if(reveal||!desktop()||treeView()&&changed)sky?.reveal(id);}
  // A chosen link brings its stars into the view and turns the space toward them.
  function selectEdge(id){selectTurn++;measureOpen=false;selectedEdge=id;selected=null;browsingRoutes=false;personal.hidden=true;columnOpen=true;sky?.select(null);sky?.selectEdge(id);renderColumn();renderOrientation();refreshSky();}
  function openPanel(){columnOpen=true;renderColumn();sky?.refresh();}
  function closePanel(){selectTurn++;const leaving=!!selected&&!route,returnToTree=treeView()&&!route&&!!(selected||selectedEdge);selected=route?routeStepNode:null;selectedEdge=null;sky?.select(selected);sky?.selectEdge(null);
    if(returnToTree)sky?.frame?.({resume:true});else if(leaving&&gatherView())sky?.frame?.();
    if(!route)columnOpen=false;
    // A member let go on the Population's tree goes back among the dots.
    if(leaving&&profile==='population')refreshSky();
    reflect();sky?.refresh();}
  function togglePersonal(){
    if(!personal.hidden){closePersonal();return;}
    personal.hidden=false;reading.hidden=true;columnTab.hidden=true;shell.dataset.bench='false';shell.dataset.reading='true';shell.dataset.column='personal';shell.dataset.columnOpen='true';
    personalState=workspace?.getState?.()??personalState;renderPersonalPanel();sky?.refresh();
  }
  function restoreRouteDock(){renderColumn();sky?.refresh();}
  function closePersonal(){personal.hidden=true;renderColumn();sky?.refresh();}
  function closeRoute(){routeDockTouched=true;route=null;routeStepNode=null;browsingRoutes=false;selected=null;selectedEdge=null;sky?.select(null);sky?.selectEdge(null);persistView();shell.dataset.journey='false';columnOpen=false;reflect();frameSky();}
  function toggleRoutes(){
    routeDockTouched=true;personal.hidden=true;
    // From the measure panel the routes open in its place.
    if(measureOpen){measureOpen=false;browsingRoutes=!!(route||selected||selectedEdge);columnOpen=true;}
    else if(columnMode()==='overview'&&columnOpen){
      if(browsingRoutes)browsingRoutes=false;
      else if(!desktop())columnOpen=false;
      else{renderColumn();deck.querySelector('.ps-route-card')?.focus();return;}
    }else{browsingRoutes=!!(route||selected||selectedEdge);columnOpen=true;}
    renderColumn();renderOrientation();sky?.refresh();
  }
  function routeItems(){return [...routes.map(item=>({...item,source:'atlas'})),...journeyList.map(item=>({...item,source:'manifest'}))];}

  // ------------------------------------------------------------ the reading column
  const desktop=()=>desktopMode.matches;
  function currentRouteItem(){return route?routeItems().find(item=>item.source===route.source&&item.id===route.id)??null:null;}
  function shownRoute(item){return item?.source==='manifest'?localizePublicJourney(item,locale()):item;}
  function columnMode(){
    if(!personal.hidden)return 'personal';
    if(measureOpen)return 'measure';
    if(browsingRoutes)return 'overview';
    if(selectedEdge)return 'edge';
    if(selected&&!(route&&selected===routeStepNode))return 'node';
    return route?'route':'overview';
  }
  function columnCaption(mode){
    const item=currentRouteItem();
    if(mode==='route'&&item)return `${routeWord(item)} · ${t('stepName')} ${routeIndex+1} / ${shownRoute(item)?.steps?.length??0}`;
    if(mode==='node')return t('selected');
    if(mode==='edge')return t('selectedLink');
    if(mode==='measure')return t('measureAction');
    return `${t('routes')} · ${routes.filter(item=>!item.coreChainId||item.featured).length}`;
  }
  let columnSubject='';
  // ------------------------------------------------------------ the workbench
  // The workbench (bench/) lies over the space. The card's own expanded view below stays a way of reading one card at length.
  let benchView=null,benchButton=null,skyMoved=true;
  const covering=new Set();
  function pauseMap(layer,open){
    if(open){
      if(!covering.size){skyMoved=sky?.moving?.()??true;sky?.motion?.(false);}
      covering.add(layer);
    }else if(covering.delete(layer)&&!covering.size&&skyMoved&&!destroyed)sky?.motion?.(true);
  }
  function benchSubjectOfColumn(){const mode=columnMode();return mode==='node'&&selected?{kind:'node',id:selected}:mode==='edge'&&selectedEdge?{kind:'edge',id:selectedEdge}:null;}
  function layOnBench(){const subject=benchSubjectOfColumn();if(!subject||!benchView)return;benchView.add(subject,subjectTitle(subject));paintBenchAdd();}
  function paintBenchAdd(){
    if(!benchView){panelAdd.hidden=true;return;}
    const subject=benchSubjectOfColumn(),held=!!subject&&benchView.holds(subject),word=benchView.t(held?'onBench':'toBench',[subject?subjectTitle(subject):'']);
    panelAdd.setAttribute('aria-pressed',String(held));panelAdd.setAttribute('aria-label',word);setHint(panelAdd,word,'B');
  }
  function paintBenchButton(){
    if(!benchButton||!benchView)return;const count=benchView.store.state.benches.find(item=>item.id===benchView.store.state.active)?.tray.length??0;
    const badge=benchButton.querySelector('.rb-bench-count'),before=Number(badge.textContent)||0;
    benchButton.querySelector('.rb-bench-word').textContent=benchView.t('bench');badge.textContent=count?String(count):'';
    // Something laid from elsewhere: the badge takes it with a breath.
    if(count>before){badge.classList.remove('is-new');void badge.offsetWidth;badge.classList.add('is-new');}
    benchButton.setAttribute('aria-label',`${benchView.t('openBench')}${count?` · ${benchView.t('benchCount',[count])}`:''}`);setHint(benchButton,benchView.t('openBench'),'⇧B');
  }
  function subjectTitle(subject){
    if(subject?.kind==='node'){const node=graphState().nodes.find(item=>item.id===subject.id),material=matForNode(node)??previewMaterials.get(String(subject.id).replace(/^material:/,''));return keepDots(label(node?.ownerType==='personal-hypothesis'?node:material??node??{id:subject.id}));}
    if(subject?.kind==='edge'){
      if(String(subject.id).startsWith('trace:')){const link=traceLinks.get(subject.id);return link?quote(traceName(link.concept)):subject.id;}
      const edge=findEdge(subject.id);if(!edge)return subject.id;
      const end=id=>{const node=graphState().nodes.find(item=>item.id===id);return label(node?.ownerType==='personal-hypothesis'?node:matForNode(node)??node??previewMaterials.get(String(id).replace(/^material:/,''))??{id});};
      return `${end(edge.from)} → ${end(edge.to)}`;
    }
    return '';
  }
  function subjectKind(subject){
    if(subject?.kind==='edge')return 'step';
    if(subject?.kind!=='node')return null;
    const node=graphState().nodes.find(item=>item.id===subject.id),material=matForNode(node)??previewMaterials.get(String(subject.id).replace(/^material:/,''));
    return kindOfStar(material,node)??'concept';
  }
  // A record of the research index as a subject of the bench: a star, a link, or the place of the book it names.
  function benchSubject(id){
    if(!id)return null;const item=index?.get(id);
    if(item?.kind==='relation')return {kind:'edge',id:drawnRelation(item.id)};
    const placeOfCite=cite=>cite?.c&&cite.w==='also-sprach-zarathustra'?{kind:'chapter',chapter:cite.c,language:'de',...(cite.u?.[0]?{unit:cite.u[0]}:{})}:null;
    if(item?.kind==='passage-relation')return placeOfCite(item.record?.from?.cite);
    if(item?.kind==='passage')return placeOfCite(item.record);
    if(item?.kind==='statement'&&item.parentId)return benchSubject(item.parentId);
    const materialId=item?.materialId??String(id).replace(/^material:/,'');
    if(previewMaterials.has(materialId))return {kind:'node',id:graphIdForMaterial(materialId)};
    if(graphState().nodes.some(node=>node.id===id))return {kind:'node',id};
    return null;
  }
  // A card on the workbench is the same card; what it names opens on the bench.
  function paneCore(pane){
    return createCoreView({core,materialTitle,locale,fragments,signOf:materialId=>signOf(previewMaterials.get(materialId)),hint:(element,text)=>setHint(element,text),
      onNode:id=>pane.subject({kind:'node',id:graphIdForMaterial(id)}),onRelation:id=>pane.subject({kind:'edge',id:drawnRelation(id)}),
      onAction:detail=>paneAction(detail,pane),onRoute:id=>{const item=routeItems().find(item=>item.id===id);if(item){benchView?.hide();startRoute(item);}}});
  }
  function paneAction(detail,pane){
    const {action,record,kind,cite}=detail;
    if(action==='read'&&cite?.c&&cite.w==='also-sprach-zarathustra'){pane.read(cite);return;}
    if(action==='compare'){const ids=(kind==='relation'?[record?.from,record?.to]:[record?.id]).map(id=>core?.materialIds?.[id]).filter(Boolean).map(graphIdForMaterial);for(const id of ids)pane.open({kind:'node',id},{place:'auto'});pane.compare?.();return;}
    if(action==='links')return;
    if(action==='continue'){pane.open({kind:'thought',id:''});return;}
    shell.dispatchEvent(new CustomEvent('public-research-action',{bubbles:true,detail}));
  }
  // A fragment or a thought of the bench goes into "My research" as the reader's own record with its exact places.
  function saveBenchExcerpt(fragment,words){
    try{const notes=fragment.notes.map(note=>`${note.kind}: ${note.body}`).join('\n');
      const body=[quote(words),fragment.cite.c,notes].filter(Boolean).join('\n\n').slice(0,3800);
      const saved=workspace?.addHypothesis?.({id:`bench-${fragment.id}`,kind:'excerpt',title:(fragment.label||words).slice(0,480),body,targetId:citationId(fragment.cite)});
      notify(t('saved'));return saved?.id??null;}catch(error){notify(displayPublicError(error,locale));return null;}
  }
  // The active collector is tab-local. Only a draft id travels between
  // cards. A personal claim never enters the public reading URL.
  const inquiryActions=new WeakMap(),draftKey='tos.inquiry.draft.'+profile;
  let draftId='',inquiryDesk=null,loadingInquiry=false,returnPlace=null;
  try{if(canInquire)draftId=sessionStorage.getItem(draftKey)||'';}catch{}
  function pickDraft(id){
    draftId=id||'';
    try{if(id)sessionStorage.setItem(draftKey,id);else sessionStorage.removeItem(draftKey);}catch{}
    for(const action of panelContent.querySelectorAll('.ps-inquiry-trigger'))paintInquiryAction(action);
  }
  function paintInquiryAction(action){
    const address=inquiryActions.get(action);
    if(!address||!benchView)return;
    const {cite,origin}=address,{thoughts,fragments}=benchView.store.state;
    const draft=thoughts[draftId],active=draft?.inquiry&&!draft.saved?draft:null;
    const saved=new Set(personalState?.hypotheses?.map(h=>h.id));
    const records=Object.values(thoughts).filter(t=>t.inquiry&&(!t.saved||saved.has(t.saved)));
    const belongs=t=>t.inquiry&&t.grounds.some(id=>sameSelection(fragments[id]?.cite,cite));
    const held=active?belongs(active):records.some(belongs);
    const key=held?'thread':active?({thesis:'collect',objection:'respond',revision:'revise'})[active.inquiry.role]:'hypothesis';
    action.textContent=(held?'✓ ':'+ ')+readingWord(key,locale());
    action.dataset.held=String(held);
    if(origin.token){
      const tokens=new Set();
      for(const record of records)for(const o of record.inquiry.origins){
        if(o.item===origin.item&&o.revision===origin.revision)tokens.add(o.token);
      }
      for(const step of action.parentElement.querySelectorAll('.ps-ground-step')){
        const has=tokens.has(step.dataset.token);
        step.classList.toggle('ps-cited',has);
        if(has)step.setAttribute('aria-description',readingWord('thread',locale()));else step.removeAttribute('aria-description');
      }
    }
  }
  function returnToCard(origin,cite){
    if(!origin||origin.revision!==index.revision||!index.get(origin.item)||shell.classList.contains('experience-space-inactive'))return false;
    if(!origin.token){
      returnPlace={...origin,cite};
      if(openResearch(origin.item))return true;
      returnPlace=null;return false;
    }
    if(!personal.hidden||!columnOpen||researchSelection()?.id!==origin.item){
      if(!openResearch(origin.item))return false;
    }
    if(linkReading?.current?.id!==origin.item||!linkReading.restore({...origin,reveal:true}))return false;
    shell.dispatchEvent(new CustomEvent('public-research-ground',{bubbles:true,detail:linkReading.snapshot()}));
    return true;
  }
  async function openThoughtInquiry(request,trigger){
    if(loadingInquiry||destroyed)return;
    loadingInquiry=true;trigger.setAttribute('aria-busy','true');
    try{
      const {mountInquiry}=await import('./inquiry.mjs');
      if(destroyed||!trigger.isConnected)return;
      inquiryDesk??=mountInquiry({shell,locale,api,workspace,shelf,fragments,bench:benchView,index,coreView,returnToCard,
        openPublicAddress,pickDraft,active:()=>draftId,visibility:open=>pauseMap('inquiry',open),notify,
        showStep:id=>{
          const node=shownView?.nodes?.find(n=>n.workspaceHypothesisId===id);
          if(!node||shell.classList.contains('experience-space-inactive'))return null;
          return ()=>selectActual(node.id,{reveal:true});
        }});
      await inquiryDesk.open(request,trigger);
    }catch{if(!destroyed)notify(t('unavailable'));}
    finally{loadingInquiry=false;trigger.removeAttribute('aria-busy');}
  }
  async function saveBenchThought(thought,grounds,current){
    try{
      if(!canInquire){
        const body=[thought.thesis.trim(),...grounds.map(item=>`— ${item.label} (${item.cite.c}; ${citationId(item.cite)})`)].join('\n').slice(0,3800);
        const title=(thought.question||thought.thesis).trim().slice(0,480)||t('new');
        return workspace?.addHypothesis?.({id:`bench-${thought.id}-${Date.now().toString(36)}`,kind:'thought',title,body})?.id??null;
      }
      const {saveBenchStep}=await import('./inquiry-model.mjs');
      const id=await saveBenchStep({thought,grounds,fragments,api,workspace,shelf,current});
      notify(t('saved'));return id;
    }catch(error){notify(displayPublicError(error,locale));return null;}
  }
  const benchTerms=new Map();
  function termsOfLanguage(language){if(!benchTerms.has(language)){const forms=termForms(bonsai?.terms,language),lower=new Map();for(const [form,term]of forms)if(!lower.has(form.toLocaleLowerCase(language)))lower.set(form.toLocaleLowerCase(language),term);benchTerms.set(language,{lower,matcher:termMatcher(forms,{greek:language==='grc'})});}return benchTerms.get(language);}
  function mountWorkbench(){
    benchView=createBench({host:shell,profile,locale,onOpenChange:open=>{
      benchButton?.setAttribute('aria-pressed',String(open));
      pauseMap('bench',open);
      if(!open){paintBenchAdd();restoreFocus();}
    },stand:{
      index,core,notify,openReading:core?openReading:null,
      renderCard:(into,subject,pane)=>subject.kind==='edge'?renderEdge(subject.id,{into,pane}):renderNode(subject.id,{into,pane}),
      titleOf:subjectTitle,kindOf:subjectKind,toSubject:benchSubject,
      markTerms:node=>{if(node)terms.mark(node);},
      termFor:(form,language)=>{const term=termsOfLanguage(language).lower.get(String(form).toLocaleLowerCase(language));return term?{term,module:bonsai?.terms}:null;},
      termNode:term=>{const id=termNode(term);return id?{kind:'node',id:graphIdForMaterial(id)}:null;},
      termsIn:(words,language)=>{const found=termsOfLanguage(language).matcher?.find(String(words))??[],seen=new Set();return found.filter(item=>!seen.has(item.term.id)&&seen.add(item.term.id)).map(item=>({form:item.text,term:item.term}));},
      saveExcerpt:saveBenchExcerpt,saveThought:saveBenchThought,
      readingLanguage:()=>{const language=resolveLocale(locale);return ['ru','en'].includes(language)?language:'de';},
      startChapter:()=>{const material=selected?previewMaterials.get(String(selected).replace(/^material:/,'')):null;const cite=material?.coreId?citedPlaces(index?.get(material.coreId)?.record).find(item=>item.w==='also-sprach-zarathustra'&&item.c):null;return cite?.c??Object.values(benchView?.store.state.fragments??{}).at(-1)?.cite.c??'I.01';},
      isBusy:()=>!!fragments.reader?.dialog?.open||dialog.open,
    }});
    benchView.store.subscribe(()=>{paintBenchButton();paintBenchAdd();});
    // What a card, an article or an active word opens while the bench is open, opens on the bench.
    shell.addEventListener('public-research-open',event=>{if(!benchView?.isOpen())return;const subject=benchSubject(event.detail?.id);if(!subject)return;event.preventDefault();event.stopImmediatePropagation();benchView.ctx.open(subject);});
    if(header){
      benchButton=button('','rb-bench');benchButton.setAttribute('aria-pressed','false');benchButton.innerHTML=`${BENCH_ADD_ICON}<span class="rb-bench-word"></span><span class="rb-bench-count"></span>`;
      benchButton.addEventListener('click',()=>benchView.toggle());
      const toolbar=header.querySelector('.main-tools, .pr-toolbar'),library=toolbar?.querySelector('.corpus-open');
      if(library)library.after(benchButton);else toolbar?.prepend(benchButton);
      // The workbench belongs to the original mode; the reference and learning modes keep their own page.
      new MutationObserver(()=>{if(header.dataset.mode&&header.dataset.mode!=='original')benchView?.hide();}).observe(header,{attributes:true,attributeFilter:['data-mode']});
    }
    paintBenchButton();paintBenchAdd();
  }
  // The card of a chosen star or link expands over the whole space (space-bench.mjs): the source, its reading and its
  // comparison side by side, the reader's own work with the comparison. The workbench itself lives in bench/.
  let bench=false,foldedLink=null;
  // The open card folds back to the sky; the folded one spreads over the whole space.
  const benchIcon=open=>iconMarkup(open?'benchClose':'benchOpen',18);
  function toggleBench(open=!bench){
    // The wide view inserts two whole cards around a link. Only follow the
    // citation into it if the reader was actually looking at those words.
    const focus=linkReading?.current;
    const quote=open&&focus&&panelContent.querySelector('.ps-grounded .ps-fragment-text');
    const words=quote&&(quote.querySelector('mark')??quote).getBoundingClientRect();
    const visible=!!words&&words.bottom>panelTop.getBoundingClientRect().bottom&&words.top<reading.getBoundingClientRect().bottom;
    const same=!open&&focus&&foldedLink&&foldedLink.token===focus.token&&foldedLink.original===focus.original&&
      foldedLink.width===shell.clientWidth&&foldedLink.height===shell.clientHeight;
    if(open&&focus)foldedLink={...linkReading.snapshot(),visible,scroll:reading.scrollTop,width:shell.clientWidth,height:shell.clientHeight};
    bench=open;
    renderColumn(open?visible:!same);
    if(!open&&focus){
      followingGround=true;
      if(same){
        // The replacement card starts with a one-line placeholder. Even a
        // cached passage fills asynchronously, after the browser clamps scrollTop.
        const visit=foldedLink,reader=linkReading;
        followLayout=visit.visible;
        const restore=()=>{
          if(destroyed||linkReading!==reader||foldedLink!==visit)return;
          followingGround=true;
          reading.scrollTop=visit.scroll;
          foldedLink=null;
        };
        const pending=panelContent.querySelector('.ps-grounded .ps-fragment[aria-busy]');
        if(pending)pending.addEventListener('ps-fragment-painted',()=>requestAnimationFrame(restore),{once:true});
        else restore();
      }else{reading.scrollTop=0;foldedLink=null;}
    }
    panelBench.focus({preventScroll:true});sky?.refresh();
  }
  // A card drawn again for the same star keeps each tray where the reader left it.
  const benchTrays=()=>new Map([...panelContent.querySelectorAll('.ps-bench-tray')].map(tray=>[tray.parentElement.dataset.step,tray.scrollTop]));
  // One end of a link on the bench: the star itself, in its own words, beside the other end.
  function benchEnd(graphId,side){
    const node=graphState().nodes.find(item=>item.id===graphId),materialId=String(graphId??'').replace(/^material:/,''),material=matForNode(node)??previewMaterials.get(materialId);
    if(!node&&!material)return null;
    const end=el('article','ps-bench-end'),head=el('header','ps-bench-end-head');end.dataset.end=side;
    head.append(kindLine(material,node));
    const title=button(label(node?.ownerType==='personal-hypothesis'?node:material??node),'ps-bench-end-title');title.addEventListener('click',()=>node?selectNode(node.id):previewMaterial(materialId));head.append(title);
    const witness=material&&!material.route?sourceLine(material,{materials:previewMaterials,entryByLegacyId:collectionByLegacyId,locale:locale()}):'';if(witness)head.append(el('p','ps-source-line',witness));
    end.append(head);
    if(material?.coreId&&coreView)coreView.brief(end,material.coreId);
    else if(material){const body=material.atlasBody??material.body;if(body)fragments.render(end,body,{className:'body'});const asked=tr(material.question,locale()).trim();if(asked){const card=el('section','ps-question-card');card.append(el('span','eyebrow',t('questionLabel')),el('p','',asked));end.append(card);}}
    else if(node?.body)end.append(el('p','body',node.body));
    return end;
  }
  // The named parts of a column of the bench: each part that opens with a heading of its own.
  function benchMarks(tray){
    const marks=[],seen=new Set();
    const visit=part=>{
      if(part.matches('.ps-core-card,.ps-core-link,.ps-authored,.ps-bench-work,.ps-card-relations')){for(const child of part.children)visit(child);return;}
      const heading=part.matches('details')?part.querySelector(':scope>summary'):part.querySelector(':scope>h2,:scope>h3,:scope>.eyebrow');
      const name=heading?.textContent.trim().replace(/\s+/g,' ');
      if(name&&name.length<=40&&!seen.has(name)){seen.add(name);marks.push({name,target:part});}
    };
    for(const child of tray?.children??[])visit(child);
    return marks;
  }
  function openBench(mode,trays){
    if(mode==='node'?!selected:!selectedEdge)return;
    if(mode==='edge'){const link=String(selectedEdge).startsWith('trace:')?traceLinks.get(selectedEdge):findEdge(selectedEdge);if(link&&link.from!==link.to)panelContent.append(...[benchEnd(link.from,'from'),benchEnd(link.to,'to')].filter(Boolean));}
    const board=layBench(panelContent,{mode,words:{source:t('rung_source'),reading:t('rung_reading'),comparison:t('rung_comparison'),sourceCaption:t('benchSource'),readingCaption:t('benchReading'),comparisonCaption:t(mode==='edge'?'benchLink':'benchComparison')},heading:line=>setHint(line,t('ladderHint'))});
    // A long column names its parts at its head, and a name brings that part into view.
    for(const step of board.querySelectorAll('.ps-bench-step')){
      const tray=step.querySelector('.ps-bench-tray'),marks=benchMarks(tray);if(marks.length<3)continue;
      const index=el('nav','ps-bench-index');index.setAttribute('aria-label',step.querySelector('.ps-bench-step-title')?.textContent??'');
      for(const {name,target} of marks){const go=button(name,'ps-bench-mark');go.addEventListener('click',()=>target.scrollIntoView({block:'start',behavior:'smooth'}));index.append(go);}
      step.insertBefore(index,tray);
    }
    reading.scrollTop=0;
    if(trays)for(const tray of board.querySelectorAll('.ps-bench-tray'))tray.scrollTop=trays.get(tray.parentElement.dataset.step)??0;
  }
  // The tools of a core card keep the reader in the space: the links open where the card shows them, a comparison is
  // made on the sky as every card makes it, and a place of the book opens in the chapter reader. Continuing the
  // research opens the reader's own work.
  function coreAction(detail){
    const {action,record,kind,cite}=detail;
    if(action==='links'){
      const part=panelContent.querySelector('[data-part=links]'),tab=panelContent.querySelector('.ps-core-tabs [data-tab=links]'),list=panelContent.querySelector('.ps-card-relations');
      if(part){part.scrollIntoView({block:'start',behavior:'smooth'});return;}
      if(tab){tab.click();panelContent.querySelector('.ps-core-pane')?.scrollIntoView({block:'nearest',behavior:'smooth'});return;}
      if(list){list.scrollIntoView({block:'start',behavior:'smooth'});return;}
    }
    if(action==='compare'){const ids=(kind==='relation'?[record?.from,record?.to]:[record?.id]).map(id=>core?.materialIds?.[id]).filter(Boolean).map(graphIdForMaterial);if(ids.length){beginCompare(...ids);return;}}
    if(action==='read'&&cite?.c&&cite.w==='also-sprach-zarathustra'){void fragments.showChapter(cite.c,cite).catch(()=>notify(t('unavailable')));return;}
    shell.dispatchEvent(new CustomEvent('public-research-action',{bubbles:true,detail}));
  }
  function setTrail(next){
    const visit=next.entry!==trail?.entry&&cardVisits.get(next.entry);
    trail=next;renderTrail();
    if(!visit||visit.subject!==columnSubject||visit.lens!==lens||bench)return;
    const sameSize=shell.clientWidth===visit.width&&shell.clientHeight===visit.height;
    if(sameSize&&visit.sheetFull&&!desktop())raiseSheet();
    if(visit.counter)panelContent.querySelector('.ps-reading-options button:last-child')?.click();
    if(sameSize&&visit.pose)sky.restorePose(visit.pose,{ease:true});
    const restore=()=>requestAnimationFrame(()=>{
      if(destroyed||trail?.entry!==next.entry||columnSubject!==visit.subject)return;
      const row=panelContent.querySelector('[data-card-edge="'+CSS.escape(visit.edge)+'"][data-card-star="'+CSS.escape(visit.star)+'"]');
      if(!row)return;
      const select=visit.filter&&row.closest('details')?.querySelector('.ps-card-filter');
      if(select&&[...select.options].some(option=>option.value===visit.filter)){
        select.value=visit.filter;select.dispatchEvent(new Event('change'));
      }
      const box=row.getBoundingClientRect(),top=reading.getBoundingClientRect().top;
      const offset=Math.max(panelTop.offsetHeight,Math.min(visit.top,reading.clientHeight-box.height));
      reading.scrollTop+=box.top-top-offset;
      if(visit.keyboard)(row.matches('button')?row:row.querySelector(visit.verb?'.ps-link-row-verb':'.ps-link-row-end'))?.focus({preventScroll:true});
    });
    // Measure after the deferred rows exist. Browser scroll anchoring may
    // otherwise treat the text below a newly opened list as the return point.
    const list=panelContent.querySelector('.ps-card-relations');
    if(visit.open&&list){list.addEventListener('toggle',restore,{once:true});list.open=true;}
    else restore();
  }
  function renderTrail(){
    const mode=columnMode(),items=trail?.items??[],cursor=trail?.cursor??-1;trailBar.replaceChildren();
    trailBar.hidden=!(mode==='node'||mode==='edge')||!reading.isConnected||items.length<2||cursor<0;if(trailBar.hidden)return;
    const hint=(node,text)=>{node.setAttribute('aria-label',text);setHint(node,text);};
    const step=(glyph,label,word,delta)=>{
      const go=button('','ps-trail-step'),mark=el('span','ps-trail-glyph',glyph),name=el('span','ps-trail-word',label);
      go.append(...(delta<0?[mark,name]:[name,mark]));go.dataset.way=delta<0?'back':'forward';
      hint(go,word);go.disabled=!items[cursor+delta];go.addEventListener('click',()=>trail?.go?.(delta));
      return go;
    };
    const back=step('←',t('trailBackWord'),t('trailBack'),-1),forward=step('→',t('trailForwardWord'),t('trailForward'),1);
    const crumbs=el('ol','ps-trail-crumbs');
    // At the start the only destination is ahead. Show it beside the forward arrow.
    const end=cursor===0&&items[1]?.describe?1:cursor;
    if(end===cursor)items[cursor+1]?.describe?.((_,note)=>hint(forward,t('trailForward')+' · '+note));
    for(let index=Math.max(0,cursor-4);index<=end;index++){
      const item=el('li','ps-trail-crumb'),{title,id}=items[index];
      const name=title&&title!==id?title:humanEdgeLabel(shownView?.edges.find(edge=>edge.id===id))||humanEdgeLabel(atlasEdgeFor(id))||nameOfNode(id);
      item.dataset.near=index>cursor?'next':index===cursor?'current':index===cursor-1?'previous':'far';
      if(index===cursor){const here=el('span','',name);here.setAttribute('aria-current','true');item.append(here);}
      else{const go=button(name,'ps-trail-go');go.addEventListener('click',()=>trail?.go?.(index-cursor));item.append(go);}
      const target=item.children[0];
      items[index].describe?.((label,note)=>{
        item.dataset.ground='true';target.textContent=label;hint(target,note);
        if(index===cursor-1)hint(back,t('trailBack')+' · '+note);
        if(index===cursor+1)hint(forward,t('trailForward')+' · '+note);
      });
      crumbs.append(item);
    }
    trailBar.append(back,crumbs,forward);
    if(bench&&!desktop()&&cursor>1)requestAnimationFrame(()=>{if(crumbs.isConnected)crumbs.scrollLeft=crumbs.scrollWidth;});
  }
  function renderColumn(revealWords=false){
    if(destroyed)return;
    pointFromCard(null);
    const mode=columnMode(),wide=desktop();shell.dataset.column=mode;reading.dataset.mode=mode;
    // A card for another star or link opens at its top, however it was chosen: from the map, a search, a route or a card.
    const subject=mode==='node'?`node:${selected}`:mode==='edge'?`edge:${selectedEdge}`:mode;
    const subjectChanged=subject!==columnSubject;
    if(subjectChanged)foldedLink=null;
    if(subject!==columnSubject){const fresh=columnSubject&&(mode==='node'||mode==='edge');columnSubject=subject;if(fresh){reading.scrollTop=0;requestAnimationFrame(()=>{if(columnSubject===subject)reading.scrollTop=0;});}}
    if(mode==='personal'){shell.dataset.bench='false';reading.hidden=true;columnTab.hidden=true;shell.dataset.reading='true';shell.dataset.columnOpen='true';return;}
    // A wide screen shows the column or a tab to reopen it; a narrow screen always keeps the sheet's top bar.
    const wasShown=!reading.hidden;
    reading.hidden=wide&&!columnOpen;columnTab.hidden=!wide||columnOpen;
    // A column that comes or goes on a wide screen changes the map's room: an aspect shown in it is laid out and framed again.
    if(wide&&wasShown===reading.hidden&&(selected||selectedEdge))requestAnimationFrame(()=>{if(aspect&&!destroyed){refreshSky();frameSky();}});columnTab.firstChild.textContent=`‹ ${columnCaption(mode)}`;
    if(!columnOpen||subjectChanged)sheetFull=false;
    shell.dataset.columnOpen=String(columnOpen);shell.dataset.sheet=wide?'':columnOpen?(sheetFull?'full':'open'):'peek';shell.dataset.reading=String(columnOpen);
    panelTitle.textContent=columnCaption(mode);panelTitle.setAttribute('aria-expanded',String(columnOpen));
    // On a narrow screen the tool bar's routes say how many there are, as the folded sheet would.
    footerTools.querySelector?.('[data-tool=routes]')?.setAttribute('data-count',String(routes.filter(item=>!item.coreChainId||item.featured).length));
    panelClose.hidden=!wide&&!columnOpen;panelClose.setAttribute('aria-label',t(mode==='overview'&&!browsingRoutes?'collapseColumn':mode==='route'?'resetRoute':'close'));
    // Only the open card of a star or a link is a workbench; any other column, or a closed one, folds it back.
    const benchable=(mode==='node'||mode==='edge')&&columnOpen;if(!benchable)bench=false;
    const subjectOpen=mode==='node'&&columnOpen&&Boolean(selected)&&!interaction;panelCompare.hidden=panelConnect.hidden=!subjectOpen;
    for(const [node,key] of [[panelCompare,'compareWith'],[panelConnect,'connectWith']]){node.setAttribute('aria-label',t(key));setHint(node,t(key));}
    shell.dataset.bench=String(bench);reading.dataset.bench=String(bench);panelBench.hidden=!benchable;panelBench.innerHTML=benchIcon(bench);panelAdd.hidden=!benchable;paintBenchAdd();
    panelBench.setAttribute('aria-pressed',String(bench));panelBench.setAttribute('aria-label',t(bench?'closeBench':'openBench'));setHint(panelBench,t(bench?'closeBench':'openBench'),'F');
    // Keep sound and help off the text of the middle column.
    const dock=bench&&wide?panelTop:footerTools;
    if(stripDock.parentNode!==dock)dock.insertBefore(stripDock,dock===panelTop?panelTools:toolsMore);
    const trays=bench&&!subjectChanged?benchTrays():null;
    delete panelContent.dataset.termWorks;delete panelContent.dataset.termNode;
    renderRoutes();renderLensControls(mode);
    const saved=!subjectChanged&&linkReading?.snapshot();
    followLayout=!!saved&&revealWords;
    linkReading=null;
    if(mode==='overview')renderWelcome();else if(mode==='route')renderStepNode();else if(mode==='node'){renderNode(selected);paintAgentsHere(selected);}else if(mode==='edge')renderEdge(selectedEdge);else if(mode==='measure')renderMeasure();
    if(saved)linkReading?.restore({...saved,reveal:revealWords?'layout':false});
    if(bench)openBench(mode,trays);
    // The scale of time shows the chosen move's author's life, so a new choice redraws its strip.
    if(measuredLens(lens)&&scaleChoice!==selected)refreshSky();
    terms.mark(panelContent);renderTrail();
    if(treeView()&&lastPose)paintNear();
    shell.dispatchEvent(new CustomEvent('public-research-selection',{bubbles:true,detail:researchSelection()}));
  }
  // The close button climbs one level: a chosen star or link, then the open branch, then the column itself.
  function closeColumnLayer({collapse=true}={}){
    const mode=columnMode(),wasOpen=columnOpen;
    if(mode==='measure'){measureOpen=false;reflect();return true;}
    if(treeView()&&!route&&(mode==='node'||mode==='edge')){closePanel();return true;}
    if(mode==='node'||mode==='edge'){selected=route?routeStepNode:null;selectedEdge=null;sky?.select(selected);sky?.selectEdge(null);if(!route)columnOpen=false;}
    else if(mode==='overview'&&browsingRoutes)browsingRoutes=false;
    else if(mode==='route'){closeRoute();return true;}
    else if(collapse)columnOpen=false;
    else return false;
    reflect();refitAfter(wasOpen);
    return true;
  }
  function toggleSheet(){if(desktop()){reading.scrollTo?.({top:0,behavior:'smooth'});return;}if(sheetFull){sheetFull=false;reading.scrollTop=0;renderColumn();return;}const wasOpen=columnOpen;columnOpen=!columnOpen;renderColumn();refitAfter(wasOpen);}
  // On a phone the open sheet leaves the upper map in view; reading on down its card raises it to the whole height, and its title lowers it again.
  let sheetFull=false,followingGround=false,followLayout=false;
  // A guided scroll must not change the sheet height midway to its destination.
  const releaseGround=event=>{
    followingGround=false;
    if(event.type!=='scrollend'){
      followLayout=false;
      if(!bench)foldedLink=null;
    }
  };
  for(const event of ['pointerdown','keydown','wheel','scrollend'])
    reading.addEventListener(event,releaseGround,{capture:true,passive:true});
  reading.addEventListener('scroll',()=>{
    if(bench||followingGround||sheetFull||desktop()||!columnOpen||reading.scrollTop<28)return;
    // Auto-expansion is part of the scroll. Keep the text under the finger:
    // a moving button can otherwise deliver a tap to the illustration below.
    const top=reading.getBoundingClientRect().top,scroll=reading.scrollTop;
    // A short scroll may not yet have enough text above it to fill the
    // extra space. The sheet can grow at most to the top or its content.
    if(scroll<Math.min(top,reading.scrollHeight-reading.clientHeight))return;
    raiseSheet(true);
    reading.scrollTop=Math.max(0,scroll+reading.getBoundingClientRect().top-top);
  },{passive:true});
  // The sheet also follows the finger by its top bar, as a bottom sheet does: a pull up raises it one step, a pull down lowers it one.
  // The title's tap does the same for a pointer that does not drag, and for the keyboard.
  function raiseSheet(immediate=false){
    if(!columnOpen){toggleSheet();return;}
    if(sheetFull)return;
    sheetFull=true;shell.dataset.sheet='full';
    if(immediate)reading.getAnimations?.().find(a=>a.transitionProperty==='max-height')?.finish();
  }
  function lowerSheet(){if(sheetFull||columnOpen)toggleSheet();}
  // The finger is followed over the whole window: a quick pull leaves the top bar before its first move arrives.
  let sheetDrag=null,dragClick=false;
  const moveSheetDrag=event=>{
    if(sheetDrag?.id!==event.pointerId)return;const dy=event.clientY-sheetDrag.y;
    if(!sheetDrag.moved){if(Math.abs(dy)<8)return;sheetDrag.moved=true;shell.dataset.dragging='true';}
    reading.style.translate=`0 ${dy<0?Math.max(-48,dy/3):dy}px`;
  };
  const endSheetDrag=event=>{
    if(sheetDrag?.id!==event.pointerId)return;const {moved,y}=sheetDrag;sheetDrag=null;
    window.removeEventListener('pointermove',moveSheetDrag);window.removeEventListener('pointerup',endSheetDrag);window.removeEventListener('pointercancel',endSheetDrag);
    if(!moved)return;delete shell.dataset.dragging;reading.style.translate='';dragClick=true;setTimeout(()=>{dragClick=false;},0);
    if(event.type!=='pointerup')return;const dy=event.clientY-y;if(dy<-36)raiseSheet();else if(dy>36)lowerSheet();
  };
  panelTop.addEventListener('pointerdown',event=>{
    if(desktop()||event.button>0||event.target.closest('button:not(.ps-column-title)'))return;sheetDrag={id:event.pointerId,y:event.clientY,moved:false};
    window.addEventListener('pointermove',moveSheetDrag);window.addEventListener('pointerup',endSheetDrag);window.addEventListener('pointercancel',endSheetDrag);
  });
  const swallowDragClick=event=>{if(dragClick){dragClick=false;event.stopPropagation();event.preventDefault();}};window.addEventListener('click',swallowDragClick,true);
  function openColumn(){const wasOpen=columnOpen;columnOpen=true;renderColumn();refitAfter(wasOpen);}
  // A column or sheet opened or closed beside the scale of time changes its free area, so the scale refits; elsewhere the camera stays.
  // A sheet that opens or closes changes the room an aspect has: it is laid out and framed again.
  function refitAfter(wasOpen){if(wasOpen!==columnOpen&&aspect){refreshSky();frameSky();}else if(wasOpen!==columnOpen&&measuredLens(lens))frameSky();else sky?.refresh();}
  function keepInColumn(node){
    if(!node||reading.hidden)return;const box=reading.getBoundingClientRect(),r=node.getBoundingClientRect(),top=box.top+(panelTop.getBoundingClientRect().height||48);
    if(r.top<top)reading.scrollTop-=top-r.top;else if(r.bottom>box.bottom-12)reading.scrollTop+=Math.min(r.top-top,r.bottom-box.bottom+12);
  }
  // ------------------------------------------------------------ orientation
  function goOverview(){measureOpen=false;
    browsingRoutes=false;selected=null;selectedEdge=null;sky?.select(null);sky?.selectEdge(null);personal.hidden=true;
    if(route){route=null;routeStepNode=null;shell.dataset.journey='false';persistView();}
    columnOpen=false;reflect();frameSky();
  }
  function showRouteLevel(){browsingRoutes=false;selected=routeStepNode;selectedEdge=null;sky?.select(selected);sky?.selectEdge(null);personal.hidden=true;columnOpen=true;reflect();frameSky();}
  function returnToStep(){browsingRoutes=false;selected=routeStepNode;selectedEdge=null;sky?.select(selected);sky?.selectEdge(null);personal.hidden=true;columnOpen=true;reflect();if(selected)sky?.reveal(selected);keepInColumn(deck.querySelector('.ps-step[data-current="true"]'));}
  function renderOrientation(){
    const lensTitleText=lens!=='tree'?tr(lenses.find(item=>item.id===lens)?.title,locale()):'';
    kicker.textContent=lensTitleText;kicker.hidden=!lensTitleText;
    titleButton.textContent=publicTitle();setHint(titleButton,t('toOverview'));
    crumbList.replaceChildren();
    const add=(text,action)=>{const item=el('li','ps-crumb-item');if(action){const b=button(text,'ps-crumb');b.addEventListener('click',action);item.append(b);}else{const current=el('span','ps-crumb ps-crumb-current',text);current.setAttribute('aria-current','location');item.append(current);}crumbList.append(item);};
    const mode=columnMode(),item=currentRouteItem();
    if(item){
      add(`${routeWord(item)} ${quote(tr(shownRoute(item)?.title,locale()))}`,showRouteLevel);
      add(`${t('stepName')} ${routeIndex+1}`,mode==='route'?null:returnToStep);
    }
    if(mode==='node'){const node=graphState().nodes.find(value=>value.id===selected),material=matForNode(node)??previewMaterials.get(String(selected??'').replace(/^material:/,''));add(label(node?.ownerType==='personal-hypothesis'?node:material??node)||t('selected'),null);}
    // A trace line is named by its concept; a link of the graph by its kind.
    if(mode==='edge'){const link=traceLinks.get(selectedEdge),edge=link?null:findEdge(selectedEdge);add(link?`${t('traceLabel')} ${quote(traceName(link.concept))}`:edge?`${t('transition')} · ${relationName(edge)}`:t('transition'),null);}
    titleButton.toggleAttribute('aria-current',!item&&mode==='overview');if(!item&&mode==='overview')titleButton.setAttribute('aria-current','location');
  }
  // ------------------------------------------------------------ routes inside the column
  const voiceCache=new Map();
  function routeVoicesFor(item){
    const key=`${item.source}:${item.id}:${locale()}`;if(voiceCache.has(key))return voiceCache.get(key);
    const voices=routeVoices(shownRoute(item),{references:atlas.references,materials,previewMaterials,entryByLegacyId:collectionByLegacyId,locale:locale()});voiceCache.set(key,voices);return voices;
  }
  function stepWitnesses(step){
    const stepMaterial=materials.get(step?.nodeId)??previewMaterials.get(step?.nodeId);
    // A step names its author, work and place: an Antiquity move by its passage, any other step by its own grounds.
    return profile==='antiquity'?[sourceLine(stepMaterial,{materials:previewMaterials,entryByLegacyId:collectionByLegacyId,locale:locale()})].filter(Boolean):stepWitness(step,{references:atlas.references,locale:locale()});
  }
  function transitionAfter(current,index){
    const steps=current?.steps??[],step=steps[index],next=steps[index+1];if(!step||!next)return null;
    const transition=(current.transitions??[]).find(item=>(item.fromNodeId===step.nodeId&&item.toNodeId===next.nodeId)||(item.from===step.nodeId&&item.to===next.nodeId))??(profile==='zarathustra'&&current.structure!=='comparison-branching'?(current.transitions??[])[index]:null);
    if(!transition)return null;
    // A route may walk an atlas link against its direction, so the line states the link as authored.
    const link=transition.kind?null:atlasEdgeFor(transition.edgeId),kind=transition.kind??link?.kind;
    const course=link?`${label(materials.get(link.from))||link.from} → ${label(materials.get(link.to))||link.to}`:[tr(transition.label,locale()),tr(next.title,locale())].filter(Boolean).join(' → ');
    return current.coreChainId?{kind:null,course:tr(transition.label,locale()),body:transition.body,link}:{kind,course,body:transition.body,link};
  }
  function turnRow(turn,expanded){
    const row=el('div','ps-turn');
    if(turn.kind&&relationWord(turn.kind)){const style=styleOf(turn.kind),word=relationWord(turn.kind),line=el('p','ps-turn-line');row.style.setProperty('--relation-color',paint(style.color));row.style.setProperty('--relation-weight',String((style.weight??1)*1.4));line.dataset.dash=style.dash;line.append(el('i'),el('b','',word),el('span','',turn.course));setHint(line,[style.hint?tr(style.hint,locale()):'',humanEdgeLabel(turn.link)].filter(Boolean).join(' · '));row.append(line);}
    else if(turn.course)row.append(el('p','ps-turn-line ps-turn-plain',turn.course));
    if(expanded&&turn.body)fragments.render(row,turn.body,{className:'ps-turn-body'});
    return row;
  }
  function stepSourceAction(step,witnessCount){
    // A step that shows its places carries the way into the whole work with them.
    if(citesOf(step?.body).length)return null;
    const groundCites=(step?.grounds??[]).flatMap(ground=>citesOf(ground));
    if(groundCites.length){const box=el('div','ps-step-places');for(const cite of groundCites)box.append(fragments.fragment(cite));return box;}
    const source=routeSource(step);if(!source)return null;
    if(source.binding){const open=button(`↗ ${sourceActionLabel(source)}`,'text-button');open.addEventListener('click',()=>void openPublicAddress(source.binding).catch(()=>notify(t('unavailable'))));return open;}
    const language={de:{ru:'немецкий',en:'German'},en:{ru:'английский',en:'English'},fr:{ru:'французский',en:'French'},grc:{ru:'древнегреческий',en:'Ancient Greek'},la:{ru:'латинский',en:'Latin'}}[source.reference?.language];
    const title=[tr(source.reference?.author,locale()),tr(source.reference?.work,locale()),tr(source.reference?.locator,locale()),language&&tr(language,locale())].filter(Boolean).join(' · ');
    if(source.externalUrl){const link=el('a','text-button',witnessCount===1?`↗ ${t('openExternal')}`:`↗ ${t('openExternal')} · ${title}`);setHint(link,title);link.href=source.externalUrl;link.target='_blank';link.rel='noopener noreferrer';return link;}
    return el('p','muted',`${t('bibliographicOnly')}${title?` · ${title}`:''}`);
  }
  function stepNav(index,total,go){
    const nav=el('div','ps-step-nav');
    if(index>0){const previous=button(`← ${t('routePrevious')}`,'text-button');previous.addEventListener('click',()=>go(index-1));nav.append(previous);}
    if(index<total-1){const next=button(`${t('routeNext')} →`,'primary');next.addEventListener('click',()=>go(index+1));nav.append(next);}
    return nav;
  }
  function stepHead(index,title,witness,current,go){
    const head=button('','ps-step-head');head.setAttribute('aria-current',String(current));head.setAttribute('aria-label',`${t('stepName')} ${index+1}: ${title}`);
    head.append(el('span','ps-step-number',String(index+1)),el('span','ps-step-title',title));if(witness)head.append(el('span','ps-step-witness',witness));
    head.addEventListener('click',()=>go(index));return head;
  }
  function renderRoutes(){
    if(!deck)return;for(const detail of deck.querySelectorAll('details[data-route-detail]'))routeDetailState.set(detail.dataset.routeDetail,detail.open);
    // A card that is drawn again no longer hears the pointer leave; its lit way goes out with it.
    const mode=columnMode();deck.replaceChildren();sky?.light(null);deck.dataset.active=String(!!route);deck.dataset.mode=mode;
    if(mode==='overview'){deck.hidden=false;renderRouteList();return;}
    if(!route){deck.hidden=true;return;}
    deck.hidden=false;
    if(mode==='route'){if(route.source==='atlas')renderRouteWalk();else renderJourneyWalk();return;}
    renderRouteStrip();
  }
  function renderRouteList(){
    // Authored branches or routes first; reading routes from the corpus manifest follow as their own group.
    const groups=[[t('routes'),routeItems().filter(item=>item.source==='atlas'&&(!item.coreChainId||item.featured))],[t('journeys'),routeItems().filter(item=>item.source==='manifest')]];
    groups.forEach(([title,items],index)=>{if(!items.length&&index)return;if(index)deck.append(el('h2','minor-title ps-list-title',`${title} · ${items.length}`));renderRouteCards(items);});
  }
  function renderRouteCards(items){
    const list=el('div','ps-route-list');
    for(const item of items){
      const shown=shownRoute(item);if(!shown)continue;
      const card=button('','ps-route-card');if(route&&route.source===item.source&&route.id===item.id)card.setAttribute('aria-current','true');
      card.append(el('span','ps-card-kicker',`${routeWord(item)} · ${routeSize(item,shown.steps?.length??0)}`),el('strong','',tr(shown.title,locale())));
      const question=tr(shown.question??shown.description,locale());if(question)card.append(el('small','',question));
      const voices=routeVoicesFor(item);if(voices.length)card.append(el('span','ps-card-voices',voices.length>4?`${voices.slice(0,4).join(' · ')} …`:voices.join(' · ')));
      card.addEventListener('click',()=>{sky?.light(null);startRoute(item);});list.append(card);
      // Pointed at, a branch or route lights its way through the stars it walks.
      if(item.source==='atlas'){
        // Pointing at a route also begins loading the chapters its steps stand in, so opening it is immediate.
        const light=()=>{const view=new Set((shownView?.nodes??[]).map(node=>node.id));sky?.light(routeStars(shown.steps??[],{graphIdOf:id=>graphIdForMaterial(materials.has(id)?id:String(id).replace(/^material:/,'')),shown:view}));
          fragments.preload?.(citedPlaces([item,...(item.steps??[]).map(step=>previewMaterials.get(String(step.nodeId??step.graphNodeId??'').replace(/^material:/,''))?.record??null)]));};
        const dark=()=>sky?.light(null);
        card.addEventListener('pointerenter',light);card.addEventListener('focus',light);card.addEventListener('pointerleave',dark);card.addEventListener('blur',dark);
      }
    }
    if(!list.childElementCount)list.append(el('p','ps-route-empty',t('noRoutes')));
    deck.append(list);
  }
  // A branch reads top to bottom: every move with its witness, and between moves the kind of transition.
  function renderRouteWalk(){
    const current=routes.find(item=>item.id===route.id),steps=current?.steps??[],item={...current,source:'atlas'};
    const head=el('div','ps-walk-head');head.append(el('span','ps-card-kicker',`${routeWord(item)} · ${routeSize(item,steps.length)}`),el('h2','ps-route-title',tr(current?.title,locale())));
    if(current?.question)head.append(el('p','ps-route-question',tr(current.question,locale())));
    // An agent's route says whose proposal it is (agent-field.mjs).
    if(current?.byAgent)head.append(el('p','ps-card-voices',`${t(current.agent==='replay'?'agentReplay':'agentRoute')}: ${current.byAgent}`));
    const voices=routeVoicesFor(item);if(voices.length)head.append(el('p','ps-card-voices',voices.join(' · ')));
    deck.append(head);
    const list=el('ol','ps-steps');
    steps.forEach((step,index)=>{
      const isCurrent=index===routeIndex,witnesses=stepWitnesses(step),entry=el('li','ps-step');entry.dataset.current=String(isCurrent);
      entry.append(stepHead(index,tr(step.title,locale()),witnesses[0],isCurrent,goRouteStep));
      if(isCurrent){
        const body=el('div','ps-step-body');for(const witness of witnesses.slice(1))body.append(el('p','ps-source-line',witness));
        fragments.render(body,step.body,{className:'ps-step-text'});
        // An Antiquity move leaves a question open, and the next move takes it up: the question belongs to the branch.
        // A Zarathustra step's question asks the reader about the place itself and waits in the learning mode.
        if(profile==='antiquity'&&step.question)inquiryQuestion(body,step.question,'stepQuestion');
        const action=stepSourceAction(step,witnesses.length);if(action?.classList.contains('ps-step-places'))body.append(action);else if(action){const row=el('div','ps-route-actions');row.append(action);body.append(row);}
        entry.append(body);
      }
      if(current.structure==='comparison-branching'){
        for(const transition of current.transitions.filter(turn=>turn.fromNodeId===step.nodeId)){
          const destination=steps.find(target=>target.nodeId===transition.toNodeId);
          entry.append(turnRow({kind:null,course:`${tr(transition.label,locale())} → ${tr(destination?.title,locale())}`,body:transition.body,link:atlasEdgeFor(transition.edgeId)},isCurrent));
        }
      }else{const turn=transitionAfter(current,index);if(turn)entry.append(turnRow(turn,isCurrent));}
      if(isCurrent)entry.append(stepNav(index,steps.length,goRouteStep));
      list.append(entry);
    });
    deck.append(list);
    if(current?.conclusion){const key=`atlas:${route.id}:conclusion`,end=inquiryDetail(deck,t('routeEnd'),current.conclusion,routeDetailState.get(key)??routeIndex===steps.length-1);if(end)end.dataset.routeDetail=key;}
  }
  function renderJourneyWalk(){
    const current=localizePublicJourney(journeyList.find(item=>item.id===route.id),locale()),steps=current?.steps??[],item={...current,source:'manifest'};
    const head=el('div','ps-walk-head');head.append(el('span','ps-card-kicker',`${routeWord(item)} · ${routeSize(item,steps.length)}`),el('h2','ps-route-title',current?.title??''));
    if(current?.question)head.append(el('p','ps-route-question',current.question));deck.append(head);
    const list=el('ol','ps-steps');
    steps.forEach((step,index)=>{
      const isCurrent=index===routeIndex,entry=el('li','ps-step');entry.dataset.current=String(isCurrent);
      entry.append(stepHead(index,step.title??'',step.voice?`${t('voice')}: ${step.voice}`:'',isCurrent,goJourneyStep));
      if(isCurrent){
        const body=el('div','ps-step-body');body.append(el('p','ps-step-text',step.prompt??''));
        const row=el('div','ps-route-actions'),open=button(`↗ ${t('openExact')}`,'text-button');open.addEventListener('click',()=>goJourneyStep(index,true));row.append(open);body.append(row);
        entry.append(body,stepNav(index,steps.length,goJourneyStep));
      }
      list.append(entry);
    });
    deck.append(list);
    for(const [field,key] of [['readingHypothesis','argument'],['strongAlternative','counterReading']])if(current?.[field]){const stateKey=`${route.source}:${route.id}:${field}`;const detail=inquiryDetail(deck,t(key),current[field],routeDetailState.get(stateKey)??false);if(detail)detail.dataset.routeDetail=stateKey;}
  }
  // Away from the step, the branch stays one line above the chosen star, with the way back.
  function renderRouteStrip(){
    const item=currentRouteItem();if(!item){deck.hidden=true;return;}
    const shown=shownRoute(item),back=button('','ps-route-strip');
    back.append(el('span','ps-card-kicker',`${routeWord(item)} · ${t('stepName')} ${routeIndex+1} / ${shown?.steps?.length??0}`),el('strong','',tr(shown?.title,locale())),el('span','ps-strip-return',`← ${t('backToRoute')}`));
    back.addEventListener('click',()=>returnToStep());deck.append(back);
  }
  // The star behind a step keeps its own reading, links and sources, folded beneath the branch.
  let stepNodeOpen=false;
  function renderStepNode(){
    panelContent.replaceChildren();if(!routeStepNode)return;
    const node=graphState().nodes.find(item=>item.id===routeStepNode);if(!node)return;
    renderNode(routeStepNode);
    const parts=[...panelContent.childNodes],fold=document.createElement('details');fold.className='ps-step-node';fold.open=stepNodeOpen;
    fold.addEventListener('toggle',()=>{stepNodeOpen=fold.open;});
    fold.append(el('summary','',`${t('onMap')} · ${label(node.ownerType==='personal-hypothesis'?node:matForNode(node)??node)}`),...parts);
    const title=fold.querySelector('h1');if(title){const smaller=el('h3','ps-step-node-title',title.textContent);title.replaceWith(smaller);}
    panelContent.replaceChildren(fold);
  }
  // The map opens at its full width: the column comes with a chosen star, link or route, and the routes wait behind their tab.
  function syncInitialRouteDock(){
    for(const bar of [lensRail,footer,mapTools])bar.toggleAttribute('data-app-keep-out',!desktop());
    columnOpen=columnMode()!=='overview';renderColumn(followLayout);sky?.refresh();
  }
  function startRoute(item){measureOpen=false;
    routeDockTouched=true;browsingRoutes=false;personal.hidden=true;columnOpen=true;
    route={id:item.id,source:item.source,path:null};routeIndex=0;routeStepNode=null;selectedEdge=null;sky?.selectEdge(null);
    if(item.source==='atlas'){
      const ids=(item.steps??[]).map(step=>step.nodeId??step.graphNodeId).filter(Boolean);
      const materialIds=ids.map(id=>materials.has(id)?id:id.replace(/^material:/,''));
      const current=graphState(),nodeIds=materialIds.map(graphIdForMaterial).filter(id=>current.nodes.some(node=>node.id===id));
      route.path=item.coreChainId?{nodeIds,edgeIds:item.transitions.map(turn=>`atlas:${turn.edgeId}`),restrictEdges:true}:pathThrough(nodeIds,current,shortestPath);if(nodeIds[0]){selected=nodeIds[0];routeStepNode=nodeIds[0];sky?.select(nodeIds[0]);}
    }
    shell.dataset.journey='true';refreshSky();
    if(item.source==='manifest')goJourneyStep(0,false);else if(item.steps?.[0])goRouteStep(0);else reflect();
    reading.scrollTop=0;frameSky();
  }
  function goRouteStep(index){
    const moveFocus=!!document.activeElement?.closest('.ps-route-dock');browsingRoutes=false;
    const item=routes.find(value=>value.id===route?.id),step=item?.steps?.[index];if(!step)return;routeIndex=index;persistView();
    const raw=step.nodeId??step.graphNodeId,materialId=materials.has(raw)?raw:raw?.replace(/^material:/,'');
    // The whole branch is already framed; a step moves the highlight, and the map pans only if the step is out of sight.
    if(materialId){selected=graphIdForMaterial(materialId);routeStepNode=selected;selectedEdge=null;sky?.select(selected);sky?.selectEdge(null);}
    columnOpen=true;reflect();if(selected)sky?.reveal(selected);
    if(moveFocus)deck.querySelector('.ps-step-head[aria-current="true"]')?.focus();
    keepInColumn(deck.querySelector('.ps-step[data-current="true"]'));
  }
  function goJourneyStep(index,open=false){
    const moveFocus=!!document.activeElement?.closest('.ps-route-dock');browsingRoutes=false;
    const item=localizePublicJourney(journeyList.find(value=>value.id===route?.id),locale()),step=item?.steps?.[index];if(!step)return;routeIndex=index;persistView();
    const address={documentId:step.documentId,versionId:step.versionId,unitId:step.unitId};
    const binding=[...sourceMap.values()].find(value=>value.documentId===address.documentId&&value.versionId===address.versionId&&value.unitId===address.unitId);
    const node=binding&&[...sourceMap.entries()].find(([,value])=>value===binding)?.[0];
    routeStepNode=node?graphIdForMaterial(node):null;selected=routeStepNode;selectedEdge=null;sky?.select(selected);sky?.selectEdge(null);
    columnOpen=true;reflect();if(selected)sky?.reveal(selected);
    if(open)void openPublicAddress(address).catch(()=>notify(t('unavailable')));else if(moveFocus)deck.querySelector('.ps-step-head[aria-current="true"]')?.focus();
    keepInColumn(deck.querySelector('.ps-step[data-current="true"]'));
  }
  function sourceForRef(ref){
    for(const [id,value] of sourceMap)if(value.referenceId===ref||value.unitId===ref)return value;
    return null;
  }
  function openCollection(){
    if(!collectionReady)void loadMoreCollection().then(()=>{if(!destroyed&&dialog.open&&collectionRoot?.isConnected)collectionView?.refresh();}).catch(()=>{});
    if(dialog.open)dialog.close();dialog.replaceChildren();collectionRoot=makeDialog(t('library'));collectionRoot.classList.add('ps-collection');
    // The library keeps to its books: the page's language and theme stay in one place, the menu under "more".
    const entries=Array.isArray(library.space?.collection)&&library.space.collection.length?library.space.collection:(library.nodes??[]);
    collectionView=mountCollectionView({root:collectionRoot,entries,locale,
      onReadCatalog:()=>{dialog.close();void api.openLibrary().catch(()=>notify(t('unavailable')));},
      hasMaterial:id=>materials.has(id),materialInGraph:id=>state.nodes.some(node=>node.materialId===id),
      renderAuthored:(parent,value,options)=>fragments.render(parent,value,options),
      onOpenMaterial:id=>{try{const graphId=model.addMaterial(id);checkGraphPersistence();state=model.getState();dialog.close();selectActual(graphId,{reveal:true});reflect();}catch(error){notify(displayPublicError(error,locale));}},
      onOpenSource:item=>{const material=materials.get(item.materialId??item.id)??item;const source=sourceForMaterial(material,{sourceNodeId:item.sourceNodeId??material.sourceNodeId});if(!source)return null;
        const wrap=el('div','ps-collection-source');const open=button(`↗ ${sourceActionLabel(source)}`,'primary ps-source-open');open.addEventListener('click',()=>{dialog.close();void openPublicAddress(source.binding).catch(()=>notify(t('unavailable')));});wrap.append(open);return wrap;}
    });dialog.showModal();
  }
  function openGrow(){
    dialog.replaceChildren();const content=makeDialog(t('growTitle'));if(!(atlas.extensions??[]).length)content.append(el('p','ps-dialog-intro',t('growEmpty')));
    const list=el('div','ps-branch-list');for(const branch of atlas.extensions??[]){const b=button('','ps-branch');b.append(el('strong','',tr(branch.title,locale())),el('span','',tr(branch.subtitle,locale())),el('small','',countText(branch.nodeIds?.length??0,'nodes')));b.addEventListener('click',()=>{model.growAtlas({nodeIds:branch.nodeIds??[],...(branch.edgeIds?{edgeIds:branch.edgeIds}:{})});dialog.close();notifyGraphResult(t('saved'));reflect();frameSky();});list.append(b);}content.append(list,button(`＋ ${t('createBranch')}`,'primary'));content.lastChild.addEventListener('click',openNewThought);dialog.showModal();
  }
  function openNewThought(){
    if(dialog.open)dialog.close();dialog.replaceChildren();const content=makeDialog(t('newNode'));const form=document.createElement('form');const kind=document.createElement('select');for(const value of ['concept','interpretation','question','note'])kind.append(new Option(tr({concept:{ru:'Понятие',en:'Concept'},interpretation:{ru:'Прочтение',en:'Reading'},question:{ru:'Вопрос',en:'Question'},note:{ru:'Заметка',en:'Note'}}[value],locale()),value));
    const title=document.createElement('input');title.maxLength=250;title.required=true;const body=document.createElement('textarea');body.rows=5;body.maxLength=4000;body.required=true;
    form.append(field(t('kind'),kind),field(t('title'),title),field(t('text'),body));const actions=el('div','dialog-actions');actions.append(button(t('cancel')));actions.firstChild.addEventListener('click',()=>dialog.close());const save=document.createElement('button');save.type='submit';save.className='primary';save.textContent=t('save');actions.append(save);form.append(actions);content.append(form);
    form.addEventListener('submit',event=>{event.preventDefault();try{const input={id:'',kind:kind.value,title:title.value.trim(),body:body.value.trim()},id=model.addDraft({kind:kind.value,title:input.title,body:input.body});input.id=`space:${profile}:${crypto.randomUUID()}`;bindHypothesis(input.id,id);saveOwnerBindings();const managed={input,ownerSynced:false};managedDrafts.set(id,managed);try{workspace?.addHypothesis?.(input);managed.ownerSynced=true;notifyGraphResult(t('saved'));}catch{notify(model.persistenceError?.()?t('graphSaveError'):t('saveError'));}personalState=workspace?.getState?.()??personalState;selected=id;selectedEdge=null;dialog.close();reflect();frameSky();}catch(error){notify(displayPublicError(error,locale));}});dialog.showModal();title.focus();
  }
  function field(label,input){const wrapper=el('label','ps-field');wrapper.append(el('span','',label),input);return wrapper;}
  function beginConnect(first){compareBar.hidden=true;interaction='connect';connectIds=first?[first]:[];compareIds=[];closePanel();renderInteraction();}
  function openRelationDialog(){
    dialog.replaceChildren();const from=graphState().nodes.find(item=>item.id===connectIds[0]),to=graphState().nodes.find(item=>item.id===connectIds[1]);const content=makeDialog(t('newEdge'));content.append(el('p','ps-dialog-intro',`${label(from?.ownerType==='personal-hypothesis'?from:matForNode(from)??from)} → ${label(to?.ownerType==='personal-hypothesis'?to:matForNode(to)??to)}`));const form=document.createElement('form'),kind=document.createElement('select');
    for(const key of relationKinds.filter(key=>key!=='contains'))kind.append(new Option(relationWord(key),key));kind.value='relates';const reason=document.createElement('textarea');reason.rows=3;reason.maxLength=500;reason.required=true;form.append(field(t('chooseRelation'),kind),field(t('edgeLabel'),reason));const actions=el('div','dialog-actions');const cancel=button(t('cancel'));cancel.addEventListener('click',()=>{connectIds=[];dialog.close();});const save=document.createElement('button');save.type='submit';save.className='primary';save.textContent=t('save');actions.append(cancel,save);form.append(actions);content.append(form);
    form.addEventListener('submit',event=>{event.preventDefault();try{const edgeId=connectPersonalNodes(connectIds[0],connectIds[1],kind.value,reason.value.trim());connectIds=[];dialog.close();selectEdge(edgeId);notifyGraphResult(t('connected'));}catch(error){notify(displayPublicError(error,locale));}});dialog.showModal();reason.focus();
  }
  function beginCompare(first,second){compareBar.hidden=true;interaction='compare';connectIds=[];compareIds=[first,second].filter(Boolean);if(compareIds.length>=2){interaction=null;renderInteraction();renderComparison();return;}closePanel();refreshSky();frameSky();renderInteraction();}
  function renderComparison(){
    if(compareIds.length<2)return;const values=compareIds.map(id=>graphState().nodes.find(node=>node.id===id));compareBar.replaceChildren();compareBar.hidden=false;
    const close=button('×','icon');close.setAttribute('aria-label',t('close'));close.addEventListener('click',()=>{compareIds=[];compareBar.hidden=true;refreshSky();renderColumn();});compareBar.append(close,el('h2','',t('comparison')));const columns=el('div','ps-compare-columns');
    for(const node of values){const material=matForNode(node),card=el('article','ps-compare-card');card.append(el('h3','',label(node.ownerType==='personal-hypothesis'?node:material??node)),el('p','body',tr(node.body??material?.atlasBody??material?.body,locale())));const source=sourceForMaterial(material,node);if(source){const open=button(sourceActionLabel(source),'text-button');open.addEventListener('click',()=>void openPublicAddress(source.binding).catch(()=>notify(t('unavailable'))));card.append(open);}else if(material?.sourceAccess==='metadata-only')card.append(el('p','ps-source-status',t('bibliographicOnly')));if(node.ownerType==='personal-hypothesis')appendPersonalProposals(card,personalProposals(node.workspaceHypothesisId));columns.append(card);}
    compareBar.append(columns);personal.hidden=true;if(!desktop())columnOpen=false;renderColumn();sky?.refresh();
  }
  function toggleRelations(){
    dialog.replaceChildren();const content=makeDialog(t('filter'));for(const key of relationKinds){const value=styleOf(key),row=el('label','ps-relation-filter'),input=document.createElement('input');input.type='checkbox';input.checked=enabled.has(key);input.addEventListener('change',()=>{if(input.checked)enabled.add(key);else enabled.delete(key);reflect();paintRelations();});row.append(input,el('i',''));row.lastChild.style.background=paint(value.color);row.lastChild.style.setProperty('--relation-color',paint(value.color));row.lastChild.dataset.dash=value.dash??'solid';row.append(el('span','',value.hint?`${tr(value,locale())} — ${tr(value.hint,locale())}`:tr(value,locale())));content.append(row);}
    // The legend opened whole also says what a star's form means, each sign with its word.
    const forms=el('div','ps-relation-forms');forms.append(el('h3','ps-legend-title',t('statusTitle')));
    for(const [form,key] of [['source','formSource'],['proposal','formProposal'],['personal','formPersonal']]){const row=el('div','ps-relation-filter'),chip=el('span','ps-form-chip');chip.dataset.form=form;chip.append(el('i'));row.append(chip,el('span','',`${t(key)} — ${t(`${key}Hint`)}`));forms.append(row);}
    content.append(forms,el('p','muted',t('imagine')));dialog.showModal();
  }
  function makeDialog(title){const head=el('div','dialog-top'),close=button('×','icon');close.addEventListener('click',()=>dialog.close());close.setAttribute('aria-label',t('close'));head.append(el('h2','',title),close);dialog.append(head);const content=el('div','dialog-content');dialog.append(content);return content;}
  // Typing or returning to the field shows the matches; any other repaint keeps the list as open or as put away as it was,
  // so a match once chosen (a route started, a place opened) does not bring the list back over what it opened.
  // A result says its name once: a body that only repeats the title is left out.
  const resultBody=item=>{const body=String(item.body??'').trim();return body&&body.toLocaleLowerCase()!==String(item.title??'').trim().toLocaleLowerCase()?body.slice(0,140):'';};
  function renderSearch({open=false}={}){
    if(!searchResults)return;const shown=open||!searchResults.hidden;searchResults.replaceChildren();const query=searchValue.toLocaleLowerCase();if(!query){searchResults.hidden=true;return;}
    // Names first: a branch called by its own name leads the results.
    const current=graphState(),options={locale:locale()};
    const found=[...previewMaterials.values()].map(item=>({score:searchScore(item,searchValue,{...options,authorTitle:tr(entryByLegacyId.get(item.author)?.title,locale())}),kind:kindWord(item),sign:()=>signOf(item),title:label(item),body:tr(item.atlasBody??item.body,locale()),open:()=>previewMaterial(item.id)}));
    // Routes and their steps are found by their own names too, wherever the library does not already hold them as materials.
    const held=new Set([...previewMaterials.values()].map(item=>item.route?.id).filter(Boolean));
    for(const item of routeItems()){
      const shown=item.source==='manifest'?localizePublicJourney(item,locale()):item;if(!shown||item.source==='atlas'&&held.has(item.id))continue;
      const name=tr(shown.title,locale());
      found.push({score:searchScore({title:shown.title,question:shown.question,body:shown.description,route:shown},searchValue,options),kind:`${routeWord(item)} · ${routeSize(item,shown.steps?.length??0)}`,sign:()=>signElement(document,'branch'),title:name,body:tr(shown.question??shown.description,locale()),open:()=>{searchResults.hidden=true;search.blur();startRoute(item);}});
      if(item.source!=='atlas')continue;
      (shown.steps??[]).forEach((step,index)=>{const material=materials.get(step.nodeId);if(material&&label(material)===tr(step.title,locale()))return;
        found.push({score:searchScore({title:step.title,question:step.question,body:step.body},searchValue,options),kind:`${routeWord(item)} · ${t('stepName')} ${index+1}`,sign:()=>signElement(document,'step'),title:tr(step.title,locale()),body:name,open:()=>{searchResults.hidden=true;search.blur();startRoute(item);goRouteStep(index);}});});
    }
    const available=found.map((entry,index)=>({...entry,index})).filter(entry=>entry.score>0).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,24);
    for(const item of available){const b=button('','ps-result'),kind=el('small','',item.kind),mark=item.sign?.();if(mark)kind.prepend(mark);b.append(kind,el('strong','',item.title));const body=resultBody(item);if(body)b.append(el('span','',body));b.addEventListener('click',item.open);searchResults.append(b);}
    for(const item of current.nodes.filter(node=>node.ownerType==='personal-hypothesis'&&`${node.title} ${node.body}`.toLocaleLowerCase().includes(query))){const b=button('','ps-result'),kind=el('small','',t('personal'));kind.prepend(signElement(document,'personal'));b.append(kind,el('strong','',item.title));const body=resultBody(item);if(body)b.append(el('span','',body));b.addEventListener('click',()=>{searchResults.hidden=true;search.blur();selectActual(item.id);});searchResults.append(b);}
    if(!searchResults.childElementCount)searchResults.append(el('p','ps-no-results',t('emptySearch')));searchResults.hidden=!shown;
  }
  function renderPersonalPanel(){
    if(personal.hidden)return;personalContent.querySelector('.ps-personal-summary')?.remove();const summary=el('p','ps-personal-summary',(copyLocale(locale())==='en')?localeText("Personal thoughts: {0} · proposals: {1}",locale,[personalState?.hypotheses?.length??0,personalState?.proposals?.length??0]):`Личных мыслей: ${personalState?.hypotheses?.length??0} · предложений: ${personalState?.proposals?.length??0}`);personalContent.prepend(summary);
  }
  function toggleFullscreen(){return toggleResearchFullscreen(host);}
  function keyboard(event){
    if(inquiryDesk?.isOpen()||readingView?.isOpen())return;
    // The sheets of the action layer, the desk and the trail keep their own keys: Escape there closes the sheet only.
    if(benchView?.isOpen()||dialog.open||event.target.closest('input,textarea,select,[contenteditable="true"],.ps-personal,.al-palette,.al-capabilities,.al-settings,.ad-sheet'))return;
    const key=event.key.toLowerCase();if((event.ctrlKey||event.metaKey)&&key==='z'){event.preventDefault();event.shiftKey?model.redo():model.undo();checkGraphPersistence();}
    else if(!event.ctrlKey&&!event.metaKey&&!event.altKey){
      // The device's keys (control-prefs.mjs); by default O, /, B and F.
      const keys=controlPrefs?.get?.().keys??{frame:'KeyO',search:'Slash',bench:'KeyB',expand:'KeyF',stars:'KeyG',nextLink:'BracketRight',previousLink:'BracketLeft'};
      if(event.code===keys.frame)frameSky();
      // Close one layer. Android Back uses the cancellation to keep the current page.
      if (key === 'escape') {
        if (fragments.reader?.dialog?.open) {
          fragments.reader.dialog.close();
        } else if (bench) {
          if (personal.hidden) toggleBench(false);
          else closePersonal();
        } else if (!searchResults.hidden) {
          searchResults.hidden = true;
        } else if (interaction) {
          cancelInteraction();
        } else if (!compareBar.hidden) {
          compareIds = [];
          compareBar.hidden = true;
          refreshSky();
          renderColumn();
        } else if (!personal.hidden) {
          closePersonal();
        } else if ((selected || selectedEdge) && !route) {
          closePanel();
        } else if (!closeColumnLayer({collapse: !desktop() && columnOpen})) {
          // A phone's open sheet folds down first; a wide column stays where it is.
          return;
        }
        event.preventDefault();
        return;
      }
      if(event.code===keys.search||(key==='/'&&keys.search==='Slash')){event.preventDefault();search.focus();}
      // B lays the open card on the workbench, or opens the workbench when no card is open (Shift+B always opens it);
      // F spreads the card over the whole screen and folds it back. Both in any keyboard layout.
      if(event.code===keys.bench){event.preventDefault();if(!event.shiftKey&&!panelAdd.hidden)layOnBench();else benchView?.show();return;}
      if(event.code===keys.expand&&!panelBench.hidden){event.preventDefault();toggleBench();return;}
      // The keyboard walks the sky (F2): G brings the focus to the stars, arrows move it to the nearest star that way,
      // ] and [ walk the links of the chosen star, Enter crosses a walked link to its other end, and the menu key
      // (or Shift+F10) opens every action for the star or link it is on.
      const onStar=event.target.closest?.('.tree-star'),onLink=event.target.closest?.('.edge-label');
      if(event.code===keys.stars){event.preventDefault();focusStars();return;}
      if(key==='contextmenu'||(event.shiftKey&&key==='f10')){
        const on=onStar??onLink;if(on){event.preventDefault();on.click();requestAnimationFrame(()=>shell.dispatchEvent(new CustomEvent('public-research-menu',{bubbles:true,detail:{anchor:on}})));return;}
        if(selected||selectedEdge){event.preventDefault();shell.dispatchEvent(new CustomEvent('public-research-menu',{bubbles:true,detail:{}}));return;}
      }
      if(!route&&(event.code===keys.nextLink||event.code===keys.previousLink)){
        const anchor=walking()?walk.anchor:selected;if(anchor){event.preventDefault();walkLinks(anchor,event.code===keys.nextLink?1:-1);return;}
      }
      if(key==='enter'&&walking()&&(event.target===document.body||onLink||event.target.closest?.('canvas'))){event.preventDefault();crossWalk();return;}
      const starArrow={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[key];
      if(starArrow&&onStar&&!event.shiftKey){event.preventDefault();focusNearestStar(onStar,starArrow);return;}
      if(key==='+'||key==='='){event.preventDefault();sky?.zoomBy(1.25);}
      if(key==='-'||key==='_'){event.preventDefault();sky?.zoomBy(1/1.25);}
      // Arrows walk the open branch or route a step at a time.
      const arrow={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[key];
      if(arrow&&!measuredLens(lens)&&(!route||event.shiftKey)&&(event.target===document.body?mapActive:event.target.closest('#tree .tree-stars,#tree canvas,#tree .ps-map-tools'))){event.preventDefault();sky?.turnBy?.(arrow[0]*.12,arrow[1]*.09);return;}
      if(route&&!event.shiftKey&&(key==='arrowleft'||key==='arrowright')&&!event.target.closest('.ps-route-progress')){const next=routeIndex+(key==='arrowright'?1:-1),total=route.source==='atlas'?routes.find(item=>item.id===route.id)?.steps?.length??0:journeyList.find(item=>item.id===route.id)?.steps?.length??0;if(next>=0&&next<total){event.preventDefault();route.source==='atlas'?goRouteStep(next):goJourneyStep(next);}}
    }
  }
  // ---- walking the sky by keys (F2)
  const starButtons=()=>[...shell.querySelectorAll('.tree-star')].filter(node=>node.tabIndex>=0&&!node.hidden&&node.isConnected);
  const starButton=id=>shell.querySelector(`.tree-star[data-node="${CSS.escape(id)}"]`);
  /** Focus the chosen star, or the star nearest the middle of the free map. */
  function focusStars(){
    const chosen=selected?starButton(selected):null;if(chosen&&chosen.tabIndex>=0){chosen.focus({preventScroll:true});return;}
    const area=freeArea({width:shell.clientWidth,height:shell.clientHeight})??{left:0,right:shell.clientWidth,top:0,bottom:shell.clientHeight},origin=shell.getBoundingClientRect();
    const cx=origin.left+(area.left+area.right)/2,cy=origin.top+(area.top+area.bottom)/2;
    let best=null,distance=Infinity;
    for(const node of starButtons()){const box=node.getBoundingClientRect();if(!box.width&&!box.height)continue;const d=Math.hypot(box.left+box.width/2-cx,box.top+box.height/2-cy);if(d<distance){distance=d;best=node;}}
    best?.focus({preventScroll:true});
  }
  /** The nearest star in the direction of an arrow, within a cone of it; nearness across the arrow costs more than along it. */
  function focusNearestStar(from,[dx,dy]){
    const own=from.getBoundingClientRect(),cx=own.left+own.width/2,cy=own.top+own.height/2;
    let best=null,score=Infinity;
    for(const node of starButtons()){
      if(node===from)continue;const box=node.getBoundingClientRect();if(!box.width&&!box.height)continue;
      const x=box.left+box.width/2-cx,y=box.top+box.height/2-cy,along=x*dx+y*dy,across=Math.abs(x*dy-y*dx);
      if(along<=2||across>along*1.8)continue;
      const value=along+across*2.2;if(value<score){score=value;best=node;}
    }
    best?.focus({preventScroll:true});
  }
  // A walk keeps the star it started from while its links are chosen one by one.
  let walk=null;
  const walking=()=>Boolean(walk&&selectedEdge===walk.edge);
  const nameOfNode=id=>{const node=shownView?.nodes?.find(item=>item.id===id)??graphState().nodes.find(item=>item.id===id);return node?label(matForNode(node)??node):id;};
  function linksOf(id){
    const edges=(shownView?.edges??[]).filter(edge=>edge.id&&(edge.from===id||edge.to===id));
    return edges.sort((a,b)=>nameOfNode(a.from===id?a.to:a.from).localeCompare(nameOfNode(b.from===id?b.to:b.from),locale())||String(a.id).localeCompare(String(b.id)));
  }
  function walkLinks(anchor,step){
    const links=linksOf(anchor);if(!links.length){notify(t('noLinksHere'));return;}
    const index=walking()&&walk.anchor===anchor?(walk.index+step+links.length)%links.length:step>0?0:links.length-1;
    const edge=links[index];selectEdge(edge.id);walk={anchor,index,edge:edge.id};
    notify(t('walkLink').replace('{0}',String(index+1)).replace('{1}',String(links.length)));
    requestAnimationFrame(()=>shell.querySelector(`.edge-label[data-edge="${CSS.escape(edge.id)}"]`)?.focus({preventScroll:true}));
  }
  function crossWalk(){
    const edge=(shownView?.edges??[]).find(item=>item.id===walk.edge);if(!edge){walk=null;return;}
    const other=edge.from===walk.anchor?edge.to:edge.from;walk=null;
    selectActual(other,{reveal:true});sky?.reveal?.(other);
    // The sky may draw the star anew after the choice; the focus waits for it a few frames.
    let frames=0;const land=()=>{const node=starButton(other);if(node){node.focus({preventScroll:true});if(document.activeElement===node)return;}if(++frames<20)requestAnimationFrame(land);};requestAnimationFrame(land);
  }
  function restoreFocus(){
    const target=!reading.hidden?(deck.querySelector('.ps-step-head[aria-current="true"]')??panelContent.querySelector('button,a[href]')??reading.querySelector('button,a[href]')):mainActions.querySelector('[data-space-action="routes"]');
    if(!target?.isConnected)return false;target.focus({preventScroll:true});return document.activeElement===target;
  }
  let collectionView=null,collectionRoot=null;
  function refreshLocale(){setLocaleState();benchView?.relocale?.();paintBenchButton();paintBenchAdd();if(!personal.hidden)renderPersonalPanel();if(dialog.open){dialog.querySelector('.dialog-top .icon')?.setAttribute('aria-label',t('close'));}if(dialog.open&&collectionRoot?.isConnected){dialog.querySelector('.dialog-top h2').textContent=t('library');for(const b of dialog.querySelectorAll('[data-public-locale]'))b.setAttribute('aria-pressed',String(b.dataset.publicLocale===locale()));collectionView?.refresh();}}
  function updateWorkspace(){personalState=workspace?.getState?.()??personalState;if(syncingOwner)return;reflect();if(!personal.hidden)renderPersonalPanel();}
  function syncManagedDrafts(next){
    const graphIds=new Set(next.nodes.map(node=>node.id)),ownerIds=new Set((workspace?.getState?.()?.hypotheses??[]).map(item=>item.id));let changed=false;syncingOwner=true;
    try{for(const [id,managed]of managedDrafts){if(!managed.ownerSynced||researchUndoneOwners.has(managed.input.id))continue;if(graphIds.has(id)&&!ownerIds.has(managed.input.id)){workspace?.addHypothesis?.(managed.input);changed=true;}else if(!graphIds.has(id)&&ownerIds.has(managed.input.id)){workspace?.removeHypothesis?.(managed.input.id);changed=true;}}}
    catch{}finally{syncingOwner=false;}
    if(changed)personalState=workspace?.getState?.()??personalState;
  }
  const unsubscribeModel=model.subscribe(next=>{state=next;syncManagedDrafts(next);reflect();});
  const unsubscribeWorkspace=workspace?.subscribe?.(updateWorkspace);
  const showImportResult=()=>{if(personal.hidden)togglePersonal();};
  workspaceRoot.addEventListener('public-research-import-result',showImportResult);
  const researchHistory=event=>{for(const id of event.detail?.removedHypothesisIds??[])researchUndoneOwners.add(id);for(const id of event.detail?.restoredHypothesisIds??[])researchUndoneOwners.delete(id);};
  workspaceRoot.addEventListener('public-research-workspace-history',researchHistory);
  if(question)question.classList.add('ps-question-input');
  searchResults.hidden=true;deck.hidden=true;personal.hidden=true;reading.hidden=true;
  desktopMode.addEventListener('change',syncInitialRouteDock);syncInitialRouteDock();
  checkGraphPersistence();
  await yieldToPage();
  // The free area is what the panel, route dock, heading and toolbars leave visible.
  // On a wide screen the panel column is always reserved, so opening it never moves the map.
  function freeArea({width,height}){
    const box=shell.getBoundingClientRect(),visible=node=>{
      if(!node||node.hidden)return false;
      const style=getComputedStyle(node);
      return style.display!=='none'&&style.visibility!=='hidden';
    };
    const rect=node=>{const r=node.getBoundingClientRect();return {left:r.left-box.left,right:r.right-box.left,top:r.top-box.top,bottom:r.bottom-box.top};};
    const wide=desktopMode.matches,rail=wide&&visible(lensRail)?rect(lensRail):null;
    // The Time lens keeps a strip above the map for its scale, and one at its left for the rows' names.
    const scale=measuredLens(lens);
    // A map of places names its parallels in a narrow strip at its left.
    const left=(rail?rail.right+24:16)+laneStrip()+(lens==='space'&&geography?58:0);
    // On a wide screen the open column is the map's right edge; a collapsed column gives the map its width back.
    const panel=[reading,personal].find(visible),card=panel?rect(panel):null;
    const column=card&&(wide||card.left>width/4),tab=wide&&visible(columnTab)?rect(columnTab):null;
    // The map tools stand over the map, and the stars keep clear of them: on a wide screen at its right, on a narrow one below it.
    const tools=visible(mapTools)?rect(mapTools):null;
    // With an open phone card the controls run down the right side, not
    // across the bottom. Using their top here would discard the free area.
    const beside=tools&&!scale&&(wide||(column||tools.left>width/2)&&tools.bottom-tools.top>tools.right-tools.left);
    const right=Math.min(column?card.left-20:tab?tab.left-16:width-16,beside?tools.left-14:Infinity);
    const below=(visible(heading)?rect(heading).bottom:0)+14;let top=below+(scale&&layoutStrip()?layoutStrip()+4:0);
    const floors=[height-16];
    for(const node of [footer,relationBar])if(visible(node))floors.push(rect(node).top-12);
    // On a narrow screen the scale of time ends above the map's tools, so no row runs under them.
    if(!wide&&tools&&!beside)floors.push(tools.top-10);
    if(card&&!wide)floors.push(column?card.bottom:card.top-14);
    if(!wide&&visible(compareBar))floors.push(rect(compareBar).top-14);
    const bottom=Math.min(...floors);
    // Under an open sheet the scale's strip has no room: its stars keep below the heading and its labels wait.
    if(scale&&bottom-top<120)top=below;
    return bottom-top>=120&&right-left>=120?{left,right,top,bottom}:null;
  }
  // The space turns under a drag and rests a little turned, so its depth shows; Shift, the right button or two fingers move it,
  // a pinch or the wheel zooms, and a star held still is picked up. A measuring lens lays its scale flat and only moves.
  sky=mountConstructorSky(shell,{preparedFog,controls:()=>controlPrefs?.get?.()??null,obstacles:()=>header?[header,searchResults]:[],rest:depth?.rest??null,intro:window.tosCosmos?.handoff?'settled':true,holdToMove:380,turnFromStars:true,touch:true,secondaryPan:true,inertia:true,depthCue:true,planarMoves:true,nativeTitles:false,onThreadSelect:id=>followThread(id),threadsFor:id=>darkThreads(id),onEdgeHover:id=>{const label=id?shell.querySelector(`.edge-label[data-edge="${CSS.escape(id)}"]`):null;if(label)hints?.showFor(label);else hints?.hide();},onPose:pose=>{paintTurn(pose);paintNear(pose);},dragNodes:()=>!measuredLens(lens)&&!treeView()&&!gatherView()&&!aspect,getViewport:freeArea,onSelect:id=>selectNode(id,{fromMap:true}),onMove:(id,moved)=>{const node=graphState().nodes.find(item=>item.id===id),own=node?.position?.[2],position=[moved[0],moved[1],Number.isFinite(own)?own:moved[2]];if(node?.ownerType==='personal-hypothesis'){personalPositions.set(id,position);try{localStorage.setItem(positionsKey,JSON.stringify(Object.fromEntries(personalPositions)));positionsPersistenceError=false;}catch{positionsPersistenceError=true;notify(t('graphSaveError'));};}else try{model.moveNode(id,position);checkGraphPersistence();}catch{}},onEdgeSelect:selectEdge,
    // A click on the empty sky lets a chosen star of the tree go.
    onBackground:()=>{if(selected&&(treeView()||gatherView())&&!route)closePanel();}});
  inkTheme();
  // The reader's page is opaque, and on a narrow screen it covers the whole sky: then the sky rests until any of it shows.
  let flightCover=false;
  function coverMap(active){flightCover=active;coverage();}
  const coverage=()=>{
    if(flightCover){sky?.setCovered?.(true);return;}
    const reader=document.querySelector('.corpus-reader'),canvas=shell.querySelector('canvas.tree-sky');let covered=false;
    if(reader&&reader!==watchedReader){watchedReader=reader;coverWatch?.observe(reader,{attributes:true,attributeFilter:['hidden','data-open']});}
    if(host.dataset.corpusReading&&reader&&!reader.hidden&&canvas){
      const page=reader.getBoundingClientRect(),sky=canvas.getBoundingClientRect(),style=getComputedStyle(reader);
      const left=Math.max(sky.left,0),top=Math.max(sky.top,0),right=Math.min(sky.right,innerWidth),bottom=Math.min(sky.bottom,innerHeight);
      const ground=/^rgba?\(([^)]+)\)$/.exec(style.backgroundColor)?.[1].split(',').map(Number);
      covered=page.left<=left&&page.top<=top&&page.right>=right&&page.bottom>=bottom&&ground?.length>=3&&(ground[3]??1)===1&&style.opacity==='1'&&style.visibility==='visible';
    }
    sky?.setCovered?.(covered);
  };
  // A page without MutationObserver (a test's) keeps its sky drawing under the reader.
  let watchedReader=null;const coverWatch=typeof MutationObserver==='function'?new MutationObserver(coverage):null;coverWatch?.observe(host,{attributes:true,attributeFilter:['data-corpus-reading']});
  coverage();window.addEventListener('resize',coverage);
  // One hint answers a pointer that rests on something, or a keyboard that reaches it: a tool says what it does and its key,
  // a star its kind, when and where, a link its kind and what that kind means. Nothing of it stays on the screen by itself.
  const mac=/Mac|iPhone|iPad/.test(globalThis.navigator?.platform??'');
  // A star's hint ends with what can be done with it: by keys when the keyboard reached it, by a click otherwise.
  function hintActions(id,via){
    const keys=controlPrefs?.get?.().keys??{},menu=[mac?'⌘':'Ctrl',keyLabel(keys.palette??'KeyK')];
    if(via!=='keyboard')return [{keys:[t('hintClick')],text:t('hintCard')},{keys:menu,text:t('hintActions')}];
    const own=[{keys:['Enter'],text:t('hintCard')},{keys:['Shift','F10'],text:t('hintActions')}];
    if(selected===id)own.push({keys:[keyLabel(keys.previousLink??'BracketLeft'),keyLabel(keys.nextLink??'BracketRight')],text:t('hintLinks')});
    return own;
  }
  function starHint(id,via='pointer'){
    if(treeView()&&via==='pointer'&&id===selected&&columnOpen&&!reading.hidden)return null;
    const node=graphState().nodes.find(item=>item.id===id);if(!node)return null;
    if(node.ownerType==='personal-hypothesis')return {eyebrow:t('rungPersonal'),glyph:signElement(document,'personal'),title:label(node),lines:[]};
    const material=matForNode(node),part=partName(profile,material,locale(),{moveIds}),rung=ladderRung({material,node});
    const eyebrow=[kindWord(material,node),rung==='personal'?t('rungPersonal'):t(`rung_${rung}`)].filter(Boolean).join(' · ');
    const lines=[],situationId=material?.id&&chronologyReader?situationOf(material.id):null,words=situationId?datingWords(situationId):null;
    if(words)lines.push(`◷ ${words.when}${words.context?` · ${words.context}`:''}`);
    if(material?.id&&geography&&starSet.has(material.id)){const entry=placeEntryOf(material.id),place=entry?.place?placesReader.place(entry.place):null;if(place)lines.push(`⌖ ${tr(place.label,locale())}`);}
    // On the tree a star's hint also says where it stands in it.
    const note=treeView()&&material?.id?treeLayout.notes?.get(material.id):null;if(note)lines.push(`✧ ${tr(note,locale())}`);
    return {eyebrow,glyph:signOf(material,node),title:keepDots(label(material??node)),lines,actions:hintActions(id,via)};
  }
  function edgeHint(id){
    const edge=shownView?.edges?.find(item=>item.id===id);if(!edge||edge.proposalId)return null;
    const meaning=styleOf(edge.kind)?.hint?tr(styleOf(edge.kind).hint,locale()):'';
    const button=shell.querySelector(`.edge-label[data-edge="${CSS.escape(id)}"]`);
    // Even if one end is out of view, read both names and the actual verb
    // in the same direction as the arrow and its accessible button.
    const statement=treeView()&&button?.getAttribute('aria-label');
    if(statement)return {text:statement,keys:[],note:edge.coreRecord?'':meaning};
    if(!meaning)return null;
    const word=isBasedOn(edge)?relationName(edge):relationWord(edge.kind);
    // A link drawn by its kind alone names itself in its hint; the kind's meaning follows.
    const compact=button?.dataset.compact==='true';
    if(compact&&edge.label&&edge.label!==word)return {text:word?`${word}: ${edge.label}`:edge.label,keys:[],note:meaning};
    return {text:word?`${word}: ${meaning}`:meaning,keys:[],note:''};
  }
  hints=mountHints(shell,{
    selector:'[data-hint],.tree-star,.edge-label,.tree-thread',
    describe:(element,via)=>element.matches('.tree-star')?starHint(element.dataset.node,via):element.matches('.edge-label')?edgeHint(element.dataset.edge):element.matches('.tree-thread')?threadHint(element.dataset.thread):undefined,
    side:element=>element.matches('.tree-star,.tree-thread')?'right':element.closest('.ps-map-tools')?(desktopMode.matches&&!shell.dataset.scale?'left':'bottom'):element.closest('.ps-lens-rail')&&desktopMode.matches?'right':'top',
    moving:element=>element.matches('.tree-star,.edge-label,.tree-thread'),
  });
  // The controls card opens by itself once, after the space's first turn, on a space that turns and over a map the
  // reader has not yet chosen anything on; "Got it" puts it away for good, and the map tools bring it back.
  // controlsDone: this visit has settled whether the card opens by itself (it opened, or it is not to).
  let lastPointer=null,controlsDone=false,controlsTimer=0,arriving=true;
  const notePointer=event=>{lastPointer=event.pointerType==='mouse'?'mouse':'touch';};
  shell.addEventListener('pointerdown',notePointer,{capture:true});
  const storageOf=()=>{try{return window.localStorage;}catch{return null;}};
  controls=mountControls(shell,{storage:storageOf(),anchor:mapTools,locale:()=>locale(),device:()=>lastPointer??(window.matchMedia?.('(hover: none) and (pointer: coarse)').matches?'touch':'mouse')});
  // On a wide desktop the card lies along the foot of the free map, over the legend until it is put away, so that the
  // space itself stays whole in view; elsewhere it stands in the lower left corner of the free map, above the legend and
  // the tools. It is never wider or taller than the map.
  function placeControls(){
    const panel=controls?.element;if(!panel||panel.hidden)return;
    const wide=desktop(),foot=wide&&shell.clientWidth>=1100,area=freeArea({width:shell.clientWidth,height:shell.clientHeight})??{left:8,right:shell.clientWidth-8,top:8,bottom:shell.clientHeight-8};
    // An open reading column is never under the card: its foot stops short of the column's edge.
    if(!reading.hidden&&reading.offsetWidth){const edge=reading.getBoundingClientRect().left-shell.getBoundingClientRect().left-16;if(edge>area.left+260)area.right=Math.min(area.right,edge);}
    const width=foot?Math.max(260,area.right-area.left):wide?Math.min(440,Math.max(260,area.right-area.left)):shell.clientWidth-16,room=Math.max(140,area.bottom-area.top);
    panel.style.width=`${Math.round(width)}px`;panel.style.maxHeight=`${Math.round(room)}px`;
    const height=Math.min(panel.offsetHeight,room);
    panel.style.bottom='auto';panel.style.left=`${Math.round(wide?Math.max(8,area.left):8)}px`;
    panel.style.top=`${Math.round(foot?shell.clientHeight-height-10:Math.max(8,Math.min(shell.clientHeight-height-8,area.bottom-height)))}px`;
  }
  // The reading column opens and closes from many paths, and the first render of a chosen star places the card before
  // the column shows: the card follows the column itself.
  const columnWatch=typeof MutationObserver==='function'?new MutationObserver(()=>{if(controls?.open)placeControls();}):null;
  columnWatch?.observe(reading,{attributes:true,attributeFilter:['hidden']});
  function openControlsOnce(){
    clearTimeout(controlsTimer);controlsTimer=0;
    if(destroyed||controlsDone||controls.open)return;
    const storage=storageOf();
    // A reader who asked not to see it again is settled at once, without touching storage again this visit.
    if(controlsDismissed(storage)){controlsDone=true;return;}
    // On a flat lens it waits for the first space that turns.
    if(measuredLens(lens))return;
    // Not over a chosen star or link, a route, a press, the library, the reader or a search that has the reader's attention,
    // nor while another mode is shown; it waits for them to end.
    const busy=selected||selectedEdge||route||interaction||!personal.hidden||shell.classList.contains('experience-space-inactive')||dialog.open||!searchResults.hidden||shell.querySelector('.tree-sky.dragging')||shell.closest('[inert]')||document.querySelector('[data-corpus-reading]');
    if(busy){controlsTimer=setTimeout(openControlsOnce,1200);return;}
    controlsDone=true;
    // Where the browser keeps nothing, the window does not insist.
    if(!controlsShouldOpen({storage}))return;
    // Keep the tree available on first entry, including the roots behind the guide.
    if(treeView()){
      controlsButton.dataset.discover='true';
      controlsButton.addEventListener('click',()=>{delete controlsButton.dataset.discover;},{once:true});
      return;
    }
    controls.show();placeControls();
  }
  const firstTurn=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?400:2700;
  // Slow first paints and time spent inspecting the photograph do not
  // count as time spent looking at the map.
  Promise.resolve(window.tosCosmos?.finished).then(()=>{
    arriving=false;
    if(!destroyed)controlsTimer=setTimeout(openControlsOnce,firstTurn);
  });
  // On the scale of time a row's name opens its branch.
  const openLane=event=>{
    const lane=event.target.closest?.('.tree-cluster[data-ref]');if(!lane)return;
    // A family of the aspect's links opens in rows of its own; opened again, it closes.
    const facet=/^aspect:([^:]+):(.+)$/.exec(lane.dataset.ref??'');
    if(facet){event.stopPropagation();aspectOpen={...aspectOpen,[facet[1]]:aspectOpen[facet[1]]===facet[2]?null:facet[2]};refreshSky();if(aspect)sky?.revealAll(aspect.ids);return;}
    if(lens==='space'&&geography){
      const ids=geography.members(lane.dataset.ref);if(!ids.length)return;event.stopPropagation();
      if(dialog.open)dialog.close();dialog.replaceChildren();const content=makeDialog(lane.querySelector('.cluster-title')?.textContent??t('placeUnknown'));
      for(const id of ids){const material=previewMaterials.get(id),open=button(label(material),'connection-target');open.addEventListener('click',()=>{dialog.close();previewMaterial(id);});content.append(open);}dialog.showModal();return;
    }
    if(!(lens==='time'&&timeline))return;const item=routeItems().find(entry=>entry.source==='atlas'&&entry.id===lane.dataset.ref);if(!item)return;event.stopPropagation();startRoute(item);
  };
  const openLaneByKey=event=>{if((event.key==='Enter'||event.key===' ')&&event.target.closest?.('.tree-cluster[data-ref]')){event.preventDefault();openLane(event);}};
  shell.addEventListener('click',openLane);shell.addEventListener('keydown',openLaneByKey);
  let refitFrame=0;
  const refitScale=()=>{
    placeControls();
    // A height change alone can move the text from a tray to the sheet.
    if(followLayout&&linkReading)linkReading.restore({...linkReading.snapshot(),reveal:'layout'});
    // Rotating an open card moves its free area. Reframe the same step
    // or arrow in that area without reselecting it or resetting the card.
    if(columnOpen&&canInquire&&(treeView()||gatherView())){
      const step=selected&&shownView?.nodes.find(n=>n.id===selected&&n.personalRole);
      const arrow=selectedEdge&&shownView?.edges.find(e=>e.id===selectedEdge&&e.personalRole);
      if(step||arrow){
        sky?.refresh();
        if(step)frameThought(step.id);else sky?.revealAll([arrow.from,arrow.to]);
      }
    }
    if(!measuredLens(lens))return;
    cancelAnimationFrame(refitFrame);refitFrame=requestAnimationFrame(frameSky);
  };
  window.addEventListener('resize',refitScale);
  const viewParams=new URLSearchParams(location.search),savedRoute=viewParams.get('treeRoute'),savedStep=Number(viewParams.get('treeStep'));
  const restoredRoute=routeItems().find(item=>`${item.source}:${item.id}`===savedRoute);
  if(restoredRoute){startRoute(restoredRoute);const step=Math.max(0,Math.min((restoredRoute.steps?.length??1)-1,Number.isSafeInteger(savedStep)?savedStep-1:0));if(restoredRoute.source==='atlas')goRouteStep(step);else goJourneyStep(step);}
  else if(savedRoute)persistView();
  else if(viewParams.has('treeCard'))openResearch(viewParams.get('treeCard'));
  setLocaleState();frameSky();shell.dataset.ready='true';
  if(upgradeError)notify(copyLocale(locale)==='en'?localeText('The saved graph could not be upgraded. Its original copy is preserved.',locale):'Не удалось перенести сохранённый граф. Исходная копия сохранена.');
  // A new theme repaints what is coloured from code: the relation chips and the links of a route.
  const themeEvent=()=>{if(destroyed)return;inkTheme();setLocaleState();};window.addEventListener('site-theme',themeEvent);
  mountWorkbench();
  // The action layer (action-layer.mjs) reaches the space through these: lenses, routes, search, the bench and the card's tools.
  const actionApi={lenses:()=>lenses.map(item=>({id:item.id,title:item.title})),lens:()=>lens,setLens:id=>{
    // The page agent and workspace restore read the new lens synchronously.
    const item=lenses.find(candidate=>candidate.id===id);if(!item||destroyed)return false;
    lensTurn++;lensMotion?.skipTransition?.();chooseLens(item,true);return true;},
    routeState:()=>route?{id:route.id,source:route.source,step:routeIndex+1}:null,toggleRoutes:()=>toggleRoutes(),setPassageActions:actions=>standOrigin?.setPassageActions?.(actions),terms:()=>bonsaiFor(profile)?.terms?.terms??[],core:()=>library.space?.core??null,
    addMeasureBlock:render=>{measureBlocks.add(render);if(measureOpen)reflect();return ()=>{measureBlocks.delete(render);};},openMeasure:()=>openMeasure(),
    showChapter:key=>fragments.showChapter(key).catch(()=>notify(t('unavailable'))),
    routes:()=>[...routes,...journeyList].map(item=>({id:item.id,source:item.source??'atlas',title:item.title,steps:item.steps?.length??0})),
    // A device's turn (sky-window.mjs) turns the space as the arrows do.
    turnBy:(dx,dy)=>sky?.turnBy?.(dx,dy),
    setTrialLens:spec=>setTrialLens(spec),setHighlight:value=>setHighlight(value),highlightLegend:()=>highlightLegend,setAgentPresence:value=>setAgentPresence(value),agentsLegend:()=>agentsLegend,trialLens:()=>trialLens?{title:trialLens.title,members:trialLens.members.size}:null,setAgentRoutes:(list,group)=>setAgentRoutes(list,group),
    setOwnSkyState:value=>{ownSky=value?{known:new Set(value.known??[]),found:new Set(value.found??[])}:null;if(ownSkyOn)refreshSky();},
    ownSky:()=>({available:Boolean(ownSky?.known.size),on:ownSkyOn,opened:ownSky?.known.size??0}),toggleOwnSky:force=>setOwnSky(force??!ownSkyOn),
    connectFrom:id=>{beginConnect(graphIdForMaterial(index?.get(id)?.materialId??id));return true;},
    // A route starts at its beginning, or at a given step (1-based), as a workplace returns it (workplaces.mjs).
    startRoute:(id,step=null)=>{const item=routes.find(entry=>entry.id===id)??journeyList.find(entry=>entry.id===id);if(!item)return false;startRoute(item);const at=Number.isSafeInteger(step)?Math.max(0,Math.min((item.steps?.length??1)-1,step-1)):0;if(at>0){if(item.source==='atlas'||routes.includes(item))goRouteStep(at);else goJourneyStep(at);}return true;},focusSearch:()=>search.focus(),layOnBench:()=>layOnBench(),canLayOnBench:()=>!panelAdd.hidden,columnTools:panelTools,menuActions:()=>canInquire?[inquiryMenu,...menuFiles]:menuFiles};
  return {root:shell,index,coverMap,branchLines:()=>treeView()?treeBackdrop():[],refreshAtlas:()=>{
    if(destroyed)return;
    // The atlas's links changed (accepted links, TOS-D-0089): what was derived from them is derived again.
    gatherLinksMemo=null;gatherings.clear();
    atlasEdgeById.clear();for(const edge of [...(atlas.edges??[]),...(core?.edges??[])])atlasEdgeById.set(bareEdgeId(edge.id),edge);
    gatherNearEdges();
    refreshSky();
  },selection:researchSelection,restoreGround:saved=>linkReading?.restore(saved),actions:actionApi,sky:()=>sky,openBench:()=>benchView?.show(),bench:()=>benchView,setTrail,openResearch,renderResearch,renderContents,markTerms:node=>terms.mark(node),readingPrompt,fragments,coreView,timeOf:id=>timeline?.spanOf?.(index?.get(id)?.materialId??id)??null,placeOf:id=>placeOf(index?.get(id)?.materialId??id),openPersonal:()=>{if(personal.hidden)togglePersonal();},compare:id=>beginCompare(graphIdForMaterial(index?.get(id)?.materialId??id)),pristineGraphs,openCollection,personalRoot:personalContent,workspaceRoot,agentRoot,refreshLocale,restoreFocus,refreshJourneys(items){journeyList=Array.isArray(items)?items:[];if(route)renderRoutes();},renderJourneys:renderRoutes,model,
    destroy(){if(destroyed)return;destroyed=true;inquiryDesk?.dispose();contextActions.dispose();readingView?.dispose();endLensMotion(lensMotion);coverWatch?.disconnect();columnWatch?.disconnect();window.removeEventListener('resize',coverage);window.removeEventListener('site-theme',themeEvent);window.removeEventListener('resize',refitScale);cancelAnimationFrame(refitFrame);shell.removeEventListener('click',openLane);shell.removeEventListener('keydown',openLaneByKey);unsubscribeModel?.();unsubscribeWorkspace?.();workspaceRoot.removeEventListener('public-research-import-result',showImportResult);workspaceRoot.removeEventListener('public-research-workspace-history',researchHistory);document.removeEventListener('keydown',keyboard);document.removeEventListener('pointerdown',foldOutside,true);document.removeEventListener('pointerdown',foldToolsOutside,true);window.removeEventListener('click',swallowDragClick,true);window.removeEventListener('pointermove',moveSheetDrag);window.removeEventListener('pointerup',endSheetDrag);window.removeEventListener('pointercancel',endSheetDrag);document.removeEventListener('pointerdown',leaveSearch,true);document.removeEventListener('pointerdown',notePress,{capture:true});clearTimeout(controlsTimer);shell.removeEventListener('pointerdown',notePointer,{capture:true});hints?.dispose();controls?.dispose();fragments.dispose();standOrigin?.dispose();api.reader?.setSelectionActions?.([]);desktopMode.removeEventListener('change',syncInitialRouteDock);benchView?.dispose();benchButton?.remove();sky?.dispose();model.dispose();shell.remove();header?.remove();terms.dispose();}};
}
