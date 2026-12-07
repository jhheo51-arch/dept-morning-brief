/* 집객 달력에서 행사별로 현장 확인과 안내 판단을 기록한다. */
function mountEventReview(calendar, brief, archive, listedEvents) {
  const panel = document.createElement('section');
  panel.className = 'event-review';
  panel.innerHTML = `<h4>행사 안내 전 현장 확인</h4>
    <label>이번 주 행사<select class="pick"><option value="">행사를 선택하세요</option></select></label>
    <p class="availability"></p>
    <div class="detail" hidden><p class="period"></p><h4>혜택 이용 조건</h4><p class="terms"></p>
    <h4>관련 리뷰</h4><p class="basis"></p><ul class="reviews"></ul>
    <form><label>현장 확인 결과<textarea name="finding" required maxlength="600" rows="2" placeholder="어디에서 무엇을 확인했나요? 확인 전이면 미확인 사항을 적으세요."></textarea></label>
    <label>안내 판단<select name="decision" required><option value="">선택하세요</option><option>예정대로 안내</option><option>문구 수정</option><option>보류</option></select></label>
    <label class="rewrite" hidden>수정할 안내 문구<textarea name="copy" maxlength="600" rows="2"></textarea></label>
    <label>판단 이유<textarea name="reason" required maxlength="600" rows="2"></textarea></label>
    <button type="submit">판단 저장</button></form>
    <p role="status" class="status"></p><h4>이 행사의 판단 기록</h4><ul class="history"></ul></div>`;
  calendar.append(panel);
  const get = selector => panel.querySelector(selector);
  const pick = get('.pick'), form = get('form'), fields = form.elements;
  const days = brief.calendar.days.map(day => day.date);
  const events = listedEvents ?? (brief.promos?.items || []).filter(item => days.some(day => item.start <= day && day <= item.end));
  for (const [i, item] of events.entries()) {
    pick.add(new Option(item.name + ' / ' + item.start + ' ~ ' + item.end, String(i)));
  }
  get('.availability').textContent = !brief.promos ? '행사 자료를 확인할 수 없습니다.' :
    !events.length ? '이번 주에 진행되는 행사가 없습니다.' :
    brief.promos.stale || brief.calendar.stale ? '지난 입력으로 표시한 행사입니다. 최신 자료를 확인하세요.' :
    '같은 브라우저에 행사별로 저장합니다.';
  pick.disabled = !events.length;
  const item = () => events[Number(pick.value)];
  const prefix = () => 'event-review:v1:' + JSON.stringify([brief.mode, brief.store_name, item().name, item().place, item().start, item().end]) + ':';
  function appendList(list, text) {
    const li = document.createElement('li');
    li.textContent = text;
    list.append(li);
  }
  function history() {
    const list = get('.history');
    list.replaceChildren();
    try {
      const records = [], keyPrefix = prefix();
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(keyPrefix)) records.push(JSON.parse(localStorage.getItem(key)));
      }
      records.sort((a,b) => b.time.localeCompare(a.time));
      for (const r of records) appendList(list, new Date(r.time).toLocaleString('ko-KR') + ' / ' + r.decision +
        '\n현장 확인: ' + r.finding + '\n판단 이유: ' + r.reason + (r.copy ? '\n수정 문구: ' + r.copy : ''));
      if (!records.length) appendList(list, '저장한 판단이 없습니다.');
    } catch { appendList(list, '판단 기록을 읽지 못했습니다. 브라우저의 저장 설정을 확인하세요.'); }
  }
  function copyState() {
    const rewrite = fields.decision.value === '문구 수정';
    get('.rewrite').hidden = !rewrite;
    fields.copy.required = rewrite;
  }
  fields.decision.addEventListener('change', copyState);
  // 화면을 열어 둔 동안 행사별 미완성 입력을 보관한다.
  const drafts = new Map();
  let previous = '';
  pick.addEventListener('change', () => {
    if (previous !== '') {
      const draft = Object.fromEntries(new FormData(form));
      if (Object.values(draft).some(Boolean)) drafts.set(previous, draft);
      else drafts.delete(previous);
    }
    previous = pick.value;
    const detail = get('.detail');
    detail.hidden = pick.value === '';
    form.reset();
    for (const [name, value] of Object.entries(drafts.get(pick.value) || {})) {
      fields.namedItem(name).value = value;
    }
    copyState();
    get('.status').textContent = '';
    if (detail.hidden) return;
    const e = item(), words = e.review_terms || [];
    get('.period').textContent = [e.start+' ~ '+e.end, e.place, e.channel || '안내 채널 미정'].filter(Boolean).join(' / ');
    get('.terms').textContent = (e.benefit_terms || '행사 자료에 이용 조건 미기재') + (brief.mode === 'sample' && e.benefit_terms ? ' (가상 행사 조건)' : '');
    get('.basis').textContent = '현대백화점 앱 공개 리뷰를 작성자가 날짜별로 요약한 과거 사례입니다. 현재 장애 여부는 현장에서 확인하세요.' +
      (words.length ? ' 연결어: '+words.join(', ') : ' 등록된 리뷰 연결어가 없습니다.');
    const list = get('.reviews');
    list.replaceChildren();
    const matches = (archive || []).filter(row => row.date <= brief.date && words.some(w => w && row.reason.includes(w)));
    for (const row of matches) appendList(list, row.date+' / '+row.reason);
    if (!matches.length) appendList(list, archive ? '이 조건에 연결된 과거 리뷰 요약이 없습니다.' : '리뷰 자료를 읽지 못했습니다.');
    history();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const rewrite = fields.decision.value === '문구 수정';
    for (const input of [fields.finding, fields.reason, ...(rewrite ? [fields.copy] : [])]) {
      if (!input.value.trim()) { get('.status').textContent = '빈칸에 확인한 내용을 입력하세요.'; input.focus(); return; }
    }
    const record = {time:new Date().toISOString(), finding:fields.finding.value.trim(), decision:fields.decision.value,
      reason:fields.reason.value.trim(), copy:rewrite ? fields.copy.value.trim() : ''};
    try {
      const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
      localStorage.setItem(prefix()+id, JSON.stringify(record));
    } catch { get('.status').textContent = '저장 실패. 입력을 유지했습니다. 브라우저의 저장 공간을 확인하세요.'; return; }
    form.reset(); copyState(); history(); get('.status').textContent = '이 행사에 판단을 저장했습니다.';
  });
  window.addEventListener('storage', event => {
    if (pick.value !== '' && (!event.key || event.key.startsWith(prefix()))) history();
  });
}
