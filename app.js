'use strict';

const $ = id => document.getElementById(id);
function E(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

const countries = ['italy', 'spain'];
const views = ['daily', 'stay', 'tickets'];
const weekdays = '日一二三四五六';
const week = date => weekdays[new Date(date + 'T12:00:00Z').getUTCDay()];
let days = [], stays = {}, country = 'italy', selected, view = 'daily';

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
  if (a.url) row.append(link('官方訂票／資訊', a.url));
  if (a.source) row.append(link('參考班表', a.source));
  return row;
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

fetch('./itinerary.json', {cache: 'no-store'})
  .then(r => { if (!r.ok) throw Error(); return r.json(); })
  .then(data => { ({days, stays} = data); render(); })
  .catch(() => { $('panel').textContent = '無法載入行程，請使用 GitHub Pages 或本機 HTTP 伺服器。'; });
