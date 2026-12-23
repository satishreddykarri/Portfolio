// Extra project detail, taken from the three project repositories
[{ ask: 'Shorten a link yourself', nums: [['5', 'ways to make a code'], ['10', 'API endpoints'], ['12', 'Go tests']], facts: [
  ['Pick how the code is made', 'Base 62, SHA-256, random, UUID, or an alias you type yourself.'],
  ['Clicks never block visitors', 'Each visit is logged with time, browser and referrer. If logging fails, the redirect still happens.'],
  ['Links can expire', 'After its expiry time, a link answers 410 Gone and redirects nobody.'],
  ['Your links stay yours', 'Sign-in uses a JWT in an HttpOnly cookie, and you can only open or delete links you made.']] },
{ ask: 'Tell the tree what to do', nums: [['4', 'agents in LangGraph'], ['3', 'traversals'], ['27', 'unit tests']], facts: [
  ['Answers are calculated', 'Height, leaves and traversals come from Python functions, not from the language model’s guess.'],
  ['Bad changes are refused', 'Duplicate values, missing parents and occupied sides return a clear error, and the tree stays as it was.'],
  ['Pick up where you left off', 'Every tree is saved to PostgreSQL as JSON, together with its chat history.'],
  ['One agent, one job', 'The supervisor only decides who should answer. Operation, query and explainer agents do the rest.']] },
{ ask: 'Run the crossing yourself', nums: [['4', 'lanes on video'], ['15–90', 'seconds of green'], ['60', 'seconds for an ambulance']], facts: [
  ['It samples the video', 'Every 20th frame goes to YOLOv8, which counts cars, motorcycles, buses and trucks.'],
  ['A model sets the time', 'It looks at all four lanes, the hour and rush hour, then scales by how busy each lane is.'],
  ['Ambulances come first', 'A second YOLOv8 model looks for emergency vehicles and gives their lane 60 seconds.'],
  ['It keeps working', 'If a trained model is missing, simple rules and a formula take over.']] }
].forEach((x, i) => Object.assign(P[i], x));
H.nums = p => `<dl class="nums">${p.nums.map(n => `<div><dt>${n[0]}</dt><dd>${n[1]}</dd></div>`).join('')}</dl>`;
H.why = p => `<ul class="why">${p.facts.map(f => `<li><h3>${f[0]}</h3><p>${f[1]}</p></li>`).join('')}</ul>`;
H.demo = i => `<div class="demo" data-demo="${i}">${[
  `<form class="ask" data-short novalidate><label>Long link<input name="url" inputmode="url" autocapitalize="off" spellcheck="false" autocomplete="off" value="https://www.example.com/blog/2026/how-url-shorteners-work"></label><button>Shorten</button></form><div class="pair"><label>Code format<select name="alg"><option value="base62">Base62</option><option value="hash">Hash</option><option value="random">Random</option><option value="uuid">UUID</option><option value="custom">Custom alias</option></select></label><label>Expires<select name="exp"><option value="0">Never</option><option value="10">In 10 seconds</option><option value="86400">In 1 day</option></select></label></div><label class="alias" hidden>Custom alias<input name="alias" autocapitalize="off" spellcheck="false" autocomplete="off" maxlength="40" value="my-link"></label><p class="res" role="status"></p><p class="how"></p><div class="chips"><button type="button" data-do="visit">Open the short link</button></div><p class="note">A preview of how the app works. Nothing is saved, and the link isn’t live.</p>`,
  `<form class="ask" data-tree><label>Your command<input name="cmd" value="Insert 40 right of 37" autocomplete="off"></label><button>Run</button></form><div class="chips">${['Inorder traversal', 'List the leaf nodes', 'What is the height?', 'Delete 28', 'Start again'].map(c => `<button type="button" data-say="${c}">${c}</button>`).join('')}</div><ol class="route"><li>Supervisor</li><li>Operation</li><li>Query</li><li>Explainer</li></ol><p class="res" role="status"></p><p class="note">This demo follows fixed rules. The real app reads your words with Llama 3.3.</p>`,
  `<div class="lanes">${['North', 'South', 'East', 'West'].map((n, k) => `<div data-l="${k}"><b>${n}</b><button type="button" data-n="-5" aria-label="Fewer vehicles, ${n}">−</button><output>0</output><button type="button" data-n="5" aria-label="More vehicles, ${n}">+</button><span></span></div>`).join('')}</div><div class="chips"><button type="button" data-do="amb">Send an ambulance</button></div><p class="res"></p><p class="note">Each car stands for 5 vehicles. This uses the app’s backup formula: 15 seconds plus 2 per vehicle, up to 90.</p>`][i]}</div>`;

