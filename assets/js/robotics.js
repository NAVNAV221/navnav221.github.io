// Robotics knowledge map (/learn/robotics/) and practice quiz (/learn/robotics/practice/).
// Concepts come from _data/robotics.yml, embedded by the page as window.ROBOTICS.
// Practice progress is kept in this browser's localStorage.
(function () {
  "use strict";
  var DATA = window.ROBOTICS || { areas: [], concepts: [] };
  var C = {};
  DATA.concepts.forEach(function (c) { C[c.id] = c; });
  var AREA = {};
  DATA.areas.forEach(function (a) { AREA[a.id] = a; });
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  };

  // ---------- progress (Leitner boxes 0-5) ----------
  var KEY = "robotics-progress-v1", DAY = 864e5, GAPS = [0, 0, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  var prog = {};
  try { prog = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { prog = {}; }
  var saveProg = function () { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) {} };
  var box = function (id) { return (prog[id] && prog[id].box) || 0; };
  var isDue = function (id) { return !prog[id] || (prog[id].due || 0) <= Date.now(); };

  // Links work both ways: A lists B, so B also shows A.
  var LINKS = {};
  DATA.concepts.forEach(function (c) { LINKS[c.id] = LINKS[c.id] || {}; });
  DATA.concepts.forEach(function (c) {
    (c.links || []).forEach(function (l) {
      if (!C[l] || l === c.id) return;
      LINKS[c.id][l] = 1; LINKS[l][c.id] = 1;
    });
  });
  var linksOf = function (id) { return Object.keys(LINKS[id] || {}); };
  var list = function () { return DATA.concepts.slice(); };

  // ---------- map ----------
  var map = $("rk-map");
  if (map) {
    var sel = null;
    var chips = map.querySelectorAll(".rk-chip");
    chips.forEach(function (b) {
      var m = document.createElement("span");
      m.className = "m b" + box(b.dataset.id);
      m.title = "Practice level " + box(b.dataset.id) + " of 5";
      b.appendChild(m);
    });

    var chipFor = function (id) { return map.querySelector('.rk-chip[data-id="' + id + '"]'); };
    var drawLines = function () {
      var svg = $("rk-lines");
      if (!sel) { svg.innerHTML = ""; return; }
      var host = map.getBoundingClientRect(), from = chipFor(sel);
      if (!from || from.classList.contains("hide")) { svg.innerHTML = ""; return; }
      var p = function (el) { var r = el.getBoundingClientRect(); return [r.left - host.left + r.width / 2, r.top - host.top + r.height / 2]; };
      var a = p(from), col = getComputedStyle(from).getPropertyValue("--c") || "#888";
      svg.innerHTML = linksOf(sel).map(function (id) {
        var to = chipFor(id);
        if (!to || to.classList.contains("hide")) return "";
        var b = p(to), mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 30;
        return '<path d="M' + a[0] + "," + a[1] + " Q" + mx + "," + my + " " + b[0] + "," + b[1] + '" fill="none" stroke="' + col.trim() + '" stroke-width="2" opacity=".6"/>';
      }).join("");
    };
    var mark = function () {
      var lk = LINKS[sel] || {};
      map.classList.toggle("focus", !!sel);
      chips.forEach(function (b) {
        b.classList.toggle("sel", b.dataset.id === sel);
        b.classList.toggle("lk", !!lk[b.dataset.id]);
        b.setAttribute("aria-pressed", b.dataset.id === sel ? "true" : "false");
      });
      drawLines();
    };
    var drawDetail = function () {
      var d = $("rk-detail"), c = C[sel];
      if (!c) { d.className = "rk-detail"; d.innerHTML = '<p class="rk-empty">Tap a concept to see what it means and what it connects to.</p>'; return; }
      d.className = "rk-detail rk-" + c.area;
      d.innerHTML = '<div class="tag">' + esc((AREA[c.area] || {}).name) + "</div><h2>" + esc(c.term) + '</h2><p class="short">' + esc(c.short) + "</p>" +
        (c.more ? "<p>" + esc(c.more) + "</p>" : "") +
        "<strong>Connected to</strong><div class=\"links\">" +
        linksOf(c.id).map(function (id) { return '<button class="rk-chip rk-' + esc(C[id].area) + '" data-go="' + esc(id) + '">' + esc(C[id].term) + "</button>"; }).join("") +
        '</div><a class="rk-btn" href="/learn/robotics/practice/#' + esc(c.id) + '">Practise this and its links</a>';
    };
    var pick = function (id) { sel = sel === id ? null : id; mark(); drawDetail(); };

    map.addEventListener("click", function (e) {
      var b = e.target.closest(".rk-chip");
      if (b) pick(b.dataset.id);
    });
    $("rk-detail").addEventListener("click", function (e) {
      var b = e.target.closest("[data-go]");
      if (!b) return;
      sel = null; pick(b.dataset.go);
      var c = chipFor(b.dataset.go);
      if (c) c.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    $("rk-search").addEventListener("input", function (e) {
      var q = e.target.value.trim().toLowerCase();
      chips.forEach(function (b) {
        var c = C[b.dataset.id];
        b.classList.toggle("hide", !!q && c.term.toLowerCase().indexOf(q) < 0 && c.short.toLowerCase().indexOf(q) < 0);
      });
      map.querySelectorAll(".rk-area").forEach(function (a) {
        a.hidden = !a.querySelector(".rk-chip:not(.hide)");
      });
      drawLines();
    });
    if (window.ResizeObserver) new ResizeObserver(drawLines).observe(map);
    var h = location.hash.slice(1);
    if (C[h]) pick(h);
  }

  // ---------- practice ----------
  var quiz = $("rk-quiz");
  if (quiz) {
    var Q = null;
    var shuffle = function (a) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    };
    var others = function (c, n, ok) {
      var pool = list().filter(function (x) { return x.id !== c.id && ok(x); });
      var same = shuffle(pool.filter(function (x) { return x.area === c.area; }));
      var rest = shuffle(pool.filter(function (x) { return x.area !== c.area; }));
      return same.concat(rest).slice(0, n);
    };
    var any = function () { return true; };
    var makeQ = function (c) {
      var kinds = ["def", "term", "flash"];
      if (linksOf(c.id).length) kinds.push("link");
      var k = kinds[Math.floor(Math.random() * kinds.length)];
      if (k === "def") {
        return { k: k, c: c, label: "Which concept is this?", prompt: c.short, want: c.id,
          opts: shuffle([c].concat(others(c, 3, any))).map(function (x) { return { id: x.id, text: x.term }; }) };
      }
      if (k === "term") {
        return { k: k, c: c, label: "What does it mean?", prompt: c.term, want: c.id,
          opts: shuffle([c].concat(others(c, 3, any))).map(function (x) { return { id: x.id, text: x.short }; }) };
      }
      if (k === "link") {
        var lk = linksOf(c.id), ans = C[lk[Math.floor(Math.random() * lk.length)]];
        return { k: k, c: c, ans: ans, label: "Which one is directly connected to it?", prompt: c.term, want: ans.id,
          opts: shuffle([ans].concat(others(c, 3, function (x) { return !LINKS[c.id][x.id]; }))).map(function (x) { return { id: x.id, text: x.term }; }) };
      }
      return { k: k, c: c, label: "Flashcard: say it in your own words, then check", prompt: c.term };
    };
    var start = function (ids) {
      var pool;
      if (ids) pool = ids.filter(function (id) { return C[id]; }).map(function (id) { return C[id]; });
      else {
        var all = shuffle(list());
        var due = all.filter(function (c) { return isDue(c.id); }).sort(function (a, b) { return box(a.id) - box(b.id); });
        pool = due.concat(all.filter(function (c) { return !isDue(c.id); }));
      }
      Q = { items: shuffle(pool.slice(0, 10)), i: 0, right: 0, cur: null };
      draw();
    };
    var grade = function (id, ok) {
      var p = prog[id] || { box: 0, ok: 0, miss: 0 };
      p.box = ok ? Math.min(5, p.box + 1) : 1;
      if (ok) { p.ok++; Q.right++; } else p.miss++;
      p.due = Date.now() + (ok ? GAPS[p.box] : 10 * 60 * 1000);
      prog[id] = p; saveProg();
    };
    var answer = function (c) {
      return "<p><strong>" + esc(c.term) + "</strong>: " + esc(c.short) + "</p>" + (c.more ? '<p class="rk-note">' + esc(c.more) + "</p>" : "");
    };
    var mastery = function () {
      return '<div class="rk-mast"><h3>How well I know each area</h3>' + DATA.areas.map(function (a) {
        var cs = list().filter(function (c) { return c.area === a.id; });
        if (!cs.length) return "";
        var v = cs.reduce(function (s, c) { return s + box(c.id); }, 0) / (cs.length * 5);
        return '<div class="rk-mrow rk-' + esc(a.id) + '"><span>' + esc(a.name) + '</span><div class="t"><i style="width:' + (v * 100) + '%"></i></div><span>' + Math.round(v * 100) + "%</span></div>";
      }).join("") + "</div>";
    };
    var draw = function () {
      if (Q.i >= Q.items.length) {
        quiz.innerHTML = '<div class="card"><h2>' + Q.right + " of " + Q.items.length + " right</h2>" +
          "<p>Missed ones come back in 10 minutes; ones you know come back after 1, 3, 7, then 21 days.</p>" +
          '<div class="row"><button class="rk-pri" data-act="again">Another 10</button><a class="rk-btn" href="/learn/robotics/">Back to the map</a></div></div>' + mastery();
        return;
      }
      var c = Q.items[Q.i];
      if (!Q.cur || Q.cur.c !== c) Q.cur = makeQ(c);
      var q = Q.cur;
      var head = '<div class="kind">' + (Q.i + 1) + " of " + Q.items.length + " · " + esc((AREA[c.area] || {}).name) + "</div>" +
        '<div class="prog"><i style="width:' + (Q.i / Q.items.length * 100) + '%"></i></div>' +
        '<div class="kind">' + esc(q.label) + '</div><div class="prompt">' + esc(q.prompt) + "</div>";
      if (q.k === "flash") {
        quiz.innerHTML = '<div class="card">' + head + '<div id="rk-reveal"><button class="rk-pri" data-act="show">Show the answer</button></div></div>' + mastery();
      } else {
        quiz.innerHTML = '<div class="card">' + head + '<div class="opts">' +
          q.opts.map(function (o) { return '<button data-o="' + esc(o.id) + '">' + esc(o.text) + "</button>"; }).join("") +
          '</div><div id="rk-fb"></div></div>' + mastery();
      }
    };
    quiz.addEventListener("click", function (e) {
      var t = e.target.closest("button");
      if (!t || !Q) return;
      var q = Q.cur, act = t.dataset.act;
      if (act === "again") return start();
      if (act === "next") { Q.i++; Q.cur = null; return draw(); }
      if (act === "show") {
        $("rk-reveal").innerHTML = answer(q.c) + '<div class="row"><button class="rk-pri" data-act="knew">I knew it</button><button data-act="nope">Not yet</button></div>';
        return;
      }
      if (act === "knew" || act === "nope") { grade(q.c.id, act === "knew"); Q.i++; Q.cur = null; return draw(); }
      if (t.dataset.o && !q.answered) {
        q.answered = true;
        var ok = t.dataset.o === q.want;
        quiz.querySelectorAll(".opts button").forEach(function (b) { if (b.dataset.o === q.want) b.classList.add("right"); });
        if (!ok) t.classList.add("wrong");
        grade(q.c.id, ok);
        var extra = q.k === "link"
          ? "<p><strong>" + esc(q.ans.term) + "</strong> connects to " + esc(q.c.term) + ". " + esc(q.ans.short) + "</p>"
          : answer(q.c);
        $("rk-fb").innerHTML = '<p class="' + (ok ? "ok" : "no") + '">' + (ok ? "Right." : "Not quite.") + "</p>" + extra +
          '<button class="rk-pri" data-act="next">Next</button>';
      }
    });
    // /learn/robotics/practice/#policy practises that concept and its connections.
    var h = location.hash.slice(1);
    start(C[h] ? [h].concat(linksOf(h)) : null);
  }
})();
