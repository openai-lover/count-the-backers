import {verifyProof,type SemaphoreProof} from '@semaphore-protocol/proof'
import {Group} from '@semaphore-protocol/group'
import {encodeAbiParameters,getContractAddress,keccak256,parseAbiParameters,toHex} from 'viem'
import {decideBallot} from './model.ts'
import fixture from '../fixtures/proofs.json' with {type:'json'}

// This is the launcher's group and wallet policy. Funding is a fixture assumption.
export async function verifyBallots(d=fixture,progress=(n:number)=>{void n}){
 const factory=getContractAddress({from:toHex(0x35c013n,{size:20}),nonce:0n})
 if(d.chain!==97||d.factory!==factory||d.proofs.length!==48||d.leaves.length!==20||
  !d.leaves.every((v,i)=>i===0||BigInt(v)>BigInt(d.leaves[i-1])))throw Error('Wrong fixture')
 const root=new Group(d.leaves.map(BigInt)).root.toString()
 const approvals:number[]=[]
 let checked=0
 for(let round=1;round<=3;round++){
  const launcher=getContractAddress({from:factory,nonce:BigInt(round)})
  const scope=BigInt(keccak256(encodeAbiParameters(parseAbiParameters('string,uint256,address'),['ctb/1',97n,launcher]))).toString()
  const wallets=new Set<string>(),nullifiers=new Set<string>()
  for(let i=0;i<16;i++){
   const wallet=toHex(0xa11000+(i===15?0:i),{size:20})
   const message=BigInt(keccak256(encodeAbiParameters(parseAbiParameters('bytes32,address,string'),[toHex(round,{size:32}),wallet,'endorse']))).toString()
   const p=d.proofs[16*(round-1)+i]
   if(p.merkleTreeDepth!==5||p.points.length!==8)throw Error('Wrong proof shape')
   const valid=await verifyProof(p as SemaphoreProof)
   const outcome=decideBallot({scope,root,message,funded:true},p,valid,wallet,wallets,nullifiers)
   const duplicate=i===15||round===2&&i===14
   if(outcome!==(duplicate?'Already counted':'Counted'))throw Error('Proof mismatch')
   checked++;progress(checked)
  }
  approvals.push(wallets.size)
 }
 if(approvals.join()!=='15,14,15')throw Error('Wrong voting totals')
 return {checked,approvals}
}
