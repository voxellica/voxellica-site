'use strict'
const $=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q))
const en=document.documentElement.lang==='en', t=(zh,us)=>en?us:zh
const dark=matchMedia('(prefers-color-scheme: dark)')
function applyMode(mode){
  document.documentElement.dataset.theme=mode
  $('#theme').setAttribute('aria-pressed',mode==='dark')
}
applyMode(document.documentElement.dataset.theme||(dark.matches?'dark':'light'))
$('#theme').onclick=()=>{
  const mode=document.documentElement.dataset.theme==='dark'?'light':'dark'
  applyMode(mode)
  try{localStorage.setItem('voxellica-theme',mode)}catch{}
}
const menu=$('#menu'), nav=$('nav')
function setMenu(show){
  menu.setAttribute('aria-expanded',show)
  nav.classList.toggle('show',show)
}
menu.onclick=()=>setMenu(!nav.classList.contains('show'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)})
const links=all('nav a')
function markCurrent(){
  let active='home'
  for(const a of links)if($(a.hash).getBoundingClientRect().top<window.innerHeight*.38)active=a.hash.slice(1)
  const maxY=document.documentElement.scrollHeight-window.innerHeight
  if(maxY-window.scrollY<3){
    const linked=links.find(a=>a.hash===location.hash)
    const headingVisible=linked&&$(linked.hash).getBoundingClientRect().top>=$('.top').offsetHeight-2
    active=headingVisible?linked.hash.slice(1):maxY>2?'about':'home'
  }
  links.forEach(a=>{
    if(a.hash==='#'+active)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  })
}
const observe=new IntersectionObserver(markCurrent,{threshold:[0,.05,.15,.3,.5,.75,.9,1]})
all('main section, footer').forEach(node=>observe.observe(node))
all('.locale a').forEach(a=>a.addEventListener('click',ev=>{
  if(a.hasAttribute('aria-current'))ev.preventDefault()
  else a.hash=$('nav [aria-current]')?.hash||location.hash
}))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const easing='cubic-bezier(.18,.76,.19,1)'
const projects=all('.project')
function reveal(node,delay=0,dx=0){
  if(reduced.matches||!node.animate)return
  node.animate([{opacity:dx?1:0,transform:`translate(${dx}px,${dx?0:17}px)`},{opacity:1,transform:'none'}],
    {duration:dx?450:590,delay,easing,fill:'backwards'})
}
const arrival=new IntersectionObserver(entries=>{
  let delay=0
  for(const entry of entries)if(entry.isIntersecting){
    arrival.unobserve(entry.target)
    reveal(entry.target,delay)
    delay+=65
  }
},{threshold:.07})
all('.project,.note,.about>div,.section-head,#notes h2,.about h2').forEach(n=>arrival.observe(n))
const filters=all('.filter button')
filters.forEach((b,i)=>b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true')return
  filters.forEach(n=>n.setAttribute('aria-pressed',n===b))
  const before=projects.map(p=>p.hidden?null:p.getBoundingClientRect().left)
  projects.forEach((p,j)=>{
    arrival.unobserve(p)
    p.getAnimations().forEach(a=>a.cancel())
    p.hidden=!!i&&i!==Number(p.dataset.group)
  })
  projects.forEach((p,j)=>{
    if(!p.hidden)reveal(p,before[j]==null?55*j:0,before[j]==null?0:before[j]-p.getBoundingClientRect().left)
  })
})

const angleButtons=all('.angles button')
angleButtons.forEach((button,i)=>button.onclick=()=>{
  angleButtons.forEach(b=>b.setAttribute('aria-pressed',b===button))
  all('.angles > img, .angles > #turntable').forEach((panel,n)=>panel.hidden=n!==i)
  $('.angles figcaption span').textContent=i?t('实机画面','In engine'):t('车型预览','Car viewer')
})
let origin,returnUrl
const dialogs=all('dialog')
function route(){
  setMenu(false)
  markCurrent()
  const id=location.hash.slice(1), next=dialogs.find(d=>d.dataset.page===id)
  const old=$('dialog[open]')
  if(old===next)return
  if(old)old.close()
  document.body.classList.toggle('lock',!!next)
  if(next){
    if(id==='night'){
      const picture=$('#turntable img')
      if(!picture.hasAttribute('src'))picture.src=picture.dataset.src
    }
    if(!old)origin=document.activeElement
    next.showModal()
    next.scrollTop=0
  }else if(old){
    origin?.focus({preventScroll:true})
    origin=returnUrl=null
  }
}
function closePage(){
  history.replaceState(null,'',returnUrl||location.pathname+location.search)
  route()
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]')
  if(!a||e.ctrlKey||e.metaKey||e.shiftKey||!dialogs.some(d=>'#'+d.dataset.page===a.hash))return
  e.preventDefault()
  if(!$('dialog[open]')){
    returnUrl=location.href
    history.pushState(null,'',a.hash)
  }else history.replaceState(null,'',a.hash)
  route()
})
$('[data-privacy]').onclick=()=>{returnUrl=location.href;location.hash='privacy'}
dialogs.forEach(d=>{
  d.querySelector('[data-close]').onclick=closePage
  d.oncancel=e=>{e.preventDefault();closePage()}
  d.onclick=e=>{if(e.target===d)closePage()}
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('show')){setMenu(false);menu.focus()}
})
window.addEventListener('hashchange',route)
document.addEventListener('scrollend',markCurrent)

route()
