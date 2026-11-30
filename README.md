# Nicola 英文課複習本

這個網站原本做成 Claude Artifact，現在移到這個 repo 獨立運作。它是純靜態網站，不需要建置步驟，GitHub Pages 可以直接部署。

## 檔案結構

```
.
├── index.html          # 主頁面：HTML、CSS 與全部互動 JavaScript（hash 路由、搜尋、分頁、燈箱）
├── data.js             # 全部內容資料（window.DATA：主題、筆記、單字、寫作、口試資料）
├── files/              # 127 份 PDF（教材、寫作作業）
├── img/                # 85 張圖片（各主題「圖片」分頁）
├── vendor/
│   ├── marked.min.js   # Markdown 解析器 marked v12.0.2（原本從 cdnjs 載入，改成本地檔）
│   └── marked.LICENSE.md
├── .nojekyll           # 讓 GitHub Pages 跳過 Jekyll 處理，檔案原樣提供
└── README.md
```

所有資源都用相對路徑引用，所以不論網址是 `https://<帳號>.github.io/englishlearningfile/` 還是自訂網域，都能正常運作。

## 網址（hash 路由）

| 網址 | 頁面 |
| --- | --- |
| `#all` | 全部主題總覽 |
| `#t-<key>` | 單一主題頁 |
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
- 版面與樣式：編輯 `index.html` 裡的 `<style>`。
- 新增 PDF 或圖片：放進 `files/` 或 `img/`，再在 `data.js` 對應的 `href` / `src` 填入相對路徑。

## 外部依賴

- 字型從 Google Fonts 載入（Bricolage Grotesque、Noto Sans TC、IBM Plex Mono）。載入失敗時會改用系統字型。
- 筆記裡嵌入的部分圖片和連結指向外部網站（YouTube、Cambridge Dictionary 等），跟原本的 Artifact 一樣。
