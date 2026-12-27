"use strict";

const $ = selector => document.querySelector(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const power3Out = [0.22, 1, 0.36, 1];

function enter(element, offset, delay = 0, duration = 0.65) {
  if (!element || reduced.matches || !window.Motion) return;
  Motion.animate(element, {
    opacity: [0, 1],
    transform: ["translateY(" + offset + "px)", "translateY(0)"]
  }, { duration, delay, ease: power3Out });
}

function setupOpening() {
  if (reduced.matches || !window.Motion) return;
  const header = $("header");
  if (header) {
    Motion.animate(header, {
      opacity: [0, 1],
      transform: ["translateX(-50%) translateY(-10px)", "translateX(-50%) translateY(0)"]
    }, { duration: 0.58, ease: power3Out });
  }
  enter($(".hero .eyebrow"), 14, 0.05, 0.6);
  enter($("h1"), 24, 0.12, 0.74);
  enter($(".hero p:not(.eyebrow)"), 16, 0.22, 0.66);
  enter($(".hero .actions"), 14, 0.30, 0.62);
  enter($(".platforms"), 10, 0.38, 0.56);
  const player = $("#preview .player");
  if (player) {
    Motion.animate(player, {
      opacity: [0, 1],
      transform: ["translateY(22px) scale(0.985)", "translateY(0) scale(1)"]
    }, { duration: 0.82, delay: 0.34, ease: power3Out });
  }
}

setupOpening();

function setupPresetMenu(onSelect) {
  const picker = $(".preset-picker");
  const trigger = $("#presetTrigger");
  const menu = $("#presets");
  const options = [...menu.querySelectorAll("button")];

  function toggle(open, restoreFocus = false) {
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", open);
    if (open) {
      menu.querySelector('[aria-checked="true"]').focus({ preventScroll: true });
      enter(menu, -5);
    } else if (restoreFocus) {
      trigger.focus({ preventScroll: true });
    }
  }

  trigger.addEventListener("click", () => toggle(menu.hidden));
  trigger.addEventListener("keydown", event => {
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      toggle(true);
    }
  });
  menu.addEventListener("click", event => {
    const selected = event.target.closest("button");
    if (!selected) return;
    for (const option of options) option.setAttribute("aria-checked", option === selected);
    toggle(false, true);
    onSelect(selected.value);
  });
  menu.addEventListener("keydown", event => {
    const index = options.indexOf(event.target);
    const next = {
      ArrowDown: (index + 1) % options.length,
      ArrowUp: (index - 1 + options.length) % options.length,
      Home: 0,
      End: options.length - 1
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      options[next].focus({ preventScroll: true });
    }
  });
  picker.addEventListener("keydown", event => {
    if (event.key === "Escape" && !menu.hidden) {
      event.stopPropagation();
      toggle(false, true);
    }
  });
  for (const type of ["pointerdown", "focusin"]) {
    document.addEventListener(type, event => {
      if (!menu.hidden && !picker.contains(event.target)) toggle(false);
    });
  }
}

