# 旅行手帳

將 index.html、app.js、itinerary.json 一起放在 GitHub Pages 發布目錄。首次套用新版時請同步更新三個檔案。往後可直接在 GitHub 編輯 itinerary.json 並提交，發布完成後重新整理即可看到最新版。網站每次載入都重新讀取 JSON，不從本機儲存還原行程。請勿公開訂房代碼或個人資訊。

- stays.italy、stays.spain 分別管理住宿和交通。西班牙飯店確定後填寫 name 與 address，住宿頁會自動顯示地圖。checkIn 和 checkOut 決定各國日期範圍，兩國共用 1 月 4 日。
- days 依日期排列，date 使用 YYYY-MM-DD。activities 依時間軸順序顯示，時間區間使用「08:00 – 09:30」，跨夜可寫「翌日 00:30」。
- 活動可填 title、transport、notes、estimate（歐元）、category 和 url。map 是目的地，origin 是起點，飯店可用 @italy 或 @spain。mode 預設 transit，亦可填 driving 或 walking。via 會額外產生分段路線。alternative 對應義大利 routes 裡的 id。
- 車資與車程為規劃參考，實際班次和臨時管制請查住宿與交通頁的來源。

本機預覽請執行 `python3 -m http.server 8000 --bind 127.0.0.1`，再開啟 http://127.0.0.1:8000/ 。若直接雙擊 index.html，請依畫面提示選取同一資料夾的 itinerary.json。更新 app.js 時請同步調整 index.html 引用的版本號，避免瀏覽器沿用舊程式。
