// Airborne website motion. Calm, Apple-style: a plane flies one line at the top of the page,
// another crosses the route as you read, and the pictures drift a little for depth. Sections don't fade in: they are just there.
// With "Reduce motion" on (Mac or phone setting), none of this moves and everything just shows.

(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add(reduce ? "no-motion" : "motion");

  // Moves a plane to a point along its line (0 to 1), and draws the line behind it.
  function place(line, plane, length, p) {
    line.style.strokeDashoffset = `${length * (1 - p)}`;
    const at = Math.min(length * p, length - 1); // The angle comes from the next step ahead.
    const point = line.getPointAtLength(length * p);
    const from = line.getPointAtLength(at);
    const ahead = line.getPointAtLength(at + 1);
    const angle = (Math.atan2(ahead.y - from.y, ahead.x - from.x) * 180) / Math.PI;
    plane.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle})`);
  }

  // Top of the page: one flight along the line, then the plane stays where it landed.
  const hero = document.querySelector(".hero-route");
  if (hero) {
    const line = hero.querySelector(".route-line");
    const plane = hero.querySelector(".route-plane");
    const length = line.getTotalLength();
    const duration = 1700;
    line.style.strokeDasharray = `${length}`;
    let flown = 0;
    let last = null;
    const fly = (now) => {
      // Slow frames while the page loads don't make the plane skip ahead.
      if (last !== null) flown += Math.min(now - last, 34);
      last = now;
      const t = reduce ? 1 : Math.min(flown / duration, 1);
      place(line, plane, length, 1 - (1 - t) * (1 - t));
      if (t < 1) requestAnimationFrame(fly);
      else hero.classList.add("landed");
    };
    if (reduce) fly(0);
    else requestAnimationFrame(fly);
  }

  if (reduce) return;

  // Scroll-linked motion, worked out once per frame.
  const route = document.querySelector(".route");
  const routeLine = route && route.querySelector(".route-line");
  const routePlane = route && route.querySelector(".route-plane");
  const routeLength = routeLine ? routeLine.getTotalLength() : 0;
  const featureShots = document.querySelectorAll(".feature .shot img");

  if (routeLine) {
    routeLine.style.strokeDasharray = `${routeLength}`;
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function frame() {
    // Route: the line draws itself and the plane flies along it.
    if (routeLine && routePlane) {
      // Tied to where the route sits on screen: just starting as it comes up from the bottom,
      // halfway when it is in the middle of the screen, landed as it leaves at the top.
      const r = route.getBoundingClientRect();
      const p = clamp((window.innerHeight - (r.top + r.height / 2)) / window.innerHeight, 0, 1);
      place(routeLine, routePlane, routeLength, p);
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
