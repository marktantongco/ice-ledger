import sql, { cookie, sha, clearCookie } from '../_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const t = cookie(req);
  if (t) await sql`delete from sessions where token_hash = ${sha(t)}`;
  clearCookie(res);
  return res.status(200).json({ ok: true });
}
