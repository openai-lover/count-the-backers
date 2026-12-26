// Bundled only in the isolated browser experiment. No signing wallet.
import {Identity} from '@semaphore-protocol/identity'
import {Group} from '@semaphore-protocol/group'
import {generateProof,verifyProof} from '@semaphore-protocol/proof'
import {encodeAbiParameters,getContractAddress,keccak256,parseAbiParameters,toHex} from 'viem'
const hash=(types,values)=>BigInt(keccak256(encodeAbiParameters(parseAbiParameters(types),values)))
window.rehearse=async()=>{
 const members=Array.from({length:20},()=>new Identity())
 const leaves=members.map(m=>m.commitment).sort((a,b)=>a<b?-1:1)
 const group=new Group(leaves)
 const files={wasm:'/circuit.wasm',zkey:'/circuit.zkey'}
 const factory=getContractAddress({from:toHex(0x35c013n,{size:20}),nonce:0n})
 const proofs=[],timings=[]
 for(let round=1;round<=3;round++){
  const launcher=getContractAddress({from:factory,nonce:BigInt(round)})
  const scope=hash('string,uint256,address',['ctb/1',97n,launcher])
  for(let i=0;i<16;i++){
   const member=round===2&&i===14?0:i
   const wallet=toHex(0xa11000+(i===15?0:i),{size:20})
   const message=hash('bytes32,address,string',[toHex(round,{size:32}),wallet,'endorse'])
   const begin=performance.now()
   const p=await generateProof(members[member],group,message,scope,5,files)
   const generated=performance.now()
   if(!await verifyProof(p))throw Error('Invalid proof')
   timings.push({round,sample:i,generateMs:+(generated-begin).toFixed(1),verifyMs:+(performance.now()-generated).toFixed(1)})
   proofs.push(p)
  }
 }
 return {chain:97,factory,leaves:leaves.map(String),proofs,timings}
}
