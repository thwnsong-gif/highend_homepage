// 하이엔드 수학학원 - 상단 메뉴 클릭 집계
// 상단 헤더(PC 메뉴, 모바일 메뉴, 로고)를 누르면 Supabase nav_clicks 테이블에 한 줄 기록합니다.
// 테이블은 supabase_add_nav_clicks.sql 로 만듭니다. 방문자는 기록 추가만 할 수 있습니다.
(function () {
  // supabase-client.js 와 같은 공개(publishable) 키. 이 스크립트는 supabase-js 없이도 동작하도록 직접 요청합니다.
  var SUPABASE_URL = 'https://ztvjpcoidknouuilhrfl.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_GG4xOIVF1HG2EUouE099Vg_5IFkUT1z';

  // 로컬에서 작업할 때는 실제 통계가 섞이지 않도록 전송하지 않고 콘솔에만 남깁니다.
  var host = location.hostname;
  var IS_LOCAL = location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '';

  // 링크 주소 → [메뉴 이름, 하위 메뉴]
  var PAGE_TABS = {
    'index.html': ['홈', null],
    'about.html': ['학원소개', null],
    'teachers.html': ['강사소개', null],
    'schedule.html': ['시간표', null],
    'results.html': ['입시결과', '대입결과'],
    'naesin.html': ['입시결과', '내신결과'],
    'notices.html': ['공지사항', null],
    'directions.html': ['오시는길', null]
  };

  function storage(key, make) {
    try {
      var v = sessionStorage.getItem(key);
      if (v === null && make) { v = make(); sessionStorage.setItem(key, v); }
      return v;
    } catch (e) { return make ? make() : null; }
  }

  function randomId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function classify(link) {
    var href = link.getAttribute('href') || '';
    if (href.indexOf('tel:') === 0) return ['상담 문의', null];
    var parts = href.split('#');
    var file = parts[0].replace(/^\.\//, '').split('?')[0] || 'index.html';
    var hit = PAGE_TABS[file];
    if (!hit) return null;
    var sub = hit[1];
    // 시간표 드롭다운 (schedule.html#고1 등)
    if (file === 'schedule.html' && parts[1]) sub = decodeURIComponent(parts[1]);
    return [hit[0], sub];
  }

  function currentPage() {
    var p = location.pathname.split('/').pop();
    return decodeURIComponent(p || 'index.html').slice(0, 40);
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('#header a[href]');
    if (!link) return;
    var info = classify(link);
    if (!info) return;

    var isFirst = storage('hn_nav_clicked') === null;
    storage('hn_nav_clicked', function () { return '1'; });

    var row = {
      tab: info[0],
      sub_item: info[1] ? String(info[1]).slice(0, 20) : null,
      from_page: currentPage(),
      device: link.closest('#mobile-menu') || window.innerWidth < 1024 ? 'mobile' : 'desktop',
      is_first: isFirst,
      session_id: storage('hn_session', randomId)
    };

    if (IS_LOCAL) { console.debug('[nav-tracking] (로컬이라 전송 안 함)', row); return; }

    try {
      // keepalive: 링크를 눌러 페이지가 바로 넘어가도 요청이 끝까지 전송되도록 합니다.
      fetch(SUPABASE_URL + '/rest/v1/nav_clicks', {
        method: 'POST',
        keepalive: true,
        headers: {
          'apikey': SUPABASE_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(row)
      }).catch(function () {});
    } catch (err) { /* 집계 실패가 페이지 이동을 막지 않도록 무시 */ }
  }, true);
})();
