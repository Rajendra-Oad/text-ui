"use strict";

function setupStudio() {
  const studio = $("#studio");
  const frame = studio.querySelector("iframe");
  const launch = $("#openStudio");
  const screen = $(".screen");
  const overlay = $("#overlay");
  const caption = $("#caption");
  const play = $("#editPlay");
  const seek = $(".track input");
  const still = $("#still");
  const video = $("#footage");
  const error = $("#mediaError");
  let preview, field, progress, stage;
  let mediaURL, messageTimeout;
  let expanded = false;
  let pendingTitle, returnFocus;
  const narrow = matchMedia("(max-width: 820px)");
  // On phones the photo monitor replaces the duplicate stage above the gallery.
  // Keep the renderer laid out at its normal width for position calculations.
  function fitPanel() {
    const section = stage?.closest(".tm-preview-section");
    if (!section) return;
    section.inert = narrow.matches && expanded;
    section.style.position = section.inert ? "absolute" : "";
    section.style.width = section.inert ? "100%" : "";
    section.style.visibility = section.inert ? "hidden" : "";
  }
  narrow.addEventListener("change", fitPanel);

  let frameLoaded = false;
  function ensureFrameLoaded() {
    if (frameLoaded) return;
    frameLoaded = true;
    if (location.protocol === "file:") {
      const localPanel = document.createElement("script");
      localPanel.src = "./media/local-panel.js";
      document.head.append(localPanel);
    } else if (frame.dataset.src && !frame.getAttribute("src")) {
      frame.src = frame.dataset.src;
    }
  }
  if ("IntersectionObserver" in window) {
    const loader = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        loader.disconnect();
        ensureFrameLoaded();
      }
    }, { rootMargin: "0px", threshold: 0.01 });
    loader.observe(studio);
  } else {
    ensureFrameLoaded();
  }
  document.querySelectorAll('a[href="#try"]').forEach(link => {
    link.addEventListener("click", ensureFrameLoaded);
  });

  function message(text) {
    clearTimeout(messageTimeout);
    error.textContent = text;
    error.hidden = false;
    messageTimeout = setTimeout(() => error.hidden = true, 4200);
  }

  function resizeTitle() {
    if (!stage || !expanded) return;
    const width = stage.clientWidth;
    if (!width) return;
    overlay.style.width = width + "px";
    overlay.style.setProperty("--scale", Math.min(screen.clientWidth, screen.clientHeight * 2.1) / width);
  }
  const resize = new ResizeObserver(resizeTitle);
  resize.observe(screen);

  function syncPlayback() {
    const playing = !preview.getMetrics().isPaused;
    play.setAttribute("aria-pressed", playing);
    play.setAttribute("aria-label", playing ? "Pause animation" : "Play animation");
    if (video.hidden) return;
    if (!expanded || !playing) video.pause();
    else video.play().catch(e => {
      if (e.name !== "AbortError") message("Press play to start the video.");
    });
  }

  function syncTimeline() {
    const percent = progress.style.width || "0%";
    seek.value = parseFloat(percent);
    seek.style.setProperty("--progress", percent);
    if (caption.value !== field.value) caption.value = field.value;
  }

  // Mirror the extension's rendered letters. Its renderer owns every animation clock.
  // Copy the tree only on text/structure changes, then patch just the changed styles.
  const nodes = new WeakMap();
  function mirror(source) {
    const target = source.cloneNode(false);
    nodes.set(source, target);
    for (const child of source.childNodes) target.append(mirror(child));
    return target;
  }

  const updates = new MutationObserver(records => {
    const changed = new Set();
    let rebuild = false;
    for (const record of records) {
      if (record.target === progress) syncTimeline();
      else if (record.target.id === "tm-preview-play") syncPlayback();
      else if (record.type !== "attributes") rebuild = true;
      else changed.add(record.target);
    }
    if (rebuild) {
      overlay.replaceChildren(mirror(stage.querySelector("#tm-preview-clip")));
      syncTimeline();
      return;
    }
    for (const source of changed) {
      const target = nodes.get(source);
      if (target) target.style.cssText = source.style.cssText;
    }
  });

  function connect() {
    if (!expanded) return;
    const doc = frame.contentDocument;
    const clip = doc?.querySelector("#tm-preview-clip");
    if (!clip) return;
    disconnect();
    preview = frame.contentWindow.TM.preview;
    field = doc.querySelector("#tm-preview-text");
    progress = doc.querySelector("#tm-stage-progress-bar");
    stage = doc.querySelector("#tm-stage");
    fitPanel();
    if (pendingTitle) {
      field.value = pendingTitle.text;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      frame.contentWindow.TM.ui.animations.selectById(pendingTitle.preset);
      pendingTitle = null;
    }
    overlay.replaceChildren(mirror(clip));
    updates.observe(clip, { childList: true, characterData: true, subtree: true, attributeFilter: ["style"] });
    updates.observe(progress, { attributeFilter: ["style"] });
    updates.observe(doc.querySelector("#tm-preview-play"), { attributeFilter: ["aria-pressed"] });
    resize.observe(stage);
    field.addEventListener("input", syncTimeline);
    syncTimeline();
    syncPlayback();
    resizeTitle();
  }

  function disconnect() {
    updates.disconnect();
    if (stage) resize.unobserve(stage);
    field?.removeEventListener("input", syncTimeline);
    preview = field = stage = null;
  }

  frame.addEventListener("load", connect);
  function openStudio(source, title = null) {
    ensureFrameLoaded();
    returnFocus = source;
    pendingTitle = title;
    // Switching the same dialog to modal keeps the panel and its selections mounted.
    studio.close();
    studio.showModal();
    expanded = true;
    studio.scrollTop = 0;
    $("#closeStudio").focus({ preventScroll: true });
    connect();
    enter(studio, 12);
  }
  launch.addEventListener("click", () => openStudio(launch));
  $(".player").addEventListener("edit-title", event => openStudio($("#sendToPanel"), event.detail));
  function close() {
    if (!expanded) return;
    expanded = false;
    fitPanel();
    disconnect();
    video.pause();
    overlay.replaceChildren();
    studio.close();
    studio.show();
    returnFocus.focus({ preventScroll: true });
  }
  $("#closeStudio").addEventListener("click", close);
  studio.addEventListener("cancel", event => {
    event.preventDefault();
    close();
  });
  studio.addEventListener("click", event => {
    if (event.target !== studio || !expanded) return;
    const rect = studio.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) close();
  });

  caption.addEventListener("input", () => {
    if (!field) return;
    field.value = caption.value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  $(".placement").addEventListener("click", event => {
    const choice = event.target.closest("button");
    if (!choice) return;
    for (const button of choice.parentElement.children) {
      button.setAttribute("aria-pressed", button === choice);
    }
    overlay.classList.toggle("lower", choice === choice.parentElement.lastElementChild);
    caption.focus({ preventScroll: true });
    caption.select();
  });
  play.addEventListener("click", () => preview?.togglePlay());
  $("#editReplay").addEventListener("click", () => {
    if (!video.hidden) video.currentTime = 0;
    preview?.replay();
  });
  seek.addEventListener("input", () => {
    const ratio = seek.valueAsNumber / 100;
    preview?.seek(ratio);
    if (!video.hidden && Number.isFinite(video.duration)) video.currentTime = video.duration * ratio;
  });

  const filePicker = $("#mediaFile");
  $("#importMedia").addEventListener("click", () => filePicker.click());
  function resetMedia() {
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.hidden = true;
    still.src = "./media/altitude.webp";
    still.classList.remove("custom");
    still.hidden = false;
    if (mediaURL) URL.revokeObjectURL(mediaURL);
    mediaURL = null;
    $("#clipName").textContent = "Altitude.webp";
    $("#resetMedia").hidden = true;
    error.hidden = true;
  }
  $("#resetMedia").addEventListener("click", resetMedia);
  filePicker.addEventListener("change", () => {
    const file = filePicker.files[0];
    if (!file) return;
    filePicker.value = "";
    resetMedia();
    if (!/^(image|video)\//.test(file.type)) {
      message("Choose a photo or video.");
      return;
    }
    const isVideo = file.type.startsWith("video/");
    mediaURL = URL.createObjectURL(file);
    still.hidden = isVideo;
    video.hidden = !isVideo;
    still.classList.add("custom");
    (isVideo ? video : still).src = mediaURL;
    $("#clipName").textContent = file.name;
    $("#resetMedia").hidden = false;
    if (isVideo && preview) syncPlayback();
  });
  for (const media of [still, video]) {
    media.addEventListener("error", () => {
      if (!mediaURL || media.hidden) return;
      resetMedia();
      message("This file couldn’t play here. Try a different photo or video.");
    });
  }
}

if ("requestIdleCallback" in window) {
  requestIdleCallback(setupStudio, { timeout: 1200 });
} else {
  setTimeout(setupStudio, 1);
}
