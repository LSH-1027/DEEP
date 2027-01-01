(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const home = document.body.dataset.deepHome === 'true';
  let frame = 0;
  let canvas, ctx, motes = [], width = 0, height = 0, previous = 0;
  const resize = () => {
    if (!canvas) return;
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * ratio; canvas.height = height * ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    motes = Array.from({length:Math.min(65,Math.round(width / 23))},()=>({
      x:Math.random()*width,y:Math.random()*height,r:.35+Math.random()*1.15,
      speed:5+Math.random()*13,phase:Math.random()*6.28
    }));
  };
  const draw = time => {
    if (reduced.matches || document.hidden) { frame=0; return; }
    const dt = previous ? Math.min((time-previous)/1000,.05) : 0;
    previous=time; ctx.clearRect(0,0,width,height);
    for (const m of motes) {
      m.y-=m.speed*dt; m.x+=Math.sin(time*.0006+m.phase)*dt*5;
      if(m.y < -3) {m.y=height+3;m.x=Math.random()*width;}
      ctx.beginPath();ctx.fillStyle='rgba(208,128,96,'+(.15+.16*(1+Math.sin(time*.001+m.phase))/2)+')';
      ctx.arc(m.x,m.y,m.r,0,Math.PI*2);ctx.fill();
    }
    frame=requestAnimationFrame(draw);
  };
  const start = () => {
    if(reduced.matches || frame || document.hidden) return;
    if(!canvas) {
      const layer=document.createElement('div');layer.className='atmosphere';layer.setAttribute('aria-hidden','true');
      canvas=document.createElement('canvas');layer.append(canvas);document.body.append(layer);ctx=canvas.getContext('2d');
      if(!ctx) return;
      resize();
    }
    previous=0;frame=requestAnimationFrame(draw);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else start();});
  addEventListener('resize',resize);
  reduced.addEventListener('change',()=>{if(reduced.matches){cancelAnimationFrame(frame);frame=0;}else start();});
  start();

  if(home && !reduced.matches) {
    let seen=false;try{seen=sessionStorage.getItem('deep-intro-seen')==='1';}catch{}
    if(!seen) {
      const intro=document.createElement('div');intro.className='deep-intro';
      intro.innerHTML='<div class="intro-mark" aria-hidden="true"><strong>DEEP<span>.</span></strong><small>CONNECTION ESTABLISHED</small><div class="intro-line"></div></div><button class="intro-skip" type="button">SKIP / 건너뛰기</button>';
      document.body.append(intro);
      let closed=false;
      const close=()=>{
        if(closed)return;closed=true;
        try{sessionStorage.setItem('deep-intro-seen','1');}catch{}
        intro.classList.add('is-leaving');
        setTimeout(()=>intro.remove(),600);
      };
      intro.querySelector('button').addEventListener('click',close);
      setTimeout(close,1850);
    }
  }
  if('IntersectionObserver' in window && !reduced.matches) {
    const observer=new IntersectionObserver(entries=>{
      for(const e of entries) if(e.isIntersecting){e.target.classList.add('in-view');observer.unobserve(e.target);}
    },{threshold:.12});
    document.querySelectorAll('.section, .platforms .option').forEach(el=>{
      el.classList.add('motion-reveal');observer.observe(el);
    });
  }
  let pending=false;
  const updateScene=()=>{
    pending=false;
    const art=document.querySelector('.hero-art');
    if(art && !reduced.matches) art.style.setProperty('--scene-shift',Math.min(scrollY*.13,65)+'px');
  };
  addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(updateScene);}},{passive:true});
})();
