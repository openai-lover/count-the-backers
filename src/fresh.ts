import {Group} from '@semaphore-protocol/group'
import {Identity} from '@semaphore-protocol/identity'
import {generateProof,verifyProof} from '@semaphore-protocol/proof'
import {encodeAbiParameters,getContractAddress,keccak256,parseAbiParameters,toHex} from 'viem'
import {classify,decideBallot} from './model.ts'
import type {Preview} from './portal.ts'
import manifest from '../evidence/public/prover.json' with {type:'json'}

// These are published Semaphore v4.13.0 circuit artifacts, not member secrets.
async function load(ext:'wasm'|'zkey'){
 const res=await fetch(new URL('semaphore-5.'+ext,document.baseURI),{credentials:'omit',redirect:'error'})
 if(!res.ok)throw Error('Missing proving artifact')
 const data=await res.arrayBuffer()
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
 if(toHex(digest).slice(2)!==manifest.checksums[ext])throw Error('Circuit checksum mismatch')
 return new Uint8Array(data)
}
export async function circuit(){
 const [wasm,zkey]=await Promise.all([load('wasm'),load('zkey')])
 // snarkjs accepts in-memory bytes. The wrapper only declares file paths.
 return {wasm,zkey} as unknown as {wasm:string,zkey:string}
}
export function compareFloors(rows:Preview[],before:number,after:number){
 if(before!==14||after!==15||rows.length!==2)throw Error('Unexpected ballot state')
 return rows.map((r,i)=>{
   if(r.share!==[50,25][i])throw Error('Unexpected Portal quote')
   const quote=(votes:number)=>classify(r.raised,BigInt(r.share*100),BigInt(r.multiplier),votes,false)
   const previous=quote(before),next=quote(after)
   if(previous!=='Refundable'||(next==='New'||next==='Graduated')!==r.create||next==='Unknown')throw Error('Floor mismatch')
   return {...r,previous,next}
 })
}
export async function freshBallot(files:{wasm:string,zkey:string},tick=(n:number)=>{void n}){
 const members=Array.from({length:20},()=>new Identity())
 const group=new Group(members.map(m=>m.commitment).sort((a,b)=>a<b?-1:1))
 // Independent trial, separate root and launcher from rounds A, B, C.
 const factory=getContractAddress({from:toHex(0x35c013n,{size:20}),nonce:0n})
 const launcher=getContractAddress({from:factory,nonce:4n})
 const scope=BigInt(keccak256(encodeAbiParameters(parseAbiParameters('string,uint256,address'),['ctb/1',97n,launcher])))
 const wallets=new Set<string>(),nullifiers=new Set<string>(),seen:number[]=[]
 let first='',retry='',initialMessage='',attempts=0
 const start=performance.now()
 for(let n=0;n<16;n++){
   const identity=members[n===14?0:n===15?14:n]
   const wallet=toHex(0xa11000+n,{size:20})
   const message=BigInt(keccak256(encodeAbiParameters(parseAbiParameters('bytes32,address,string'),[toHex(4,{size:32}),wallet,'endorse'])))
   const proof=await generateProof(identity,group,message,scope,5,files)
   const ok=await verifyProof(proof)
   if(!ok||proof.merkleTreeDepth!==5)throw Error('Invalid fresh proof')
   if(n===0){first=proof.nullifier;initialMessage=proof.message}
   if(n===14){
     retry=proof.nullifier
     if(retry!==first||proof.message===initialMessage||wallets.has(wallet))throw Error('Wrong repeat control')
   }
   const outcome=decideBallot({scope:String(scope),root:String(group.root),message:String(message),funded:true},
     proof,ok,wallet,wallets,nullifiers)
   if(outcome!==(n===14?'Already counted':'Counted'))throw Error('Unexpected endorsement')
   if(n>=13)seen.push(wallets.size)
   tick(++attempts)
 }
 if(seen.join()!=='14,14,15'||nullifiers.size!==15||retry!==first)throw Error('Count mismatch')
 return {attempts,before:seen[0],afterRetry:seen[1],afterNew:seen[2],root:String(group.root),
   ms:Math.round(performance.now()-start)}
}
