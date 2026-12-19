// Cloudflare Pages Function: all /api/* routes. Storage: D1 binding "DB".
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
const MAX_VACANCY_MS = 31 * 24 * 3600 * 1000;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
const fail = (msg, status = 400) => json({ error: msg }, status);

function cleanPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}
function cleanFlat(f) {
  const s = String(f || '').trim().toUpperCase().replace(/\s+/g, '').replace(/^([A-Z])(\d)/, '$1-$2');
  return /^[A-Z]{1,2}-?\d{2,4}$/.test(s) ? s : null;
}
const cleanText = (t, n = 40) => String(t || '').trim().slice(0, n) || null;

async function hashPin(env, id, pin) {
  const data = new TextEncoder().encode(`${id}:${pin}:${env.PIN_SALT || 'society-parking'}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function statusOf(row, now) {
  const vacant = row.vacant_until && row.vacant_until > now;
  if (vacant && row.booked_until && row.booked_until > now) return 'booked';
  if (vacant) return 'vacant';
  return 'occupied';
}

function publicLot(row, now) {
  const status = statusOf(row, now);
  return {
    id: row.id,
    flat: row.flat,
    name: row.name,
    phone: row.phone,
    claimed: !!row.pin_hash,
    status,
    vacantUntil: status !== 'occupied' ? row.vacant_until : null,
    note: status !== 'occupied' ? row.vacant_note : null,
    booking:
      status === 'booked'
        ? { flat: row.booked_flat, phone: row.booked_phone, vehicle: row.booked_vehicle, until: row.booked_until }
        : null,
  };
}

async function getLot(env, id) {
  return env.DB.prepare('SELECT * FROM lots WHERE id = ?').bind(String(id || '').toUpperCase()).first();
}

// Returns null if PIN OK, else an error Response. Locks after repeated failures.
async function checkPin(env, row, pin, now) {
  if (!row.pin_hash) return fail('This lot has not been claimed yet.');
  if (row.locked_until && row.locked_until > now)
    return fail('Too many wrong PINs. Try again in 15 minutes.', 429);
  if (!/^\d{4}$/.test(String(pin || ''))) return fail('Enter your 4-digit PIN.');
  if ((await hashPin(env, row.id, pin)) === row.pin_hash) {
    if (row.fails) await env.DB.prepare('UPDATE lots SET fails = 0, locked_until = NULL WHERE id = ?').bind(row.id).run();
    return null;
  }
  const fails = (row.fails || 0) + 1;
  await env.DB.prepare('UPDATE lots SET fails = ?, locked_until = ? WHERE id = ?')
    .bind(fails >= MAX_FAILS ? 0 : fails, fails >= MAX_FAILS ? now + LOCK_MS : null, row.id)
    .run();
  return fail('Wrong PIN.', 403);
}

const routes = {
  'GET lots': async (env, _b, now) => {
    const { results } = await env.DB.prepare('SELECT * FROM lots').all();
    return json({ now, lots: results.map(r => publicLot(r, now)) });
  },

  // Owner claims a lot and sets a PIN
  'POST claim': async (env, b, now) => {
    const row = await getLot(env, b.id);
    if (!row) return fail('Unknown lot.', 404);
    if (row.pin_hash) return fail('This lot is already claimed. Ask the committee if this is wrong.', 409);
    const flat = cleanFlat(b.flat), phone = cleanPhone(b.phone);
    if (!flat) return fail('Enter your flat number, like A-907.');
    if (!phone) return fail('Enter a valid 10-digit mobile number.');
    if (!/^\d{4}$/.test(String(b.pin || ''))) return fail('Choose a 4-digit PIN.');
    await env.DB.prepare(
      'UPDATE lots SET flat=?, name=?, phone=?, pin_hash=?, verified=1, fails=0, updated_at=? WHERE id=? AND pin_hash IS NULL'
    ).bind(flat, cleanText(b.name), phone, await hashPin(env, row.id, b.pin), now, row.id).run();
    return json({ ok: true });
  },

  // Owner checks PIN (used to "remember me" on a device)
  'POST login': async (env, b, now) => {
    const row = await getLot(env, b.id);
    if (!row) return fail('Unknown lot.', 404);
    return (await checkPin(env, row, b.pin, now)) || json({ ok: true });
  },

  'POST contact': async (env, b, now) => {
    const row = await getLot(env, b.id);
    if (!row) return fail('Unknown lot.', 404);
    const bad = await checkPin(env, row, b.pin, now);
    if (bad) return bad;
    const flat = cleanFlat(b.flat), phone = cleanPhone(b.phone);
    if (!flat || !phone) return fail('Check flat number and mobile.');
    let pinHash = row.pin_hash;
    if (b.newPin) {
      if (!/^\d{4}$/.test(String(b.newPin))) return fail('New PIN must be 4 digits.');
      pinHash = await hashPin(env, row.id, b.newPin);
    }
    await env.DB.prepare('UPDATE lots SET flat=?, name=?, phone=?, pin_hash=?, updated_at=? WHERE id=?')
      .bind(flat, cleanText(b.name), phone, pinHash, now, row.id).run();
    return json({ ok: true });
  },

  // Owner marks lot free until a time
  'POST vacant': async (env, b, now) => {
    const row = await getLot(env, b.id);
    if (!row) return fail('Unknown lot.', 404);
    const bad = await checkPin(env, row, b.pin, now);
    if (bad) return bad;
    const until = Number(b.until);
    if (!until || until <= now + 5 * 60 * 1000) return fail('Pick a time in the future.');
    if (until > now + MAX_VACANCY_MS) return fail('You can mark free for up to 31 days at a time.');
    // Keep an existing booking only if it still fits inside the new window
    const keepBooking = row.booked_until && row.booked_until > now && row.booked_until <= until;
    await env.DB.prepare(
      `UPDATE lots SET vacant_from=?, vacant_until=?, vacant_note=?, updated_at=?
       ${keepBooking ? '' : ', booked_flat=NULL, booked_phone=NULL, booked_vehicle=NULL, booked_until=NULL'}
       WHERE id=?`
    ).bind(now, until, cleanText(b.note, 80), now, row.id).run();
    return json({ ok: true });
  },

  // Owner is back: lot occupied again (also clears any booking)
  'POST occupied': async (env, b, now) => {
    const row = await getLot(env, b.id);
    if (!row) return fail('Unknown lot.', 404);
    const bad = await checkPin(env, row, b.pin, now);
    if (bad) return bad;
    await env.DB.prepare(
      'UPDATE lots SET vacant_from=NULL, vacant_until=NULL, vacant_note=NULL, booked_flat=NULL, booked_phone=NULL, booked_vehicle=NULL, booked_until=NULL, updated_at=? WHERE id=?'
    ).bind(now, row.id).run();
    return json({ ok: true });
  },

  // Any resident books a free lot for a guest
  'POST book': async (env, b, now) => {
    const row = await getLot(env, b.id);
    if (!row) return fail('Unknown lot.', 404);
    const st = statusOf(row, now);
    if (st === 'booked') return fail('Sorry, someone just booked this lot.', 409);
    if (st !== 'vacant') return fail('This lot is not free right now.', 409);
    const flat = cleanFlat(b.flat), phone = cleanPhone(b.phone);
    if (!flat) return fail('Enter your flat number, like A-907.');
    if (!phone) return fail('Enter a valid 10-digit mobile number.');
    let until = Number(b.until) || row.vacant_until;
    if (until > row.vacant_until) until = row.vacant_until;
    if (until <= now) return fail('Pick a time in the future.');
    const res = await env.DB.prepare(
      `UPDATE lots SET booked_flat=?, booked_phone=?, booked_vehicle=?, booked_until=?, updated_at=?
       WHERE id=? AND (booked_until IS NULL OR booked_until <= ?)`
    ).bind(flat, phone, cleanText(b.vehicle, 15)?.toUpperCase() || null, until, now, row.id, now).run();
    if (!res.meta.changes) return fail('Sorry, someone just booked this lot.', 409);
    return json({ ok: true });
  },

  // Cancel a booking: the booker (by their mobile) or the owner (by PIN)
  'POST unbook': async (env, b, now) => {
    const row = await getLot(env, b.id);
    if (!row) return fail('Unknown lot.', 404);
    if (b.pin) {
      const bad = await checkPin(env, row, b.pin, now);
      if (bad) return bad;
    } else if (cleanPhone(b.phone) !== row.booked_phone) {
      return fail('Enter the same mobile number used for booking.', 403);
    }
    await env.DB.prepare(
      'UPDATE lots SET booked_flat=NULL, booked_phone=NULL, booked_vehicle=NULL, booked_until=NULL, updated_at=? WHERE id=?'
    ).bind(now, row.id).run();
    return json({ ok: true });
  },

  // Owner deletes their own registration (needs PIN). Lot becomes unclaimed and occupied.
  'POST unclaim': async (env, b, now) => {
    const row = await getLot(env, b.id);
    if (!row) return fail('Unknown lot.', 404);
    const bad = await checkPin(env, row, b.pin, now);
    if (bad) return bad;
    await env.DB.prepare(
      `UPDATE lots SET flat=NULL, name=NULL, phone=NULL, pin_hash=NULL, verified=0, vacant_from=NULL, vacant_until=NULL,
       vacant_note=NULL, booked_flat=NULL, booked_phone=NULL, booked_vehicle=NULL, booked_until=NULL, fails=0,
       locked_until=NULL, updated_at=? WHERE id=?`
    ).bind(now, row.id).run();
    return json({ ok: true });
  },

  // Committee: reset a lot's claim (needs ADMIN_KEY secret)
  'POST admin/reset': async (env, b, now) => {
    if (!env.ADMIN_KEY || b.key !== env.ADMIN_KEY) return fail('Not allowed.', 403);
    await env.DB.prepare(
      `UPDATE lots SET name=NULL, phone=NULL, pin_hash=NULL, verified=0, vacant_until=NULL, vacant_note=NULL,
       booked_flat=NULL, booked_phone=NULL, booked_vehicle=NULL, booked_until=NULL, fails=0, locked_until=NULL,
       flat=COALESCE(?, flat), updated_at=? WHERE id=?`
    ).bind(cleanFlat(b.flat), now, String(b.id || '').toUpperCase()).run();
    return json({ ok: true });
  },
};

export async function onRequest({ request, env, params }) {
  const path = [].concat(params.path || []).join('/');
  const handler = routes[`${request.method} ${path}`];
  if (!handler) return fail('Not found', 404);
  if (!env.DB) return fail('Database not configured', 500);
  let body = {};
  if (request.method === 'POST') {
    try { body = await request.json(); } catch { return fail('Bad request'); }
  }
  try {
    return await handler(env, body, Date.now());
  } catch (e) {
    return fail('Something went wrong. Please try again.', 500);
  }
}
