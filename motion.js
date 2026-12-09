// Airborne website motion. Calm, Apple-style: things rise into place as you scroll,
// the hero picture tilts flat as it comes up, and a plane crosses the route as you read.
// With "Reduce motion" on (Mac or phone setting), none of this runs and everything just shows.

(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add(reduce ? "no-motion" : "motion");
  if (reduce) return;

  // 1. Rise in on scroll. Items in the same group come in one after another.
  const groups = [
    ".section-head",
    ".steps > .card",
    ".route",
    ".feature .text",
    ".feature .shot",
    ".benefits > li",
    ".plans > .card",
    ".invite",
    ".promise > div",
    ".faq details",
  ];
  const items = [];
  groups.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el) => {
      const siblings = Array.from(el.parentElement.children).filter((c) => c.matches(selector));
      el.style.setProperty("--delay", `${Math.min(siblings.indexOf(el), 5) * 80}ms`);
      el.classList.add("reveal");
      items.push(el);
    });
  });

  const seen = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const el = entry.target;
        clearTimeout(el._settle);
        if (entry.isIntersecting) {
          el.classList.add("shown");
          // Once it has risen in, hand the element back to its normal hover motion.
          el._settle = setTimeout(() => el.classList.add("settled"), 1400);
        } else if (entry.boundingClientRect.top > 0) {
          // Scrolled back up past it (it is below the screen again): undo it,
          // so it rises in again next time you scroll down.
          el.classList.remove("shown", "settled");
        }
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.15 }
  );
  items.forEach((el) => seen.observe(el));

  // 2. Scroll-linked motion, worked out once per frame.
  const heroShot = null; // The hero now holds the live demo, which stays still so it can be dragged.
  const route = document.querySelector(".route");
  const routeLine = route && route.querySelector(".route-line");
  const routePlane = route && route.querySelector(".route-plane");
  const routeLength = routeLine ? routeLine.getTotalLength() : 0;
  const featureShots = document.querySelectorAll(".feature .shot img");

  if (routeLine) {
    routeLine.style.strokeDasharray = `${routeLength}`;
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // How far an element has travelled through the screen: 0 as its top enters the bottom, 1 at the end.
  function progress(el, start = 1, end = 0.35) {
    const r = el.getBoundingClientRect();
    const h = window.innerHeight;
    return clamp((h * start - r.top) / (h * start - h * end), 0, 1);
  }

  function frame() {
    // Hero picture: starts tipped back and a little small, lies flat as it rises.
    if (heroShot) {
      const p = progress(heroShot, 1, 0.3);
      const ease = 1 - Math.pow(1 - p, 3);
      heroShot.style.transform =
        `perspective(1600px) rotateX(${(1 - ease) * 22}deg) scale(${0.9 + ease * 0.1})`;
      heroShot.style.opacity = `${0.4 + ease * 0.6}`;
    }

    // Route: the line draws itself and the plane flies along it.
    if (routeLine && routePlane) {
      // Tied to where the route sits on screen: just starting as it comes up from the bottom,
      // halfway when it is in the middle of the screen, landed as it leaves at the top.
      const r = route.getBoundingClientRect();
      const p = clamp((window.innerHeight - (r.top + r.height / 2)) / window.innerHeight, 0, 1);
      routeLine.style.strokeDashoffset = `${routeLength * (1 - p)}`;
      const point = routeLine.getPointAtLength(routeLength * p);
      const ahead = routeLine.getPointAtLength(Math.min(routeLength, routeLength * p + 1));
      const angle = (Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180) / Math.PI;
      routePlane.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle})`);
      route.classList.toggle("landed", p > 0.98);
    }

    // Feature pictures drift a little slower than the page, for depth.
    featureShots.forEach((img) => {
      const r = img.getBoundingClientRect();
      const centre = r.top + r.height / 2 - window.innerHeight / 2;
      img.style.transform = `translateY(${clamp(centre * -0.08, -40, 40)}px)`;
    });

    ticking = false;
  }

  let ticking = false;
  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(frame);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  frame();
})();
