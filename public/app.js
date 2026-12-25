(function () {
  'use strict';
  const L = window.PARKING_LAYOUT;
  const $ = s => document.querySelector(s);
  const state = { lots: {}, zoom: 1, openId: null, view: null, offset: 0, loaded: false };

  // ---------- remembered on this phone ----------
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
  };
  const owners = () => store.get('owners', {});        // { lotId: pin }
  const setOwner = (id, pin) => { const o = owners(); if (pin) o[id] = pin; else delete o[id]; store.set('owners', o); };
  const me = () => store.get('me', {});                 // { flat, phone }
  const saveMe = (flat, phone) => store.set('me', { flat: String(flat).toUpperCase().trim(), phone: String(phone).replace(/\D/g, '').slice(-10) });

  // ---------- helpers ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => Date.now() + state.offset;
  const HOUR = 3600e3, DAY = 24 * HOUR;
  function when(ms) {
    const d = new Date(ms), t = new Date(now());
    const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(':00', '').toUpperCase();
    if (d.toDateString() === t.toDateString()) return `today ${time}`;
    if (d.toDateString() === new Date(t.getTime() + DAY).toDateString()) return `tomorrow ${time}`;
    return `${d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}, ${time}`;
  }
  const at = (h, addDays = 0) => { const d = new Date(now()); d.setDate(d.getDate() + addDays); d.setHours(h, 0, 0, 0); return d.getTime(); };
  const phoneTxt = p => (p ? `${p.slice(0, 5)} ${p.slice(5)}` : '');
  const val = s => ($(s)?.value || '').trim();

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3000);
  }
  async function api(path, body) {
    const res = await fetch('/api/' + path, body
      ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
      : { cache: 'no-store' });
    const data = await res.json().catch(() => ({ error: 'No internet? Please try again.' }));
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  }

  // ---------- home screen ----------
  function renderHome() {
    const mine = Object.keys(owners()).map(id => state.lots[id]).filter(Boolean);
    $('#mine').innerHTML = mine.map(l => {
      let k = `YOUR PARKING ${esc(l.id)}`, v, btn;
      if (l.status === 'occupied') { v = 'Your car is here'; btn = '✅ Set my parking free'; }
      if (l.status === 'vacant') { v = `Free till ${esc(when(l.vacantUntil))}`; btn = '🚗 I am back'; }
      if (l.status === 'booked') { v = `A guest of ${esc(l.booking.flat)} is using it`; btn = 'See details'; }
      return `<div class="mine s-${l.status}"><div class="k">${k}</div><div class="v">${v}</div>
        <button class="btn btn-block" ${l.status === 'vacant' ? 'data-back' : 'data-mine'}="${esc(l.id)}">${btn}</button></div>`;
    }).join('');

    const myPhone = me().phone;
    $('#mine').innerHTML += Object.values(state.lots).filter(l => l.status === 'booked' && myPhone && l.booking.phone === myPhone).map(l =>
      `<div class="mine s-booked"><div class="k">YOUR GUEST PARKS AT</div><div class="v">${esc(l.id)} · till ${esc(when(l.booking.until))}</div>
        <div class="two"><button class="btn" data-act="map" data-id="${esc(l.id)}">📍 Where</button>
        <button class="btn" data-cancel="${esc(l.id)}">✖ Cancel</button></div></div>`).join('');

    const free = Object.values(state.lots).filter(l => l.status === 'vacant').sort((a, b) => b.vacantUntil - a.vacantUntil);
    $('#freeList').innerHTML = !state.loaded ? '<p class="none">Loading…</p>' : free.length
      ? `<p class="small" style="margin:0">Tap a green box to book it.</p>` + free.map(l => `<button class="free" data-open="${esc(l.id)}">
          <span class="num">${esc(l.id)}</span><span class="txt">Free till<br><b>${esc(when(l.vacantUntil))}</b></span><span class="go">Book</span></button>`).join('')
      : `<div class="none"><b>😕</b>No free parking right now.<br>Please check again later.</div>`;

    $('#ownerBtn').textContent = mine.length ? '➕ I own another parking spot' : '🔑 I own a parking spot';
  }

  // ---------- map ----------
  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent && parent.appendChild(e);
    return e;
  }
  function buildMap() {
    const svg = $('#map');
    svg.setAttribute('viewBox', `-6 -6 ${L.width + 12} ${L.height + 12}`);
    el('rect', { x: -6, y: -6, width: L.width + 12, height: L.height + 12, fill: '#f7f8fa' }, svg);
    L.labels.forEach(l => {
      el('text', { x: l.x, y: l.y, class: 'road' + (l.strong ? ' strong' : ''), transform: l.rotate ? `rotate(${l.rotate} ${l.x} ${l.y})` : '' }, svg).textContent = l.text;
    });
    L.blocks.forEach(b => {
      const g = el('g', { class: 'blk ' + b.kind }, svg);
      el('rect', { x: b.x + 2, y: b.y + 2, width: b.w - 4, height: b.h - 4, rx: 6 }, g);
      el('text', { x: b.x + b.w / 2, y: b.y + b.h / 2, 'font-size': 13 }, g).textContent = b.label;
    });
    L.lots.forEach(l => {
      const g = el('g', { class: 'lot s-occupied', 'data-id': l.id, tabindex: 0, role: 'button' }, svg);
      el('rect', { x: l.x + 1.5, y: l.y + 1.5, width: l.w - 3, height: l.h - 3, rx: 6 }, g);
      const small = l.h < 70;
      el('text', { x: l.x + l.w / 2, y: l.y + l.h / 2 - (small ? 8 : 12), 'font-size': small ? 15 : 16 }, g).textContent = l.id;
      g._flat = el('text', { x: l.x + l.w / 2, y: l.y + l.h / 2 + (small ? 11 : 14), 'font-size': 12, class: 'flat' }, g);
    });
    svg.addEventListener('click', e => { const g = e.target.closest('.lot'); if (g) openLot(g.dataset.id); });
    svg.addEventListener('keydown', e => { const g = e.target.closest('.lot'); if (g && e.key === 'Enter') openLot(g.dataset.id); });
    const tip = $('#tip');
    svg.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const g = e.target.closest('.lot'), lot = g && state.lots[g.dataset.id];
      if (!lot) { tip.hidden = true; return; }
      const st = { vacant: 'Free', booked: 'Booked', occupied: 'Not free' }[lot.status];
      tip.innerHTML = `<b>${esc(lot.id)}</b> · ${st}<br>${lot.flat ? 'Owner: ' + esc(lot.flat) : 'Owner unknown'}${lot.phone ? '<br>📞 ' + esc(phoneTxt(lot.phone)) : ''}`;
      tip.hidden = false;
      tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px';
      tip.style.top = Math.min(e.clientY + 14, innerHeight - tip.offsetHeight - 8) + 'px';
    });
    svg.addEventListener('pointerleave', () => (tip.hidden = true));
  }
  function paintMap() {
    const q = $('#search').value.trim().toUpperCase().replace(/[\s-]/g, '');
    document.querySelectorAll('#map .lot').forEach(g => {
      const lot = state.lots[g.dataset.id];
      if (!lot) return;
      g.setAttribute('class', `lot s-${lot.status}${lot.claimed ? ' claimed' : ''}`);
      g._flat.textContent = lot.flat || '';
      g.setAttribute('aria-label', `Parking ${lot.id}, ${lot.status === 'vacant' ? 'free' : lot.status === 'booked' ? 'booked' : 'not free'}`);
      const hit = q && (lot.id.replace('-', '') === q || (lot.flat || '').replace('-', '') === q || (q.length >= 4 && (lot.phone || '').includes(q)));
      g.classList.toggle('hit', !!hit);
      g.classList.toggle('dim', !!q && !hit);
    });
  }
  function showOnMap(id) {
    closeSheet();
    $('#mapSection').hidden = false; $('#mapBtn').hidden = true;
    $('#search').value = id; paintMap();
    if (state.zoom < 2 && innerWidth < 700) setZoom(2);
    setTimeout(() => document.querySelector('#map .lot.hit')?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' }), 60);
  }
  function setZoom(z) { state.zoom = Math.min(4, Math.max(1, z)); $('#map').style.width = state.zoom * 100 + '%'; }

  async function load() {
    try {
      const data = await api('lots');
      state.offset = data.now - Date.now();
      state.lots = Object.fromEntries(data.lots.map(l => [l.id, l]));
      state.loaded = true;
      renderHome(); paintMap();
    } catch { toast('Could not load. Check your internet.'); }
  }

  // ---------- popup ----------
  function show(html, id) {
    state.openId = id ?? state.openId;
    $('#sheetBody').innerHTML = html;
    $('#sheet').hidden = $('#sheetBackdrop').hidden = false;
    $('#sheet').scrollTop = 0; $('#tip').hidden = true;
  }
  function closeSheet() { $('#sheet').hidden = $('#sheetBackdrop').hidden = true; state.openId = null; }

  function person(label, flat, phone, lotId, extra) {
    if (!flat && !phone) return '';
    return `<div class="person"><div class="k">${label}</div><div class="v">${esc(flat || '')}${extra ? ' · ' + esc(extra) : ''}</div>
      ${phone ? `<div class="v">📞 ${esc(phoneTxt(phone))}</div><div class="two">
        <a class="btn btn-green" href="tel:+91${esc(phone)}">📞 Call</a>
        <a class="btn btn-white" href="https://wa.me/91${esc(phone)}?text=${encodeURIComponent('Hi, this is about parking ' + lotId + ' at Unique Legacy Imperia.')}" target="_blank" rel="noopener">💬 WhatsApp</a></div>` : ''}</div>`;
  }

  // Any lot tapped (from list or map)
  function openLot(id) {
    const lot = state.lots[id];
    if (!lot) return;
    if (owners()[id]) return ownerView(lot);
    if (lot.status === 'vacant') return bookView(lot);
    let h = `<h2>Parking ${esc(lot.id)}</h2>`;
    if (lot.status === 'booked') {
      h += `<span class="status s-booked">BOOKED till ${esc(when(lot.booking.until))}</span>`;
      h += person('Booked by', lot.booking.flat, lot.booking.phone, lot.id, lot.booking.vehicle);
      if (me().phone && me().phone === lot.booking.phone) h += `<button class="btn btn-white btn-block" data-act="unbook-mine">Cancel my booking</button>`;
    } else {
      h += `<span class="status s-occupied">NOT FREE</span>`;
    }
    h += person(lot.claimed ? 'Owner' : 'Owner (not confirmed)', lot.flat, lot.phone, lot.id);
    if (!lot.claimed) {
      h += `<p>Is this your parking?</p><button class="btn btn-blue btn-block" data-act="register">🔑 Yes, it's mine</button>`;
    } else {
      h += `<button class="link" data-act="pin">I am the owner</button>`;
    }
    show(h, id);
  }

  // Free lot → book for a guest (one tap after first time)
  function bookView(lot) {
    const m = me();
    const known = m.flat && m.phone;
    const end = lot.vacantUntil, gap = 20 * 60e3, opts = [];
    [[1, '⏱️ 1 hour'], [2, '⏱️ 2 hours'], [4, '⏱️ 4 hours']].forEach(([h, l]) => {
      if (now() + h * HOUR < end - gap) opts.push([l, now() + h * HOUR]);
    });
    if (at(23) > now() + 5 * HOUR && at(23) < end - gap) opts.push(['🌙 Till tonight 11 PM', at(23)]);
    opts.push([`✅ Full time · till ${when(end)}`, end]);
    show(`<h2>Book ${esc(lot.id)}</h2>
      <p class="say">Free till <b>${esc(when(end))}</b></p>
      ${known
        ? `<div class="person"><div class="k">Booking for guest of</div><div class="v">${esc(m.flat)} · ${esc(phoneTxt(m.phone))}</div>
           <button class="link" data-act="change-me">Not you? Change</button></div>`
        : `<label class="field"><span>Your flat number</span><input id="bFlat" placeholder="Example: A-907" autocapitalize="characters" autocomplete="off"></label>
           <label class="field"><span>Your mobile number</span><input id="bPhone" type="tel" inputmode="numeric" maxlength="13" placeholder="10 digits"></label>`}
      <p class="say" style="margin-top:16px"><b>How long will your guest stay?</b></p>
      <p class="err" id="err"></p>
      <div class="stack">
        ${opts.map(([l, t]) => `<button class="btn btn-orange btn-block" data-book="${t}">${esc(l)}</button>`).join('')}
        <button class="btn btn-white btn-block" data-act="book-pick">🕐 Choose a time</button>
        <div id="bookTimeBox" hidden><label class="field"><span>Guest leaves at</span><input id="bookTime" type="datetime-local"></label>
          <button class="btn btn-orange btn-block" data-act="book-time" style="margin-top:10px">✅ Book</button></div>
      </div>
      <p class="small">When this time is over, the spot becomes free again for others.</p>
      <button class="link" data-act="map" data-id="${esc(lot.id)}">📍 Where is ${esc(lot.id)}?</button>
      ${person('Owner', lot.flat, lot.phone, lot.id)}`, lot.id);
    if (!known) setTimeout(() => $('#bFlat')?.focus(), 80);
  }

  const localInput = ms => { const d = new Date(ms); d.setMinutes(d.getMinutes() - d.getTimezoneOffset(), 0, 0); return d.toISOString().slice(0, 16); };

  function howLong(ms) {
    const mins = Math.round(ms / 60000);
    if (mins < 60) return `${mins} minutes`;
    const h = Math.round(mins / 60);
    if (h < 24) return h === 1 ? '1 hour' : `${h} hours`;
    const d = Math.round(h / 24);
    return d === 1 ? '1 day' : `${d} days`;
  }

  function bookedDone(lot, until) {
    const flat = me().flat;
    state.ownerMsg = `Hello, ${flat} booked your vacant car parking ${lot.id} for ${howLong(until - now())} (till ${when(until)}). Let me know if you need it back earlier. Thanks!`;
    state.ownerNum = waNumber(lot.phone);
    state.guestMsg = `Please park your car at parking ${lot.id}, ground floor, Unique Legacy Imperia. You can park there till ${when(until)}.`;
    show(`<div class="done"><div class="big">✅</div><h2 style="padding:0">Booked!</h2>
      <p class="say">Your guest can park at <b>${esc(lot.id)}</b><br>till <b>${esc(when(until))}</b>.</p></div>
      <div class="stack" style="margin-top:12px">
        ${state.ownerNum ? `<button class="btn btn-green btn-block" data-act="wa-owner">💬 Tell the owner on WhatsApp</button>
          <p class="small" style="margin:4px 2px 0">“${esc(state.ownerMsg)}”</p>` : ''}
        <button class="btn btn-white btn-block" data-act="guest-box">📲 Also send to my guest</button>
        <div id="guestBox" hidden>
          <label class="field"><span>Guest's mobile number</span><input id="gPhone" type="tel" inputmode="numeric" maxlength="13" placeholder="10 digits"></label>
          <button class="btn btn-green btn-block" data-act="wa-guest" style="margin-top:10px">💬 Send to guest</button>
        </div>
        <p class="err" id="err"></p>
        <button class="btn btn-white btn-block" data-act="map" data-id="${esc(lot.id)}">📍 Show on map</button>
        <button class="btn btn-block" data-act="close">Close</button>
      </div>`);
  }

  // 10-digit Indian mobile → "91XXXXXXXXXX", else null
  function waNumber(p) {
    let d = String(p || '').replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) ? '91' + d : null;
  }
  function openWhatsApp(num, text) {
    const url = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
    const w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;   // popup blocked / in-app browser
  }

  // ---------- owner ----------
  function freeChoices() {
    const tonight = at(23) > now() + HOUR ? ['🌙 Till tonight', at(23)] : ['☀️ Till tomorrow morning', at(9, 1)];
    return `<div class="stack">
      <button class="btn btn-green btn-block" data-free="${tonight[1]}">${tonight[0]}</button>
      <button class="btn btn-green btn-block" data-free="${at(23, 1)}">📆 Till tomorrow night</button>
      <button class="btn btn-green btn-block" data-free="${at(23, 7)}">🧳 For 1 week</button>
      <button class="btn btn-white btn-block" data-act="pick-date">🕐 Choose day and time</button>
      <div id="dateBox" class="pick" hidden>
        <b>Which day?</b>
        <div class="days"><button class="btn" data-day="0">Today</button><button class="btn" data-day="1">Tomorrow</button><button class="btn" data-day="other">Other day</button></div>
        <input id="freeDate" type="date" aria-label="Which day" hidden>
        <label class="field"><span>What time?</span><input id="freeTime" type="time"></label>
        <p class="err" id="pickErr"></p>
        <button class="btn btn-green btn-block" data-act="date-save" style="margin-top:12px">✅ Save</button></div>
    </div>`;
  }

  const pickedTime = () => new Date(`${val('#freeDate')}T${val('#freeTime')}`).getTime();
  // Keep the picker's buttons, message and Save label in step with what is chosen
  function paintPick() {
    const day = val('#freeDate'), t = pickedTime();
    const idx = [0, 1].findIndex(n => localInput(at(12, n)).slice(0, 10) === day);
    document.querySelectorAll('[data-day]').forEach(x => x.classList.toggle('sel', x.dataset.day === (idx < 0 ? 'other' : String(idx))));
    $('#freeDate').hidden = idx >= 0;
    const ok = t > now();
    $('#pickErr').textContent = ok ? '' : t ? 'This time is already over. Choose a later time.' : 'Choose a day and time.';
    const save = $('#sheetBody [data-act="date-save"]');
    save.disabled = !ok;
    save.textContent = ok ? `✅ Free till ${when(t)}` : '✅ Save';
  }

  function ownerView(lot) {
    let h = `<h2>Your parking ${esc(lot.id)}</h2>`;
    if (lot.status === 'occupied') {
      h += `<p class="say">Going somewhere? <b>Till when is it free?</b></p>${freeChoices()}`;
    } else {
      h += lot.status === 'vacant'
        ? `<span class="status s-vacant">FREE till ${esc(when(lot.vacantUntil))}</span>`
        : `<span class="status s-booked">GUEST PARKED till ${esc(when(lot.booking.until))}</span>` +
          person('Guest of', lot.booking.flat, lot.booking.phone, lot.id, lot.booking.vehicle) +
          `<p class="small">Coming back early? Please call them first.</p>`;
      h += `<button class="btn btn-red btn-block" style="margin-top:14px" data-act="back">🚗 I am back</button>
        <button class="link" data-act="change-time">Change the free time</button><div id="timeBox" hidden>${freeChoices()}</div>`;
    }
    h += `<p class="err" id="err"></p>
      <details style="margin-top:18px"><summary class="link" style="display:block">⚙️ Change my number or delete</summary>
        <label class="field"><span>Flat number</span><input id="cFlat" value="${esc(lot.flat || '')}" autocapitalize="characters"></label>
        <label class="field"><span>Mobile number</span><input id="cPhone" type="tel" inputmode="numeric" maxlength="13" value="${esc(lot.phone || '')}"></label>
        <button class="btn btn-blue btn-block" data-act="save-contact" style="margin-top:12px">Save</button>
        <button class="btn btn-white btn-block" data-act="unclaim-ask" style="margin-top:12px;color:var(--red)">🗑️ Delete my registration</button>
        <button class="link" data-act="forget">Log out on this phone only</button>
      </details>`;
    show(h, lot.id);
  }

  function askLot() {
    show(`<h2>Your parking</h2>
      <label class="field"><span>Your parking number</span>
        <input id="mLot" placeholder="Like O-12 or C-35" autocapitalize="characters" autocomplete="off"></label>
      <p class="small">It is painted on your parking spot.</p>
      <p class="err" id="err"></p>
      <button class="btn btn-blue btn-block" data-act="go-lot">Next ➜</button>`, null);
    setTimeout(() => $('#mLot')?.focus(), 80);
  }

  function registerView(lot) {
    show(`<h2>Parking ${esc(lot.id)} is mine</h2>
      <label class="field"><span>Your flat number</span><input id="rFlat" value="${esc(lot.flat || me().flat || '')}" placeholder="Example: A-907" autocapitalize="characters" autocomplete="off"></label>
      <label class="field"><span>Your mobile number</span><input id="rPhone" type="tel" inputmode="numeric" maxlength="13" value="${esc(me().phone || '')}" placeholder="10 digits"></label>
      <label class="field"><span>Make a 4-number PIN</span><input id="rPin" class="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></label>
      <p class="small">Neighbours will see your mobile number so they can call you. You need the PIN only on a new phone.</p>
      <p class="err" id="err"></p>
      <button class="btn btn-blue btn-block" data-act="register-save">✅ Save</button>`, lot.id);
  }

  function pinView(lot) {
    show(`<h2>Parking ${esc(lot.id)}</h2>
      <label class="field"><span>Enter your 4-number PIN</span><input id="pPin" class="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password"></label>
      <p class="err" id="err"></p>
      <button class="btn btn-blue btn-block" data-act="pin-save">Next ➜</button>
      <p class="small">Forgot your PIN? Ask the society office to reset it.</p>`, lot.id);
    setTimeout(() => $('#pPin')?.focus(), 80);
  }

  // ---------- clicks ----------
  async function run(btn, fn) {
    const err = $('#err'); if (err) err.textContent = '';
    btn.disabled = true;
    try { await fn(); } catch (e) {
      if (err) { err.textContent = e.message; err.scrollIntoView({ block: 'center' }); } else toast(e.message);
    }
    finally { btn.disabled = false; }
  }
  const bookNow = (btn, lot, until) => run(btn, async () => {
    const flat = me().flat || val('#bFlat'), phone = me().phone || val('#bPhone');
    await api('book', { id: lot.id, flat, phone, until });
    saveMe(flat, phone);
    await load(); bookedDone(lot, until);
  });
  const markFree = (btn, until) => run(btn, async () => {
    const id = state.openId, lot = state.lots[id];
    if (lot.status === 'booked' && until < lot.booking.until)
      throw new Error(`A guest has booked till ${when(lot.booking.until)}. Choose a later time, or call them and tap "I am back".`);
    await api('vacant', { id, pin: owners()[id], until });
    closeSheet(); toast(`👍 Thank you! ${id} is free till ${when(until)}`); await load();
  });

  document.addEventListener('click', e => {
    const b = e.target.closest('button, [data-open]');
    if (!b) return;
    const id = state.openId, lot = state.lots[id], pin = owners()[id];
    if (b.dataset.open) return openLot(b.dataset.open);
    if (b.dataset.mine) return openLot(b.dataset.mine);
    if (b.dataset.free) return markFree(b, Number(b.dataset.free));
    if (b.dataset.cancel) return run(b, async () => {
      await api('unbook', { id: b.dataset.cancel, phone: me().phone }); toast('Booking cancelled. Spot is free again.'); await load();
    });
    if (b.dataset.book) return bookNow(b, lot, Number(b.dataset.book));
    if (b.dataset.back) return run(b, async () => {
      await api('occupied', { id: b.dataset.back, pin: owners()[b.dataset.back] });
      toast(`Welcome back! ${b.dataset.back} is yours again.`); await load();
    });

    if (b.dataset.day) {
      const other = b.dataset.day === 'other';
      $('#freeDate').value = localInput(at(12, other ? 2 : Number(b.dataset.day))).slice(0, 10);
      return paintPick();
    }

    switch (b.dataset.act) {
      case 'close': return closeSheet();
      case 'wa-owner': return openWhatsApp(state.ownerNum, state.ownerMsg);
      case 'guest-box': { const g = $('#guestBox'); g.hidden = false; $('#gPhone').focus(); return; }
      case 'wa-guest': {
        const num = waNumber(val('#gPhone'));
        if (!num) { $('#err').textContent = 'Please type the guest\'s 10-digit mobile number.'; $('#gPhone').focus(); return; }
        $('#err').textContent = '';
        return openWhatsApp(num, state.guestMsg);
      }
      case 'map': return showOnMap(b.dataset.id);
      case 'register': return registerView(lot);
      case 'pin': return pinView(lot);
      case 'change-me': store.set('me', {}); return bookView(lot);
      case 'change-time': { const t = $('#timeBox'); t.hidden = !t.hidden; return; }
      case 'pick-date': {
        // Start from about 3 hours ahead, on the next half hour
        const t = localInput(Math.ceil((now() + 3 * HOUR) / (HOUR / 2)) * (HOUR / 2));
        $('#dateBox').hidden = false;
        $('#freeDate').value = t.slice(0, 10);
        $('#freeDate').min = localInput(now()).slice(0, 10);
        $('#freeDate').max = localInput(now() + 30 * DAY).slice(0, 10);
        $('#freeTime').value = t.slice(11);
        paintPick();
        return $('#dateBox').scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
      case 'date-save': {
        const t = pickedTime();
        return t > now() ? markFree(b, t) : paintPick();
      }
      case 'back': return run(b, async () => {
        await api('occupied', { id, pin }); closeSheet(); toast(`Welcome back! ${id} is yours again.`); await load();
      });
      case 'book-pick': {
        $('#bookTimeBox').hidden = false;
        const inp = $('#bookTime');
        inp.value = localInput(Math.min(now() + 3 * HOUR, lot.vacantUntil));
        inp.min = localInput(now()); inp.max = localInput(lot.vacantUntil);
        return;
      }
      case 'book-time': {
        const t = new Date(val('#bookTime')).getTime();
        if (!t || t <= now()) { $('#err').textContent = 'Please choose a time later than now.'; return; }
        return bookNow(b, lot, Math.min(t, lot.vacantUntil));
      }
      case 'unbook-mine': return run(b, async () => {
        await api('unbook', { id, phone: me().phone }); closeSheet(); toast('Booking cancelled.'); await load();
      });
      case 'go-lot': {
        const q = val('#mLot').toUpperCase().replace(/\s+/g, '').replace(/^([OC])-?(\d+)$/, '$1-$2');
        const l = state.lots[q];
        if (!l) { $('#err').textContent = 'Not found. It looks like O-12 or C-35.'; return; }
        return owners()[q] ? ownerView(l) : l.claimed ? pinView(l) : registerView(l);
      }
      case 'register-save': return run(b, async () => {
        const p = val('#rPin');
        await api('claim', { id, flat: val('#rFlat'), phone: val('#rPhone'), pin: p });
        setOwner(id, p); saveMe(val('#rFlat'), val('#rPhone'));
        await load(); toast(`✅ ${id} is saved as yours.`); ownerView(state.lots[id]);
      });
      case 'pin-save': return run(b, async () => {
        const p = val('#pPin');
        await api('login', { id, pin: p }); setOwner(id, p); await load(); ownerView(state.lots[id]);
      });
      case 'save-contact': return run(b, async () => {
        await api('contact', { id, pin, flat: val('#cFlat'), phone: val('#cPhone') });
        closeSheet(); toast('Saved.'); await load();
      });
      case 'unclaim-ask': return show(`<div class="done"><div class="big">🗑️</div>
          <h2 style="padding:0">Delete parking ${esc(id)}?</h2></div>
          <p class="say">Your flat and mobile number will be removed. ${esc(id)} will show as <b>owner not registered</b>, and anyone can register it again.</p>
          <p class="err" id="err"></p>
          <div class="stack"><button class="btn btn-red btn-block" data-act="unclaim">Yes, delete</button>
          <button class="btn btn-block" data-act="owner-back">No, go back</button></div>`);
      case 'owner-back': return ownerView(lot);
      case 'unclaim': return run(b, async () => {
        await api('unclaim', { id, pin }); setOwner(id, null); closeSheet(); toast(`${id} is deleted.`); await load();
      });
      case 'forget': setOwner(id, null); closeSheet(); renderHome(); return toast('Removed from this phone.');
    }
  });

  // Enter key = main button
  $('#sheet').addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches('input')) return;
    const btn = $('#sheetBody [data-act="go-lot"], #sheetBody [data-act="pin-save"], #sheetBody [data-act="register-save"]');
    if (btn) { e.preventDefault(); btn.click(); }
  });
  // Auto-advance PIN when 4 digits typed
  $('#sheet').addEventListener('input', e => {
    if (e.target.id === 'freeDate' || e.target.id === 'freeTime') paintPick();
    if (e.target.id === 'pPin' && /^\d{4}$/.test(e.target.value)) $('#sheetBody [data-act="pin-save"]').click();
  });

  $('#sheetClose').onclick = closeSheet;
  $('#sheetBackdrop').onclick = closeSheet;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  $('#ownerBtn').onclick = askLot;
  $('#mapBtn').onclick = () => { $('#mapSection').hidden = false; $('#mapBtn').hidden = true; if (innerWidth < 700) setZoom(1.5); };
  $('#search').addEventListener('input', () => {
    paintMap();
    document.querySelector('#map .lot.hit')?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  });
  $('#zoomIn').onclick = () => setZoom(state.zoom + 0.5);
  $('#zoomOut').onclick = () => setZoom(state.zoom - 0.5);

  buildMap(); renderHome(); load();
  setInterval(() => { if (!document.hidden && $('#sheet').hidden) load(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
})();
