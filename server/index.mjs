import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, createHash, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, createReadStream } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(readFileSync(new URL('../src/catalog.json', import.meta.url), 'utf8'));
const collections = ['cart','orders','menu_items','settings','notifications','chat_messages','reviews','truck_design','theme_settings','favorites','invitations','promos','location_settings','language_settings'];
const personal = new Set(['cart','theme_settings','favorites','invitations','language_settings']);
const global = new Set(['menu_items','settings','truck_design','promos','location_settings']);
const ownerCollections = new Set(['orders','chat_messages','reviews']);
const statuses = ['Принят','Готовится','Готов','Выдан'];
const pickupLabels = {asap:'Как можно скорее','15':'Через 15 мин','30':'Через 30 мин','45':'Через 45 мин'};
const mime = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'};
const SESSION_SECONDS = 30 * 86400;
const OWNER_SECONDS = 8 * 3600;
const now = () => Math.floor(Date.now()/1000);
const label = () => new Date().toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'America/Los_Angeles'});
const hash = token => createHash('sha256').update(token).digest('hex');
class HttpError extends Error { constructor(status, message) { super(message); this.status=status; } }
const fail = (status,msg) => { throw new HttpError(status,msg); };
const object = x => !!x && typeof x==='object' && !Array.isArray(x);
function string(x,max=200,required=true) {
  if(typeof x!=='string') fail(400,'Некорректное текстовое поле');
  const s=x.trim();
  if(s.length>max || (required&&!s)) fail(400,'Некорректная длина поля');
  return s;
}
function int(x,min,max) { if(!Number.isSafeInteger(x)||x<min||x>max) fail(400,'Некорректное число');return x; }
function bool(x){if(typeof x!=='boolean')fail(400,'Некорректное значение');return x}
function oneOf(x,values){if(!values.includes(x))fail(400,'Недопустимое значение');return x}
function recordValue(row){return {id:row.id,value:JSON.parse(row.value)}}

