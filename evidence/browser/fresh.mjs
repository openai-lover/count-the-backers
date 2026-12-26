// From repository root. Writes only to a new subdirectory of the supplied scratch directory.
import {chromium} from 'playwright-core'
import {build} from 'vite'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,cpSync,mkdtempSync,symlinkSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {encodeAbiParameters,parseAbiParameters} from 'viem'
import {maybeGetSnarkArtifacts,Project} from '@zk-kit/artifacts'
import {strict as assert} from 'node:assert'
const root=resolve('.')
if(!process.argv[2])throw Error('Pass an existing scratch directory.')
const tmp=mkdtempSync(join(resolve(process.argv[2]),'browser-fork-'))
const hash=x=>createHash('sha256').update(x).digest('hex')
const read=f=>JSON.parse(readFileSync(f))
const sums=read('evidence/public/prover.json').checksums
const start=Date.now()
const files=await maybeGetSnarkArtifacts(Project.SEMAPHORE,{parameters:[5],version:'4.13.0'})
const memory=new Map()
for(const ext of ['wasm','zkey']){
 const bytes=readFileSync(files[ext])
 assert.equal(hash(bytes),sums[ext])
 memory.set('/circuit.'+ext,bytes)
}
const buildResult=await build({configFile:false,logLevel:'error',publicDir:false,build:{write:false,target:'es2023',
 lib:{entry:resolve('evidence/browser/member.js'),name:'fresh',formats:['iife']}}})
const js=[buildResult].flat()[0].output.find(x=>x.type==='chunk').code
const browser=await chromium.launch({channel:'chrome'})
const version=browser.version()
let data,foreign=0
try{
 const page=await browser.newPage({serviceWorkers:'block'})
 await page.route('**/*',route=>{
   const {origin,pathname}=new URL(route.request().url())
   if(origin!=='https://member.test'){foreign++;return route.abort()}
   if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<script src="/member.js"></script>'})
   if(pathname==='/member.js')return route.fulfill({contentType:'text/javascript',body:js})
   if(memory.has(pathname))return route.fulfill({contentType:'application/octet-stream',body:memory.get(pathname)})
   return route.abort()
 })
 await page.goto('https://member.test')
 data=await page.evaluate(()=>window.rehearse())
}finally{await browser.close()}
const {timings,...fixture}=data
assert.equal(foreign,0)
assert.equal(timings.length,48)
assert.notEqual(data.proofs[0].merkleTreeRoot,read('fixtures/proofs.json').proofs[0].merkleTreeRoot)
assert.equal(data.proofs[16].nullifier,data.proofs[30].nullifier)
assert.notEqual(data.proofs[16].message,data.proofs[30].message)
const vectors=encodeAbiParameters(parseAbiParameters('uint256[],(uint256,uint256,uint256,uint256,uint256,uint256[8])[]'),
 [data.leaves.map(BigInt),data.proofs.map(p=>[BigInt(p.merkleTreeDepth),BigInt(p.merkleTreeRoot),BigInt(p.nullifier),BigInt(p.message),BigInt(p.scope),p.points.map(BigInt)])])
for(const f of ['contracts','src/flap','src/model.ts','package.json','foundry.toml','remappings.txt','scripts/verify.ts',
 'scripts/verify-fork.mjs','scripts/run-forge.mjs','tests/Club.t.sol','evidence/public/chain.json'])
 cpSync(f,join(tmp,f),{recursive:true})
symlinkSync(join(root,'node_modules'),join(tmp,'node_modules'),'dir')
mkdirSync(join(tmp,'fixtures'))
writeFileSync(join(tmp,'fixtures/proofs.json'),JSON.stringify(fixture))
writeFileSync(join(tmp,'fixtures/vectors.json'),JSON.stringify({vectors}))
function run(name){
 const child=spawnSync('npm',['run',name],{cwd:tmp,encoding:'utf8',timeout:110000,
 env:{...process.env,BSC_TESTNET_RPC_URL:'https://bsc-testnet-rpc.publicnode.com'}})
 if(child.status!==0)throw Error(name+' inconclusive. Exit '+child.status)
 return child.stdout
}
const check=run('verify:case')
assert.match(check,/credentials: 14/)
const fork=run('verify:fork')
assert.match(fork,/\[PASS\] test_threeRounds/)
const approvals=Array.from(fork.matchAll(/Endorsements: (\d+)/g),x=>Number(x[1]))
assert.deepEqual(approvals,[15,14,15])
assert.equal((fork.match(/Held after claims: 0/g)||[]).length,3)
const times=timings.slice(1).map(t=>t.generateMs).sort((a,b)=>a-b)
const inputs=['evidence/browser/member.js','evidence/browser/fresh.mjs','contracts/Backers.sol','tests/Club.t.sol','scripts/verify.ts','scripts/verify-fork.mjs']
const result={startedAt:new Date(start).toISOString(),endedAt:new Date().toISOString(),scope:'Fresh Chrome-generated proofs, temporary synthetic members and a local BSC testnet fork. RPC reads only. No public launch or user data.',version,foreignBrowserRequests:foreign,
 circuitHashes:sums,inputs:Object.fromEntries(inputs.map(f=>[f,hash(readFileSync(f))])),browserBundle:hash(js),vectorHash:hash(vectors),
 changedGroupRoot:true,proofs:timings.length,firstMs:timings[0].generateMs,warm:{n:times.length,medianMs:times[23],p95Ms:times[44]},
 forkBlock:150518514,approvals,claims:20,refunds:40,liquidityFloorUsd:Array.from(fork.matchAll(/Create floor USD: (\d+)/g),x=>Number(x[1])),
 balancesAfterClaims:[0,0,0],timings}
writeFileSync(join(tmp,'result.json'),JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify({proofs:result.proofs,approvals,warm:result.warm,record:join(tmp,'result.json')}))
