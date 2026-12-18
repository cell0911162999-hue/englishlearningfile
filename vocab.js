/* 單字練習區：單字列表、單字卡、填空、選擇題，以及收藏功能。
   資料來自 data.js 各主題的 vocab.words；同一個字出現在多個主題時合併成一筆。
   收藏與練習紀錄存在這個瀏覽器的 localStorage，可以匯出／匯入 JSON 備份。
   這個檔案在主程式之前載入，用到的 esc、fmt、clean、CATS、mainCat 等工具在呼叫時才取用。

   間隔重複：每個字有熟練度 0–6。答對升一級，下次複習間隔依等級是 1、3、7、14、30、60 天；
   答錯回到 0，明天再複習。每輪只有「第一次作答」會改變熟練度，答錯的字會在同一輪稍後再出現。 */
(function(){
  const LS_FAV = 'nicola-fav', LS_PROG = 'nicola-prog', LS_SCOPE = 'nicola-vscope', LS_SIZE = 'nicola-vsize';
  const INTERVAL = [0, 1, 3, 7, 14, 30, 60];   // 熟練度 → 下次複習間隔（天）
  const MAX_BOX = INTERVAL.length - 1;
  const NEW_PER_DAY = 10;                       // 今日複習每天加入的新字上限
  const REQUEUE_GAP = 3;                        // 答錯的字隔幾題再出現
  const MAX_REPEAT = 3;                         // 同一輪中同一個字最多重來幾次

  const store = {
    get(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch(e){ return d; } },
    set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} },
  };
  let FAV = new Set(store.get(LS_FAV, []));
  let PROG = store.get(LS_PROG, {});
  const saveFav = () => store.set(LS_FAV, [...FAV]);
  const saveProg = () => store.set(LS_PROG, PROG);

  const norm = s => String(s || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const gloss = w => (w.g || '').trim().length > 1 ? w.g.trim() : '';

  /* 日期：一律用本機日期字串 YYYY-MM-DD，方便比較 */
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => ymd(new Date());
  const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
  const dayDiff = (a, b) => { const p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); };
  const whenText = due => {
    const n = dayDiff(today(), due);
    return n <= 0 ? '今天' : n === 1 ? '明天' : n < 7 ? `${n} 天後` : fmt(due);
  };

  /* 合併後的單字清單 */
  let WORDS = null;
  const BYTOPIC = new Map();   // 主題 key → 這個主題的字
  function words(){
    if(WORDS) return WORDS;
    const by = new Map();
    for(const t of window.DATA.topics){
      for(const w of (t.vocab?.words || [])){
        const id = norm(w.w); if(!id) continue;
        let e = by.get(id);
        if(!e){ e = {id, w: w.w.replace(/\s+/g, ' ').trim(), g: '', uses: [], topics: []}; by.set(id, e); }
        if(!e.g && gloss(w)) e.g = gloss(w);
        for(const u of w.uses) if(!e.uses.some(x => x.s === u.s)) e.uses.push(u);
        if(!e.topics.includes(t)){
          e.topics.push(t);
          if(!BYTOPIC.has(t.key)) BYTOPIC.set(t.key, []);
          BYTOPIC.get(t.key).push(e);
        }
      }
    }
    WORDS = [...by.values()];
    // 最近上過的課排前面，用來決定新字的加入順序
    const last = w => w.topics.reduce((a, t) => (t.dates[0] || '') > a ? t.dates[0] : a, '');
    WORDS.forEach(w => w.recent = last(w));
    return WORDS;
  }

  /* 練習紀錄：{ok, bad, last, t, box, due, f}。舊版紀錄（沒有 box/due）在讀取時換算 */
  function prog(id){
    const p = PROG[id]; if(!p) return null;
    if(p.box == null || !p.due){
      const d = p.t ? ymd(new Date(p.t)) : today();
      p.box = p.last === 'ok' ? 1 : 0;
      p.due = addDays(d, 1);
      p.f = p.f || d;
    }
    return p;
  }
  function mark(id, ok){
    const t = today();
    const p = prog(id) || {ok: 0, bad: 0, box: 0, f: t};
    ok ? p.ok++ : p.bad++;
    p.last = ok ? 'ok' : 'bad'; p.t = Date.now();
    p.box = ok ? Math.min(p.box + 1, MAX_BOX) : 0;
    p.due = addDays(t, ok ? INTERVAL[p.box] : 1);
    PROG[id] = p; saveProg();
  }
  const isWeak = id => prog(id)?.last === 'bad';
  const isNew = id => !PROG[id];
  const isDue = id => { const p = prog(id); return !!p && p.due <= today(); };
  const newToday = () => Object.values(PROG).filter(p => p.f === today()).length;

  /* 今日複習：到期的字＋今天還能加入的新字（收藏優先，再來是最近的課） */
  function dueWords(){
    const W = words();
    const due = W.filter(w => isDue(w.id)).sort((a, b) => prog(a.id).due.localeCompare(prog(b.id).due));
    const quota = Math.max(0, NEW_PER_DAY - newToday());
    const fresh = W.filter(w => isNew(w.id)).sort((a, b) => (FAV.has(b.id) - FAV.has(a.id)) || b.recent.localeCompare(a.recent)).slice(0, quota);
    return {due, fresh, all: [...due, ...fresh]};
  }

  /* 收藏按鈕：任何地方都可以放，點擊由下方的委派處理 */
  window.vocabStar = (w, extra = '') => {
    const id = norm(w); const on = FAV.has(id);
    return `<button type="button" class="star${extra}" data-fav="${esc(id)}" aria-pressed="${on}" title="${on ? '取消收藏' : '加入收藏'}" aria-label="${on ? '取消收藏' : '加入收藏'} ${esc(w)}">${on ? '★' : '☆'}</button>`;
  };
  function toggleFav(id){
    FAV.has(id) ? FAV.delete(id) : FAV.add(id);
    saveFav();
    const on = FAV.has(id);
    document.querySelectorAll('[data-fav]').forEach(b => {
      if(b.dataset.fav !== id) return;
      b.setAttribute('aria-pressed', on); b.textContent = on ? '★' : '☆';
      b.title = on ? '取消收藏' : '加入收藏';
    });
    updateCounts();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fav]');
    if(!b) return;
    e.preventDefault(); e.stopPropagation();
    toggleFav(b.dataset.fav);
  }, true);

  /* 範圍與每輪長度 */
  let scope = store.get(LS_SCOPE, 'due');
  let size = store.get(LS_SIZE, 20);
  function scopeWords(sc){
    const W = words();
    if(sc === 'due') return dueWords().all;
    if(sc === 'fav') return W.filter(w => FAV.has(w.id));
    if(sc === 'weak') return W.filter(w => isWeak(w.id));
    if(sc === 'new') return W.filter(w => isNew(w.id));
    if(sc.startsWith('c:')) return W.filter(w => w.topics.some(t => mainCat(t) === sc.slice(2)));
    if(sc.startsWith('s:')) return W.filter(w => w.topics.some(t => String(t.season) === sc.slice(2)));
    if(sc.startsWith('t:')) return BYTOPIC.get(sc.slice(2)) || [];
    return W;
  }
  function scopeOptions(){
    const D = window.DATA;
    const n = sc => scopeWords(sc).length;
    const opt = (v, label) => `<option value="${esc(v)}"${v === scope ? ' selected' : ''}>${esc(label)}（${n(v)}）</option>`;
    let h = opt('due', '今日複習') + opt('all', '全部單字') + opt('fav', '★ 我的收藏') + opt('weak', '不熟的字') + opt('new', '還沒練習過的字');
    if(window.CATS?.cats?.length) h += `<optgroup label="依主題分類">${CATS.cats.map(([id, name]) => opt('c:'+id, name)).join('')}</optgroup>`;
    h += `<optgroup label="依季別">${Object.keys(D.seasons).map(s => opt('s:'+s, D.seasons[s][0])).join('')}</optgroup>`;
    // 單一主題：依季別分組，新的在前
    for(const s of Object.keys(D.seasons).sort((a, b) => b - a)){
      const ts = vocabTopics().filter(t => String(t.season) === s);
      if(ts.length) h += `<optgroup label="${esc(D.seasons[s][0])}的主題">${ts.map(t => opt('t:'+t.key, t.title)).join('')}</optgroup>`;
    }
    return h;
  }

  /* ---------- 依主題練習 ---------- */
  const topicDate = t => t.dates[t.dates.length - 1] || '';
  // 有單字的主題，最近上的課在前
  const vocabTopics = () => { words(); return window.DATA.topics.filter(t => BYTOPIC.get(t.key)?.length).sort((a, b) => topicDate(b).localeCompare(topicDate(a))); };
  function topicStats(t){
    const ws = BYTOPIC.get(t.key) || [];
    return {n: ws.length, done: ws.filter(w => !isNew(w.id)).length, due: ws.filter(w => isDue(w.id)).length, weak: ws.filter(w => isWeak(w.id)).length,
      known: ws.filter(w => (prog(w.id)?.box || 0) >= 3).length};
  }
  const statText = st => [`${st.n} 個字`, st.done ? `練過 ${st.done}` : '還沒練', st.due ? `<b class="due">到期 ${st.due}</b>` : '', st.weak ? `不熟 ${st.weak}` : ''].filter(Boolean).join(' · ');
  let tpGroup = (() => { try { return localStorage.getItem('nicola-mode') === 'season' ? 'season' : 'cat'; } catch(e){ return 'cat'; } })();
  let tpQuery = '';
  function topicPicker(open){
    const el = document.getElementById('vtp'); if(!el) return;
    if(open === false){ el.hidden = true; return; }
    el.hidden = false;
    const D = window.DATA;
    const btn = t => {
      const st = topicStats(t);
      return `<button type="button" class="vtp-t" data-tk="${t.key}" aria-current="${scope === 't:' + t.key}">
        <span class="n">${esc(t.title)}</span><span class="z">${esc(t.zh)}</span>
        <span class="m"><span class="sc s${t.season}"><b>S${t.season}</b> · ${topicDate(t) ? fmt(topicDate(t)) : '沒有日期'}</span></span>
        <span class="m">${statText(st)}</span>
        <span class="vtp-bar" title="練過 ${st.done} / ${st.n}，熟練 ${st.known}"><i style="width:${st.n ? st.done / st.n * 100 : 0}%"></i><i class="k" style="width:${st.n ? st.known / st.n * 100 : 0}%"></i></span></button>`;
    };
    const q = norm(tpQuery);
    const all = vocabTopics().filter(t => !q || norm(t.title + ' ' + t.zh).includes(q));
    let groups = [];
    const hasCats = window.CATS?.cats?.length;
    if(tpGroup === 'cat' && hasCats){
      groups = CATS.cats.map(([id, name, en, h]) => ({attr: `class="vtp-g cc" style="--h:${h}"`, name, list: all.filter(t => mainCat(t) === id)}));
    } else {
      groups = Object.keys(D.seasons).sort((a, b) => b - a).map(s => ({attr: `class="vtp-g sc s${s}"`, name: D.seasons[s][0], list: all.filter(t => String(t.season) === s)}));
    }
    groups = groups.filter(g => g.list.length);
    el.innerHTML = `<div class="vtp-h"><h2>選一個主題，只練這個主題的字</h2>
        <input id="vtpq" class="search" type="search" placeholder="搜尋主題…" aria-label="搜尋主題" value="${esc(tpQuery)}">
        ${hasCats ? `<div class="modes vtp-mode" role="tablist" aria-label="分組方式"><button type="button" class="mode" role="tab" data-g="cat" aria-selected="${tpGroup === 'cat'}">依主題分類</button><button type="button" class="mode" role="tab" data-g="season" aria-selected="${tpGroup === 'season'}">依季別</button></div>` : ''}
        <button type="button" class="vbtn vtp-x" id="vtpclose" aria-label="關閉主題選單">收起</button></div>
      <p class="note">每個主題下方的進度條：淺色是練過的字，深色是已經熟練（連續答對 3 次以上）的字。</p>
      ${groups.length ? groups.map(g => `<section ${g.attr}><h3 class="vtp-gh">${esc(g.name)}<small>${g.list.length} 個主題</small></h3><div class="vtp-list">${g.list.map(btn).join('')}</div></section>`).join('') : '<p class="empty">找不到符合的主題。</p>'}`;
    el.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => pickTopic(b.dataset.tk));
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { tpGroup = b.dataset.g; topicPicker(); });
    document.getElementById('vtpclose').onclick = () => topicPicker(false);
    const qi = document.getElementById('vtpq');
    let tm; qi.oninput = e => { clearTimeout(tm); tm = setTimeout(() => { tpQuery = e.target.value; topicPicker(); const n = document.getElementById('vtpq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 150); };
  }
  function pickTopic(key){
    const h = `vocab-${cur.mode}~t:${key}`;
    if(location.hash.slice(1) === h){ scope = 't:' + key; store.set(LS_SCOPE, scope); renderVocab(cur.mode); }
    else location.hash = h;
  }
  /* 正在練某個主題時，在練習區上方顯示主題資訊 */
  function topicBanner(){
    const el = document.getElementById('vtcur'); if(!el) return;
    const t = scope.startsWith('t:') && window.DATA.topics.find(x => x.key === scope.slice(2));
    if(!t){ el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.className = `vtcur sc s${t.season}`;
    el.innerHTML = `<div class="vtc-t"><span class="l">正在練習的主題</span><span class="n">${esc(t.title)}</span><span class="z">${esc(t.zh)} · S${t.season} · ${topicDate(t) ? fmt(topicDate(t)) : '沒有日期'}</span></div>
      <div class="vtc-s">${statText(topicStats(t))}</div>
      <div class="vtc-a"><a class="vbtn" href="#t-${t.key}">看課堂筆記</a><button type="button" class="vbtn" id="vtcswap">換主題</button><button type="button" class="vbtn" id="vtcexit">回到今日複習</button></div>`;
    document.getElementById('vtcswap').onclick = () => { tpQuery = ''; topicPicker(); document.getElementById('vtp').scrollIntoView({block: 'start', behavior: 'smooth'}); };
    document.getElementById('vtcexit').onclick = () => { scope = 'due'; store.set(LS_SCOPE, scope); updateCounts(); body(); };
  }

  const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* 一輪的出題順序：到期的字 → 不熟的字 → 新字 → 其他，各組內打散，再截成每輪長度 */
  function buildDeck(pool){
    const rank = w => isDue(w.id) ? 0 : isWeak(w.id) ? 1 : isNew(w.id) ? 2 : 3;
    const groups = [[], [], [], []];
    pool.forEach(w => groups[rank(w)].push(w));
    const deck = groups.flatMap(shuffle);
    return size > 0 ? deck.slice(0, size) : deck;
  }

  const topicChips = w => w.topics.map(t => `<a class="vtopic sc s${t.season}" href="#t-${t.key}"><b>S${t.season}</b> ${esc(t.title)}${t.dates[0] ? ` · ${fmt(t.dates[0])}` : ''}</a>`).join('');
  const useHtml = u => `${u.part ? '<span class="part">相近</span>' : ''}${esc(u.s.slice(0, u.i))}<mark>${esc(u.s.slice(u.i, u.j))}</mark>${esc(u.s.slice(u.j))} <span class="src">· ${esc(clean(u.src))}</span>`;
  const dictLink = w => `<a class="dict" href="https://dictionary.cambridge.org/dictionary/english-chinese-traditional/${encodeURIComponent(w.w.toLowerCase().replace(/\s+/g, '-'))}" target="_blank" rel="noopener">查 Cambridge 字典 ↗</a>`;
  const levelHtml = id => {
    const p = prog(id); const b = p ? p.box : 0;
    return `<span class="lvl" title="熟練度 ${b} / ${MAX_BOX}" aria-label="熟練度 ${b} / ${MAX_BOX}">${Array.from({length: MAX_BOX}, (_, i) => `<i${i < b ? ' class="on"' : ''}></i>`).join('')}</span>`;
  };
  const statusHtml = id => {
    const p = prog(id);
    if(!p) return `<span class="vp">還沒練習</span>`;
    return `${levelHtml(id)}<span class="vp ${p.due <= today() ? 'due' : ''}">${p.due <= today() ? '今天要複習' : '下次 ' + whenText(p.due)}</span>`;
  };

  const MODES = [
    {id: 'list',  label: '單字列表', k: 45},
    {id: 'cards', label: '單字卡',   k: 212},
    {id: 'cloze', label: '填空練習', k: 150},
    {id: 'quiz',  label: '選擇題',   k: 352},
  ];
  let cur = {mode: 'list'};
  let session = null;

  function updateCounts(){
    const el = document.getElementById('vcounts'); if(!el) return;
    const W = words(), d = dueWords();
    el.innerHTML = `<div class="fact"><div class="l">今天要複習</div>到期 ${d.due.length} · 新字 ${d.fresh.length}</div><div class="fact"><div class="l">收藏</div>★ ${W.filter(w => FAV.has(w.id)).length} 個</div><div class="fact"><div class="l">不熟</div>${W.filter(w => isWeak(w.id)).length} 個</div><div class="fact"><div class="l">練習過</div>${W.filter(w => !isNew(w.id)).length} / ${W.length} 個</div>`;
    const go = document.getElementById('vstart');
    if(go){
      const n = d.all.length;
      go.disabled = !n;
      go.textContent = n ? `開始今日複習（${Math.min(n, size || n)} 個）` : '今天的複習都完成了';
    }
    const sel = document.getElementById('vscope'); if(sel) sel.innerHTML = scopeOptions();
  }

  window.renderVocab = function(mode, sc){
    if(!MODES.some(m => m.id === mode)) mode = 'list';
    if(sc){ scope = sc; store.set(LS_SCOPE, scope); }
    cur = {mode};
    const root = document.getElementById('vocab');
    root.innerHTML = `<header class="hero cc vhero" style="--h:45"><div class="eyebrow">Vocabulary practice · 課堂與 Heptabase 單字卡</div><h1 class="t">單字練習</h1>
      <p class="zhname">答對的字會隔越來越久才再出現，答錯的明天再練。每天先做「今日複習」。</p>
      <div class="facts" id="vcounts"></div>
      <p class="vgo-row"><button type="button" class="vbtn ok" id="vstart"></button><button type="button" class="vbtn" id="vtopics">依主題練習</button></p></header>
      <div class="vtp" id="vtp" hidden></div>
      <div class="vbar">
        <div class="ptabs" role="tablist">${MODES.map(m => `<button class="ptab" style="--k:${m.k}" role="tab" data-vm="${m.id}" aria-selected="${m.id === mode}"><i></i>${m.label}</button>`).join('')}</div>
        <div class="vsels"><label class="vscope">範圍 <select id="vscope"></select></label>
        <label class="vscope"${mode === 'list' ? ' hidden' : ''}>每輪 <select id="vsize">${[10, 20, 30, 0].map(n => `<option value="${n}"${n === size ? ' selected' : ''}>${n ? n + ' 個' : '全部'}</option>`).join('')}</select></label></div>
      </div>
      <div class="vtcur" id="vtcur" hidden></div>
      <div class="pane" id="vbody"></div>
      <details class="item vbackup"><summary>備份收藏與練習紀錄</summary><div class="md">
        <p>收藏和練習紀錄只存在這個瀏覽器裡。換電腦、換瀏覽器或清除網站資料前，先匯出備份；到新的地方再匯入。</p>
        <p class="vbtns"><button type="button" class="vbtn" id="vexport">匯出備份檔</button> <label class="vbtn">匯入備份檔<input type="file" id="vimport" accept="application/json,.json" hidden></label> <span id="vbmsg" class="vmsg" role="status"></span></p>
      </div></details>`;
    updateCounts();
    root.querySelectorAll('[data-vm]').forEach(b => b.onclick = () => { location.hash = 'vocab-' + b.dataset.vm; });
    document.getElementById('vstart').onclick = () => {
      scope = 'due'; store.set(LS_SCOPE, scope);
      if(cur.mode === 'cards') renderVocab('cards'); else location.hash = 'vocab-cards';
    };
    document.getElementById('vtopics').onclick = () => { const p = document.getElementById('vtp'); if(p.hidden){ tpQuery = ''; topicPicker(); } else topicPicker(false); };
    document.getElementById('vscope').onchange = e => { scope = e.target.value; store.set(LS_SCOPE, scope); body(); };
    document.getElementById('vsize').onchange = e => { size = +e.target.value; store.set(LS_SIZE, size); updateCounts(); body(); };
    document.getElementById('vexport').onclick = exportData;
    document.getElementById('vimport').onchange = importData;
    body();
  };

  function body(){
    session = null;
    topicBanner();
    if(!document.getElementById('vtp')?.hidden) topicPicker();
    const el = document.getElementById('vbody');
    ({list: listView, cards: cardsView, cloze: clozeView, quiz: quizView})[cur.mode](el);
  }

  /* ---------- 單字列表 ---------- */
  function listView(el){
    let q = '', onlyUse = false;
    el.innerHTML = `<div class="vtools"><input id="vq" class="search" type="search" placeholder="搜尋單字或中文…" aria-label="搜尋單字"><label class="vchk"><input type="checkbox" id="vuse"> 只看有我的例句</label></div><p class="note" id="vn"></p><div id="vlist"></div>`;
    const draw = () => {
      const qq = norm(q);
      const list = scopeWords(scope).filter(w => (!onlyUse || w.uses.length) && (!qq || w.id.includes(qq) || w.g.toLowerCase().includes(qq)));
      document.getElementById('vn').textContent = `${list.length} 個單字`;
      document.getElementById('vlist').innerHTML = list.length ? `<div class="vl">${list.map(w => `<div class="vw${w.uses.length ? ' used' : ''}"><div class="vwh"><span class="ww">${esc(w.w)}</span>${vocabStar(w.w)}</div>
          ${w.g ? `<span class="wg">${esc(w.g)}</span>` : ''}
          ${w.uses[0] ? `<p class="vex">${useHtml(w.uses[0])}</p>` : ''}
          <div class="vmeta">${topicChips(w)}</div><div class="vstate">${statusHtml(w.id)}</div></div>`).join('')}</div>` : emptyMsg();
    };
    let t; document.getElementById('vq').oninput = e => { clearTimeout(t); t = setTimeout(() => { q = e.target.value; draw(); }, 150); };
    document.getElementById('vuse').onchange = e => { onlyUse = e.target.checked; draw(); };
    draw();
  }
  function emptyMsg(){
    if(scope === 'due') return `<p class="empty">今天沒有要複習的字，也已經加入 ${NEW_PER_DAY} 個新字了。明天再來，或換個範圍繼續練習。</p>`;
    if(scope === 'fav') return `<p class="empty">還沒有收藏的單字。在單字旁按 ☆ 就能加入收藏。</p>`;
    if(scope === 'weak') return `<p class="empty">目前沒有標記為不熟的字。練習時答錯或按「不熟」的字會出現在這裡。</p>`;
    return `<p class="empty">這個範圍沒有可以練習的單字。</p>`;
  }

  /* ---------- 一輪練習的共同流程 ----------
     deck 會隨答錯而變長（答錯的字插回 REQUEUE_GAP 題之後）；first 記錄每個字第一次作答的結果。 */
  function newSession(kind, deck){
    return {kind, deck: deck.slice(), i: 0, first: new Map(), tries: new Map(), words: new Set(deck.map(w => w.id))};
  }
  function answer(s, w, ok){
    if(!s.first.has(w.id)){ s.first.set(w.id, ok); mark(w.id, ok); updateCounts(); }
    if(!ok){
      const n = (s.tries.get(w.id) || 0) + 1; s.tries.set(w.id, n);
      if(n <= MAX_REPEAT) s.deck.splice(Math.min(s.i + 1 + REQUEUE_GAP, s.deck.length), 0, w);
    }
    const bar = document.querySelector('#vbody .vprog');
    if(bar) bar.outerHTML = progHtml(s);
  }
  const isRepeat = s => s.deck.slice(0, s.i).some(w => w.id === s.deck[s.i].id);
  function progHtml(s){
    const ok = [...s.first.values()].filter(Boolean).length, bad = s.first.size - ok;
    const okL = s.kind === 'cards' ? '記得' : '答對', badL = s.kind === 'cards' ? '不熟' : '答錯';
    return `<div class="vprog"><span>本輪 ${s.words.size} 個字 · 已做 ${s.first.size} · 剩 ${s.deck.length - s.i} 題${isRepeat(s) ? ' <b class="again">再一次</b>' : ''}</span><span>${okL} ${ok} · ${badL} ${bad}</span></div>`;
  }
  const noWords = (el, why) => { el.innerHTML = scopeWords(scope).length ? `<p class="empty">${why}</p>` : emptyMsg(); };

  /* ---------- 單字卡 ---------- */
  function cardsView(el, deck){
    deck = deck || buildDeck(scopeWords(scope));
    if(!deck.length) return noWords(el, '');
    const s = session = newSession('cards', deck);
    s.flipped = false;
    const draw = () => {
      if(s.i >= s.deck.length) return summary(el, s, () => cardsView(el));
      const w = s.deck[s.i];
      el.innerHTML = progHtml(s) + `
        <div class="fcwrap"><div class="fc${s.flipped ? ' flipped' : ''}" id="fc" role="button" tabindex="0" aria-label="翻面">
          <div class="fcf"><div class="fcw">${esc(w.w)}</div><p class="fch">先在心裡想意思和用法，再點卡片或按空白鍵翻面</p></div>
          ${s.flipped ? `<div class="fcb"><div class="fcw sm">${esc(w.w)}</div>
            <p class="fcg">${w.g ? esc(w.g) : '<span class="muted">這個字沒有中文解釋，可以查字典或看例句。</span>'}</p>
            ${w.uses.slice(0, 2).map(u => `<p class="vex">${useHtml(u)}</p>`).join('')}
            <div class="vmeta">${topicChips(w)}</div>${dictLink(w)}</div>` : ''}
        </div>${vocabStar(w.w, ' big')}</div>
        <div class="vact">${s.flipped ? `<button type="button" class="vbtn bad" id="fbad">不熟 <kbd>1</kbd></button>
          <button type="button" class="vbtn ok" id="fok">記得 <kbd>2</kbd></button>` : `<button type="button" class="vbtn ok" id="fflip">翻面 <kbd>空白鍵</kbd></button>`}</div>`;
      const fc = document.getElementById('fc');
      fc.onclick = flip;
      fc.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); flip(); } };
      if(s.flipped){
        document.getElementById('fbad').onclick = () => rate(false);
        document.getElementById('fok').onclick = () => rate(true);
      } else document.getElementById('fflip').onclick = flip;
    };
    const flip = () => { s.flipped = !s.flipped; draw(); document.getElementById('fc')?.focus({preventScroll: true}); };
    // 先翻面才能評分，避免沒想就按「記得」
    const rate = ok => { if(!s.flipped) return; answer(s, s.deck[s.i], ok); s.i++; s.flipped = false; draw(); };
    s.keys = e => {
      if(e.key === ' '){ e.preventDefault(); flip(); }
      else if(e.key === '1') rate(false);
      else if(e.key === '2') rate(true);
    };
    draw();
  }

  /* ---------- 填空 ---------- */
  function clozeView(el, deck){
    deck = deck || buildDeck(scopeWords(scope).filter(w => w.uses.length));
    if(!deck.length) return noWords(el, '這個範圍的單字都沒有例句，沒辦法做填空。換個範圍，或改用單字卡、選擇題。');
    const s = session = newSession('cloze', deck);
    const draw = () => {
      if(s.i >= s.deck.length) return summary(el, s, () => clozeView(el));
      const w = s.deck[s.i];
      const u = w.uses[Math.floor(Math.random() * w.uses.length)];
      const ans = u.s.slice(u.i, u.j);
      s.ans = ans; s.answered = false; s.hint = 0;
      el.innerHTML = progHtml(s) + `
        <p class="clz">${esc(u.s.slice(0, u.i))}<span class="blank" id="cblank">${'_'.repeat(Math.max(4, Math.min(ans.length, 14)))}</span>${esc(u.s.slice(u.j))}</p>
        <p class="src">出處：${esc(clean(u.src))}</p>
        <div class="vhint" id="chint"></div>
        <form class="vform" id="cform" autocomplete="off"><input id="cin" class="search" type="text" placeholder="填入空格的字" aria-label="答案" autocapitalize="off" spellcheck="false"><button class="vbtn ok" type="submit">檢查</button></form>
        <div class="vact"><button type="button" class="vbtn" id="chbtn">給我提示</button><button type="button" class="vbtn" id="cskip">看答案</button></div>
        <div id="cres" role="status"></div>`;
      const input = document.getElementById('cin'); input.focus({preventScroll: true});
      document.getElementById('cform').onsubmit = e => { e.preventDefault(); if(s.answered) return next(); check(input.value); };
      document.getElementById('chbtn').onclick = () => {
        s.hint++;
        const h = [`開頭是 <b>${esc(ans.slice(0, 1))}</b>，共 ${ans.length} 個字元`];
        if(s.hint > 1) h.push(w.g ? `中文：${esc(w.g)}` : `原形：${esc(w.w)}`);
        document.getElementById('chint').innerHTML = h.map(x => `<span>${x}</span>`).join('');
      };
      document.getElementById('cskip').onclick = () => check(null);
    };
    const check = val => {
      if(s.answered) return;
      const w = s.deck[s.i];
      const ok = val != null && [norm(s.ans), w.id].includes(norm(val));
      s.answered = true; answer(s, w, ok);
      document.getElementById('cblank').outerHTML = `<mark class="${ok ? 'good' : 'miss'}">${esc(s.ans)}</mark>`;
      document.getElementById('cres').innerHTML = `<div class="vres ${ok ? 'good' : 'miss'}"><b>${ok ? '答對了！' : val == null ? '答案是：' : '再想想，答案是：'}</b> <span class="ww">${esc(w.w)}</span>${vocabStar(w.w)}${w.g ? ` <span class="wg">${esc(w.g)}</span>` : ''}${ok ? '' : '<p class="note">這個字等一下會再出現。</p>'}<div class="vmeta">${topicChips(w)}</div></div><div class="vact"><button type="button" class="vbtn ok" id="cnext">下一題 →</button></div>`;
      document.getElementById('cnext').onclick = next;
      document.getElementById('cnext').focus({preventScroll: true});
    };
    const next = () => { s.i++; draw(); };
    draw();
  }

  /* ---------- 選擇題（看英文選中文） ---------- */
  function quizView(el, deck){
    const all = words().filter(w => w.g);
    deck = deck || buildDeck(scopeWords(scope).filter(w => w.g));
    if(!deck.length) return noWords(el, '這個範圍的單字都沒有中文解釋，沒辦法出選擇題。換個範圍，或改用單字卡、填空。');
    const s = session = newSession('quiz', deck);
    const draw = () => {
      if(s.i >= s.deck.length) return summary(el, s, () => quizView(el));
      const w = s.deck[s.i];
      const wrong = shuffle(all.filter(x => x.id !== w.id && x.g !== w.g)).slice(0, 3);
      const opts = shuffle([w, ...wrong]);
      s.answered = false;
      el.innerHTML = progHtml(s) + `
        <div class="qw"><span class="fcw">${esc(w.w)}</span>${vocabStar(w.w, ' big')}</div>
        <p class="note">選出正確的意思（可以按 1–4）</p>
        <div class="qopts">${opts.map((o, n) => `<button type="button" class="qopt" data-id="${esc(o.id)}"><kbd>${n + 1}</kbd>${esc(o.g)}</button>`).join('')}</div>
        <div id="qres" role="status"></div>`;
      s.opts = [...el.querySelectorAll('.qopt')];
      s.opts.forEach(b => b.onclick = () => pick(b));
    };
    const pick = b => {
      if(s.answered) return;
      const w = s.deck[s.i]; const ok = b.dataset.id === w.id;
      s.answered = true; answer(s, w, ok);
      s.opts.forEach(o => { o.disabled = true; if(o.dataset.id === w.id) o.classList.add('good'); });
      if(!ok) b.classList.add('miss');
      document.getElementById('qres').innerHTML = `<div class="vres ${ok ? 'good' : 'miss'}"><b>${ok ? '答對了！' : '答錯了，這個字等一下會再出現。'}</b> ${w.uses[0] ? `<p class="vex">${useHtml(w.uses[0])}</p>` : ''}<div class="vmeta">${topicChips(w)}</div></div><div class="vact"><button type="button" class="vbtn ok" id="qnext">下一題 →</button></div>`;
      document.getElementById('qnext').onclick = next;
      document.getElementById('qnext').focus({preventScroll: true});
    };
    const next = () => { s.i++; draw(); };
    s.keys = e => { if(!s.answered && /^[1-4]$/.test(e.key) && s.opts[+e.key - 1]) pick(s.opts[+e.key - 1]); };
    draw();
  }

  /* ---------- 一輪結束 ---------- */
  function summary(el, s, again){
    const okL = s.kind === 'cards' ? '記得' : '答對', badL = s.kind === 'cards' ? '不熟' : '答錯';
    const ok = [...s.first.values()].filter(Boolean).length, bad = s.first.size - ok;
    // 依下次複習日分組
    const when = {};
    for(const id of s.first.keys()){ const k = whenText(prog(id).due); when[k] = (when[k] || 0) + 1; }
    const order = Object.keys(when).sort((a, b) => {
      const v = k => k === '明天' ? 1 : /天後$/.test(k) ? parseInt(k) : 99;
      return v(a) - v(b) || a.localeCompare(b);
    });
    const left = dueWords().all.length;
    el.innerHTML = `<div class="vsum"><h2>這一輪完成了</h2><div class="vstat"><div><strong>${s.first.size}</strong>個字</div><div><strong>${ok}</strong>第一次就${okL}</div><div><strong>${bad}</strong>${badL}</div></div>
      <p class="vnext">下次複習：${order.map(k => `<span>${esc(k)} <b>${when[k]}</b> 個</span>`).join('')}</p>
      ${left ? `<p class="note">今日複習還有 ${left} 個字。</p>` : scope === 'due' ? '<p class="note">今天的複習都完成了。</p>' : ''}
      <div class="vact">${left ? `<button type="button" class="vbtn ok" id="sdue">繼續今日複習</button>` : ''}<button type="button" class="vbtn" id="sagain">同一個範圍再練一輪</button>${scope.startsWith('t:') ? '<button type="button" class="vbtn" id="stopic">換一個主題</button>' : ''}</div></div>`;
    topicBanner();
    document.getElementById('stopic')?.addEventListener('click', () => { tpQuery = ''; topicPicker(); document.getElementById('vtp').scrollIntoView({block: 'start', behavior: 'smooth'}); });
    if(left) document.getElementById('sdue').onclick = () => { scope = 'due'; store.set(LS_SCOPE, scope); updateCounts(); body(); };
    document.getElementById('sagain').onclick = again;
    s.keys = null;
  }

  document.addEventListener('keydown', e => {
    if(!session?.keys || document.getElementById('view-vocab')?.hidden) return;
    if(e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if(e.target.closest('button, a') && (e.key === ' ' || e.key === 'Enter')) return;
    session.keys(e);
  });

  /* ---------- 備份 ---------- */
  function exportData(){
    const data = {app: 'nicola-review', version: 2, exported: new Date().toISOString(), fav: [...FAV], prog: PROG};
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], {type: 'application/json'}));
    a.download = `nicola-vocab-${today()}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    document.getElementById('vbmsg').textContent = '已下載備份檔。';
  }
  function importData(e){
    const f = e.target.files[0]; if(!f) return;
    const msg = document.getElementById('vbmsg');
    f.text().then(txt => {
      const d = JSON.parse(txt);
      if(!Array.isArray(d.fav) || typeof d.prog !== 'object') throw new Error('格式不符');
      d.fav.forEach(id => typeof id === 'string' && FAV.add(id));
      const okDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined;
      for(const [id, p] of Object.entries(d.prog)){
        if(!p || typeof p !== 'object') continue;
        const mine = PROG[id];
        if(mine && (p.t || 0) <= (mine.t || 0)) continue;   // 保留比較新的紀錄
        const box = Number.isInteger(p.box) ? Math.max(0, Math.min(MAX_BOX, p.box)) : undefined;
        PROG[id] = {ok: +p.ok || 0, bad: +p.bad || 0, last: p.last === 'ok' ? 'ok' : p.last === 'bad' ? 'bad' : undefined, t: +p.t || 0, box, due: okDate(p.due), f: okDate(p.f)};
        prog(id);   // 舊版備份沒有 box/due，在這裡換算
      }
      saveFav(); saveProg();
      renderVocab(cur.mode);
      document.querySelector('.vbackup').open = true;
      document.getElementById('vbmsg').textContent = `已匯入：收藏 ${d.fav.length} 個字，練習紀錄 ${Object.keys(d.prog).length} 筆。`;
    }).catch(err => { msg.textContent = '沒辦法讀取這個檔案：' + err.message; });
    e.target.value = '';
  }
})();
