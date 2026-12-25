// Public-node simulation only. There is no wallet, signer, transaction sender or broadcast path.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const here=fileURLToPath(new URL('.',import.meta.url))
const root=resolve(process.argv[2]||'.')
const req=createRequire(join(root,'package.json'))
const {zeroAddress,toHex,getAddress,decodeAbiParameters,parseAbiParameters,keccak256,encodeFunctionData,decodeFunctionResult,parseAbi}=req('viem')
const readJSON=f=>JSON.parse(readFileSync(join(root,f)))
const manifest=readJSON('evidence/public/manifest.json')
const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const previous=readJSON('evidence/public/chain.json')
const output={project:readJSON('package.json').name,startedAt:new Date().toISOString(),node:process.version,viem:readJSON('node_modules/viem/package.json').version,status:'inconclusive',scriptSha256:digest(join(here,'read-only.mjs')),chainId:97,rpc:'https://bsc-testnet-rpc.publicnode.com',rpcCount:0,measurements:[],limitations:['Unsigned public RPC queries. The node may observe public fixture inputs and connection metadata.','No deployment, persistent writes, signed transactions, ownership proof, or fees. An eth_call response is a simulation at a specified block.']}
const record=()=>writeFileSync(join(here,'observed.json'),JSON.stringify(output,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n')
const rpc=async(method,params=[])=>{
 assert(['eth_chainId','eth_getBlockByNumber','eth_call','eth_getCode','eth_getStorageAt'].includes(method))
 const id=++output.rpcCount
 const r=await fetch(output.rpc,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id,jsonrpc:'2.0',method,params}),signal:AbortSignal.timeout(10000),redirect:'error'})
 if(!r.ok)throw Error('HTTP')
 const x=await r.json()
 if(x.id!==id||x.jsonrpc!=='2.0')throw Error('RPC')
 if(x.error){
  const err=new Error('RPC')
  err.revert=/execution reverted/i.test(x.error.message)
  err.code=x.error.code
  err.selector=/^0x[a-f0-9]{8}/i.test(x.error.data)?x.error.data.slice(0,10):null
  throw err
 }
 if(x.result==null)throw Error('Unavailable')
 return x.result
}
let block
const measure=async(name,task)=>{
 const t=performance.now()
 let entry={name}
 try{
  entry.result=await task()
  return entry.result
 }catch(e){
  entry.error=e.revert?'EVM revert':'unavailable or invalid response'
  if(e.code!=null&&Number.isInteger(e.code))entry.code=e.code
  if(e.selector)entry.selector=e.selector
  throw e
 }finally{
  entry.ms=+(performance.now()-t).toFixed(1)
  output.measurements.push(entry)
  record()
 }
}
const call=async(to,sig,args=[],from)=>{
 const functionName=sig.split('(')[0]
 const abi=parseAbi(['function '+sig])
 const data=encodeFunctionData({functionName,abi,args})
 const raw=await rpc('eth_call',[{to,data,...(from?{from}:{})},block])
 return decodeFunctionResult({abi,functionName,data:raw})
}
async function fingerprint(alias,addr){
 const result=await measure(alias+' bytecode',async()=>{
  const code=await rpc('eth_getCode',[addr,block])
  return code==='0x'?null:keccak256(code)
 })
 const saved=previous.records.find(x=>x.label.toLowerCase()===('codeHash '+addr).toLowerCase())
 if(saved)assert.equal(result,saved.result)
 return result
}
async function proxy(alias,addr){
 assert(await fingerprint(alias,addr))
 const impl=await measure(alias+' EIP-1967 implementation',async()=>getAddress('0x'+(await rpc('eth_getStorageAt',[addr,'0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc',block])).slice(-40)))
 assert.notEqual(impl,zeroAddress)
 assert(await fingerprint(alias+' implementation',impl))
 return impl
}
async function run(){
 assert.equal(await rpc('eth_chainId'),'0x61')
 const wanted=process.argv[3]||'latest'
 assert(wanted==='latest'||/^[0-9]{1,11}$/.test(wanted))
 const b=await rpc('eth_getBlockByNumber',[wanted==='latest'?wanted:toHex(BigInt(wanted)),false])
 block=b.number
 output.blockNumber=Number(BigInt(block))
 output.blockHash=b.hash
 output.blockTimestamp=new Date(Number(BigInt(b.timestamp))*1000).toISOString()
 output.referenceBlock=previous.blockNumber
 if(process.argv[4])assert.equal(b.hash,process.argv[4])
 await checks()
 assert.equal((await rpc('eth_getBlockByNumber',[block,false])).hash,output.blockHash)
 output.frozenBlockRechecked=true
 output.status='verified in the stated read-only scope'
}
async function checks(){
 assert.equal(output.project,'count-the-backers')
 output.scope='BSC testnet Pool Launch Portal quote and boundaries, registered-launcher lookup, reference comparison'
 output.limitations.push('The general preview does not know a future launcher or prove factory access. No public token, DEX pool or claim was created.','Boundary rows use hypothetical deposit amounts. They demonstrate the current Portal lens at this quote. The factory and three launchers remain local.')
 const portal=previous.portal
 assert.equal(portal,'0x000042108465206185A077Edc3F3fd2b49060000')
 output.portal=portal
 await proxy('Pool Launch Portal',portal)
 const read=(label,sig,args=[])=>measure(label,()=>call(portal,sig,args))
 output.portalVersion=await read('Portal version','version() view returns (string)')
 assert.equal(output.portalVersion,'v1.3.0')
 const featureFlags=await read('Creation gate flags','featureFlags() view returns (uint256)')
 output.creationPaused=Boolean(featureFlags&1n)
 output.saltLockFeeWei=await read('Native salt lock fee','SALT_LOCK_FEE() view returns (uint256)')
 const [enabled,price]=await read('Native quote','launchQuoteConfig(uint8,address) view returns (bool,uint256)',[0,zeroAddress])
 assert(enabled&&price>0n)
 output.nativeUsdWad=price
 assert.equal(await fingerprint('Local-only factory',manifest.localFactory),null)
 output.localFactoryFlags=await read('Local factory enabled and multiplier','launcherFactoryMultiplier(address) view returns (bool,uint16)',[manifest.localFactory])
 for(const [i,launcher] of manifest.localLaunchers.entries()){
  const label=['A','B','C'][i]
  assert.equal(await fingerprint('Local-only launcher '+label,launcher),null)
  const factory=await read('Public launcher registry '+label,'getLauncher(address) view returns ((address))',[launcher])
  assert.equal(factory[0],zeroAddress)
 }
 const WAD=10n**18n
 const priceFor=amount=>price*amount/WAD
 const cap=1_000_000n*WAD
 const unit=2000n*WAD*WAD/price/20n
 output.perDepositorWei=unit
 output.roundWei=20n*unit
 output.threeRoundsPrincipalPlusLocksWei=(output.roundWei+output.saltLockFeeWei)*3n
 output.tests=[]
 const probe=async(share,quantity,label)=>{
  const seedTokens=cap*share/100n
  const v=await read(label+' · '+share+'% pool · '+quantity+' wei','graduationFloorV2((address,uint256,uint256,uint256,uint256,address)) view returns ((bool,uint256,uint256,uint16,bool,uint256))',[[zeroAddress,price,quantity,seedTokens,cap,zeroAddress]])
  const [graduated,graduateFloor,actual,multiplierBps,canCreate,createFloor]=v
  const expectedUsdWad=priceFor(quantity)
  const expectedCreate=750n*100n*WAD/share
  const expectedGrad=1500n*100n*WAD/share
  const item={label,sharePercent:Number(share),inputWei:quantity,actualUsdWad:actual,graduateFloor,createFloor,multiplierBps,canCreate,graduated}
  output.tests.push(item)
  assert.equal(multiplierBps,10000)
  assert.equal(graduateFloor,expectedGrad)
  assert.equal(createFloor,expectedCreate)
  assert.equal(actual,expectedUsdWad)
  assert.equal(canCreate,expectedUsdWad>=expectedCreate)
  assert.equal(graduated,expectedUsdWad>=expectedGrad)
  return item
 }
 for(const share of [50n,25n]){
  const row=await probe(share,output.roundWei,'20 equal deposits')
  assert.equal(row.canCreate,share===50n)
  assert.equal(row.graduated,false)
  for(const [label,base] of [['creation',750n],['graduation',1500n]]){
   const floor=base*100n*WAD/share
   const first=(floor*WAD+price-1n)/price
   for(const delta of [-1n,0n,1n])await probe(share,first+delta,label+' minimum '+(delta===1n?'+1':String(delta))+' wei')
  }
 }
 output.boundariesChecked=output.tests.length-2
}
run().catch(e=>{
 output.status=e.code==='ERR_ASSERTION'?'rejected — reference or expected behavior changed':'inconclusive — missing or unavailable evidence'
 output.atLine=e.stack?.match(/read-only\.mjs:(\d+)/)?.[1]
 process.exitCode=1
}).finally(()=>{
 output.finishedAt=new Date().toISOString()
 record()
 console.log(output.project,output.status,output.blockNumber,output.rpcCount,output.atLine||'')
})
