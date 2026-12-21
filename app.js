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
  if (stay?.coordinates) return stay.coordinates;
  return stay?.address ? [stay.name, stay.address].filter(Boolean).join(', ') : '';
}

function mapsUrl(action, fields) {
  for (const key of ['query','origin','destination']) {
    const id = pins[fields[key]];
    if (id) fields[key + '_place_id'] = id;
  }
  return 'https://www.google.com/maps/' + action + '/?' + new URLSearchParams({api: 1, ...fields});
}

function directions(origin, destination, travelmode = 'transit') {
  return mapsUrl('dir', {...(origin ? {origin} : {}), destination, travelmode});
}

function links(a) {
  const row = E('div', null, 'links');
  const dest = place(a.map), origin = place(a.origin), via = place(a.via);
  if (dest) row.append(link(a.mapLabel || '地圖', mapsUrl('search', {query: dest})));
  if (origin && dest) {
    if (via) {
      row.append(link('第一段', directions(origin, via, a.firstMode)),
        link('第二段', directions(via, dest, a.mode)));
    } else {
      row.append(link(a.mode === 'walking' ? '步行導航' : '路線', directions(origin, dest, a.mode)));
    }
  }
  if (a.restaurant) {
    const shop = restaurants[a.restaurant];
    row.append(link('從目前位置', directions(null, dest, 'walking')));
    if (shop.url) row.append(link('官網', shop.url));
    if (shop.booking) row.append(link('訂位', shop.booking));
  }
  if (a.guide) row.append(link('景點介紹', a.guide));
  if (a.url) row.append(link(a.estimate && a.category?.includes('·') ? '票務資訊' : '官方資訊', a.url));
  if (a.source) row.append(link('站點與班表', a.source));
  return row;
}

let areas = {}, pins = {};
function resolveStops(day) {
  const activities = day.activities.map(raw => {
    const stop = raw.route ? {...stays.italy.routes.find(r => r.id === raw.route), ...raw} : raw;
    if (stop.id && stop.map) areas[stop.id] = stop;
    return stop;
  });
  if (day.optional) areas[day.optional.id] = day.optional;
  return {...day, activities};
}

function fold(label) {
  const box = E('details');
  box.append(E('summary', label));
  return box;
}
function shopTitle(shop) {
  return shop.name + (shop.branch ? ' · ' + shop.branch : '') + '｜' + (shop.type || '餐飲類型待確認');
}

function shopInfo(box, shop) {
  box.append(
    E('p', '推薦餐點 · ' + (shop.recommend || '待確認')),
    E('p', '預估消費 · ' + (shop.cost ? shop.cost + '／人' : '待確認') + '　訂位 · ' + (shop.reservation || '待確認')),
    E('p', '營業時間 · ' + (shop.hours || '待確認') + (shop.holiday ? '。' + shop.holiday : '')));
}

function areaLabel(point) {
  return point.id === 'bridge' ? '老橋' : point.title.split('｜').at(-1);
}

