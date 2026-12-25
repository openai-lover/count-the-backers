import {verifyProof} from '@semaphore-protocol/proof'
import {Group} from '@semaphore-protocol/group'
import {encodeAbiParameters,getContractAddress,keccak256,parseAbiParameters,toHex} from 'viem'
import {decideBallot, classify,WAD} from '../src/model.ts'
import fs from 'node:fs'
const file=process.argv[2]||'fixtures/proofs.json'
if(!fs.existsSync(file)){console.log('inconclusive — file absent');process.exit(2)}
function incomplete(message:string):never{console.error('inconclusive — '+message);process.exit(2)}
function document(path:string) {
 if(!fs.existsSync(path))incomplete('missing '+path)
 try{return JSON.parse(fs.readFileSync(path,'utf8'))}
 catch{fail('malformed record')}
}
const d=document(file)
if(!d||typeof d!=='object')fail('invalid record')
function fail(message:string):never{console.error('rejected — '+message);process.exit(1)}
if(d.chain!==97||d.factory!==getContractAddress({from:toHex(0x35c013n,{size:20}),nonce:0n}))fail('unsupported chain or factory')
if(d.proofs?.length!==48||d.leaves?.length!==20){console.log('inconclusive — missing evidence');process.exit(2)}
if(!Array.isArray(d.proofs)||!Array.isArray(d.leaves))fail('invalid collection')
function decimal(s:unknown){return typeof s==='string'&&/^(0|[1-9][0-9]{0,77})$/.test(s)}
if(!d.leaves.every(decimal)||d.leaves.some((v:string,i:number)=>i>0&&BigInt(v)<=BigInt(d.leaves[i-1])))fail('invalid commitment order')
const fields=['merkleTreeRoot','nullifier','message','scope']
for(const p of d.proofs){
 if(!p||fields.some(k=>p[k]===undefined)||!p.points)incomplete('incomplete member proof')
 if(p.merkleTreeDepth!==5||!Array.isArray(p.points)||p.points.length!==8||!p.points.every(decimal)||!fields.every(k=>decimal(p[k])))fail('invalid depth or proof fields')
}
const vectors=encodeAbiParameters(parseAbiParameters('uint256[],(uint256,uint256,uint256,uint256,uint256,uint256[8])[]'),[d.leaves.map(BigInt),d.proofs.map((p:{[k:string]:any})=>[BigInt(p.merkleTreeDepth),BigInt(p.merkleTreeRoot),BigInt(p.nullifier),BigInt(p.message),BigInt(p.scope),p.points.map(BigInt)])])
if(vectors!==document('fixtures/vectors.json')?.vectors)fail('artifact differs from EVM inputs')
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
