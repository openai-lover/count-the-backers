import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const here=fileURLToPath(new URL('.',import.meta.url))
const root=resolve(process.argv[2]||'.')
const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const json=path=>JSON.parse(readFileSync(path,'utf8'))
const record=()=>json(process.argv[3]||join(here,'observed.json'))
const expected=()=>json(join(root,'evidence/public/manifest.json'))
const local=jsonPath=>json(join(root,jsonPath))
function assess(d){
 assert.equal(d.project,local('package.json').name)
 assert.equal(d.chainId,97)
 assert.equal(d.scriptSha256,digest(join(here,'read-only.mjs')))
 assert.equal(d.frozenBlockRechecked,true)
 assert.equal(d.rpc,'https://bsc-testnet-rpc.publicnode.com')
 assert.equal(d.rpcCount,d.measurements.length+3)
 assert.equal(String(d.referenceBlock),expected().block)
 assert(Date.parse(d.finishedAt)>Date.parse(d.startedAt))
 assert.equal(d.status,'verified in the stated read-only scope')
 assert.match(d.blockHash,/^0x[0-9a-f]{64}$/)
 assert.equal(new Set(d.measurements.map(m=>m.name)).size,d.measurements.length)
 for(const m of d.measurements)assert(Number.isFinite(m.ms)&&m.ms>=0)
 const entry=name=>{const e=d.measurements.find(m=>m.name===name);assert(e);return e}
 const value=name=>{const row=entry(name);assert.equal(row.error,undefined);return row.result}
 // Bind the recorded observations to their historical on-chain implementations.
 const codeIdentity={
  "Pool Launch Portal bytecode": "0xf5a9ead14a31547414737df131df22891bd5f2ddd144196d8c99b6c2c5cb8a73",
  "Pool Launch Portal EIP-1967 implementation": "0x1918b818Cb7B175B23E643660dA77ca827b74d14",
  "Pool Launch Portal implementation bytecode": "0x0daea055c1425bf1cc579ad62fcb8520463a6aff73163f5322916d4f544cbbe9"
}
 for(const [name,result] of Object.entries(codeIdentity))assert.equal(value(name),result)
 assert.equal(d.project,'count-the-backers')
 assert.equal(d.blockNumber,150524566)
 assert.equal(d.blockHash,'0xc2dabc64cf1edc5a27afacf3232cd5b1d4bf805c3b53c4769035202e9ca7887b')
 assert.equal(d.portal,'0x000042108465206185A077Edc3F3fd2b49060000')
 assert.equal(d.measurements.length,29)
 const W=10n**18n
 const [enabled,usdWad]=value('Native quote')
 assert.equal(enabled,true)
 assert.equal(BigInt(usdWad),600n*W)
 assert.equal(value('Portal version'),'v1.3.0')
 assert.equal(value('Creation gate flags'),'0')
 assert.equal(value('Native salt lock fee'),'5000000000000000')
 assert.equal(d.portalVersion,value('Portal version'))
 assert.equal(d.creationPaused,false)
 assert.equal(d.saltLockFeeWei,value('Native salt lock fee'))
 assert.equal(d.nativeUsdWad,usdWad)
 assert.equal(d.boundariesChecked,12)
 const perWallet=(2000n*W*W/BigInt(usdWad))/20n
 assert.equal(BigInt(d.perDepositorWei),perWallet)
 assert.equal(BigInt(d.roundWei),20n*perWallet)
 assert.equal(BigInt(d.threeRoundsPrincipalPlusLocksWei),3n*(20n*perWallet+BigInt(d.saltLockFeeWei)))
 assert.deepEqual(d.localFactoryFlags,value('Local factory enabled and multiplier'))
 assert.equal(value('Local-only factory bytecode'),null)
 assert.deepEqual(value('Local factory enabled and multiplier'),[false,10000])
 for(const key of 'ABC'){
  assert.equal(value('Local-only launcher '+key+' bytecode'),null)
  assert.deepEqual(value('Public launcher registry '+key),['0x'+'0'.repeat(40)])
 }
 assert.equal(d.tests.length,14)
 assert.equal(new Set(d.tests.map(t=>[t.sharePercent,t.inputWei].join('/'))).size,14)
 for(const s of [50,25]){
  const threshold=750n*100n*W/BigInt(s)
  const price=BigInt(usdWad)
  const funded=20n*(2000n*W*W/price/20n)
  const required=[funded]
  for(const tier of [threshold,threshold*2n])for(const delta of [-1n,0n,1n])required.push((tier*W+price-1n)/price+delta)
  for(const x of required){
   const item=d.tests.find(t=>t.sharePercent===s&&BigInt(t.inputWei)===x)
   assert(item)
   const quoted=x*price/W
   const actual=value(item.label+' · '+s+'% pool · '+x+' wei')
   assert.deepEqual(actual,[quoted>=threshold*2n,String(threshold*2n),String(quoted),10000,quoted>=threshold,String(threshold)])
   assert.deepEqual(actual,[item.graduated,item.graduateFloor,item.actualUsdWad,item.multiplierBps,item.canCreate,item.createFloor])
  }
 }
 return '14 Portal previews matched. Three addresses were absent from the public launcher registry.'
}
try{
 const summary=assess(record())
 console.log('verified — stored evidence consistency only.',summary)
}catch(e){
 const missing=['ENOENT','MODULE_NOT_FOUND'].includes(e.code)
 console.error(missing?'inconclusive — missing evidence or dependency':'rejected — stored result differs from the reference')
 process.exitCode=missing?2:1
}
