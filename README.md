# 旅行手帳

將 index.html、app.js、itinerary.json 一起放在 GitHub Pages 發布目錄。首次套用新版時請同步更新三個檔案。往後可直接在 GitHub 編輯 itinerary.json 並提交，發布完成後重新整理即可看到最新版。網站每次載入都重新讀取 JSON，不從本機儲存還原行程。請勿公開訂房代碼或個人資訊。

- stays.italy、stays.spain 分別管理住宿和交通。變更住宿時同步更新 name、address 及 coordinates，未核實座標時刪除 coordinates。checkIn 和 checkOut 決定各國日期範圍，兩國共用 1 月 4 日。
- days 依日期排列，date 使用 YYYY-MM-DD。activities 依時間軸順序顯示，時間區間使用「08:00 – 09:30」，跨夜可寫「翌日 00:30」。
- 活動可填 title、transport、notes、estimate（歐元）、category 和 url。map 是目的地，origin 是起點，飯店可用 @italy 或 @spain。mode 預設 transit，亦可填 driving 或 walking。via 會額外產生分段路線。alternative 對應義大利 routes 裡的 id。
- 車資與車程為規劃參考，實際班次和臨時管制請查住宿與交通頁的來源。

本機預覽請執行 `python3 -m http.server 8000 --bind 127.0.0.1`，再開啟 http://127.0.0.1:8000/ 。若直接雙擊 index.html，請依畫面提示選取同一資料夾的 itinerary.json。更新 app.js 時請同步調整 index.html 引用的版本號，避免瀏覽器沿用舊程式。

## 景點與分店

每日景點需有唯一 id，map 僅填地圖可搜尋的地址或名稱。pins 以完整搜尋詞對應已核對的 Google Place ID。沒有 map 時不會生成地圖。機場交通可透過 route 引用住宿 routes 的 id。optional 為不占固定時間的備選景點。

restaurants 使用唯一分店代號，near 對應景點 id 或 areas 的交通站點等代號，以 minutes 與 meters 記錄 Google Maps 步行時間和距離。pending 為待確認品牌。分店資料獨立於日期，不計入每日費用。餐費、車資與時刻僅供規劃。

執行 node --check app.js 與 node test.cjs 檢查語法、行程和產生的地圖參數。測試不連線，無法判斷實際定位或即時班表。
