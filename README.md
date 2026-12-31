# 翰林技英 Choice 第四冊 互動教學平台（`115hlc4`）

延續第三冊（`115hlc3`）零後端 GitHub Pages 靜態架構，並升級**評量／字卡／S+V 共用引擎模組化、後台置頂進度、段考篩選列、考速快刷模式與 A4 錯題訂正列印**。

- **主平台網址**：https://rightwomlvs.github.io/115hlc4/
- **單字練習平台（全冊 132 筆・14 題型・無對戰模式）**：https://rightwomlvs.github.io/115hlc4vocab/

## 目前已發布模組

### 第一次段考範圍（L01 + L02 + R12 全套上線）
- **L01 Moving Forward After a Breakup**（生命教育）
  - 常駐開放：`L01-flashcards.html`、`L01-SV-challenge.html`、`L01-exercises.html`、`L01-sentence-pattern.html`、`L01-workbook.html`、`L01-videos.html`
  - 後台控管考卷：`L01-quiz.html`、`L01-speed-quiz.html`、`L01-assessment.html`、`L01-adv-assessment.html`
- **L02 Real, Fake, or AI?**（資訊教育）
  - 常駐開放：`L02-flashcards.html`、`L02-SV-challenge.html`、`L02-exercises.html`、`L02-sentence-pattern.html`、`L02-workbook.html`、`L02-videos.html`（含 Vox 雙語動畫 7 章節＋47 段可點擊字幕）
  - 後台控管考卷：`L02-quiz.html`、`L02-speed-quiz.html`、`L02-assessment.html`、`L02-adv-assessment.html`
- **R12 複習卷｜第 1～2 課**
  - 後台控管考卷：`R12-assessment.html`、`R12-adv-assessment.html`

## 控管原則（只有考卷上鎖）

標題旁頭像「5 秒連點 5 下」進入 `admin.html`，透過 `config.json` 僅控管以下四類**考卷**及 `pinned` 置頂課次：

- `quizzes`：`📝 隨堂測驗`
- `speed_quizzes`：`⚡ 考速快刷`
- `assessments`：`📘 學習評量`
- `assessments_adv`：`📗 進階評量`

其餘練習與補充教材皆維持**常駐開放**。

## 部署規範

- 全站檔案採 **UTF-8 無 BOM** 編碼，單檔 `< 400 KB`。
- 本機 `git push` 會卡住，統一使用 `output/deploy_gh_contents.py` 透過 GitHub Contents API 增量發布。