function setupPreview() {
  const player = $(".player");
  let preset = $('#presets [aria-checked="true"]').value;
  const title = $("#title");
  const form = $(".stage form");
  const input = $("form input");
  const play = $("#play");
  const seek = $(".transport input");
  const seekFill = $(".seek-fill");
  const expand = $("#expand");
  const duration = Number(seek.max);
  let text = input.value;
  let plan, units;
  let playerWidth = 0;
  let fitFrame = 0;
  let position = 0;
  let holding = false;
  let playing = false;
  let visible = false;
  let frame, lastTick;
  let resumeAfterEdit = false;

  // Only render the channels used by the five featured character presets.
  // The extension supplies segmentation, easing, keyframes and timing.
  function compose() {
    const effect = TM.registry.getById(preset);
    $("#presetName").textContent = effect.name;
    // Cap the stagger so longer titles still have time to settle and be read.
    const params = { phase: "in-out", duration: .55, outDuration: .32,
      staggerSec: Math.min(.06, .42 / Math.max(1, text.length - 1)), holdDuration: 1 };
    const makePlan = () => TM.evaluator.buildGranularPlan(effect, text, "character", params);
    params.holdDuration += duration - makePlan().totalDuration;
    plan = makePlan();
    holding = false;
    title.setAttribute("aria-label", text);
    const frag = document.createDocumentFragment();
    units = [];
    for (const token of plan.segmentation.tokens) {
      const glyph = document.createElement("span");
      glyph.textContent = token.text;
      glyph.setAttribute("aria-hidden", "true");
      frag.append(glyph);
      if (token.animatable) units.push({ glyph, token });
    }
    title.replaceChildren(frag);
    scheduleFit();
  }

  function applyFit() {
    fitFrame = 0;
    if (title.hidden) return;
    const targetW = playerWidth || player.clientWidth;
    const titleW = title.offsetWidth;
    if (!titleW) return;
    const scale = Math.min(1, targetW * .88 / titleW);
    title.style.transform = "scale(" + scale + ")";
  }

  function scheduleFit() {
    if (!fitFrame) fitFrame = requestAnimationFrame(applyFit);
  }

  function draw(time) {
    position = time;
    seek.value = time;
    if (seekFill) seekFill.style.transform = "scaleX(" + (time / duration) + ")";
    const clock = "0:0" + Math.floor(time);
    if ($("#time").textContent !== clock) $("#time").textContent = clock;
    // Keep the scrubber moving without re-evaluating static letters during the hold.
    const schedules = plan.schedules;
    const inHold = schedules.length > 0 && time >= schedules[schedules.length - 1].endSec &&
      time < schedules[0].outStartSec;
    if (holding && inHold) return;
    holding = inHold;
    units.forEach(({ glyph, token }, index) => {
      const state = TM.evaluator.evaluateUnitAtTime(plan, index, time, token);
      glyph.style.opacity = state.visible ? state.opacity / 100 : 0;
      glyph.style.filter = state.blur ? "blur(" + state.blur * .55 + "px)" : "none";
      glyph.style.transform = "translateY(" + state.posY + "px) scale(" + state.scaleX / 100 + ")";
    });
  }

  function tick(now) {
    const time = (position + (now - lastTick) / 1000) % duration;
    lastTick = now;
    draw(time);
    frame = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    cancelAnimationFrame(frame);
    if (playing && visible && !document.hidden) {
      lastTick = performance.now();
      frame = requestAnimationFrame(tick);
    }
    play.classList.toggle("playing", playing);
    play.setAttribute("aria-label", playing ? "Pause preview" : "Play preview");
  }

  function setPlaying(value) {
    playing = value;
    updatePlayback();
  }

  function replay() {
    draw(0);
    setPlaying(true);
  }

  function loadTitle() {
    compose();
    draw(reduced.matches ? duration / 2 : 0);
    setPlaying(!reduced.matches);
  }

  function edit(open) {
    if (open) resumeAfterEdit = playing;
    form.hidden = !open;
    title.hidden = open;
    $(".tools").hidden = open;
    $(".transport").hidden = open;
    setPlaying(!open && resumeAfterEdit);
    if (open) {
      input.value = text;
      input.select();
      input.focus();
      enter(form, 8);
    } else {
      $("#edit").focus({ preventScroll: true });
      scheduleFit();
    }
  }

  function toggleExpand() {
    const expanded = player.classList.toggle("expanded");
    expand.setAttribute("aria-label", expanded ? "Exit expanded preview" : "Expand preview");
    for (const element of document.querySelectorAll("header, .hero, .split, footer")) element.inert = expanded;
    expand.focus({ preventScroll: true });
  }

  setupPresetMenu(value => {
    preset = value;
    loadTitle();
  });
  $("#sendToPanel").addEventListener("click", () => {
    if (player.classList.contains("expanded")) toggleExpand();
    player.dispatchEvent(new CustomEvent("edit-title", { detail: { text, preset } }));
  });
  play.addEventListener("click", () => {
    if (reduced.matches && !playing && position === duration / 2) replay();
    else setPlaying(!playing);
  });
  $("#replay").addEventListener("click", replay);
  seek.addEventListener("input", () => {
    setPlaying(false);
    draw(seek.valueAsNumber);
  });
  $("#edit").addEventListener("click", () => edit(true));
  form.addEventListener("submit", event => {
    event.preventDefault();
    text = input.value.trim() || text;
    edit(false);
    loadTitle();
  });
  expand.addEventListener("click", toggleExpand);
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || document.querySelector("dialog:modal")) return;
    if (!form.hidden) edit(false);
    else if (player.classList.contains("expanded")) toggleExpand();
  });
  new ResizeObserver(entries => {
    playerWidth = entries[0].contentRect.width;
    scheduleFit();
  }).observe(player);
  document.fonts.ready.then(scheduleFit);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(player);
  document.addEventListener("visibilitychange", updatePlayback);
  reduced.addEventListener("change", loadTitle);
  loadTitle();
}

