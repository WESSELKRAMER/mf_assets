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

  const updateActive = (instance) => {
    const containerRect = sliderEl.getBoundingClientRect();
    const containerLeft = containerRect.left;

    let closestSlide = null;
    let closestDistance = Infinity;

    instance.slides.forEach((slide) => {
      const slideRect = slide.getBoundingClientRect();
      const distance = Math.abs(slideRect.left - containerLeft);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestSlide = slide;
      }
    });

    instance.slides.forEach((slide) => {
      slide.classList.toggle('is_active', slide === closestSlide);
    });
  };

  // Scroll-driven sliders can't loop: the page has to continue after the last slide
  const slider = new KeenSlider(sliderEl, {
    ...options,
    loop: false,
    created: (s) => updateActive(s),
    slideChanged: (s) => updateActive(s),
    detailsChanged: (s) => updateActive(s)
  });

  const scroll = initScrollSlider(slider, sliderEl);

  const prevBtn = wrapper.querySelector('[data-slider-nav="prev"]');
  const nextBtn = wrapper.querySelector('[data-slider-nav="next"]');

  prevBtn?.addEventListener('click', () => scroll ? scroll.go(-1) : slider.prev());
  nextBtn?.addEventListener('click', () => scroll ? scroll.go(1) : slider.next());
}

// Scrolljacking: pin the slider's section and let vertical scroll step through the
// slides. The page only continues scrolling once the last slide is reached.
// Pinned element: [data-slider-pin] if present, else the surrounding [data-nav-theme] section.
const SLIDER_SCROLL_PER_SLIDE = 0.6; // viewport heights of scrolling per slide

function initScrollSlider(slider, sliderEl) {
  const details = slider.track.details;
  if (!details) return null;

  const minIdx = details.minIdx;
  const steps = () => slider.track.details.maxIdx - minIdx;
  if (steps() < 1) return null;

  const pinEl = sliderEl.closest('[data-slider-pin]')
    || sliderEl.closest('[data-nav-theme]')
    || sliderEl.parentElement;

  let current = slider.track.details.abs;
  let locked = false; // true while we scroll the page programmatically (buttons / drag sync)

  const st = ScrollTrigger.create({
    trigger: sliderEl,
    // Whole section fits in the viewport: center the section (keeps its heading visible).
    // Otherwise center the slider itself.
    start: () => {
      const vh = window.innerHeight;
      const y = window.scrollY;
      const pinRect = pinEl.getBoundingClientRect();
      if (pinRect.height <= vh) return pinRect.top + y - (vh - pinRect.height) / 2;
      const r = sliderEl.getBoundingClientRect();
      return r.top + y + r.height / 2 - vh / 2;
    },
    end: () => '+=' + steps() * window.innerHeight * SLIDER_SCROLL_PER_SLIDE,
    pin: pinEl,
    pinSpacing: true,
    anticipatePin: 1,
    refreshPriority: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => {
      if (locked) return;
      const idx = minIdx + Math.round(self.progress * steps());
      if (idx !== current) {
        current = idx;
        slider.moveToIdx(idx);
      }
    }
  });

  // Scroll position that corresponds to a slide index
  const scrollForIdx = (idx) =>
    st.start + ((idx - minIdx) / steps()) * (st.end - st.start);

  const scrollToIdx = (idx) => {
    idx = gsap.utils.clamp(minIdx, minIdx + steps(), idx);
    current = idx;
    slider.moveToIdx(idx);
    locked = true;
    lenis.scrollTo(scrollForIdx(idx), {
      duration: 0.8,
      onComplete: () => { locked = false; }
    });
  };

  // Inclusive check: at exactly the last slide st.isActive is already false
  const inRange = () => {
    const y = st.scroll();
    return y >= st.start - 2 && y <= st.end + 2;
  };

  // Keep page scroll in sync when the user drags/swipes the slider while pinned
  let dragged = false;
  slider.on('dragStarted', () => { dragged = true; });
  slider.on('animationEnded', () => {
    if (!dragged) return;
    dragged = false;
    if (locked || !inRange()) return;
    const idx = slider.track.details.abs;
    if (idx !== current) scrollToIdx(idx);
  });

  return {
    go: (dir) => {
      if (inRange()) scrollToIdx(current + dir);
      else dir > 0 ? slider.next() : slider.prev();
    }
  };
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
