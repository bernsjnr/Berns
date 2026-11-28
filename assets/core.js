/* =========================================================
   BERNS: core behaviour (v9, Nov 2026)
   Live date and time, battery, full-screen menu, rotatable
   photo, pixel cursor. Pages set <body data-base="../"> so
   asset paths work from any folder.
   ========================================================= */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const base = body.dataset.base || '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Name: on touch screens (no hover) the first tap shows (ALSO KNOWN AS 'BERNS') for a few seconds;
     a second tap follows the link. On the page it links to, taps just toggle it. */
  {
    const a = document.querySelector('.bar-name a');
    if (a && matchMedia('(hover: none)').matches) {
      let t;
      const here = new URL(a.href, location.href).pathname === location.pathname;
      a.addEventListener('click', e => {
        if (!a.classList.contains('show')) {
          e.preventDefault();
          a.classList.add('show');
          clearTimeout(t); t = setTimeout(() => a.classList.remove('show'), 3500);
        } else if (here) { e.preventDefault(); a.classList.remove('show'); clearTimeout(t); }
      });
      document.addEventListener('pointerdown', e => { if (!a.contains(e.target)) a.classList.remove('show'); }, { passive: true });
    }
  }

  /* Date and time, in the visitor's own time zone, like a device status bar */
  {
    const el = document.querySelector('[data-clock]');
    if (el) {
      const date = el.querySelector('.clock-date');
      const time = el.querySelector('.clock-time');
      const D = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
      const M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      const p = n => String(n).padStart(2, '0');
      let last = '';
      const tick = () => {
        const d = new Date();
        const t = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
        if (t !== last) {
          last = t;
          date.textContent = `${D[d.getDay()]}, ${d.getDate()} ${M[d.getMonth()]} ${d.getFullYear()} · `;
          time.textContent = t;
          el.setAttribute('datetime', d.toISOString());
        }
      };
      tick();
      setInterval(tick, 250);
    }
  }

  /* Typewriter (Home): the first role types out, holds, backspaces and moves to the next, like someone typing a message.
     "A" becomes "An" before a vowel. The line's box is held at its tallest version so the layout never jumps.
     Reduced motion: stays on "designer". */
  {
    const hl = document.querySelector('[data-roles]');
    if (hl && !reduce) {
      const roles = hl.dataset.roles.split('|');
      const out = hl.querySelector('.type');
      const art = document.querySelector('.home-line .art');
      const box = document.querySelector('.home-say');
      const article = r => /^[aeiou]/i.test(r) ? 'An' : 'A';
      /* hold the box at the tallest the line gets with any role */
      const size = () => {
        const keep = [out.textContent, art.textContent];
        box.style.minHeight = '';
        let max = 0;
        roles.forEach(r => { out.textContent = r; art.textContent = article(r); max = Math.max(max, box.offsetHeight); });
        [out.textContent, art.textContent] = keep;
        box.style.minHeight = max + 'px';
      };
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(size);
      addEventListener('resize', size);
      const wait = ms => new Promise(r => setTimeout(r, ms));
      (async () => {
        let i = 0;
        await wait(2600);
        for (;;) {
          const cur = roles[i];
          hl.classList.add('typing');
          for (let n = cur.length; n > 0; n--) { out.textContent = cur.slice(0, n - 1); await wait(38 + Math.random() * 20); }
          i = (i + 1) % roles.length;
          const next = roles[i];
          art.textContent = article(next);
          await wait(260);
          for (let n = 1; n <= next.length; n++) { out.textContent = next.slice(0, n); await wait(70 + Math.random() * 60); }
          hl.classList.remove('typing');
          await wait(next === 'designer' ? 2600 : 1900);
        }
      })();
    }
  }

  /* Marquee: double the logo set so the line can slide by half and loop without a seam.
     Speed is set from the width so it always drifts at the same calm pace. */
  document.querySelectorAll('[data-marquee]').forEach(ul => {
    [...ul.children].forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('aria-label'); ul.appendChild(c); });
    const pace = () => ul.style.setProperty('--dur', Math.max(14, ul.scrollWidth / 2 / 60).toFixed(1) + 's');
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(pace);
    addEventListener('resize', pace);
  });

  /* Battery: the visitor's real level where the browser exposes it (Chrome, Edge, Android).
     Everywhere else (Safari, iPhone, Firefox) it shows a full battery. */
  {
    const el = document.querySelector('[data-battery]');
    if (el) el.hidden = false;
    if (el && navigator.getBattery) {
      navigator.getBattery().then(b => {
        const fill = el.querySelector('.fill');
        const draw = () => {
          const lvl = Math.max(0.06, b.level);
          fill.setAttribute('width', (28 * lvl).toFixed(1));
          el.classList.toggle('charging', b.charging);
          el.setAttribute('aria-label', `Battery ${Math.round(b.level * 100)}%${b.charging ? ', charging' : ''}`);
          el.title = `${Math.round(b.level * 100)}%`;
        };
        draw();
        b.addEventListener('levelchange', draw);
        b.addEventListener('chargingchange', draw);
      }).catch(() => {});
    }
  }

  /* Menu: MENU + opens a full-screen Berns Blue takeover and becomes CLOSE −. Esc closes. */
  {
    const btn = document.querySelector('[data-menu-btn]');
    const menu = document.getElementById('menu');
    const lbl = btn && btn.querySelector('.lbl');
    if (btn && menu) {
      const links = [...menu.querySelectorAll('a')];
      const set = open => {
        root.classList.toggle('menu-open', open);
        btn.setAttribute('aria-expanded', open);
        lbl.textContent = open ? 'Close' : 'Menu';
        menu.inert = !open;
        if (open) setTimeout(() => links[0] && links[0].focus({ preventScroll: true }), reduce ? 0 : 120);
      };
      menu.inert = true;
      btn.addEventListener('click', () => set(!root.classList.contains('menu-open')));
      addEventListener('keydown', e => {
        if (e.key === 'Escape' && root.classList.contains('menu-open')) { set(false); btn.focus(); }
      });
      /* Same-page link (Home on the home page) just closes the menu */
      links.forEach(a => a.addEventListener('click', e => {
        if (a.getAttribute('aria-current') === 'page') { e.preventDefault(); set(false); }
      }));
    }
  }

  /* Photos: straight portrait prints. Pick one up and move it anywhere (mouse or finger); no turning.
     It stays where you leave it; arrow keys nudge it when focused; double-click puts it back.
     On long pages a print stays inside its [data-bounds] chapter, otherwise on screen. */
  document.querySelectorAll('[data-rotate]').forEach(ph => {
    /* About on phones: prints stay put (dragging them while scrolling was confusing) */
    if (ph.closest('.chap') && matchMedia('(max-width: 760px)').matches) {
      ph.removeAttribute('data-rotate'); ph.removeAttribute('tabindex'); ph.removeAttribute('role');
      ph.setAttribute('aria-label', ph.getAttribute('aria-label').replace(' Drag to move it around.', ''));
      return;
    }
    let x = 0, y = 0, drag = null;
    const box = ph.closest('[data-bounds]');
    const apply = () => { ph.style.setProperty('--x', x.toFixed(1) + 'px'); ph.style.setProperty('--y', y.toFixed(1) + 'px'); };
    /* the rect still shows the last applied position (x0, y0), so shift it by what's changed since */
    const keepIn = (x0 = x, y0 = y) => {
      const r = ph.getBoundingClientRect();
      const b = box ? box.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
      const cx = r.left + r.width / 2 + (x - x0), cy = r.top + r.height / 2 + (y - y0);
      x += Math.max(b.left + 16, Math.min(b.right - 16, cx)) - cx;
      y += Math.max(b.top + 16, Math.min(b.bottom - 16, cy)) - cy;
    };
    ph.addEventListener('pointerdown', e => { ph.setPointerCapture(e.pointerId); ph.classList.remove('settle'); drag = { px: e.clientX, py: e.clientY }; });
    ph.addEventListener('pointermove', e => {
      if (!drag) return;
      const x0 = x, y0 = y;
      x += e.clientX - drag.px; y += e.clientY - drag.py;
      drag.px = e.clientX; drag.py = e.clientY;
      keepIn(x0, y0); apply();
    });
    const drop = () => { drag = null; };
    ph.addEventListener('pointerup', drop);
    ph.addEventListener('pointercancel', drop);
    ph.addEventListener('dblclick', () => { ph.classList.add('settle'); x = 0; y = 0; apply(); });
    ph.addEventListener('keydown', e => {
      const s = e.shiftKey ? 40 : 10, x0 = x, y0 = y;
      if (e.key === 'ArrowLeft') x -= s; else if (e.key === 'ArrowRight') x += s;
      else if (e.key === 'ArrowUp') y -= s; else if (e.key === 'ArrowDown') y += s;
      else if (e.key === 'Home' || e.key === '0') { x = 0; y = 0; }
      else return;
      e.preventDefault(); ph.classList.add('settle'); keepIn(x0, y0); apply();
    });
    addEventListener('resize', () => { keepIn(); apply(); });
    apply();
  });


  /* Haptics: a light tick as things step past. Android vibrates (navigator.vibrate); iPhone has no vibrate API,
     so a hidden iOS switch is clicked instead, which plays the system tick (best effort, iOS 18+, needs a touch).
     Off for reduced motion. Anything can call window.BERNS_HAPTIC(ms). */
  {
    let last = 0, sw = null;
    const canVibrate = 'vibrate' in navigator;
    const mk = () => {
      if (sw || !document.body) return sw;
      const l = document.createElement('label');
      l.setAttribute('aria-hidden', 'true');
      l.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
      l.appendChild(i); document.body.appendChild(l); return (sw = l);
    };
    window.BERNS_HAPTIC = ms => {
      if (reduce) return;
      const now = performance.now(); if (now - last < 35) return; last = now;
      if (canVibrate) navigator.vibrate(ms || 8);
      else if (matchMedia('(pointer: coarse)').matches) { const l = mk(); if (l) l.click(); }
    };
  }

  /* Scrolled: once you leave the top, the fixed bar sits on a solid band in the page colour,
     so titles slide under it instead of through the clock */
  {
    const s = () => root.classList.toggle('scrolled', scrollY > 40);
    addEventListener('scroll', s, { passive: true }); s();
  }

  /* Pages built from data wait for the copy from the sheet (assets/copy.js); these parts wait with them */
  const built = window.BERNS_COPY || Promise.resolve();

  /* Grounds: the chapter holding the middle of the screen sets the page colour (ink, white or blue) */
  built.then(() => {
    const chaps = [...document.querySelectorAll('body [data-ground]')];
    if (chaps.length) {
      let cur = '';
      const pick = () => {
        const mid = innerHeight / 2;
        /* the innermost one wins, so a scene nested in a chapter (the case study quote) sets its own colour */
        const c = chaps.filter(s => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }).pop();
        const g = c ? c.dataset.ground : 'ink';
        if (g !== cur) { cur = g; root.dataset.ground = g; }
      };
      addEventListener('scroll', pick, { passive: true });
      addEventListener('resize', pick);
      pick();
    }
  });


  /* About: a tick every so often as you scroll, a firmer one when a new chapter takes over */
  if (document.querySelector('[data-hello]')) {
    let lastY = scrollY, acc = 0, lastG = root.dataset.ground;
    addEventListener('scroll', () => {
      acc += Math.abs(scrollY - lastY); lastY = scrollY;
      if (root.dataset.ground !== lastG) { lastG = root.dataset.ground; acc = 0; window.BERNS_HAPTIC(16); }
      else if (acc > 160) { acc = 0; window.BERNS_HAPTIC(6); }
    }, { passive: true });
  }

  /* Reveals: fade up into place when they come on screen */
  built.then(() => {
    const els = document.querySelectorAll('[data-reveal]');
    if (els.length) {
      if (reduce || !('IntersectionObserver' in window)) els.forEach(el => el.classList.add('in'));
      else {
        const io = new IntersectionObserver(es => es.forEach(e => {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        }), { rootMargin: '0px 0px -12% 0px' });
        els.forEach(el => io.observe(el));
      }
    }
  });

  /* Opening scene (About): pinned while you scroll. 0 to 35%: the greeting holds. 30 to 50%: it fades and shrinks away.
     50 to 92%: the one-line bio appears word by word. */
  {
    const scene = document.querySelector('[data-hello]');
    if (scene) {
      const greet = scene.querySelector('.hello-greet');
      const say = scene.querySelector('.hello-say');
      /* split the line into words, keeping any highlight spans whole */
      const words = [];
      [...say.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(t => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
            const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s); words.push(s);
          });
          n.replaceWith(frag);
        } else { n.classList.add('w'); words.push(n); }
      });
      let shown = 0;
      const ease = (a, b, p) => Math.max(0, Math.min(1, (p - a) / (b - a)));
      const step = () => {
        const r = scene.getBoundingClientRect();
        const p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
        greet.style.setProperty('--g', ease(.3, .5, p).toFixed(3));
        const n = Math.round(ease(.5, .92, p) * words.length);
        if (n !== shown) { shown = n; window.BERNS_HAPTIC(5); }
        words.forEach((w, i) => w.classList.toggle('on', i < n));
        scene.classList.toggle('past', p > .05);
      };
      if (reduce) words.forEach(w => w.classList.add('on'));
      else { addEventListener('scroll', () => requestAnimationFrame(step), { passive: true }); addEventListener('resize', step); step(); }
    }
  }

  /* Cursor: the classic pixel set (arrow, pointing hand, hourglass), now 75% of the old size.
     The art is drawn at 2x pixels, so at 75% each art pixel lands on exactly 3 device pixels on a retina screen.
     Arrow by default, hand on links, buttons and the photo, hourglass until the page has loaded.
     Desktop hides the system cursor; on phones it jumps to wherever you touch and follows your finger. */
  {
    const K = 0.75;
    const SET = { arrow: ['arrow', 0, 0, 24, 42], pointer: ['hand', 11, 0, 34, 44], wait: ['hourglass', 13, 22, 26, 44] };
    body.insertAdjacentHTML('beforeend', `<div class="cur" aria-hidden="true" data-k="wait">${Object.entries(SET).map(([k, [f, hx, hy, w, h]]) =>
      `<img class="cur-${k}" src="${base}assets/cursor/${f}.png" width="${w * K}" height="${h * K}" alt="" style="left:${-hx * K}px;top:${-hy * K}px">`).join('')}</div>`);
    const cur = body.querySelector('.cur');
    const LINK = 'a,button,[role="button"],[data-rotate],label,select,summary';
    let mx = -100, my = -100;
    let loading = document.readyState !== 'complete';
    const kind = el => {
      if (loading) return 'wait';
      if (!el || !el.closest) return 'arrow';
      return el.closest(LINK) ? 'pointer' : 'arrow';
    };
    addEventListener('load', () => { loading = false; cur.dataset.k = kind(document.elementFromPoint(mx, my)); });
    const place = (x, y, el) => {
      mx = x; my = y;
      cur.style.transform = `translate3d(${x}px,${y}px,0)`;
      cur.dataset.k = kind(el || document.elementFromPoint(x, y));
      root.classList.add('cur-on');
    };
    addEventListener('pointermove', e => place(e.clientX, e.clientY, document.elementFromPoint(e.clientX, e.clientY)), { passive: true });
    addEventListener('pointerdown', e => place(e.clientX, e.clientY, e.target), { passive: true });
    addEventListener('pointerup', e => { cur.dataset.k = kind(document.elementFromPoint(e.clientX, e.clientY)); }, { passive: true });
    document.addEventListener('mouseleave', () => root.classList.remove('cur-on'));
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) root.classList.add('cur-hide-native');
  }
})();

