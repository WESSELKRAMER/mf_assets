gsap.registerPlugin(ScrollTrigger, SplitText, Observer);

const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});

lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});

gsap.ticker.lagSmoothing(0);

// Dutch headings: Webflow's localization stores component titles as plain text, which drops the
// serif "_alt" span and <strong> parts. Rebuild them before SplitText runs.
// Notation: [..] = alt span, *..* = strong, | = line break.
(function restoreDutchHeadingStyles() {
  if ((document.documentElement.lang || '').slice(0, 2).toLowerCase() !== 'nl') return;
  const templates = [
    '[als vrijheid wordt afgenomen]|vinden we vrijheid in|beweging',
    '[beweging die]|het verschil maakt',
    '[onze] aanpak',
    '[onze] projecten',
    '[over] ons',
    '[ons] team',
    '[Het begon met]|*één dansles*',
    '[veilige sessies]|*met ruimte voor keuze*',
    '[het opleiden en begeleiden]|van onze coaches',
    '[Hun tempo.|Hun keuze.|]*Hun weg*|*vooruit.*',
  ];
  const key = (t) => t.replace(/[‍\s|*\[\]]/g, '').toLowerCase();
  const byKey = new Map(templates.map((t) => [key(t), t]));
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lines = (t) => t.split('|').map(esc).join('<br>');
  const render = (tpl, altClass) => tpl
    .replace(/\[([^\]]*)\]|\*([^*]*)\*|([^\[*]+)/g, (m, alt, strong, plain) => {
      if (alt !== undefined) return `<span class="${altClass}">${lines(alt)}</span> `;
      if (strong !== undefined) return `<strong>${lines(strong)}</strong>`;
      return lines(plain);
    })
    .replace(/ (<br>)/g, '$1');

  document.querySelectorAll('h1, h2, h3, .display-text').forEach((el) => {
    if (el.querySelector('span, strong')) return;
    const tpl = byKey.get(key(el.textContent));
    if (!tpl) return;
    const altClass = el.classList.contains('display-text') ? 'display-text_alt'
      : el.tagName === 'H1' ? 'h1_alt' : 'h2_alt';
    el.innerHTML = render(tpl, altClass);
  });
})();

// Text split animations — wait for fonts to avoid mid-load reflow breaking line splits
document.fonts.ready.then(() => {
  document.querySelectorAll('[data-split]').forEach((el) => {
    const type = el.dataset.split || 'lines';

    SplitText.create(el, {
      type: type,
      linesClass: 'split_line',
      wordsClass: 'split_word',
      charsClass: 'split_char',
      autoSplit: true, // re-splits automatically on resize so line breaks stay correct
      onSplit(self) {
        const targets = type === 'chars' ? self.chars
          : type === 'words' ? self.words
          : self.lines;

        gsap.set(targets, { autoAlpha: 0, y: '0.6em' });

        return gsap.to(targets, {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.025,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%'
          }
        });
      }
    });
  });
});

window.addEventListener('load', () => {
  const wrapper = document.querySelector('[data-nav-collapse="wrapper"]');
  const items = Array.from(wrapper.querySelectorAll('.nav_item'));
  const donate = wrapper.querySelector('[nav-item="donate"]');
  const topItem = items[0];

  gsap.set(donate, { zIndex: 10 });
  items.forEach((item, i) => {
    if (item !== donate) gsap.set(item, { zIndex: 5 - i });
  });

  const topRect = topItem.getBoundingClientRect();

  const tl = gsap.timeline({ paused: true });

  items.forEach(item => {
    const itemRect = item.getBoundingClientRect();
    const deltaY = topRect.top - itemRect.top;
    const isDonate = item === donate;

    tl.to(item, {
      y: deltaY,
      opacity: isDonate ? 1 : 0,
      ease: 'power2.out',
      duration: 0.4
    }, 0);
  });

  // The language switcher fades out with the collapsing nav (opacity only, so its CSS
  // positioning/translate stays intact)
  const langSwitch = wrapper.querySelector('[data-lang-switch]');
  if (langSwitch) {
    tl.to(langSwitch, { autoAlpha: 0, ease: 'power2.out', duration: 0.3 }, 0);
  }

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      if (self.direction === 1) {
        tl.play();
      } else if (self.direction === -1) {
        tl.reverse();
      }
    }
  });
});

