import '@fontsource/archivo-narrow/latin-700.css'
import '@fontsource/archivo/latin-400.css'
import '@fontsource/archivo/latin-600.css'
import './style.css'
import {player} from './player.ts'
import {classify,WAD} from './model.ts'
import chain from '../evidence/public/chain.json'
import proof from '../evidence/public/prover.json'
import logs from '../evidence/public/fork.txt?raw'
const pool=/Pool: (0x[a-fA-F0-9]{40})/.exec(logs)?.[1]||''
const token=/Token: (0x[a-fA-F0-9]{40})/.exec(logs)?.[1]||''
const launchers=Array.from(logs.matchAll(/Registered Launcher: (0x[a-fA-F0-9]{40})/g),i=>i[1])
const votes=Array.from(logs.matchAll(/Endorsements: (\d+)/g),i=>Number(i[1]))
const burned=logs.match(/LP at dead address: (\d+)/)?.[1]
const available=pool&&token&&launchers.length===3&&votes.join()==='15,14,15'&&burned
const short=(v:string)=>v.slice(0,7)+'…'+v.slice(-5)
const floor=(w:string)=>Number(BigInt(w)/WAD).toLocaleString('en-US')
const at=(s:string)=>document.querySelector<HTMLElement>(s)!
document.title='Count the Backers · Club editions'
at('main').innerHTML=`
<header><div class="logo"><svg width="44" height="35" viewBox="0 0 44 35" aria-hidden="true"><g fill="currentColor"><path d="M0 12h4v23H0zm7-8h4v31H7zm7 4h4v27h-4zm7-8h4v35h-4zm7 11h4v24h-4z"/><path d="m33 20 4 4 5-8 2 2-7 12-6-7z"/></g></svg>Count the Backers</div><button data-evidence>Evidence</button><button data-verify-now title="Reads public BSC testnet data via PublicNode. No wallet or transaction.">Prove &amp; check Flap</button></header>
<section class="club">
<div class="question"><h1>Does the last vote count?</h1>
<p>20 wallets funded the pool. Can 15 different members approve it?</p></div>
<div class="stub">
<div class="ticket">
<div class="coins" aria-hidden="true">${Array.from({length:15},(_,i)=>`<span>${i===14?'?':i+1}</span>`).join('')}</div>
<div class="score"><b id="total">14</b> / 15<span id="decision">One vote left</span></div>
</div>
</div>
<div class="options" role="group" aria-label="Try the final credential">
<button data-choice="same" aria-pressed="false">Same member</button>
<button data-choice="new" aria-pressed="false">New member</button></div>
<p class="response" role="status"></p>
<button data-pool hidden></button>
<p class="footnote">2,000 units · Synthetic club · Local simulation</p>
</section>
<div id="tour"></div>
<details class="replay">
<summary>Round comparison and controls</summary>
<section id="results" aria-live="polite"></section>
<nav id="transport" aria-label="Replay controls"></nav>
</details>
<footer>Synthetic members and deposits. Flap sets liquidity floors on a local BSC testnet fork. No public sale.<br>Funders can claim their share or a refund regardless of endorsement.</footer>`
let share:25|50=50
function previewFloor(){
 const quote=share===50?chain.share50:chain.share25
 const met=quote.creation
 at('#decision').textContent=met?'Floor met':'Below floor'
 at('.response').textContent='15 votes. At '+share+'% pool supply, Flap requires '+floor(quote.createUsdWad)+' units.'
 at('[data-pool]').textContent='Try '+(share===50?'25':'50')+'% instead'
}
at('[data-pool]').onclick=()=>{share=share===50?25:50;previewFloor()}
const choices=document.querySelectorAll<HTMLButtonElement>('[data-choice]')
choices.forEach(button=>button.onclick=()=>{
 const isNew=button.dataset.choice==='new'
 const total=isNew?15:14
 const chip=at('.coins span:last-child')
 choices.forEach(b=>b.setAttribute('aria-pressed',String(button===b)))
 chip.textContent=isNew?'15':'×'
 chip.className=isNew?'fresh':'repeat'
 at('#total').textContent=String(total)
 at('[data-pool]').hidden=!isNew
 if(isNew){share=50;previewFloor()}
 else{
  at('#decision').textContent='Repeat blocked'
  at('.response').textContent='The credential already voted. A second wallet still leaves 14.'
 }
})
const evidence=`<section id="source"><h2 id="modal">Pinned fork evidence</h2><p>Local execution against BSC testnet state at block ${chain.blockNumber}. Synthetic balances and members. No public launch or transactions.</p>
<h3>Semaphore · 48 verified proofs</h3><p>Group of 20 credentials. The second wallet in B submitted a fresh valid proof with an already used nullifier. Wallets and deposit times stay public. Issuers can collude.</p>
<div class="line"><b>Warm proofs · ${proof.warm.n} samples</b><span>${proof.warm.medianMs} ms median / ${proof.warm.p95Ms} ms p95</span></div>
<h3>Flap Pool Launch · v1.3.0</h3><p>Read on ${chain.observedAt}. Portal quote of $600 per test BNB. Each fork round used 20 × 0.166666666666666666 test BNB. The illustration rounds this to 2,000 units.</p>
<div class="line"><b>Portal</b><a href="https://testnet.bscscan.com/address/${chain.portal}" target="_blank" rel="noreferrer">${chain.portal}</a></div>
<div class="line"><b>A · Pool on fork</b><code>${pool}</code></div><div class="line"><b>A · Token</b><code>${token}</code></div>
<div class="line"><b>LP at 0x…dead</b><code>${burned} base units</code></div>
<p>Pool allocation 500,000, reserve 500,000. All 20 A claims and all 40 B and C refunds were checked locally. No public transaction IDs.</p>
<details><summary>Reproduction and raw logs</summary><p>Run <code>npm run verify:case</code> for proof checks and <code>npm run fork</code> with an archive RPC to repeat the launch.</p><pre>${logs}</pre></details></section><section id="fresh" hidden><h2 id="fresh-title">One member, one vote</h2><p id="checking" role="status"></p><div data-verify-result aria-live="polite"></div></section>`
function ticket(a:boolean,n:number){
 const ready=n>=2,closed=n>=3,ok=ready&&a,origin=closed&&available
 const total=ready?votes[a?0:1]??14:14
 const outcome=classify(2000n*WAD,5000n,10000n,total,false)
 return `<article class="${ready&&!a?'rust':''}"><div class="who"><h2>Round ${a?'A':'B'}</h2><b>${ready?(a?'New credential':'Already counted'):'Awaiting final proof'}</b></div>
 <div class="marks"><div class="punches" aria-hidden="true">${Array.from({length:15},(_,i)=>`<i class="${i<14||ok?'filled':ready?'duplicate':'empty'}">${i+1}</i>`).join('')}</div>
 <strong>${total}<small> / 15</small></strong></div>
 <div class="answer"><span>${origin?(a?'Pool created · '+outcome:'Full refunds claimed'):'50% pool supply'}</span><b>${origin?(a?'Pool '+short(pool):'20 of 20 returned'):(closed?'Evidence pending':'20 funded wallets')}</b></div></article>`
}
function frame(n:number){
 const playing=n!==0
 at('main').classList.toggle('playing',playing)
 const replay=at('.replay') as HTMLDetailsElement
 replay.open=playing
 at('.replay summary').textContent=playing?'Back to the ballot':'Round comparison and controls'
 if(!playing){
  choices.forEach(b=>b.setAttribute('aria-pressed','false'))
  at('.coins span:last-child').textContent='?'
  at('.coins span:last-child').className=''
  at('#total').textContent='14'
  at('#decision').textContent='One vote left'
  at('[data-pool]').hidden=true
  at('.response').textContent='Cast the last vote with a second wallet or a new member.'
 }
 const fault=n<0
 if(fault)n=5
 at('[data-fault]').textContent='Test a missing quote'
 at('#results').innerHTML=`<div class="pair">${ticket(true,n)}${ticket(false,n)}</div>
 <aside class="${fault?'fault':''}">${n<4?
 `<b>${n<2?'Final endorsement':n===2?'One credential, one vote':'Pinned fork · Flap'}</b><span>${n<2?'Can a second wallet count twice?':n===2?'A fresh proof can still reuse a credential.': 'A sent LP tokens to 0x…dead. B never called launch.'}</span>`:
 `<b>${fault?'Fault injection':'Round C · 15 approvals'}</b><span>${fault?'No price. Hold the launch. Refund after expiry.':'A · 50% needs '+floor(chain.share50.createUsdWad)+' &nbsp; / &nbsp; C · 25% needs '+floor(chain.share25.createUsdWad)}</span><strong>${fault?'Hold':'C refunded'}</strong>`}</aside>
 <div class="context"><b>${n===0?'Ready':n===1?'Comparing':n===2?'Semaphore':n===3?'Flap Portal':fault?'Local test':'Pinned fork'}</b><span>${n<3?'Synthetic club roster. No wallet needed.':n<4?'BSC 97 · Local fork with synthetic balances.':fault?'The original fork record stays intact.':'A sent LP tokens to 0x…dead. B and C returned principal. No public launch.'}</span></div>`
}
player('Replay three rounds',[0,5,5,6,6],frame,evidence)
at('#tour').append(at('[data-run]'))
at('.replay summary').onclick=e=>{
 if(!at('main').classList.contains('playing'))return
 e.preventDefault()
 at('[data-restart]').click()
 at('[data-choice]').focus()
}

