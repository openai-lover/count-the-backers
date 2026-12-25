import {verifyProof} from '@semaphore-protocol/proof'
import {Group} from '@semaphore-protocol/group'
import {encodeAbiParameters,getContractAddress,keccak256,parseAbiParameters,toHex} from 'viem'
import {decideBallot, classify,WAD} from '../src/model.ts'
import fs from 'node:fs'
const file=process.argv[2]||'fixtures/proofs.json'
if(!fs.existsSync(file)){console.log('inconclusive — file absent');process.exit(2)}
const d=JSON.parse(fs.readFileSync(file,'utf8'))
function fail(message:string):never{console.error('rejected — '+message);process.exit(1)}
if(d.chain!==97||d.factory!==getContractAddress({from:toHex(0x35c013n,{size:20}),nonce:0n}))fail('unsupported chain or factory')
if(d.proofs?.length!==48||d.leaves?.length!==20){console.log('inconclusive — missing evidence');process.exit(2)}
const root=new Group(d.leaves.map(BigInt)).root.toString()
for(let r=1;r<=3;r++){
 const launcher=getContractAddress({from:d.factory,nonce:BigInt(r)})
 const scope=BigInt(keccak256(encodeAbiParameters(parseAbiParameters('string,uint256,address'),['ctb/1',97n,launcher]))).toString()
 const wallets=new Set<string>(),nullifiers=new Set<string>()
 for(let i=0;i<16;i++){
  const wallet=toHex(0xa11000+(i===15?0:i),{size:20})
  const message=BigInt(keccak256(encodeAbiParameters(parseAbiParameters('bytes32,address,string'),[toHex(r,{size:32}),wallet,'endorse']))).toString()
  const p=d.proofs[16*(r-1)+i]
  const valid=await verifyProof(p).catch(()=>false)
  const outcome=decideBallot({scope,root,message,funded:true},p,valid,wallet,wallets,nullifiers)
  if(outcome!==(i===15||r===2&&i===14?'Already counted':'Counted'))fail('invalid proof or attribution in round '+r)
 }
 console.log({status:'verified',scope:'synthetic member proofs',launcher,credentials:wallets.size,example:classify(2000n*WAD,r===3?2500n:5000n,10000n,wallets.size,false)})
}
console.log('Public launch receipts inconclusive. Use npm run fork to re-execute the Portal tests locally.')
process.exit(0)
