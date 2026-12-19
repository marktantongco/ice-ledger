import sql, { currentUser, clearCookie } from './_db.js';

export default async function handler(req, res) {
  const u = await currentUser(req);
  if (!u) return res.status(401).json({ error: 'signed out' });
  if (req.method !== 'DELETE') return res.status(405).json({ error: 'DELETE only' });
  await sql`delete from users where id = ${u.id}`;
  clearCookie(res);
  return res.status(200).json({ ok: true });
}
