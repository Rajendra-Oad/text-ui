/* UI motion: accordion slide, view/tab entrance. Chromium 88 (CEP 11) safe. */
(function (global) {
  "use strict";
  var DUR = 200;
  var EASE = "cubic-bezier(.2,.8,.2,1)";
  var running = new WeakMap(); // body -> { anim, closing }

  function reduced() {
    return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // Current rendered box of a body, including padding and top border
  function box(el) {
    var s = getComputedStyle(el);
    return {
      height: el.getBoundingClientRect().height + "px",
      paddingTop: s.paddingTop,
      paddingBottom: s.paddingBottom,
      borderTopWidth: s.borderTopWidth,
      opacity: s.opacity,
    };
  }
  var SHUT = { height: "0px", paddingTop: "0px", paddingBottom: "0px", borderTopWidth: "0px", opacity: 0 };

  function stop(el) {
    var r = running.get(el);
    if (!r) return null;
    var now = box(el); // read before cancel so a reversal starts where it is
    running.delete(el);
    r.anim.cancel();
    el.style.overflow = "";
    return now;
  }

  function slide(el, opening, from, done) {
    stop(el);
    var full = box(el);
    el.style.overflow = "hidden";
    var anim = el.animate(
      opening ? [from || SHUT, full] : [from || full, SHUT],
      { duration: DUR, easing: EASE, fill: "forwards" },
    );
    running.set(el, { anim: anim, closing: !opening });
    anim.onfinish = function () {
      running.delete(el);
      el.style.overflow = "";
      if (done) done();
      anim.cancel(); // drop the fill after the final state is applied
    };
  }

  /* <details> groups: own the open attribute so closing can animate */
  function toggleDetails(details) {
    var body = details.querySelector(":scope > .tm-group-body, :scope > .tm-toggle-card-body");
    if (!body) return false;
    var r = running.get(body);
    var opening = !details.open || !!(r && r.closing);
    var from = stop(body);
    details.classList.toggle("is-closing", !opening);
    if (opening) {
      details.open = true;
      slide(body, true, from);
    } else {
      slide(body, false, from, function () {
        details.open = false;
        details.classList.remove("is-closing");
      });
    }
    return true;
  }

  /* Bodies the existing handlers show and hide with the hidden attribute */
  function bodiesFor(target) {
    // Footer action row
    if (target.closest("#tm-footer-toggle")) return [document.getElementById("tm-footer-actions")];
    var hd = target.closest(".tm-collapse-hd");
    if (hd) return hd.nextElementSibling ? [hd.nextElementSibling] : [];
    var card = target.closest(".tm-toggle-card, .tm-cap-timings-sub");
    if (!card) return [];
    var hdRow = target.closest(".tm-toggle-card-hd, .tm-toggle-card-trigger");
    if (!hdRow) return [];
    return Array.prototype.slice.call(card.querySelectorAll(".tm-toggle-card-body, .tm-panel-box"));
  }

  function enter(el) {
    if (!el || reduced()) return;
    el.animate(
      [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
      { duration: 160, easing: EASE },
    );
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var summary = t.closest("summary.tm-group-summary, summary.tm-probe-summary");
    if (summary) {
      if (!reduced() && toggleDetails(summary.parentElement)) e.preventDefault();
      return;
    }

    if (t.closest("#tm-btn-customize")) {
      requestAnimationFrame(function () { enter(document.querySelector(".tm-customize-view")); });
    } else if (t.closest('[id^="tm-cust-tab-"]')) {
      requestAnimationFrame(function () { enter(document.querySelector(".tm-customize-scroll")); });
    } else if (t.closest("#tm-btn-settings, .tm-settings-nav .tm-tab-btn")) {
      requestAnimationFrame(function () { enter(document.getElementById("tm-diag-drawer")); });
    }

    track(bodiesFor(t));
  }, true);

  /* Record what is hidden now; animate whatever the app's handlers change */
  function track(bodies) {
    if (reduced() || !bodies.length) return;
    var before = bodies.map(function (el) {
      var r = running.get(el);
      var from = null;
      if (r && r.closing) {
        from = stop(el);
        el.hidden = true; // restore the logical state before the handler toggles it
      }
      return { el: el, hidden: el.hidden, from: from };
    });

    // Runs after every click/change handler and before the next paint
    requestAnimationFrame(function () {
      before.forEach(function (b) {
        if (b.hidden === b.el.hidden) return;
        if (!b.el.hidden) {
          slide(b.el, true, b.from);
        } else {
          b.el.hidden = false;
          slide(b.el, false, null, function () { b.el.hidden = true; });
        }
      });
    });
  }

  // The preview handle toggles on pointerup or a key press, not on click
  ["pointerup", "keydown"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      if (!e.target || !e.target.closest || !e.target.closest("#tm-stage-resizer")) return;
      var strip = document.getElementById("tm-timeline-strip");
      if (strip) track([strip]);
    }, true);
  });

  global.TM = global.TM || {};
  global.TM.motion = { slide: slide, enter: enter };
})(window);
