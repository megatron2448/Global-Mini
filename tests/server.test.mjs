import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createFoodtracServer} from '../server/index.mjs';

test('Real HTTP API and persistent SQLite database',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'foodtrac-test-'));
  const options={dbPath:join(dir,'test.sqlite'),ownerUsername:'test-owner',ownerPassword:'local-test-password-123'};
  let instance,base;
  async function start(){
    instance=createFoodtracServer(options);
    await new Promise(resolve=>instance.server.listen(0,'127.0.0.1',resolve));
    base='http://127.0.0.1:'+instance.server.address().port;
  }
  function client(){
    let cookie='';
    const request=async(path,payload,status=200,extra={})=>{
      const res=await fetch(base+'/api/'+path,{headers:{...(cookie?{Cookie:cookie}:{}),...(payload===undefined?{}:{'Content-Type':'application/json'}),...extra},...(payload===undefined?{}:{method:'POST',body:JSON.stringify(payload)})});
      if(res.headers.get('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
      const body=await res.json();
      assert.equal(res.status,status,JSON.stringify(body));
      return {body,headers:res.headers};
    };
    const act=async(action,args={},role='guest',status=200)=>(await request('actions',{action,args,role},status)).body.data;
    return {request,act,async snapshot(role='guest'){return act('records.snapshot',{},role)}};
  }
  try{
    await start();
    const a=client(),b=client(),owner=client();
    const snap=await a.request('session');
    assert.match(snap.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
    await b.request('session');await owner.request('session');
    let order;
    const cart={collection:'cart',value:{dishId:'cheshire-burger',qty:2,notes:'Test notes',price:1}};
    const checkout={idempotency_key:'test-checkout',name:'Test Guest',phone:'2135550100',pickup:'asap',payment:'Картой',comment:'Test order',promoCode:'CHESHIRE10',expectedTotal:732};
    await t.test('Session required and guest cannot impersonate owner',async()=>{
      await client().request('actions',{role:'guest',action:'records.snapshot'},401);
      await a.act('records.snapshot',{},'owner',403);
      await a.act('records.create',{collection:'settings',value:{open:false}},'guest',403);
      await a.act('records.create',{collection:'orders',value:{total:1,status:3}},'guest',403);
    });
    await t.test('Cross-origin writes rejected',async()=>{
      await a.request('actions',{role:'guest',action:'records.snapshot'},403,{Origin:'https://example.invalid'});
    });
    await t.test('Cart data isolated and arbitrary price ignored',async()=>{
      await a.act('records.create',cart);
      assert.equal((await a.snapshot()).cart.records[0].value.price,undefined);
      assert.equal((await b.snapshot()).cart.records.length,0);
      await b.act('records.replace',{...cart,id:(await a.snapshot()).cart.records[0].id},'guest',404);
    });
    await t.test('Checkout rejects changed price and invalid phone without losing cart',async()=>{
      await a.act('orders.checkout',{...checkout,expectedTotal:1},'guest',409);
      await a.act('orders.checkout',{...checkout,phone:'bad'},'guest',400);
      assert.equal((await a.snapshot()).cart.records.length,1);
    });
    await t.test('Checkout computes totals, stores once, clears cart, creates owner notification',async()=>{
      order=await a.act('orders.checkout',checkout);
      assert.equal(order.value.total,732);assert.equal(order.value.subtotal,780);assert.equal(order.value.discount,78);
      assert.equal(order.value.paymentStatus,'unpaid');assert.equal(order.value.status,0);
      assert.equal((await a.act('orders.checkout',checkout)).id,order.id);
      assert.equal((await a.snapshot()).orders.records.length,1);
      assert.equal((await a.snapshot()).cart.records.length,0);
      assert.equal((await b.snapshot()).orders.records.length,0);
    });
    await t.test('Wrong password refused; valid owner can see orders and notifications',async()=>{
      await owner.request('login',{username:'test-owner',password:'incorrect'},401);
      await owner.request('login',{username:options.ownerUsername,password:options.ownerPassword});
      const s=await owner.snapshot('owner');assert.equal(s.orders.records[0].id,order.id);assert.equal(s.notifications.records.length,1);
    });
    await t.test('Guest cannot alter status or review undelivered order or use another order',async()=>{
      await a.act('orders.advance',{id:order.id,expectedStatus:0},'guest',403);
      await a.act('records.replace',{collection:'orders',id:order.id,value:{status:3}},'guest',403);
      await a.act('records.create',{collection:'reviews',value:{orderId:order.id,rating:5,text:'Test'}},'guest',409);
      await b.act('records.create',{collection:'chat_messages',value:{orderId:order.id,text:'Other guest'}},'guest',404);
    });
    await t.test('Only owner moves order forward; stale transition rejected; guest gets notifications',async()=>{
      for(let i=0;i<3;i++)assert.equal((await owner.act('orders.advance',{id:order.id,expectedStatus:i},'owner')).value.status,i+1);
      await owner.act('orders.advance',{id:order.id,expectedStatus:0},'owner',409);
      assert.equal((await a.snapshot()).notifications.records.length,3);
      assert.equal((await b.snapshot()).notifications.records.length,0);
    });
    await t.test('Chat sender set on server; review and owner reply saved',async()=>{
      const msg=await a.act('records.create',{collection:'chat_messages',value:{orderId:order.id,text:'Thank you',sender:'owner'}});
      assert.equal(msg.value.sender,'guest');
      const reply=await owner.act('records.create',{collection:'chat_messages',value:{orderId:order.id,text:'Welcome'}},'owner');
      assert.equal(reply.value.sender,'owner');
      assert.equal((await a.snapshot()).chat_messages.records.length,2);
      const review=await a.act('records.create',{collection:'reviews',value:{orderId:order.id,rating:5,text:'Great'}});
      assert.equal((await owner.act('records.replace',{collection:'reviews',id:review.id,value:{reply:'Thanks'}},'owner')).value.reply,'Thanks');
    });
    await t.test('Owner edits price; closed truck refuses new order',async()=>{
      await owner.act('records.create',{collection:'menu_items',value:{dishId:'cheshire-burger',price:450}},'owner');
      await b.act('records.create',{collection:'cart',value:{dishId:'cheshire-burger',qty:1}});
      await b.act('orders.checkout',{...checkout,promoCode:'',expectedTotal:420},'guest',409);
      await owner.act('records.create',{collection:'settings',value:{open:false}},'owner');
      await b.act('orders.checkout',{...checkout,promoCode:'',expectedTotal:480},'guest',409);
    });
    await t.test('Data and session persist across database restart',async()=>{
      await instance.close();instance=null;await start();
      assert.equal((await a.snapshot()).orders.records[0].value.status,3);
      assert.equal((await a.snapshot()).reviews.records[0].value.reply,'Thanks');
      assert.equal((await b.snapshot()).cart.records.length,1);
      assert.equal((await owner.snapshot('owner')).settings.records[0].value.open,false);
    });
    await t.test('Logout revokes owner permissions; repeated failed logins are throttled',async()=>{
      await owner.request('logout',{});await owner.act('records.snapshot',{},'owner',403);
      for(let i=0;i<5;i++)await owner.request('login',{username:'test-owner',password:'bad'},401);
      await owner.request('login',{username:'test-owner',password:'bad'},429);
    });
  }finally{if(instance)await instance.close();await rm(dir,{recursive:true,force:true})}
});
