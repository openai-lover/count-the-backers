import '@fontsource/archivo-narrow/latin-700.css'
import '@fontsource/archivo/latin-400.css'
import '@fontsource/archivo/latin-600.css'
import './style.css'
import './materials.css'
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
<header><div class="logo"><svg width="44" height="35" viewBox="0 0 44 35" aria-hidden="true"><g fill="currentColor"><path d="M0 12h4v23H0zm7-8h4v31H7zm7 4h4v27h-4zm7-8h4v35h-4zm7 11h4v24h-4z"/><path d="m33 20 4 4 5-8 2 2-7 12-6-7z"/></g></svg>Count the Backers</div><button data-evidence>Evidence</button><button data-verify-now title="Generate local Semaphore proofs and read the BSC testnet Portal through PublicNode">Check Flap ↗</button></header>
<section class="club">
<div class="question" aria-live="polite"><h1></h1><p class="response"></p></div>
<div class="stub"><button class="ticket" data-ticket aria-label="Try the last vote">
<span class="coins" aria-hidden="true">${Array.from({length:15},(_,i)=>`<span>${i===14?'?':i+1}</span>`).join('')}</span>
<span class="score"><b id="total">14</b> / 15<span id="decision"></span></span>
</button></div>
<div class="readout"><b id="round"></b><span id="origin"></span></div>
<div class="options" role="group" aria-label="Compare separate rounds">
<button data-choice="same">Same card</button><button data-choice="new">New card</button><button data-pool>25% pool</button>
</div>
<nav id="transport" aria-label="Replay controls"></nav>
</section>
<details class="more"><summary>What if Flap has no price?</summary>
<p>Test a missing quote without changing the recorded rounds.</p><button data-fault>Remove quote</button><footer>Each simulated member has one club card. The proof hides the card. Wallets and payment times can be public. No public sale.</footer></details>
`
const checked=Boolean(available)&&votes[0]===15&&votes[1]===14&&votes[2]===15&&
 chain.share50.creation&&!chain.share25.creation&&BigInt(burned||0)>0n
const replay='Local replay · BSC testnet fork · Synthetic cards'
const initial='Illustration · Synthetic cards and deposits'
const frames=[
 ['Can one member vote twice?','The club needs 15 votes and Flap checks if it raised enough to open the pool.','One vote left',initial],
 ['One card, one vote.','The same card voted from two wallets. Only one vote counted, so all 20 wallets got refunds.','Repeat blocked',replay],
 ['The new card counts.','A new card made 15 votes. With half the tokens in the pool, Flap needed '+floor(chain.share50.createUsdWad)+' units.','Pool opened',replay],
 ['Same votes. Higher bar.','A separate pool offered only 25% of its tokens. Flap needed '+floor(chain.share25.createUsdWad)+' units. All 20 wallets got refunds.','Too little raised',replay],
 ['Only one pool opened.','A met both rules. B lacked one vote. C needed 3,000 units. All 40 refunds were claimed.','Pool A opened',replay]
]
const picks=['[data-choice="same"]','[data-choice="new"]','[data-pool]']
let stage=0
let flight:HTMLElement|undefined
function stampVote(spot:HTMLElement,step:number){
 flight?.remove()
 const score=at('#total'),ticket=at('[data-ticket]')
 for(const node of [score,spot,ticket])node.getAnimations().forEach(anim=>anim.cancel())
 if(step<1||step>2||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const duplicate=step===1
 const token=document.createElement('span')
 token.setAttribute('aria-hidden','true')
 token.className='flight'
 token.textContent=duplicate?'↻':'15'
 const pos=spot.getBoundingClientRect()
 token.style.width=pos.width+'px'
 token.style.left=pos.left+'px'
 token.style.top=pos.top+'px'
 document.body.append(token)
 flight=token
 const incoming=[
  {transform:'translate(-195%,-225%) rotate(-66deg) scale(.74)',opacity:0,offset:0},
  {transform:'translate(-145%,-280%) rotate(-38deg) scale(1.17)',opacity:1,offset:.19},
  {transform:'translate(-62%,-206%) rotate(-14deg) scale(1.09)',opacity:1,offset:.40},
  {transform:'translate(0,0) rotate(0) scale(1,.9)',opacity:1,offset:.58}
 ]
 const depart=duplicate?[
  {transform:'translate(-32%,-105%) rotate(33deg)',opacity:1,offset:.74},
  {transform:'translate(-92%,-83%) rotate(84deg) scale(.92)',opacity:.94,offset:.85},
  {transform:'translate(-157%,59%) rotate(145deg) scale(.65)',opacity:0,offset:1}
 ]:[
  {transform:'translateY(-18%) scale(1.02)',opacity:1,offset:.7},
  {transform:'translateY(0) scale(.99)',opacity:1,offset:.79},
  {transform:'translateY(0)',opacity:0,offset:.90}
 ]
 const anim=token.animate([...incoming,...depart],{duration:815,easing:'linear',fill:'both'})
 anim.onfinish=()=>token.remove()
 spot.animate([{opacity:.04},{opacity:1}],{delay:450,duration:70,fill:'backwards'})
 ticket.animate(duplicate?
  [{translate:'0 0'},{translate:'-4px 3px'},{translate:'4px 0'},{translate:'-1px 0'},{translate:'0 0'}]:
  [{translate:'0 0'},{translate:'0 4px'},{translate:'0 -1px'},{translate:'0 0'}],{duration:255,delay:468})
 score.animate([{scale:'1'},{scale:'1.14'},{scale:'1'}],{delay:490,duration:260})
}


function frame(n:number){
 stage=n
 const missing=n<0,ready=n===0,final=n===4
 const index=n===1?1:n===3?2:0
 const votesNow=ready?14:missing?15:checked?votes[index]:0
 const quote=index===2?chain.share25:chain.share50
 const outcome=classify(2000n*WAD,index===2?2500n:5000n,BigInt(quote.multiplierBps),votesNow,false)
 const pending=!ready&&!missing&&(!checked||outcome!==(index===2?'Hold':index===1?'Refundable':'New'))
 const [headline,reason,decision,source]=missing?
 ['No price, no launch.','Without a Flap quote the club waits. If time runs out, everyone can claim a refund.','On hold','Fault injection · No funds moved']:
 pending?['Evidence pending.','The saved vote and pool records do not agree. No result is shown.','Unknown','Local replay · Incomplete']:frames[n]
 at('h1').textContent=headline
 at('.response').textContent=reason
 at('#decision').textContent=decision
 at('#total').textContent=pending?'?':String(votesNow)
 at('#round').textContent=(ready?'20 wallets':missing?'Quote test':final?'Three rounds':'Round '+['A','B','C'][index]+' · '+(index===2?'25%':'50%')+' pool')+' · 2,000 units'+(final?' each':'')
 at('#origin').textContent=source
 const chip=at('.coins span:last-child')
 chip.className=ready||pending?'':n===1?'repeat':'fresh'
 chip.textContent=ready||pending?'?':n===1?'×':'15'
 const ticket=at('.ticket')
 ticket.classList.toggle('refunded',!pending&&(n===1||n===3||missing))
 ticket.setAttribute('aria-label',decision+'. '+(missing?'Restore the quote':ready?'Try a duplicate card':n===1?'Try a new card':n===2?'Compare the 25% pool':'Try the same card'))
 const options=at('.options')
 options.hidden=ready||missing||pending
 options.classList.toggle('summary',final)
 picks.forEach((sel,j)=>{
  const b=at(sel)
  const name=final?['B · 14 votes','A · 15 votes','C · 15 votes'][j]:['Same card','New card','25% pool'][j]
  b.innerHTML=final?name+'<span>'+['Refunded','Opened','Refunded'][j]+'</span>':name
  b.setAttribute('aria-pressed',String(!final&&n===j+1))
 })
 at('[data-fault]').textContent=missing?'Restore saved quote':'Remove quote'
 if(final)options.prepend(at(picks[1]))
 else options.prepend(at(picks[0]))
 at('main').classList.toggle('started',!ready)
 stampVote(chip,pending?0:n)
}

const evidence=`<section id="source"><h2 id="modal">Pinned fork evidence</h2><p>Local execution against BSC testnet state at block ${chain.blockNumber}. Synthetic balances and members. No public launch or transactions.</p>
<p>Round A opened a pool. All 20 shares were claimed. Every wallet in B and C got a refund.</p>
<details><summary>Semaphore · 48 verified proofs</summary><p>Group of 20 credentials. The second wallet in B submitted a fresh valid proof with an already used nullifier. Wallets and deposit times stay public. Issuers can collude.</p>
<div class="line"><b>Warm proofs · ${proof.warm.n} samples</b><span>${proof.warm.medianMs} ms median / ${proof.warm.p95Ms} ms p95</span></div>
</details><details><summary>Flap Pool Launch · v1.3.0</summary><p>Read on ${chain.observedAt}. Portal quote of $600 per test BNB. Each fork round used 20 × 0.166666666666666666 test BNB. The illustration rounds this to 2,000 units.</p>
<div class="line"><b>Portal</b><a href="https://testnet.bscscan.com/address/${chain.portal}" target="_blank" rel="noreferrer">${chain.portal}</a></div>
<div class="line"><b>A · Pool on fork</b><code>${pool}</code></div><div class="line"><b>A · Token</b><code>${token}</code></div>
<div class="line"><b>LP at 0x…dead</b><code>${burned} base units</code></div>
<p>Pool allocation 500,000, reserve 500,000. All 20 A claims and all 40 B and C refunds were checked locally. No public transaction IDs.</p>
</details><details><summary>Reproduction and raw logs</summary><p>Run <code>npm run verify:case</code> for proof checks and <code>npm run fork</code> with an archive RPC to repeat the launch.</p><pre>${logs}</pre></details></section><section id="fresh" hidden><h2 id="fresh-title">One member, one vote</h2><p id="checking" role="status"></p><div data-verify-result aria-live="polite"></div></section>`
const show=player('Try the last vote',[0,5,6,6],frame,evidence)
picks.forEach((sel,i)=>at(sel).onclick=()=>show(i+1))
at('[data-ticket]').onclick=()=>show(stage<0?2:stage===1?2:stage===2?3:1)
const more=at('.more') as HTMLDetailsElement
more.ontoggle=()=>{if(more.open&&at('[data-run]').textContent==='Pause')at('[data-run]').click()}
at('[data-fault]').onclick=()=>{
 more.open=false
 show(stage<0?2:-1)
 window.scrollTo(0,0)
 at('[data-run]').focus({preventScroll:true})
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
