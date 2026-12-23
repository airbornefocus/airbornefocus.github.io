// Small page helpers: the phone menu, the FAQ, the Download button, Send it to my Mac and the
// launch signup box.

(function () {
  // ---------- Phone menu ----------
  const nav = document.querySelector(".nav");
  const menuButton = document.querySelector(".menu-button");
  if (nav && menuButton) {
    const setOpen = (open) => {
      nav.classList.toggle("open", open);
      menuButton.setAttribute("aria-expanded", String(open));
    };
    menuButton.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
    // Picking a link, tapping outside or pressing Escape closes it.
    nav.querySelectorAll(".links a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("click", (e) => { if (!nav.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !nav.classList.contains("open")) return;
      setOpen(false);
      menuButton.focus(); // Back to the button, not lost on a hidden link.
    });
  }

  // ---------- FAQ ----------
  // Tells the page how tall each answer is, so it can open smoothly (style.css).
  const answers = document.querySelectorAll(".faq details p");
  const measure = () => answers.forEach((p) => p.parentElement.style.setProperty("--answer", `${p.offsetHeight}px`));
  if (answers.length) {
    measure();
    window.addEventListener("resize", measure);
  }
  // Closing: shrink first ("closing" in style.css), then really close. Clicking again on the way
  // turns it back. Browsers without ::details-content skip this and close at once.
  if (CSS.supports("selector(::details-content)")) {
    const reduced = document.documentElement.classList.contains("no-motion");
    document.querySelectorAll(".faq details").forEach((item) => {
      let timer;
      item.querySelector("summary").addEventListener("click", (e) => {
        if (!item.open) return; // Opening is the browser's own.
        e.preventDefault();
        clearTimeout(timer);
        if (item.classList.toggle("closing")) {
          timer = setTimeout(() => {
            item.open = false;
            item.classList.remove("closing");
          }, reduced ? 180 : 320); // --menu and --panel
        }
      });
    });
  }

  // ---------- Download button ----------
  // The link itself starts the download straight away. This only changes the label for 2 seconds.
  // Clicking again keeps the label up; it doesn't pulse twice.
  const status = document.getElementById("download-status");
  document.querySelectorAll("[data-download]").forEach((link) => {
    let timer;
    link.addEventListener("click", () => {
      clearTimeout(timer);
      link.classList.add("on");
      if (status) status.textContent = "Download started";
      timer = setTimeout(() => {
        link.classList.remove("on");
        if (status) status.textContent = "";
      }, 2000);
    });
  });

  // ---------- Send it to my Mac (phones) ----------
  // Opens the phone's own share menu with the link. Nothing is sent to us. Some browsers inside
  // other apps have no share menu, so there the button copies the link. With neither, the button
  // stays hidden and the address under it is there to type.
  const send = document.getElementById("send-to-mac");
  const sendNote = document.getElementById("send-note");
  if (send && sendNote) {
    const link = { title: "Airborne for Mac", url: "https://airbornefocus.github.io/" };
    let shares = typeof navigator.share === "function";
    const copies = Boolean(navigator.clipboard && navigator.clipboard.writeText);

    const setUp = () => {
      send.hidden = !shares && !copies;
      send.textContent = shares ? "Send it to my Mac" : "Copy the link";
      if (!send.hidden) {
        sendNote.textContent = shares
          ? "Message or email it to yourself, or type this address on your Mac:"
          : "Paste it in a message to yourself, or type this address on your Mac:";
      }
    };
    setUp();

    const copy = async () => {
      try {
        await navigator.clipboard.writeText(link.url);
        sendNote.textContent = "Link copied. Send it to yourself, then open it on your Mac:";
      } catch {
        sendNote.textContent = "That didn't work here. Type this address on your Mac:";
      }
    };

    send.addEventListener("click", async () => {
      if (!shares) return copy();
      try {
        await navigator.share(link);
        sendNote.textContent = "Now open the link on your Mac:";
      } catch (error) {
        // They closed the share menu, or tapped twice while it was open.
        if (error.name === "AbortError" || error.name === "InvalidStateError") return;
        // This browser says it can share but can't. Copy from now on.
        shares = false;
        setUp();
        if (copies) copy(); else sendNote.textContent = "That didn't work here. Type this address on your Mac:";
      }
    });
  }

  // ---------- Launch signup ----------
  // data-endpoint is the form service address (for example https://formspree.io/f/xxxxxx).
  // Until it is filled in, the box explains that signups aren't open yet.
  const form = document.getElementById("notify");
  const note = document.getElementById("notify-note");
  if (form && note) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const endpoint = form.dataset.endpoint;
      const button = form.querySelector("button");
      if (!endpoint) {
        note.textContent = "Signups aren't open yet. This is a draft of the site.";
        return;
      }
      button.disabled = true;
      note.textContent = "Sending...";
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(String(response.status));
        form.reset();
        form.classList.add("done");
        note.textContent = "You're on the list. We'll email you once, when Airborne launches.";
      } catch {
        note.textContent = "That didn't go through. Please try again in a moment.";
      } finally {
        button.disabled = false;
      }
    });
  }

  // "Get notified at launch" buttons jump to the signup box and put the cursor in it.
  document.querySelectorAll("[data-focus-notify]").forEach((link) => {
    link.addEventListener("click", (e) => {
      const input = document.getElementById("notify-email");
      if (!input) return;
      e.preventDefault();
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => input.focus({ preventScroll: true }), 500);
    });
  });
})();
