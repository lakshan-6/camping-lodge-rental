(() => {
  const root = document.querySelector('[data-rr-widget]');
  const ready = new MutationObserver(() => {
    const track = root.querySelector('.rr-reviews-container');
    if (!track?.querySelector('.rr-review-card')) return;
    ready.disconnect();
    const cards = [...track.querySelectorAll('.rr-review-card')];
    const controls = document.createElement('div');
    controls.className = 'controls';
    track.after(controls);
    track.setAttribute('role', 'region');
    track.setAttribute('aria-label', 'Google review carousel');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let playing = !motion.matches;
    let hovering = false;
    let last = -1;
    let step = 0;
    let dots = [];
    let timer;
    const current = () => Math.max(0, Math.min(last, Math.round(track.scrollLeft / step)));
    function schedule() {
      clearTimeout(timer);
      if (playing && !hovering && last > 0 && !document.hidden)
        timer = setTimeout(() => go(current() + 1), 5000);
    }
    function go(index) {
      const page = (index + last + 1) % (last + 1);
      track.scrollTo({left: page * step, behavior: motion.matches ? 'instant' : 'smooth'});
      schedule();
    }
    function button(text, label, action, cls = '') {
      const el = document.createElement('button');
      el.className = cls;
      el.type = 'button';
      el.textContent = text;
      el.setAttribute('aria-label', label);
      el.onclick = action;
      controls.append(el);
      return el;
    }
    function playback(value) {
      playing = value;
      const toggle = controls.querySelector('.toggle');
      if (toggle) {
        toggle.textContent = playing ? '\u2161' : '\u25b6';
        toggle.setAttribute('aria-label', playing ? 'Pause reviews' : 'Play reviews');
      }
      schedule();
    }
    function paint() {
      dots.forEach((dot,i) => dot.setAttribute('aria-current', String(i === current())));
    }
    function layout() {
      const count = Number(getComputedStyle(document.documentElement).getPropertyValue('--visible'));
      step = (track.clientWidth + 18) / count;
      const end = Math.max(0, cards.length - count);
      if (end !== last) {
        last = end;
        controls.replaceChildren();
        controls.style.display = last ? 'flex' : 'none';
        button('\u2190','Previous reviews',()=>go(current()-1));
        dots = Array.from({length:last+1},(_,i)=>button('', 'Review group '+(i+1),()=>go(i),'dot'));
        button('\u2192','Next reviews',()=>go(current()+1));
        button('','Pause reviews',()=>playback(!playing),'toggle');
        playback(playing);
      }
      paint();
    }
    track.addEventListener('scroll',paint);
    track.addEventListener('pointerdown',()=>playback(false));
    track.addEventListener('focusin',()=>playback(false));
    root.addEventListener('mouseenter',()=>{hovering=true; schedule()});
    root.addEventListener('mouseleave',()=>{hovering=false; schedule()});
    motion.addEventListener('change',()=>playback(false));
    document.addEventListener('visibilitychange',schedule);
    new ResizeObserver(layout).observe(track);
    layout();
  });
  ready.observe(root,{childList:true,subtree:true});
})();
