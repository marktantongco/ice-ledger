import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';

const sql = neon(process.env.DATABASE_URL);
export default sql;

export const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const rnd = (n = 6) => String(crypto.randomInt(0, 10 ** n)).padStart(n, '0');
export const token = () => crypto.randomBytes(32).toString('hex');

export function cookie(req) {
  const raw = req.headers.cookie || '';
  const m = raw.match(/(?:^|;\s*)il_sess=([^;]+)/);
  return m ? m[1] : null;
}

export async function currentUser(req) {
  const t = cookie(req);
  if (!t) return null;
  const rows = await sql`
    select u.id, u.email from sessions s
    join users u on u.id = s.user_id
    where s.token_hash = ${sha(t)} and s.expires_at > now()`;
  return rows[0] || null;
}

export function setCookie(res, t) {
  const max = 60 * 60 * 24 * 30;
  res.setHeader('Set-Cookie',
    `il_sess=${t}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${max}`);
}

export function clearCookie(res) {
  res.setHeader('Set-Cookie', 'il_sess=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0');
}
