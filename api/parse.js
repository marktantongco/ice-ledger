export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const text = (req.body && req.body.text || '').trim();
  if (!text) return res.status(200).json({ ok: true });

  // Prefer Vercel OIDC (works with no static key); fall back to an explicit key.
  const bearer = process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!bearer) return res.status(500).json({ error: 'no gateway credential' });

  const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${bearer}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Convert a product order phrase to JSON {"cc":number|null,"plastic":boolean}. ' +
            '1cc = 0.01g of product. A sachet weighs 0.36g and sits on top of the product. ' +
            '"half g" = 50cc. "1g" = 100cc. If a scale reading is given WITH a sachet, ' +
            'cc = round((reading - 0.36) * 100). Without a sachet, cc = round(reading * 100). ' +
            'Default plastic to true when unstated. JSON only.'
        },
        { role: 'user', content: text }
      ]
    })
  });

  if (!r.ok) return res.status(502).json({ error: 'gateway error', status: r.status });
  try {
    const j = await r.json();
    const out = JSON.parse(j.choices[0].message.content);
    return res.status(200).json({ cc: Math.round(out.cc) || null, plastic: !!out.plastic });
  } catch {
    return res.status(502).json({ error: 'bad model output' });
  }
}
