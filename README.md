# Nicola 英文課複習本

這個網站原本做成 Claude Artifact，現在移到這個 repo 獨立運作。它是純靜態網站，不需要建置步驟，部署在 Cloudflare Pages 並以 Cloudflare Access 限制登入。

## 檔案結構

```
.
├── index.html          # 主頁面：HTML、CSS 與全部互動 JavaScript（hash 路由、搜尋、分頁、燈箱）
├── data.js             # 全部內容資料（window.DATA：主題、筆記、單字、寫作、口試資料）
├── categories.js       # 主題分類（window.CATS：11 個分類，以及每個主題的主分類和相關分類）
├── vocab.js            # 單字練習區：單字列表、單字卡、填空、選擇題、收藏與備份
├── notes.js            # 我的筆記：每個主題的筆記、全部筆記頁、複製給 Claude 同步到 Heptabase
├── files/              # 128 份 PDF（教材、寫作作業）
├── img/                # 85 張圖片（各主題「圖片」分頁）
├── vendor/
│   ├── marked.min.js   # Markdown 解析器 marked v12.0.2（原本從 cdnjs 載入，改成本地檔）
│   └── marked.LICENSE.md
└── README.md
```

所有資源都用相對路徑引用，放在任何網址或子路徑下都能正常運作，也可以直接在電腦上打開 `index.html`。

## 兩種瀏覽方式

側欄可以切換「依主題分類」和「依季別」，網站會記住你上次的選擇：

- **依主題分類**（預設）：依課程內容性質分成 11 類，例如心理學、哲學與思辨、文學、工作與職涯。每個主題都標出來源季別（Heptabase 資料夾 `Nicola season_N`）和上課日期。主題頁最下方列出同類的相關主題，方便串連不同季別學過的內容。
- **依季別**：原本的 Season 1–8 時間分類。

## 單字練習

上方的「單字練習」分頁把 79 個主題的單字合併成 733 個字（同一個字出現在多個主題只算一次），每個字都標出來源主題、季別和日期。

- **單字列表**：搜尋單字或中文，可以只看有自己例句的字。
- **單字卡**：先想意思，再點卡片或按空白鍵翻面，背面有中文解釋、自己的例句、來源主題和 Cambridge 字典連結。翻面後才能按「不熟」（鍵盤 1）或「記得」（鍵盤 2）。
- **填空練習**：用自己寫過的例句挖空，有 197 個字可以練。可以要提示（開頭字母、中文）。
- **選擇題**：看英文選中文意思，有 392 個字可以練，鍵盤 1–4 作答。
- **練習範圍**：今日複習（預設）、全部、★ 收藏、不熟的字、還沒練過的字，或某個主題分類、季別、單一主題。主題頁的單字本也有「用單字卡練習這個主題的字」的連結。
- **依主題練習**：按「依主題練習」打開主題選單，依主題分類或季別分組，每個主題顯示字數、練過幾個、今天到期幾個，以及進度條（淺色＝練過，深色＝熟練）。選了主題之後，四種練習模式都只出這個主題的字，上方會顯示目前的主題，可以換主題、看課堂筆記或回到今日複習。網址會記住主題，例如 `#vocab-cards~t:nurture`。
- **收藏**：在任何單字旁按 ☆ 加入收藏，主題頁的單字本也可以收藏。

**間隔重複**：每個字有熟練度 0–6。答對升一級，下次複習分別隔 1、3、7、14、30、60 天；答錯回到 0，明天再複習。「今日複習」會列出今天到期的字，再加上每天最多 10 個新字（收藏的字優先，再來是最近上過的課）。每輪預設 20 個字，可以改成 10、30 或全部。答錯的字會在同一輪隔 3 題後再出現，直到答對（最多重來 3 次）。只有每輪第一次作答會改變熟練度。這些數字都在 `vocab.js` 開頭的常數裡，可以調整。

收藏和練習紀錄存在瀏覽器的 localStorage，只留在那一台裝置的那一個瀏覽器裡。換裝置前，用單字練習頁最下方的「備份收藏與練習紀錄」匯出 JSON 檔，再到新裝置匯入。

## 我的筆記

