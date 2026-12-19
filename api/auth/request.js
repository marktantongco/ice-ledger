import sql, { rnd, sha } from '../_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const email = String(req.body && req.body.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'bad email' });

  const code = rnd(6);
  await sql`insert into login_codes (email, code_hash, expires_at)
            values (${email}, ${sha(code)}, now() + interval '10 minutes')`;

  const key = process.env.RESEND_API_KEY;
  if (!key) return res.status(200).json({ ok: true, mailed: false, devCode: code });

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || 'Ice Ledger <onboarding@resend.dev>',
      to: email,
      subject: `Your Ice Ledger code: ${code}`,
      text: `Your sign-in code is ${code}. It expires in 10 minutes.`
    })
  });
  if (!r.ok) return res.status(502).json({ error: 'mail failed' });
  return res.status(200).json({ ok: true, mailed: true });
}
