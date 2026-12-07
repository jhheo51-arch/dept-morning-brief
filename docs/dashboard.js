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
  const dates=days.map(day=>day.date);
  const dateLabel=s=>s.slice(5).replace('-','.');
  get('range').textContent=dates[0].slice(0,4)+'년  '+dateLabel(dates[0])+' — '+dateLabel(dates.at(-1));
  const events=(b.promos?.items || []).filter(e=>dates.some(date=>e.start<=date && date<=e.end));
  get('count').textContent='행사 '+events.length+'개';
  for(const date of dates){
    const cell=document.createElement('div');
    cell.append(elem('span','일월화수목금토'[new Date(date+'T12:00:00').getDay()]+'요일'),elem('strong',String(Number(date.slice(-2)))));
    if(date===b.date){cell.className='current';cell.setAttribute('aria-label',date+' 브리핑 기준일');}
    get('weekdays').append(cell);
  }
  mountEventReview(get('detail'),b,window.reviewHistory);
  const pick=get('detail').querySelector('.pick'), buttons=[];
  function select(index, focus) {
    if(pick.value!==String(index)) {pick.value=String(index);pick.dispatchEvent(new Event('change'));}
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    get('event-title').textContent=events[index].name;
    if(focus && matchMedia('(max-width: 850px)').matches) get('event-title').focus();
  }
  events.forEach((e,i)=>{
    const lane=elem('div',''), button=elem('button','');
    lane.className='lane';button.type='button';button.className='event';
    const covered=dates.map(date=>date>=e.start && date<=e.end);
    button.style.gridColumn=(covered.indexOf(true)+1)+' / '+(covered.lastIndexOf(true)+2);
    button.setAttribute('aria-controls','detail');
    button.setAttribute('aria-label',e.name+' '+e.start+' ~ '+e.end);
    const label=elem('strong',e.name), interval=elem('small',dateLabel(e.start)+' — '+dateLabel(e.end));
    button.append(label,interval);button.onclick=()=>select(i,true);
    lane.append(button);get('schedule').append(lane);buttons.push(button);
  });
  get('calendar-note').textContent=!b.promos?'행사 자료를 읽지 못했습니다.':
    !events.length?'이번 주 진행되는 행사가 없습니다.':
    b.promos.stale || b.calendar.stale?'최근 자료 조회 실패로 지난 입력을 표시합니다.':'막대는 이번 주에 포함된 행사 기간을 표시합니다.';
  if(events.length) select(0,false);
})();
