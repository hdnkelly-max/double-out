const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const [fn,argsJ,out]=process.argv.slice(2),args=JSON.parse(argsJ);
const srv=http.createServer((q,r)=>{fs.readFile(path.join(__dirname,q.url.split('?')[0]),(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('Content-Type',q.url.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8');r.end(d)})}).listen(8090,async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 await p.goto('http://localhost:8090/rt2.html');const d=await p.evaluate(([f,a])=>window[f](...a),[fn,args]);fs.writeFileSync(out,Buffer.from(d.split(',')[1],'base64'));await b.close();srv.close();console.log('ok',out)});
