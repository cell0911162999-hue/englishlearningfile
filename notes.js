/* 我的筆記：每個主題一份筆記，存在這個瀏覽器的 localStorage。
   網站是靜態網頁，沒辦法直接寫進 Heptabase。要同步時，按「複製給 Claude 同步」，
   把內容貼給 Claude，Claude 會用 Heptabase 連線寫進對應的主題卡（卡片最後的「我的筆記（複習本）」段落）。
   同步完成後按「標記為已同步」。
   這個檔案在主程式之前載入，用到的 esc、fmt、md、D 等工具在呼叫時才取用。 */
(function(){
  const LS = 'nicola-notes';
  const store = {
    get(){ try { const v = JSON.parse(localStorage.getItem(LS)); return v && typeof v === 'object' ? v : {}; } catch(e){ return {}; } },
    set(v){ try { localStorage.setItem(LS, JSON.stringify(v)); return true; } catch(e){ return false; } },
  };
  let N = store.get();   // {key: {md, t, synced}}  t、synced 是時間戳記（毫秒）

  // 筆記內容是使用者自己輸入或匯入的，先把 < 轉掉，避免被當成 HTML 執行
  const mdSafe = s => md(String(s).replace(/</g, '&lt;'));
  const pad = n => String(n).padStart(2, '0');
  const stamp = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const has = k => !!(N[k] && N[k].md && N[k].md.trim());
  const state = k => !has(k) ? 'empty' : !N[k].synced ? 'new' : N[k].t > N[k].synced ? 'changed' : 'synced';
  const stateText = k => ({empty: '還沒有筆記', new: '尚未同步到 Heptabase', changed: '同步後又修改過，需要再同步', synced: '已同步到 Heptabase'})[state(k)];
  const topics = () => window.DATA.topics;
  const topicOf = k => topics().find(t => t.key === k);
  // Heptabase 上對應的主題卡：標題以「Topic」開頭的卡片，沒有的話用第一張卡
  const targetCard = t => t.cards.find(c => /^topic\b/i.test(c.t) && c.id) || null;
  const keysWithNotes = () => topics().filter(t => has(t.key)).map(t => t.key);
  const unsynced = () => keysWithNotes().filter(k => state(k) !== 'synced');

  function save(k, text){
    const prev = N[k] || {};
    if((prev.md || '') === text) return true;
    if(!text.trim() && !prev.synced){ delete N[k]; }
    else N[k] = {...prev, md: text, t: Date.now()};
    return store.set(N);
  }
  function markSynced(keys){
    const now = Date.now();
    keys.forEach(k => { if(has(k)) N[k].synced = Math.max(now, N[k].t || 0); });
    store.set(N);
  }

  /* 給 Claude 的同步文字 */
  function syncText(keys){
    const parts = keys.map(k => {
      const t = topicOf(k); const c = targetCard(t);
      return `## ${t.title}（${t.zh}）\n- key: ${k}\n- 季別: Season ${t.season}（Nicola season_${t.season} 白板）\n- Heptabase 卡片: ${c ? `${c.t} [${c.id}]` : '（沒有對應的主題卡，請找相關卡片或在該季白板新增）'}\n- 最後修改: ${stamp(N[k].t)}\n- 狀態: ${stateText(k)}\n\n<<<筆記開始>>>\n${N[k].md.trim()}\n<<<筆記結束>>>`;
    });
    return `請把以下「Nicola 英文課複習本」的筆記同步到 Heptabase：寫進對應卡片最後的「我的筆記（複習本）」段落，已經有這個段落就整段換成新內容。\n\n共 ${keys.length} 個主題。\n\n` + parts.join('\n\n---\n\n');
  }
  async function copy(text, msgEl, fallbackEl){
    try {
      await navigator.clipboard.writeText(text);
      msgEl.textContent = '已複製。貼到和 Claude 的對話裡，請 Claude 同步到 Heptabase。';
    } catch(e){
      // 沒有剪貼簿權限時（例如直接開檔案），改成顯示文字讓使用者自己複製
      fallbackEl.hidden = false; fallbackEl.value = text; fallbackEl.focus(); fallbackEl.select();
      msgEl.textContent = '瀏覽器不允許自動複製，請把下方選取的文字複製起來。';
    }
  }

  /* ---------- 主題頁的「我的筆記」分頁 ---------- */
  function paneHtml(t){
    const k = t.key, c = targetCard(t), st = state(k);
    return `<div class="nt" data-nk="${k}">
      <div class="nt-bar"><div class="modes nt-mode" role="tablist" aria-label="筆記檢視"><button type="button" class="mode" role="tab" data-nv="edit" aria-selected="true">編輯</button><button type="button" class="mode" role="tab" data-nv="view" aria-selected="false">預覽</button></div>
        <span class="nt-state s-${st}" id="ntstate">${esc(stateText(k))}${has(k) ? ` · 修改於 ${stamp(N[k].t)}` : ''}</span></div>
      <textarea id="nttext" class="nt-text" rows="12" spellcheck="true" placeholder="寫下這個主題的筆記：想法、口說要用的句子、想問 Nicola 的問題……&#10;&#10;可以用 Markdown：# 標題、- 清單、**粗體**。輸入時會自動儲存。">${esc(has(k) ? N[k].md : '')}</textarea>
      <div class="md nt-view" id="ntview" hidden></div>
      <p class="note">同步目標：${c ? `Heptabase 卡片「${esc(c.t)}」最後的「我的筆記（複習本）」段落` : `Nicola season_${t.season} 白板上的相關卡片（這個主題沒有主題卡）`}。筆記先存在這個瀏覽器裡，換裝置前記得先同步或匯出。</p>
      <div class="vbtns"><button type="button" class="vbtn ok" id="ntcopy"${has(k) ? '' : ' disabled'}>複製給 Claude 同步</button><button type="button" class="vbtn" id="ntdone"${st === 'new' || st === 'changed' ? '' : ' disabled'}>標記為已同步</button><a class="vbtn" href="#notes">全部筆記 →</a><span class="vmsg" id="ntmsg" role="status"></span></div>
      <textarea class="nt-fallback" id="ntfb" rows="6" readonly hidden aria-label="要複製的同步文字"></textarea>
    </div>`;
  }
  function bind(box, t){
    const root = box.querySelector('.nt'); if(!root) return;
    const k = t.key;
    const ta = root.querySelector('#nttext'), view = root.querySelector('#ntview'), msg = root.querySelector('#ntmsg');
    const refresh = () => {
      const st = state(k);
      const s = root.querySelector('#ntstate');
      s.className = `nt-state s-${st}`;
      s.textContent = stateText(k) + (has(k) ? ` · 修改於 ${stamp(N[k].t)}` : '');
      root.querySelector('#ntcopy').disabled = !has(k);
      root.querySelector('#ntdone').disabled = !(st === 'new' || st === 'changed');
      const tab = document.querySelector('.ptab[data-p="note"] em'); if(tab) tab.textContent = has(k) ? '✓' : '';
      updateLink();
    };
    let tm;
    ta.oninput = () => { clearTimeout(tm); msg.textContent = '輸入中…'; tm = setTimeout(() => { msg.textContent = save(k, ta.value) ? '已自動儲存' : '儲存失敗：瀏覽器不允許儲存資料'; refresh(); }, 400); };
    ta.onblur = () => { clearTimeout(tm); if(save(k, ta.value)) refresh(); };
    root.querySelectorAll('[data-nv]').forEach(b => b.onclick = () => {
      const v = b.dataset.nv === 'view';
      root.querySelectorAll('[data-nv]').forEach(x => x.setAttribute('aria-selected', x === b));
      if(v){ save(k, ta.value); view.innerHTML = has(k) ? mdSafe(N[k].md) : '<p class="empty">還沒有筆記。</p>'; }
      ta.hidden = v; view.hidden = !v;
    });
    root.querySelector('#ntcopy').onclick = () => { save(k, ta.value); refresh(); copy(syncText([k]), msg, root.querySelector('#ntfb')); };
    root.querySelector('#ntdone').onclick = () => { markSynced([k]); refresh(); msg.textContent = '已標記為同步完成。'; };
  }

  /* ---------- 全部筆記（#notes） ---------- */
  function renderPage(page){
    const keys = keysWithNotes();
    const un = unsynced();
    page.innerHTML = `<header class="hero cc vhero nthero" style="--h:200"><div class="eyebrow">My notes · 存在這個瀏覽器</div><h1 class="t">我的筆記</h1>
      <p class="zhname">在主題頁的「我的筆記」分頁寫筆記。要存回 Heptabase 時，複製給 Claude 同步。</p>
      <div class="facts"><div class="fact"><div class="l">有筆記的主題</div>${keys.length} 個</div><div class="fact"><div class="l">還沒同步</div>${un.length} 個</div></div></header>
      <div class="pane"><div class="vbtns"><button type="button" class="vbtn ok" id="nacopy"${un.length ? '' : ' disabled'}>複製 ${un.length} 份未同步筆記給 Claude</button><button type="button" class="vbtn" id="nadone"${un.length ? '' : ' disabled'}>全部標記為已同步</button><button type="button" class="vbtn" id="naexp"${keys.length ? '' : ' disabled'}>匯出筆記備份</button><label class="vbtn">匯入筆記備份<input type="file" id="naimp" accept="application/json,.json" hidden></label><span class="vmsg" id="namsg" role="status"></span></div>
      <textarea class="nt-fallback" id="nafb" rows="6" readonly hidden aria-label="要複製的同步文字"></textarea>
      ${keys.length ? `<div class="ntlist">${keys.map(k => { const t = topicOf(k); return `<details class="item"><summary><span class="nt-dot s-${state(k)}" aria-hidden="true"></span><span>${esc(t.title)}</span><span class="meta">${esc(stateText(k))} · ${stamp(N[k].t)}</span></summary><div class="md">${mdSafe(N[k].md)}<p><a href="#t-${k}">到主題頁編輯 →</a></p></div></details>`; }).join('')}</div>`
        : '<p class="empty" style="margin-top:16px">還沒有筆記。打開任何一個主題，點「我的筆記」分頁就能開始寫。</p>'}</div>`;
    const msg = page.querySelector('#namsg');
    page.querySelector('#nacopy').onclick = () => copy(syncText(unsynced()), msg, page.querySelector('#nafb'));
    page.querySelector('#nadone').onclick = () => { markSynced(unsynced()); renderPage(page); page.querySelector('#namsg').textContent = '已全部標記為同步完成。'; };
    page.querySelector('#naexp').onclick = () => {
      const data = {app: 'nicola-notes', version: 1, exported: new Date().toISOString(), notes: N};
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], {type: 'application/json'}));
      a.download = `nicola-notes-${stamp(Date.now()).slice(0, 10)}.json`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      msg.textContent = '已下載筆記備份。';
    };
    page.querySelector('#naimp').onchange = e => {
      const f = e.target.files[0]; if(!f) return;
      f.text().then(txt => {
        const d = JSON.parse(txt);
        if(d.app !== 'nicola-notes' || typeof d.notes !== 'object') throw new Error('格式不符');
        let n = 0;
        for(const [k, v] of Object.entries(d.notes)){
          if(!topicOf(k) || !v || typeof v.md !== 'string') continue;
          if(N[k] && (N[k].t || 0) >= (+v.t || 0)) continue;   // 保留比較新的
          N[k] = {md: v.md, t: +v.t || Date.now(), synced: +v.synced || 0}; n++;
        }
        store.set(N); renderPage(page); updateLink();
        page.querySelector('#namsg').textContent = `已匯入 ${n} 份筆記。`;
      }).catch(err => { msg.textContent = '沒辦法讀取這個檔案：' + err.message; });
      e.target.value = '';
    };
  }

  /* 側欄的「我的筆記」連結 */
  const linkHtml = cur => `<button class="ovbtn ntlink" data-notes aria-current="${!!cur}">✎ 我的筆記${keysWithNotes().length ? `<small>${keysWithNotes().length}</small>` : ''}</button>`;
  function updateLink(){ document.querySelectorAll('[data-notes] small').forEach(s => s.textContent = keysWithNotes().length || ''); }
  document.addEventListener('click', e => { if(e.target.closest('[data-notes]')) location.hash = 'notes'; });

  window.Notes = {paneHtml, bind, renderPage, linkHtml, has, text: k => has(k) ? N[k].md : ''};
})();
