/* ISOA home cards — reveal-on-scroll, BTS mini galleries, socials row,
   phone sticky CTA.
   Loaded by each isoa-* home card section; every part is idempotent, so
   several sections including it (or the theme editor re-rendering one) is safe. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------------------------------------------------- reveal -- */
  let revealObserver;
  const initReveal = (root) => {
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
    revealObserver ||= new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });

    root.querySelectorAll('.isoa-hc[data-isoa-motion]').forEach((section) => {
      if (section.classList.contains('isoa-hc--motion')) return;
      section.classList.add('isoa-hc--motion');
      section.querySelectorAll('[data-isoa-reveal]').forEach((el) => revealObserver.observe(el));
    });
  };

  /* ---------------------------------------------------- mini gallery -- */
  if (!customElements.get('isoa-mini-gallery')) {
    customElements.define('isoa-mini-gallery', class extends HTMLElement {
      connectedCallback() {
        this.track = this.querySelector('.isoa-bts__track');
        this.current = this.querySelector('[data-current]');
        this.prev = this.querySelector('[data-prev]');
        this.next = this.querySelector('[data-next]');
        this.count = this.track ? this.track.children.length : 0;
        if (!this.track || this.count < 2) return;

        this.onScroll = () => {
          if (this.frame) return;
          this.frame = requestAnimationFrame(() => {
            this.frame = null;
            this.update();
          });
        };
        this.track.addEventListener('scroll', this.onScroll, { passive: true });
        this.prev?.addEventListener('click', () => this.go(-1));
        this.next?.addEventListener('click', () => this.go(1));
        this.update();
      }

      disconnectedCallback() {
        this.track?.removeEventListener('scroll', this.onScroll);
      }

      index() {
        return Math.round(this.track.scrollLeft / Math.max(this.track.clientWidth, 1));
      }

      go(step) {
        const target = Math.min(this.count - 1, Math.max(0, this.index() + step));
        this.track.scrollTo({
          left: target * this.track.clientWidth,
          behavior: reduceMotion.matches ? 'auto' : 'smooth',
        });
      }

      update() {
        const i = this.index();
        if (this.current) this.current.textContent = String(i + 1);
        if (this.prev) this.prev.disabled = i <= 0;
        if (this.next) this.next.disabled = i >= this.count - 1;
      }
    });
  }

  /* -------------------------------------------------------- ig rail -- */
  if (!customElements.get('isoa-ig-rail')) {
    customElements.define('isoa-ig-rail', class extends HTMLElement {
      connectedCallback() {
        this.track = this.querySelector('[data-track]');
        this.nav = this.querySelector('.isoa-ig__nav');
        this.prev = this.querySelector('[data-prev]');
        this.next = this.querySelector('[data-next]');
        if (!this.track) return;

        this.update = () => {
          const max = this.track.scrollWidth - this.track.clientWidth;
          if (this.nav) this.nav.hidden = max <= 2;
          if (this.prev) this.prev.disabled = this.track.scrollLeft <= 2;
          if (this.next) this.next.disabled = this.track.scrollLeft >= max - 2;
        };
        this.onScroll = () => {
          if (this.frame) return;
          this.frame = requestAnimationFrame(() => {
            this.frame = null;
            this.update();
          });
        };
        this.track.addEventListener('scroll', this.onScroll, { passive: true });
        this.prev?.addEventListener('click', () => this.go(-1));
        this.next?.addEventListener('click', () => this.go(1));
        this.resize = new ResizeObserver(this.update);
        this.resize.observe(this.track);

        // Looping videos: the pause button, and no autoplay for reduced motion.
        this.querySelectorAll('[data-play]').forEach((button) => {
          const video = button.parentElement.querySelector('video');
          if (!video) return;
          const sync = () => {
            const paused = video.paused;
            button.setAttribute('aria-pressed', String(paused));
            button.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
          };
          if (reduceMotion.matches) {
            video.removeAttribute('autoplay');
            video.pause();
          }
          video.addEventListener('play', sync);
          video.addEventListener('pause', sync);
          button.addEventListener('click', () => (video.paused ? video.play() : video.pause()));
          sync();
        });

        // Sound: browsers only let a video play with sound after a tap, so
        // every video starts muted and the speaker turns its sound on. One
        // video speaks at a time, and it goes quiet once it leaves the screen.
        this.videos = [...this.querySelectorAll('.isoa-ig__tile video')];
        const setSound = (video, on) => {
          video.muted = !on;
          const button = video.parentElement.querySelector('[data-sound]');
          if (!button) return;
          button.setAttribute('aria-pressed', String(on));
          button.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
        };
        this.querySelectorAll('[data-sound]').forEach((button) => {
          const video = button.parentElement.querySelector('video');
          if (!video) return;
          button.addEventListener('click', () => {
            const on = video.muted;
            this.videos.forEach((other) => other !== video && setSound(other, false));
            setSound(video, on);
            if (on && video.paused) video.play().catch(() => {});
          });
        });
        if ('IntersectionObserver' in window && this.videos.length) {
          this.hush = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting && !entry.target.muted) setSound(entry.target, false);
            });
          }, { threshold: 0.25 });
          this.videos.forEach((video) => this.hush.observe(video));
        }
        this.update();
      }

      disconnectedCallback() {
        this.track?.removeEventListener('scroll', this.onScroll);
        this.resize?.disconnect();
        this.hush?.disconnect();
      }

      // One tile (plus the gap) per press.
      go(step) {
        const post = this.track.querySelector('.isoa-ig__post');
        const gap = parseFloat(getComputedStyle(this.track).columnGap) || 0;
        const by = post ? post.getBoundingClientRect().width + gap : this.track.clientWidth;
        this.track.scrollBy({ left: step * by, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }
    });
  }

  /* ----------------------------------------------------- sticky shop -- */
  if (!customElements.get('isoa-sticky-shop')) {
    customElements.define('isoa-sticky-shop', class extends HTMLElement {
      connectedCallback() {
        if (!('IntersectionObserver' in window)) return;
        // The hero is the first section in <main>; the footer group ends the page.
        const hero = document.querySelector('#MainContent > .shopify-section:first-child');
        const footer = document.querySelector('.shopify-section-group-footer-group');
        // The theme's cookie banner sits at the bottom too (z-index 9999);
        // stay down while it is open — it toggles its `hidden` attribute.
        const cookie = document.querySelector('[data-isoa-cookie-banner]');
        this.pastHero = false;
        this.footerInView = false;

        this.observer = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (entry.target === hero) {
              this.pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
            } else if (entry.target === footer) {
              this.footerInView = entry.isIntersecting;
            }
          }
          this.update(cookie);
        });
        if (hero) this.observer.observe(hero);
        if (footer) this.observer.observe(footer);

        if (cookie) {
          this.cookieObserver = new MutationObserver(() => this.update(cookie));
          this.cookieObserver.observe(cookie, { attributes: true, attributeFilter: ['hidden'] });
        }
      }

      update(cookie) {
        const cookieOpen = Boolean(cookie && !cookie.hidden);
        this.classList.toggle('is-visible', this.pastHero && !this.footerInView && !cookieOpen);
      }

      disconnectedCallback() {
        this.observer?.disconnect();
        this.cookieObserver?.disconnect();
      }
    });
  }

  /* ------------------------------------------------ scroll-linked art -- */
  // erha's proof card, measured 2026-12-20 by stepping the page's scroll:
  // its sticker dives into the pocket while the card's top travels from 80%
  // to 36% of the viewport (43% on phones) — rotation linear -24° → 0, the
  // sideways drift ease-in, the drop smoothstep — and its car drives left
  // while its row's top travels from 78% to 30%, smoothstep. Distances are in
  // art widths so the motion scales with the drawing; the phone start sits
  // further right than erha's so it clears our longer one-line heading.
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const isPhone = () => window.innerWidth < 750;

  class Diver {
    constructor(scene) {
      this.el = scene;
      this.card = scene.closest('.isoa-hc__card') || scene;
      this.diver = scene.querySelector('[data-isoa-diver]');
      this.landed = true;
    }

    update(vh) {
      const phone = isPhone();
      const end = phone ? 0.43 : 0.36;
      const p = clamp01((0.8 * vh - this.card.getBoundingClientRect().top) / ((0.8 - end) * vh));
      const w = this.el.clientWidth;
      const x = (phone ? 0.36 : 0.39) * w * (1 - p * p);
      const y = (phone ? -0.62 : -0.58) * w * (1 - smooth(p));
      this.diver.style.transform = p >= 1
        ? ''
        : `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(-24 * (1 - p)).toFixed(2)}deg)`;
      // Small spring when it lands (re-armed once it is lifted out again).
      if (p >= 1 && !this.landed) this.diver.classList.add('is-landed');
      if (p < 0.98) this.diver.classList.remove('is-landed');
      this.landed = p >= 1;
    }
  }

  class Car {
    constructor(car) {
      this.el = car;
      this.row = car.parentElement;
      this.wheel = car.querySelector('.isoa-car__wheel');
      this.measure();
    }

    // Room to drive: from the parked car's left edge to the end of the row
    // text beside it (lines level with the car), less a 16px gap; at most
    // erha's 322px or 60% of the row (phones, where the car has its own lane).
    measure() {
      this.el.style.setProperty('--isoa-drive-x', '0px');
      const car = this.el.getBoundingClientRect();
      let textRight = -Infinity;
      const range = document.createRange();
      this.row.querySelectorAll('.isoa-proof__title, .isoa-proof__ticks li').forEach((el) => {
        range.selectNodeContents(el);
        for (const r of range.getClientRects()) {
          if (r.width && r.bottom > car.top && r.top < car.bottom) textRight = Math.max(textRight, r.right);
        }
      });
      const row = this.row.getBoundingClientRect();
      if (textRight === -Infinity) textRight = row.left;
      this.distance = Math.max(0, Math.min(322, 0.6 * row.width, car.left - textRight - 16));
      this.circumference = Math.PI * (this.wheel?.getBoundingClientRect().width || 20);
    }

    update(vh) {
      const p = smooth(clamp01((0.78 * vh - this.row.getBoundingClientRect().top) / (0.48 * vh)));
      const x = -this.distance * p;
      this.el.style.setProperty('--isoa-drive-x', `${x.toFixed(1)}px`);
      this.el.style.setProperty('--isoa-wheel', `${((x / this.circumference) * 360).toFixed(1)}deg`);
      if (this.lastX !== undefined && Math.abs(x - this.lastX) > 0.5) {
        this.el.classList.add('is-moving');
        clearTimeout(this.stopTimer);
        this.stopTimer = setTimeout(() => this.el.classList.remove('is-moving'), 180);
      }
      this.lastX = x;
    }
  }

  const activeArt = new Set();
  let artFrame = 0;
  let artObserver;
  const drawArt = () => {
    artFrame = 0;
    const vh = window.innerHeight;
    activeArt.forEach((item) => (item.el.isConnected ? item.update(vh) : activeArt.delete(item)));
  };
  const requestArt = () => {
    if (activeArt.size) artFrame ||= requestAnimationFrame(drawArt);
  };

  const initScrollArt = (root) => {
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
    if (!artObserver) {
      // Only follow the scroll while a card is near the viewport.
      artObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const item = entry.target.__isoaArt;
          if (!item) continue;
          if (entry.isIntersecting) activeArt.add(item);
          else activeArt.delete(item);
        }
        requestArt();
      }, { rootMargin: '50% 0px' });
      window.addEventListener('scroll', requestArt, { passive: true });
      let resizeTimer;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          activeArt.forEach((item) => item.measure?.());
          requestArt();
        }, 150);
      });
      // Text widths settle once the web font is in.
      document.fonts?.ready.then(() => {
        activeArt.forEach((item) => item.measure?.());
        requestArt();
      });
    }
    const watch = (el, Make) => {
      if (el.__isoaArt) return;
      el.__isoaArt = new Make(el);
      artObserver.observe(el);
    };
    root.querySelectorAll('.isoa-hc[data-isoa-motion] [data-isoa-dive-scene]').forEach((el) => watch(el, Diver));
    root.querySelectorAll('.isoa-hc[data-isoa-motion] [data-isoa-car]').forEach((el) => watch(el, Car));
  };

  const start = () => {
    initReveal(document);
    initScrollArt(document);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }

  if (!window.__isoaHomeCardsEditor) {
    window.__isoaHomeCardsEditor = true;
    document.addEventListener('shopify:section:load', (event) => {
      initReveal(event.target);
      initScrollArt(event.target);
    });
  }
})();
