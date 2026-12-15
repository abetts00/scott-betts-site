// Fixed recipient and plain text only. Never log contact information.
module.exports = async function inquiry(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const fail = code => res.status(code).json({sent:false})
  if (req.method !== 'POST') return fail(405)
  if (req.headers['sec-fetch-site'] === 'cross-site') return fail(403)
  if (!req.headers['content-type']?.startsWith('application/json')) return fail(415)
  const body = req.body || {}
  if (body.website) return fail(400)
  const fields = ['name','email','phone','horse','share','msg']
  if (fields.some(k => typeof body[k] !== 'string' || body[k].length > (k === 'msg' ? 3000 : 200))) return fail(400)
  if (!body.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return fail(400)
  const {RESEND_API_KEY, INQUIRY_FROM, INQUIRY_TO} = process.env
  if (!RESEND_API_KEY || !INQUIRY_FROM || !INQUIRY_TO) return fail(503)
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method:'POST', signal:AbortSignal.timeout(9000),
      headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({from:INQUIRY_FROM,to:[INQUIRY_TO],reply_to:body.email,
        subject:'Scott Betts Racing ownership inquiry',
        text:fields.map(k => k+' — '+body[k]).join('\n')})
    })
    if (!response.ok || !(await response.json()).id) return fail(502)
    return res.status(200).json({sent:true})
  } catch {return fail(502)}
}
