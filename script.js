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
  const stars = Array.from({length:820}, () => {
    const angle = random()*Math.PI*2, radius = .078+.71*random();
    return {x:Math.cos(angle)*radius, y:Math.sin(angle)*radius, z:random(), size:.45+random()*.98};
  });
  function drawStars(ctx,w,h,_t,dt) {
    // Retarget from the current speed, even if the visitor scrolls straight back.
    const step=dt/340;
    warpSpeed+=clamp(-step,warpTarget-warpSpeed,step);
    const warp = moving() ? warpSpeed*warpSpeed*(3-2*warpSpeed) : 0, scale=Math.max(w,h*.94);
    distance=(distance+dt*(.000038+.00054*warp))%1;
    const n = w<760?340:Math.min(820, Math.round(w*.52));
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
        const trail=warp*Math.min(.29,.053/z);
        ctx.lineWidth=Math.min(size,1.46);
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x1-x*trail,y1-y*trail); ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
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
    root.classList.toggle('warp', canStick && innerWidth >= 315);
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
      const axes = [[-.21,-.015,.19],[-.14,.255,-.265]];
      const turns = [[-10,-7,-12],[-3,4,-2]];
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
            const v = compact ? fraction((progress-.044-j*.205)/.493) : fraction((progress-.054-j*.138)/.632);
            const angle = turns[g][j] * (.74 + .26*Math.cos(v * 2*Math.PI));
            const left = clamp(-w*.45+cardW/2,axes[g][j]*w,w*.45-cardW/2);
            const y=h+cardH*.22 - v*(h+cardH*1.44);
            card.style.transform = 'translate3d('+ (left-cardW*.5).toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + angle.toFixed(1) + 'deg)';
          }
        }
      };
      triggers.push(ScrollTrigger.create({
        trigger:orbit, start:'top top', end:'bottom bottom',
        onRefresh(self) {
          w=stage.clientWidth; h=stage.clientHeight;
          cardW=groups[0][0].offsetWidth;
          cardH=Math.max(...groups.flat().map(el=>el.offsetHeight));
          renderFlight(self);
        },
        onUpdate:renderFlight
      }));
    }
    // Section transitions are restrained. They never block a click or hide text on anchor jumps.
    for (const el of all('.questions, .story-text, .workbench, .section-heading, .personal-inner, .contact-inner')) {
      gsap.from(el,{ y: 32, immediateRender:false, duration:.77, ease:'power3.out',
        scrollTrigger:{trigger:el, start:'top 94%', once:true}, clearProps:'transform,opacity' });
    }
    gsap.fromTo('.night img', {yPercent:-4, scale:1.12}, {yPercent:4, scale:1.12,
      scrollTrigger:{trigger:'.personal', start:'top bottom', end:'bottom top', scrub:true}, ease:'none'});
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