const button=at('[data-verify-now]') as HTMLButtonElement
const modal=document.querySelector('dialog')!
function panel(fresh:boolean){
 at('#fresh').hidden=!fresh
 at('#source').hidden=fresh
 modal.setAttribute('aria-labelledby',fresh?'fresh-title':'modal')
}
at('[data-evidence]').addEventListener('click',()=>panel(false),true)
button.onclick=async()=>{
 if(at('[data-run]').textContent==='Pause')at('[data-run]').click()
 panel(true)
 const result=at('[data-verify-result]'),status=at('#checking')
 result.replaceChildren();delete result.dataset.state
 button.disabled=true
 status.textContent='Checking the Flap Portal on BSC testnet via PublicNode…'
 modal.showModal()
 try{
  const [{verifyBallots},{liveOrArchive},{circuit,freshBallot,compareFloors}]=await Promise.all([
   import('./ballots.ts'),import('./portal.ts'),import('./fresh.ts')])
  const [votes,read,fresh]=await Promise.all([verifyBallots(),liveOrArchive(),
    circuit().then(files=>freshBallot(files,n=>{
      status.textContent='Generating and verifying new Semaphore proofs · '+n+' / 16'
    }))])
  const amount=(wad:bigint)=>'$'+(Number(wad)/1e18).toLocaleString('en-US',{maximumFractionDigits:2})
  const quotes=compareFloors(read.rows,fresh.afterRetry,fresh.afterNew)
  const lineage=read.live?'Live Portal read':'Live read incomplete · Saved Portal result'
  result.innerHTML=`<p class="lineage">${lineage} · BSC 97 · <a target="_blank" rel="noreferrer" href="https://testnet.bscscan.com/block/${read.height}">Block ${read.height}</a></p>
  <div class="ballot"><div><span>Valid members</span><b>${fresh.before}</b></div><div><span>Same member, new wallet</span><b>${fresh.afterRetry}</b><em>Repeat blocked</em></div><div><span>New member</span><b>${fresh.afterNew}</b><em>Vote counted</em></div></div>
  <p class="tally"><b>${fresh.attempts} fresh proofs</b> · ${(fresh.ms/1000).toFixed(1)} s · New group …${fresh.root.slice(-7)}</p>
  <div class="pair quote">${quotes.map(r=>`<article class="${r.create?'':'rust'}"><div class="who"><h3>${r.share}% pool</h3><b>${fresh.afterNew} approvals</b></div><strong>${amount(r.floor)}</strong> creation floor
  <div class="answer"><span>≈ ${amount(r.raised)} raised</span><b>${r.create?'Floor met':'Below floor'}</b></div></article>`).join('')}</div>
  <p class="verdict">Same votes, same deposits. <b>Flap sets the floor.</b></p>
  <p class="scope">Synthetic members. Two Portal previews before launch. No sale. Separate replay · ${votes.checked} proofs verified in this browser (${votes.approvals.join(' / ')} votes).</p>`
  result.dataset.state=read.live?'measured':'archive'
 }catch{
  result.dataset.state='inconclusive'
  result.textContent='Check incomplete. Evidence or a Portal response did not verify. No launch decision.'
 }finally{status.textContent='';button.disabled=false}
}
