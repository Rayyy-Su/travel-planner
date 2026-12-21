'use strict';

const $ = id => document.getElementById(id);
function E(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

const countries = ['italy', 'spain'];
const views = ['daily', 'stay', 'food', 'tickets'];
const weekdays = '日一二三四五六';
const week = date => weekdays[new Date(date + 'T12:00:00Z').getUTCDay()];
let restaurants = {}, days = [], stays = {}, country = 'italy', selected, view = 'daily';

function subset() {
  const stay = stays[country];
  return days.filter(d => d.date >= stay.checkIn && d.date <= stay.checkOut);
}

function link(text, href) {
  try {
    const url = new URL(href);
    if (url.protocol !== 'https:') throw Error();
    const a = E('a', text);
    a.href = url.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  } catch {
    return E('span', text);
  }
}

function place(value) {
  if (!value?.startsWith('@')) return value;
  const stay = stays[value.slice(1)];
  return stay?.address ? [stay.name, stay.address].filter(Boolean).join(', ') : '';
}

function directions(origin, destination, mode = 'transit') {
  const params = new URLSearchParams({api: 1, origin, destination, travelmode: mode});
  return 'https://www.google.com/maps/dir/?' + params;
}

function links(a, day) {
  const row = E('div', null, 'links');
  const dest = place(a.map) || (day && a.category !== '住宿' ? a.title + ' ' + day.city : '');
  const origin = place(a.origin);
  if (dest) row.append(link('地圖', 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(dest)));
  if (origin && dest) {
    row.append(link('路線', directions(origin, dest, a.mode)));
    if (a.via) {
      row.append(link('第一段', directions(origin, a.via, a.firstMode)),
                 link('轉乘後', directions(a.via, dest)));
    }
  }
  if (a.restaurant) {
    const shop = restaurants[a.restaurant];
    if (shop.url) row.append(link('官方網站', shop.url));
    if (shop.booking) row.append(link('訂位', shop.booking));
    if (shop.hoursSource) row.append(link('營業時間參考', shop.hoursSource));
  }
  if (a.url) row.append(link('官方訂票／資訊', a.url));
  if (a.source) row.append(link('參考班表', a.source));
  return row;
}

// Resolve restaurant addresses first so consecutive meals use the right walking origin.
function resolveStops(day) {
  const activities = [];
  for (const raw of day.activities) {
    const stop = {...raw};
    if (stop.restaurant) {
      const shop = restaurants[stop.restaurant];
      stop.title = shopTitle(shop);
      stop.category = shop.category;
      stop.map = shop.address;
      stop.mode = 'walking';
    }
    if (stop.restaurant || stop.fromPrevious) {
      stop.origin = activities.at(-1)?.map;
    }
    activities.push(stop);
  }
  return {...day, activities};
}

function shopTitle(shop) {
  return shop.name + (shop.branch ? ' · ' + shop.branch : '') + '｜' + (shop.type || '餐飲類型待確認');
}

function shopInfo(box, shop) {
  box.append(E('p', shop.address || '地址待確認'),
    E('p', '推薦餐點 · ' + (shop.recommend || '待確認')),
    E('p', '預估消費 · ' + (shop.cost ? shop.cost + '／人' : '待確認') + '　訂位 · ' + (shop.reservation || '待確認')),
    E('p', '營業時間 · ' + (shop.hours || '待確認') + (shop.holiday ? '。' + shop.holiday : '')));
}

function renderFood(panel, heading) {
  heading.append(E('div', 'FOOD & DINING', 'eyebrow'), E('h2', '美食推薦'),
    E('p', '全程餐廳與甜點店 · 已排入行程的店家可點選日期查看當天動線。'));
  for (const [id, shop] of Object.entries(restaurants)) {
    const visits = days.flatMap(day => day.activities.filter(a => a.restaurant === id)
      .map(stop => ({day, stop})));
    const card = E('div', null, 'ticket');
    const status = shop.pending ? '待確認' : visits.length ? '已安排行程' : '待安排';
    card.append(E('h3', shopTitle(shop)), E('span', status, 'tag'));
    if (shop.category) card.append(E('span', shop.category));
    if (shop.pending) card.append(E('p', '店家名稱及地址待確認。'));
    shopInfo(card, shop);
    if (!visits.length) {
      card.append(E('p', '日期與時間待安排'));
      if (shop.address || shop.url) card.append(links({restaurant: id, map: shop.address}));
      else card.append(E('p', '官方網站與地圖待確認'));
    }
    for (const {day, stop} of visits) {
      const actions = links(stop);
      const jump = E('button', day.date.replaceAll('-', '/') + ' · ' + stop.time + ' →');
      jump.onclick = () => {
        if (!subset().includes(day)) country = countries.find(id =>
          day.date >= stays[id].checkIn && day.date <= stays[id].checkOut);
        selected = day.date;
        view = 'daily';
        render();
        $('panel').querySelectorAll('.event')[day.activities.indexOf(stop)].scrollIntoView({block:'center'});
      };
      actions.prepend(jump);
      card.append(actions);
    }
    panel.append(card);
  }
}

function details(a, day, className) {
  const box = E('div', null, className);
  box.append(E('h3', a.title));
  const info = E('div');
  if (day) {
    const category = a.category || (/高鐵|機場|火車|地鐵/.test(a.transport || '') ? '交通' : '行程');
    info.append(E('span', category, 'tag'));
  }
  if (a.transport) info.append(E('span', a.transport));
  box.append(info);
  if (a.restaurant) shopInfo(box, restaurants[a.restaurant]);
  if (a.notes) box.append(E('p', a.notes));
  if (a.estimate > 0 && !a.notes?.includes('€')) box.append(E('p', '參考費用 €' + a.estimate));
  box.append(links(a, day));
  if (a.alternative) {
    const alt = stays.italy.routes.find(route => route.id === a.alternative);
    if (alt) box.append(details(alt, null, 'alternative'));
  }
  return box;
}

function renderStay(panel, heading) {
  const stay = stays[country];
  const dates = [stay.checkIn, stay.checkOut].map(s => s.replaceAll('-', '/'));
  heading.append(E('div', 'STAY · TRANSPORT', 'eyebrow'), E('h2', '住宿與交通'),
    E('p', '入住 ' + dates[0] + ' · 退房 ' + dates[1] + (stay.nights ? ' · 共 ' + stay.nights + ' 晚' : '')));
  panel.append(details({title: stay.name || '西班牙飯店待確認', notes: stay.address || '地址待補',
    map: '@' + country, url: stay.url}, null, 'ticket'));
  for (const route of stay.routes) panel.append(details(route, null, 'ticket'));
}

function renderTickets(panel, heading) {
  heading.append(E('div', 'BOOKING · TRANSPORT', 'eyebrow'), E('h2', '訂票與比價'),
    E('p', '參考費用並非即時最低價，請比較指定日期及班次。'));
  for (const d of subset()) {
    for (const a of d.activities) {
      const alt = stays.italy.routes.find(route => route.id && route.id === a.alternative);
      for (const item of [a, alt].filter(item => item?.url)) {
        const row = E('div', null, 'ticket');
        row.append(E('h3', d.date.slice(5) + ' · ' + item.title),
          E('p', item.estimate ? '參考 €' + item.estimate : item.notes || '價格請查官方網站'), links(item, d));
        if (/高鐵|火車|Leonardo/.test(item.transport || '')) {
          const comparison = E('div', null, 'links');
          comparison.append(link('Trenitalia', 'https://www.trenitalia.com/'),
            link('Italo', 'https://www.italotreno.com/'), link('Trainline', 'https://www.thetrainline.com/'));
          row.append(comparison);
        }
        panel.append(row);
      }
    }
  }
}

function render() {
  for (const id of countries) $(id).classList.toggle('active', country === id);
  for (const id of views) $(id).classList.toggle('active', view === id);
  const dates = $('dates'), panel = $('panel'), heading = E('div', null, 'heading');
  panel.replaceChildren(heading);
  dates.hidden = view !== 'daily';
  if (view === 'food') return renderFood(panel, heading);
  if (view === 'stay') return renderStay(panel, heading);
  if (view === 'tickets') return renderTickets(panel, heading);

  dates.replaceChildren();
  const list = subset();
  const day = list.find(d => d.date === selected) || list[0];
  if (!day) return;
  for (const d of list) {
    const b = E('button', null, 'date' + (d === day ? ' active' : ''));
    b.append(E('span', '週' + week(d.date)), E('strong', d.date.slice(5).replace('-', '/')), E('span', d.city));
    b.onclick = () => { selected = d.date; render(); };
    dates.append(b);
  }
  const active = dates.querySelector('.active');
  dates.scrollLeft += active.getBoundingClientRect().left - dates.getBoundingClientRect().left
    - (dates.clientWidth - active.offsetWidth) / 2;
  const [y, m, date] = day.date.split('-');
  heading.append(E('div', y + ' 年 ' + m + ' 月 ' + date + ' 日 · 星期' + week(day.date), 'eyebrow'), E('h2', day.title));
  const meta = E('div');
  meta.append(E('span', day.pace, 'tag'), E('span', day.city));
  heading.append(meta, E('p', day.summary));
  const events = E('div', null, 'events');
  for (const a of day.activities) {
    const row = E('div', null, 'event'), time = E('div', null, 'time');
    if (a.pendingMeal) {
      row.classList.add('pending');
      const label = E('div');
      label.append(E('span', a.category, 'tag'), E('span', a.title));
      row.append(E('div', a.time, 'time'), label);
      events.append(row);
      continue;
    }
    const [start, end] = a.time.split(' – ');
    if (start.startsWith('翌日 ')) time.append(E('small', '翌日'));
    time.append(E('div', start.replace(/^翌日 /, '')));
    if (end) time.append(E('small', '– ' + end));
    row.append(time, details(a, day));
    events.append(row);
  }
  panel.append(events);
}

for (const id of countries) $(id).onclick = () => {
  country = id;
  selected = undefined;
  if (days.length) render();
};
for (const id of views) $(id).onclick = () => {
  view = id;
  if (days.length) render();
};
$('share').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $('share').textContent = '已複製網址';
  } catch {
    prompt('複製網址', location.href);
  }
};

