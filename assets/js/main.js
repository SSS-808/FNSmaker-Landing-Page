(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Mobile nav toggle
  var header = document.querySelector(".header");
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  function setNav(open) {
    if (!navToggle || !nav) return;
    navToggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    updateBar();
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      setNav(navToggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setNav(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
        setNav(false);
        navToggle.focus();
      }
    });
    window.matchMedia("(min-width: 1100px)").addEventListener("change", function () {
      setNav(false);
    });
  }

  // Header shadow, back-to-top and mobile bar visibility
  var toTop = document.querySelector(".to-top");
  var mobileBar = document.querySelector(".mobile-bar");
  var lightboxEl = document.querySelector(".lightbox");
  var sheetEl = document.querySelector(".program-sheet");

  function updateBar() {
    if (!mobileBar) return;
    var y = window.scrollY || document.documentElement.scrollTop;
    var menuOpen = !!(nav && nav.classList.contains("is-open"));
    var lbOpen = !!(lightboxEl && lightboxEl.open);
    var sheetOpen = !!(sheetEl && sheetEl.open);
    mobileBar.classList.toggle("is-hidden", menuOpen || lbOpen || sheetOpen || y < 200);
  }

  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (toTop) toTop.classList.toggle("is-visible", y > 600);
    updateBar();
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  // Scrollspy
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a[href^='#']"));
  if (navLinks.length && "IntersectionObserver" in window) {
    var sections = navLinks
      .map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); })
      .filter(Boolean);
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          var active = a.getAttribute("href") === "#" + entry.target.id;
          a.classList.toggle("is-active", active);
          if (active) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(function (s) { spy.observe(s); });
  }

  // Hero carousel
  var hero = document.querySelector(".hero");
  var slides = hero ? Array.prototype.slice.call(hero.querySelectorAll(".slide")) : [];

  if (hero && slides.length) {
    var dotsWrap = hero.querySelector(".dots");
    var prevBtn = hero.querySelector(".slider-prev");
    var nextBtn = hero.querySelector(".slider-next");
    var current = 0;
    var timer = null;
    var dots = [];

    slides.forEach(function (_, i) {
      if (!dotsWrap) return;
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot";
      dot.setAttribute("aria-label", "Go to slide " + (i + 1));
      dot.addEventListener("click", function () { show(i); });
      dotsWrap.appendChild(dot);
      dots.push(dot);
    });

    var show = function (index) {
      current = (index + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        var on = i === current;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", String(!on));
        var img = s.querySelector("img");
        if (on && img) img.loading = "eager";
        Array.prototype.forEach.call(s.querySelectorAll("a, button"), function (el) {
          el.tabIndex = on ? 0 : -1;
        });
      });
      dots.forEach(function (d, i) {
        if (i === current) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
    };

    var stop = function () {
      if (timer) window.clearInterval(timer);
      timer = null;
    };

    var start = function () {
      if (reduceMotion || timer) return;
      timer = window.setInterval(function () { show(current + 1); }, 6000);
    };

    if (prevBtn) prevBtn.addEventListener("click", function () { show(current - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { show(current + 1); });

    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", start);
    hero.addEventListener("focusin", stop);
    hero.addEventListener("focusout", start);

    hero.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(current - 1);
      else if (e.key === "ArrowRight") show(current + 1);
    });

    var touchX = null;
    hero.addEventListener("touchstart", function (e) {
      touchX = e.changedTouches[0].clientX;
    }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    }, { passive: true });

    show(0);
    start();
  }

  // Lightbox (any button[data-lightbox] grouped by its value)
  var dialog = document.querySelector(".lightbox");
  var triggers = Array.prototype.slice.call(document.querySelectorAll("button[data-lightbox]"));

  if (dialog && triggers.length && typeof dialog.showModal === "function") {
    var lbImg = dialog.querySelector(".lb-figure img");
    var lbCap = dialog.querySelector(".lb-figure figcaption");
    var items = [];
    var lbIndex = 0;
    var lastTrigger = null;

    var render = function (index) {
      if (!items.length || !lbImg) return;
      lbIndex = (index + items.length) % items.length;
      var item = items[lbIndex];
      lbImg.src = item.src;
      lbImg.alt = item.alt;
      if (lbCap) lbCap.textContent = item.alt + " (" + (lbIndex + 1) + " / " + items.length + ")";
    };

    var open = function (trigger) {
      var group = trigger.getAttribute("data-lightbox");
      var seen = {};
      items = [];
      triggers.forEach(function (t) {
        var src = t.getAttribute("data-src");
        if (t.getAttribute("data-lightbox") !== group || !src || seen[src]) return;
        seen[src] = true;
        items.push({ src: src, alt: t.getAttribute("data-alt") || "" });
      });
      var start = 0;
      items.forEach(function (it, i) {
        if (it.src === trigger.getAttribute("data-src")) start = i;
      });
      lastTrigger = trigger;
      render(start);
      dialog.showModal();
      updateBar();
    };

    triggers.forEach(function (t) {
      t.addEventListener("click", function () { open(t); });
    });

    var closeBtn = dialog.querySelector(".lb-close");
    var prev = dialog.querySelector(".lb-prev");
    var next = dialog.querySelector(".lb-next");
    if (closeBtn) closeBtn.addEventListener("click", function () { dialog.close(); });
    if (prev) prev.addEventListener("click", function () { render(lbIndex - 1); });
    if (next) next.addEventListener("click", function () { render(lbIndex + 1); });

    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });

    dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") render(lbIndex - 1);
      else if (e.key === "ArrowRight") render(lbIndex + 1);
    });

    dialog.addEventListener("close", function () {
      if (lastTrigger) lastTrigger.focus();
      updateBar();
    });
  }

  // Program details sheet (phones): clones a card's details into one dialog
  var moreBtns = Array.prototype.slice.call(document.querySelectorAll(".program-more"));

  if (sheetEl && moreBtns.length && typeof sheetEl.showModal === "function") {
    var sheetBody = sheetEl.querySelector(".sheet-body");
    var sheetClose = sheetEl.querySelector(".sheet-close");
    var sheetTrigger = null;

    var closeSheet = function () {
      if (!sheetEl.open) return;
      if (history.state && history.state.sheet) history.back();
      else sheetEl.close();
    };

    moreBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var body = btn.closest(".program-body");
        if (!body || !sheetBody) return;
        sheetBody.textContent = "";
        Array.prototype.forEach.call(body.children, function (el) {
          if (el.classList.contains("program-head")) {
            Array.prototype.forEach.call(el.children, function (c) {
              if (c !== btn) sheetBody.appendChild(c.cloneNode(true));
            });
          } else if (!el.classList.contains("btn-row")) {
            sheetBody.appendChild(el.cloneNode(true));
          }
        });
        var title = sheetBody.querySelector("h3");
        if (title) title.id = "sheet-title";
        sheetTrigger = btn;
        sheetEl.showModal();
        sheetEl.scrollTop = 0;
        history.pushState({ sheet: true }, "");
        updateBar();
      });
    });

    if (sheetClose) sheetClose.addEventListener("click", closeSheet);

    sheetEl.addEventListener("click", function (e) {
      if (e.target === sheetEl) closeSheet();
    });

    sheetEl.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeSheet();
    });

    window.addEventListener("popstate", function () {
      if (sheetEl.open) sheetEl.close();
    });

    sheetEl.addEventListener("close", function () {
      if (sheetTrigger) sheetTrigger.focus();
      updateBar();
    });

    window.matchMedia("(min-width: 640px)").addEventListener("change", function (e) {
      if (e.matches) closeSheet();
    });
  }
})();
