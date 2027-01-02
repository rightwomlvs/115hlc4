# SITE.md — 翰林技英 Choice 第四冊多站架構與路由（全冊完課）

## 站點組成
1. **主平台 (`rightwomlvs/115hlc4`)** — `https://rightwomlvs.github.io/115hlc4/`
   - `index.html`: Bento 課程總覽（單字入口＋進度摘要＋段考篩選＋去重自動置頂＋全冊三帶單元卡，**0 待補頁面**）
   - `admin.html`: 教師管理後台（首頁標題旁頭像 5 秒連點 5 下進入；控管 `pinned` 與四類考卷開關）
   - `config.json`: 集中設定檔（單一真理來源）
   - `quizlet.html`: 六課 Quizlet 單字卡索引（**`18 / 18`** 全數上線）
   - **第一次段考（22 頁已上線）**：`L01/`（10 頁）、`L02/`（10 頁）、`R12/`（2 頁）
   - **第二次段考（23 頁已上線）**：`L03/`（10 頁）、`L04/`（10 頁）、`R34/`（2 頁）、`ESP/lh1-interview.html`（1 頁）
   - **期末考與特色配套（27 頁已上線）**：`L05/`（10 頁）、`L06/`（10 頁）、`R56/`（2 頁）、`R16/`（2 頁）、`ESP/lh2-marketing.html`（1 頁）、`ESP/business-english.html`（1 頁）、`ESP/easy-can.html`（1 頁）
2. **單字練習平台 (`rightwomlvs/115hlc4vocab`)** — `https://rightwomlvs.github.io/115hlc4vocab/`
   - `index.html` + `app.js` + `styles.css`（零建置原生 ES + CSS v2）+ `vocab-data.js`（全冊 **132 筆**離線資料）
   - 支援返回六課選單與返回教材主站雙向導覽

## 共用引擎（`assets/`）
- `exam-engine.css` / `exam-engine.js`: 評量與練習共用引擎（先驗鎖後渲染、`52px` 精簡 HUD＋對齊修復抽屜、`splitSents` 標籤安全保護與 `passage-rich`、四類詳解、A4 雙模式列印）
- `flashcards-engine.css` / `flashcards-engine.js`: 全寬響應式字卡引擎（無斷字、Phonics 手機換行、雙語例句面板）
- `sv-engine.css` / `sv-engine.js`: S+V 句構挑戰引擎（防上標碰撞行距、糖果色斷句、配對中譯）