export function createFoodtracServer({
  dbPath = process.env.FOODTRAC_DB_PATH || resolve(project,'data/foodtrac.sqlite'),
  ownerUsername = process.env.FOODTRAC_OWNER_USERNAME || 'owner',
  ownerPassword = process.env.FOODTRAC_OWNER_PASSWORD || '',
  secureCookies = process.env.FOODTRAC_SECURE_COOKIES === '1' || process.env.NODE_ENV === 'production',
  allowedOrigin = process.env.FOODTRAC_ORIGIN || '',
  dist = resolve(project,'dist')
}={}) {
  if(ownerPassword && ownerPassword.length < 12) throw new Error('FOODTRAC_OWNER_PASSWORD must be at least 12 characters.');
  if(dbPath!==':memory:')mkdirSync(dirname(resolve(dbPath)),{recursive:true,mode:0o700});
  const db=new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL, owner_until INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, collection TEXT NOT NULL, scope TEXT NOT NULL, value TEXT NOT NULL, idem TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS records_collection_scope ON records(collection,scope,created_at);
    CREATE UNIQUE INDEX IF NOT EXISTS records_idem ON records(collection,scope,idem) WHERE idem IS NOT NULL;
    CREATE TABLE IF NOT EXISTS counters(name TEXT PRIMARY KEY, value INTEGER NOT NULL);
    INSERT OR IGNORE INTO counters(name,value) VALUES ('orders',1041);
  `);
  const salt=randomBytes(16);
  const expectedPassword=scryptSync(ownerPassword||randomBytes(24).toString('hex'),salt,64);
  const loginAttempts=new Map();
  const getSessionRow=db.prepare('SELECT * FROM sessions WHERE hash=? AND expires_at>?');
  function readSession(req,res,create=false){
    const raw=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('foodtrac_session='))?.slice('foodtrac_session='.length);
    let row=raw&&/^[a-f0-9]{64}$/.test(raw)?getSessionRow.get(hash(raw),now()):null;
    if(!row&&create){
      const token=randomBytes(32).toString('hex');
      const sid=hash(token);
      db.prepare('INSERT INTO sessions(hash,expires_at,owner_until) VALUES(?,?,0)').run(sid,now()+SESSION_SECONDS);
      res.setHeader('Set-Cookie',`foodtrac_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SECONDS}${secureCookies?'; Secure':''}`);
      row=getSessionRow.get(sid,now());
    }
    if(!row)fail(401,'Сессия истекла. Обновите страницу.');
    return {id:row.hash,scope:'guest:'+row.hash,owner:!!ownerPassword&&row.owner_until>now()};
  }
  function authRole(session,role){
    if(role!=='guest'&&role!=='owner')fail(400,'Неизвестная роль');
    if(role==='owner'&&!session.owner)fail(403,'Войдите как владелец');
    return role;
  }
  function tx(fn){db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e}}
  function selectScoped(c,scope){return db.prepare('SELECT * FROM records WHERE collection=? AND scope=? ORDER BY created_at ASC,rowid ASC').all(c,scope)}
  function selectVisible(c,s,role){
    if(!collections.includes(c))fail(400,'Неизвестная коллекция');
    if(personal.has(c))return selectScoped(c,s.scope);
    if(global.has(c))return selectScoped(c,'truck');
    if(c==='notifications')return selectScoped(c,role==='owner'?'owner':s.scope);
    if(ownerCollections.has(c))return role==='owner'?db.prepare('SELECT * FROM records WHERE collection=? ORDER BY created_at ASC,rowid ASC').all(c):selectScoped(c,s.scope);
    fail(400,'Неизвестная коллекция');
  }
  function insert(c,scope,value,idem=null){
    if(idem){const cached=db.prepare('SELECT * FROM records WHERE collection=? AND scope=? AND idem=?').get(c,scope,idem);if(cached)return cached;}
    const id=randomUUID(),ts=Date.now();
    db.prepare('INSERT INTO records(id,collection,scope,value,idem,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(id,c,scope,JSON.stringify(value),idem,ts,ts);
    return db.prepare('SELECT * FROM records WHERE id=?').get(id);
  }
  function update(row,value){
    db.prepare('UPDATE records SET value=?,updated_at=? WHERE id=?').run(JSON.stringify(value),Date.now(),row.id);
    return db.prepare('SELECT * FROM records WHERE id=?').get(row.id);
  }
  function getVisible(c,id,s,role){
    const row=db.prepare('SELECT * FROM records WHERE collection=? AND id=?').get(c,string(id,64));
    if(!row)fail(404,'Запись не найдена');
    const allowed=personal.has(c)?row.scope===s.scope:global.has(c)?row.scope==='truck':c==='notifications'?row.scope===(role==='owner'?'owner':s.scope):ownerCollections.has(c)&&(role==='owner'||row.scope===s.scope);
    if(!allowed)fail(404,'Запись не найдена');
    return row;
  }
  function latest(c,scope){const rows=selectScoped(c,scope);return rows.at(-1)}
  const truckOpen=()=>{const r=latest('settings','truck');return !r||recordValue(r).value.open!==false};
  function effectiveDishes(){
    const map=new Map(catalog.dishes.map(d=>[d.id,{...d,available:d.available!==false}]));
    for(const row of selectScoped('menu_items','truck')){
      const v=recordValue(row).value;
      if(v.deleted){map.delete(v.dishId);continue}
      if(v.custom)map.set(v.dishId,{...v,id:v.dishId,available:v.available!==false});
      else if(map.has(v.dishId))map.set(v.dishId,{...map.get(v.dishId),...v,available:v.available??map.get(v.dishId).available});
    }
    return map;
  }
  function effectivePromos(){
    const map=new Map(catalog.promos.map(p=>[p.code,p]));
    for(const row of selectScoped('promos','truck')){const v=recordValue(row).value;if(v.deleted)map.delete(v.code);else map.set(v.code,v)}
    return map;
  }
  function note(scope,audience,kind,text,order){
    const v=recordValue(order).value;
    insert('notifications',scope,{audience,kind,text,orderId:order.id,orderNumber:v.number,read:false,createdLabel:label()});
  }
  function admin(c,role){if(!global.has(c)||role!=='owner')fail(403,'Только владелец может изменить эти данные')}
  function clean(c,v,role){
    if(!object(v))fail(400,'Некорректные данные');
    if(c==='cart'){
      if(role!=='guest')fail(403,'Корзина доступна гостю');
      const dishId=string(v.dishId,120),d=effectiveDishes().get(dishId);
      if(!truckOpen())fail(409,'Трак сейчас закрыт');
      if(!d||d.available===false)fail(409,'Блюдо временно недоступно');
      return {dishId,qty:int(v.qty,1,99),notes:string(v.notes??'',500,false)};
    }
    if(c==='favorites')return {targetId:string(v.targetId,120),kind:oneOf(v.kind,['dish','truck'])};
    if(c==='theme_settings')return {mode:oneOf(v.mode,['light','dark']),accent:oneOf(v.accent,['#E63946','#9B5CFF','#2EC4A6','#FFB020']),minimalist:bool(v.minimalist??false)};
    if(c==='language_settings')return {lang:oneOf(v.lang,['ru','en','es'])};
    admin(c,role);
    if(c==='settings')return {open:bool(v.open)};
    if(c==='location_settings')return {visible:bool(v.visible),updatedLabel:label()};
    if(c==='truck_design'){
      const color=x=>{if(typeof x!=='string'||!/^#[0-9a-f]{6}$/i.test(x))fail(400,'Некорректный цвет');return x};
      return {body:color(v.body),awning:color(v.awning),logo:oneOf(v.logo,['cat','heart','paw','star']),name:string(v.name,80),slogan:string(v.slogan??'',200,false)};
    }
    if(c==='promos')return {code:string(v.code,40).toUpperCase(),discount:int(v.discount,1,90),minOrder:int(v.minOrder??0,0,1000000),active:bool(v.active??true),custom:bool(v.custom??false),deleted:bool(v.deleted??false)};
    if(c==='menu_items'){
      const out={dishId:string(v.dishId,120)};
      const fields={name:120,desc:750,category:40,allergens:250,portion:40,time:40,tint:20,accent:20};
      for(const [key,max] of Object.entries(fields))if(v[key]!==undefined)out[key]=string(v[key],max,key==='name'||key==='category');
      for(const key of ['custom','deleted','available','popular'])if(v[key]!==undefined)out[key]=bool(v[key]);
      if(v.price!==undefined)out.price=int(v.price,1,1000000);
      if(v.icon!==undefined)out.icon=oneOf(v.icon,['burger','taco','drink','dessert','vegan']);
      if(v.rating!==undefined){if(typeof v.rating!=='number'||!Number.isFinite(v.rating)||v.rating<0||v.rating>5)fail(400,'Некорректный рейтинг');out.rating=v.rating}
      for(const key of ['tags','ingredients'])if(v[key]!==undefined){if(!Array.isArray(v[key])||v[key].length>30)fail(400,'Некорректный список');out[key]=v[key].map(x=>string(x,100))}
      if(out.custom&&!out.deleted&&(!out.name||!out.price||!out.category))fail(400,'Укажите название, цену и категорию');
      if(!out.custom&&!catalog.dishes.some(d=>d.id===out.dishId))fail(400,'Неизвестное блюдо');
      return out;
    }
    fail(403,'Запись нельзя изменять напрямую');
  }
  function createRecord(c,v,s,role,idem){
    if(c==='chat_messages'){
      const order=getVisible('orders',v.orderId,s,role);
      const ov=recordValue(order).value;
      const text=string(v.text,2000);
      const cached=idem&&db.prepare('SELECT * FROM records WHERE collection=? AND scope=? AND idem=?').get(c,order.scope,idem);
      if(cached)return recordValue(cached);
      const created=insert(c,order.scope,{orderId:order.id,orderNumber:ov.number,sender:role,text,createdLabel:label()},idem);
      note(role==='guest'?'owner':order.scope,role==='guest'?'owner':'guest','chat',`${role==='guest'?'Гость':'Трак'}: ${text}`,order);
      return recordValue(created);
    }
    if(c==='reviews'){
      if(role!=='guest')fail(403,'Отзыв может оставить только гость');
      const order=getVisible('orders',v.orderId,s,role),ov=recordValue(order).value;
      if(ov.status!==3)fail(409,'Отзыв доступен после выдачи заказа');
      const old=selectScoped('reviews',s.scope).find(r=>recordValue(r).value.orderId===order.id);
      if(old)return recordValue(old);
      const review=insert(c,s.scope,{orderId:order.id,orderNumber:ov.number,name:ov.name,rating:int(v.rating,1,5),text:string(v.text,2000),createdLabel:label()},idem);
      note('owner','owner','review','Новый отзыв',order);return recordValue(review);
    }
    if(!['cart','favorites','theme_settings','language_settings',...global].includes(c))fail(403,'Запись нельзя создать напрямую');
    const value=clean(c,v,role),scope=personal.has(c)?s.scope:'truck';
    const rows=selectScoped(c,scope);
    const key={cart:'dishId',favorites:'targetId',menu_items:'dishId',promos:'code'}[c];
    const match=key?rows.find(r=>{let old=recordValue(r).value;return old[key]===value[key]&&(c!=='favorites'||old.kind===value.kind)}):rows.at(-1);
    if(match)return recordValue(update(match,value));
    if(rows.length>=500)fail(409,'Достигнут лимит записей');
    return recordValue(insert(c,scope,value,idem));
  }
  function replaceRecord(c,id,v,s,role){
    const row=getVisible(c,id,s,role);
    const previous=recordValue(row).value;
    if(c==='notifications')return recordValue(update(row,{...previous,read:bool(v.read)}));
    if(c==='reviews'){if(role!=='owner')fail(403,'Только владелец может ответить');return recordValue(update(row,{...previous,reply:string(v.reply,2000)}))}
    if(!['cart','favorites','theme_settings','language_settings',...global].includes(c))fail(403,'Запись нельзя менять напрямую');
    const value=clean(c,v,role);
    const key={cart:'dishId',favorites:'targetId',menu_items:'dishId',promos:'code'}[c];
    if(key&&value[key]!==previous[key])fail(400,'Нельзя изменить идентификатор');
    return recordValue(update(row,value));
  }
  function checkout(s,role,args){
    if(role!=='guest')fail(403,'Заказ оформляет гость');
    const idem=string(args.idempotency_key,128);
    const old=db.prepare("SELECT * FROM records WHERE collection='orders' AND scope=? AND idem=?").get(s.scope,idem);
    if(old)return recordValue(old);
    if(!truckOpen())fail(409,'Трак сейчас закрыт');
    const name=string(args.name,80),phone=string(args.phone,40),digits=phone.replace(/\D/g,'');
    if(digits.length<7||digits.length>15||!/^\+?[\d\s().-]+$/.test(phone))fail(400,'Укажите корректный телефон');
    const cart=selectScoped('cart',s.scope);
    if(!cart.length)fail(409,'Корзина пуста');
    const menu=effectiveDishes(),items=cart.map(r=>{
      const v=recordValue(r).value,d=menu.get(v.dishId);
      if(!d||d.available===false)fail(409,'Одно из блюд больше недоступно. Обновите корзину.');
      return {dishId:d.id,name:d.name,qty:int(v.qty,1,99),price:int(d.price,1,1000000),notes:v.notes||''};
    });
    const subtotal=items.reduce((sum,it)=>sum+it.price*it.qty,0);
    const promo=args.promoCode?effectivePromos().get(string(args.promoCode,40).toUpperCase()):null;
    if(args.promoCode&&(!promo||!promo.active||subtotal<promo.minOrder))fail(409,'Промокод больше недоступен. Проверьте корзину.');
    const discount=promo?Math.round(subtotal*promo.discount/100):0,total=subtotal-discount+30;
    if(int(args.expectedTotal,1,Number.MAX_SAFE_INTEGER)!==total)fail(409,'Цена изменилась. Проверьте корзину и подтвердите заказ снова.');
    const num=db.prepare("UPDATE counters SET value=value+1 WHERE name='orders' RETURNING value").get().value;
    // Unique non-predictable pickup code, independent of order number.
    const code=randomBytes(4).toString('hex').toUpperCase();
    const value={number:'#FT-'+num,code,status:0,items,total,subtotal,discount,name,phone,pickup:pickupLabels[oneOf(args.pickup,Object.keys(pickupLabels))],payment:oneOf(args.payment,['Картой','Наличные']),paymentStatus:'unpaid',comment:string(args.comment??'',500,false),promoCode:promo?.code,createdLabel:label(),createdAt:new Date().toISOString()};
    const created=insert('orders',s.scope,value,idem);
    db.prepare("DELETE FROM records WHERE collection='cart' AND scope=?").run(s.scope);
    note('owner','owner','order',`Новый заказ ${value.number}`,created);
    return recordValue(created);
  }
  function advance(s,role,args){
    if(role!=='owner')fail(403,'Только владелец меняет статус заказа');
    const row=getVisible('orders',args.id,s,role),v=recordValue(row).value;
    if(v.status!==int(args.expectedStatus,0,2))fail(409,'Статус уже изменился. Обновите заказы.');
    const updated=update(row,{...v,status:v.status+1});
    note(row.scope,'guest','status',`Заказ ${v.number}: статус изменён на «${statuses[v.status+1]}»`,updated);
    return recordValue(updated);
  }
  function action(s,role,type,args){
    if(!object(args))fail(400,'Некорректный запрос');
    const c=args.collection;
    if(type==='records.snapshot')return Object.fromEntries(collections.map(k=>[k,{records:selectVisible(k,s,role).slice(-500).map(recordValue)}]));
    if(type==='records.list'){const n=Math.min(500,Math.max(1,Number(args.limit)||100));return {records:selectVisible(c,s,role).slice(-n).map(recordValue)}}
    return tx(()=>{
      if(type==='orders.checkout')return checkout(s,role,args);
      if(type==='orders.advance')return advance(s,role,args);
      if(!collections.includes(c))fail(400,'Неизвестная коллекция');
      if(type==='records.create'){if(!object(args.value))fail(400,'Некорректные данные');return createRecord(c,args.value,s,role,args.idempotency_key?string(args.idempotency_key,128):null)}
      if(type==='records.replace'){if(!object(args.value))fail(400,'Некорректные данные');return replaceRecord(c,args.id,args.value,s,role)}
      if(type==='records.delete'){const row=getVisible(c,args.id,s,role);if(!(c==='cart'||c==='favorites'||(c==='menu_items'&&role==='owner')))fail(403,'Запись нельзя удалить');db.prepare('DELETE FROM records WHERE id=?').run(row.id);return {}}
      fail(400,'Неизвестное действие');
    })
  }
  function checkOrigin(req){
    const origin=req.headers.origin;
    if(!origin)return;
    const expected=allowedOrigin||`${secureCookies?'https':'http'}://${req.headers.host}`;
    if(origin!==expected)fail(403,'Запрос с другого сайта запрещён');
  }
  async function body(req){
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail(415,'Требуется JSON');
    let n=0;const chunks=[];
    for await(const ch of req){n+=ch.length;if(n>65536)fail(413,'Запрос слишком большой');chunks.push(ch)}
    try{const v=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!object(v))fail(400,'Некорректный JSON');return v}
    catch(e){if(e instanceof HttpError)throw e;fail(400,'Некорректный JSON')}
  }
  function respond(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
  function throttle(ip){
    const t=Date.now();
    for(const [k,v] of loginAttempts)if(t-v.since>300000)loginAttempts.delete(k);
    const old=loginAttempts.get(ip)||{since:t,attempts:0};
    if(old.attempts>=5)fail(429,'Слишком много попыток входа. Подождите 5 минут.');
    old.attempts++;loginAttempts.set(ip,old);
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','same-origin');
    res.setHeader('X-Frame-Options','DENY');
    try{
      const url=new URL(req.url,'http://localhost'),pathname=url.pathname;
      if(pathname.startsWith('/api/')){
        if(pathname==='/api/health'&&req.method==='GET')return respond(res,200,{data:{ok:true,ownerConfigured:!!ownerPassword}});
        if(pathname==='/api/session'&&req.method==='GET'){const session=readSession(req,res,true);return respond(res,200,{data:{ownerAuthenticated:session.owner,ownerConfigured:!!ownerPassword}})}
        if(req.method!=='POST')fail(405,'Метод не поддерживается');
        checkOrigin(req);
        const input=await body(req),s=readSession(req,res);
        if(pathname==='/api/login'){
          if(!ownerPassword)fail(503,'Вход владельца не настроен на сервере');
          const ip=req.socket.remoteAddress||'unknown';
          throttle(ip);
          const username=string(input.username,100),password=input.password;
          if(typeof password!=='string'||password.length<1||password.length>256)fail(400,'Некорректный пароль');
          const actual=scryptSync(password,salt,64);
          if(!timingSafeEqual(actual,expectedPassword)||username!==ownerUsername)fail(401,'Неверное имя пользователя или пароль');
          loginAttempts.delete(ip);
          db.prepare('UPDATE sessions SET owner_until=? WHERE hash=?').run(now()+OWNER_SECONDS,s.id);
          return respond(res,200,{data:{ownerAuthenticated:true,ownerConfigured:true}});
        }
        if(pathname==='/api/logout'){
          db.prepare('UPDATE sessions SET owner_until=0 WHERE hash=?').run(s.id);
          return respond(res,200,{data:{ownerAuthenticated:false,ownerConfigured:!!ownerPassword}});
        }
        if(pathname==='/api/actions'){
          const role=authRole(s,input.role);
          return respond(res,200,{data:action(s,role,input.action,input.args??{})});
        }
        fail(404,'API не найдено');
      }
      if(req.method!=='GET'&&req.method!=='HEAD')fail(405,'Метод не поддерживается');
      const base=resolve(dist);let target=resolve(base,'.'+decodeURIComponent(pathname));
      if(target!==base&&!target.startsWith(base+sep))fail(404,'Файл не найден');
      if(!statSync(target,{throwIfNoEntry:false})?.isFile()){
        if(extname(pathname))fail(404,'Файл не найден');
        target=resolve(base,'index.html');
      }
      if(!statSync(target,{throwIfNoEntry:false})?.isFile())fail(503,'Сначала выполните npm run build');
      res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
      const headers={'Content-Type':mime[extname(target)]||'application/octet-stream','Cache-Control':target.includes(sep+'assets'+sep)?'public, max-age=31536000, immutable':'no-cache'};
      res.writeHead(200,headers);
      if(req.method==='HEAD')return res.end();
      createReadStream(target).pipe(res);
    }catch(e){if(res.headersSent){res.destroy();return}const status=e instanceof HttpError?e.status:500;if(status===500)console.error('Foodtrac server error:',e.message);respond(res,status,{error:status===500?'Ошибка сервера':e.message})}
  });
  return {server,db,close:()=>new Promise((resolveClose,reject)=>server.close(err=>{db.close();err?reject(err):resolveClose()}))};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT)||8787;
  const {server}=createFoodtracServer();
  server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`Foodtrac server: http://${process.env.HOST||'127.0.0.1'}:${port}`));
}
