# Italy & Spain — 行程分享網站

將本資料夾內四個檔案上傳至 GitHub repository 根目錄。Settings → Pages → Deploy from a branch → main → / (root) → Save。

## 更新行程
在 GitHub 開啟 itinerary.json，點選鉛筆編輯，修改日期、標題或 activities 內的 time、title、transport、notes、estimate、url，然後 Commit changes。保留 JSON 格式（雙引號、逗號）。GitHub Pages 重新部署後，所有訪客重新整理即可讀取更新。手機亦可使用 GitHub 網頁編輯。無需開啟筆電。

不使用 localStorage，不提供訪客編輯或記帳功能。資料以 GitHub 上的 JSON 為準。公開 repository 不要放入訂房代碼或私人資訊。票價、班次及假日安排為估算，尚未核實。照片未內附，避免外部圖片授權與失效問題。

本機預覽：在資料夾執行 python3 -m http.server 8000，開啟 http://localhost:8000 。直接雙擊 HTML 可能因瀏覽器限制無法載入 JSON。
