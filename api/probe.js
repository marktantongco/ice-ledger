export default function (req,res){
  const k=process.env.AI_GATEWAY_API_KEY||'';
  res.json({hasKey:!!k, len:k.length, tail:k.slice(-6)})
}
