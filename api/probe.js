export default function (req,res){res.json({oidc:!!process.env.VERCEL_OIDC_TOKEN, key:!!process.env.AI_GATEWAY_API_KEY})}
