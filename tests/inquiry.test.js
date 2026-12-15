const test = require('node:test')
const assert = require('node:assert/strict')
const inquiry = require('../api/inquiry')
test('delivery requires valid input, configuration and provider acceptance',async t=>{
  const req = {method:'POST', headers:{'content-type':'application/json'},
    body:{name:'Test',email:'test@example.com',horse:'Example',share:'1%',phone:'',msg:''}}
  const res = {setHeader(){},status(code){this.code=code;return this},json(result){return result.sent}}
  delete process.env.RESEND_API_KEY
  assert.equal(await inquiry(req,res),false)
  assert.equal(res.code,503)
  process.env.RESEND_API_KEY='mock'
  process.env.INQUIRY_FROM='from@example.com'
  process.env.INQUIRY_TO='to@example.com'
  const send = t.mock.method(global,'fetch',async()=>({ok:true,json:async()=>({id:'mock'})}))
  assert.equal(await inquiry({...req,body:{...req.body,email:'invalid'}},res),false)
  assert.equal(send.mock.callCount(),0)
  assert.equal(await inquiry(req,res),true)
  assert.deepEqual(JSON.parse(send.mock.calls[0].arguments[1].body).to,['to@example.com'])
  send.mock.mockImplementation(async()=>({ok:false}))
  assert.equal(await inquiry(req,res),false)
  assert.equal(res.code,502)
})
