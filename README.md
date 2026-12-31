# 翰林技英 Choice 第四冊 互動教學平台（`115hlc4`）

延續第三冊（`115hlc3`）零後端 GitHub Pages 靜態架構，並升級**評量引擎模組化、後台置頂進度、段考篩選列、考速快刷模式與 A4 錯題訂正列印**。

## 目錄結構

```text
output/115hlc4/
├── index.html                  首頁總覽（段考篩選列、自動置頂、考卷上鎖、無 404 提示）
├── admin.html                  教師管理後台（標題旁頭像 5 秒連點 5 下進入）
├── config.json                 集中控管：pinned 置頂單元與考卷開放狀態
├── quizlet.html                第四冊六課 Quizlet 學習集索引
├── j.png                       管理員隱藏入口頭像
├── quizlet-icon.png            Quizlet 圖示
├── assets/
│   ├── exam-engine.css         共用評量介面與 @media print A4 雙模式樣式
│   └── exam-engine.js          共用評量引擎（計分、四類詳解、TTS、考速計時/連對、列印、防偷跑）
└── L01/
    ├── L01-quiz.html           L01 隨堂測驗（測驗 1＋測驗 2，共 200 分）
    └── L01-speed-quiz.html     L01 考速快刷（測驗 1 單字＋測驗 2 課文填空，共 200 分＋朗讀區）
```

## 控管原則（只有考卷上鎖）

`config.json` 僅控管以下四類**考卷**，以及首頁 `pinned` 置頂課次：

- `quizzes`：`📝 隨堂測驗`（`L01`–`L06`）
- `speed_quizzes`：`⚡ 考速快刷`（`L01`–`L06`）
- `assessments`：`📘 學習評量`（`L01`–`L06`、`R12`、`R34`、`R56`、`R16`）
- `assessments_adv`：`📗 進階評量`（`L01`–`L06`、`R12`、`R34`、`R56`、`R16`）

其餘教材（字卡、S+V 挑戰、課本 Exercises、句型手冊、習作、教學影片、英文易開罐、職場商英專區）皆維持**常駐開放**。

## 共用評量引擎使用方式

每份考卷 HTML 只需定義 `window.EXAM_META` 與 `window.DATA` 並載入共用引擎：

- `theme`: `"violet"`（隨堂）、`"amber"`（考速）、`"teal"`（學習評量）、`"fuchsia"`（進階評量）
- `mode`: `"standard"` 或 `"speed"`（啟用計時碼錶 `⏱️` 與連對 `🔥 Combo`）
- `gateKey` + `unit`: 對應 `config.json` 的上鎖欄位與課次代碼
- 支援題型：`vocab`、`word`、`fill`、`choice`、`cloze`、`match`、`tf`、`sentence`、`readaloud`
- 內建列印：`🖨️ 列印錯題訂正單` 與 `🖨️ 列印空白卷`（純淨 A4 版面）

## 本機預覽與部署注意事項

- 本機預覽建議啟動靜態伺服器（如 `python -m http.server 8000`），以正常讀取 `config.json`。
- 所有文字檔均採 **UTF-8 無 BOM** 編碼，且單檔維持 `< 400 KB`，方便日後以 GitHub Contents API 部署至 `rightwomlvs/115hlc4`。
- 後台 `admin.html` 需設定僅限 `rightwomlvs/115hlc4` 的 Fine-grained Personal Access Token（`Contents: Read and write`）。Token 僅存於瀏覽器 `localStorage`。
