{
const $ = id => document.getElementById(id);
const press = (group, on) => group.forEach(b => b.setAttribute('aria-pressed', b === on));

/* ---------- 1. Payment check. All details are invented. ---------- */
const FIELDS = ['Beneficiary', 'IBAN', 'Amount', 'Currency', 'Invoice'];
const ROUNDS = [
  { inv: ['Alder & Finch Notaries', 'LU00 9990 4417 2083 5561', '18,450.00', 'EUR', 'AF-2207'], ins: ['Alder & Finch Notaries', 'LU00 9990 4417 2083 5561', '18,540.00', 'EUR', 'AF-2207'], bad: 2, why: 'Two digits are swapped: 18,540 instead of 18,450. The payment would be €90 too high, and the books would no longer match the bank.' },
  { inv: ['Moselle Property Care', 'LU00 9990 7730 1846 2295', '6,120.00', 'EUR', 'MPC-0981'], ins: ['Moselle Property Care', 'LU00 9990 7730 1864 2295', '6,120.00', 'EUR', 'MPC-0981'], bad: 1, why: 'The IBAN reads 1864 instead of 1846. A small slip like this can send the money to a stranger or bounce it back days late.' },
  { inv: ['Tern Valuation Ltd', 'GB00 TERN 0099 1240 5583 07', '9,800.00', 'GBP', 'TV-311'], ins: ['Tern Valuation Ltd', 'GB00 TERN 0099 1240 5583 07', '9,800.00', 'GBP', 'TV-311'], bad: -1, why: 'Everything matches, so it goes. Good controls also let correct payments through on time, because late ones cost fees.' },
  { inv: ['Kestrel Audit', 'CH00 0099 9207 3314 8062 1', '22,300.00', 'CHF', 'KA-5540'], ins: ['Kestrel Audit', 'CH00 0099 9207 3314 8062 1', '22,300.00', 'EUR', 'KA-5540'], bad: 3, why: 'The invoice is in Swiss francs, but the instruction says euros. The number looks right, which is why this one is easy to miss.' },
  { inv: ['Birchwood Advisory', 'LU00 9990 2258 6107 4430 (on file since 2023)', '14,075.00', 'EUR', 'BA-118'], ins: ['Birchwood Advisory', 'LT00 7770 9013 5526 8841 (new, sent by email)', '14,075.00', 'EUR', 'BA-118'], bad: 1, why: "The bank details changed by email. That's a classic fraud pattern, so you stop and call the supplier on a number you already have. That is a callback control." }
];
let round = 0, results = [];
const verdict = $('verdict');
const line = (tag, a, b, k, v) => { const r = document.createElement(tag), x = document.createElement(a), y = document.createElement(b); r.className = 'row'; x.textContent = k; y.textContent = v; r.append(x, y); return r; };
const dots = () => $('dots').replaceChildren(...ROUNDS.map((_, i) => { const li = document.createElement('li'), r = results[i]; li.textContent = r === undefined ? i + 1 : r ? '✓' : '✗'; li.className = r === undefined ? (i === round ? 'now' : '') : r ? 'hit' : 'miss'; li.setAttribute('aria-label', `Payment ${i + 1}: ${r === undefined ? 'not checked yet' : r ? 'correct' : 'missed'}`); return li; }));
const show = () => {
  const r = ROUNDS[round];
  $('inv').replaceChildren(...FIELDS.map((f, i) => line('div', 'dt', 'dd', f, r.inv[i])));
  $('ins').replaceChildren(...FIELDS.map((f, i) => { const b = line('button', 'span', 'b', f, r.ins[i]); b.onclick = () => answer(i); return b; }));
  $('release').disabled = false; verdict.replaceChildren(); dots();
};
const say = (title, text, label, next) => {
  const s = document.createElement('strong'), p = document.createElement('p'), b = document.createElement('button');
  s.textContent = title; p.textContent = text; b.textContent = label; b.className = 'btn'; b.onclick = next;
  verdict.replaceChildren(s, p, b);
};
const answer = i => {
  const r = ROUNDS[round], ok = i === r.bad; results[round] = ok;
  const rows = [...$('ins').children]; rows.forEach(b => b.disabled = true); $('release').disabled = true;
  if (r.bad >= 0) rows[r.bad].classList.add('bad');
  const last = round === ROUNDS.length - 1;
  say(ok ? (r.bad < 0 ? 'Right, release it.' : 'Good catch.') : (r.bad < 0 ? 'This one was fine.' : i < 0 ? 'That one got through.' : "Not that line."), r.why, last ? 'See your score' : 'Next payment', last ? finish : () => { round++; show(); $('game').scrollIntoView({ block: 'start' }); });
  dots();
};
const finish = () => {
  const n = results.filter(Boolean).length;
  say(`You got ${n} of ${ROUNDS.length} right.`, n === ROUNDS.length ? 'You would do well in fund accounting. In real life there is always a second person checking too, which is what "four-eye" means.' : 'This is why every payment gets a second pair of eyes, the "four-eye" rule. I worked under it for a year.', 'Play again', () => { round = 0; results = []; show(); });
};
$('release').onclick = () => answer(-1);
show();

/* ---------- 2. Fund fees ---------- */
const layer = (g, m, p, hurdle = 0) => { const a = g - m; return a - Math.max(0, a - hurdle) * p; };
const PLANS = [
  ['Fund of funds', '2% + 20%, then 1% + 10%', g => layer(layer(g, 2, .2), 1, .1)],
  ['Single hedge fund', '2% + 20%', g => layer(g, 2, .2)],
  ['Our satellite fund idea', '1.25% + 15% above 3%', g => layer(g, 1.25, .15, 3)],
  ['DELTA, flat fee', '2%', g => g - 2],
  ['DELTA, performance fee', '1% + 10%', g => layer(g, 1, .1)]
];
const eur = v => '€' + Math.round(v / 100) / 10 + 'k';
const grow = (r, n) => 100000 * (1 + r / 100) ** n;
const fees = () => {
  const g = +$('ret').value, n = +$('yrs').value, gross = grow(g, n);
  $('reto').textContent = g + '%'; $('yrso').textContent = n;
  $('feebars').innerHTML = PLANS.map(([name, terms, f]) => { const end = grow(f(g), n), w = end / gross * 100; return `<div class="bar"><p>${name} <b>${eur(end)}</b></p><div class="trk" title="Keeps ${eur(end)}, loses ${eur(gross - end)} to fees"><i style="width:${w}%"></i><i style="width:${100 - w}%"></i></div><p><span>${terms}</span><span>${eur(gross - end)} lost</span></p></div>`; }).join('');
  const a = gross - grow(PLANS[0][2](g), n), b = gross - grow(PLANS[4][2](g), n);
  $('feesay').textContent = `Without fees, €100k would become ${eur(gross)}. Two layers of fees take ${eur(a)} of that. DELTA's performance fee takes ${eur(b)}.`;
};
$('ret').oninput = $('yrs').oninput = fees; fees();

/* ---------- 3. Climate survey: [group, people, yes to each question] ---------- */
const QUESTIONS = [
  ['Knew the 1.5°C climate target', 'knew the 1.5°C target'],
  ['Says human activity causes climate change', 'say human activity causes it'],
  ['Noticed temperature changes that year', 'noticed temperature changes'],
  ['Strongly links recent disasters to climate change (6 or 7 out of 7)', 'strongly link recent disasters to climate change'],
  ['Leans toward calling it a natural phenomenon (5 to 7 out of 7)', 'lean toward calling it natural']
];
const ALL = [201, 90, 192, 157, 166, 60];
const GROUPS = {
  Education: [['High school', 47, 20, 47, 41, 41, 16], ["Bachelor's", 53, 25, 51, 44, 44, 17], ["Master's", 90, 39, 83, 66, 72, 24], ['PhD', 11, 6, 11, 6, 9, 3]],
  Age: [['18 to 20', 38, 19, 38, 33, 34, 19], ['21 to 25', 87, 33, 84, 69, 72, 22], ['26 to 30', 37, 13, 33, 26, 31, 10], ['Over 30', 38, 24, 36, 28, 28, 9]],
  Field: [['Applied sciences', 55, 28, 51, 42, 44, 13], ['Natural sciences', 46, 21, 46, 32, 41, 17], ['Social sciences', 42, 12, 38, 33, 35, 15], ['Humanities', 32, 11, 31, 27, 24, 9]]
};
$('q').innerHTML = QUESTIONS.map((q, i) => `<option value="${i}">${q[0]}</option>`).join('');
$('by').insertAdjacentHTML('beforeend', Object.keys(GROUPS).map((k, i) => `<label for="by${i}"><input type="radio" name="by" id="by${i}" value="${k}"${i ? '' : ' checked'}>${k}</label>`).join(''));
const survey = () => {
  const q = +$('q').value, k = document.querySelector('[name=by]:checked').value;
  const pc = r => Math.round(r[q + 2] / r[1] * 100), avg = Math.round(ALL[q + 1] / ALL[0] * 100), rows = GROUPS[k];
  $('surveybars').innerHTML = `<p class="key">Share of each group. The dashed line is everyone, ${avg}%.</p>` + rows.map(r => `<div class="bar"><p>${r[0]} <b>${pc(r)}%</b></p><div class="trk rail" title="${r[q + 2]} of ${r[1]} people"><i style="width:${pc(r)}%"></i><span class="avg" style="left:${avg}%"></span></div><p><span>${r[q + 2]} of ${r[1]} people</span></p></div>`).join('');
  const big = rows.filter(r => r[1] >= 30).sort((a, b) => pc(b) - pc(a)), hi = big[0], lo = big[big.length - 1], gap = pc(hi) - pc(lo);
  $('surveysay').textContent = gap <= 7 ? `Hardly any difference: ${pc(lo)}% to ${pc(hi)}% ${QUESTIONS[q][1]}, among groups of 30 or more.` : `A gap of ${gap} points: ${pc(hi)}% (${hi[0]}) against ${pc(lo)}% (${lo[0]}) ${QUESTIONS[q][1]}, among groups of 30 or more.`;
};
$('q').onchange = $('by').onchange = survey; survey();

/* ---------- 4. Plain / technical switch ---------- */
const modes = [$('plain'), $('tech')];
modes.forEach(b => b.onclick = () => { press(modes, b); $('caselist').dataset.mode = b.id; });

/* ---------- 5. Experience filter ---------- */
const chips = [...document.querySelectorAll('#filter button')], items = [...document.querySelectorAll('.jobs li')];
chips.forEach(b => b.onclick = () => {
  press(chips, b); const f = b.dataset.f; let n = 0;
  items.forEach(li => { const on = f && li.dataset.tags.split(' ').includes(f); n += on; li.className = f ? (on ? 'on' : 'dim') : ''; });
  $('count').textContent = f ? `${n} of ${items.length} points highlighted` : '';
});

/* ---------- 6. What I improved ---------- */
const tabs = [...document.querySelectorAll('#imptabs button')], imps = [...$('implist').children];
tabs.forEach((b, i) => b.onclick = () => { press(tabs, b); imps.forEach((a, k) => a.hidden = k !== i); });

/* ---------- 7. Project themes ---------- */
const themes = [...document.querySelectorAll('#themes button')], projects = [...document.querySelectorAll('#cases article')];
themes.forEach(b => b.onclick = () => {
  press(themes, b); const t = b.dataset.t;
  projects.forEach(a => a.hidden = !!t && a.dataset.t !== t);
  $('more').hidden = ![...$('more').querySelectorAll('article')].some(a => !a.hidden);
});

/* ---------- 8. Map of work ---------- */
const work = JSON.parse($('workdata').textContent), cities = [...new Set(work.places.map(p => p.city))];
const pins = cities.map(c => { const p = work.places.find(q => q.city === c), d = document.createElement('div'), s = document.createElement('span'); if (p.remote) { s.className = 'far'; s.textContent = c; return s; } d.className = 'pin ' + p.side; d.dataset.x = p.x; d.dataset.y = p.y; s.textContent = c; d.append(document.createElement('i'), s); return d; });
const near = pins.filter(d => d.dataset.x);
$('pins').append(...near); $('remote').append(...pins.filter(d => !d.dataset.x));
const phone = matchMedia('(max-width:560px)');
/* On phones the map is zoomed: these numbers match the .map svg rule in style.css. */
const pinUp = () => near.forEach(d => { const x = +d.dataset.x, y = +d.dataset.y; d.style.left = (phone.matches ? x * 1.35 - 19 : x) + '%'; d.style.top = y + '%'; });
phone.onchange = pinUp; pinUp();
const make = (host, label, pick) => { const b = document.createElement('button'); b.textContent = label; b.setAttribute('aria-pressed', false); b.onclick = () => { press([...document.querySelectorAll('.pick button')], b); pick(); }; host.append(b); return b; };
const entry = (h, sub, text) => { const d = document.createElement('div'), a = document.createElement('h4'), s = document.createElement('small'), p = document.createElement('p'); a.textContent = h; if (sub) { s.textContent = sub; a.append(s); } p.textContent = text; d.append(a, p); return d; };
const light = list => pins.forEach((d, i) => d.classList.toggle('on', list.some(p => p.city === cities[i])));
const procs = work.processes.map(r => make($('procs'), r.name, () => {
  const at = work.places.filter(p => r.done[p.id]); light(at);
  $('done').replaceChildren(...at.map(p => entry(p.name, p.city + (p.remote ? ', remote' : ''), r.done[p.id])));
}));
work.places.forEach(p => make($('places'), p.name, () => {
  light([p]); $('done').replaceChildren(...work.processes.filter(r => r.done[p.id]).map(r => entry(r.name, '', r.done[p.id])));
}));
procs[0].click();

/* ---------- 9. What are you hiring for ---------- */
const roleTabs = [...document.querySelectorAll('#roletabs button')], roles = [...$('rolelist').children];
roleTabs.forEach((b, i) => b.onclick = () => {
  press(roleTabs, b); roles.forEach((a, k) => a.hidden = k !== i);
  chips.find(c => c.dataset.f === b.dataset.f).click(); /* highlight the same field under Experience */
});
/* A project may be filtered out: show everything before jumping to it. */
$('rolelist').onclick = e => { const a = e.target.closest('a[href^="#p-"]'); if (a) themes[0].click(); };

/* ---------- 10. Timeline ---------- */
const moments = [...$('moments').children]; let now = 0;
const years = [...new Set(moments.map(m => m.dataset.y))].map(y => { const b = document.createElement('button'); b.textContent = y; b.onclick = () => goTo(moments.findIndex(m => m.dataset.y === y)); $('years').append(b); return b; });
const goTo = i => {
  now = i; moments.forEach((m, k) => m.hidden = k !== i);
  press(years, years.find(b => b.textContent === moments[i].dataset.y));
  $('prev').disabled = i === 0; $('next').disabled = i === moments.length - 1;
  $('at').textContent = `${i + 1} of ${moments.length}`;
};
$('prev').onclick = () => goTo(now - 1); $('next').onclick = () => goTo(now + 1);
$('moments').classList.add('on'); $('step').hidden = false; goTo(1);
}
