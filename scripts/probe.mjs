import {createPublicClient,http,parseAbi,keccak256,zeroAddress} from "viem";
import {bscTestnet} from "viem/chains";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const client=createPublicClient({chain:bscTestnet,transport:http(process.env.BSC_TESTNET_RPC_URL||'https://bsc-testnet-rpc.publicnode.com',{retryCount:1,timeout:10000})});
const observedAt=new Date().toISOString(), chainId=await client.getChainId()
assert.equal(chainId,97)
const {number:blockNumber,hash}=await client.getBlock({blockTag:'latest'})
const records=[], data={observedAt,chainId,blockNumber,hash,kind:'BSC testnet read only',records};
async function tx(label,request){
 const started=performance.now()
 try {
  const result=await request();
  records.push({label,result,elapsedMs:+(performance.now()-started).toFixed(1)})
  return result
 } catch(e) {
  records.push({label,error:e.name,elapsedMs:+(performance.now()-started).toFixed(1)})
 }
}
async function code(address){
 return tx('codeHash '+address,async()=>keccak256(await client.getCode({address,blockNumber})))
}
const read=(address,sig,args=[])=>tx(sig,()=>client.readContract({address,abi:parseAbi(['function '+sig]),functionName:sig.split('(')[0],args,blockNumber}))
const proxyAddress=(address)=>tx('EIP1967 implementation slot '+address,()=>client.getStorageAt({address,slot:'0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc',blockNumber}))
const portal='0x000042108465206185A077Edc3F3fd2b49060000'
data.portal=portal
await code(portal)
const slot=await proxyAddress(portal)
if(BigInt(slot||'0'))await code('0x'+slot.slice(-40))
for (const sig of ['version() view returns (string)','SALT_LOCK_FEE() view returns (uint256)','featureFlags() view returns (uint256)'])await read(portal,sig)
const [enabled,price]=await read(portal,'launchQuoteConfig(uint8,address) view returns (bool,uint256)',[0,zeroAddress])||[]
assert(enabled&&price>0n)
const unit=(2000n*10n**36n/price)/20n;
data.unitWei=unit;data.nativeUsdWad=price;data.mode='Unregistered preview only • no launcher multiplier'
for (const share of [50n,25n]) {
 const v=await read(portal,'graduationFloorV2((address,uint256,uint256,uint256,uint256,address)) view returns ((bool,uint256,uint256,uint16,bool,uint256))',[[zeroAddress,price,20n*unit,share*10000n*10n**18n,1000000n*10n**18n,zeroAddress]]);
 if(v)data['share'+share]={graduation:v[0],graduateUsdWad:v[1],quoteUsdWad:v[2],multiplierBps:v[3],creation:v[4],createUsdWad:v[5]}
}
assert.equal((await client.getBlock({blockNumber})).hash,hash)
const json=JSON.stringify(data,(_,v)=>typeof v==='bigint'?v.toString():v,2)
writeFileSync('evidence/public/chain.json',json+'\n')
console.log(json)
