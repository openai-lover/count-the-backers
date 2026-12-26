import assert from 'node:assert/strict'
import test from 'node:test'
import {archived,Different,liveOrArchive,portal,validate} from '../src/portal.ts'
import {encodeAbiParameters,parseAbiParameters} from 'viem'
import {WAD} from '../src/model.ts'
import stored from '../evidence/testnet/observed.json' with {type:'json'}

test('Saved Portal examples use the same amount as the live query model',()=>{
 const sample=archived()
 assert.equal(sample.live,false)
 assert.deepEqual(sample.rows.map(row=>row.create),[true,false])
 for(const [i,mutation] of [{create:false},{raised:1n},{graduate:true},{multiplier:0},{share:25}].entries()){
  const rows=[{...sample.rows[0],...mutation},sample.rows[1]]
  assert.throws(()=>validate(sample.price,sample.quantity,rows),Different,'mutation '+i)
 }
 assert.throws(()=>archived({...stored,frozenBlockRechecked:false}),Different)
 assert.throws(()=>archived({...stored,tests:stored.tests.slice(1)}),Different)
})
test('Offline read visibly falls back. Wrong network never receives a saved success.',async()=>{
 const unavailable:typeof fetch=async()=>{throw Error('Simulated outage')}
 assert.equal((await liveOrArchive(unavailable)).live,false)
 const wrong:typeof fetch=async()=>Response.json({jsonrpc:'2.0',id:1,result:'0x38'})
 await assert.rejects(liveOrArchive(wrong),Different)
})
function reads(change:boolean){
 const methods:string[]=[]
 const fake:typeof fetch=async(url,init)=>{
  assert.equal(url,'https://bsc-testnet-rpc.publicnode.com/')
  assert.equal(init?.credentials,'omit')
  assert.equal(init?.referrerPolicy,'no-referrer')
  assert.equal(init?.redirect,'error')
  const {id,method,params}=JSON.parse(String(init?.body))
  methods.push(method)
  const block={hash:'0x'+'4'.repeat(64),number:'0xabc1234'}
  let result
  if(method==='eth_chainId')result='0x61'
  else if(method==='eth_getBlockByNumber')result=(change&&id===6)?{...block,hash:'0x'+'2'.repeat(64)}:block
  else{
   assert.equal(method,'eth_call')
   assert.equal(params[1],block.number)
   assert.equal(params[0].to,stored.portal)
   const floor=(id===4?1500n:3000n)*WAD
   result=id===3?encodeAbiParameters(parseAbiParameters('bool,uint256'),[true,500n*WAD]):
      encodeAbiParameters(parseAbiParameters('bool,uint256,uint256,uint16,bool,uint256'),[false,floor*2n,2000n*WAD,10000,id===4,floor])
  }
  return Response.json({id,jsonrpc:'2.0',result})
 }
 return {methods,fake}
}
test('Inject a public-node response. Pin both previews and reject a changed block.',async()=>{
 const {methods,fake}=reads(false)
 const x=await portal(fake)
 assert.equal(x.quantity,4n*WAD)
 assert.deepEqual(methods,['eth_chainId','eth_getBlockByNumber','eth_call','eth_call','eth_call','eth_getBlockByNumber'])
 await assert.rejects(liveOrArchive(reads(true).fake),Different)
})
