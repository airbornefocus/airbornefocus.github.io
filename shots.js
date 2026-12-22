// Screenshots: click one and it grows into a large view; closing shrinks it back into its place.
// Uses the browser's View Transitions. Where that isn't supported, the large view just opens.
// Close with Escape, a click anywhere, or the Close button, even while it is still growing.

(function () {
  const pictures = document.querySelectorAll(".shot img");
  if (!pictures.length || !window.HTMLDialogElement) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;

  const dialog = document.createElement("dialog");
  dialog.className = "viewer";
  dialog.setAttribute("aria-label", "Larger picture");
  const large = document.createElement("img");
  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "button quiet";
  closeButton.textContent = "Close";
  dialog.append(large, closeButton);
  document.body.append(dialog);

  let small = null;      // the screenshot on the page that was clicked
  let wantOpen = false;  // what the last click or key asked for
  let running = null;    // the transition on screen, if any
  let ready = false;     // true once that transition's animations exist
  let heading = false;   // where that transition is going: open or closed

  // Shows or hides the large view, with no motion of its own.
  function apply(open) {
    if (open === dialog.open) return;
    small.style.visibility = open ? "hidden" : "";
    if (open) {
      // Keep the page still behind it, without the page jumping where scroll bars take up room.
      document.body.style.paddingRight = `${window.innerWidth - root.clientWidth}px`;
      root.classList.add("viewing");
      dialog.showModal();
    } else {
      dialog.close();
      root.classList.remove("viewing");
      document.body.style.paddingRight = "";
    }
  }

  const animations = () =>
    document.getAnimations().filter((a) => (a.effect?.pseudoElement || "").startsWith("::view-transition"));

  // Asked to turn back mid-way: play the same motion backwards from where it is.
  // (Not Animation.reverse(): right at the start or end that skips to the other side.)
  function turnBack() {
    const list = animations();
    // Already over: start() is about to be called again for the new wish.
    if (!list.length || list.every((a) => a.playState === "finished")) return;
    heading = wantOpen;
    const to = heading;
    list.forEach((a) => { a.playbackRate = -a.playbackRate; });
    Promise.all(list.map((a) => a.finished)).then(() => { if (heading === to) apply(to); }, () => {});
  }

  function show(open) {
    wantOpen = open;
    if (!running) start(open);
    else if (ready && heading !== open) turnBack(); // Not ready: it turns back as soon as it has begun.
  }

  function start(open) {
    if (open === dialog.open) return;
    if (!document.startViewTransition) { apply(open); return; }

    // Both pictures share a name, so the browser moves one into the other.
    // With Reduce Motion there is no shared name: the view only fades.
    const name = reduce.matches ? "" : "shot";
    (open ? small : large).style.viewTransitionName = name;
    ready = false;
    heading = open;
    running = document.startViewTransition(() => {
      (open ? small : large).style.viewTransitionName = "";
      apply(open);
      (open ? large : small).style.viewTransitionName = name;
    });
    running.ready.then(() => {
      ready = true;
      if (wantOpen !== heading) turnBack();
    }, () => {});
    running.finished.finally(() => {
      small.style.viewTransitionName = "";
      large.style.viewTransitionName = "";
      running = null;
      apply(heading);
      if (wantOpen !== heading) start(wantOpen); // Clicked in the very last moment.
    });
  }

  pictures.forEach((picture) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "shot-button";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", `View larger: ${picture.alt}`);
    picture.replaceWith(button);
    button.append(picture);
    button.addEventListener("click", () => {
      // Still shrinking back from a different picture: finish that first.
      if (running && small !== picture) { running.skipTransition(); running.finished.finally(() => open(picture)); return; }
      open(picture);
    });
  });

  function open(picture) {
    if (wantOpen) return;
    small = picture;
    if (large.src !== picture.src) {
      large.src = picture.src;
      large.width = picture.naturalWidth;
      large.height = picture.naturalHeight;
      large.alt = picture.alt;
      large.style.borderRadius = getComputedStyle(picture).borderRadius;
    }
    show(true);
  }

  dialog.addEventListener("click", () => show(false));
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !wantOpen) return;
    e.preventDefault();
    show(false);
  });
  // Any other way the browser asks to close it.
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); show(false); });
})();
