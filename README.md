# 旅行手帳
將本資料夾三個網站檔案及 README 上傳 GitHub Repository 根目錄。Settings → Pages → Deploy from a branch → main / root → Save。
更新：在 GitHub 編輯 itinerary.json 並 Commit changes。部署後所有訪客重新整理即可看到新版本。訪客唯讀，沒有本機儲存。日期採 YYYY-MM-DD，activities 為活動陣列；time、title、transport、notes、estimate、url 可修改，category、map、origin 為選填。勿公開私人訂房資料。
本機預覽：在資料夾執行 python3 -m http.server 8000，再開啟 http://localhost:8000 。直接雙擊 HTML 可能無法載入 JSON。
票價與活動時間為參考，未重新核實。
