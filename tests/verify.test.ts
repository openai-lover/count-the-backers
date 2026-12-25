import {strict as assert} from 'node:assert'
import {spawnSync} from 'node:child_process'
import {test} from 'node:test'
import {mkdtempSync,readFileSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('CLI rejects misattribution, modified data and unsupported chain, holds incomplete evidence',()=>{
 const path=mkdtempSync(join(tmpdir(),'ballot-check-'))
 const file=join(path,'input.json')
 const load=()=>JSON.parse(readFileSync('fixtures/proofs.json','utf8'))
 const run=(input:unknown)=>{
  writeFileSync(file,JSON.stringify(input))
  return spawnSync(process.execPath,['--import','tsx','scripts/verify.ts',file],{encoding:'utf8'}).status
 }
 try{
  writeFileSync(file,'{')
  assert.equal(spawnSync(process.execPath,['--import','tsx','scripts/verify.ts',file],{encoding:'utf8'}).status,1)
  let d=load();d.chain=56;assert.equal(run(d),1)
  d=load();d.proofs.shift();assert.equal(run(d),2)
  d=load();d.proofs[0].scope=d.proofs[16].scope;assert.equal(run(d),1)
  d=load();d.proofs[0].message='0';assert.equal(run(d),1)
 }finally{unlinkSync(file);rmdirSync(path)}
})
