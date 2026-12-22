// The native scroll position is the sole clock; no scroll hijacking or autonomous loop.
(() => {
 const root=document.getElementById('tonalia-experience'); if(!root)return;
 const acts=[...root.querySelectorAll('[data-act]')];
 const media=matchMedia('(min-width:1100px) and (min-height:691px) and (prefers-reduced-motion:no-preference)');
 let pending=false, active=new Set(acts);
 const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)active.add(e.target);else active.delete(e.target);}schedule();},{rootMargin:'100% 0px 100% 0px'}):null;
 acts.forEach(a=>observer?.observe(a));
 const clamp=v=>Math.max(0,Math.min(1,v));
 function draw(){pending=false; if(!media.matches){acts.forEach(a=>a.style.setProperty('--p','1'));return;}
 const vh=window.innerHeight;
 const measures=[...active].map(a=>[a,a.getBoundingClientRect()]);
 for(const [a,r] of measures){const pinned=a.classList.contains('exp-pinned')||a.classList.contains('scroll-hero-track');const p=pinned?clamp(-r.top/Math.max(1,r.height-vh)):clamp((vh-r.top)/(vh+r.height));a.style.setProperty('--p',p.toFixed(4));}}
 function schedule(){if(!pending){pending=true;requestAnimationFrame(draw)}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});media.addEventListener?.('change',schedule);schedule();
 document.getElementById('open-tonali-from-landing')?.addEventListener('click',()=>{const d=document.getElementById('tonalia-robot');if(d&&!d.open)d.querySelector('summary')?.click();});
})();