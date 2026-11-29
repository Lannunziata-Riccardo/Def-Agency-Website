
(() => {
  'use strict';
  const all = selector => Array.from(document.querySelectorAll(selector));
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const tall = matchMedia('(min-height:480px)');
  const root = document.documentElement;
  const timeline = document.querySelector('.tl');
  const fill = document.querySelector('#fill');
  const header = document.querySelector('header');
  const goals = document.querySelector('#tempo');
  const frame = goals.querySelector('.goal-frame');
  const items = all('.aud li');
  const nodes = all('.node');
  const once = (elements, enter) => {
    if (!('IntersectionObserver' in window)) { elements.forEach(enter); return; }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        enter(entry.target);
      }
    }, { threshold:0.01 });
    elements.forEach(element => observer.observe(element));
  };

  for (const heading of all('h1,h2,h3,.tag,.when,.hero .lead')) {
    let index = 0;
    for (const node of Array.from(heading.childNodes)) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const fragment = document.createDocumentFragment();
      for (const part of node.data.split(/(\s+)/)) {
        if (!part.trim()) { fragment.append(part); continue; }
        const word = document.createElement('span');
        word.className = 'word';
        word.textContent = part;
        word.style.setProperty('--delay', index++ * 58 + 'ms');
        fragment.append(word);
      }
      node.replaceWith(fragment);
    }
  }
  once(all('h1,h2,h3,.tag,.when,.hero .lead'), el => el.classList.add('shown'));
  once(all('section'), el => el.classList.add('in'));

  once(all('.nums b'), el => {
    if (!motion.matches) return;
    const original = el.textContent;
    const visual = document.createElement('bdi');
    visual.setAttribute('aria-hidden','true');
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = original;
    for (const [index, ch] of Array.from(original).entries()) {
      if (!/\d/.test(ch)) { visual.append(ch); continue; }
      const reel = document.createElement('i');
      reel.className = 'reel';
      reel.style.fontStyle = 'normal';
      reel.style.setProperty('--duration', 1250 + index * 150 + 'ms');
      const track = document.createElement('i');
      track.className = 'reel-track';
      for (let step = 0; step <= 10; step++) {
        const digit = document.createElement('i');
        digit.className = 'reel-digit';
        digit.textContent = (Number(ch) + step) % 10;
        track.append(digit);
      }
      reel.append(track);
      visual.append(reel);
    }
    el.replaceChildren(label,visual);
    el.classList.add('rolling');
    setTimeout(() => el.replaceChildren(original), 1650);
  });

  once(all('.plan'), card => {
    card.classList.add('glint');
    if (!motion.matches) return;
    for (let i = 0; i < 12; i++) {
      const spark = document.createElement('i');
      spark.className = 'spark';
      spark.setAttribute('aria-hidden','true');
      spark.style.setProperty('--x', (6 + 8*i) + '%');
      spark.style.setProperty('--y', (12 + i*37%77) + '%');
      spark.style.setProperty('--wait', (220 + 69*i) + 'ms');
      spark.addEventListener('animationend', () => spark.remove(), {once:true});
      card.append(spark);
    }
  });

  let pending = false;
  let active = -1;
  let pinned = false;
  function update() {
    pending = false;
    const rect = timeline.getBoundingClientRect();
    const line = innerHeight * .6;
    const lit = nodes.map(node => node.getBoundingClientRect().top + 10 <= line);
    const bounds = goals.getBoundingClientRect();
    const distance = bounds.height - frame.offsetHeight;
    const progress = Math.max(0, Math.min(1, -bounds.top / Math.max(1,distance)));
    const next = pinned ? Math.min(items.length-1, Math.floor(progress * items.length)) : -1;
    fill.style.transform = 'scaleY(' + Math.max(0, Math.min(1,(line-rect.top)/rect.height)) + ')';
    nodes.forEach((node,i) => node.classList.toggle('lit',lit[i]));
    header.classList.toggle('float',scrollY > 40);
    if (next !== active) {
      active = next;
      items.forEach((item,i) => item.classList.toggle('active',i === active));
    }
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(update); }
  }
  function layout() {
    root.classList.toggle('motion',motion.matches);
    pinned = motion.matches && tall.matches;
    goals.classList.toggle('pinned',pinned);
    if (pinned && frame.scrollHeight > frame.clientHeight + 1) {
      goals.classList.remove('pinned');
      pinned = false;
    }
    schedule();
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',layout);
  motion.addEventListener('change',layout);
  document.fonts.ready.then(layout);
  layout();

  // Formspree: modulo collegato a https://formspree.io/f/mqpqyrnv.
  const contactForm = document.querySelector('#f');
  const status = document.querySelector('#form-status');
  contactForm.addEventListener('submit', async event => {
    event.preventDefault();
    const endpoint = contactForm.action;
    const button = contactForm.querySelector('button[type="submit"]');
    const showStatus = (message, state) => {
      status.textContent = message;
      status.dataset.state = state;
      status.hidden = false;
    };
    button.disabled = true;
    button.textContent = 'Invio in corso…';
    status.hidden = true;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        body: new FormData(contactForm),
        headers: { Accept: 'application/json' }
      });
      if (response.ok) {
        contactForm.reset();
        showStatus('Richiesta inviata correttamente. Grazie per averci contattato: ti risponderemo al più presto.', 'success');
      } else {
        let message = 'Non è stato possibile inviare la richiesta. Riprova oppure scrivici tramite email.';
        const result = await response.json().catch(() => null);
        if (result && Array.isArray(result.errors) && result.errors.length) {
          message = result.errors.map(error => error.message).filter(Boolean).join(' ');
        }
        showStatus(message, 'error');
      }
    } catch (error) {
      showStatus('Problema di connessione. Riprova oppure scrivici tramite email.', 'error');
    } finally {
      button.disabled = false;
      button.textContent = 'Verifica disponibilità';
    }
  });
})();