// Controls. `scene` may be null when 3D is unavailable: everything still answers in text.
window.wire = (el, scene) => {
  const i = +el.dataset.demo, $ = s => el.querySelector(s), res = $('.res');
  if (i === 0) {
    const AB = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', f = $('form'), url = $('[name=url]'), alg = $('[name=alg]'), exp = $('[name=exp]'), al = $('[name=alias]'), how = $('.how'), vis = $('[data-do=visit]'), used = new Set; let id = 1206, cur = null;
    const bad = m => { res.textContent = m; how.textContent = ''; vis.disabled = true; cur = null; }, rnd = n => { let s = ''; while (s.length < n) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) s += AB[b % 62]; } return s; }, b62 = n => { let s = ''; while (n) { s = AB[n % 62] + s; n = Math.floor(n / 62); } return s; };
    const go = async () => {
      const long = url.value.trim(); let u; try { u = new URL(long); } catch {} if (!long) return bad('Enter the URL you want to shorten.'); if (!u || !/^https?:$/.test(u.protocol) || !u.hostname) return bad('Enter a full link that starts with http:// or https://.');
      const a = alg.value; let code, say;
      if (a === 'base62') { id++; code = b62(id); say = `Saved as link number ${id.toLocaleString('en-IN')}. In base 62, that number is written ${code}.`; }
      else if (a === 'hash') { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(long)); code = [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); say = 'SHA-256 of the link. The same link always gives the same code.'; }
      else if (a === 'random') { code = rnd(8); say = 'Eight random characters. If a code is taken, the app tries again, up to five times.'; }
      else if (a === 'uuid') { const r = crypto.getRandomValues(new Uint8Array(16)); r[6] = r[6] & 15 | 64; r[8] = r[8] & 63 | 128; code = [...r].map(x => x.toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-'); say = 'A new UUID for every link.'; }
      else { code = al.value.trim(); if (!code) return bad('Enter a custom alias.'); if (code.length < 3) return bad('Custom alias must be at least 3 characters.'); if (code.length > 30) return bad('Custom alias must not exceed 30 characters.'); if (!/^[a-zA-Z0-9_-]+$/.test(code)) return bad('Use only letters, numbers, hyphens, and underscores.'); say = 'Your own words, 3 to 30 characters.'; }
      if (used.has(code)) return bad(`The code already exists, so the app refuses it.`); used.add(code);
      cur = { code, u, until: +exp.value ? Date.now() + exp.value * 1000 : 0, n: 0 }; vis.disabled = false; res.innerHTML = `<b class="${code.length > 12 ? 'lg' : ''}">/${code}</b>`; how.textContent = `${long.length} characters became ${code.length}. ${say}`; scene && scene.set(code, long.replace(/^https?:\/\/(www\.)?/, ''));
    };
    const redo = () => { if (cur) used.delete(cur.code); go(); }; alg.onchange = () => { $('.alias').hidden = alg.value !== 'custom'; redo(); }; exp.onchange = redo; f.onsubmit = e => { e.preventDefault(); go(); }; al.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; 
    vis.onclick = () => { if (!cur) return; if (cur.until && Date.now() > cur.until) { how.textContent = '410 Gone: this short link has expired, so nobody is redirected.'; scene && scene.hit && scene.hit(false); return; } cur.n++; how.textContent = `302 redirect to ${cur.u.hostname}. ${cur.n} ${cur.n > 1 ? 'clicks' : 'click'} recorded.`; scene && scene.hit && scene.hit(true); }; go();
  } else if (i === 1) {
    const mk = () => { const n = v => ({ v }), r = n(50); r.l = n(28); r.r = n(74); r.l.l = n(15); r.l.r = n(37); r.r.l = n(62); r.r.r = n(88); return r; };
    let root = mk(), tm = [];
    const all = (n, o, a = []) => { if (n) { if (o === 'pre') a.push(n.v); all(n.l, o, a); if (o === 'in') a.push(n.v); all(n.r, o, a); if (o === 'post') a.push(n.v); } return a; };
    const find = (v, n = root, p, d = 0) => !n ? null : n.v === v ? { n, p, d } : find(v, n.l || null, n, d + 1) || find(v, n.r || null, n, d + 1), ht = n => n ? 1 + Math.max(ht(n.l), ht(n.r)) : 0, leaves = n => !n ? [] : !n.l && !n.r ? [n.v] : [...leaves(n.l), ...leaves(n.r)];
    const run = t => {
      const m = t.toLowerCase(), k = (m.match(/\d+/g) || []).map(Number); let who = 2, seq = [], say;
      const pathTo = v => { const p = []; let n = root; const w = x => { if (!x) return false; p.push(x.v); if (x.v === v || w(x.l) || w(x.r)) return true; p.pop(); return false; }; w(n); return p; };
      if (/start again|reset/.test(m)) { who = 1; root = mk(); say = 'Back to the first tree, with 7 nodes.'; seq = [50]; }
      else if (/insert|add/.test(m)) { who = 1; const [v, pv] = k, side = /left/.test(m) ? 'l' : /right/.test(m) ? 'r' : 0; const f = pv === undefined ? null : find(pv);
        if (v === undefined || pv === undefined || !side) say = 'Say which value, which side and which parent. For example: insert 40 right of 37.'; else if (v > 999) say = 'Keep values under 1000 so they fit on a node.'; else if (root && find(v)) say = `Node ${v} already exists, so nothing changed.`; else if (!f) say = `There is no node ${pv}, so nothing changed.`; else if (f.n[side]) say = `Node ${pv} already has a ${side === 'l' ? 'left' : 'right'} child, so nothing changed.`; else if (f.d > 2) say = 'This demo stops at four levels. Try a parent higher up.'; else { f.n[side] = { v }; say = `Added ${v} as the ${side === 'l' ? 'left' : 'right'} child of ${pv}.`; seq = pathTo(v); } }
      else if (/delete|remove/.test(m)) { who = 1; const f = k.length ? find(k[0]) : null; if (!f) say = k.length ? `There is no node ${k[0]}, so nothing changed.` : 'Say which node to delete. For example: delete 28.'; else if (!f.p) say = 'That would remove the whole tree. Use “Start again” instead.'; else { const c = all(f.n, 'pre').length - 1; f.p[f.p.l === f.n ? 'l' : 'r'] = null; say = `Deleted ${k[0]}${c ? ` and the ${c} ${c > 1 ? 'nodes' : 'node'} below it` : ''}.`; seq = [f.p.v]; } }
      else if (/pre-?\s?order/.test(m)) { seq = all(root, 'pre'); say = 'Preorder: ' + seq.join(', '); } else if (/post-?\s?order/.test(m)) { seq = all(root, 'post'); say = 'Postorder: ' + seq.join(', '); } else if (/in-?\s?order|traversal/.test(m)) { seq = all(root, 'in'); say = 'Inorder: ' + seq.join(', '); }
      else if (/height|depth/.test(m)) { const h = ht(root); let n = root; while (n) { seq.push(n.v); n = ht(n.l) >= ht(n.r) ? n.l : n.r; } say = `The tree is ${h} levels high.`; } else if (/leaf|leaves/.test(m)) { seq = leaves(root); say = 'Leaf nodes: ' + seq.join(', '); } else if (/how many|count|number/.test(m)) { seq = all(root, 'pre'); say = `There are ${seq.length} nodes.`; }
      else { who = 0; say = 'I can insert, delete, traverse, count, and find the height or leaves.'; }
      const li = [...el.querySelectorAll('.route li')], stops = who ? [0, who, 3] : [0, 3]; tm.forEach(clearTimeout); tm = []; li.forEach(x => x.className = ''); res.textContent = 'Reading your command…';
      stops.forEach((s, j) => tm.push(setTimeout(() => { li[s].className = 'on'; if (j === stops.length - 1) res.textContent = say; if (j === stops.length - 2) scene && scene.set(root, seq); }, j * 420)));
    };
    scene && scene.set(root, []); res.textContent = 'Press Run to add node 40.';
    $('form').onsubmit = e => { e.preventDefault(); run($('input').value); }; el.onclick = e => { const s = e.target.dataset.say; if (s) { $('input').value = s; run(s); } };
  } else {
    const n = [10, 25, 15, 35], names = ['North', 'South', 'East', 'West']; let amb = -1; const time = k => amb === k ? 60 : Math.min(90, 15 + 2 * n[k]);
    const go = () => { el.querySelectorAll('.lanes>div').forEach((r, k) => { r.querySelector('output').textContent = n[k]; r.querySelector('span').textContent = time(k) + ' s'; r.classList.toggle('sos', amb === k); }); scene && scene.set(n, n.map((_, k) => time(k)), amb); if (!scene) say(); };
    const say = () => { res.textContent = `Full cycle: ${n.reduce((a, _, k) => a + time(k), 12)} seconds`; };
    el.onclick = e => { const b = e.target, r = b.closest('[data-l]'); if (b.dataset.n && r) { const k = +r.dataset.l; n[k] = Math.max(0, Math.min(40, n[k] + +b.dataset.n)); go(); } if (b.dataset.do) { const now = scene ? scene.lane : 0; amb = (now + 1 + Math.floor(Math.random() * 3)) % 4; if (!n[amb]) n[amb] = 5; go(); } };
    if (scene) { scene.done = () => { amb = -1; go(); }; let last = ''; setInterval(() => { const t = scene.mode === 'g' ? `${names[scene.lane]}${amb === scene.lane ? ' ambulance' : ''}: green for ${Math.ceil(scene.left)} s` : 'Changing the signal…'; if (t !== last) { res.textContent = last = t; el.querySelectorAll('.lanes>div').forEach((r, k) => r.classList.toggle('on', scene.mode === 'g' && k === scene.lane)); } }, 200); }
    go();
  }
};