/* =========================================================
   Shop lock and the mailing list (Nov 2026, Berns's call, before the move to Hostinger).
   - SHOP_LOCKED: the Shop menu item is greyed with a padlock; tapping it opens "The shop is on its way"
     with a name + email sign-up. The shop pages themselves show the padlock and the same sign-up.
   - Welcome: the first time someone lands, after a few seconds, a pop-up invites them onto the list.
     Shown once (localStorage), never over the shop pop-up, never for someone already signed up.
   Sign-ups POST to api/subscribe.php (Hostinger, PHP). On github.io, where there is no PHP, they open a
   pre-filled email to info@bernsds.com instead.
   ========================================================= */
(() => {
  const SHOP_LOCKED = true;
  const body = document.body;
  const base = body.dataset.base || '';
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (_) { return null; } };
  const LOCK = '<svg class="lock-i" viewBox="0 0 24 28" aria-hidden="true"><path d="M7 12.5V8.2a5 5 0 0 1 10 0v4.3" fill="none" stroke="currentColor" stroke-width="3.2"/><path fill="currentColor" fill-rule="evenodd" d="M4.5 12h15a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 23.5v-9A2.5 2.5 0 0 1 4.5 12Zm7.5 3.6a2 2 0 0 0-1.1 3.67L10.1 23h3.8l-.8-3.73A2 2 0 0 0 12 15.6Z"/></svg>';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const COPY = {
    shop: { lock: true, t: 'The shop is on its way.', p: "I'm getting the prints ready. Leave your name and email and I'll let you know the moment it opens.", b: 'Let me know', done: "You're on the list. I'll be in touch when the shop opens." },
    welcome: { t: 'Welcome in.', p: "I'm building a community around creativity. Sign up for tips for creatives, new ideas, what I'm doing with my communities and the fun projects I'm working on.", b: 'Sign me up', done: "You're in. Speak soon." }
  };

  const send = async (name, email, list) => {
    const onPages = /github\.io$/.test(location.hostname) || location.protocol === 'file:' || /^(localhost|127\.)/.test(location.hostname);
    if (!onPages) {
      const r = await fetch(base + 'api/subscribe.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, list }) });
      if (!r.ok) throw new Error('fail');
      return;
    }
    const sub = list === 'shop' ? 'Tell me when the shop opens' : 'Mailing list';
    location.href = `mailto:info@bernsds.com?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}`)}`;
  };

  let openBox = null;
  const modal = (kind, opts = {}) => {
    if (openBox) return;
    const c = COPY[kind];
    const wrap = document.createElement('div');
    wrap.className = 'mx' + (opts.page ? ' page' : '');
    wrap.innerHTML = `
      <div class="mx-back" data-mx-close></div>
      <div class="mx-card" role="dialog" aria-modal="true" aria-labelledby="mx-t">
        ${opts.page ? '' : '<button class="mx-x mono" type="button" data-mx-close aria-label="Close">Close</button>'}
        ${c.lock ? `<span class="mx-lock">${LOCK}</span>` : ''}
        <h2 class="mx-t" id="mx-t">${esc(c.t)}</h2>
        <p class="mx-p">${esc(c.p)}</p>
        <form class="mx-f" novalidate>
          <label class="mx-l"><span class="mono">Name</span><input name="name" autocomplete="name" required></label>
          <label class="mx-l"><span class="mono">Email</span><input name="email" type="email" autocomplete="email" required></label>
          <button class="mx-b mono" type="submit">${esc(c.b)}</button>
          <p class="mx-msg" role="status" aria-live="polite"></p>
        </form>
        ${opts.page ? `<a class="mx-home mono" href="${base}index.html">Back to the site</a>` : ''}
      </div>`;
    body.appendChild(wrap);
    openBox = wrap;
    const prev = document.activeElement;
    const close = () => {
      if (opts.page) return;
      wrap.classList.remove('on');
      setTimeout(() => wrap.remove(), 300);
      openBox = null;
      document.removeEventListener('keydown', key);
      if (prev && prev.focus) prev.focus();
    };
    const key = e => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const f = [...wrap.querySelectorAll('button,input,a')];
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener('keydown', key);
    wrap.querySelectorAll('[data-mx-close]').forEach(el => el.addEventListener('click', close));
    const form = wrap.querySelector('form'), msg = wrap.querySelector('.mx-msg');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const name = form.name.value.trim(), email = form.email.value.trim();
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'Add your name and a valid email.'; return; }
      const btn = form.querySelector('button'); btn.disabled = true;
      try {
        await send(name, email, kind);
        store('berns-list', '1');
        form.innerHTML = `<p class="mx-done">${esc(c.done)}</p>`;
        if (!opts.page) setTimeout(close, 2600);
      } catch (_) {
        btn.disabled = false;
        msg.textContent = 'That did not go through. Try again, or email info@bernsds.com.';
      }
    });
    requestAnimationFrame(() => { wrap.classList.add('on'); const i = wrap.querySelector('input'); if (i && !opts.page) i.focus({ preventScroll: true }); });
  };
  window.BERNS_MODAL = modal;

  if (SHOP_LOCKED) {
    /* the Shop item in the menu */
    document.querySelectorAll('a[href*="shop/"]').forEach(a => {
      a.classList.add('locked');
      a.setAttribute('aria-haspopup', 'dialog');
      a.setAttribute('aria-label', 'Shop, coming soon');
      const t = a.querySelector('.t') || a;
      t.insertAdjacentHTML('beforeend', LOCK);
      a.addEventListener('click', e => {
        e.preventDefault();
        const mb = document.querySelector('[data-menu-btn]');
        if (document.documentElement.classList.contains('menu-open') && mb) mb.click();
        modal('shop');
      });
    });
    /* the shop pages: the padlock and the sign-up, nothing else */
    if (body.dataset.page === 'shop') {
      document.documentElement.classList.add('shop-locked');
      modal('shop', { page: true });
    }
  }

  /* welcome, once */
  if (body.dataset.page !== 'shop' && !store('berns-welcome') && !store('berns-list')) {
    setTimeout(() => {
      if (openBox || document.documentElement.classList.contains('menu-open')) return;
      store('berns-welcome', String(Date.now()));
      modal('welcome');
    }, 4500);
  }
})();

/* Back to top: one handler for every [data-top] link (an inline onclick's scrollTo hits the link itself, not the page) */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-top]');
  if (!a) return;
  e.preventDefault();
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
  history.replaceState(null, '', location.pathname + location.search);
});

/* ---------- WebMCP (Nov 2026): tools for in-browser agents (navigator.modelContext). Nothing runs without an agent asking.
   Data comes from assets/site.json (rebuild it from data.js when projects or prints change). ---------- */
(function () {
  const mc = navigator.modelContext;
  if (!mc || (typeof mc.registerTool !== 'function' && typeof mc.provideContext !== 'function')) return;
  const base = document.body.dataset.base || '';
  const live = /(^|\.)bernsds\.com$/.test(location.hostname);
  let site = null;
  const data = async () => site || (site = await (await fetch(base + 'assets/site.json')).json());
  const text = v => ({ content: [{ type: 'text', text: typeof v === 'string' ? v : JSON.stringify(v, null, 2) }] });
  const PAGES = { home: 'index.html', about: 'about/index.html', work: 'studios/index.html', shop: 'shop/index.html', contact: 'contact/index.html', surprise: 'surprise/index.html', terms: 'terms/index.html' };

  const tools = [
    { name: 'get_site_overview', description: 'Who Bernard Bannor (Berns) is, what he does, the main pages and how to get in touch.',
      inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true },
      execute: async () => { const s = await data(); return text({ name: s.name, alias: s.alias, studio: s.studio, summary: s.summary, location: s.location, email: s.email, instagram: s.instagram, pages: s.pages, presenting: s.presenting, community: s.community }); } },
    { name: 'list_work', description: 'List Berns\'s projects and case studies, optionally filtered by a word (client, discipline or name).',
      inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Optional filter, e.g. "Guardian" or "motion"' } } }, annotations: { readOnlyHint: true },
      execute: async ({ query } = {}) => { const s = await data(); const q = (query || '').toLowerCase();
        return text(s.projects.filter(p => !q || JSON.stringify(p).toLowerCase().includes(q))); } },
    { name: 'list_prints', description: 'List the prints in the shop with their sizes and placeholder prices. The shop is not open yet.',
      inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true },
      execute: async () => { const s = await data(); return text({ status: s.shop_status, prints: s.prints, sizes: s.sizes }); } },
    { name: 'open_page', description: 'Go to a page on the site.',
      inputSchema: { type: 'object', properties: { page: { type: 'string', enum: Object.keys(PAGES) }, project: { type: 'string', description: 'Optional project id from list_work, opens its case study' } } },
      execute: async ({ page, project } = {}) => {
        const url = project ? base + 'studios/project.html?p=' + encodeURIComponent(project) : base + (PAGES[page] || PAGES.home);
        setTimeout(() => { location.href = url; }, 50); return text('Opening ' + url); } },
    { name: 'draft_enquiry', description: 'Open a pre-filled email to Berns in the visitor\'s mail app (a studio enquiry or a presenting booking). It does not send anything.',
      inputSchema: { type: 'object', required: ['kind', 'message'], properties: { kind: { type: 'string', enum: ['studio', 'presenting', 'prints', 'other'] }, message: { type: 'string' }, name: { type: 'string' } } },
      execute: async ({ kind, message, name } = {}) => {
        const s = await data();
        const subj = { studio: 'Studio enquiry', presenting: 'Presenting booking', prints: 'Prints' }[kind] || 'Hello';
        const body = (message || '') + (name ? '\n\n' + name : '');
        location.href = 'mailto:' + s.email + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
        return text('Opened an email draft to ' + s.email + '. The visitor sends it themselves.'); } },
    { name: 'join_mailing_list', description: 'Sign the visitor up to Berns\'s mailing list (news and the shop opening). Only with the visitor\'s say-so.',
      inputSchema: { type: 'object', required: ['name', 'email'], properties: { name: { type: 'string' }, email: { type: 'string', format: 'email' } } },
      execute: async ({ name, email } = {}) => {
        if (!live) return text('Sign-ups only work on bernsds.com.');
        const r = await fetch(base + 'api/subscribe.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, list: 'welcome' }) });
        if (!r.ok) return text('That did not go through. Check the name and email.');
        try { localStorage.setItem('berns-list', '1'); } catch (_) {}
        return text('Signed up. Thank you.'); } }
  ];

  try {
    if (typeof mc.registerTool === 'function') tools.forEach(t => mc.registerTool(t));
    else mc.provideContext({ tools });
  } catch (_) {}
})();
