/* =========================================================
   script.js (FULL REWRITE for this template)
   Goals:
   - Dropdowns (desktop) open/close reliably
   - Offcanvas menu open/close reliably
   - Smooth scrolling with sticky-header offset
   - data-stay-go selects the correct stay slide/tab and then scrolls to #stay
   - Works on real mobile browsers (incl. iOS Safari)
   ========================================================= */

(() => {
  "use strict";

  // -----------------------
  // Small helpers
  // -----------------------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function closestSafe(target, selector) {
    if (!target) return null;
    if (target instanceof Element) return target.closest(selector);
    // Text node etc.
    const el = target.nodeType === 3 ? target.parentElement : target.parentElement;
    return el && el.closest ? el.closest(selector) : null;
  }

  const isTouchLike = (() => {
    try { return window.matchMedia && window.matchMedia("(hover: none)").matches; }
    catch { return "ontouchstart" in window; }
  })();

  function setVH() {
    // Fix 100vh on mobile browsers
    const vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty("--vh", `${vh}px`);
  }
  setVH();
  window.addEventListener("resize", setVH, { passive: true });

  function headerOffset() {
    const header = $("#siteHeader") || $(".site-header");
    return header ? Math.round(header.getBoundingClientRect().height) : 0;
  }

  function afterTwoFrames(fn) {
    requestAnimationFrame(() => requestAnimationFrame(fn));
  }

  function smoothScrollTo(elOrSelector) {
    const el = typeof elOrSelector === "string" ? $(elOrSelector) : elOrSelector;
    if (!el) return;

    const y = el.getBoundingClientRect().top + window.pageYOffset - headerOffset() - 12;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }

  function smoothScrollToHash(hash) {
    if (!hash || !hash.startsWith("#")) return;
    const el = document.querySelector(hash);
    if (!el) return;
    smoothScrollTo(el);
  }

  // -----------------------
  // Header solid on scroll
  // -----------------------
  (function initHeaderSolid() {
    const header = $("#siteHeader") || $(".site-header");
    if (!header) return;
    const TH = 10;
    const tick = () => header.classList.toggle("is-solid", window.scrollY > TH);
    tick();
    window.addEventListener("scroll", tick, { passive: true });
  })();

  // -----------------------
  // Desktop dropdowns
  // -----------------------
  (function initDropdowns() {
    const dropdowns = $$("[data-dropdown]");
    if (!dropdowns.length) return;

    function closeAll(except = null) {
      dropdowns.forEach(dd => {
        if (except && dd === except) return;
        dd.classList.remove("is-open");
        const btn = $(".nav-link-btn", dd);
        if (btn) btn.setAttribute("aria-expanded", "false");
      });
    }

    dropdowns.forEach(dd => {
      const btn = $(".nav-link-btn", dd);
      if (!btn) return;

      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();

        const willOpen = !dd.classList.contains("is-open");
        closeAll(dd);
        dd.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
    });

    document.addEventListener("click", () => closeAll());
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  })();

  // -----------------------
  // Offcanvas menu
  // -----------------------
  const burgerBtn = $("#burgerBtn");
  const offcanvas = $("#offcanvas");
  const overlay = $("#menuOverlay");
  const closeBtn = $("#closeMenuBtn");

  function openMenu() {
    if (!offcanvas || !overlay) return;
    document.body.classList.add("menu-open");
    overlay.hidden = false;
    offcanvas.setAttribute("aria-hidden", "false");
    burgerBtn?.setAttribute("aria-expanded", "true");
    // Don't force focus on touch devices (can disrupt navigation)
    if (!isTouchLike) setTimeout(() => closeBtn?.focus?.(), 60);
  }

  function closeMenu() {
    if (!offcanvas || !overlay) return;
    document.body.classList.remove("menu-open");
    overlay.hidden = true;
    offcanvas.setAttribute("aria-hidden", "true");
    burgerBtn?.setAttribute("aria-expanded", "false");
    if (!isTouchLike) burgerBtn?.focus?.();
  }

  burgerBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    if (document.body.classList.contains("menu-open")) closeMenu();
    else openMenu();
  });

  overlay?.addEventListener("click", closeMenu);
  closeBtn?.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) closeMenu();
  });

  // -----------------------
  // Stay slider (tabs + arrows + swipe) + API: setActive(index)
  // -----------------------
  const stayTrack = $("#stayTrack");
  const staySlides = $$(".stay-slide", document);
  const stayTabs = $$("[data-stay-tab]");
  const stayPrev = $("[data-stay-prev]");
  const stayNext = $("[data-stay-next]");

  let stayIndex = 0;

  function renderStay() {
    if (!staySlides.length) return;

    staySlides.forEach((s, i) => s.classList.toggle("is-active", i === stayIndex));
    stayTabs.forEach((t, i) => {
      const active = i === stayIndex;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
    });

    if (stayTrack) {
      stayTrack.style.transform = `translateX(-${stayIndex * 100}%)`;
    }
  }

  function setActive(i) {
    const n = staySlides.length || stayTabs.length;
    if (!n) return;
    stayIndex = ((i % n) + n) % n;
    renderStay();
  }
  // Expose for other handlers
  window.setActive = setActive;

  stayTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      const i = Number(tab.dataset.stayTab);
      if (!Number.isNaN(i)) setActive(i);
    });
  });

  stayPrev?.addEventListener("click", () => setActive(stayIndex - 1));
  stayNext?.addEventListener("click", () => setActive(stayIndex + 1));

  // swipe on stay viewport
  (function initStaySwipe() {
    const viewport = $(".stay-viewport");
    if (!viewport || !staySlides.length) return;

    let sx = 0, sy = 0, tracking = false;

    viewport.addEventListener("touchstart", (e) => {
      const t = e.touches[0];
      sx = t.clientX; sy = t.clientY;
      tracking = true;
    }, { passive: true });

    viewport.addEventListener("touchmove", (e) => {
      if (!tracking) return;
      const t = e.touches[0];
      const dx = Math.abs(t.clientX - sx);
      const dy = Math.abs(t.clientY - sy);
      // If user is scrolling vertically, stop tracking for swipe
      if (dy > dx && dy > 12) tracking = false;
    }, { passive: true });

    viewport.addEventListener("touchend", (e) => {
      if (!tracking) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      if (Math.abs(dx) > 50) setActive(stayIndex + (dx < 0 ? 1 : -1));
      tracking = false;
    }, { passive: true });
  })();

  renderStay();

  // -----------------------
  // Robust navigation for all anchors
  // (including inside <details> in offcanvas on iOS)
  // -----------------------
  function handleNavActivation(e) {
    const a = closestSafe(e.target, "a");
    if (!a) return;

    const href = a.getAttribute("href") || "";
    const isHash = href.startsWith("#");
    const hasStay = a.dataset && a.dataset.stayGo !== undefined;

    if (!isHash && !hasStay) return;

    // Take full control to be identical across browsers
    e.preventDefault();
    e.stopPropagation();

    // Close dropdowns if any
    $$("[data-dropdown].is-open").forEach(dd => {
      dd.classList.remove("is-open");
      const btn = $(".nav-link-btn", dd);
      btn?.setAttribute("aria-expanded", "false");
    });

    const menuWasOpen = document.body.classList.contains("menu-open");
    if (menuWasOpen) closeMenu();

    // If stay-go: select slide first
    if (hasStay) {
      const idx = Number(a.dataset.stayGo);
      if (!Number.isNaN(idx)) setActive(idx);
    }

    const targetHash = isHash ? href : "#stay";
    const delay = menuWasOpen ? 380 : 0;

    // Important: wait for offcanvas transition/layout, then scroll (iOS reliability)
    setTimeout(() => {
      afterTwoFrames(() => smoothScrollToHash(targetHash));
    }, delay);
  }

  // Use capture + pointerup to catch odd mobile cases
  document.addEventListener("click", handleNavActivation, true);
  document.addEventListener("pointerup", handleNavActivation, true);

  // -----------------------
  // Fix: if page loads with a hash, apply offset scroll
  // -----------------------
  window.addEventListener("load", () => {
    const hash = window.location.hash;
    if (!hash) return;
    // Let browser paint once, then offset-scroll
    setTimeout(() => afterTwoFrames(() => smoothScrollToHash(hash)), 0);
  });

})();
