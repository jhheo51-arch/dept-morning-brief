'use strict';
(() => {
  const previousTabs = ['#today','#numbers','#work','#plan','#week'];
  window.addEventListener('hashchange',()=>{if(previousTabs.includes(location.hash)) location.replace('brief.html'+location.hash);});
  if (previousTabs.includes(location.hash)) { location.replace('brief.html'+location.hash); return; }
  const b = window.BRIEF, get = id => document.getElementById(id);
  const elem = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
  if (!b) {get('calendar-note').textContent='브리핑 자료를 읽지 못했습니다.';return;}
  get('asof').textContent=[b.store_name,b.date].filter(Boolean).join('  /  ');
  const actions=(b.lead?.actions || []).slice(0,3);
  for(const [owner,task] of actions) {
    const li=elem('li','');
    li.append(elem('small',owner),elem('span',task));
    get('priorities').append(li);
  }
  if(!actions.length) for(const text of (b.top3 || []).slice(0,3)) get('priorities').append(elem('li',text));
  if (!get('priorities').children.length) get('priorities').append(elem('li','등록된 확인 항목이 없습니다.'));
  const days=b.calendar?.days || [];
  if (!days.length) {get('calendar-note').textContent='이번 주 달력 자료가 없습니다.';return;}
  const events = b.promos?.items || [];
  const initial = b.date || days[0].date;
  let selected = initial;
  let month = initial.slice(0, 7);
  const iso = date => date.toISOString().slice(0, 10);
  const matching = date => events.filter(event => event.start <= date && date <= event.end);
  mountEventReview(get('detail'), b, window.reviewHistory, events);
  const pick = get('detail').querySelector('.pick');
  for (const day of '월화수목금토일') get('weekdays').append(elem('span', day));

  function showEvent(event) {
    const value = event ? String(events.indexOf(event)) : '';
    if (pick.value !== value) {
      pick.value = value;
      pick.dispatchEvent(new Event('change'));
    }
    get('detail').hidden = !event;
    get('event-title').textContent = event?.name || (b.promos ? '등록된 행사가 없습니다.' : '행사 자료를 읽지 못했습니다.');
    for (const button of get('choices').children) {
      button.setAttribute('aria-pressed', String(button.value === value));
    }
  }

  function draw() {
    const start = new Date(month + '-01T00:00:00Z');
    get('week').textContent = start.getUTCFullYear() + '년 ' + (start.getUTCMonth() + 1) + '월';
    const grid = get('schedule');
    grid.replaceChildren();
    for (let i = 0; i < (start.getUTCDay() + 6) % 7; i++) grid.append(elem('span', ''));
    const cursor = new Date(start);
    while (cursor.getUTCMonth() === start.getUTCMonth()) {
      const date = iso(cursor);
      const items = matching(date);
      const button = elem('button', '');
      button.className = 'date-cell';
      button.setAttribute('aria-pressed', String(date === selected));
      button.setAttribute('aria-label', date + (b.promos ? ', 등록 행사 ' + items.length + '개' : ', 행사 자료 없음'));
      if (date === initial) button.setAttribute('aria-current', 'date');
      if (days.some(day => day.date === date)) button.classList.add('brief-week');
      button.append(elem('strong', String(cursor.getUTCDate())));
      if (date === initial) button.append(elem('small', '기준일'));
      if (items.length) {
        button.append(elem('span', '행사 ' + items.length));
        const preview = elem('small', items[0].name);
        preview.className = 'date-preview';
        button.append(preview);
      }
      button.onclick = () => {
        selected = date;
        draw();
        grid.querySelector('[aria-pressed=true]').focus();
        if (matchMedia('(max-width:850px)').matches) get('event-title').focus();
      };
      grid.append(button);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    const items = matching(selected);
    get('day-title').textContent = selected.replaceAll('-', '.') + '  /  행사 상세';
    get('choices').replaceChildren();
    for (const event of items) {
      const button = elem('button', event.name);
      button.value = String(events.indexOf(event));
      button.onclick = () => showEvent(event);
      get('choices').append(button);
    }
    const current = pick.value === '' ? null : events[Number(pick.value)];
    showEvent(items.includes(current) ? current : items[0]);
  }

  function moveMonth(offset) {
    const first = new Date(month + '-01T00:00:00Z');
    first.setUTCMonth(first.getUTCMonth() + offset);
    selected = iso(first);
    month = selected.slice(0, 7);
    draw();
  }
  get('prev').onclick = () => moveMonth(-1);
  get('next').onclick = () => moveMonth(1);
  get('today').onclick = () => { selected = initial; month = initial.slice(0, 7); draw(); };
  get('calendar-note').textContent = !b.promos ? '행사 자료를 읽지 못했습니다.' :
    (b.promos.stale || b.calendar.stale ? '지난 입력 기준입니다. ' : '') +
    '등록된 행사 기간 기준입니다. 옅은 녹색은 이번 브리핑의 7일입니다.';
  draw();
})();
