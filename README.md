# Nicola 英文課複習本

這個網站原本做成 Claude Artifact，現在移到這個 repo 獨立運作。它是純靜態網站，不需要建置步驟，GitHub Pages 可以直接部署。

## 檔案結構

```
.
├── index.html          # 主頁面：HTML、CSS 與全部互動 JavaScript（hash 路由、搜尋、分頁、燈箱）
├── data.js             # 全部內容資料（window.DATA：主題、筆記、單字、寫作、口試資料）
├── categories.js       # 主題分類（window.CATS：11 個分類，以及每個主題的主分類和相關分類）
├── vocab.js            # 單字練習區：單字列表、單字卡、填空、選擇題、收藏與備份
├── files/              # 127 份 PDF（教材、寫作作業）
├── img/                # 85 張圖片（各主題「圖片」分頁）
├── vendor/
│   ├── marked.min.js   # Markdown 解析器 marked v12.0.2（原本從 cdnjs 載入，改成本地檔）
│   └── marked.LICENSE.md
├── .nojekyll           # 讓 GitHub Pages 跳過 Jekyll 處理，檔案原樣提供
└── README.md
```

所有資源都用相對路徑引用，所以不論網址是 `https://<帳號>.github.io/englishlearningfile/` 還是自訂網域，都能正常運作。

## 兩種瀏覽方式

側欄可以切換「依主題分類」和「依季別」，網站會記住你上次的選擇：

- **依主題分類**（預設）：依課程內容性質分成 11 類，例如心理學、哲學與思辨、文學、工作與職涯。每個主題都標出來源季別（Heptabase 資料夾 `Nicola season_N`）和上課日期。主題頁最下方列出同類的相關主題，方便串連不同季別學過的內容。
- **依季別**：原本的 Season 1–8 時間分類。

## 單字練習

上方的「單字練習」分頁把 78 個主題的單字合併成 713 個字（同一個字出現在多個主題只算一次），每個字都標出來源主題、季別和日期。

- **單字列表**：搜尋單字或中文，可以只看有自己例句的字。
- **單字卡**：點卡片或按空白鍵翻面，背面有中文解釋、自己的例句、來源主題和 Cambridge 字典連結。按「不熟」（鍵盤 1）或「記得」（鍵盤 2）。
- **填空練習**：用自己寫過的例句挖空，有 197 個字可以練。可以要提示（開頭字母、中文）。
- **選擇題**：看英文選中文意思，有 392 個字可以練，鍵盤 1–4 作答。
- **練習範圍**：全部、★ 收藏、不熟的字、還沒練過的字，或某個主題分類、季別、單一主題。主題頁的單字本也有「用單字卡練習這個主題的字」的連結。
- **收藏**：在任何單字旁按 ☆ 加入收藏，主題頁的單字本也可以收藏。

收藏和練習紀錄存在瀏覽器的 localStorage，只留在那一台裝置的那一個瀏覽器裡。換裝置前，用單字練習頁最下方的「備份收藏與練習紀錄」匯出 JSON 檔，再到新裝置匯入。

## 網址（hash 路由）

| 網址 | 頁面 |
| --- | --- |
| `#all` | 全部主題總覽 |
| `#c-<分類id>` | 某個分類的總覽，例如 `#c-psy`（心理學） |
| `#t-<key>` | 單一主題頁 |
| `#vocab-list`、`#vocab-cards`、`#vocab-cloze`、`#vocab-quiz` | 單字練習：列表、單字卡、填空、選擇題。後面加 `~t:<主題key>` 可以只練一個主題，例如 `#vocab-cards~t:spotlight` |
| `#oral-grad` | 口試專區：研究所 |
| `#oral-edu` | 口試專區：教育學程 |

## 部署到 GitHub Pages

1. 把網站合併到你要發布的分支（例如 `main`）。
2. 在 GitHub 打開 repo，進入 **Settings → Pages**。
3. **Source** 選 **Deploy from a branch**。
4. **Branch** 選 `main`，資料夾選 `/ (root)`，按 **Save**。
5. 等一到兩分鐘，網站就會出現在 `https://<帳號>.github.io/englishlearningfile/`。

## 本機預覽

```bash
python3 -m http.server 8000
```

接著用瀏覽器開啟 `http://localhost:8000/`。

## 修改內容

- 文字、筆記、單字：編輯 `data.js`（結構是 `window.DATA = {...}`）。
- 主題分類：編輯 `categories.js`。`cats` 列出分類（id、中文名、英文名、色相、說明），`map` 指定每個主題的分類，第一個是主分類，後面是相關分類。新主題記得也加進 `map`。
- 版面與樣式：編輯 `index.html` 裡的 `<style>`。
- 新增 PDF 或圖片：放進 `files/` 或 `img/`，再在 `data.js` 對應的 `href` / `src` 填入相對路徑。

## 外部依賴

- 字型從 Google Fonts 載入（Bricolage Grotesque、Noto Sans TC、IBM Plex Mono）。載入失敗時會改用系統字型。
- 筆記裡嵌入的部分圖片和連結指向外部網站（YouTube、Cambridge Dictionary 等），跟原本的 Artifact 一樣。
