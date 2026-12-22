// The native scroll position is the sole clock; no scroll hijacking or autonomous loop.
(() => {
 const root=document.getElementById('tonalia-experience'); if(!root)return;
 const acts=[...root.querySelectorAll('[data-act]')];
 const media=matchMedia('(min-width:1100px) and (min-height:691px) and (prefers-reduced-motion:no-preference)');
 let pending=false;
 const hero=root.querySelector('.scroll-hero-track > .hero');
 const title=hero?.querySelector('.hero-title');
 const orb=hero?.querySelector('.hero-sphere');
 const desktop=matchMedia('(min-width:1100px) and (orientation:landscape)');
 let gridShift=0;
 const clamp=v=>Math.max(0,Math.min(1,v));
 function draw(){
   pending=false;
   const vh=window.innerHeight;
   // Seven geometry reads, batched before writes; no asynchronous intersection gate.
   const measures=acts.map(a=>[a,a.getBoundingClientRect()]);
   let alignment=null;
   if(hero&&title&&orb&&desktop.matches){
     const hr=hero.getBoundingClientRect(),tr=title.getBoundingClientRect(),or=orb.getBoundingClientRect();
     const first=title.querySelector('[data-hero-typewriter-segment]')?.getBoundingClientRect();
     const second=title.querySelector('.hero-title-accent')?.getBoundingClientRect();
     const axis=first&&second&&second.height>0&&second.top>first.top?(first.bottom+second.top)/2:tr.top+tr.height/2;
     if(hr.bottom>0&&hr.top<vh) alignment={y:axis-hr.top,shift:axis-(or.top+or.height/2-gridShift)};
   }
   for(const [a,r] of measures){
     const pinned=a.classList.contains('exp-pinned')||a.classList.contains('scroll-hero-track');
     const p=media.matches?(pinned?clamp(-r.top/Math.max(1,r.height-vh)):clamp((vh-r.top)/(vh+r.height))):1;
     a.style.setProperty('--p',p.toFixed(4));
     if(a.classList.contains('exp-creation'))a.style.setProperty('--entry',clamp((vh-r.top)/vh).toFixed(4));
   }
   if(alignment){
     if(window.innerWidth>=1351){hero.style.setProperty('--orb-title-y',alignment.y.toFixed(2)+'px');gridShift=0;}
     else {gridShift=alignment.shift;hero.style.setProperty('--orb-grid-shift',gridShift.toFixed(2)+'px');}
   }
 }
 function schedule(){if(!pending){pending=true;requestAnimationFrame(draw)}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
 media.addEventListener?.('change',schedule);desktop.addEventListener?.('change',schedule);
 if(title&&'ResizeObserver' in window)new ResizeObserver(schedule).observe(title);
 title?.addEventListener('animationend',schedule);document.fonts?.ready.then(schedule);schedule();
 const flow=root.querySelector('.exp-integration');
 if(flow&&'IntersectionObserver' in window)new IntersectionObserver(entries=>{for(const e of entries)flow.classList.toggle('flow-visible',e.isIntersecting);},{threshold:.07}).observe(flow);
 // Repeat only the three existing cards; original links are keyboard reachable.
 const projects=root.querySelector('#proyectos');
 const group=projects?.querySelector('.project-marquee-group');
 const track=group?.parentElement;
 if(group&&track){
   for(let i=0;i<2;i++){
     const copy=group.cloneNode(true);
     copy.classList.add('project-marquee-copy');
     copy.setAttribute('aria-hidden','true');
     copy.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
     copy.querySelectorAll('[aria-labelledby]').forEach(e=>e.removeAttribute('aria-labelledby'));
     copy.querySelectorAll('a').forEach(a=>a.tabIndex=-1);
     track.append(copy);
   }
   projects.classList.add('project-marquee-ready');
 }
 document.getElementById('open-tonali-from-landing')?.addEventListener('click',()=>{const d=document.getElementById('tonalia-robot');if(d&&!d.open)d.querySelector('summary')?.click();});
})();