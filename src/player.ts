export function player(label:string, schedule:number[], render:(step:number)=>void, evidence:string){
 const select=(q:string)=>document.querySelector<HTMLButtonElement>(q)!
 const controls=select('#transport')
 controls.innerHTML='<button data-run>'+label+'</button><button data-next>Next step</button><button data-restart>Restart</button><button data-fault></button>'
 const run=select('[data-run]'), next=select('[data-next]'), fault=select('[data-fault]')
 const dialog=document.querySelector('dialog')!
 dialog.innerHTML='<button data-close>Close</button>'+evidence
 const last=schedule.length
 let timer:number|undefined,step=0,end=0,remaining=0
 function stop(){
  window.clearTimeout(timer)
  if(timer!==undefined)remaining=Math.max(10,end-Date.now())
  timer=undefined
  run.textContent=!step?label:step===last||step===-1?'Replay':'Resume'
 }
 function show(n:number,play=false){
  stop()
  step=n
  render(n)
  next.disabled=step===last||step===-1
  remaining=schedule[n]?1000*schedule[n]:0
  stop()
  if(play&&n>0&&n<last)spin()
 }
 function spin(){
  run.textContent='Pause'
  end=Date.now()+remaining
  timer=window.setTimeout(()=>show(step+1,true),remaining)
 }
 run.onclick=()=>{if(timer!==undefined)stop();else if(step<=0||step===last)show(1,true);else spin()}
 next.onclick=()=>show(step+1)
 select('[data-restart]').onclick=()=>show(0)
 fault.onclick=()=>show(-1)
 select('[data-evidence]').onclick=()=>{stop();dialog.showModal()}
 select('[data-close]').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 show(0)
 return show
}
