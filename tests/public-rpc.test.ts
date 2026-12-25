import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

// Mutate a disposable copy. The evidence reader is never called by these tests.
const raw=readFileSync('evidence/testnet/observed.json','utf8')
const run=(file:string)=>spawnSync(process.execPath,['evidence/testnet/verify-record.mjs','.',file],{encoding:'utf8'}).status

test('public testnet record agrees with the pinned fixture and recorded contract identities',()=>{
 assert.equal(run('evidence/testnet/observed.json'),0)
})

test('offline testnet checker rejects contradictory records and marks missing files inconclusive',()=>{
 const tmp=mkdtempSync(join(tmpdir(),'public-rpc-'))
 const file=join(tmp,'mutant.json')
 const check=(change:(record:ReturnType<typeof JSON.parse>)=>void)=>{
  const d=JSON.parse(raw)
  change(d)
  writeFileSync(file,JSON.stringify(d))
  try{ assert.equal(run(file),1) }finally{ unlinkSync(file) }
 }
 try {
  check(d=>{d.chainId=56})
  check(d=>{d.blockHash='0x'+'f'.repeat(64)})
  check(d=>{d.measurements.shift()})
  check(d=>{d.measurements[0].result='0x'+'0'.repeat(64)})
  check(d=>{d.scriptSha256='0'.repeat(64)})
  check(d=>{d.frozenBlockRechecked=false})
  check(d=>{d.tests[2].inputWei='12000'})
  check(d=>{d.tests[2].canCreate=false})
  check(d=>{d.roundWei='1'})
  assert.equal(run(file),2)
 } finally {
  rmdirSync(tmp)
 }
})

test('Forge runner propagates a native command failure',()=>{
 const runForge=(arg:string)=>spawnSync(process.execPath,['scripts/run-forge.mjs',arg],{encoding:'utf8'}).status
 assert.equal(runForge('--version'),0)
 const failed=runForge('--deliberately-invalid-test-flag')
 assert.ok(failed!==null&&failed!==0)
})
