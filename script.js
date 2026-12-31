/* Taufiq Rayan T · progressive interaction layer. The document is readable without it. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const mobile = matchMedia('(max-width: 800px)');
  const desktopPointer = matchMedia('(min-width: 801px) and (pointer: fine) and (hover: hover)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Read the preference once per change, outside the canvas loop.
  let prefersReduced = reduced.matches;
  const dataSaver = navigator.connection?.saveData;
  const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  const available = !!(gsap && ScrollTrigger);
  const clamp = (min, value, max) => Math.max(min, Math.min(value, max));
  const fraction = value => clamp(0, value, 1);
  let paused = Boolean(dataSaver);
  try { paused ||= sessionStorage.getItem('motion') === 'off'; } catch { /* local files */ }
  const moving = () => !paused && !prefersReduced;
  root.classList.add('has-js');
  root.classList.toggle('still', !moving());

  // Mobile navigation. Closing is interruptible and never strands keyboard focus.
  const menu = $('.menu'), nav = $('#navigation');
  menu.hidden = false;
  function setMenu(open, returnFocus = false) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.classList.toggle('open', open);
    nav.toggleAttribute('inert', mobile.matches && !open);
    if (returnFocus) menu.focus({preventScroll:true});
  }
  setMenu(false);
  menu.addEventListener('click', e => {
    const next = !nav.classList.contains('open');
    setMenu(next);
    if (next && !e.detail) nav.firstElementChild.focus({preventScroll:true});
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && nav.classList.contains('open')) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false, true);
  });
  document.addEventListener('focusin', e => {
    if (nav.classList.contains('open') && !nav.contains(e.target) && e.target !== menu) setMenu(false);
  });
  mobile.addEventListener('change', () => setMenu(false));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('entered')));

  const copy = $('.copy'), address = $('#email'), notice = $('.notice');
  copy.hidden = false;
  let clearNotice;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      notice.textContent = 'Email address copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice.textContent = 'Address selected. Use Copy to save it.';
    }
    clearTimeout(clearNotice);
    clearNotice = setTimeout(() => { notice.textContent = ''; }, 3200);
  });

  // The active bar moves independently of the labels, so switching never changes layout.
  const rail = $('.project-rail'), tabList = $('.project-tabs'), indicator = $('.indicator');
  const tabs = all('[role=tab]'), panels = all('.project-panel');
  let active = 0;
  rail.hidden = false;
  $('.project-shell').classList.add('ready');
  function placeIndicator() {
    const tab = tabs[active], first = tabs[0];
    const w = Math.max(first.offsetWidth, 1), h = Math.max(first.offsetHeight, 1);
    Object.assign(indicator.style, {
      width: w + 'px', height: h + 'px',
      transform: 'translate3d(' + tab.offsetLeft + 'px,' + tab.offsetTop + 'px,0) scale(' +
        (tab.offsetWidth / w) + ',' + (tab.offsetHeight / h) + ')'
    });
  }
  function choose(index, source) {
    active = index;
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = panels[i];
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.setAttribute('aria-hidden', String(!selected));
      panel.toggleAttribute('inert', !selected);
      panel.tabIndex = selected ? 0 : -1;
    });
    placeIndicator();
    if (source === 'keyboard') {
      const tab = tabs[index];
      tab.focus({preventScroll:true});
      const {top, bottom} = tab.getBoundingClientRect();
      const margin = 8; // Include the focus outline and its offset.
      const delta = top < margin ? top - margin : Math.max(0, bottom + margin - innerHeight);
      if (delta) window.scrollBy({top:delta, behavior:'instant'});
    }
    if (source) {
      const hash = '#' + panels[index].id;
      if (location.hash !== hash) history.replaceState(history.state, '', hash);
    }
  }
  function linkedTab() {
    const target = panels.findIndex(panel => '#' + panel.id === location.hash);
    if (target !== -1) choose(target);
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => choose(i, 'click'));
    tab.addEventListener('keydown', e => {
      let next;
      if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      else return;
      e.preventDefault();
      choose(next, 'keyboard');
    });
  });
  choose(0);
  linkedTab();
  window.addEventListener('hashchange', linkedTab);
  if ('ResizeObserver' in window) new ResizeObserver(placeIndicator).observe(tabList);
  else window.addEventListener('resize', placeIndicator);

  // Only the first copy is exposed to screen readers.
  for (const row of [$('.belt'), $('.ribbon')]) {
    const repeat = row.firstElementChild.cloneNode(true);
    repeat.setAttribute('aria-hidden','true');
    row.append(repeat);
    row.classList.add('loop');
  }

  const movie = $('video'), motion = $('.motion');
  let movieVisible = false;
  // Reveal the film only when playback starts. The still also covers blocked autoplay.
  movie.addEventListener('playing', () => movie.classList.add('has-frame'), {once:true});
  movie.addEventListener('error', () => movie.classList.remove('has-frame'));
  function playback() {
    const shouldPlay = moving() && !document.hidden && movieVisible;
    if (shouldPlay) {
      if (!movie.hasAttribute('src')) movie.src = movie.dataset.film;
      movie.muted = true;
      movie.play().catch(() => { /* Poster remains visible on browsers that block autoplay. */ });
    } else movie.pause();
  }
  function inView(element, fn) {
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    // Browsers can report edge-to-edge contact even when there are no visible pixels.
    const threshold = .001;
    const observer = new IntersectionObserver(entries => {
      const entry = entries[entries.length-1];
      fn(entry.isIntersecting && entry.intersectionRatio >= threshold);
    }, {threshold});
    observer.observe(element);
  }
  inView(movie, visible => {
    movieVisible=visible;
    playback();
  });
  for (const strip of [$('.belt-mask'), $('.marquee')]) {
    inView(strip, visible => strip.classList.toggle('is-view', visible));
  }
  document.addEventListener('visibilitychange', playback);

  // Oscillating wireframe and stars share one clock. No canvas frames outside the viewport.
  const surfaces = [];
  let frame = 0;
  function tick(now) {
    frame = 0;
    if (document.hidden || !moving()) return;
    let next = false;
    for (const surface of surfaces) {
      if (!surface.visible) continue;
      next = true;
      const dt = Math.min(60, now - surface.last);
      if (dt >= surface.delay) {
        surface.time += dt / 1000;
        surface.last = now;
        surface.paint(surface.time, dt);
      }
    }
    if (next) frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (frame || !moving() || document.hidden || !surfaces.some(s => s.visible)) return;
    frame = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', wake);
  function surface(canvas, draw, fps) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const state = { visible:false, last:0, time:0, delay:1000/fps - 1, width:0, height:0 };
    function resize() {
      if (!state.visible) return;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (state.width === width && state.height === height) return;
      const ratio = Math.min(devicePixelRatio || 1, 1.5, 2050/Math.max(width, height, 1));
      state.width = width; state.height = height;
      canvas.width = Math.round(width*ratio); canvas.height = Math.round(height*ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      state.paint(state.time, 0);
    }
    state.paint = (t,dt) => {
      ctx.clearRect(0, 0, state.width, state.height);
      draw(ctx, state.width, state.height, t, dt);
    };
    surfaces.push(state);
    inView(canvas, visible => {
      state.visible = visible;
      if (visible) { resize(); state.last = performance.now(); wake(); }
    });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
  }

  // Project a rippling, triangulated grid. Batch all strokes of the same weight.
  let meshPhase = 0;
  const grid = new Float32Array(96 * 52 * 2);
  function drawTerrain(ctx, w, h, t) {
    const cols = w < 700 ? 48 : 84, rows = w < 700 ? 23 : 39;
    const anim = .36 * t + meshPhase;
    const sin = Math.sin, cos = Math.cos;
    const p = (x,y) => 2*(y*(cols+1)+x);
    for (let y=0; y<=rows; y++) {
      const v=y/rows, d=v*v, u=anim*.66+v*5.2;
      for (let x=0; x<=cols; x++) {
        const a=x/cols, i=p(x,y);
        const jitter=sin(45*x+13.48*y)*cos(43.7*x+16.71*y);
        const z=sin(10*a+u)*.059+cos(19*a-4*v-anim*.7)*.046+
          sin(34*a-3*v+2*u)*.039+cos(54*a+u*1.6)*.021+sin(13*v+u+4*a)*.042;
        grid[i]=w*(.5+(a-.5)*(1.08+.57*d)+.005*jitter);
        grid[i+1]=h*(.5+.39*d-.17*a+z+.04*jitter);
      }
    }
    ctx.lineWidth=.65;
    for(let pass=0; pass<2; pass++) {
      ctx.beginPath();
      for(let y=1;y<=rows;y++) {
        for(let x=1;x<=cols;x++) {
          const i=p(x,y), j=p(x,y-1);
          if (!pass) {
            ctx.moveTo(grid[i-2], grid[i-1]); ctx.lineTo(grid[i], grid[i+1]); ctx.lineTo(grid[j],grid[j+1]);
          } else {
            ctx.moveTo(grid[i], grid[i+1]); ctx.lineTo(grid[j-2],grid[j-1]);
          }
        }
      }
      ctx.strokeStyle=pass ? 'rgba(194,194,202,.064)' : 'rgba(194,194,202,.115)';
      ctx.stroke();
    }
  }

  // Perspective star travel. Depth is time-based and the scroll position controls velocity.
  let warpSpeed=0, warpTarget=0, distance=0;
  let seed=739814;
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const stars = Array.from({length:1250}, () => {
    const angle = random()*Math.PI*2, radius = .078+.71*random();
    return {x:Math.cos(angle)*radius, y:Math.sin(angle)*radius, z:random(), size:.45+random()*.98};
  });
  function drawStars(ctx,w,h,_t,dt) {
    // Retarget from the current speed, even if the visitor scrolls straight back.
    const step=dt/340;
    warpSpeed+=clamp(-step,warpTarget-warpSpeed,step);
    const warp = moving() ? warpSpeed*warpSpeed*(3-2*warpSpeed) : 0, scale=Math.max(w,h*.94);
    distance=(distance+dt*(.000038+.00054*warp))%1;
    const n = w<760?430:Math.min(1250, Math.round(w*.82));
    ctx.fillStyle='#fff';
    ctx.strokeStyle='#fff';
    for (let i=0; i<n; i++) {
      const s=stars[i];
      const z=(s.z+1-distance)%1+.048;
      const a=.52/z;
      const x=s.x*scale*a, y=s.y*scale*a, x1=x+w*.5, y1=y+h*.5;
      if (x1 < -.18*w || x1 > 1.18*w || y1 < -.18*h || y1 > 1.18*h) continue;
      const size=Math.min(2.35, s.size*(.43+.71*a));
      ctx.globalAlpha=Math.min(1, (1.05-z)*1.86)*(.6+.25*s.size);
      if (warp < .016) {
        if (size<1.2) ctx.fillRect(x1,y1,size,size);
        else { ctx.beginPath(); ctx.arc(x1,y1,size*.64,0,Math.PI*2); ctx.fill(); }
      } else {
        const trail=warp*Math.min(.46,.14/z);
        ctx.lineWidth=Math.min(size,1.85);
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x1-x*trail,y1-y*trail); ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
  // The storm moves independently of scroll, using the same visibility and pause clock.
  const rain = Array.from({length: 370}, () => ({
    x: random(), y: random(), depth: .24 + .76*random()
  }));
  function drawWeather(ctx,w,h,t) {
    if (!moving() || !w || !h) return;
    const sky = h;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    // Map the two fires to the painting's cover crop and 20% horizontal anchor.
    const width = Math.max(w,2*h), height=width/2;
    const left=(w-width)*.2, top=(h-height)/2;
    for (const [u,v,size] of [[.21,.48,.105],[.84,.62,.05]]) {
      const cx=left+u*width, cy=top+v*height;
      const r=width*size;
      if (cx-r>w || cx+r<0) continue;
      const pulse=.8+.12*Math.sin(t*5+u)+.08*Math.cos(t*11+v);
      const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,r*pulse);
      glow.addColorStop(0,'rgba(255,168,38,.52)');
      glow.addColorStop(.56,'rgba(255,72,8,.29)');
      glow.addColorStop(1,'transparent');
      ctx.fillStyle=glow;
      ctx.fillRect(cx-r,cy-r,2*r,2*r);
      for (let i=0;i<70;i++) {
        const spark=rain[i], age=(t*(.22+spark.depth*.28)+spark.y)%1;
        const x=cx+r*((spark.x-.5)*1.7-age*.53+.11*Math.sin(t*3+i));
        const y=cy+r*(.65-2.9*age);
        ctx.globalAlpha=Math.sin(age*Math.PI)*.93;
        ctx.fillStyle=i%3?'#ff8c21':'#ffe89a';
        ctx.beginPath();
        ctx.arc(x,y,.35+spark.depth*1.2,0,2*Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    // Slowly rolling smoke above the water.
    for (let i=0; i<6; i++) {
      const x = w*(.09+i*.17+.095*Math.sin(.44*t+i));
      const y = sky*(.34+.085*Math.cos(.7*t+i*3));
      const r = Math.max(w*.19,160);
      const cloud = ctx.createRadialGradient(x,y,0,x,y,r);
      cloud.addColorStop(0,i<2?'rgba(255,146,58,.32)':'rgba(178,196,212,.18)');
      cloud.addColorStop(1,'transparent');
      ctx.fillStyle=cloud;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    // Wind carries the close drops faster than the distant spray.
    const wind = .28+.07*Math.sin(t*1.6);
    for (let i=0; i<(w<700?115:rain.length); i++) {
      const drop=rain[i], d=drop.depth;
      const travel=t*(220+750*d);
      const y=(drop.y*(sky+40)+travel)%(sky+40)-20;
      const x=((drop.x*w-travel*.28)%w+w)%w;
      ctx.globalAlpha=(.04+.21*d*d)*Math.min(1,Math.max(0,(sky-y)/(.25*sky)));
      ctx.strokeStyle='#d6e5f0';
      ctx.lineWidth=.4+.8*d;
      const length=4+20*d*d;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x-wind*length,y+length);
      ctx.stroke();
    }
    ctx.restore();
  }
  surface($('.weather'),drawWeather,30);
  surface($('.terrain'), drawTerrain, 24);
  surface($('.stars'), drawStars, mobile.matches?30:60);


  // Scroll tracks use native sticky positioning. ScrollTrigger only drives their contents.
  const about = $('.bio p');
  const original = about.textContent;
  const words = original.split(' ').map(text => {
    const span = document.createElement('span');
    span.className = 'word';
    span.textContent = text;
    return span;
  });
  const skills = $('.skills'), wheel = $('.wheel'), list = $('.wheel-list');
  const labels = all('.wheel-list li'), focusRows = all('.focus-list li');
  const orbit = $('.orbit'), stage = $('.orbit-stage'), flights = all('.flight');
  const groups = flights.map(f => [...f.querySelectorAll('article')]);
  const focus = $('.focus');
  const cleanup = [];
  const triggers = [];
  let motionContext;
  function track(trigger, start, end, paint) {
    const apply = self => paint(self.progress);
    triggers.push(ScrollTrigger.create({
      trigger, start, end, onUpdate:apply, onRefresh:apply, invalidateOnRefresh:true
    }));
  }
  function startTracks() {
    const tall = innerHeight >= 590;
    const canStick = tall && $('.bio').offsetHeight < innerHeight * .9 &&
      (mobile.matches || $('.tool-copy').offsetHeight < innerHeight * .78);
    root.classList.toggle('tracks', canStick);
    root.classList.toggle('warp', innerHeight >= 460 && innerWidth >= 315);
    if (canStick) {
      about.replaceChildren(...words.flatMap((w,i) => i===0?[w]:[' ',w]));
      track('.about','top 34%','bottom 106%', progress => {
        const position = progress * (words.length + 2);
        words.forEach((w,i) => {
          const level = Math.round(128 + 113 * fraction((position-i) * .50));
          if (+w.dataset.level !== level) {
            w.style.color='rgb('+level+','+level+','+level+')';
            w.dataset.level=level;
          }
        });
      });
      if (!mobile.matches) {
        let from=0, to=0;
        function moveSkills({progress}) {
          meshPhase=progress*2.4;
          list.style.transform='translate3d(0,'+(from+(to-from)*progress).toFixed(2)+'px,0)';
        }
        triggers.push(ScrollTrigger.create({
          trigger: skills, start: 'top top', end: 'bottom bottom', onUpdate:moveSkills,
          onRefresh(self) {
            from=wheel.clientHeight*.53;
            to=wheel.clientHeight*.47-list.offsetHeight;
            moveSkills(self);
          }
        }));
      } else {
        track(wheel, 'top 80%', 'bottom 20%', p => {
          meshPhase=p*1.5;
          labels.forEach((el,i) => {
            const diff = Math.abs((p*1.5-.25)*(labels.length-1)-i);
            el.style.opacity = (.43+.57*fraction(1.6-diff*.62)).toFixed(2);
          });
        });
      }
    }
    track(focus, 'top bottom','bottom top',p => {
      focus.style.setProperty('--flow-y', (6 - p*12).toFixed(2)+'%');
    });
    if (!desktopPointer.matches) {
      const rows=$('.focus-list');
      track(rows,'top 52%','bottom 52%',p => {
        const index=p===1 || p===0 ? -1 : Math.floor(p*focusRows.length);
        focusRows.forEach((el,i) => el.classList.toggle('active',i===index));
      });
    }
    if (root.classList.contains('warp')) {
      const axes = [[-.14,0,.15],[-.11,.235,-.235]];
      const turns = [[-10,-10,-10],[0,3,-1]];
      let w,h,cardW,cardH;
      const renderFlight = ({progress:p}) => {
        const next = p >= .5;
        if (next !== Boolean(warpTarget)) {
          warpTarget=Number(next);
          stage.classList.toggle('next',next);
        }
        for (let g=0;g<2;g++) {
          const progress=(p-g*.5)*2;
          // Staggered depth keeps the copy stationary while the cards pass by.
          // Keep the remaining cards in their original animation slots.
          for (let i=0;i<groups[g].length;i++) {
            const card = groups[g][i];
            const j = i + axes[g].length - groups[g].length;
            const compact = w < 820 || w / cardW < 4.3;
            const v = compact ? fraction((progress-.044-i*.205)/.493) : fraction((progress-.045-i*.175)/.59);
            const angle = turns[g][j] * (1 - v) + 3*v;
            const left = clamp(-w*.45+cardW/2,axes[g][j]*w,w*.45-cardW/2);
            const y=h+cardH*.22 - v*(h+cardH*1.44);
            card.style.transform = 'translate3d('+ (left-cardW*.5).toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + angle.toFixed(1) + 'deg) scale(' + (.89 + .11*Math.sin(v*Math.PI)).toFixed(3) + ')';
          }
        }
      };
      // Use the sticky track itself as the source of truth after deep links and resizes.
      let start, span;
      const sync = () => renderFlight({progress:fraction((scrollY-start)/span)});
      const measure = () => {
        w=stage.clientWidth; h=stage.clientHeight;
        cardW=groups[0][0].offsetWidth;
        cardH=Math.max(...groups.flat().map(el=>el.offsetHeight));
        start=orbit.getBoundingClientRect().top+scrollY;
        span=Math.max(1,orbit.offsetHeight-h);
        sync();
      };
      measure();
      window.addEventListener('scroll',sync,{passive:true});
      ScrollTrigger.addEventListener('refresh',measure);
      const sizes=new ResizeObserver(measure);
      sizes.observe(document.body);
      sizes.observe(stage);
      cleanup.push(()=>{
        window.removeEventListener('scroll',sync);
        ScrollTrigger.removeEventListener('refresh',measure);
        sizes.disconnect();
      });
    }
    // Section transitions are restrained. They never block a click or hide text on anchor jumps.
    for (const el of all('.questions, .story-text, .workbench, .section-heading, .personal-inner, .contact-inner')) {
      gsap.from(el,{ y: 32, immediateRender:false, duration:.77, ease:'power3.out',
        scrollTrigger:{trigger:el, start:'top 94%', once:true}, clearProps:'transform,opacity' });
    }
    // Keep the edges inside the frame throughout the scroll.
    for (const [image, trigger, travel] of [
      ['.portrait img', '.workbench', 5],
      ['.seascape', '.personal', 5]
    ]) {
      gsap.fromTo(image, {yPercent:-travel, scale:1.22}, {
        yPercent:travel, scale:1 + travel*.022, ease:'none',
        scrollTrigger:{trigger, start:'top bottom', end:'bottom top', scrub:.45}
      });
    }
    // A short phone swipe can skip the entire scroll range of the wordmark.
    // Play through on entry and re-arm only once it has left the viewport.
    if (mobile.matches) {
      const name = $('.signoff');
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) name.classList.remove('arriving');
        else if (entry.intersectionRatio >= .12) name.classList.add('arriving');
      }, {threshold:[0, .12]});
      observer.observe(name);
      cleanup.push(() => {
        observer.disconnect();
        name.classList.remove('arriving');
      });
    } else {
      gsap.fromTo('.signoff svg', {yPercent:-88}, {
        yPercent:0, ease:'none',
        scrollTrigger:{trigger:'.signoff', start:'top bottom', end:'bottom bottom', scrub:true}
      });
    }
  }

  // Deform only the chrome near the pointer. The resting loop stays on the video decoder.
  function liquidSurface() {
    const canvas=document.createElement('canvas');
    canvas.width=960; canvas.height=800;
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false});
    if (!gl) return null;
    const program=gl.createProgram();
    function shader(type,source) {
      const part=gl.createShader(type);
      gl.shaderSource(part,source);
      gl.compileShader(part);
      gl.attachShader(program,part);
      gl.deleteShader(part);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec2 position;
      varying vec2 uv;
      void main() {
        uv=vec2(.5+.5*position.x,.5-.5*position.y);
        gl_Position=vec4(position,0.,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying vec2 uv;
      uniform sampler2D film;
      uniform vec2 pull;
      uniform float bend;
      float chrome(vec3 n) {
        vec3 r=reflect(vec3(0.,0.,-1.),n);
        float sky=smoothstep(-.05,.75,r.y-.18*r.x);
        float box=(1.-smoothstep(.25,.36,abs(r.x+.54)))*smoothstep(.26,.38,r.y);
        float rim=smoothstep(.7,1.,-r.z);
        float strip=1.-smoothstep(.035,.16,abs(r.y-.23*r.x+.48));
        return .08+.48*sky+.71*box+.73*rim+.58*strip+.23*abs(r.x);
      }
      void main() {
        vec2 p=(uv-vec2(.5,.447))*vec2(1.6,1.33333);
        float reach=length(pull);
        vec2 axis=pull/max(.001,reach);
        vec2 tangent=vec2(-axis.y,axis.x);
        float along=dot(p,axis);
        float u=clamp((along-.18)/max(.05,reach-.18),0.,1.);
        float side=dot(p,tangent)-bend*4.*u*(1.-u);
        float pinch=smoothstep(.405,.565,reach);
        float pressure=smoothstep(0.,.35,reach);
        float field=exp(-side*side*59.-(along-.27)*(along-.27)*18.);
        vec2 source=p-axis*pressure*field*(.105-.084*pinch);
        vec2 lookup=source/vec2(1.,1.33333)+vec2(.5,.447);
        float base=texture2D(film,lookup).r*(1.+.2*field*pressure);
        // A narrowing stream blends into the spherical tip, then breaks.
        float radius=mix(.055,.066,pinch)*pressure;
        float neck=.016+.077*(1.-smoothstep(.14,.405,along));
        neck-=pinch*(.015+.038*4.*u*(1.-u));
        float tube=max(abs(side)-neck,along-reach+.046+pinch*pinch*.12);
        float ball=length(p-pull)-radius;
        float blend=clamp(.5+.5*(tube-ball)/.038,0.,1.);
        float dist=mix(tube,ball,blend)-.038*blend*(1.-blend);
        float mask=(1.-smoothstep(-.003,.001,dist))*smoothstep(.17,.27,along)
                   *smoothstep(.16,.33,reach);
        vec2 surface=mix(tangent*side/max(.001,neck),(p-pull)/max(.001,radius),blend);
        surface.y=-surface.y;
        vec3 normal=normalize(vec3(surface,sqrt(max(.001,1.-dot(surface,surface)))));
        float coverage=mask*(1.-smoothstep(.005,.055,base)*(1.-smoothstep(.27,.41,along)));
        float silver=mix(base,chrome(normal),coverage);
        gl_FragColor=vec4(vec3(silver),1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const pos=gl.getAttribLocation(program,'position');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
    const pull=gl.getUniformLocation(program,'pull');
    const bend=gl.getUniformLocation(program,'bend');
    canvas.hidden=true;
    movie.after(canvas);
    return {
      canvas,
      draw(x,y,curve) {
        if (gl.isContextLost() || movie.readyState<2) return false;
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,movie);
        gl.uniform2f(pull,x,y);
        gl.uniform1f(bend,curve);
        gl.drawArrays(gl.TRIANGLES,0,3);
        return true;
      }
    };
  }

  let liquid;
  function followChrome() {
    const hero=$('.hero'), art=$('.sculpture');
    let bounds, frameId=0, last=0, x=0, y=0, tx=0, ty=0, vx=0, vy=0, curve=0;
    function reset() {
      cancelAnimationFrame(frameId);
      frameId=last=x=y=tx=ty=vx=vy=curve=0;
      bounds=null;
      if (liquid) liquid.canvas.hidden=true;
      art.style.removeProperty('transform');
    }
    function animate(now) {
      if (!moving() || document.hidden || !movieVisible) return reset();
      const returning=!tx && !ty;
      // A damped spring retains momentum when the pointer changes direction.
      // Small steps keep the response consistent across display refresh rates.
      const dt=clamp(0,now-last,64)/1000;
      last=now;
      const steps=Math.max(1,Math.ceil(dt*120)), h=dt/steps;
      const stiffness=returning ? 125 : 310, damping=returning ? 18 : 29;
      for (let i=0;i<steps;i++) {
        vx+=((tx-x)*stiffness-damping*vx)*h;
        vy+=((ty-y)*stiffness-damping*vy)*h;
        x+=vx*h; y+=vy*h;
      }
      const drag=clamp(-.045,(y*vx-x*vy)*.055,.045);
      curve+=(drag-curve)*(1-Math.exp(-dt*12));
      if (returning && Math.hypot(x,y)<.003 && Math.hypot(vx,vy)<.045) return reset();
      let warped=false;
      try {
        if (liquid===undefined) liquid=liquidSurface();
        if (liquid) warped=liquid.draw(x,y,curve);
      } catch {
        liquid?.canvas.remove();
        liquid=null;
      }
      if (liquid) liquid.canvas.hidden=!warped;
      if (warped && art.style.transform) art.style.removeProperty('transform');
      if (!warped) art.style.transform='translateX(-50%) translate('+x*32+'%,'+y*14+'%) scale('+(1+.13*Math.abs(x))+',1)';
      frameId=requestAnimationFrame(animate);
    }
    function release() {tx=ty=0;}
    function extract(e) {
      if (e.pointerType==='touch' || !movieVisible) return;
      if (!bounds) bounds=art.getBoundingClientRect();
      const u=(e.clientX-bounds.left)/bounds.width-.5;
      const v=(e.clientY-bounds.top-bounds.height*.447)/bounds.width;
      const distance=Math.hypot(u,v);
      // Start on the liquid. Keep the bead attached to the pointer beyond its edge.
      if (distance>.82 || (!tx && !ty && distance>.37)) return release();
      tx=clamp(-.68,u,.68);
      ty=clamp(-.46,v,.34);
      if (!frameId) {last=performance.now();frameId=requestAnimationFrame(animate);}
    }
    const events=[[hero,'pointermove',extract],[hero,'pointerleave',release],
      [hero,'pointercancel',release],[window,'blur',reset],[window,'scroll',reset],
      [window,'resize',reset],[document,'visibilitychange',reset]];
    for (const [el,event,fn] of events) el.addEventListener(event,fn,{passive:true});
    cleanup.push(()=>{
      for (const [el,event,fn] of events) el.removeEventListener(event,fn);
      reset();
    });
  }

  function followPrint() {
    const rows = $('.proofs'), art = $('.cursor-art'), stamp = $('.stamp');
    const names = {aws:'AWS',ms:'Microsoft',ai:'Microsoft',linux:'Linux',sql:'PostgreSQL',net:'Subnetting'};
    const sheet=$('.proof-sheet');
    gsap.set(art,{scale:.85});
    const xTo=gsap.quickTo(art,'x',{duration:.25,ease:'power3.out'});
    const yTo=gsap.quickTo(art,'y',{duration:.25,ease:'power3.out'});
    const rotate=gsap.quickTo(stamp,'rotation',{duration:.3,ease:'power3.out'});
    let last=0,visible=false,hovered='',bounds;
    function position(e) {
      const row=e.target.closest('[data-seal]');
      if (!row || e.pointerType==='touch') return;
      if (!visible) bounds={left:sheet.getBoundingClientRect().left,top:sheet.getBoundingClientRect().top+scrollY,width:sheet.clientWidth};
      const x=clamp(20,e.clientX-bounds.left+18,bounds.width-art.offsetWidth-20);
      const y=e.clientY+scrollY-bounds.top-art.offsetHeight-12;
      const key=row.dataset.seal;
      if (key!==hovered) {
        stamp.dataset.id=key;
        stamp.lastElementChild.textContent=names[key];
        hovered=key;
      }
      if(!visible){
        visible=true;
        gsap.set(art,{x,y});
        gsap.to(art,{opacity:1,scale:1,duration:.24,ease:'power2.out',overwrite:'auto'});
        last=x;
      }
      xTo(x); yTo(y); rotate(clamp(-12, (x-last)*.36-5,12));
      last=x;
    }
    function leave() {
      visible=false;
      gsap.to(art,{opacity:0,scale:.88,duration:.2,ease:'power2.out',overwrite:'auto'});
    }
    rows.addEventListener('pointerover', position);
    rows.addEventListener('pointermove', position);
    rows.addEventListener('pointerleave', leave);
    cleanup.push(() => {
      rows.removeEventListener('pointerover',position);
      rows.removeEventListener('pointermove',position);
      rows.removeEventListener('pointerleave',leave);
      gsap.killTweensOf([art,stamp]);
      art.removeAttribute('style');stamp.removeAttribute('style');
    });
  }
  function resetTracks() {
    motionContext?.revert();
    motionContext=undefined;
    triggers.splice(0).forEach(trigger=>trigger.kill());
    cleanup.splice(0).forEach(fn => fn());
    root.classList.remove('warp','tracks');
    if (about.firstElementChild) about.textContent=original;
    list.style.removeProperty('transform');
    labels.forEach(el=>el.style.removeProperty('opacity'));
    focusRows.forEach(row=>row.classList.remove('active'));
    focus.style.removeProperty('--flow-y');
    groups.flat().forEach(card => card.style.removeProperty('transform'));
    stage.classList.remove('next');
    meshPhase=warpSpeed=warpTarget=0;
  }

  if (available) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ignoreMobileResize:true});
  }
  function updateMotion() {
    resetTracks();
    const on=moving();
    root.classList.toggle('still', !on);
    motion.hidden = prefersReduced;
    const label = on ? 'Pause motion' : 'Play motion';
    motion.setAttribute('aria-label',label);
    motion.lastElementChild.textContent = label;
    motion.toggleAttribute('data-off', !on);
    if (on && matchMedia("(any-pointer: fine)").matches) followChrome();
    if (on && available) {
      motionContext=gsap.context(startTracks);
      if (desktopPointer.matches) followPrint();
      ScrollTrigger.refresh();
    } else {
      for (const s of surfaces) if (s.visible) s.paint(0,0);
    }
    playback();
    wake();
  }
  motion.addEventListener('click', () => {
    paused=!paused;
    try { sessionStorage.setItem('motion',paused?'off':'on'); } catch { /* no session storage */ }
    updateMotion();
  });
  reduced.addEventListener('change', event => {
    prefersReduced = event.matches;
    updateMotion();
  });
  let changeFrame=0;
  const reflow = () => {
    cancelAnimationFrame(changeFrame);
    changeFrame=requestAnimationFrame(updateMotion);
  };
  for (const mq of [mobile,desktopPointer,matchMedia('(min-height: 590px)')]) {
    mq.addEventListener('change', reflow);
  }
  updateMotion();
  document.fonts.ready.then(() => {
    placeIndicator();
    if (moving() && available) ScrollTrigger.refresh();
  });
})();
