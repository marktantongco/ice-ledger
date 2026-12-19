import sql, { sha, token, setCookie } from '../_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const email = String(req.body && req.body.email || '').trim().toLowerCase();
  const code = String(req.body && req.body.code || '').trim();
  if (!email || !code) return res.status(400).json({ error: 'missing' });

  const rows = await sql`
    select id from login_codes
    where email = ${email} and code_hash = ${sha(code)}
      and used_at is null and expires_at > now()
    order by created_at desc limit 1`;
  if (!rows[0]) return res.status(401).json({ error: 'bad code' });

  await sql`update login_codes set used_at = now() where id = ${rows[0].id}`;

  const u = await sql`insert into users (email) values (${email})
    on conflict (email) do update set email = excluded.email returning id`;
  await sql`insert into lots (user_id) values (${u[0].id}) on conflict (user_id) do nothing`;

  const t = token();
  await sql`insert into sessions (token_hash, user_id, expires_at)
            values (${sha(t)}, ${u[0].id}, now() + interval '30 days')`;
  setCookie(res, t);
  return res.status(200).json({ ok: true, email });
}
