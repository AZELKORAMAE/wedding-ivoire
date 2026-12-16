const {test} = require('node:test');
const assert = require('node:assert/strict');
const handle = require('../api/rsvp');

const host = 'invite.example';
const guest = {firstName:' Lina ',lastName:'El Amrani'};
async function submit({method='POST',body=guest,ip='192.0.2.1',headers={}}={}) {
  const req = {method, body, headers:{
    host, origin:'https://' + host, 'x-real-ip':ip, 'content-type':'application/json', ...headers
  }};
  const res = {
    setHeader(){}, status(code){this.code=code;return this;},
    json(data){assert.deepEqual(data, {accepted:this.code===200});return this.code;}
  };
  return handle(req,res);
}
test('Only valid confirmations reach the configured recipient', async t => {
  const request = t.mock.method(global,'fetch', async () =>
    Response.json({messages:[{id:'test',message_status:'accepted'}]}));
  delete process.env.WHATSAPP_TOKEN;
  assert.equal(await submit(),503);
  Object.assign(process.env, {
    WHATSAPP_TO:'+12025550123', WHATSAPP_PHONE_NUMBER_ID:'12345', WHATSAPP_TOKEN:'mock',
    WHATSAPP_TEMPLATE:'confirmation_mariage', WHATSAPP_LANGUAGE:'fr'
  });
  assert.equal(await submit({method:'GET'}),405);
  assert.equal(await submit({headers:{origin:'https://another.example'}}),403);
  assert.equal(await submit({headers:{'content-type':'text/plain'}}),415);
  for (const lastName of [' ',null,4,'123','Hello\nworld','Z'.repeat(51)]) {
    assert.equal(await submit({body:{...guest,lastName}}),400);
  }
  assert.equal(request.mock.callCount(),0);
  const body = {...guest, to:'forged'};
  assert.deepEqual(await Promise.all([submit({body}), submit({body})]),[200,200]);
  assert.equal(request.mock.callCount(),1);
  const [url,options] = request.mock.calls[0].arguments;
  assert.equal(url,'https://graph.facebook.com/v23.0/12345/messages');
  const message=JSON.parse(options.body);
  assert.equal(message.to, '12025550123');
  assert.equal(message.template.name,'confirmation_mariage');
  assert.deepEqual(message.template.components[0].parameters.map(p=>p.text),['Lina','El Amrani']);
  assert.equal(await submit({body:{firstName:'وِصال', lastName:"O’Neil"}}),200);
  for(let i=0;i<7;i++) assert.equal(await submit(),200);
  assert.equal(await submit(),429);
  const ip='192.0.2.2';
  request.mock.mockImplementation(async()=>new Response(null,{status:401}));
  assert.equal(await submit({ip}),502);
  request.mock.mockImplementation(async()=>Response.json({}));
  assert.equal(await submit({ip}),502);
  request.mock.mockImplementation(async()=>{throw Error('timeout');});
  assert.equal(await submit({ip}),504);
});