const localFile = location.protocol === 'file:';

function showLoadOptions(message) {
  days = [];
  $('dates').hidden = true;
  const box = E('div', null, 'heading');
  box.append(E('h2', localFile ? '開啟本機行程' : '行程載入失敗'), E('p', message));
  if (localFile) {
    const input = E('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.maxWidth = '100%';
    input.setAttribute('aria-label', '選取 itinerary.json');
    input.onchange = () => {
      if (input.files.length) loadItinerary(input.files[0]);
    };
    box.append(input);
  } else {
    const retry = E('button', '重新載入行程', 'date active');
    retry.onclick = () => loadItinerary();
    box.append(retry);
  }
  $('panel').replaceChildren(box);
}

async function loadItinerary(file) {
  $('panel').textContent = '載入行程中…';
  let message = file ? '無法讀取檔案，請重新選取 itinerary.json。' : '無法連線，請檢查網路後重試。';
  try {
    let source;
    if (file) {
      source = await file.text();
    } else {
      const response = await fetch('./itinerary.json?v=3', {cache: 'no-store'});
      if (!response.ok) {
        showLoadOptions('無法取得 itinerary.json（HTTP ' + response.status + '），請確認行程檔已發布。');
        return;
      }
      source = await response.text();
    }
    message = 'itinerary.json 格式有誤，請檢查 JSON 語法。';
    const data = JSON.parse(source);
    if (!Array.isArray(data?.days) || !data.days.length ||
        !countries.every(id => Array.isArray(data.stays?.[id]?.routes))) {
      showLoadOptions('行程資料版本不符，請確認 itinerary.json 包含新版 stays 和 days 欄位。');
      return;
    }
    message = '無法顯示行程，請檢查日期和活動欄位。';
    ({days, stays, restaurants = {}} = data);
    days = days.map(resolveStops);
    render();
  } catch (error) {
    console.error(error);
    showLoadOptions(message);
  }
}

if (localFile) {
  $('share').hidden = true;
  showLoadOptions('請選取同一資料夾的 itinerary.json。檔案只會在這個瀏覽器中讀取。');
} else {
  loadItinerary();
}
