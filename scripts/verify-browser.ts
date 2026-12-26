import assert from 'node:assert/strict'
import {verifyBallots} from '../src/ballots.ts'
import fixture from '../fixtures/proofs.json' with {type:'json'}
try{
 const result=await verifyBallots()
 assert.deepEqual(result,{checked:48,approvals:[15,14,15]})
 const changed=structuredClone(fixture)
 changed.proofs[0].message='0'
 await assert.rejects(verifyBallots(changed))
 const swapped=structuredClone(fixture)
 ;[swapped.proofs[0],swapped.proofs[16]]=[fixture.proofs[16],fixture.proofs[0]]
 await assert.rejects(verifyBallots(swapped))
 console.log('Verified 48 synthetic proofs, 15/14/15 votes. Modified message and wrong launchers both rejected.')
 process.exit(0)
}catch(e){console.error(e);process.exit(1)}
