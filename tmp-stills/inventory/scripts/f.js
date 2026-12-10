const {boot}=require('./common');
(async()=>{const {p,b,shot,srv}=await boot('?s4=1',{pfx:'F'});
await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.totThrows=500;save.name='Hayden Kelly';save.matches=30;newCareer();const c=career();c.tier=1;c.bank=640;c.wins=9;c.losses=3;c.pts=2400;save.tcWelSeen=1;persist();$('login').hidden=true;TOPS_RB.open('locker');});await p.waitForTimeout(3000);
await p.evaluate(()=>{document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e=>e.remove());});
for(const [t,n] of [['Stats','stats'],['Cards','cards'],['Trophies','trophies']]){try{await p.getByText(t,{exact:true}).first().click({timeout:4000});}catch(e){console.log('ERR',n,e.message.slice(0,50));}await shot('locker_'+n,2200);}
await p.evaluate(()=>TOPS_RB.open('circuit'));await shot('circuit_tab',2200);
console.log('PE',p._pe.slice(0,3));await b.close();srv.close();})();
