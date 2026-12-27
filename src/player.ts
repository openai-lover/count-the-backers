// One timeline for the guided and hands-on versions. Manual changes pause the clock.
export function player(label:string, seconds:number[], render:(step:number)=>void, evidence:string){
 const btn=(q:string)=>document.querySelector<HTMLButtonElement>(q)!
 const deck=btn('#transport')
 deck.innerHTML='<button data-run></button><button data-next>Next step</button><button data-restart>Restart</button>'
 const run=btn('[data-run]'), next=btn('[data-next]'), restart=btn('[data-restart]')
 const dialog=document.querySelector('dialog')!
 dialog.innerHTML='<button data-close>Close</button>'+evidence
 const last=seconds.length
 let pulse:Animation|undefined
 let step=0, timer:number|undefined, end=0, remaining=0
 function update(){
  const done=step===last||step<0
  run.textContent=timer!==undefined?'Pause':step===0?label:done?'Replay':'Resume'
  next.hidden=step===0||done
  restart.hidden=step===0
  deck.dataset.frame=String(step)
  if(document.activeElement===next&&next.hidden)run.focus({preventScroll:true})
 }
 function pause(){
  if(timer!==undefined)remaining=Math.max(100,end-performance.now())
  pulse?.cancel()
  window.clearTimeout(timer)
  timer=undefined
  update()
 }
 function play(){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   pulse=run.animate([{backgroundSize:'0% 3px'},{backgroundSize:'100% 3px'}],{duration:remaining})
  }
  end=performance.now()+remaining
  timer=window.setTimeout(()=>show(step+1,true),remaining)
  update()
 }
 function show(n:number,auto=false){
  pause()
  step=n
  remaining=1000*(seconds[n]||0)
  render(step)
  if(auto&&step>0&&step<last)play()
  else update()
 }
 run.onclick=()=>timer!==undefined?pause():step<=0||step===last?show(1,true):play()
 next.onclick=()=>show(step+1)
 restart.onclick=()=>{show(0);window.scrollTo(0,0);run.focus({preventScroll:true})}
 btn('[data-fault]').onclick=()=>show(-1)
 btn('[data-evidence]').onclick=()=>{pause();dialog.showModal();dialog.scrollTop=0}
 btn('[data-close]').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 show(0)
 return show
}
