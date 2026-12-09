---
name: tos-move-in-space
description: Видеть и двигаться в 3D-пространстве стенда Древа Софии как читатель — камера, звёзды в кадре, рука агента, клавиши. Use when an agent must look around, find, reach or open stars on a ToS stand.
---

# Двигаться в пространстве стенда

Экран вычисляем: место звезды = проекция её мировой точки камерой (TOS-D-0092). Поэтому сначала считайте, потом двигайте.

- **Видеть:** `tos_space_look` — звёзды в кадре, ближние первыми; колонки называет сам ответ (`columns`), среди них `reach`, `degree` (число связей) и `weight` (0..1, важность), а `top` — самые весомые id: с них удобно начинать; `reach` — что
  достанет клик (сама звезда, другая звезда, связь, контрол). Держите `token` и спрашивайте `tos_space_changes {token}`.
- **Камера:** `tos_space_camera`; предсказание до движения: `tos_space_predict {pose|ids}`; точка под курсором: `tos_space_unproject`.
- **Рука:** `tos_space_point`, `tos_space_open`, `tos_space_turn {yaw,pitch}`, `tos_space_zoom {ratio, at}`;
  на телефоне — `tos_space_input {input:"touch"}` и `tos_space_pinch`. После каждого жеста — `tos_space_settle`.
- **Клавиши** часто быстрее руки: `tos_space_keys` (как их назначил человек), `tos_space_press {action}`.
  Реестр всех сочетаний: `tos_kit_capabilities {section:"keys"}` (голая клавиша — глагол пространства; Ctrl — текст и
  история; Alt+буква — места приложения).
- **Мешает интерфейс:** `tos_space_operator {mode:"soft"}` — рука сама убирает лишнее перед действием; или `tos_space_tidy`.
- **Скорость:** `tos_space_performance`, `tos_space_timings` — дёшево, читайте, если движение рваное.
- Повтор: `tos_space_record` → `tos_space_replay` повторит жесты точно (с теми же seed).

Смысл (что за звезда, её места) — через `tos_page_*` и `tos_bonsai_*`; рука — только как человек.
