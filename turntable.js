'use strict'
;(()=>{
  const view=document.querySelector('#turntable'), image=view.querySelector('img')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const total=72, cache=new Map()
  const wrap=i=>(i%total+total)%total
  let current=0, desired=0, drag=null, sequence=0, frame, update
  // Cache just the nearby poses. Do not fetch the entire turntable on page load.
  function load(i){
    i=wrap(i)
    if(!cache.has(i)){
      const asset=new Image()
      asset.src=`asset-car-${i}.webp`
      const ready=asset.decode().then(()=>asset,()=>asset.naturalWidth?asset:null)
      cache.set(i,ready)
      if(cache.size>14)cache.delete(cache.keys().next().value)
    }
    return cache.get(i)
  }
  function show(i){
    i=wrap(i)
    desired=i
    if(current===i)return
    const apply=asset=>{
      if(!asset||desired!==i)return
      current=i
      image.src=asset.src
      view.setAttribute('aria-valuenow',String(i*5))
      view.setAttribute('aria-valuetext',`${i*5}°`)
    }
    load(i).then(apply)
  }
  function stop(){
    sequence++
    cancelAnimationFrame(frame)
    cancelAnimationFrame(update)
    desired=current
  }
  async function spin(steps){
    stop()
    const ticket=sequence, start=current
    if(reduced.matches||navigator.connection?.saveData){
      show(start+steps)
      return
    }
    const poses=Array.from({length:Math.abs(steps)},(_,i)=>load(start+(i+1)*Math.sign(steps)))
    await Promise.race([Promise.all(poses),new Promise(done=>setTimeout(done,450))])
    if(ticket!==sequence)return
    let then=0,elapsed=0
    function tick(now){
      if(then)elapsed+=Math.min(now-then,55)
      then=now
      const p=Math.min(1,elapsed/420)
      show(start+Math.round(steps*p*(2-p)))
      if(p<1)frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
  }
  view.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    stop()
    drag={id:e.pointerId,origin:current,x:e.clientX,moved:false,step:Math.max(7,view.clientWidth/60)}
    view.setPointerCapture(e.pointerId)
    for(const n of [-2,-1,1,2])load(current+n)
  }
  function follow(e){
    if(!drag||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x
    if(Math.abs(dx)>4)drag.moved=true
    if(!drag.moved)return
    const angle=drag.origin-Math.round(dx/drag.step)
    const direction=Math.sign(angle-drag.origin)
    cancelAnimationFrame(update)
    update=requestAnimationFrame(()=>{
      show(angle)
      if(!navigator.connection?.saveData)load(angle+direction)
    })
  }
  view.onpointermove=follow
  view.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    follow(e)
    if(!drag.moved)spin(e.clientX<view.getBoundingClientRect().left+view.clientWidth/2?9:-9)
    drag=null
  }
  view.onlostpointercapture=view.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null}
  view.onkeydown=e=>{
    const commands={ArrowLeft:-1,ArrowDown:-1,ArrowUp:1,ArrowRight:1,PageUp:9,PageDown:-9,Home:-current,End:total-1-current}
    if(!(e.key in commands))return
    e.preventDefault()
    const dest=desired+commands[e.key]
    stop()
    show(e.key==='Home'?0:e.key==='End'?total-1:dest)
  }
  reduced.addEventListener('change',stop)
})()
