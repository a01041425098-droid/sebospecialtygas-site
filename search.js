/* 세보스페셜티가스 — 헤더 상품 검색 (클라이언트) : 입력 즉시 드롭다운 결과 + search.html 결과 페이지
   인덱스: search-index.json (885종 · 상품명/코드/분류/타이틀/설명/연관검색어) */
(function () {
  'use strict';
  var script = document.currentScript || (function () { var s = document.getElementsByTagName('script'); return s[s.length - 1]; })();
  var scriptSrc = (script && script.src) ? script.src : location.href;
  var INDEX_URL, SEARCH_URL;
  try {
    INDEX_URL = new URL('search-index.json', scriptSrc).href;
    SEARCH_URL = new URL('search.html', scriptSrc).href;
  } catch (e) {
    INDEX_URL = 'search-index.json';
    SEARCH_URL = 'search.html';
  }

  /* 한글↔영문 동의어(검색 보강) */
  var SYN = {
    '질소': ['nitrogen', 'n2'], 'nitrogen': ['질소', 'n2'], 'n2': ['질소', 'nitrogen'],
    '산소': ['oxygen', 'o2'], 'oxygen': ['산소', 'o2'], 'o2': ['산소', 'oxygen'],
    '아르곤': ['argon', 'ar'], 'argon': ['아르곤'],
    '헬륨': ['helium', 'he'], 'helium': ['헬륨'],
    '수소': ['hydrogen', 'h2'], 'hydrogen': ['수소', 'h2'],
    '탄산': ['co2', '이산화탄소', 'carbon dioxide'], 'co2': ['탄산', '이산화탄소'],
    '이산화탄소': ['co2', '탄산'], '메탄': ['methane', 'ch4'], 'methane': ['메탄'],
    '암모니아': ['ammonia', 'nh3'], 'ammonia': ['암모니아'],
    '레귤레이터': ['조정기', 'regulator'], '조정기': ['레귤레이터', 'regulator', '압력조절기'],
    '압력조절기': ['조정기', '레귤레이터'], 'regulator': ['조정기', '레귤레이터'],
    '밸브': ['valve'], 'valve': ['밸브'],
    '피팅': ['fitting'], 'fitting': ['피팅'],
    '실린더': ['cylinder', '용기'], 'cylinder': ['실린더', '용기'],
    '용기': ['실린더', 'cylinder'],
    '튜빙': ['tubing', '튜브'], '튜브': ['tubing', '튜빙'], 'tubing': ['튜빙', '튜브'],
    '진공': ['vacuum'], 'vacuum': ['진공'],
    '필터': ['filter'], 'filter': ['필터'],
    '홀더': ['holder'], 'holder': ['홀더'],
    '트랩': ['trap'], 'trap': ['트랩'],
    '액체질소': ['ln2', '액화질소', '질소'], 'ln2': ['액체질소', '액화질소'],
    '동위원소': ['isotope', '안정동위원소'], 'isotope': ['동위원소'],
    '플랜지': ['flange'], 'flange': ['플랜지'],
    '게이지': ['gauge'], 'gauge': ['게이지'],
    '지지대': ['스탠드', 'stand', '홀더'], '가스': ['gas'], 'gas': ['가스'],
    '누출': ['leak', '검지'], 'leak': ['누출'],
    '피규': ['ferrule'], '페룰': ['ferrule'], '니들': ['needle'], '볼': ['ball'],
    '조정': ['regulator', '조정기'], '교정': ['calibration', '표준가스'], '표준가스': ['교정', '혼합가스'],
    '혼합가스': ['mixture', 'mix'], '하이록': ['hylok', 'hy-lok'], 'hy-lok': ['하이록'], 'hylok': ['하이록'],
    '스웨즈락': ['swagelok', 'swagelok'], 'swagelok': ['스웨즈락', 'lok'], 'lok': ['스웨즈락']
  };

  var idxPromise = null;
  function loadIndex() {
    if (!idxPromise) {
      idxPromise = fetch(INDEX_URL, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (d) {
        var arr = [], i, n = d.n.length;
        for (i = 0; i < n; i++) {
          var name = d.n[i] || '';
          var cat = d.c[i] || '';
          var title = d.t[i] || '';
          var desc = d.d[i] || '';
          var href;
          try { href = new URL(d.u[i], SEARCH_URL).href; } catch (e) { href = d.u[i]; }
          arr.push({
            i: i,
            u: d.u[i],
            href: href,
            n: name,
            c: cat,
            snip: desc,
            nl: name.toLowerCase(),
            cl: cat.toLowerCase(),
            h: (name + ' ' + cat + ' ' + title + ' ' + desc).toLowerCase()
          });
        }
        return arr;
      });
    }
    return idxPromise;
  }

  function searchItems(items, q, limit) {
    var toks = String(q).toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!toks.length) return [];
    var res = [], k, j;
    for (k = 0; k < items.length; k++) {
      var it = items[k], h = it.h, score = 0, ok = true;
      for (j = 0; j < toks.length; j++) {
        var t = toks[j];
        var alts = [t].concat(SYN[t] || []);
        var hit = false, best = 0, a;
        for (a = 0; a < alts.length; a++) {
          var alt = alts[a];
          if (h.indexOf(alt) === -1) continue;
          hit = true;
          var p = it.nl.indexOf(alt);
          var s = p === 0 ? 6 : (p > 0 ? 4 : 1);
          if (it.cl.indexOf(alt) !== -1) s = Math.max(s, 3);
          if (s > best) best = s;
        }
        if (!hit) { ok = false; break; }
        score += best;
      }
      if (ok) res.push({ it: it, s: score });
    }
    res.sort(function (x, y) { return y.s - x.s || x.it.i - y.it.i; });
    var out = [], lim = limit || 50;
    for (k = 0; k < res.length && k < lim; k++) out.push(res[k].it);
    out.total = res.length;
    return out;
  }

  window.SESSearch = {
    url: SEARCH_URL,
    load: loadIndex,
    search: function (q, limit) {
      return loadIndex().then(function (items) { return searchItems(items, q, limit); });
    }
  };

  /* ── 헤더 검색창: 입력 즉시 드롭다운 ── */
  var form = document.querySelector('form.search');
  if (!form) return;
  var input = form.querySelector('input[name="q"], input[type="search"]');
  if (!input) return;

  var css = ''
    + '.ss-drop{position:absolute;z-index:9999;background:#fff;border:1px solid #cfd9e5;border-radius:12px;'
    + 'box-shadow:0 14px 34px rgba(15,42,77,.22);overflow:hidden;max-height:70vh;overflow-y:auto;text-align:left;'
    + 'font-family:"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif}'
    + '.ss-drop a{display:block;padding:10px 14px;border-bottom:1px solid #eef2f7;color:#1b2634;text-decoration:none;line-height:1.35}'
    + '.ss-drop a:last-child{border-bottom:0}'
    + '.ss-drop a.on,.ss-drop a:hover{background:#f2f7fc}'
    + '.ss-drop .ss-n{display:block;font-size:13.5px;font-weight:700;color:#0f2a4d}'
    + '.ss-drop .ss-c{display:block;font-size:11.5px;color:#6a7c90;font-weight:500;margin-top:2px}'
    + '.ss-drop .ss-all{background:#f7f9fc;text-align:center;font-size:12.5px;font-weight:800;color:#c8232c}'
    + '.ss-drop .ss-none{padding:12px 14px;font-size:12.5px;color:#6a7c90;line-height:1.5}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var drop = null, active = -1, timer = null, seq = 0;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function ensureDrop() {
    if (drop) return drop;
    drop = document.createElement('div');
    drop.className = 'ss-drop';
    drop.setAttribute('role', 'listbox');
    drop.setAttribute('aria-label', '상품 검색 결과');
    drop.style.display = 'none';
    document.body.appendChild(drop);
    return drop;
  }
  function positionDrop() {
    if (!drop || drop.style.display === 'none') return;
    var r = form.getBoundingClientRect();
    drop.style.top = (r.bottom + window.pageYOffset + 6) + 'px';
    drop.style.left = (r.left + window.pageXOffset) + 'px';
    drop.style.width = Math.max(r.width, 240) + 'px';
  }
  function closeDrop() {
    if (drop) drop.style.display = 'none';
    active = -1;
  }
  function renderDrop(q, items) {
    ensureDrop();
    var html = '', i;
    if (!items.length) {
      html = '<div class="ss-none">“' + esc(q) + '” 검색 결과가 없습니다.<br>다른 키워드로 검색해 보세요.</div>';
    } else {
      for (i = 0; i < items.length; i++) {
        var it = items[i];
        html += '<a href="' + esc(it.href) + '" data-i="' + i + '"><span class="ss-n">' + esc(it.n) + '</span>'
          + (it.c ? '<span class="ss-c">' + esc(it.c) + '</span>' : '') + '</a>';
      }
    }
    html += '<a class="ss-all" href="' + esc(SEARCH_URL + '?q=' + encodeURIComponent(q)) + '">‘' + esc(q) + '’ 전체 결과 보기 →</a>';
    drop.innerHTML = html;
    drop.style.display = 'block';
    active = -1;
    positionDrop();
  }

  function runSearch() {
    var q = input.value.trim();
    if (!q) { closeDrop(); seq++; return; }
    var my = ++seq;
    window.SESSearch.search(q, 8).then(function (items) {
      if (my !== seq) return;
      renderDrop(q, items);
    }).catch(function () { /* 인덱스 로드 실패 시에도 폼 전송(검색 페이지)은 그대로 동작 */ });
  }

  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(runSearch, 120);
  });
  input.addEventListener('focus', function () {
    if (input.value.trim()) setTimeout(runSearch, 0);
  });
  form.addEventListener('submit', function () { closeDrop(); });
  input.addEventListener('keydown', function (e) {
    if (!drop || drop.style.display === 'none') return;
    var links = drop.querySelectorAll('a[data-i]');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!links.length) return;
      e.preventDefault();
      active = e.key === 'ArrowDown' ? Math.min(active + 1, links.length - 1) : Math.max(active - 1, 0);
      for (var i = 0; i < links.length; i++) links[i].classList.toggle('on', i === active);
      if (links[active].scrollIntoView) links[active].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      if (active >= 0 && links[active]) {
        e.preventDefault();
        location.href = links[active].href;
      }
    } else if (e.key === 'Escape') {
      closeDrop();
    }
  });
  document.addEventListener('click', function (e) {
    if (drop && drop.style.display === 'block' && !drop.contains(e.target) && e.target !== input) closeDrop();
  });
  window.addEventListener('scroll', positionDrop, { passive: true });
  window.addEventListener('resize', positionDrop);
})();