function initAccordionCSS() {
  document.querySelectorAll('[data-accordion-css-init]').forEach((accordion) => {
    const closeSiblings = accordion.getAttribute('data-accordion-close-siblings') === 'true';

    accordion.querySelectorAll('[data-accordion-status="active"]').forEach((activeItem) => {
      const answer = activeItem.querySelector('.faq_answer');
      answer.style.height = answer.scrollHeight + 'px';
    });

    accordion.addEventListener('click', (event) => {
      const toggle = event.target.closest('[data-accordion-toggle]');
      if (!toggle) return;
      const singleAccordion = toggle.closest('[data-accordion-status]');
      if (!singleAccordion) return;

      const answer = singleAccordion.querySelector('.faq_answer');
      const isActive = singleAccordion.getAttribute('data-accordion-status') === 'active';

      singleAccordion.setAttribute('data-accordion-status', isActive ? 'not-active' : 'active');
      answer.style.height = isActive ? '0px' : answer.scrollHeight + 'px';

      if (closeSiblings && !isActive) {
        accordion.querySelectorAll('[data-accordion-status="active"]').forEach((sibling) => {
          if (sibling !== singleAccordion) {
            sibling.setAttribute('data-accordion-status', 'not-active');
            sibling.querySelector('.faq_answer').style.height = '0px';
          }
        });
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initAccordionCSS();
});

document.querySelectorAll('[data-nav-theme]').forEach((section) => {
  ScrollTrigger.create({
    trigger: section,
    start: 'top 80px',
    end: 'bottom 80px',
    onToggle: (self) => {
      if (self.isActive) {
        document.querySelector('[data-nav]').setAttribute('data-nav-theme', section.dataset.navTheme);
      }
    }
  });
});

document.querySelectorAll('.floating_img_wrapper').forEach((el, i) => {
  const distanceX = gsap.utils.random(6, 18);
  const distanceY = gsap.utils.random(10, 26);
  const rotation = gsap.utils.random(-2, 2);
  const duration = gsap.utils.random(5, 8);

  gsap.to(el, {
    x: `+=${distanceX}`,
    y: `-=${distanceY}`,
    rotation,
    duration,
    ease: 'sine.inOut',
    repeat: -1,
    yoyo: true,
    delay: i * 0.5
  });
});

function initDraggableMarquee() {
  const wrappers = document.querySelectorAll("[data-draggable-marquee-init]");

  const getNumberAttr = (el, name, fallback) => {
    const value = parseFloat(el.getAttribute(name));
    return Number.isFinite(value) ? value : fallback;
  };

  wrappers.forEach((wrapper) => {
    if (wrapper.getAttribute("data-draggable-marquee-init") === "initialized") return;

    const collection = wrapper.querySelector("[data-draggable-marquee-collection]");
    const list = wrapper.querySelector("[data-draggable-marquee-list]");
    if (!collection || !list) return;

    const duration = getNumberAttr(wrapper, "data-duration", 60);
    const multiplier = getNumberAttr(wrapper, "data-multiplier", 40);
    const sensitivity = getNumberAttr(wrapper, "data-sensitivity", 0.01);

    const wrapperWidth = wrapper.getBoundingClientRect().width;
    const listWidth = list.scrollWidth || list.getBoundingClientRect().width;
    if (!wrapperWidth || !listWidth) return;

    const minRequiredWidth = wrapperWidth + listWidth + 2;
    while (collection.scrollWidth < minRequiredWidth) {
      const listClone = list.cloneNode(true);
      listClone.setAttribute("data-draggable-marquee-clone", "");
      listClone.setAttribute("aria-hidden", "true");
      collection.appendChild(listClone);
    }

    const wrapX = gsap.utils.wrap(-listWidth, 0);

    gsap.set(collection, { x: 0 });

    const marqueeLoop = gsap.to(collection, {
      x: -listWidth,
      duration,
      ease: "none",
      repeat: -1,
      onReverseComplete: () => marqueeLoop.progress(1),
      modifiers: {
        x: (x) => wrapX(parseFloat(x)) + "px"
      },
    });

    const initialDirectionAttr = (wrapper.getAttribute("data-direction") || "left").toLowerCase();
    const baseDirection = initialDirectionAttr === "right" ? -1 : 1;

    const timeScale = { value: 1 };

    timeScale.value = baseDirection;
    wrapper.setAttribute("data-direction", baseDirection < 0 ? "right" : "left");

    if (baseDirection < 0) marqueeLoop.progress(1);

    function applyTimeScale() {
      marqueeLoop.timeScale(timeScale.value);
      wrapper.setAttribute("data-direction", timeScale.value < 0 ? "right" : "left");
    }

    applyTimeScale();

    const marqueeObserver = Observer.create({
      target: wrapper,
      type: "pointer,touch",
      preventDefault: true,
      debounce: false,
      onChangeX: (observerEvent) => {
        let velocityTimeScale = observerEvent.velocityX * -sensitivity;
        velocityTimeScale = gsap.utils.clamp(-multiplier, multiplier, velocityTimeScale);

        gsap.killTweensOf(timeScale);

        const restingDirection = velocityTimeScale < 0 ? -1 : 1;

        gsap.timeline({ onUpdate: applyTimeScale })
          .to(timeScale, { value: velocityTimeScale, duration: 0.1, overwrite: true })
          .to(timeScale, { value: restingDirection, duration: 1.0 });
      }
    });

    ScrollTrigger.create({
      trigger: wrapper,
      start: "top bottom",
      end: "bottom top",
      onEnter: () => { marqueeLoop.resume(); applyTimeScale(); marqueeObserver.enable(); },
      onEnterBack: () => { marqueeLoop.resume(); applyTimeScale(); marqueeObserver.enable(); },
      onLeave: () => { marqueeLoop.pause(); marqueeObserver.disable(); },
      onLeaveBack: () => { marqueeLoop.pause(); marqueeObserver.disable(); }
    });

    wrapper.setAttribute("data-draggable-marquee-init", "initialized");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initDraggableMarquee();
});

function initKeenSlider(sliderEl, options) {
  const wrapper = sliderEl.closest('[data-slider-wrapper]') || sliderEl.parentElement;
  const section = sliderEl.closest('[data-nav-theme]') || wrapper;

  // No "DRAG SLIDER" cursor bubble on sliders
  for (let el = sliderEl; el && el !== section.parentElement; el = el.parentElement) {
    if (el.hasAttribute('data-cursor-hover') && !['View full video', 'Bekijk de hele video'].includes(el.getAttribute('data-cursor-text'))) {
      el.removeAttribute('data-cursor-hover');
      el.removeAttribute('data-cursor-text');
    }
  }

  // The active slide is tracked by index (not by position), so the last slides can become
  // active even when keen-slider can't move further because they're already in view.
  let scrollDriven = false;
  const prevBtn = wrapper.querySelector('[data-slider-nav="prev"]');
  const nextBtn = wrapper.querySelector('[data-slider-nav="next"]');

  // Dim the arrow that can't go any further
  const setBtnState = (btn, enabled) => {
    if (!btn) return;
    btn.style.opacity = enabled ? '' : '0.35';
    btn.style.pointerEvents = enabled ? '' : 'none';
    btn.setAttribute('aria-disabled', String(!enabled));
  };
  const setActive = (instance, idx) => {
    instance.slides.forEach((slide, i) => slide.classList.toggle('is_active', i === idx));
    setBtnState(prevBtn, idx > 0);
    setBtnState(nextBtn, idx < instance.slides.length - 1);
  };

  // Scroll-driven sliders can't loop: the page has to continue after the last slide
  const slider = new KeenSlider(sliderEl, {
    ...options,
    loop: false,
    created: (s) => setActive(s, 0),
    slideChanged: (s) => { if (!scrollDriven) setActive(s, s.track.details.rel); }
  });

  const scrollNav = initScrollSlider(slider, sliderEl, section, setActive);
  scrollDriven = !!scrollNav;

  // Arrows: on scroll-driven sliders they scroll the page to the next/previous slide,
  // so the slider, the page position and Lenis always agree.
  const step = (delta) => (scrollNav ? scrollNav.step(delta) : delta < 0 ? slider.prev() : slider.next());
  prevBtn?.addEventListener('click', (e) => { e.preventDefault(); step(-1); });
  nextBtn?.addEventListener('click', (e) => { e.preventDefault(); step(1); });
}

// Scrolljacking: pin the slider and let vertical scroll step through every slide.
// The page only continues scrolling once the last slide is active.
// Pinned element: [data-slider-pin] if present; else the section, unless that section holds
// more than one slider (e.g. /projects) — then each slider's own wrapper is pinned.
const SLIDER_SCROLL_PER_SLIDE = 0.6; // viewport heights of scrolling per slide
const SLIDER_END_GAP = 0.1; // empty space after the last slide, as a fraction of the viewport width

function initScrollSlider(slider, sliderEl, section, setActive) {
  const count = slider.slides.length;
  const steps = count - 1;
  if (steps < 1) return null;

  const sliderCount = section.querySelectorAll('.keen-slider').length;
  const pinEl = sliderEl.closest('[data-slider-pin]')
    || (sliderCount > 1
      ? (sliderEl.closest('[data-slider-wrapper]') || sliderEl.closest('.projects_about_inner') || sliderEl.parentElement)
      : section);

  let current = 0;
  let locked = false; // true while we scroll the page programmatically (drag sync)

  // Track position (keen units) for every slide. Slides stop where keen-slider would stop them,
  // except the last one: the track runs on until that slide ends SLIDER_END_GAP from the
  // viewport's right edge, so the slider never ends glued to the edge.
  let positions = [];
  const measure = () => {
    const d = slider.track.details;
    if (!d || !d.slides.length) return;
    const last = d.slides.length - 1;
    const lastEl = slider.slides[last];
    const pxPerUnit = lastEl.offsetWidth / d.slides[last].size;
    if (!pxPerUnit || !isFinite(pxPerUnit)) return;
    // Slide i sits in its (centered) spot when the track is at: distance of i - distance of 0
    const base = d.slides[0].distance;
    const raw = d.slides.map((slide) => slide.distance - base);
    const viewportRight = document.documentElement.clientWidth;
    const gapPx = viewportRight * SLIDER_END_GAP;
    const lastRight = lastEl.getBoundingClientRect().right;
    const end = Math.max(d.max, d.position + (lastRight - (viewportRight - gapPx)) / pxPerUnit);
    positions = raw.map((pos, i) => (i === last ? end : Math.min(Math.max(pos, d.min), Math.min(d.max, end))));
  };
  const remeasure = () => requestAnimationFrame(() => { measure(); if (st) scrub(st.progress); });
  slider.on('updated', remeasure);
  slider.on('optionsChanged', remeasure);

  const setCurrent = (idx) => {
    if (idx === current) return;
    current = idx;
    setActive(slider, idx);
  };

  // Scroll progress maps continuously onto the track, so the slider glides with Lenis
  const scrub = (progress) => {
    if (!positions.length) measure();
    const f = Math.min(Math.max(progress, 0), 1) * steps;
    const i = Math.min(Math.floor(f), steps - 1);
    const pos = positions[i] + (positions[i + 1] - positions[i]) * (f - i);
    slider.animator.stop();
    slider.track.to(pos);
    setCurrent(Math.round(f));
  };

  let st = null;
  st = ScrollTrigger.create({
    trigger: sliderEl,
    // Pinned element fits in the viewport: center it (keeps its heading visible).
    // Otherwise center the slider itself.
    start: () => {
      const vh = window.innerHeight;
      const y = window.scrollY;
      const pinRect = pinEl.getBoundingClientRect();
      if (pinRect.height <= vh) return pinRect.top + y - (vh - pinRect.height) / 2;
      const r = sliderEl.getBoundingClientRect();
      return r.top + y + r.height / 2 - vh / 2;
    },
    end: () => '+=' + steps * window.innerHeight * SLIDER_SCROLL_PER_SLIDE,
    pin: pinEl,
    pinSpacing: true,
    anticipatePin: 1,
    refreshPriority: 1,
    invalidateOnRefresh: true,
    onRefresh: (self) => { measure(); scrub(self.progress); },
    onUpdate: (self) => { if (!locked) scrub(self.progress); }
  });

  // Keep page scroll in sync when the user drags/swipes the slider while pinned
  const scrollFor = (idx) => st.start + (idx / steps) * (st.end - st.start);
  const inRange = () => {
    const y = st.scroll();
    return y >= st.start - 2 && y <= st.end + 2;
  };
  let dragged = false;
  slider.on('dragStarted', () => { dragged = true; });
  slider.on('animationEnded', () => {
    if (!dragged) return;
    dragged = false;
    if (locked || !inRange()) return;
    const idx = slider.track.details.rel;
    if (idx === current) return;
    setCurrent(idx);
    locked = true;
    lenis.scrollTo(scrollFor(idx), {
      duration: 0.8,
      onComplete: () => { locked = false; }
    });
  });

  // Arrow buttons: scroll the page to the slide's position; the scrub moves the slider along.
  // Repeated clicks during the animation stack up from the pending target.
  let navTarget = null;
  // Fallback reset in case the user interrupts the scroll animation (no onComplete then)
  const clearTarget = gsap.delayedCall(1.2, () => { navTarget = null; }).pause();
  const step = (delta) => {
    const from = navTarget ?? current;
    const idx = Math.min(Math.max(from + delta, 0), steps);
    if (idx === from) return;
    navTarget = idx;
    clearTarget.restart(true);
    lenis.scrollTo(scrollFor(idx), {
      duration: 0.9,
      onComplete: () => { navTarget = null; }
    });
  };

  return { step };
}

document.querySelectorAll('[data-team-slider]').forEach((sliderEl) => {
  initKeenSlider(sliderEl, {
    centered: true,
    slides: { perView: 1.2, spacing: 8 },
    breakpoints: {
      '(min-width: 768px)': { slides: { perView: 1.6, spacing: 16 } },
      '(min-width: 1280px)': { slides: { perView: 2.6, spacing: 24 } }
    }
  });
});

document.querySelectorAll('[data-project-slider]').forEach((sliderEl) => {
  initKeenSlider(sliderEl, {
    centered: true,
    slides: { perView: 1.5, spacing: 8 },
    breakpoints: {
      '(min-width: 768px)': { slides: { perView: 2.4, spacing: 16 } },
      '(min-width: 1280px)': { slides: { perView: 2.8, spacing: 24 } }
    }
  });
});

// Pins were created after other triggers: re-order so everything below accounts for pin spacing
ScrollTrigger.sort();
window.addEventListener('load', () => ScrollTrigger.refresh());

// Lazy-loaded images change the layout after ScrollTrigger measured it, which makes
// pinned sections jump. Re-measure (debounced) whenever one finishes loading.
const refreshScrollTriggers = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause();
document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
  if (!img.complete) img.addEventListener('load', () => refreshScrollTriggers.restart(true), { once: true });
});

function initDynamicTextCursor() {
  const cursor = document.querySelector("[data-cursor]");
  const cursorTextTarget = document.querySelector("[data-cursor-text-target]");

  if (!cursor || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  let mouseX = 0;
  let mouseY = 0;
  let hasMouseMoved = false;

  const xTo = gsap.quickTo(cursor, "x", {duration: 0.4, ease: "power3.out"});
  const yTo = gsap.quickTo(cursor, "y", {duration: 0.4, ease: "power3.out"});

  function updateCursor() {
    const hoverItem = document.elementFromPoint(mouseX, mouseY)?.closest("[data-cursor-hover]");
    const rect = cursor.getBoundingClientRect();

    const isHovering = !!hoverItem;
    const isEdge = rect.right >= window.innerWidth;

    cursor.setAttribute("data-cursor", isHovering ? (isEdge ? "active-edge" : "active") : "");

    if (hoverItem && cursorTextTarget) {
      const text = hoverItem.getAttribute("data-cursor-text");
      if (text) cursorTextTarget.textContent = text;
    }
  }

  window.addEventListener("mousemove", (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    hasMouseMoved = true;

    xTo(mouseX);
    yTo(mouseY);

    requestAnimationFrame(updateCursor);
  });

  window.addEventListener("scroll", () => {
    if (!hasMouseMoved) return;
    requestAnimationFrame(updateCursor);
  }, { passive: true });
}

// Initialize Dynamic Text Cursor 
document.addEventListener("DOMContentLoaded", () => {
  initDynamicTextCursor();
});

// Defer the Vimeo player in the hero pop-up: the iframe sits in a hidden overlay but
// would otherwise load the full Vimeo player on every home page visit.
// Load it only once someone opens the pop-up.
(function deferPopupVideo() {
  const iframe = document.querySelector('.vimeo_wrapper iframe');
  const trigger = document.querySelector('.hero_img_wrap');
  if (!iframe || !trigger) return;

  const src = iframe.getAttribute('src');
  if (!src || src === 'about:blank') return;

  iframe.dataset.src = src;
  iframe.setAttribute('src', 'about:blank');

  trigger.addEventListener('click', () => {
    if (iframe.dataset.src) {
      iframe.setAttribute('src', iframe.dataset.src);
      delete iframe.dataset.src;
    }
  }, { capture: true, once: true });
})();

// Language switcher (EN default, NL at /nl): link each button to the same page in that locale
// and mark the current language. Uses Webflow's hreflang alternates, falls back to the /nl prefix.
(function initLangSwitch() {
  const switches = document.querySelectorAll('[data-lang-switch]');
  if (!switches.length) return;
  const current = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  const alternates = [...document.querySelectorAll('link[rel="alternate"][hreflang]')];
  const basePath = location.pathname.replace(/^\/nl(?=\/|$)/, '') || '/';
  const fallback = { en: basePath, nl: '/nl' + (basePath === '/' ? '' : basePath) };
  const hrefFor = (lang) => {
    const alt = alternates.find((l) => l.hreflang.toLowerCase().startsWith(lang));
    return alt ? alt.getAttribute('href') : fallback[lang];
  };
  switches.forEach((wrap) => {
    wrap.querySelectorAll('[data-lang]').forEach((link) => {
      const lang = link.dataset.lang;
      if (hrefFor(lang)) link.setAttribute('href', hrefFor(lang));
      const active = lang === current;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'true');
    });
  });
})();

// Dutch strings that live in embeds and attributes (not reachable by Webflow localization)
(function initDutchStrings() {
  if ((document.documentElement.lang || '').slice(0, 2).toLowerCase() !== 'nl') return;
  const t = {
    'Donation form': 'Donatieformulier',
    'Name': 'Naam',
    'Email': 'E-mail',
    'Message (optional)': 'Bericht (optioneel)',
    'Donation amount': 'Donatiebedrag',
    'Donate': 'Doneer',
    'Processing...': 'Bezig...',
    'Something went wrong, please try again.': 'Er ging iets mis, probeer het opnieuw.',
    'View full video': 'Bekijk de hele video',
    'DRAG SLIDER': 'SLEEP',
    'Pause video': 'Video pauzeren',
    'Play video': 'Video afspelen',
  };
  const tr = (v) => (v && t[v.trim()]) || null;
  const swapText = (el) => { const n = tr(el.textContent); if (n) el.textContent = n; };

  document.querySelectorAll('.donate_title, .donate_label, .donate_button_label, [data-donate-error]').forEach(swapText);
  document.querySelectorAll('[data-cursor-text]').forEach((el) => {
    const n = tr(el.getAttribute('data-cursor-text'));
    if (n) el.setAttribute('data-cursor-text', n);
  });
  document.querySelectorAll('[alt], [aria-label]').forEach((el) => {
    ['alt', 'aria-label'].forEach((a) => {
      const n = tr(el.getAttribute(a));
      if (n) el.setAttribute(a, n);
    });
  });

  // The donate embed rewrites its button label while submitting
  document.querySelectorAll('.donate_button_label').forEach((el) => {
    new MutationObserver(() => {
      const n = tr(el.textContent);
      if (n && n !== el.textContent) el.textContent = n;
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
})();
