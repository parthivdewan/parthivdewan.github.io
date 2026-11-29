/* Parthiv Dewan portfolio, v2 mockup. Vanilla JS, no libraries. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Media helpers. Clips carry data-src-*; nothing downloads until it is asked for.
  function loadVideo(video, force) {
    if (video.dataset.loaded) return;
    if (reduce && !force) return;
    video.dataset.loaded = "true";
    var webm = video.getAttribute("data-src-webm");
    var mp4 = video.getAttribute("data-src-mp4");
    if (webm) {
      var s1 = document.createElement("source");
      s1.src = webm;
      s1.type = "video/webm";
      video.appendChild(s1);
    }
    if (mp4) {
      var s2 = document.createElement("source");
      s2.src = mp4;
      s2.type = "video/mp4";
      video.appendChild(s2);
    }
    video.load();
  }

  function playVideo(video) {
    if (reduce) return;
    loadVideo(video);
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
  }

  function pauseVideo(video) {
    try { video.pause(); } catch (e) {}
  }

  // Tiles: hover or keyboard focus plays the muted loop. Reduced motion keeps the poster.
  var tiles = Array.prototype.slice.call(document.querySelectorAll(".tile"));
  tiles.forEach(function (tile) {
    var video = tile.querySelector("video");
    if (!video || reduce) return;
    function on() { playVideo(video); }
    function off() { pauseVideo(video); }
    tile.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse" || e.pointerType === "pen") on();
    });
    tile.addEventListener("pointerleave", off);
    tile.addEventListener("focus", on);
    tile.addEventListener("blur", off);
  });

  // Project sheet. One native dialog; each project is a <template>. Hash is the deep link.
  var sheet = document.querySelector(".sheet");
  var body = sheet ? sheet.querySelector(".sheet-body") : null;
  var closeBtn = sheet ? sheet.querySelector(".sheet-close") : null;
  var root = document.documentElement;
  var savedY = 0;
  var opener = null;
  var current = null;
  var sheetIo = null;

  function sheetIdFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    return id && document.getElementById("sheet-" + id) ? id : null;
  }

  function cleanUrl() {
    history.replaceState(null, "", location.pathname + location.search);
  }

  function watchSheetMedia() {
    var vids = Array.prototype.slice.call(body.querySelectorAll("video"));
    if (reduce) {
      // Poster first. A plain Play button lets a visitor choose; nothing loads until they do.
      vids.forEach(function (v) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sheet-play";
        btn.textContent = "Play film";
        btn.addEventListener("click", function () {
          loadVideo(v, true);
          v.controls = true;
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
          btn.remove();
          v.focus();
        });
        v.setAttribute("tabindex", "-1");
        v.insertAdjacentElement("afterend", btn);
      });
      return;
    }
    if (!("IntersectionObserver" in window)) {
      vids.forEach(playVideo);
      return;
    }
    sheetIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) playVideo(entry.target);
        else pauseVideo(entry.target);
      });
    }, { root: sheet, threshold: 0.25 });
    vids.forEach(function (v) { sheetIo.observe(v); });
  }

  // Finished films: a still and a Play button stand in for YouTube. Nothing loads from
  // YouTube until the visitor clicks; then the privacy enhanced player takes the same box.
  // Delegated on the document, so the same facade works in a sheet, on the home page and on case pages.
  (function () {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest(".yt-facade") : null;
      if (!btn) return;
      var id = btn.getAttribute("data-yt");
      var fig = btn.parentNode;
      var r = btn.getBoundingClientRect();
      var frame = document.createElement("iframe");
      frame.className = "yt-frame";
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
      frame.title = (btn.getAttribute("aria-label") || "Film").replace(/^Play film: /, "");
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.setAttribute("allowfullscreen", "");
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      if (!fig.classList.contains("yt--feature")) {
        frame.style.width = Math.round(r.width) + "px";
        frame.style.height = Math.round(r.height) + "px";
      }
      Array.prototype.forEach.call(document.querySelectorAll("video"), pauseVideo);
      fig.replaceChild(frame, btn);
      frame.focus();
    });
  })();

  // Case pages: clips play muted while in view and pause when they leave.
  // Reduced motion keeps the poster and offers a Play button instead.
  (function () {
    var page = document.querySelector("main.case");
    if (!page) return;
    Array.prototype.forEach.call(page.querySelectorAll("img[width], video[width]"), function (m) {
      m.style.aspectRatio = m.getAttribute("width") + " / " + m.getAttribute("height");
    });
    var vids = Array.prototype.slice.call(page.querySelectorAll("video"));
    if (reduce) {
      vids.forEach(function (v) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sheet-play";
        btn.textContent = "Play film";
        btn.addEventListener("click", function () {
          loadVideo(v, true);
          v.controls = true;
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
          btn.remove();
          v.focus();
        });
        v.setAttribute("tabindex", "-1");
        v.insertAdjacentElement("afterend", btn);
      });
      return;
    }
    if (!("IntersectionObserver" in window)) {
      vids.forEach(playVideo);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) playVideo(entry.target);
        else pauseVideo(entry.target);
      });
    }, { threshold: 0.25 });
    vids.forEach(function (v) { io.observe(v); });
  })();

  function openSheet(id, from) {
    if (!sheet || typeof sheet.showModal !== "function") return false;
    var tpl = document.getElementById("sheet-" + id);
    if (!tpl) return false;
    var wasOpen = sheet.open;
    if (wasOpen) teardown();
    current = id;
    opener = from || document.querySelector('[data-sheet="' + id + '"]');
    if (!sheet.open) savedY = window.pageYOffset;
    body.innerHTML = "";
    body.appendChild(tpl.content.cloneNode(true));
    // Every film and still holds its box from the start, so lazy loads never shift the sheet.
    Array.prototype.forEach.call(body.querySelectorAll("img[width], video[width]"), function (m) {
      m.style.aspectRatio = m.getAttribute("width") + " / " + m.getAttribute("height");
    });
    tiles.forEach(function (t) {
      var v = t.querySelector("video");
      if (v) pauseVideo(v);
    });
    root.classList.add("has-sheet");
    if (!wasOpen) sheet.showModal();
    sheet.scrollTop = 0;
    if (closeBtn) closeBtn.focus({ preventScroll: true });
    watchSheetMedia();
    if (location.hash.slice(1) !== id) history.replaceState(null, "", "#" + id);
    return true;
  }

  function teardown() {
    if (sheetIo) {
      sheetIo.disconnect();
      sheetIo = null;
    }
    Array.prototype.forEach.call(body.querySelectorAll("video"), pauseVideo);
  }

  // Close with a short fade so the page does not snap back. Reduced motion closes at once.
  var closing = false;
  function closeSheet() {
    if (!sheet || !sheet.open || closing) return;
    if (reduce) {
      sheet.close();
      return;
    }
    closing = true;
    sheet.classList.add("is-closing");
    var done = function () {
      sheet.removeEventListener("animationend", done);
      clearTimeout(timer);
      sheet.classList.remove("is-closing");
      closing = false;
      if (sheet.open) sheet.close();
    };
    var timer = setTimeout(done, 300);
    sheet.addEventListener("animationend", done);
  }

  if (sheet) {
    sheet.addEventListener("close", function () {
      teardown();
      body.innerHTML = "";
      root.classList.remove("has-sheet");
      // Back to exactly where the visitor was, with no smooth scroll.
      var prev = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, savedY);
      root.style.scrollBehavior = prev;
      if (sheetIdFromHash()) cleanUrl();
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
      current = null;
    });
    if (closeBtn) closeBtn.addEventListener("click", closeSheet);
    // Escape runs the same animated close.
    sheet.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeSheet();
    });

    // Keep Tab inside the sheet, wrapping at both ends.
    sheet.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var f = Array.prototype.filter.call(
        sheet.querySelectorAll('button, a[href], video[controls], [tabindex]:not([tabindex="-1"])'),
        function (el) { return el.offsetParent !== null || el === closeBtn; }
      );
      if (!f.length) return;
      var first = f[0];
      var last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !sheet.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !sheet.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  // Delegated, so links inside a sheet (ITP to the Hellmann's series) work too.
  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("[data-sheet]") : null;
    if (!el) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    var keep = sheet && sheet.open ? opener : el;
    if (openSheet(el.getAttribute("data-sheet"), keep)) e.preventDefault();
  });

  window.addEventListener("hashchange", function () {
    var id = sheetIdFromHash();
    if (id && id !== current) openSheet(id);
    else if (!id && sheet && sheet.open) closeSheet();
  });

  var initial = sheetIdFromHash();
  if (initial) openSheet(initial);

  // Reveal: blocks fade and lift once as they enter. Reduced motion shows everything at once.
  (function () {
    var items = document.querySelectorAll(".reveal");
    if (reduce || !("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(items, function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    Array.prototype.forEach.call(items, function (el) { io.observe(el); });
  })();

  // Intro: plays by itself in about 3 seconds over the page, then fades away.
  // Any scroll, swipe or key ends it early. Returning visitors and deep links skip it.
  (function () {
    var root = document.querySelector(".intro");
    var d = document.documentElement;

    function markIntroSeen() {
      try { localStorage.setItem("parthiv-intro-seen", "1"); } catch (e) {}
    }

    if (!root) return;
    if (d.classList.contains("intro-skipped")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.classList.add("intro-skipped");
      return;
    }

    var im = root.querySelector(".intro-im");
    var name = root.querySelector(".intro-name");
    var titles = root.querySelector(".intro-titles");
    var stage = root.querySelector(".intro-stage");
    var words = {
      director: root.querySelector('.intro-role-word[data-word="director"]'),
      producer: root.querySelector('.intro-role-word[data-word="producer"]'),
      cofounder: root.querySelector('.intro-role-word[data-word="cofounder"]')
    };

    var END = 3000;
    var OUT = 350;
    var done = false;
    var t0 = null;
    var raf = 0;

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
    function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
    function set(el, o, x, y) {
      if (!el) return;
      el.style.opacity = String(clamp(o, 0, 1));
      el.style.visibility = o > 0.02 ? "visible" : "hidden";
      el.style.transform = "translate3d(" + (x || 0) + "px," + (y || 0) + "px,0)";
    }
    function word(t, a, b) {
      // In over 150ms at a, out over 150ms at b.
      return ease(seg(t, a, a + 150)) * (1 - ease(seg(t, b, b + 150)));
    }

    function render(t) {
      var nameIn = ease(seg(t, 0, 450));
      var helloOut = ease(seg(t, 1050, 1250));
      set(im, 1 - helloOut, 0, 0);
      set(name, nameIn * (1 - helloOut), 24 * (1 - nameIn), 0);

      var onBlack = t >= 1100;
      root.classList.toggle("is-on-black", onBlack);
      root.style.backgroundColor = onBlack ? "#000" : "#FFF";
      if (stage) stage.style.backgroundColor = onBlack ? "#000" : "#FFF";

      var titlesIn = ease(seg(t, 1150, 1300));
      if (titles) titles.style.opacity = String(titlesIn);
      set(words.director, word(t, 1150, 1800), 0, 0);
      set(words.producer, word(t, 1850, 2350), 0, 0);
      set(words.cofounder, word(t, 2400, 99999), 0, 0);
    }

    function finish(hash) {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      markIntroSeen();
      if (hash) {
        var el = document.querySelector(hash);
        var header = document.querySelector(".site-header");
        if (el) {
          var y = el.getBoundingClientRect().top + window.pageYOffset - (hash === "#work" && header ? header.offsetHeight : 0);
          window.scrollTo(0, Math.max(0, y));
        }
      }
      var hadFocus = root.contains(document.activeElement);
      root.classList.add("is-leaving");
      window.setTimeout(function () {
        d.classList.add("intro-skipped");
        if (hadFocus) {
          var first = document.querySelector(".site-header .wordmark");
          if (first) first.focus({ preventScroll: true });
        }
      }, OUT);
      ["wheel", "touchstart", "keydown"].forEach(function (ev) {
        window.removeEventListener(ev, onInteract, true);
      });
    }

    function onInteract(e) {
      if (e.type === "touchstart" && e.target.closest && e.target.closest(".intro-controls")) return;
      finish(null);
    }

    var skipLink = root.querySelector(".intro-skip");
    var viewLink = root.querySelector(".intro-view");
    if (skipLink) skipLink.addEventListener("click", function (e) { e.preventDefault(); finish(null); });
    if (viewLink) viewLink.addEventListener("click", function (e) { e.preventDefault(); finish("#work"); });

    ["wheel", "touchstart", "keydown"].forEach(function (ev) {
      window.addEventListener(ev, onInteract, { capture: true, passive: true });
    });

    function tick(now) {
      if (t0 === null) t0 = now;
      var t = now - t0;
      render(t);
      if (t >= END) { finish(null); return; }
      raf = requestAnimationFrame(tick);
    }
    render(0);
    raf = requestAnimationFrame(tick);
  })();
})();

/* Showreel on home: muted loop (light file) by default; "Play with sound" swaps to the full file.
   Reduced motion: no autoplay, poster only, and the button plays the full reel with sound. */
