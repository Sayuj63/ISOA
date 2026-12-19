/* ISOA home cards — reveal-on-scroll, BTS mini galleries, phone sticky CTA.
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

  const start = () => initReveal(document);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }

  if (!window.__isoaHomeCardsEditor) {
    window.__isoaHomeCardsEditor = true;
    document.addEventListener('shopify:section:load', (event) => initReveal(event.target));
  }
})();