const dialog = $("#screenshot");
document.querySelectorAll("[data-shot]").forEach(button => {
  button.addEventListener("click", () => {
    const photo = dialog.querySelector("img");
    photo.src = "./media/" + button.dataset.shot + ".webp";
    photo.width = 760;
    photo.height = 1440;
    photo.alt = "Text UI " + button.querySelector("strong").textContent + " settings";
    dialog.showModal();
    enter(photo, 10);
  });
});
dialog.addEventListener("click", event => {
  if (event.target !== dialog.querySelector("img")) dialog.close();
});

// The v1.0.4 release ZIP includes the .bat only. The repository ZIP also has the .command.
const windowsURL = $("[data-download]").href;
const windowsCommand = $("#command").textContent;
function pick(os) {
  const mac = os === "mac";
  document.querySelectorAll("[data-os]").forEach(button => button.setAttribute("aria-pressed", button.dataset.os === os));
  document.querySelectorAll("[data-panel]").forEach(panel => panel.hidden = panel.dataset.panel !== os);
  document.querySelectorAll("[data-download]").forEach(link => {
    link.href = mac ? "https://github.com/Rajendra-Oad/text-ui/archive/refs/heads/main.zip" : windowsURL;
  });
  $("#filename").textContent = mac ? "text-ui-main.zip" : "text-ui.zip";
  $("#shell").textContent = mac ? "Terminal" : "PowerShell";
  $("#command").textContent = mac ? "bash Install-Text-UI.command" : windowsCommand;
  $(".copy span").textContent = "Copy";
}
document.querySelectorAll("[data-os]").forEach(button => {
  button.addEventListener("click", () => {
    pick(button.dataset.os);
    enter($("[data-panel]:not([hidden])"), 5);
  });
});
if (/Mac/.test(navigator.platform)) pick("mac");
document.querySelectorAll("[data-system]").forEach(link => {
  link.addEventListener("click", () => pick(link.dataset.system));
});

const menu = $("#menu");
function showMenu(open) {
  menu.setAttribute("aria-expanded", open);
  $("#navigation").classList.toggle("open", open);
}
menu.addEventListener("click", () => showMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    showMenu(false);
    menu.focus();
  }
});

let copyTimer;
$(".copy").addEventListener("click", async () => {
  const code = $("pre code");
  const status = $(".copy span");
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(code.textContent);
    status.textContent = "Copied";
  } catch {
    const range = new Range();
    range.selectNodeContents(code);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    status.textContent = "Selected for copying";
  }
  copyTimer = setTimeout(() => status.textContent = "Copy", 2000);
});