每個主題頁最後一個分頁是「我的筆記」，可以用 Markdown 寫筆記，輸入時自動儲存，也能切到「預覽」看排版。側欄的「✎ 我的筆記」（網址 `#notes`）列出所有寫過筆記的主題。搜尋也會找筆記內容。

筆記存在這個瀏覽器的 localStorage（key `nicola-notes`）。換裝置前，到「我的筆記」頁匯出筆記備份，再到新裝置匯入。

**同步到 Heptabase**：網站是靜態網頁，不能直接寫進 Heptabase，所以由 Claude 代為同步。
1. 在主題頁按「複製給 Claude 同步」，或在「我的筆記」頁按「複製 N 份未同步筆記給 Claude」。
2. 把複製的文字貼到和 Claude 的對話裡。文字裡已經寫好主題、季別和對應的 Heptabase 卡片 id。
3. Claude 會把筆記寫進那張主題卡（例如「Topic: Nature vs Nurture」）最後的「我的筆記（複習本）」段落；已經有這個段落時整段換成新內容，卡片其他內容不動。沒有主題卡的舊主題，會先找該季白板上的相關卡片，找不到再問你要放哪裡。
4. 同步完成後，在網站按「標記為已同步」。之後再修改，狀態會變成「同步後又修改過」。

## 字級

整體字級比原本大一級（內文 16.5px）。右上角的「Aa」按鈕可以切換標準／大／特大（放大 1.12、1.25 倍），設定存在這個瀏覽器。

## 網址（hash 路由）

| 網址 | 頁面 |
| --- | --- |
| `#all` | 全部主題總覽 |
| `#c-<分類id>` | 某個分類的總覽，例如 `#c-psy`（心理學） |
| `#t-<key>` | 單一主題頁 |
| `#notes` | 我的筆記（所有主題的筆記） |
| `#vocab-list`、`#vocab-cards`、`#vocab-cloze`、`#vocab-quiz` | 單字練習：列表、單字卡、填空、選擇題。後面加 `~t:<主題key>` 可以只練一個主題，例如 `#vocab-cards~t:spotlight` |
| `#oral-grad` | 口試專區：研究所 |
| `#oral-edu` | 口試專區：教育學程 |

## 部署：Cloudflare Pages ＋ Cloudflare Access（私人網站）

網站內容是個人筆記，所以部署在 Cloudflare Pages，並用 Cloudflare Access 限制只有指定的 email 能登入。GitHub Pages 沒辦法設成需要登入才能看，所以不使用。

Cloudflare 的介面常改版，選單名稱可能跟下面略有不同。

### 1. 建立 Pages 專案
1. 登入 Cloudflare，進入 **Workers & Pages → 建立（Create）→ Pages → 連接 Git（Connect to Git）**。
2. 授權 Cloudflare 存取 GitHub，選擇 `englishlearningfile` 這個 repo。
3. 建置設定：
   - Production branch：`main`
   - Framework preset：`None`
   - Build command：留空
   - Build output directory：`/`
4. 部署完成後，網址會是 `https://<專案名稱>.pages.dev`。

### 2. 設定 Cloudflare Access（只有自己能看）
1. 進入 **Zero Trust**。第一次使用要選方案，選 **Free**（50 位使用者以內免費）。
2. **Access → Applications → Add an application → Self-hosted**。
3. 加入兩個網域：
   - `<專案名稱>.pages.dev`：正式網址。
   - `*.<專案名稱>.pages.dev`：每次部署和其他分支的預覽網址。沒加的話，預覽網址會是公開的。
4. 新增政策：Action 選 **Allow**，Include 選 **Emails**，填入自己的 email。
5. 登入方式使用預設的 **One-time PIN**：登入時 Cloudflare 會把驗證碼寄到信箱。
6. 用無痕視窗打開網址確認：會先出現 Cloudflare 登入頁，輸入 email 和驗證碼後才看得到網站。

### 3. 關閉公開的部分
確認 Cloudflare 的網站可以正常登入後：
1. GitHub repo 的 **Settings → Pages**：取消發布 GitHub Pages 網站。
2. GitHub repo 的 **Settings → General → Danger Zone → Change visibility**：改成 **Private**。
3. 回 Cloudflare 確認網站仍會隨 `main` 更新。若 GitHub 授權只限部分 repo，要確認仍包含這個 repo。

之後只要合併到 `main`，Cloudflare 就會自動重新部署。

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
