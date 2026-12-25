// "Can't reach the server" on the login screen has a Try again button.
//  1 the server can't be reached: the message and the button show
//  2 a double tap is one boot (one request for the sign-in library), and the button is off while it runs
//  3 when the server answers (no session) the login screen is clean: no message, no button
// usage: node tests/login-retry.js [dir]
const {chromium}=require('playwright');const path=require('path');
const dir=path.resolve(process.argv[2]||path.resolve(__dirname,'..'));
(async()=>{const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 const b=await chromium.launch({args:['--use-gl=swiftshader','--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:390,height:844}});
 let lib=0,mode='down';
 await p.route(/googleapis|gstatic|supabase\.co\/(rest|auth|realtime)/,r=>r.abort());
 await p.route(/jsdelivr.*supabase/,async r=>{lib++;if(mode==='down')return r.abort();await new Promise(x=>setTimeout(x,700));r.fulfill({contentType:'text/javascript',body:"window.supabase={createClient:function(){return{auth:{getSession:async function(){return{data:{}}},onAuthStateChange:function(){return{data:{subscription:{unsubscribe:function(){}}}}},signInWithOAuth:async function(){return{}}},from:function(){return{select:function(){return{eq:function(){return{maybeSingle:async function(){return{data:null}}}}}}}},rpc:async function(){return{data:{}}},channel:function(){return{on:function(){return this},subscribe:function(){return this}}},removeChannel:function(){}}}};"});});
 await p.goto('file://'+path.resolve(dir,'index.html'));await p.waitForTimeout(800);await p.evaluate(()=>{localStorage.clear();});await p.reload();
 await p.waitForFunction(()=>{const l=document.getElementById('login');return l&&!l.hidden&&/reach the server/.test((document.getElementById('loginStatus')||{}).textContent||'');},null,{timeout:60000}).catch(()=>{});
 const s1=await p.evaluate(()=>{const r=document.getElementById('btnRetry'),st=document.getElementById('loginStatus');return{msg:st&&st.textContent,btn:!!r&&!r.hidden&&r.offsetParent!==null,h:r&&Math.round(r.getBoundingClientRect().height),guest:getComputedStyle(document.getElementById('btnGuest')).display};});
 ok(/reach the server/.test(s1.msg||'')&&s1.btn&&s1.h>=44,'1 message and a Try again button at least 44 px tall',s1);ok(s1.guest==='none','1 the guest door stays hidden',s1);
 await p.waitForFunction(()=>{const l=document.getElementById('loading');return !l||l.hidden||getComputedStyle(l).display==='none'||+getComputedStyle(l).opacity===0;},null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(800);/* the still is of the login door, not the loading cover */
 const cov=await p.evaluate(()=>{const r=document.getElementById('btnRetry'),b=r.getBoundingClientRect(),e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return !(e===r||r.contains(e));});ok(!cov,'1 nothing covers the Try again button (loading cover gone, button is the top element)');
 const n0=lib;await p.screenshot({path:path.resolve(dir,'wip/login_retry_down.png')}).catch(()=>{});
 mode='slow';
 await p.evaluate(()=>{const r=document.getElementById('btnRetry');r.click();r.click();});await p.waitForTimeout(250);
 const mid=await p.evaluate(()=>{const r=document.getElementById('btnRetry');return{dis:r.disabled,txt:r.textContent,st:document.getElementById('loginStatus').textContent};});
 await p.evaluate(()=>document.getElementById('btnRetry').click());
 ok(mid.dis&&/Trying/.test(mid.txt),'2 the button is off while it runs',mid);
 await p.waitForTimeout(2500);ok(lib-n0===1,'2 a double (and triple) tap is one boot, one library request',lib-n0);
 const s3=await p.evaluate(()=>{const r=document.getElementById('btnRetry'),l=document.getElementById('login');return{btn:!r.hidden,login:!l.hidden,msg:document.getElementById('loginStatus').textContent,title:!document.getElementById('title').hidden};});
 /* since gboot (on by default) a server that answers 'no session' sends a new player on to the title as a guest, not back to the login */
 ok((s3.login&&!s3.btn&&!/reach/.test(s3.msg))||(s3.title&&!s3.login),'3 server answered: a clean login, or on to the title as a guest',s3);
 await b.close();
 if(f.length){console.log('FAIL');f.forEach(x=>console.log('- '+x));process.exit(1);}console.log('PASS: Try again shows with the offline message, one tap is one boot, a double tap does not start two, and an answer clears it');})();
