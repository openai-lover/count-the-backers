// Run in a dedicated Node process. Ephemeral synthetic identities remain in RAM.
import {Identity} from '@semaphore-protocol/identity'
import {Group} from '@semaphore-protocol/group'
import {generateProof,verifyProof} from '@semaphore-protocol/proof'
import {Project,maybeGetSnarkArtifacts} from '@zk-kit/artifacts'
import {keccak256,getContractAddress,encodeAbiParameters,parseAbiParameters,toHex} from 'viem'
import {writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
let began=performance.now()
const files=await maybeGetSnarkArtifacts(Project.SEMAPHORE,{parameters:[5],version:'4.13.0'})
const artifactMs=performance.now()-began
const checksums=Object.fromEntries(Object.entries(files).map(([k,f])=>[k,createHash('sha256').update(readFileSync(f)).digest('hex')]))
console.log(checksums)
const ids=Array.from({length:20},()=>new Identity())
const leaves=ids.map(i=>i.commitment).sort((a,b)=>a<b?-1:1)
const group=new Group(leaves)
const hash=(sig,vals)=>BigInt(keccak256(encodeAbiParameters(parseAbiParameters(sig),vals)))
const factory=getContractAddress({from:toHex(0x35c013n,{size:20}),nonce:0n})
const runs=[],proofs=[]
for(let r=1;r<=3;r++){
 const launcher=getContractAddress({from:factory,nonce:BigInt(r)})
 const scope=hash('string,uint256,address',['ctb/1',97n,launcher])
 const round=toHex(r,{size:32})
 for(let i=0;i<16;i++){
  const member=i===15?15:r===2&&i===14?0:i
  const wallet=toHex(0xa11000+(i===15?0:i),{size:20})
  const message=hash('bytes32,address,string',[round,wallet,'endorse'])
  const t=performance.now(),p=await generateProof(ids[member],group,message,scope,5,files)
  const z=performance.now(),ok=await verifyProof(p)
  assert(ok)
  runs.push({round:r,sample:i,proveMs:+(z-t).toFixed(1),verifyMs:+(performance.now()-z).toFixed(1)})
  proofs.push(p)
 }
 console.log('Generated',launcher)
}
assert.equal(proofs[16].nullifier,proofs[30].nullifier)
assert.notEqual(proofs[16].message,proofs[30].message)
assert.notEqual(proofs[0].nullifier,proofs[16].nullifier)
const vectors=encodeAbiParameters(parseAbiParameters('uint256[],(uint256,uint256,uint256,uint256,uint256,uint256[8])[]'),[leaves,proofs.map(p=>[BigInt(p.merkleTreeDepth),BigInt(p.merkleTreeRoot),BigInt(p.nullifier),BigInt(p.message),BigInt(p.scope),p.points.map(BigInt)])])
writeFileSync('fixtures/vectors.json',JSON.stringify({vectors}))
writeFileSync('fixtures/proofs.json',JSON.stringify({chain:97,factory,leaves:leaves.map(String),proofs}))
const sorted=runs.slice(1).map(x=>x.proveMs).sort((a,b)=>a-b)
const report={environment:'Local, synthetic roster, Semaphore 4.14.5, circuits 4.13.0, depth 5',node:process.version,platform:process.platform+' '+process.arch,at:new Date().toISOString(),checksums,artifactResolutionMs:artifactMs,samples:runs.length,firstProofMs:runs[0].proveMs,warm:{n:sorted.length,medianMs:sorted[23],p95Ms:sorted[Math.ceil(.95*sorted.length)-1]},runs}
writeFileSync('evidence/public/prover.json',JSON.stringify(report,null,2))
console.log(report.warm)
process.exit(0)
