(function () {
  "use strict";

  var DATA_URL = "data/episodes.json";

  function el(tag, opts) {
    var e = document.createElement(tag);
    if (!opts) return e;
    if (opts.cls) e.className = opts.cls;
    if (opts.text != null) e.textContent = opts.text;
    if (opts.html != null) e.innerHTML = opts.html;
    if (opts.attrs) {
      Object.keys(opts.attrs).forEach(function (k) {
        if (opts.attrs[k] != null) e.setAttribute(k, opts.attrs[k]);
      });
    }
    return e;
  }

  function youTubeId(url) {
    if (!url) return null;
    var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : null;
  }

  function renderAbout(meta) {
    var body = document.getElementById("about-copy-body");
    if (body && meta && meta.about_video_description) {
      body.textContent = meta.about_video_description;
    }
  }

  function fmtLiveMeta(entry) {
    var bits = [];
    if (entry.year != null) bits.push(String(entry.year));
    if (entry.vol) bits.push("Holman Vol. " + entry.vol);
    if (entry.duration) bits.push(entry.duration);
    return bits;
  }

  function renderWideCard(entry, mode) {
    // mode === "live"        — a fully-available video or completed playlist
    // mode === "in-progress" — a serialized work with some parts published
    var youtubeUrl = entry.youtube_url;
    var card = el("a", {
      cls: "card card-live" + (mode === "in-progress" ? " card-in-progress" : ""),
      attrs: {
        href: youtubeUrl || "https://youtube.com/@LutherAloud",
        target: "_blank",
        rel: "noopener noreferrer"
      }
    });

    var thumb = el("div", { cls: "card-live-thumb" });
    var vid = youTubeId(youtubeUrl);
    if (entry.thumbnail) {
      thumb.appendChild(el("img", {
        attrs: {
          src: entry.thumbnail,
          alt: "Cover — " + entry.title,
          loading: "lazy"
        }
      }));
    } else if (vid) {
      thumb.appendChild(el("img", {
        attrs: {
          src: "https://i.ytimg.com/vi/" + vid + "/hqdefault.jpg",
          alt: "Thumbnail — " + entry.title,
          loading: "lazy"
        }
      }));
    } else {
      thumb.appendChild(el("span", { text: "▶ " + entry.title }));
    }
    card.appendChild(thumb);

    var body = el("div", { cls: "card-live-body" });
    body.appendChild(el("h4", { text: entry.title }));
    if (entry.subtitle) body.appendChild(el("p", { cls: "card-live-sub", text: entry.subtitle }));

    var metaBits = fmtLiveMeta(entry);
    if (metaBits.length) {
      body.appendChild(el("p", { cls: "card-live-meta", text: metaBits.join(" · ") }));
    }

    if (mode === "in-progress") {
      var published = Math.max(0, Math.min(entry.parts_published || 0, entry.parts_total || 0));
      var total = Math.max(1, entry.parts_total || 1);
      var pct = Math.round((published / total) * 100);
      var progress = el("div", { cls: "card-progress" });
      var bar = el("div", { cls: "card-progress-bar", attrs: {
        role: "progressbar",
        "aria-valuemin": "0",
        "aria-valuemax": String(total),
        "aria-valuenow": String(published),
        "aria-label": published + " of " + total + " videos published"
      }});
      var fill = el("div", { cls: "card-progress-fill" });
      fill.style.width = pct + "%";
      bar.appendChild(fill);
      progress.appendChild(bar);
      progress.appendChild(el("p", {
        cls: "card-progress-text",
        text: published + " of " + total + " videos published"
      }));
      body.appendChild(progress);
    }

    var isPlaylist = /[?&]list=|\/playlist\?/.test(youtubeUrl || "");
    var btnText = isPlaylist ? "Watch the playlist ↗" : "Watch the video ↗";
    body.appendChild(el("span", { cls: "btn btn-primary", text: btnText }));
    card.appendChild(body);
    return card;
  }

  function renderPlannedLine(entry) {
    var li = el("li", { cls: "planned-item" });
    li.appendChild(el("span", { cls: "planned-title", text: entry.title }));
    if (entry.year != null) {
      li.appendChild(el("span", { cls: "planned-year", text: String(entry.year) }));
    }
    if (entry.detail) {
      li.appendChild(el("span", { cls: "planned-detail", text: entry.detail }));
    }
    return li;
  }

  function renderUpNext(upNext) {
    var wrap = el("div", { cls: "up-next" });
    wrap.appendChild(el("div", { cls: "up-next-eyebrow", text: "Up next" }));
    var card = el("div", { cls: "up-next-card" });
    card.appendChild(el("h3", { cls: "up-next-title", text: upNext.title }));
    if (upNext.subtitle) {
      card.appendChild(el("p", { cls: "up-next-sub", text: upNext.subtitle }));
    }
    if (upNext.note) {
      card.appendChild(el("p", { cls: "up-next-note", text: upNext.note }));
    }
    card.appendChild(el("span", { cls: "up-next-badge", text: "coming soon" }));
    wrap.appendChild(card);
    return wrap;
  }

  function renderPeriod(period) {
    var sec = el("section", {
      cls: "period",
      attrs: { id: period.id, "data-accent-name": period.accent_name || "" }
    });
    if (period.accent) {
      sec.style.setProperty("--period-accent", period.accent);
    }

    var head = el("header", { cls: "period-head" });
    head.appendChild(el("span", { cls: "period-strip", attrs: { "aria-hidden": "true" } }));
    var headRow = el("div", { cls: "period-head-row" });
    headRow.appendChild(el("h3", { cls: "period-name", text: period.name }));
    if (period.accent_name) {
      headRow.appendChild(el("span", { cls: "period-accent-tag", text: period.accent_name }));
    }
    head.appendChild(headRow);
    sec.appendChild(head);

    // Collect planned runs into a single <ul> each; cards sit between.
    var container = el("div", { cls: "period-body" });
    var plannedList = null;

    period.entries.forEach(function (entry) {
      var s = entry.status;
      if (s === "live" || s === "in-progress") {
        plannedList = null;
        container.appendChild(renderWideCard(entry, s === "live" ? "live" : "in-progress"));
      } else {
        if (!plannedList) {
          plannedList = el("ul", { cls: "planned-list" });
          container.appendChild(plannedList);
        }
        plannedList.appendChild(renderPlannedLine(entry));
      }
    });

    sec.appendChild(container);
    return sec;
  }

  function renderRoadmap(data) {
    var root = document.getElementById("roadmap-list");
    if (!root) return;
    root.innerHTML = "";

    if (data.up_next) {
      root.appendChild(renderUpNext(data.up_next));
    }

    var totalLive = 0;
    (data.periods || []).forEach(function (period) {
      root.appendChild(renderPeriod(period));
      period.entries.forEach(function (entry) {
        if (entry.status === "live") {
          totalLive += (entry.parts_total || 1);
        } else if (entry.status === "in-progress") {
          totalLive += Math.max(0, Math.min(entry.parts_published || 0, entry.parts_total || 0));
        }
      });
    });

    var totalsEl = document.getElementById("roadmap-totals");
    if (totalsEl) {
      totalsEl.innerHTML = "<strong>" + totalLive + "</strong> episodes live.";
    }
  }

  function renderError(msg) {
    var root = document.getElementById("roadmap-list");
    if (!root) return;
    root.innerHTML = "";
    root.appendChild(el("div", { cls: "roadmap-error", text: msg }));
  }

  function stampYear() {
    var y = document.getElementById("footer-year");
    if (y) y.textContent = String(new Date().getFullYear());
  }

  function initNavMenu() {
    var nav = document.querySelector(".site-nav");
    var toggle = document.querySelector(".nav-toggle");
    var menu = document.getElementById("nav-menu");
    if (!nav || !toggle || !menu) return;

    var setOpen = function (open) {
      if (open) {
        nav.classList.add("nav-open");
        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "Close menu");
        document.body.classList.add("nav-locked");
      } else {
        nav.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
        document.body.classList.remove("nav-locked");
      }
    };

    toggle.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (e) {
      if (toggle.getAttribute("aria-expanded") === "true" &&
          !nav.contains(e.target)) {
        setOpen(false);
      }
    });

    var mq = window.matchMedia("(min-width: 781px)");
    var onChange = function (ev) { if (ev.matches) setOpen(false); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  function initBackToTop() {
    var btn = document.getElementById("back-to-top");
    if (!btn) return;
    var threshold = 400;
    var ticking = false;
    var update = function () {
      ticking = false;
      if (window.pageYOffset > threshold) btn.classList.add("visible");
      else btn.classList.remove("visible");
    };
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    btn.addEventListener("click", function () {
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      btn.blur();
      btn.classList.remove("visible");
    });

    update();
  }

  function boot() {
    stampYear();
    initNavMenu();
    initBackToTop();
    if (!document.getElementById("roadmap-list")) return;
    fetch(DATA_URL, { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("Failed to load episodes.json (HTTP " + r.status + ")");
        return r.json();
      })
      .then(function (data) {
        renderAbout(data.meta || {});
        renderRoadmap(data);
      })
      .catch(function (err) {
        // eslint-disable-next-line no-console
        console.error(err);
        renderError("Could not load the episodes list.");
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