(function () {
  var v = document.querySelector(".reel-video");
  if (!v) return;
  var btn = document.querySelector(".reel-sound");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var full = false;
  function setLoop() {
    if (v.getAttribute("src")) return;
    v.src = v.getAttribute("data-loop-src");
  }
  if (!reduce) {
    setLoop();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (full) return;
          if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
          else v.pause();
        });
      }, { threshold: 0.25 }).observe(v);
    } else {
      v.autoplay = true;
    }
  }
  btn.addEventListener("click", function () {
    full = true;
    document.querySelectorAll("video").forEach(function (o) { if (o !== v) o.pause(); });
    v.src = v.getAttribute("data-full-src");
    v.muted = false; v.loop = false; v.controls = true;
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    btn.hidden = true;
    v.focus();
  });
})();

// Nav pass, 29 Nov 2026: the phone menu opens from the pill and closes on
// a link, on Escape, or when the screen grows past the phone layout.
(function () {
  var header = document.querySelector(".site-header");
  if (!header) return;
  var btn = header.querySelector(".menu-btn");
  var panel = header.querySelector(".nav-panel");
  if (!btn || !panel) return;
  var root = document.documentElement;
  function set(open) {
    header.classList.toggle("is-open", open);
    root.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    panel.hidden = !open;
    if (open) {
      var first = panel.querySelector("a");
      if (first) first.focus({ preventScroll: true });
    }
  }
  btn.addEventListener("click", function () { set(!header.classList.contains("is-open")); });
  panel.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("a")) set(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && header.classList.contains("is-open")) { set(false); btn.focus(); }
  });
  var mq = window.matchMedia("(min-width: 48em)");
  var onChange = function () { if (mq.matches) set(false); };
  if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
})();
