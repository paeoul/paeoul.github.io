/* =========================================================================
   DokuSwift – section rail
   One button per section (label = section title). Scroll spy marks the
   section at the top of the form; at the very bottom the last one.
   After a click the clicked section stays marked until the user scrolls
   or types, so the mark never flickers through the sections in between.
   ========================================================================= */
(function (DS) {
  "use strict";

  const TOLERANCE = 24; // px below the top edge that still counts as "at the top"

  let main = null;
  let items = [];
  let targets = [];
  let locked = false;
  let ticking = false;

  function reducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function setActive(index) {
    items.forEach(function (item, i) {
      const on = i === index;
      item.classList.toggle("is-active", on);
      if (on) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
    });
  }

  function activeIndex() {
    if (main.scrollTop + main.clientHeight >= main.scrollHeight - 2) return targets.length - 1;
    const edge = main.getBoundingClientRect().top + TOLERANCE;
    let index = 0;
    targets.forEach(function (section, i) {
      if (section.getBoundingClientRect().top <= edge) index = i;
    });
    return index;
  }

  function update() {
    ticking = false;
    if (!locked) setActive(activeIndex());
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  function release() {
    if (!locked) return;
    locked = false;
    update();
  }

  function onClick(event) {
    const item = event.target.closest(".nav-item");
    if (!item) return;
    const index = items.indexOf(item);
    locked = true;
    setActive(index);
    targets[index].scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }

  function scrollToStart() {
    main.scrollTop = 0;
    locked = false;
    setActive(0);
  }

  function init(options) {
    main = document.getElementById("main");
    const list = document.getElementById("rail-nav");

    options.sections.forEach(function (section, i) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "nav-item";
      item.dataset.target = "s-" + i;
      item.textContent = section.title;
      list.appendChild(item);
      items.push(item);
      targets.push(document.getElementById("s-" + i));
    });

    list.addEventListener("click", onClick);
    main.addEventListener("scroll", onScroll, { passive: true });
    // Any direct user scrolling or typing ends the post-click lock
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (type) {
      main.addEventListener(type, release, { passive: true });
    });
    update();
  }

  DS.nav = { init: init, scrollToStart: scrollToStart };
})((window.DS = window.DS || {}));
