// Scroll reveals for browsers without view timelines. Content is visible unless this runs.
if (!CSS.supports('animation-timeline: view()') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.remove('wait');
      e.target.classList.add('in');
      seen.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -40px' });
  for (const el of document.querySelectorAll<HTMLElement>('.reveal')) {
    if (el.getBoundingClientRect().top <= innerHeight) continue;
    el.classList.add('wait');
    seen.observe(el);
  }
}

export {};
