# DESIGN.md — 翰林技英 Choice 第四冊（`115hlc4` × `115hlc4vocab`）

## 1. Aesthetic Direction
- **Style**: `02 Precision Bento Grid`（`L3 Modular Bento Grid`）
- **Mood**: 克制、精準、高可讀性（適合大屏課堂投影與手機單手自學）

## 2. Core Color Tokens
| Token | Hex | 用途 |
|---|---|---|
| `--bg-canvas` | `#F8FAFC` | 全站底色（微冷灰白，降低投影反光） |
| `--bg-surface` | `#FFFFFF` | Bento 卡片與面板主底色 |
| `--bg-subtle` | `#F1F5F9` | 內嵌區塊（評量托盤／Hover／鎖定態底色） |
| `--border-default` | `#E2E8F0` | `1px solid` 基礎卡片邊框 |
| `--border-strong` | `#CBD5E1` | 次要按鈕與輸入框邊框 |
| `--text-primary` | `#0F172A` | 主標題與高對比正文 |
| `--text-secondary` | `#475569` | 次要內文與說明 |
| `--text-muted` | `#64748B` | 輔助資訊（WCAG AA ≥ 4.6:1 on white） |
| `--accent-primary` | `#2563EB` | 全站唯一主強調色（Royal Blue） |
| `--accent-hover` | `#1D4ED8` | 主強調色 Hover |
| `--accent-soft` | `#EFF6FF` | 核心學習按鈕淺底 |
| `--status-pinned` | `#D97706` | 目前授課置頂強調（底 `#FFFBEB`） |
| `--status-success` | `#16A34A` | 已上線／答對狀態 |
| `--status-danger` | `#DC2626` | 答錯／警示狀態 |

## 3. Typography（Google Fonts 免費中英字體）
- **Headings**: `'Plus Jakarta Sans', 'Noto Sans TC', sans-serif`（字距 `-0.02em`）
- **Body / UI**: `'Inter', 'Noto Sans TC', sans-serif`（行高 `1.6`）
- **Flashcard Headword**: `'Crimson Pro', serif`
- **Numbers / Scores / Timers / IPA**: `'JetBrains Mono', 'Lucida Sans Unicode', monospace`（`font-variant-numeric: tabular-nums`）

## 4. Spacing, Radius & Elevation
- **Grid**: `4px` 基礎網格（`8, 12, 16, 20, 24, 32px`）；手機端 `390px` 零水平捲軸。
- **Radius**: 按鈕／標籤 `8px–10px`、Bento 卡片 `16px`、膠囊篩選 `9999px`。
- **Elevation**: 以 `1px solid var(--border-default)` 為主，輔以極輕微陰影 `0 1px 2px rgba(15, 23, 42, 0.05)`。

## 5. Do's and Don'ts（Anti-AI-Slop 規範）
- **DO**: 每課卡片固定分三帶——「核心學習（主色）」→「課本配套（白底細框）」→「評量測驗（淺灰內托盤＋清楚鎖態）」。
- **DO**: 考卷鎖態必須同時移除 `text-white`，維持深灰字配淺灰底（對比度 ≥ 4.5:1），且鎖定時不可將題目寫入 DOM。
- **DO**: 考卷捲動後僅固定單行 `52px`–`56px` HUD，並以大題跳轉抽屜取代多排常駐標籤。
- **DON'T**: 禁止紫藍霓虹漸層 hero、禁止單卡十色彩虹按鈕牆、禁止卡片層層巢套。
- **DON'T**: 禁止裝飾性等寬英文小眉標、禁止假即時閃爍綠點（`animate-pulse`）。
- **DON'T**: 禁止將開發者術語（如 `YOUTUBE_ID`、`STATE.md`、`Gate 4`、`原始碼`）外洩給學生端畫面。
