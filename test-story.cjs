const {spawn}=require('node:child_process');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=__dirname,port=8765,debug=9256;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));
 fs.readFile(file,(err,data)=>{res.writeHead(err?404:200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(err?'Not found':data);});
}).listen(port);
const browser=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
 '--headless=new','--disable-extensions','--disable-background-networking','--enable-unsafe-swiftshader',
 '--remote-debugging-port='+debug,'--user-data-dir='+fs.mkdtempSync(path.join(os.tmpdir(),'deep-edge-')),
 'http://localhost:'+port+'/story.html'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let target;
 for(let i=0;i<60&&!target;i++){
  try{target=(await (await fetch('http://localhost:'+debug+'/json/list')).json()).find(t=>t.type==='page'&&t.url.includes('story.html'));}catch{}
  if(!target)await delay(250);
 }
 if(!target)throw Error('No browser target');
 const ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map(),errors=[];let id=0;
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''));};
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 const call=(method,params={})=>new Promise(r=>{const n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method,params}));});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw Error(JSON.stringify(r.result.exceptionDetails));return r.result?.result?.value;};
 await call('Runtime.enable');
 for(let i=0;i<60;i++){if(await evaluate("!!document.querySelector('#story-canvas canvas') && document.querySelector('#story-help').textContent.includes('1 / 2 / 3')"))break;await delay(250);}
 const fontLoaded=await evaluate("document.fonts.load('16px YuyuTeukga','은율').then(f=>f.length>0 && f.every(x=>x.status==='loaded'))");
 if(!fontLoaded)throw Error('YuyuTeukga font did not load');
 if(process.env.STORY_SCREENSHOT){
  const shot=await call('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(process.env.STORY_SCREENSHOT,Buffer.from(shot.result.data,'base64'));
 }
 const result=await evaluate(`(()=>{
 const key=k=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:k===' '?'Space':k,bubbles:true}));
 const name=()=>document.querySelector('#story-name').textContent;
 const trace=[];key('1');
 for(let i=0;i<105;i++){
  key('Enter');let n=name();
  if(n==='경로 선택'){key('2');key('1');key('2');key('3');}
  if(n==='협력 키 이벤트'){key('q');key('e');key('r');}
  if(n==='박사를 미행할 인물'){key('1');}
  if(i%10===0||i>98)trace.push([i,n,document.querySelector('#story-count').textContent]);
  key('Enter');
 }
 return {trace,save:JSON.parse(localStorage.getItem('deep-story-v1')),name:name()};
 })()`);
 console.log(JSON.stringify({result,errors},null,2));ws.close();
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{browser.kill();server.close();});