function setupStarPrompt() {
  const toast = $("#starToast");
  if (!toast) return;
  const closeBtn = toast.querySelector(".toast-close");
  const starLink = toast.querySelector("a");
  let timer;
  let held = false;

  function scheduleHide() {
    clearTimeout(timer);
    if (held || toast.hidden) return;
    timer = setTimeout(hide, 12000);
  }

  function hide() {
    clearTimeout(timer);
    toast.hidden = true;
  }

  function show() {
    const wasHidden = toast.hidden;
    toast.hidden = false;
    if (wasHidden) enter(toast, 12);
    scheduleHide();
  }

  document.querySelectorAll("[data-download]").forEach(link => {
    link.addEventListener("click", show);
  });
  closeBtn.addEventListener("click", hide);
  starLink.addEventListener("click", () => setTimeout(hide, 200));
  for (const type of ["pointerenter", "focusin"]) {
    toast.addEventListener(type, () => {
      held = true;
      clearTimeout(timer);
    });
  }
  for (const type of ["pointerleave", "focusout"]) {
    toast.addEventListener(type, () => {
      held = toast.matches(":hover, :focus-within");
      scheduleHide();
    });
  }
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !toast.hidden && !document.querySelector("dialog:modal")) hide();
  });
}

function setupGitHubStars() {
  const link = $("#navStar");
  const badge = $("#starCount");
  if (!link || !badge) return;
  const cacheKey = "text-ui-stars";
  const ttl = 15 * 60 * 1000;
  let lastFetch = 0;
  let refreshOnReturn = false;

  function render(count) {
    if (!Number.isInteger(count) || count <= 0) {
      badge.hidden = true;
      link.setAttribute("aria-label", "Star Text UI on GitHub");
      return;
    }
    const label = count >= 1000 ? (count / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(count);
    badge.textContent = label;
    badge.hidden = false;
    link.setAttribute("aria-label", "Star Text UI on GitHub (" + count + (count === 1 ? " star)" : " stars)"));
  }

  function readCache() {
    try {
      const raw = JSON.parse(localStorage.getItem(cacheKey) || "null");
      return raw && Number.isInteger(raw.count) && Number.isFinite(raw.ts) ? raw : null;
    } catch {
      return null;
    }
  }

  async function refresh(force = false) {
    const cached = readCache();
    if (!force && cached && Date.now() - cached.ts < ttl) {
      render(cached.count);
      return;
    }
    if (Date.now() - lastFetch < 3000) return;
    lastFetch = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch("https://api.github.com/repos/Rajendra-Oad/text-ui", {
        headers: { Accept: "application/vnd.github+json" },
        signal: controller.signal
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!Number.isInteger(data.stargazers_count)) return;
      render(data.stargazers_count);
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ count: data.stargazers_count, ts: Date.now() }));
      } catch {}
    } catch {
      // Offline, blocked, or rate-limited: leave cached value or clean Star label.
    } finally {
      clearTimeout(timer);
    }
  }

  const cached = readCache();
  if (cached) render(cached.count);
  refresh();

  document.querySelectorAll('#navStar, .star-note a, #starToast a').forEach(el => {
    el.addEventListener("click", () => { refreshOnReturn = true; });
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && refreshOnReturn) {
      refreshOnReturn = false;
      refresh(true);
    }
  });
}

const credits = $("#credits");
if (credits) {
  $("#openCredits").addEventListener("click", () => {
    credits.showModal();
    enter(credits, 8);
  });
  credits.querySelector("button").addEventListener("click", () => credits.close());
  credits.addEventListener("click", event => {
    if (event.target === credits) credits.close();
  });
}

function setupActiveNav() {
  const links = [...document.querySelectorAll('#navigation a[href^="#"]')];
  if (!links.length) return;
  document.querySelectorAll('a[href="#preview"], a[href="#try"], a[href="#install"]').forEach(anchor => {
    anchor.addEventListener("click", event => {
      const id = anchor.getAttribute("href");
      const target = id === "#preview" ? $("#preview .player") : $(id);
      if (!target) return;
      event.preventDefault();
      const behavior = reduced.matches ? "auto" : "smooth";
      if (id === "#preview") {
        const rect = target.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const offset = Math.max(96, Math.round((window.innerHeight - rect.height) * 0.40));
        window.scrollTo({ top: Math.max(0, top - offset), behavior });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: Math.max(0, top), behavior });
      }
      history.replaceState(null, "", id);
    });
  });
  if (!("IntersectionObserver" in window)) return;
  const targets = links.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    const id = "#" + visible.target.id;
    for (const link of links) {
      if (link.getAttribute("href") === id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }, { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.25, 0.6] });
  targets.forEach(t => observer.observe(t));
}

