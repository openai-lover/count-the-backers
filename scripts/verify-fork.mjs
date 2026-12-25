import {readFileSync} from 'node:fs'
import {createPublicClient,http,keccak256} from 'viem'
import {spawnSync} from 'node:child_process'
const chain=JSON.parse(readFileSync('evidence/public/chain.json'))
const client=createPublicClient({transport:http(process.env.BSC_TESTNET_RPC_URL||'https://bsc-testnet-rpc.publicnode.com',{retryCount:1})})
const blockNumber=150518514n,hash='0xc02fd77382a235ad0f1c9ac8dc3d84ba78f3d556297b6f4a236b0be82e3ecfc1'
const fail=(msg)=>{console.error('rejected — '+msg);process.exit(1)}
if(chain.chainId!==97||BigInt(chain.blockNumber)!==blockNumber||chain.hash!==hash)fail('unexpected fork reference')
try{
 if(await client.getChainId()!==97)fail('unexpected RPC network')
 if((await client.getBlock({blockNumber})).hash!==hash)fail('block changed')
 const code=chain.records.filter(r=>r.label.startsWith('codeHash '))
 if(code.length<2||code.some(r=>!r.result))fail('incomplete bytecode manifest')
 for(const {label,result} of code){
  const bytes=await client.getCode({address:label.split(' ')[1],blockNumber})
  if(!bytes||keccak256(bytes)!==result)fail('bytecode mismatch')
 }
 const checked=spawnSync('npm',['run','fork'],{stdio:'inherit',env:{...process.env,FORK_BLOCK:String(blockNumber)}})
 if(checked.status!==0)throw Error()
 if((await client.getBlock({blockNumber})).hash!==hash)fail('block changed')
 console.log('verified — pinned local EVM execution only. Public transactions inconclusive.')
}catch{
 console.error('inconclusive — archived state unavailable or local test did not pass')
 process.exitCode=2
}
