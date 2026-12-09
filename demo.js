// The live demo on the home page: the plane window from the app.
// Pull the shade all the way down and let go (or press Enter) to take off on a 45 second flight:
// 20 seconds, a 5 second layover, 20 more seconds. Hold to give up works too.

(function () {
  const win = document.querySelector(".plane-window");
  if (!win) return;

  const $ = (id) => document.getElementById(id);
  const shade = $("demo-shade");
  const shadeText = $("demo-shade-text");
  const hint = $("demo-hint");
  const taskInput = $("demo-task");
  const clock = $("demo-clock");
  const leg = $("demo-leg");
  const fill = $("demo-fill");
  const plane = $("demo-plane");
  const giveUp = $("demo-give-up");
  const doneTitle = $("demo-done-title");
  const doneText = $("demo-done-text");
  const again = $("demo-again");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Same numbers as the app (PlaneWindowView).
  const RESTING = 0.1;
  const SNAPS_SHUT_FROM = RESTING + (1 - RESTING) * 0.75;
  const SHUT_AT = 0.97;

  // The demo flight, in seconds.
  const LEG = 20;
  const LAYOVER = 5;
  const TOTAL = LEG * 2 + LAYOVER;
  const HOLD = 1.5;

  let state = "boarding";
  let shadeAt = RESTING;

  function setState(next) {
    state = next;
    win.dataset.state = next;
    shade.setAttribute("tabindex", next === "boarding" ? "0" : "-1");
    shade.style.cursor = next === "boarding" ? "" : "default";
  }

  function setShade(value, settle) {
    shadeAt = value;
    shade.classList.toggle("settling", !!settle);
    shade.style.setProperty("--shade", value);
  }

  // ---------- Pulling the shade ----------

  let drag = null;

  shade.addEventListener("pointerdown", (e) => {
    if (state !== "boarding") return;
    win.classList.remove("wiggle");
    drag = { y: e.clientY, start: shadeAt, height: shade.parentElement.clientHeight };
    shade.setPointerCapture(e.pointerId);
    shade.classList.add("dragging");
    setShade(shadeAt, false);
  });

  shade.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const next = Math.min(1, Math.max(RESTING, drag.start + (e.clientY - drag.y) / drag.height));
    setShade(next, false);
    // Pulled all the way shut: take off right away, no need to let go.
    if (next >= SHUT_AT) {
      drag = null;
      shade.classList.remove("dragging");
      if (shade.hasPointerCapture(e.pointerId)) shade.releasePointerCapture(e.pointerId);
      takeOff();
    }
  });

  function letGo() {
    if (!drag) return;
    drag = null;
    shade.classList.remove("dragging");
    if (shadeAt >= SNAPS_SHUT_FROM) {
      takeOff();
    } else {
      setShade(RESTING, true);
    }
  }
  shade.addEventListener("pointerup", letGo);
  shade.addEventListener("pointercancel", letGo);

  shade.addEventListener("keydown", (e) => {
    if (state === "boarding" && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown")) {
      e.preventDefault();
      takeOff();
    }
  });

  // ---------- The flight ----------

  let startedAt = 0;
  let timer = 0;

  function wait(ms) {
    return new Promise((done) => setTimeout(done, reduce ? Math.min(ms, 200) : ms));
  }

  async function takeOff() {
    win.classList.remove("wiggle");
    setState("closing");
    taskInput.blur();
    const task = taskInput.value.trim() || taskInput.placeholder;
    $("demo-flying-task").textContent = task;

    // The shade snaps shut, the flight starts behind it, and a short beat later
    // the shade bounces back up to show the flight.
    shade.classList.remove("settling");
    shade.classList.add("snapping");
    setShade(1, false);
    show(0);
    shadeText.textContent = "Starting flight";
    shadeText.classList.add("on");
    await wait(900);

    shadeText.classList.remove("on");
    setState("flying");
    shade.classList.remove("snapping");
    shade.classList.add("bouncing");
    setShade(RESTING, false);
    setTimeout(() => { shade.classList.remove("bouncing"); onScroll(); }, 700);
    hint.textContent = "You're flying. The real app keeps going in your menu bar.";
    startedAt = performance.now();
    timer = requestAnimationFrame(tick);
  }

  function format(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function show(elapsed) {
    clock.textContent = format(TOTAL - elapsed);
    const onLayover = elapsed >= LEG && elapsed < LEG + LAYOVER;
    if (onLayover) {
      win.dataset.layover = "";
      leg.textContent = "Layover: stretch your legs";
    } else {
      delete win.dataset.layover;
      leg.textContent = elapsed < LEG ? "Leg 1 of 2, then a short layover" : "Leg 2 of 2, last leg";
    }
    const p = Math.min(1, elapsed / TOTAL);
    fill.style.width = `${p * 100}%`;
    plane.style.left = `${p * 100}%`;
  }

  function tick(now) {
    if (state !== "flying") return;
    const elapsed = Math.max(0, (now - startedAt) / 1000);
    show(elapsed);
    if (elapsed >= TOTAL) {
      land(true);
      return;
    }
    timer = requestAnimationFrame(tick);
  }

  function land(arrived) {
    cancelAnimationFrame(timer);
    delete win.dataset.layover;
    if (arrived) {
      doneTitle.textContent = "Welcome to Portland";
      doneText.textContent = `${TOTAL} seconds of focus. Now picture 50 minutes.`;
      setState("landed");
      hint.textContent = "Every landing goes in your logbook.";
    } else {
      doneTitle.textContent = "Flight diverted";
      doneText.textContent = "No problem. Board again whenever you're ready.";
      setState("diverted");
      hint.textContent = "Giving up takes a long press, so it never happens by accident.";
    }
  }

  // ---------- Hold to give up ----------

  let holdStart = 0;
  let holdFrame = 0;
  const holdFill = giveUp.querySelector(".hold-fill");

  function holdTick(now) {
    const p = Math.min(1, (now - holdStart) / (HOLD * 1000));
    holdFill.style.scale = `${p} 1`;
    if (p >= 1) {
      stopHold();
      land(false);
      return;
    }
    holdFrame = requestAnimationFrame(holdTick);
  }

  function startHold(e) {
    if (state !== "flying") return;
    e.preventDefault();
    holdStart = performance.now();
    giveUp.querySelector(".label").textContent = "Keep holding...";
    holdFrame = requestAnimationFrame(holdTick);
  }

  function stopHold() {
    cancelAnimationFrame(holdFrame);
    holdFill.style.scale = "0 1";
    giveUp.querySelector(".label").textContent = "Hold to give up";
  }

  giveUp.addEventListener("pointerdown", startHold);
  giveUp.addEventListener("pointerup", stopHold);
  giveUp.addEventListener("pointerleave", stopHold);
  giveUp.addEventListener("pointercancel", stopHold);
  giveUp.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) startHold(e); });
  giveUp.addEventListener("keyup", stopHold);

  // ---------- Scrolling past the window ----------
  // Scroll down past the window and the shade follows the page down, pixel for pixel, until it is shut.
  // Behind a shut shade the demo resets, so scrolling back up shows a fresh boarding pass to try again.

  let scrollShut = false;

  function stopFlight() {
    cancelAnimationFrame(timer);
    stopHold();
    delete win.dataset.layover;
    setState("boarding");
    hint.textContent = "Try it: pull the shade all the way down and let go.";
  }

  function onScroll() {
    if (drag || state === "closing") return;
    const r = win.getBoundingClientRect();
    // Starts once the middle of the window passes the middle of the screen.
    const past = window.innerHeight / 2 - (r.top + r.height / 2);
    const paneHeight = shade.parentElement.clientHeight;
    if (past > 0) {
      win.classList.remove("wiggle");
      shade.classList.remove("settling", "bouncing", "snapping");
      const value = Math.min(1, RESTING + past / paneHeight);
      setShade(value, false);
      if (value >= 1 && !scrollShut) {
        scrollShut = true;
        if (state !== "boarding") stopFlight();
      }
    } else if (shadeAt !== RESTING) {
      setShade(RESTING, false);
      scrollShut = false;
    } else {
      scrollShut = false;
    }
  }

  let scrollQueued = false;
  window.addEventListener("scroll", () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; onScroll(); });
  }, { passive: true });

  // ---------- Again ----------

  again.addEventListener("click", () => {
    setState("boarding");
    setShade(RESTING, true);
    hint.textContent = "Pull the shade all the way down and let go.";
    shade.focus({ preventScroll: true });
  });

  // Start: a small tug on the shade shows that it moves.
  setState("boarding");
  setShade(RESTING, false);
  win.classList.add("wiggle");
  shade.addEventListener("animationend", () => win.classList.remove("wiggle"));
})();
