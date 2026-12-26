import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {compareFloors} from '../src/fresh.ts'
import {archived} from '../src/portal.ts'
import {decideBallot} from '../src/model.ts'
import saved from '../evidence/public/prover.json' with {type:'json'}

test('browser circuit artifacts match the separately pinned generation run',()=>{
 for(const [ext,hash] of Object.entries(saved.checksums))
   assert.equal(createHash('sha256').update(readFileSync('public/semaphore-5.'+ext)).digest('hex'),hash)
})
test('Portal cannot rescue 14 votes. At 15 votes only the 50 percent preview clears the floor',()=>{
 const {rows}=archived()
 const pair=compareFloors(rows,14,15)
 assert.deepEqual(pair.map(r=>r.previous),['Refundable','Refundable'])
 assert.deepEqual(pair.map(r=>r.next),['New','Hold'])
 assert.throws(()=>compareFloors(rows,15,15))
 assert.throws(()=>compareFloors(rows,14,14))
 assert.throws(()=>compareFloors([...rows].reverse(),14,15))
 assert.throws(()=>compareFloors([{...rows[0],create:false},rows[1]],14,15))
})
test('a matching nullifier with a new wallet stays blocked, a wrong challenge never counts',()=>{
 const a=new Set<string>(),b=new Set<string>()
 const first={root:'1',scope:'2',message:'3',funded:true}
 const second={...first,message:'4'}
 const proof={merkleTreeRoot:'1',scope:'2',message:'3',nullifier:'99'}
 assert.equal(decideBallot(first,proof,true,'A',a,b),'Counted')
 assert.equal(decideBallot(second,proof,true,'B',a,b),'Invalid')
 assert.equal(decideBallot(second,{...proof,message:'4'},true,'B',a,b),'Already counted')
 assert.deepEqual([...a],['A'])
})