function renderFood(panel, heading) {
  heading.append(E('div', 'FOOD & DINING', 'eyebrow'), E('h2', '景點附近的美食'));
  const list = Object.entries(restaurants).filter(([,s]) => s.country === country);
  const entries = list.filter(([,s]) => !s.pending);
  for (const [,s] of list.filter(([,s]) => s.pending)) {
    heading.append(E('p', s.name + ' 尚缺完整店名與地址，暫不提供導航。'));
  }
  if (!entries.length) {
    heading.append(E('p','此國行程附近尚未確認指定品牌分店。'));
    return;
  }
  heading.append(E('p','依 Google Maps 步行路線由近至遠排列，依現場出口、封路及人潮調整。節日及公休請行前查官網。'));
  const filters = E('div', null, 'filters'), results = E('div');
  heading.append(filters);
  panel.append(results);
  function options(select, label, values) {
    select.replaceChildren();
    for (const [id, name] of [['', label], ...values]) {
      const option = E('option', name);
      option.value = id;
      select.append(option);
    }
  }
  function filter(label, values) {
    const select = E('select');
    select.setAttribute('aria-label', label);
    options(select, label, values);
    select.onchange = refresh;
    filters.append(select);
    return select;
  }
  const unique = key => [...new Set(entries.map(([,s]) => s[key]))].map(v => [v,v]);
  const city = filter('全部城市', unique('city'));
  const area = filter('全部地區', []);
  const brand = filter('全部品牌', unique('name'));
  const limit = filter('20 分鐘內', [5,10,15].map(n => [n,n+' 分鐘內']));
  const local = () => entries.filter(([,s]) => !city.value || city.value === s.city);
  city.onchange = () => {
    const ids = new Set(local().flatMap(([,s]) => Object.keys(s.near)));
    options(area,'全部地區',Object.entries(areas).filter(([id]) => ids.has(id))
      .map(([id,a]) => [id,areaLabel(a)]));
    refresh();
  };
  function refresh() {
    results.replaceChildren();
    for (const [id, point] of Object.entries(areas)) {
      if (area.value && area.value !== id) continue;
      const matches = local().filter(([,s]) => (!brand.value || brand.value === s.name)
        && s.near[id]?.minutes <= Number(limit.value || 20)).sort((a,b) => a[1].near[id].meters - b[1].near[id].meters);
      if (!matches.length) continue;
      const group = fold(matches[0][1].city + ' · ' + areaLabel(point) + '（' + matches.length + '）');
      group.className = 'ticket';
      group.open = !!area.value;
      for (const [key,s] of matches) {
        const card = E('article', null, 'alternative');
        const {minutes:n, meters} = s.near[id];
        const label = n <= 5 ? '非常近' : n <= 10 ? '附近' : n <= 15 ? '可順遊' : '稍遠';
        card.append(E('h3', shopTitle(s)),E('span',label+' · 約 '+n+' 分／'+meters+' m','tag'),E('p',s.address));
        const info = fold('營業時間、餐點與消費');
        shopInfo(info,s);
        card.append(info,links({restaurant:key,map:s.name+', '+s.address,origin:point.map,mode:'walking'}));
        group.append(card);
      }
      results.append(group);
    }
    if (!results.childElementCount) results.append(E('p','沒有符合條件的分店，請調整篩選。','ticket'));
  }
  city.onchange();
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
  if (info.childElementCount) box.append(info);

  if (a.notes) box.append(E('p', a.notes));
  if (a.estimate > 0 && !a.steps && !a.info && !a.notes?.includes('€')) box.append(E('p', '參考費用 €' + a.estimate));
  if (a.steps) {
    const steps = E('ol',null,'steps');
    for (const step of a.steps) {
      const li = E('li');
      li.append(details(step,null));
      steps.append(li);
    }
    box.append(steps);
  }
  if (a.info) {
    const more = fold(a.steps ? '票價明細與轉乘須知' : '開放時間與參觀須知');
    more.append(E('p',a.info));
    box.append(more);
  }
  const actions = links(a);
  if (actions.childElementCount) box.append(actions);
  if (a.alternative) {
    const alt = stays.italy.routes.find(route => route.id === a.alternative);
    if (alt) {
      const backup = fold('改搭計程車');
      backup.append(details(alt,null,'alternative'));
      box.append(backup);
    }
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
          E('p', item.estimate ? '參考 €' + item.estimate : item.notes || '價格請查官方網站'), links(item));
        if (/高鐵/.test(item.transport || '')) {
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
  const count = day.activities.filter(a => a.id && !a.route).length;
  if (count) meta.append(E('span', ' · ' + count + ' 個主要區域'));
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
  if (day.optional) {
    const extra = fold('○ 備選景點');
    extra.className = 'ticket';
    extra.append(details(day.optional,null,'alternative'));
    panel.append(extra);
  }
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
      const response = await fetch('./itinerary.json?v=4', {cache: 'no-store'});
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
    areas = {...data.areas};
    pins = data.pins || {};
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
