import {test} from 'node:test'
import assert from 'node:assert/strict'
import {classify,decideBallot,WAD} from '../src/model.ts'
test('144,024 synthetic states independently compared with ceiling division',()=>{
 let n=0
 for(let usd=0n;usd<=6000n;++usd)for(const bps of [2500n,5000n,8000n])for(const m of [5000n,10000n])for(const votes of [14,15])for(const expired of [true,false]){
  const level=(d:bigint)=>(d*m*WAD+bps-1n)/bps
  const expected=expired||votes<15?'Refundable':usd*WAD>=level(1500n)?'Graduated':usd*WAD>=level(750n)?'New':'Hold'
  assert.equal(classify(usd*WAD,bps,m,votes,expired),expected);n++
 }
 assert.equal(n,144024)
})
test('every public example and one minimum unit on either side',()=>{
 for(const [amt,result] of [[1499,'Hold'],[1500,'New'],[2000,'New'],[2999,'New'],[3000,'Graduated']] as const)assert.equal(classify(BigInt(amt)*WAD,5000n,10000n,15,false),result)
 for (const votes of [15,16]){
  assert.equal(classify(1500n*WAD-1n,5000n,10000n,votes,false),'Hold')
  assert.equal(classify(1500n*WAD+1n,5000n,10000n,votes,false),'New')
  assert.equal(classify(3000n*WAD-1n,5000n,10000n,votes,false),'New')
  assert.equal(classify(3000n*WAD+1n,5000n,10000n,votes,false),'Graduated')
  assert.equal(classify(2000n*WAD,2500n,10000n,votes,false),'Hold')
 }
 assert.equal(classify(2000n*WAD,5000n,10000n,14,false),'Refundable')
 assert.equal(classify(2000n*WAD,5000n,0n,15,false),'Unknown')
})
test('scope, commitment root, message, verified proof, funded wallet, nullifier and wallet reuse',()=>{
 const exp={root:'a',scope:'b',message:'c',funded:true},p={merkleTreeRoot:'a',scope:'b',message:'c',nullifier:'d'}
 const W=new Set<string>(),N=new Set<string>()
 for(const mismatch of [{scope:'wrong'},{message:'wrong'},{root:'wrong'},{funded:false}])assert.equal(decideBallot({...exp,...mismatch},p,true,'w',W,N),'Invalid')
 assert.equal(decideBallot(exp,p,false,'w',W,N),'Invalid')
 assert.equal(decideBallot(exp,p,true,'w',W,N),'Counted')
 assert.equal(decideBallot(exp,{...p,nullifier:'e'},true,'w',W,N),'Already counted')
 assert.equal(decideBallot(exp,p,true,'z',W,N),'Already counted')
 assert.equal(W.size+N.size,2)
})
