const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');const D=path.join(__dirname,'out');
const list=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const srv=http.createServer((q,r)=>{const f=path.join(D,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('Content-Type',f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.js')?'text/javascript; charset=utf-8':f.endsWith('.woff2')?'font/woff2':'application/octet-stream');r.end(d)})}).listen(8091,async()=>{
 const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://localhost:8091/cards.html');
 const o=await p.evaluate(l=>go(l),list);o.forEach((d,i)=>fs.writeFileSync(`out/card_${list[i].id}.jpg`,Buffer.from(d.split(',')[1],'base64')));await b.close();srv.close();console.log('ok',o.length)});
