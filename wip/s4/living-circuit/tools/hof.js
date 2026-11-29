// Runs Career's own hallOfFame(rows, me) (tc/living.js on car-s4-living) on the real tops_history rows + your S3 summary from the capture.
const vm=require('vm'),fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');const L=JSON.parse(fs.readFileSync(process.argv[3]));
const rows=JSON.parse(fs.readFileSync('hrows.json'));
const win={TOPS_S4FLAG:1,location:{search:'?s4=1'},addEventListener(){},dispatchEvent(){}};const ctx={window:win,self:win,console,setTimeout,location:win.location,document:{addEventListener(){}},localStorage:{getItem(){return null},setItem(){}}};ctx.globalThis=ctx;vm.createContext(ctx);
try{vm.runInContext(src,ctx)}catch(e){console.log('load',e.message)}
const T=win.TOPS_LIVING||ctx.TOPS_LIVING;if(!T||!T.hallOfFame){console.log('no API',Object.keys(win));process.exit(1)}
const s=L.summary;const me={name:'Hayden Kelly',current:4,seasons:[{s:3,level:s.level,titles:s.titles,bestLeg:s.bestLeg,n180:s.n180,hiCheckout:L.hiCheckout||null,worldsFurthest:s.worldsFurthest}]};
const H=T.hallOfFame(rows,me);fs.writeFileSync('hof.json',JSON.stringify(H,null,1));console.log(JSON.stringify(H).slice(0,1500));
