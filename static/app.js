// Small progressive enhancements; the pages work without JS.
(function () {
  // Night mode toggle (initial theme is set in <head> to avoid a flash), remembered on this device
  var themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var root = document.documentElement;
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("theme", next);
    });
  }

  // Language switch: remember the choice so the site opens in it next time
  var langLink = document.getElementById("lang-switch");
  if (langLink) {
    langLink.addEventListener("click", function () {
      localStorage.setItem("lang", langLink.getAttribute("data-lang"));
    });
  }

  // Collapsible table sections (wind / waves / weather), remembered on this device
  document.querySelectorAll("tbody.sec").forEach(function (tb) {
    var key = "secClosed" + tb.getAttribute("data-sec");
    var head = tb.querySelector(".sec-head");
    var btn = tb.querySelector(".sec-toggle");
    function set(closed) {
      tb.classList.toggle("collapsed", closed);
      if (btn) btn.setAttribute("aria-expanded", closed ? "false" : "true");
    }
    set(localStorage.getItem(key) === "1");
    if (head) head.addEventListener("click", function () {
      var closed = !tb.classList.contains("collapsed");
      set(closed);
      localStorage.setItem(key, closed ? "1" : "0");
    });
  });

  // INFO buttons: provider's update times per model (owner, 2026-12-16). One floating popup for the page,
  // positioned under the button (the label cells clip overflow, so it cannot live inside them).
  var infoPop = null, infoFor = null;
  function closeInfo() { if (infoPop) infoPop.hidden = true; infoFor = null; }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".info-btn");
    if (!btn) { if (infoPop && !(e.target.closest && e.target.closest(".info-pop"))) closeInfo(); return; }
    e.stopPropagation(); e.preventDefault();
    if (infoFor === btn) { closeInfo(); return; }
    var groups; try { groups = JSON.parse(btn.getAttribute("data-info")); } catch (err) { return; }
    if (!infoPop) { infoPop = document.createElement("div"); infoPop.className = "info-pop"; document.body.appendChild(infoPop); }
    var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
    var html = groups.map(function (g) {
      return '<div class="ip-g"><div class="ip-t">' + esc(g.title) + "</div>" + g.lines.map(function (l) {
        return '<div class="ip-l"><span>' + esc(l[0]) + "</span><b dir=\"ltr\">" + esc(l[1]) + "</b></div>";
      }).join("") + "</div>";
    }).join("");
    if (html.indexOf("≈") >= 0) html += '<div class="ip-note">' + esc(document.documentElement.getAttribute("data-est-note") || "") + "</div>";
    infoPop.innerHTML = html; infoPop.hidden = false; infoFor = btn;
    var r = btn.getBoundingClientRect(), w = infoPop.offsetWidth, vw = document.documentElement.clientWidth;
    var left = document.documentElement.dir === "rtl" ? r.right - w : r.left;
    left = Math.max(8, Math.min(left, vw - w - 8));
    infoPop.style.left = (left + window.scrollX) + "px";
    infoPop.style.top = (r.bottom + window.scrollY + 6) + "px";
  }, true);
  window.addEventListener("resize", closeInfo);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeInfo(); });

  // "More models" button, remembered on this device
  var box = document.getElementById("toggle-extra");
  if (box) {
    var setExtra = function (on) {
      document.body.classList.toggle("show-extra", on);
      box.setAttribute("aria-pressed", on ? "true" : "false");
      box.classList.toggle("on", on);
      var plus = box.querySelector(".mb-plus");
      if (plus) plus.textContent = on ? "－" : "＋";   // − / +
      var txt = box.querySelector(".mb-txt");   // "More models" <-> "Fewer models" (owner, 2026-12-16)
      if (txt) txt.textContent = on ? txt.getAttribute("data-less") : txt.getAttribute("data-more");
    };
    setExtra(localStorage.getItem("showExtra") === "1");
    box.addEventListener("click", function () {
      var on = !document.body.classList.contains("show-extra");
      setExtra(on);
      localStorage.setItem("showExtra", on ? "1" : "0");
    });
  }

  // Legend: collapsed on phones (opens on tap), always open on wider screens
  var legend = document.getElementById("legend");
  if (legend && window.matchMedia("(max-width: 760px)").matches) legend.removeAttribute("open");

  // Live graphs open/closed, remembered on this device
  var graphs = document.getElementById("live-graphs");
  if (graphs) {
    if (localStorage.getItem("liveGraphs") === "0") graphs.removeAttribute("open");
    graphs.addEventListener("toggle", function () {
      localStorage.setItem("liveGraphs", graphs.open ? "1" : "0");
    });
  }

  // Scroll the table so the current time column is near the left edge
  var wrap = document.getElementById("table-wrap");
  // first VISIBLE "now" header (hidden blocks, e.g. the all-models blend, report position 0)
  var now = wrap && Array.prototype.find.call(wrap.querySelectorAll("th.hd.now"), function (el) {
    return el.offsetParent !== null;
  });
  if (wrap && now) {
    // works for both directions: distance of the "now" column from the start edge, past the label column
    var lbl = wrap.querySelector("th.lbl");
    var lw = (lbl ? lbl.offsetWidth : 0) + 40;
    var wr = wrap.getBoundingClientRect(), nr = now.getBoundingClientRect();
    var rtl = getComputedStyle(wrap).direction === "rtl";
    var d = rtl ? (wr.right - lw) - nr.right : nr.left - (wr.left + lw);
    if (d > 0) wrap.scrollBy({ left: rtl ? -d : d });
  }

  // Drag the forecast sideways with the mouse (like Windguru; the scroll bar is hidden). Touch scrolls natively.
  if (wrap) {
    var drag = null, moved = false;
    wrap.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { x: e.clientX, left: wrap.scrollLeft };
      moved = false;
    });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) < 4) return;   // small jitter = a normal click
      if (!moved) { moved = true; wrap.classList.add("dragging"); }
      wrap.scrollLeft = drag.left - dx;         // content follows the pointer (works in RTL too)
      e.preventDefault();
    });
    window.addEventListener("pointerup", function () {
      if (!drag) return;
      drag = null;
      wrap.classList.remove("dragging");
    });
    // a drag must not also count as a click (e.g. on a section title)
    wrap.addEventListener("click", function (e) {
      if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; }
    }, true);
  }

  // Tap / click a wind-direction row: its arrows switch to compass letters (W, NNW, ...) and back (owner, 2026-12-07)
  document.addEventListener("click", function (e) {
    var td = e.target.closest && e.target.closest("tr.row-dir td");
    if (!td) return;
    td.parentNode.classList.toggle("dir-txt");
  });

  // Keep an open page fresh (live stations): reload every 10 min while visible,
  // and right away when the tab comes back after being hidden for a while.
  var loadedAt = Date.now(), FRESH_MS = 10 * 60 * 1000;
  setInterval(function () {
    if (document.visibilityState === "visible" && Date.now() - loadedAt > FRESH_MS) location.reload();
  }, 60 * 1000);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && Date.now() - loadedAt > FRESH_MS) location.reload();
  });

  // Official Windguru live-station widgets (same embed code Windguru gives to site owners)
  function loadWidget(el) {
    if (el.getAttribute("data-loaded")) return;
    el.setAttribute("data-loaded", "1");
    var id = el.getAttribute("data-wg-station");
    var box = el.closest(".widgets") || el.parentNode;
    var w = Math.min(1000, (box.clientWidth || 600) - 4);
    var arg = ["spot=" + id, "uid=" + el.id, "direct=1", "wj=knots", "tj=c", "avg_min=5",
               "w=" + w, "gsize=300", "msize=340", "m=3", "show=n,g,c"];
    var s = document.createElement("script");
    s.src = "https://www.windguru.cz/js/wglive.php?" + arg.join("&");
    el.parentNode.insertBefore(s, el);
  }

  // Tabs: one station graph at a time, loaded on first view, last choice remembered
  function showTab(id) {
    document.querySelectorAll(".wg-tab").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-tab") === id);
    });
    document.querySelectorAll(".widgets.tabbed .widget").forEach(function (p) {
      var on = p.getAttribute("data-panel") === id;
      p.classList.toggle("on", on);
      if (on) { var sc = p.querySelector("script[data-wg-station]"); if (sc) loadWidget(sc); }
    });
    localStorage.setItem("liveTab", id);
  }

  // Our own station chart: re-rendered in the browser so the time axis can be zoomed (wheel / pinch) and panned
  // (drag), like Windguru — zooming spreads the hours, the knots axis stays fixed, text stays crisp. Zoom out
  // shows the whole stored history. Double-click resets to the last 24 h.
  var WINDPATH = "M-0.9 8.5 L0.9 8.5 L0.9 -1.4 L4.8 -0.6 L0 -8.2 L-4.8 -0.6 L-0.9 -1.4 Z";
  function escXml(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function f1(n) { return (Math.round(n * 10) / 10).toString(); }

  function setupOwnChart(wrap) {
    var svg = wrap.querySelector(".oc-svg"), jsonEl = wrap.querySelector(".oc-json");
    if (!svg || !jsonEl || wrap.dataset.ready) return;
    var d;
    try { d = JSON.parse(jsonEl.textContent); } catch (e) { return; }
    wrap.dataset.ready = "1";
    var P = d.plot, W = d.w, H = d.h, ymax = d.ymax, MINSPAN = 3600;
    // phone variant opens a bit zoomed out (last 48 h, more in one look); desktop keeps the last 24 h.
    // (Not the whole stored history: with history kept that would be weeks.)
    var isPhone = wrap.classList.contains("phone");
    var v0 = isPhone ? Math.max(d.start, d.now - 48 * 3600) : d.view0, v1 = d.view1;   // visible window (epoch secs)
    // knots scale follows the samples on screen, so after a stormy day the chart scales back down (owner, 2026-12-10)
    function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
    function windColor(v) {
      var sc = d.scale; if (!sc || !sc.length) return "#ffffff";
      if (v <= sc[0][0]) return sc[0][1];
      for (var i = 1; i < sc.length; i++) {
        if (v <= sc[i][0]) {
          var fr = (v - sc[i - 1][0]) / (sc[i][0] - sc[i - 1][0]), a = hex(sc[i - 1][1]), b = hex(sc[i][1]);
          return "#" + a.map(function (x, k) { var n = Math.round(x + (b[k] - x) * fr); return (n < 16 ? "0" : "") + n.toString(16); }).join("");
        }
      }
      return sc[sc.length - 1][1];
    }
    function updateScale() {
      var m = 0, pad = (v1 - v0) * 0.02;
      d.samples.forEach(function (p) { if (p.t >= v0 - pad && p.t <= v1 + pad) { var v = p.g != null ? p.g : p.w; if (v > m) m = v; } });
      ymax = Math.max(15, (Math.floor(m / 5) + 1) * 5);
      if (!d.scale) return;
      var st = [];
      for (var v = ymax; v >= 0; v--) st.push({ off: Math.round((ymax - v) / ymax * 1000) / 10, c: windColor(v) });
      d.grad = st;
    }
    var f = (P.r - P.l) / 922;                      // panel / label layout scale: exactly 1 on the desktop chart
    function X(t) { return P.l + (t - v0) / (v1 - v0) * (P.r - P.l); }
    function Yv(v) { if (v > ymax) v = ymax; return P.b - v / ymax * (P.b - P.t); }
    function smooth(pts) {
      if (!pts.length) return "";
      if (pts.length < 3) return "M" + pts.map(function (p) { return f1(p[0]) + "," + f1(p[1]); }).join(" L");
      var a = ["M" + f1(pts[0][0]) + "," + f1(pts[0][1])];
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i > 0 ? i - 1 : 0], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
        var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
        var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
        a.push("C" + f1(c1x) + "," + f1(c1y) + " " + f1(c2x) + "," + f1(c2y) + " " + f1(p2[0]) + "," + f1(p2[1]));
      }
      return a.join(" ");
    }
    function render() {
      updateScale();
      // unique gradient id per chart variant (desktop + phone versions both live on the page)
      var g = d.grad_id + (wrap.classList.contains("phone") ? "-phone" : "-desk"), s = [], i;
      s.push('<defs><linearGradient id="' + g + '" x1="0" y1="' + P.t + '" x2="0" y2="' + P.b + '" gradientUnits="userSpaceOnUse">');
      d.grad.forEach(function (st) { s.push('<stop offset="' + st.off + '%" stop-color="' + st.c + '"/>'); });
      s.push("</linearGradient></defs>");
      s.push('<text x="' + P.l + '" y="' + d.title_y + '" class="oc-title">' + escXml(d.station) + "</text>");
      s.push('<text x="' + (W - 2) + '" y="' + d.title_y + '" class="oc-time">' + escXml(d.last.time) + (d.last.age_min > 90 ? " (old)" : "") + "</text>");
      d.hours.forEach(function (h) {
        if (!h.night) return;
        var x0 = X(Math.max(h.t, v0)), x1 = X(Math.min(h.t + 3600, v1));
        if (x1 <= P.l || x0 >= P.r) return; x0 = Math.max(x0, P.l); x1 = Math.min(x1, P.r);
        s.push('<rect x="' + f1(x0) + '" y="' + P.t + '" width="' + f1(x1 - x0) + '" height="' + (P.b - P.t) + '" class="oc-night"/>');
      });
      for (var v = 0; v <= ymax; v += 5) { var yy = Yv(v); s.push('<line x1="' + P.l + '" x2="' + P.r + '" y1="' + f1(yy) + '" y2="' + f1(yy) + '" class="oc-grid"/>'); }
      var daylabels = [];
      // when zoomed out, label only every k-th hour so the numbers never collide (desktop 24 h: k = 1)
      var pxPerHour = (P.r - P.l) * 3600 / (v1 - v0), k = Math.max(1, Math.ceil(26 / pxPerHour));
      d.hours.forEach(function (h) {
        var x = X(h.t); if (x < P.l - 1 || x > P.r + 1) return;
        s.push('<line x1="' + f1(x) + '" x2="' + f1(x) + '" y1="' + P.t + '" y2="' + P.b + '" class="' + (h.day ? "oc-day" : "oc-tick") + '"/>');
        if (h.day) daylabels.push({ x: x, date: h.date });
        else if (Math.round(h.t / 3600) % k === 0) s.push('<text x="' + f1(x) + '" y="' + d.hour_y + '" class="oc-hour">' + escXml(h.label) + "</text>");
      });
      // day labels last, over a white pill so they never collide with the hour numbers next to them
      daylabels.forEach(function (dl) {
        var w = dl.date.length * 6.4 + 8;
        s.push('<rect x="' + f1(dl.x + 2) + '" y="' + (d.hour_y - 11) + '" width="' + f1(w) + '" height="14" class="oc-pill"/>');
        s.push('<text x="' + f1(dl.x + 6) + '" y="' + d.hour_y + '" class="oc-date" text-anchor="start">' + escXml(dl.date) + "</text>");
      });
      var marginT = (v1 - v0) * 0.05, wpts = [], gpts = [];
      d.samples.forEach(function (p) {
        if (p.t < v0 - marginT || p.t > v1 + marginT) return;
        wpts.push([X(p.t), Yv(p.w)]); if (p.g != null) gpts.push([X(p.t), Yv(p.g)]);
      });
      if (wpts.length > 1) {
        var wd = smooth(wpts), areaD = wd + " L" + f1(wpts[wpts.length - 1][0]) + "," + P.b + " L" + f1(wpts[0][0]) + "," + P.b + " Z";
        if (gpts.length > 1) { var gd = smooth(gpts); s.push('<path d="' + gd + " L" + f1(gpts[gpts.length - 1][0]) + "," + P.b + " L" + f1(gpts[0][0]) + "," + P.b + ' Z" fill="url(#' + g + ')" class="oc-garea"/>'); }
        s.push('<path d="' + areaD + '" fill="url(#' + g + ')" class="oc-area"/>');
        if (gpts.length > 1) s.push('<path d="' + smooth(gpts) + '" class="oc-gust"/>');
        s.push('<path d="' + wd + '" class="oc-wind"/>');
      }
      // value labels spaced by pixels, from the samples: more numbers appear as you zoom in (like Windguru)
      var lblx = -1e9;
      d.samples.forEach(function (p) {
        var x = X(p.t); if (x < P.l || x > P.r) return; if (x - lblx < 28) return; lblx = x;
        s.push('<text x="' + f1(x) + '" y="' + f1(Yv(p.w) + 16) + '" class="oc-va">' + Math.round(p.w) + "</text>");
        if (p.g != null) s.push('<text x="' + f1(x) + '" y="' + f1(Yv(p.g) - 5) + '" class="oc-vg">' + Math.round(p.g) + "</text>");
      });
      var lastx = -1e9;
      d.samples.forEach(function (p) {
        if (p.d == null) return; var x = X(p.t); if (x < P.l || x > P.r) return; if (x - lastx < 22) return; lastx = x;
        s.push('<g transform="translate(' + f1(x) + " " + f1(Yv(p.w)) + ") rotate(" + Math.round((p.d + 180) % 360) + ') scale(0.8)"><path d="' + WINDPATH + '" class="oc-arrow"/></g>');
      });
      s.push('<rect x="' + (P.r + 4) + '" y="' + P.t + '" width="7" height="' + (P.b - P.t) + '" fill="url(#' + g + ')"/>');
      for (i = 0; i <= ymax; i += 5) s.push('<text x="' + (P.r + 15) + '" y="' + f1(Yv(i) + 4) + '" class="oc-ylab">' + i + "</text>");
      var pmid = (P.t + P.b) / 2, smid = (d.strip_t + d.strip_b) / 2;
      s.push('<text x="' + (W - 2) + '" y="' + pmid + '" class="oc-axis" transform="rotate(-90 ' + (W - 2) + " " + pmid + ')">Beaufort / knots</text>');
      s.push('<text x="' + (W - 2) + '" y="' + smid + '" class="oc-axis2" transform="rotate(-90 ' + (W - 2) + " " + smid + ')">Gust %</text>');
      d.hours.forEach(function (h) {
        if (h.sv == null) return;
        var x0 = X(Math.max(h.t, v0)), x1 = X(Math.min(h.t + 3600, v1));
        if (x1 <= P.l || x0 >= P.r) return; x0 = Math.max(x0, P.l); x1 = Math.min(x1, P.r);
        s.push('<rect x="' + f1(x0) + '" y="' + d.strip_t + '" width="' + f1(x1 - x0) + '" height="' + (d.strip_b - d.strip_t) + '" fill="' + h.sc + '" class="oc-cell"/>');
        if (x1 - x0 > 14) s.push('<text x="' + f1((x0 + x1) / 2) + '" y="' + ((d.strip_t + d.strip_b) / 2 + 4) + '" class="oc-cellv">' + h.sv + "</text>");
      });
      var L = d.last, pm = (d.panel_t + d.panel_b) / 2, ph = d.panel_b - d.panel_t;
      // panel cells scale with the plot width (f is exactly 1 on the desktop chart)
      function prect(x, w, fill) { s.push('<rect x="' + f1(P.l + x * f) + '" y="' + d.panel_t + '" width="' + f1(w * f) + '" height="' + ph + '" fill="' + (fill || L.bg) + '"/>'); }
      prect(0, 400, L.bg); prect(400, 150, L.gbg || L.bg); prect(550, 135, L.mbg || L.bg); prect(685, 140, "#ffd8a8");
      s.push('<rect x="' + f1(P.l + 825 * f) + '" y="' + d.panel_t + '" width="' + f1(W - P.l - 825 * f) + '" height="' + ph + '" fill="' + L.bg + '"/>');
      if (L.rot != null) s.push('<g transform="translate(' + f1(P.l + (f < 0.9 ? 11 : 36 * f)) + " " + pm + ") rotate(" + Math.round(L.rot) + ') scale(' + f1(f < 0.9 ? 1.2 : 2.4 * f) + ')"><path d="' + WINDPATH + '" class="oc-parrow"/></g>');
      s.push('<text x="' + f1(P.l + (f < 0.9 ? 56 : 98 * f)) + '" y="' + (pm + 6) + '" class="oc-pval" text-anchor="start">' + escXml((L.compass || "") + " " + (L.dir != null ? Math.round(L.dir) + "°" : "")) + "</text>");
      s.push('<text x="' + f1(P.l + 300 * f) + '" y="' + (pm + 6) + '" class="oc-pbig">' + (L.wind != null ? Math.round(L.wind) : "–") + " knots</text>");
      s.push('<text x="' + f1(P.l + 475 * f) + '" y="' + (pm + 6) + '" class="oc-pval">max: ' + (L.gust != null ? f1(L.gust) : "–") + "</text>");
      s.push('<text x="' + f1(P.l + 617 * f) + '" y="' + (pm + 6) + '" class="oc-pval">min: ' + (L.min != null ? Math.round(L.min) : "–") + "</text>");
      s.push('<text x="' + f1(P.l + 755 * f) + '" y="' + (pm + 6) + '" class="oc-pval">' + (L.temp != null ? f1(L.temp) + " °C" : "–") + "</text>");
      s.push('<text x="' + f1(P.l + 900 * f) + '" y="' + (pm + 6) + '" class="oc-pval">' + (L.rh != null ? "rh: " + Math.round(L.rh) + "%" : "") + "</text>");
      svg.innerHTML = s.join("");
    }
    function timeAt(clientX) { var r = svg.getBoundingClientRect(); var frac = ((clientX - r.left) / r.width * W - P.l) / (P.r - P.l); frac = Math.max(0, Math.min(1, frac)); return v0 + frac * (v1 - v0); }
    // re-render at most once per animation frame: every touchmove used to rebuild the whole SVG, which made
    // panning / pinching on phones lag and stutter (owner, 2026-12-07)
    var raf = 0;
    function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; render(); }); }
    function clampView(span) {
      if (v0 < d.start) { v0 = d.start; v1 = v0 + span; }
      if (v1 > d.now) { v1 = d.now; v0 = v1 - span; }
      if (v0 < d.start) v0 = d.start;
    }
    function zoomAt(clientX, factor, noRender) {
      var tc = timeAt(clientX), span = (v1 - v0) / factor, full = d.now - d.start;
      if (span > full) span = full; if (span < MINSPAN) span = MINSPAN;
      var frac = (tc - v0) / (v1 - v0);
      v0 = tc - frac * span; v1 = v0 + span;
      clampView(span);
      if (!noRender) schedule();
    }
    function panByPx(dx, noRender) {
      var r = svg.getBoundingClientRect(), span = v1 - v0;
      var dt = -dx / r.width * W / (P.r - P.l) * span;
      v0 += dt; v1 += dt; clampView(span);
      if (!noRender) schedule();
    }
    svg.addEventListener("wheel", function (e) { e.preventDefault(); zoomAt(e.clientX, e.deltaY < 0 ? 1.2 : 1 / 1.2); }, { passive: false });
    var drag = false, lx = 0;
    svg.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") return; drag = true; lx = e.clientX; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener("pointermove", function (e) { if (drag) { panByPx(e.clientX - lx); lx = e.clientX; } });
    svg.addEventListener("pointerup", function () { drag = false; });
    svg.addEventListener("pointercancel", function () { drag = false; });
    // touch: one finger pans (with a short glide after a flick), two fingers pinch-zoom AND pan together
    var pinch = 0, pmx = 0, ptx = null, vel = 0, lt = 0, glide = 0;
    function td(ts) { return Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY); }
    function mid(ts) { return (ts[0].clientX + ts[1].clientX) / 2; }
    function stopGlide() { if (glide) { cancelAnimationFrame(glide); glide = 0; } }
    function startTouches(ts) {
      if (ts.length >= 2) { pinch = td(ts); pmx = mid(ts); ptx = null; }
      else if (ts.length === 1) { pinch = 0; ptx = ts[0].clientX; vel = 0; lt = Date.now(); }
      else { pinch = 0; ptx = null; }
    }
    svg.addEventListener("touchstart", function (e) { stopGlide(); startTouches(e.touches); }, { passive: false });
    svg.addEventListener("touchmove", function (e) {
      e.preventDefault();
      if (e.touches.length >= 2) {
        var dd = td(e.touches), mx = mid(e.touches);
        if (pinch > 0) { panByPx(mx - pmx, true); zoomAt(mx, dd / pinch, true); schedule(); }
        pinch = dd; pmx = mx;
      } else if (e.touches.length === 1 && ptx != null) {
        var cx = e.touches[0].clientX, now = Date.now(), dx = cx - ptx;
        panByPx(dx);
        if (now > lt) vel = 0.8 * (dx / (now - lt)) + 0.2 * vel;   // px per ms, smoothed
        ptx = cx; lt = now;
      }
    }, { passive: false });
    svg.addEventListener("touchend", function (e) {
      var flick = e.touches.length === 0 && ptx != null && Date.now() - lt < 80 ? vel : 0;
      startTouches(e.touches);   // lifting one finger of a pinch: continue panning from the remaining finger, no jump
      if (Math.abs(flick) > 0.15) {
        var last = Date.now();
        (function step() {
          var now = Date.now(), dt = now - last; last = now;
          flick *= Math.pow(0.994, dt);
          if (Math.abs(flick) < 0.03) { glide = 0; return; }
          panByPx(flick * dt);
          glide = requestAnimationFrame(step);
        })();
      }
    });
    svg.addEventListener("touchcancel", function (e) { startTouches(e.touches); });
    svg.addEventListener("dblclick", function (e) { e.preventDefault(); v0 = d.view0; v1 = d.view1; schedule(); });
    svg.style.touchAction = "none";
    // Visible focus controls (so the time-axis zoom is usable on phones / without a mouse wheel too)
    function center() { var r = svg.getBoundingClientRect(); return r.left + r.width / 2; }
    var zin = wrap.querySelector(".oc-zin"), zout = wrap.querySelector(".oc-zout"), zrst = wrap.querySelector(".oc-zrst");
    if (zin) zin.addEventListener("click", function () { zoomAt(center(), 1.5); });
    if (zout) zout.addEventListener("click", function () { zoomAt(center(), 1 / 1.5); });
    if (zrst) zrst.addEventListener("click", function () { v0 = d.view0; v1 = d.view1; render(); });
    render();
  }

  window.addEventListener("load", function () {
    document.querySelectorAll(".own-chart").forEach(setupOwnChart);
    // untabbed widgets (e.g. /live page): load all
    document.querySelectorAll("script[data-wg-station]:not([data-lazy])").forEach(loadWidget);
    var tabs = document.querySelectorAll(".wg-tab");
    if (tabs.length) {
      tabs.forEach(function (b) {
        b.addEventListener("click", function () { showTab(b.getAttribute("data-tab")); });
      });
      var saved = localStorage.getItem("liveTab");
      var first = tabs[0].getAttribute("data-tab");
      var exists = saved && document.querySelector('.wg-tab[data-tab="' + saved + '"]');
      showTab(exists ? saved : first);
    }
  });
})();
