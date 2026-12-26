import {decodeFunctionResult,encodeFunctionData,parseAbi,zeroAddress,type Hex} from 'viem'
import {classify,WAD} from './model.ts'
import saved from '../evidence/testnet/observed.json' with {type:'json'}
export const address='0x000042108465206185A077Edc3F3fd2b49060000'
const rpc='https://bsc-testnet-rpc.publicnode.com/'
const abi=parseAbi([
 'function launchQuoteConfig(uint8,address) view returns (bool,uint256)',
 'function graduationFloorV2((address,uint256,uint256,uint256,uint256,address)) view returns ((bool,uint256,uint256,uint16,bool,uint256))'
])
export class Different extends Error{}
function insist(ok:unknown):asserts ok{if(!ok)throw new Different('Portal mismatch')}
export type Preview={share:number,raised:bigint,floor:bigint,graduation:bigint,create:boolean,graduate:boolean,multiplier:number}
export function validate(price:bigint,quantity:bigint,rows:Preview[]){
 insist(price>0n&&quantity>0n&&rows.length===2)
 for(const [i,row] of rows.entries()){
  insist(row.share===[50,25][i]&&row.multiplier===10000)
  insist(row.raised===price*quantity/WAD&&row.floor===75000n*WAD/BigInt(row.share)&&row.graduation===2n*row.floor)
  insist(row.create===(row.raised>=row.floor)&&row.graduate===(row.raised>=row.graduation))
  const expected=classify(row.raised,BigInt(row.share*100),BigInt(row.multiplier),15,false)
  insist(expected===(row.graduate?'Graduated':row.create?'New':'Hold'))
 }
 return rows
}
export function archived(d=saved){
 insist(d.chainId===97&&d.portal===address&&d.frozenBlockRechecked&&d.blockNumber===150524566&&
 d.blockHash==='0xc2dabc64cf1edc5a27afacf3232cd5b1d4bf805c3b53c4769035202e9ca7887b')
 const quantity=BigInt(d.roundWei),price=BigInt(d.nativeUsdWad)
 insist(quantity===2000n*WAD*WAD/price/20n*20n)
 const rows=d.tests.filter(r=>r.label==='20 equal deposits').map(r=>{
   insist(BigInt(r.inputWei)===quantity)
   return {share:r.sharePercent,raised:BigInt(r.actualUsdWad),floor:BigInt(r.createFloor),graduation:BigInt(r.graduateFloor),create:r.canCreate,graduate:r.graduated,multiplier:r.multiplierBps}
 })
 return {live:false,height:d.blockNumber,hash:d.blockHash,price,quantity,rows:validate(price,quantity,rows)}
}
export async function portal(send:typeof fetch=fetch){
 const signal=AbortSignal.timeout(9000)
 let next=0
 async function read(method:'eth_chainId'|'eth_call'|'eth_getBlockByNumber',params:unknown[]){
  const id=++next
  const r=await send(rpc,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal,
   body:JSON.stringify({jsonrpc:'2.0',method,params,id})})
  if(!r.ok)throw Error('Unavailable')
  const body=await r.json()
  if(body.error||body.result==null)throw Error('Missing RPC result')
  insist(body.id===id&&body.jsonrpc==='2.0')
  return body.result
 }
 insist(await read('eth_chainId',[])==='0x61')
 const block=await read('eth_getBlockByNumber',['latest',false])
 insist(/^0x[0-9a-f]{64}$/i.test(block.hash)&&/^0x[0-9a-f]+$/i.test(block.number))
 const height=Number(BigInt(block.number))
 insist(Number.isSafeInteger(height)&&height>=saved.blockNumber)
 const ask=async(data:Hex):Promise<Hex>=>{
  const raw=await read('eth_call',[{to:address,data},block.number])
  insist(/^0x[0-9a-f]+$/i.test(raw))
  return raw
 }
 const quote='launchQuoteConfig'
 const encoded=encodeFunctionData({abi,functionName:quote,args:[0,zeroAddress]})
 const [on,price]=decodeFunctionResult({abi,functionName:quote,data:await ask(encoded)})
 insist(on&&price>0n)
 const quantity=2000n*WAD*WAD/price/20n*20n
 const cap=1000000n*WAD
 const rows=await Promise.all([50,25].map(async share=>{
  const functionName='graduationFloorV2'
  const input=encodeFunctionData({abi,functionName,args:[[zeroAddress,price,quantity,cap*BigInt(share)/100n,cap,zeroAddress]]})
  const [graduate,graduation,raised,multiplier,create,floor]=decodeFunctionResult({abi,functionName,data:await ask(input)})
  return {share,graduate,graduation,raised,multiplier,create,floor}
 }))
 const end=await read('eth_getBlockByNumber',[block.number,false])
 insist(end.number===block.number&&end.hash===block.hash)
 return {live:true,height,hash:String(block.hash),price,quantity,rows:validate(price,quantity,rows)}
}
export async function liveOrArchive(send:typeof fetch=fetch){
 try{return await portal(send)}
 catch(e){if(e instanceof Different)throw e;return archived()}
}
