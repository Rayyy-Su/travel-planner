# 旅行手帳

將 index.html、app.js、itinerary.json 一起放在 GitHub Pages 發布目錄。首次套用新版時請同步更新三個檔案。往後可直接在 GitHub 編輯 itinerary.json 並提交，發布完成後重新整理即可看到最新版。網站每次載入都重新讀取 JSON，不從本機儲存還原行程。請勿公開訂房代碼或個人資訊。

- stays.italy、stays.spain 分別管理住宿和交通。西班牙飯店確定後填寫 name 與 address，住宿頁會自動顯示地圖。checkIn 和 checkOut 決定各國日期範圍，兩國共用 1 月 4 日。
- days 依日期排列，date 使用 YYYY-MM-DD。activities 依時間軸順序顯示，時間區間使用「08:00 – 09:30」，跨夜可寫「翌日 00:30」。
- 活動可填 title、transport、notes、estimate（歐元）、category 和 url。map 是目的地，origin 是起點，飯店可用 @italy 或 @spain。mode 預設 transit，亦可填 driving 或 walking。via 會額外產生分段路線。alternative 對應義大利 routes 裡的 id。
- 車資與車程為規劃參考，實際班次和臨時管制請查住宿與交通頁的來源。

本機預覽請執行 `python3 -m http.server 8000 --bind 127.0.0.1`，再開啟 http://127.0.0.1:8000/ 。若直接雙擊 index.html，請依畫面提示選取同一資料夾的 itinerary.json。更新 app.js 時請同步調整 index.html 引用的版本號，避免瀏覽器沿用舊程式。

## 美食推薦

在 itinerary.json 的 restaurants 以唯一代號管理店家。category 可用「午餐」、「晚餐」或「甜點」。pending 設為 true 代表店家待確認，資料核實後移除。網站依日期內的引用自動判定「已安排行程」或「待安排」。

要安排用餐，移除當日對應的 pendingMeal 項目，在實際用餐位置插入以下格式的活動，並依步行距離調整時間。

```json
{"time":"12:00 – 13:00","restaurant":"fortunata","transport":"步行約 7–10 分鐘"}
```

上一個活動需有 map 或餐廳代號。用餐後的景點可設 fromPrevious 為 true、mode 為 walking，自動沿用前一站的地址。美食專區和每日行程共用店家資料，日期只需在 days 修改。
