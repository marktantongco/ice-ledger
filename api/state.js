import sql, { currentUser } from './_db.js';

const num = (v, d) => (Number.isFinite(+v) ? +v : d);

export default async function handler(req, res) {
  const u = await currentUser(req);
  if (!u) return res.status(401).json({ error: 'signed out' });

  if (req.method === 'GET') {
    const lot = (await sql`select price, gross, plastic, bags, version from lots where user_id = ${u.id}`)[0]
      || { price: 13000, gross: 5, plastic: 0.36, bags: 50, version: 1 };
    const tak = await sql`select id, ice, scale, sac, p, client_ts, deleted_at
      from takings where user_id = ${u.id} order by client_ts`;
    return res.status(200).json({ email: u.email, lot, takings: tak });
  }

  if (req.method === 'POST') {
    const b = req.body || {};
    const lot = b.lot || {};
    const clientV = num(b.version, 0);
    const cur = (await sql`select version from lots where user_id = ${u.id}`)[0];
    const curV = cur ? Number(cur.version) : 0;
    if (cur && clientV < curV) return res.status(409).json({ error: 'stale', version: curV });

    const nextV = curV + 1;
    await sql`insert into lots (user_id, price, gross, plastic, bags, version, updated_at)
      values (${u.id}, ${num(lot.price, 13000)}, ${num(lot.gross, 5)}, ${num(lot.plastic, 0.36)}, ${num(lot.bags, 50)}, ${nextV}, now())
      on conflict (user_id) do update set price = excluded.price, gross = excluded.gross,
        plastic = excluded.plastic, bags = excluded.bags, version = excluded.version, updated_at = now()`;

    for (const t of (Array.isArray(b.takings) ? b.takings : [])) {
      if (!t || !t.id) continue;
      await sql`insert into takings (id, user_id, ice, scale, sac, p, client_ts, deleted_at)
        values (${String(t.id)}, ${u.id}, ${num(t.ice, 0)}, ${num(t.scale, 0)}, ${t.sac ? 1 : 0}, ${num(t.p, 0)}, ${num(t.client_ts, Date.now())}, ${t.deleted_at || null})
        on conflict (id) do update set ice = excluded.ice, scale = excluded.scale, sac = excluded.sac,
          p = excluded.p, deleted_at = excluded.deleted_at
        where takings.user_id = excluded.user_id`;
    }
    return res.status(200).json({ ok: true, version: nextV });
  }

  return res.status(405).json({ error: 'method' });
}
