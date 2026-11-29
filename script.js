(() => {
  const body = document.body;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lenis = null;
  const preloader = document.querySelector('.preloader');
  const finishLoading = () => { preloader?.classList.add('done'); body.classList.remove('loading'); };
  window.addEventListener('load', () => setTimeout(finishLoading, 450), { once: true });
  // Never leave visitors behind the intro screen if a third-party asset stalls.
  setTimeout(finishLoading, 3500);

  // Momentum-based smooth scrolling, with native behaviour retained for reduced-motion users.
  if (!reduceMotion && window.Lenis) {
    lenis = new Lenis({ duration: 1.35, smoothWheel: true, wheelMultiplier: 0.82, touchMultiplier: 1.15, lerp: 0.065 });
    if (window.gsap) { gsap.ticker.add((time) => lenis.raf(time * 1000)); gsap.ticker.lagSmoothing(0); }
    else { const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  body.classList.add('loading');
  document.querySelector('#year').textContent = new Date().getFullYear();

  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 35);

  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  // A fine progress line and active-section state make navigation feel connected.
  const progress = document.createElement('div');
  progress.className = 'site-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<span></span>';
  document.body.appendChild(progress);
  const progressFill = progress.querySelector('span');
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressFill.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
  };
  updateProgress();
  window.addEventListener('scroll', updateProgress, { passive: true });
  const navLinks = [...document.querySelectorAll('.main-nav a')];
  const navSections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-28% 0px -62% 0px' });
  navSections.forEach(section => sectionObserver.observe(section));

  // Keep in-page navigation smooth while respecting reduced-motion preferences.
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      const brandedTransition = Boolean(link.closest('.main-nav') || link.classList.contains('nav-cta') || link.classList.contains('brand'));
      if (brandedTransition) {
        const overlay = document.querySelector('.page-transition');
        overlay?.classList.add('active');
        if (lenis && !reduceMotion) lenis.stop();
        window.setTimeout(() => {
          if (lenis && !reduceMotion) {
            lenis.scrollTo(target, { offset: -72, duration: 0.65, immediate: false });
            lenis.start();
          } else {
            target.scrollIntoView({ behavior: 'auto', block: 'start' });
          }
          window.setTimeout(() => overlay?.classList.remove('active'), 420);
        }, reduceMotion ? 0 : 520);
      } else if (lenis && !reduceMotion) lenis.scrollTo(target, { offset: -72, duration: 1.15 });
      else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.classList.toggle('open', open);
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }));

  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  }), { threshold: .12, rootMargin: '0px 0px -35px 0px' });
  document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = `${Math.min((i % 4) * 90, 270)}ms`; observer.observe(el); });

  const parallax = document.querySelector('[data-parallax]');
  if (parallax && !reduceMotion && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.to(parallax.querySelector('img'), { yPercent: 18, scale: 1.16, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.35 } });
    gsap.fromTo('.hero-content h1', { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1.15, delay: .35, ease: 'power3.out' });
    gsap.utils.toArray('.project-feature').forEach((el) => gsap.fromTo(el, { scale: .92, clipPath: 'inset(8% 5% 8% 5%)' }, { scale: 1, clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 88%', end: 'top 35%', scrub: 1.35 } }));
    // Desktop/tablet: vertical wheel progress becomes a horizontal, pinned project story.
    const gallery = document.querySelector('.project-gallery');
    const track = gallery?.querySelector('.project-grid');
    if (gallery && track && matchMedia('(min-width: 901px)').matches) {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 90);
      const tween = gsap.to(track, { x: () => -distance(), ease: 'none', scrollTrigger: { trigger: gallery, start: 'top 22%', end: () => '+=' + distance(), pin: true, scrub: 1.45, invalidateOnRefresh: true, onUpdate: self => { const bar = document.querySelector('.gallery-progress span'); if (bar) bar.style.width = (self.progress * 100) + '%'; } } });
      window.addEventListener('resize', () => ScrollTrigger.refresh(), { passive: true });
    }
    gsap.utils.toArray('.capability').forEach((el, i) => gsap.from(el, { x: i % 2 ? 35 : -35, opacity: 0, duration: 1.05, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
    // Cinematic section choreography: masked imagery, staggered process steps and depth.
    gsap.utils.toArray('.equipment-shot,.approach-image,.project-feature').forEach(el => {
      gsap.fromTo(el, { clipPath: 'inset(12% 0 12% 0)', y: 28 }, {
        clipPath: 'inset(0% 0 0% 0)', y: 0, duration: 1.15, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });
    gsap.from('.process-step', {
      y: 38, opacity: 0, stagger: .13, duration: .8, ease: 'power3.out',
      scrollTrigger: { trigger: '.process-track', start: 'top 78%' }
    });
    gsap.from('.metrics-strip > div', {
      y: 22, opacity: 0, stagger: .12, duration: .75, ease: 'power3.out',
      scrollTrigger: { trigger: '.metrics-strip', start: 'top 88%' }
    });
    gsap.utils.toArray('.section-kicker').forEach(el => {
      gsap.from(el, { x: -24, opacity: 0, duration: .8, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 90%' } });
    });
  } else if (parallax && !reduceMotion) {
    window.addEventListener('scroll', () => { const y = Math.min(window.scrollY * .12, 100); parallax.style.transform = `translate3d(0,${y}px,0)`; }, { passive: true });
  }
  const glow = document.querySelector('.cursor-glow');
  if (glow && matchMedia('(pointer:fine)').matches && !reduceMotion) {
    window.addEventListener('pointermove', e => { glow.style.left = `${e.clientX}px`; glow.style.top = `${e.clientY}px`; glow.style.opacity = '.8'; }, { passive: true });
    document.addEventListener('pointerleave', () => glow.style.opacity = '0');
  }

  const lightbox = document.querySelector('.lightbox');
  const lightboxImg = lightbox.querySelector('img');
  const closeLightbox = () => { lightbox.classList.remove('open'); document.body.style.overflow = ''; };
  document.querySelectorAll('[data-lightbox]').forEach(card => card.addEventListener('click', () => {
    const img = card.querySelector('img'); lightboxImg.src = card.dataset.lightbox; lightboxImg.alt = img?.alt || 'Umfazo project photograph';
    lightbox.classList.add('open'); document.body.style.overflow = 'hidden';
  }));
  lightbox.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

  // Prepare a structured enquiry in WhatsApp; the visitor reviews and sends it.
  const enquiryForm = document.querySelector('#project-enquiry');
  enquiryForm?.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(enquiryForm);
    const fields = [
      'Hello Umfazo Holdings, I would like to request a project quotation.',
      '',
      'Name: ' + (data.get('name') || ''),
      'Company: ' + (data.get('company') || 'Not provided'),
      'Email: ' + (data.get('email') || ''),
      'Phone: ' + (data.get('phone') || 'Not provided'),
      'Project location: ' + (data.get('location') || 'Not provided'),
      'Type of work: ' + (data.get('type') || ''),
      '',
      'Project scope:',
      data.get('scope') || ''
    ];
    const url = 'https://wa.me/263774460744?text=' + encodeURIComponent(fields.join('\n'));
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  // Magnetic pointer response for primary calls to action.
  if (!reduceMotion && matchMedia('(pointer:fine)').matches) {
    document.querySelectorAll('.nav-cta,.contact-cta,.round-link').forEach((button) => {
      button.addEventListener('pointermove', (event) => { const r = button.getBoundingClientRect(); const x = event.clientX - r.left - r.width / 2; const y = event.clientY - r.top - r.height / 2; button.style.transform = `translate(${x * .08}px,${y * .12}px)`; });
      button.addEventListener('pointerleave', () => button.style.transform = '');
    });
  }
})();