function setupFooterWordmark() {
  const footer = $("#siteFooter");
  const link = $("#footerWordmark");
  if (!footer || !link || reduced.matches) return;

  const text = link.textContent;
  const chars = [];
  link.replaceChildren();
  for (const ch of text) {
    if (ch === " ") {
      const gap = document.createElement("span");
      gap.className = "wm-space";
      gap.setAttribute("aria-hidden", "true");
      link.append(gap);
      continue;
    }
    const span = document.createElement("span");
    span.className = "wm-char";
    span.setAttribute("aria-hidden", "true");
    span.textContent = ch;
    link.append(span);
    chars.push({ el: span, current: 0, target: 0 });
  }
  link.classList.add("is-split");

  let frame = null;
  let centers = [];

  function measureCenters() {
    const fRect = footer.getBoundingClientRect();
    centers = chars.map(item => {
      const cr = item.el.getBoundingClientRect();
      return {
        x: cr.left + cr.width / 2 - fRect.left,
        y: cr.top + cr.height / 2 - fRect.top,
        radius: Math.max(200, fRect.width * 0.22)
      };
    });
  }

  function step() {
    let moving = false;
    chars.forEach((item, index) => {
      item.current += (item.target - item.current) * 0.16;
      if (Math.abs(item.target - item.current) > 0.002) moving = true;
      else item.current = item.target;
      const p = item.current;
      const hue = 294 - (index / Math.max(1, chars.length - 1)) * 38;
      item.el.style.setProperty("--p", p.toFixed(3));
      item.el.style.setProperty("--wght", Math.round(540 + p * 340));
      item.el.style.setProperty("--hue", hue.toFixed(1));
    });
    frame = moving ? requestAnimationFrame(step) : null;
  }

  function kick() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  measureCenters();
  if ("ResizeObserver" in window) new ResizeObserver(measureCenters).observe(footer);
  footer.addEventListener("pointerenter", measureCenters);

  footer.addEventListener("pointermove", event => {
    if (event.pointerType === "touch") return;
    if (!centers.length) measureCenters();
    const rect = footer.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const my = event.clientY - rect.top;
    footer.style.setProperty("--mx", mx + "px");
    footer.style.setProperty("--my", my + "px");
    footer.style.setProperty("--glow", "1");
    for (let i = 0; i < chars.length; i++) {
      const c = centers[i];
      const dist = Math.hypot(mx - c.x, my - c.y);
      const t = Math.max(0, 1 - dist / c.radius);
      chars[i].target = t * t * (3 - 2 * t);
    }
    kick();
  });

  function reset() {
    footer.style.setProperty("--glow", "0");
    for (const item of chars) item.target = 0;
    kick();
  }

  footer.addEventListener("pointerleave", reset);
  link.addEventListener("blur", reset);
  reduced.addEventListener("change", () => {
    if (reduced.matches) reset();
  });
}

function setupScrollReveals() {
  if (reduced.matches || !("IntersectionObserver" in window)) return;
  const groups = [
    ["#try h2", "#try .intro > p", "#try .examples button", "#openStudio", "#try .dock"],
    ["#install .intro", "#install .switch", "#install ol li", "#install details", "#install .star-note"],
    [".footer-top", ".footer-mark", ".footer-bottom"]
  ];
  const targets = [];
  for (const selectors of groups) {
    let step = 0;
    for (const sel of selectors) {
      document.querySelectorAll(sel).forEach(el => {
        el.classList.add("reveal");
        el.style.setProperty("--delay", Math.min(step * 65, 320) + "ms");
        targets.push(el);
        step++;
      });
    }
  }
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      io.unobserve(entry.target);
    }
  }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
  targets.forEach(el => io.observe(el));
}

function whenIdle(fn) {
  if ("requestIdleCallback" in window) requestIdleCallback(fn, { timeout: 1200 });
  else setTimeout(fn, 1);
}

setupPreview();
setupScrollReveals();
setupActiveNav();
whenIdle(() => {
  setupStarPrompt();
  setupGitHubStars();
  setupFooterWordmark();
});
