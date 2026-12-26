import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFileSync,existsSync} from 'node:fs'
import {createServer} from 'node:http'
import {extname} from 'node:path'
import {createHash} from 'node:crypto'
const slug=JSON.parse(readFileSync('package.json')).name,root='.',live=slug==='count-the-backers'&&process.argv[2]==='--live'
const cfg=existsSync(root+'/vercel.json')?JSON.parse(readFileSync(root+'/vercel.json')):{}
const headers=(cfg.headers||[]).filter(r=>r.source==='/(.*)').flatMap(r=>r.headers)
const server=createServer((req,res)=>{
 let path=req.url==='/'?'/index.html':req.url
 if(!existsSync(root+'/dist'+path)||path.includes('..')){res.writeHead(404);res.end();return}
 for(const h of headers)res.setHeader(h.key,h.value)
 res.setHeader('content-type',({'.css':'text/css','.js':'text/javascript','.html':'text/html','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.svg':'image/svg+xml'})[extname(path)]||'application/octet-stream')
 res.end(readFileSync(root+'/dist'+path))
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({channel:'chrome'})
const report={slug,recordedAt:new Date().toISOString(),browser:browser.version(),indexHash:createHash('sha256').update(readFileSync(root+'/dist/index.html')).digest('hex'),scope:'Isolated loopback production build. '+(live?'Read-only public Portal RPC enabled.':'External requests blocked.')+' No wallets or public transactions.',errors:0,views:[]}
try{
 for(const width of [1440,360]){
 const ctx=await browser.newContext({viewport:{width,height:width===360?800:720},serviceWorkers:'block'})
 const p=await ctx.newPage()
 let count=0
 await ctx.route('**/*',r=>{
 if(r.request().url().startsWith(url+'/'))return r.continue()
 if(live&&r.request().url()==='https://bsc-testnet-rpc.publicnode.com/'){count++;return r.continue()}
 return r.abort()
 })
 p.on('pageerror',()=>report.errors++)

 await p.goto(url)
 await p.locator('[data-run]').waitFor()
 await p.evaluate(()=>document.fonts.ready)
 const before=await p.evaluate(()=>document.body.scrollWidth)
 const start=Date.now()
 await p.click('[data-verify-now]')
 await p.waitForFunction(()=>document.querySelector('[data-verify-result]')?.innerText.trim().length>0,null,{timeout:25000})
 const result=(await p.locator('[data-verify-result]').innerText()).trim()
 const elapsedMs=Date.now()-start
 const after=await p.evaluate(()=>{const dialog=document.querySelector('dialog[open]');return [dialog.clientWidth,dialog.scrollWidth]})
 assert.equal(after[0],after[1]);assert(before<=width)
  assert.match(result,/48 proofs verified in this browser/)
  assert.match(result,/16 fresh proofs/)
  assert.match(result,/14[\s\S]*14[\s\S]*Repeat blocked[\s\S]*15[\s\S]*Vote counted/)
  assert.equal(await p.locator('[data-verify-result]').getAttribute('data-state'),live?'measured':'archive')
  assert.equal(await p.evaluate(()=>document.querySelector('dialog').scrollHeight <= document.querySelector('dialog').clientHeight+1),true)
  assert.match(result,live?/Live Portal read/:/Live read incomplete.*Saved Portal result/)
  assert.match(result,/Floor met[\s\S]+Below floor/)
  assert.equal(count,live?6:0)
 await p.click('[data-close]')
 await p.click('[data-evidence]')
 await p.click('[data-close]')
 await p.click('[data-run]')
 await p.click('[data-fault]')
 await p.click('[data-restart]')
 report.views.push({width,result,elapsedMs,rpcCalls:count,bodyWidth:before,dialogViewport:after[0],dialogWidth:after[1],replayButtons:'clicked'})
 await ctx.close()
 }
 assert.equal(report.errors,0);console.log(JSON.stringify(report,null,2))
}finally{await browser.close();server.close()}
