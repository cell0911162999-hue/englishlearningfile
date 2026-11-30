/* 單字練習區：單字列表、單字卡、填空、選擇題，以及收藏功能。
   資料來自 data.js 各主題的 vocab.words；同一個字出現在多個主題時合併成一筆。
   收藏與練習紀錄存在這個瀏覽器的 localStorage，可以匯出／匯入 JSON 備份。
   這個檔案在主程式之前載入，用到的 $、esc、fmt、clean、CAT、catsOf、mainCat 等工具在呼叫時才取用。 */
(function(){
  const LS_FAV = 'nicola-fav', LS_PROG = 'nicola-prog', LS_SCOPE = 'nicola-vscope';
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

  /* 合併後的單字清單 */
  let WORDS = null, BYID = null;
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
        if(!e.topics.includes(t)) e.topics.push(t);
      }
    }
    WORDS = [...by.values()];
    BYID = by;
    return WORDS;
  }

  /* 練習紀錄：ok / bad 次數與最後一次結果 */
  function mark(id, ok){
    const p = PROG[id] || {ok: 0, bad: 0};
    ok ? p.ok++ : p.bad++;
    p.last = ok ? 'ok' : 'bad'; p.t = Date.now();
    PROG[id] = p; saveProg();
  }
  const isWeak = id => PROG[id]?.last === 'bad';
  const isNew = id => !PROG[id];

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

  /* 範圍 */
  let scope = store.get(LS_SCOPE, 'all');
  function scopeWords(sc){
    const W = words();
    if(sc === 'fav') return W.filter(w => FAV.has(w.id));
    if(sc === 'weak') return W.filter(w => isWeak(w.id));
    if(sc === 'new') return W.filter(w => isNew(w.id));
    if(sc.startsWith('c:')) return W.filter(w => w.topics.some(t => mainCat(t) === sc.slice(2)));
    if(sc.startsWith('s:')) return W.filter(w => w.topics.some(t => String(t.season) === sc.slice(2)));
    if(sc.startsWith('t:')) return W.filter(w => w.topics.some(t => t.key === sc.slice(2)));
    return W;
  }
  function scopeOptions(){
    const D = window.DATA, W = words();
    const n = sc => scopeWords(sc).length;
    const opt = (v, label) => `<option value="${esc(v)}"${v === scope ? ' selected' : ''}>${esc(label)}（${n(v)}）</option>`;
    let h = opt('all', '全部單字') + opt('fav', '★ 我的收藏') + opt('weak', '不熟的字') + opt('new', '還沒練習過的字');
    if(window.CATS?.cats?.length) h += `<optgroup label="依主題分類">${CATS.cats.map(([id, name]) => opt('c:'+id, name)).join('')}</optgroup>`;
    h += `<optgroup label="依季別">${Object.keys(D.seasons).map(s => opt('s:'+s, D.seasons[s][0])).join('')}</optgroup>`;
    if(scope.startsWith('t:')){
      const t = D.topics.find(x => x.key === scope.slice(2));
      if(t) h += `<optgroup label="單一主題">${opt(scope, t.title)}</optgroup>`;
    }
    return h;
  }

  const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const topicChips = w => w.topics.map(t => `<a class="vtopic sc s${t.season}" href="#t-${t.key}"><b>S${t.season}</b> ${esc(t.title)}${t.dates[0] ? ` · ${fmt(t.dates[0])}` : ''}</a>`).join('');
  const useHtml = u => `${u.part ? '<span class="part">相近</span>' : ''}${esc(u.s.slice(0, u.i))}<mark>${esc(u.s.slice(u.i, u.j))}</mark>${esc(u.s.slice(u.j))} <span class="src">· ${esc(clean(u.src))}</span>`;
  const dictLink = w => `<a class="dict" href="https://dictionary.cambridge.org/dictionary/english-chinese-traditional/${encodeURIComponent(w.w.toLowerCase().replace(/\s+/g, '-'))}" target="_blank" rel="noopener">查 Cambridge 字典 ↗</a>`;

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
    const W = words();
    el.innerHTML = `<div class="fact"><div class="l">單字</div>${W.length} 個</div><div class="fact"><div class="l">收藏</div>★ ${W.filter(w => FAV.has(w.id)).length} 個</div><div class="fact"><div class="l">不熟</div>${W.filter(w => isWeak(w.id)).length} 個</div><div class="fact"><div class="l">練習過</div>${W.filter(w => !isNew(w.id)).length} 個</div>`;
    const sel = document.getElementById('vscope'); if(sel) sel.innerHTML = scopeOptions();
  }

  window.renderVocab = function(mode, sc){
    if(!MODES.some(m => m.id === mode)) mode = 'list';
    if(sc){ scope = sc; store.set(LS_SCOPE, scope); }
    cur = {mode};
    const root = document.getElementById('vocab');
    root.innerHTML = `<header class="hero cc vhero" style="--h:45"><div class="eyebrow">Vocabulary practice · 課堂與 Heptabase 單字卡</div><h1 class="t">單字練習</h1>
      <p class="zhname">從 78 個主題整理出的單字。用單字卡、填空和選擇題練習，把想記住的字加入收藏。</p>
      <div class="facts" id="vcounts"></div></header>
      <div class="vbar">
        <div class="ptabs" role="tablist">${MODES.map(m => `<button class="ptab" style="--k:${m.k}" role="tab" data-vm="${m.id}" aria-selected="${m.id === mode}"><i></i>${m.label}</button>`).join('')}</div>
        <label class="vscope">練習範圍 <select id="vscope"></select></label>
      </div>
      <div class="pane" id="vbody"></div>
      <details class="item vbackup"><summary>備份收藏與練習紀錄</summary><div class="md">
        <p>收藏和練習紀錄只存在這個瀏覽器裡。換電腦、換瀏覽器或清除網站資料前，先匯出備份；到新的地方再匯入。</p>
        <p class="vbtns"><button type="button" class="vbtn" id="vexport">匯出備份檔</button> <label class="vbtn">匯入備份檔<input type="file" id="vimport" accept="application/json,.json" hidden></label> <span id="vbmsg" class="vmsg" role="status"></span></p>
      </div></details>`;
    updateCounts();
    root.querySelectorAll('[data-vm]').forEach(b => b.onclick = () => { location.hash = 'vocab-' + b.dataset.vm; });
    document.getElementById('vscope').onchange = e => { scope = e.target.value; store.set(LS_SCOPE, scope); body(); };
    document.getElementById('vexport').onclick = exportData;
    document.getElementById('vimport').onchange = importData;
    body();
  };

  function body(){
    session = null;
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
      document.getElementById('vlist').innerHTML = list.length ? `<div class="vl">${list.map(w => {
        const p = PROG[w.id];
        return `<div class="vw${w.uses.length ? ' used' : ''}"><div class="vwh"><span class="ww">${esc(w.w)}</span>${vocabStar(w.w)}</div>
          ${w.g ? `<span class="wg">${esc(w.g)}</span>` : ''}
          ${w.uses[0] ? `<p class="vex">${useHtml(w.uses[0])}</p>` : ''}
          <div class="vmeta">${topicChips(w)}${p ? `<span class="vp ${p.last}">${p.last === 'ok' ? '記得' : '不熟'} · 練 ${p.ok + p.bad} 次</span>` : ''}</div></div>`;
      }).join('')}</div>` : emptyMsg();
    };
    let t; document.getElementById('vq').oninput = e => { clearTimeout(t); t = setTimeout(() => { q = e.target.value; draw(); }, 150); };
    document.getElementById('vuse').onchange = e => { onlyUse = e.target.checked; draw(); };
    draw();
  }
  function emptyMsg(){
    if(scope === 'fav') return `<p class="empty">還沒有收藏的單字。在單字旁按 ☆ 就能加入收藏。</p>`;
    if(scope === 'weak') return `<p class="empty">目前沒有標記為不熟的字。練習時答錯或按「不熟」的字會出現在這裡。</p>`;
    return `<p class="empty">這個範圍沒有可以練習的單字。</p>`;
  }

  /* ---------- 單字卡 ---------- */
  function cardsView(el, deck){
    deck = deck || shuffle(scopeWords(scope));
    if(!deck.length){ el.innerHTML = emptyMsg(); return; }
    session = {kind: 'cards', deck, i: 0, flipped: false, ok: 0, bad: 0, done: new Set()};
    const draw = () => {
      const s = session;
      if(s.i >= s.deck.length) return summary(el, s, () => cardsView(el), () => cardsView(el, shuffle(s.deck.filter(w => isWeak(w.id)))));
      const w = s.deck[s.i];
      el.innerHTML = `<div class="vprog"><span>第 ${s.i + 1} / ${s.deck.length} 張</span><span>記得 ${s.ok} · 不熟 ${s.bad}</span></div>
        <div class="fcwrap"><div class="fc${s.flipped ? ' flipped' : ''}" id="fc" role="button" tabindex="0" aria-label="翻面">
          <div class="fcf"><div class="fcw">${esc(w.w)}</div><p class="fch">點卡片或按空白鍵翻面</p></div>
          ${s.flipped ? `<div class="fcb"><div class="fcw sm">${esc(w.w)}</div>
            <p class="fcg">${w.g ? esc(w.g) : '<span class="muted">這個字沒有中文解釋，可以查字典或看例句。</span>'}</p>
            ${w.uses.slice(0, 2).map(u => `<p class="vex">${useHtml(u)}</p>`).join('')}
            <div class="vmeta">${topicChips(w)}</div>${dictLink(w)}</div>` : ''}
        </div>${vocabStar(w.w, ' big')}</div>
        <div class="vact"><button type="button" class="vbtn" id="fprev"${s.i ? '' : ' disabled'}>← 上一張</button>
          <button type="button" class="vbtn bad" id="fbad">不熟 <kbd>1</kbd></button>
          <button type="button" class="vbtn ok" id="fok">記得 <kbd>2</kbd></button></div>`;
      const fc = document.getElementById('fc');
      fc.onclick = flip;
      fc.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); flip(); } };
      document.getElementById('fprev').onclick = prev;
      document.getElementById('fbad').onclick = () => rate(false);
      document.getElementById('fok').onclick = () => rate(true);
    };
    const flip = () => { session.flipped = !session.flipped; draw(); document.getElementById('fc')?.focus(); };
    const prev = () => { if(session.i){ session.i--; session.flipped = false; draw(); } };
    const rate = ok => {
      const w = session.deck[session.i];
      if(!session.done.has(w.id)){ ok ? session.ok++ : session.bad++; session.done.add(w.id); }
      mark(w.id, ok); updateCounts();
      session.i++; session.flipped = false; draw();
    };
    session.keys = e => {
      if(e.key === ' '){ e.preventDefault(); flip(); }
      else if(e.key === 'ArrowLeft') prev();
      else if(e.key === '1') rate(false);
      else if(e.key === '2' || e.key === 'ArrowRight') rate(true);
    };
    draw();
  }

  /* ---------- 填空 ---------- */
  function clozeView(el, deck){
    const pool = scopeWords(scope).filter(w => w.uses.length);
    deck = deck || shuffle(pool);
    if(!deck.length){ el.innerHTML = scopeWords(scope).length ? `<p class="empty">這個範圍的單字都沒有例句，沒辦法做填空。換個範圍，或改用單字卡、選擇題。</p>` : emptyMsg(); return; }
    session = {kind: 'cloze', deck, i: 0, ok: 0, bad: 0};
    const draw = () => {
      const s = session;
      if(s.i >= s.deck.length) return summary(el, s, () => clozeView(el), () => clozeView(el, shuffle(s.deck.filter(w => isWeak(w.id)))));
      const w = s.deck[s.i];
      const u = w.uses[Math.floor(Math.random() * w.uses.length)];
      const ans = u.s.slice(u.i, u.j);
      s.u = u; s.ans = ans; s.answered = false; s.hint = 0;
      el.innerHTML = `<div class="vprog"><span>第 ${s.i + 1} / ${s.deck.length} 題</span><span>答對 ${s.ok} · 答錯 ${s.bad}</span></div>
        <p class="clz">${esc(u.s.slice(0, u.i))}<span class="blank" id="cblank">${'_'.repeat(Math.max(4, Math.min(ans.length, 14)))}</span>${esc(u.s.slice(u.j))}</p>
        <p class="src">出處：${esc(clean(u.src))}</p>
        <div class="vhint" id="chint"></div>
        <form class="vform" id="cform" autocomplete="off"><input id="cin" class="search" type="text" placeholder="填入空格的字" aria-label="答案" autocapitalize="off" spellcheck="false"><button class="vbtn ok" type="submit">檢查</button></form>
        <div class="vact"><button type="button" class="vbtn" id="chbtn">給我提示</button><button type="button" class="vbtn" id="cskip">看答案</button></div>
        <div id="cres" role="status"></div>`;
      const input = document.getElementById('cin'); input.focus();
      document.getElementById('cform').onsubmit = e => { e.preventDefault(); if(s.answered) return next(); check(input.value); };
      document.getElementById('chbtn').onclick = () => {
        s.hint++;
        const h = [];
        h.push(`開頭是 <b>${esc(ans.slice(0, 1))}</b>，共 ${ans.length} 個字元`);
        if(s.hint > 1) h.push(w.g ? `中文：${esc(w.g)}` : `原形：${esc(w.w)}`);
        document.getElementById('chint').innerHTML = h.map(x => `<span>${x}</span>`).join('');
      };
      document.getElementById('cskip').onclick = () => check(null);
    };
    const check = val => {
      const s = session; if(s.answered) return;
      const w = s.deck[s.i];
      const ok = val != null && [norm(s.ans), w.id].includes(norm(val));
      s.answered = true; ok ? s.ok++ : s.bad++;
      mark(w.id, ok); updateCounts();
      document.getElementById('cblank').outerHTML = `<mark class="${ok ? 'good' : 'miss'}">${esc(s.ans)}</mark>`;
      document.getElementById('cres').innerHTML = `<div class="vres ${ok ? 'good' : 'miss'}"><b>${ok ? '答對了！' : val == null ? '答案是：' : '再想想，答案是：'}</b> <span class="ww">${esc(w.w)}</span>${vocabStar(w.w)}${w.g ? ` <span class="wg">${esc(w.g)}</span>` : ''}<div class="vmeta">${topicChips(w)}</div></div><div class="vact"><button type="button" class="vbtn ok" id="cnext">下一題 →</button></div>`;
      document.getElementById('cnext').onclick = next;
      document.getElementById('cnext').focus();
    };
    const next = () => { session.i++; draw(); };
    session.keys = null;
    draw();
  }

  /* ---------- 選擇題（看英文選中文） ---------- */
  function quizView(el, deck){
    const all = words().filter(w => w.g);
    const pool = scopeWords(scope).filter(w => w.g);
    deck = deck || shuffle(pool);
    if(!deck.length){ el.innerHTML = scopeWords(scope).length ? `<p class="empty">這個範圍的單字都沒有中文解釋，沒辦法出選擇題。換個範圍，或改用單字卡、填空。</p>` : emptyMsg(); return; }
    session = {kind: 'quiz', deck, i: 0, ok: 0, bad: 0};
    const draw = () => {
      const s = session;
      if(s.i >= s.deck.length) return summary(el, s, () => quizView(el), () => quizView(el, shuffle(s.deck.filter(w => isWeak(w.id)))));
      const w = s.deck[s.i];
      const wrong = shuffle(all.filter(x => x.id !== w.id && x.g !== w.g)).slice(0, 3);
      const opts = shuffle([w, ...wrong]);
      s.answered = false;
      el.innerHTML = `<div class="vprog"><span>第 ${s.i + 1} / ${s.deck.length} 題</span><span>答對 ${s.ok} · 答錯 ${s.bad}</span></div>
        <div class="qw"><span class="fcw">${esc(w.w)}</span>${vocabStar(w.w, ' big')}</div>
        <p class="note">選出正確的意思（可以按 1–4）</p>
        <div class="qopts">${opts.map((o, n) => `<button type="button" class="qopt" data-id="${esc(o.id)}"><kbd>${n + 1}</kbd>${esc(o.g)}</button>`).join('')}</div>
        <div id="qres" role="status"></div>`;
      el.querySelectorAll('.qopt').forEach(b => b.onclick = () => pick(b));
      s.opts = [...el.querySelectorAll('.qopt')];
    };
    const pick = b => {
      const s = session; if(s.answered) return;
      const w = s.deck[s.i]; const ok = b.dataset.id === w.id;
      s.answered = true; ok ? s.ok++ : s.bad++;
      mark(w.id, ok); updateCounts();
      s.opts.forEach(o => { o.disabled = true; if(o.dataset.id === w.id) o.classList.add('good'); });
      if(!ok) b.classList.add('miss');
      document.getElementById('qres').innerHTML = `<div class="vres ${ok ? 'good' : 'miss'}"><b>${ok ? '答對了！' : '答錯了。'}</b> ${w.uses[0] ? `<p class="vex">${useHtml(w.uses[0])}</p>` : ''}<div class="vmeta">${topicChips(w)}</div></div><div class="vact"><button type="button" class="vbtn ok" id="qnext">下一題 →</button></div>`;
      document.getElementById('qnext').onclick = next;
      document.getElementById('qnext').focus();
    };
    const next = () => { session.i++; draw(); };
    session.keys = e => {
      const s = session;
      if(!s.answered && /^[1-4]$/.test(e.key) && s.opts[+e.key - 1]) pick(s.opts[+e.key - 1]);
    };
    draw();
  }

  function summary(el, s, again, weak){
    const weakN = s.deck.filter(w => isWeak(w.id)).length;
    const okL = s.kind === 'cards' ? '記得' : '答對', badL = s.kind === 'cards' ? '不熟' : '答錯';
    el.innerHTML = `<div class="vsum"><h2>這一輪完成了</h2><div class="vstat"><div><strong>${s.deck.length}</strong>個字</div><div><strong>${s.ok}</strong>${okL}</div><div><strong>${s.bad}</strong>${badL}</div></div>
      <div class="vact"><button type="button" class="vbtn ok" id="sagain">重新洗牌再練一輪</button>${weakN ? `<button type="button" class="vbtn bad" id="sweak">只練這輪不熟的 ${weakN} 個</button>` : ''}</div></div>`;
    document.getElementById('sagain').onclick = again;
    if(weakN) document.getElementById('sweak').onclick = weak;
    session.keys = null;
  }

  document.addEventListener('keydown', e => {
    if(!session?.keys || document.getElementById('view-vocab')?.hidden) return;
    if(e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if(e.target.closest('button') && (e.key === ' ' || e.key === 'Enter') && !e.target.closest('#fc')) return;
    session.keys(e);
  });

  /* ---------- 備份 ---------- */
  function exportData(){
    const data = {app: 'nicola-review', version: 1, exported: new Date().toISOString(), fav: [...FAV], prog: PROG};
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], {type: 'application/json'}));
    a.download = `nicola-vocab-${new Date().toISOString().slice(0, 10)}.json`;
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
      for(const [id, p] of Object.entries(d.prog)){
        if(!p || typeof p !== 'object') continue;
        const mine = PROG[id];
        if(!mine || (p.t || 0) > (mine.t || 0)) PROG[id] = {ok: +p.ok || 0, bad: +p.bad || 0, last: p.last === 'ok' ? 'ok' : p.last === 'bad' ? 'bad' : undefined, t: +p.t || 0};
      }
      saveFav(); saveProg();
      renderVocab(cur.mode);
      document.querySelector('.vbackup').open = true;
      document.getElementById('vbmsg').textContent = `已匯入：收藏 ${d.fav.length} 個字，練習紀錄 ${Object.keys(d.prog).length} 筆。`;
    }).catch(err => { msg.textContent = '沒辦法讀取這個檔案：' + err.message; });
    e.target.value = '';
  }
})();
