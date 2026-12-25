import {createPublicClient,http,encodeFunctionData,decodeFunctionResult,parseAbi,zeroAddress} from 'viem'
import {readFileSync,writeFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
const {name}=JSON.parse(readFileSync('package.json'))
const chain=JSON.parse(readFileSync('evidence/public/chain.json'))
const address=chain.hcu||chain.portal
const spec=chain.hcu
 ? {abi:parseAbi(['function getMaxHCUPerTx() view returns(uint256)']),functionName:'getMaxHCUPerTx',args:[]}
 : {abi:parseAbi(['function launchQuoteConfig(uint8,address) view returns(bool,uint256)']),functionName:'launchQuoteConfig',args:[0,zeroAddress]}
const data=encodeFunctionData(spec)
const blockNumber=BigInt(chain.blockNumber)
const {BSC_TESTNET_RPC_URL}=process.env
const client=createPublicClient({transport:http(BSC_TESTNET_RPC_URL||'https://bsc-testnet-rpc.publicnode.com',{retryCount:0,timeout:5000})})
const validate=async()=>{
 if(await client.getChainId()!==97||(await client.getBlock({blockNumber})).hash!==chain.hash)throw Error('Unexpected network or block')
}
await validate()
const runs=[]
for(let i=0;i<=30;i++){
 const start=performance.now()
 let ok=false
 try{
  const r=await client.call({to:address,data,blockNumber})
  const result=decodeFunctionResult({...spec,data:r.data})
  ok=chain.hcu?result===20000000n:result[0]===true&&result[1]===600000000000000000000n
 }catch{}
 runs.push({ms:+(performance.now()-start).toFixed(1),ok})
 await delay(300)
}
await validate()
const times=runs.slice(1).filter(v=>v.ok).map(v=>v.ms).sort((a,b)=>a-b)
const summary={first:runs[0],warm:{attempts:30,failed:30-times.length,p50Ms:times[Math.ceil(times.length*.5)-1]??null,p95Ms:times[Math.ceil(times.length*.95)-1]??null}}
const record={name,observedAt:new Date().toISOString(),networkId:97,blockNumber:chain.blockNumber,hash:chain.hash,method:spec.functionName,address,rpc:BSC_TESTNET_RPC_URL?'custom':'BSC Testnet PublicNode',node:process.version,platform:process.platform+' '+process.arch,region:'Undisclosed',methodology:'One eth_call and ABI check per trial on a preconnected client. 300 ms pause. 5 s timeout without retries. No authentication or signing. Warm percentiles use nearest rank on success. Provider cache possible.',...summary,runs}
writeFileSync('evidence/public/rpc.json',JSON.stringify(record,null,2)+'\n')
console.log(summary)
