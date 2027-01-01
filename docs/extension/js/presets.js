(function (global) {
  'use strict';

  // Presets are data used by BOTH the CSS/WAAPI preview (preview.js) and ExtendScript (host.jsx).
  // Categories: slide, bounce, viral, exit, loop (+ user-saved presets in 'saved').
  var builtIn = [
    // Slide
    {
      id: 'slide-up', name: 'Slide Up', category: 'slide', anchor: 'start',
      duration: 0.6, ease: 'easeOut',
      tracks: { posY: [{ t: 0, v: 65 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.4, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'slide-down', name: 'Slide Down', category: 'slide', anchor: 'start',
      duration: 0.6, ease: 'easeOut',
      tracks: { posY: [{ t: 0, v: -65 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.4, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'slide-left', name: 'Slide In Left', category: 'slide', anchor: 'start',
      duration: 0.6, ease: 'easeOut',
      tracks: { posX: [{ t: 0, v: 95 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'slide-right', name: 'Slide In Right', category: 'slide', anchor: 'start',
      duration: 0.6, ease: 'easeOut',
      tracks: { posX: [{ t: 0, v: -95 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'focus-pull', name: 'Focus Pull', category: 'slide', anchor: 'start', duration: 0.7, ease: 'easeOut',
      tracks: { scale: [{ t: 0, v: 118 }, { t: 1, v: 100 }], opacity: [{ t: 0, v: 0 }, { t: 0.6, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'hinge-up', name: 'Hinge Up', category: 'bounce', anchor: 'start', duration: 0.6, ease: 'overshoot',
      tracks: { rotation: [{ t: 0, v: -14 }, { t: 1, v: 0 }], posY: [{ t: 0, v: 60 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'fly-up-out', name: 'Fly Up Out', category: 'exit', anchor: 'end', duration: 0.45, ease: 'easeInOut',
      tracks: { posY: [{ t: 0, v: 0 }, { t: 1, v: -120 }], opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }] }
    },
    {
      id: 'collapse-out', name: 'Collapse Out', category: 'exit', anchor: 'end', duration: 0.35, ease: 'easeInOut',
      tracks: { scale: [{ t: 0, v: 100 }, { t: 0.25, v: 108 }, { t: 1, v: 20 }], opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }] }
    },
    {
      id: 'gentle-sway', name: 'Gentle Sway', category: 'loop', anchor: 'start', duration: 1.8, ease: 'easeInOut',
      tracks: { rotation: [{ t: 0, v: 0 }, { t: 0.25, v: 3 }, { t: 0.75, v: -3 }, { t: 1, v: 0 }] }
    },
    {
      id: 'glide', name: 'Glide', category: 'slide', anchor: 'start',
      duration: 0.75, ease: 'easeInOut',
      tracks: { posX: [{ t: 0, v: -45 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }] }
    },
    {
      id: 'rise', name: 'Rise', category: 'slide', anchor: 'start',
      duration: 0.7, ease: 'easeOut',
      tracks: { posY: [{ t: 0, v: 36 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }] }
    },
    {
      id: 'apple-blur', name: 'Soft Blur', category: 'slide', anchor: 'start',
      duration: 0.55, ease: 'easeOutQuint',
      tracks: { posY: [{ t: 0, v: 26 }, { t: 1, v: 0 }], scale: [{ t: 0, v: 94 }, { t: 1, v: 100 }], opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }] }
    },
    {
      id: 'bullet-train', name: 'Bullet Train', category: 'slide', anchor: 'start',
      duration: 0.45, ease: 'overshoot',
      tracks: { posX: [{ t: 0, v: -220 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'feather-wipe', name: 'Feather Wipe', category: 'slide', anchor: 'start',
      duration: 0.85, ease: 'easeInOut',
      tracks: { posX: [{ t: 0, v: -24 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }] }
    },
    // Bounce / Spring
    {
      id: 'pop-in', name: 'Pop In', category: 'bounce', anchor: 'start',
      duration: 0.5, ease: 'easeOut',
      tracks: { scale: [{ t: 0, v: 35 }, { t: 0.7, v: 110 }, { t: 1, v: 100 }], opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'slam-bounce', name: 'Slam Bounce', category: 'bounce', anchor: 'start',
      duration: 0.55, ease: 'easeOut',
      tracks: { scale: [{ t: 0, v: 165 }, { t: 0.65, v: 94 }, { t: 1, v: 100 }], opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'stomp-slam', name: 'Stomp Slam', category: 'bounce', anchor: 'start',
      duration: 0.38, ease: 'overshoot',
      tracks: { scale: [{ t: 0, v: 185 }, { t: 0.7, v: 95 }, { t: 1, v: 100 }], posY: [{ t: 0, v: -36 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.2, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'squash-pop', name: 'Squash Pop', category: 'bounce', anchor: 'start',
      duration: 0.9, ease: 'elastic',
      tracks: { scale: [{ t: 0, v: 40 }, { t: 0.6, v: 114 }, { t: 0.82, v: 96 }, { t: 1, v: 100 }], posY: [{ t: 0, v: 65 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'hop-in', name: 'Hop In', category: 'bounce', anchor: 'start',
      duration: 0.6, ease: 'easeOut',
      tracks: { posY: [{ t: 0, v: 55 }, { t: 0.65, v: -12 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }] }
    },
    // Viral
    {
      id: 'punch', name: 'Punch', category: 'viral', anchor: 'start',
      duration: 0.4, ease: 'easeOut',
      tracks: { scale: [{ t: 0, v: 75 }, { t: 0.55, v: 114 }, { t: 1, v: 100 }], opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'podcast-pop', name: 'Podcast Pop', category: 'viral', anchor: 'start',
      duration: 0.28, ease: 'easeOutQuint',
      tracks: { scale: [{ t: 0, v: 82 }, { t: 0.65, v: 108 }, { t: 1, v: 100 }], posY: [{ t: 0, v: 42 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.2, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'flicker-flash', name: 'Flicker Flash', category: 'viral', anchor: 'start',
      duration: 0.45, ease: 'linear',
      tracks: { opacity: [{ t: 0, v: 0 }, { t: 0.2, v: 100 }, { t: 0.4, v: 15 }, { t: 0.6, v: 100 }, { t: 0.8, v: 35 }, { t: 1, v: 100 }] }
    },
    {
      id: '3d-tilt', name: '3D Tilt', category: 'viral', anchor: 'start',
      duration: 0.75, ease: 'spring',
      tracks: { scale: [{ t: 0, v: 70 }, { t: 1, v: 100 }], rotation: [{ t: 0, v: -12 }, { t: 0.7, v: 3 }, { t: 1, v: 0 }], posY: [{ t: 0, v: 60 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'tilt-pop', name: 'Tilt Pop', category: 'viral', anchor: 'start',
      duration: 0.5, ease: 'easeOut',
      tracks: { scale: [{ t: 0, v: 60 }, { t: 0.7, v: 106 }, { t: 1, v: 100 }], rotation: [{ t: 0, v: -7 }, { t: 0.7, v: 2 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }] }
    },
    {
      id: 'tilt-pop-right', name: 'Tilt Pop Right', category: 'viral', anchor: 'start',
      duration: 0.5, ease: 'easeOut',
      tracks: { scale: [{ t: 0, v: 60 }, { t: 0.7, v: 106 }, { t: 1, v: 100 }], rotation: [{ t: 0, v: 7 }, { t: 0.7, v: -2 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }] }
    },
    // Exit
    {
      id: 'fade-out', name: 'Fade Out', category: 'exit', anchor: 'end',
      duration: 0.5, ease: 'linear',
      tracks: { opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }] }
    },
    {
      id: 'slide-down-out', name: 'Slide Down Out', category: 'exit', anchor: 'end',
      duration: 0.55, ease: 'easeIn',
      tracks: { posY: [{ t: 0, v: 0 }, { t: 1, v: 60 }], opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }] }
    },
    {
      id: 'scale-out', name: 'Scale Out', category: 'exit', anchor: 'end',
      duration: 0.5, ease: 'easeIn',
      tracks: { scale: [{ t: 0, v: 100 }, { t: 1, v: 65 }], opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }] }
    },
    // Loop / Emphasis
    {
      id: 'heartbeat', name: 'Heartbeat', category: 'loop', anchor: 'loop',
      duration: 0.85, ease: 'easeInOut',
      tracks: { scale: [{ t: 0, v: 100 }, { t: 0.25, v: 112 }, { t: 0.5, v: 100 }, { t: 0.75, v: 108 }, { t: 1, v: 100 }] }
    },
    {
      id: 'float-loop', name: 'Yo-Yo Float', category: 'loop', anchor: 'loop',
      duration: 1.5, ease: 'easeInOut',
      tracks: { posY: [{ t: 0, v: 0 }, { t: 0.5, v: -14 }, { t: 1, v: 0 }] }
    }
  ];

  function copyPreset(source) {
    var result = {}, key;
    for (key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        result[key] = source[key];
      }
    }
    return result;
  }

  global.TextMotionPresets = {
    builtIn: builtIn,
    getAll: function () {
      var result = [], i, user;
      for (i = 0; i < builtIn.length; i++) result.push(copyPreset(builtIn[i]));
      user = global.TextMotionUserPresets;
      if (user && Object.prototype.toString.call(user) === '[object Array]') {
        for (i = 0; i < user.length; i++) {
          if (user[i] && user[i].id && user[i].name) result.push(copyPreset(user[i]));
        }
      }
      return result;
    }
  };
}(window));
