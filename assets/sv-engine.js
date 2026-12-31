"use strict";
(function () {
  var FONTS_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Noto+Sans+TC:wght@400;500;700&family=Plus+Jakarta+Sans:wght@700;800&display=swap";
  if (!document.querySelector('link[data-b4-fonts]')) {
    var fl = document.createElement("link");
    fl.rel = "stylesheet";
    fl.href = FONTS_HREF;
    fl.setAttribute("data-b4-fonts", "1");
    document.head.appendChild(fl);
  }
  var DATA = window.SV_DATA || { title: "S+V Challenge", subtitle: "找出每句的主詞 (S) 與動詞 (V)", homeUrl: "../index.html", tabs: [], sentences: [] };
  var CANDY_CLASSES = ["candy-0","candy-1","candy-2","candy-3","candy-4","candy-5","candy-6","candy-7","candy-8","candy-9","candy-10","candy-11"];
  var PAIR_S_COLORS = ["#2563eb", "#9333ea", "#16a34a", "#ea580c", "#db2777", "#0891b2", "#475569"];
  var PAIR_V_COLORS = ["#dbeafe", "#e9d5ff", "#dcfce7", "#ffedd5", "#fce7f3", "#cffafe", "#e2e8f0"];

  var currentTab = "all";
  var filtered = [];
  var currentIdx = 0;
  var pairIdx = 0;
  var subDone = false;
  var hintShown = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  var root = document.getElementById("sv-root") || document.body;
  var tabsHtml = '<button class="tabs-btn active" data-tab="all" type="button">全部段落</button>' +
    (DATA.tabs || []).map(function (t) {
      return '<button class="tabs-btn" data-tab="' + esc(t.id) + '" type="button">' + esc(t.label) + '</button>';
    }).join("");

  root.innerHTML =
    '<div class="max-w-5xl mx-auto p-5 md:p-6">' +
      '<div class="mb-4"><a href="' + esc(DATA.homeUrl || "../index.html") + '" class="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-sm transition">← 返回首頁總覽</a></div>' +
      '<header class="text-center mb-6">' +
        '<h1 class="text-3xl md:text-4xl font-extrabold text-slate-800">' + esc(DATA.title) + '</h1>' +
        '<p class="text-slate-500 mt-1 text-sm md:text-base">' + esc(DATA.subtitle || "Subject-Verb Challenge — 找出每句的主詞 (S) 與動詞 (V)") + '</p>' +
      '</header>' +
      '<div class="flex flex-wrap justify-center gap-2 mb-6" id="tabsBar">' + tabsHtml + '</div>' +
      '<div class="bg-white rounded-2xl shadow p-5 md:p-6 mb-4">' +
        '<div class="flex items-center justify-between mb-4">' +
          '<div class="text-slate-500 font-semibold" id="counter">1 / 1</div>' +
          '<button class="speak-btn" id="speakBtn" type="button" title="朗讀本句">🔊</button>' +
        '</div>' +
        '<div id="pairReminder" class="hidden mb-3 text-center text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2 text-sm font-semibold"></div>' +
        '<div class="min-h-36 flex flex-wrap items-center justify-center gap-1 p-4 rounded-xl bg-slate-50 border border-slate-200" id="sentenceArea"></div>' +
        '<div class="flex flex-wrap items-center justify-center gap-3 mt-5">' +
          '<button class="nav-btn" id="prevBtn" type="button">← 上一句</button>' +
          '<button class="nav-btn nav-btn-hint" id="hintBtn" type="button">💡 Show Hint</button>' +
          '<button class="nav-btn" id="resetBtn" type="button">↺ 重來</button>' +
          '<button class="nav-btn" id="showAnsBtn" type="button">👁 顯示 S+V</button>' +
          '<button class="nav-btn" id="nextBtn" type="button">下一句 →</button>' +
        '</div>' +
        '<div id="translationArea" class="mt-6 min-h-14 flex flex-wrap justify-center gap-1 text-center"></div>' +
      '</div>' +
      '<div class="bg-white rounded-2xl shadow p-4 text-center text-sm text-slate-500">' +
        '規則：先閱讀完整句子，再按「💡 Show Hint」切換語意斷句，依序點擊每組 <span class="font-bold text-blue-700">主詞 (S)</span> 與 <span class="font-bold text-green-700">動詞 (V)</span>，完成後自動顯示標色中譯。' +
      '</div>' +
    '</div>';

  function getPairs(sentence) {
    if (!sentence) return [];
    if (sentence.pairs) return sentence.pairs;
    return [{ subject: sentence.subject, verb: sentence.verb, skip: !!sentence.skipSubject }];
  }
  function getFiltered() {
    if (currentTab === "all") return DATA.sentences || [];
    return (DATA.sentences || []).filter(function (s) { return String(s.section) === String(currentTab); });
  }
  function speakCurrent() {
    var s = filtered[currentIdx];
    if (!s || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(s.words.join(" "));
      u.lang = "en-US";
      u.rate = 0.85;
      var vs = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      var pref = vs.find(function (v) { return (v.name || "").indexOf("Google US English") >= 0; }) ||
        vs.find(function (v) { return /^en[-_]?US/i.test(v.lang || ""); });
      if (pref) u.voice = pref;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function renderPairReminder() {
    var el = document.getElementById("pairReminder");
    var pairs = getPairs(filtered[currentIdx]);
    if (pairs.length > 1) {
      el.classList.remove("hidden");
      var legend = pairs.map(function (_, i) {
        return '<span style="display:inline-flex;align-items:center;gap:4px;margin:0 6px;font-size:12px;font-weight:700;">組' + (i + 1) +
          '<span style="background:' + PAIR_S_COLORS[i % 7] + ';color:#fff;padding:1px 7px;border-radius:6px;">S</span>' +
          '<span style="background:' + PAIR_V_COLORS[i % 7] + ';color:#1e293b;padding:1px 7px;border-radius:6px;">V</span></span>';
      }).join("");
      el.innerHTML = '🔎 本句共有 ' + pairs.length + ' 組 S+V，請依序找出全部：' + legend;
    } else {
      el.classList.add("hidden");
    }
  }
  function renderTranslation(show) {
    var s = filtered[currentIdx];
    var area = document.getElementById("translationArea");
    area.innerHTML = "";
    if (!show || !s) {
      area.innerHTML = '<span class="text-slate-400 text-sm">完成全部 S 與 V 之後，這裡會顯示中譯。</span>';
      return;
    }
    var parts = (s.translation && s.translation.parts) ? s.translation.parts : [];
    parts.forEach(function (part) {
      var span = document.createElement("span");
      span.className = "trans-part";
      if (part.type === "s") span.classList.add("trans-s");
      else if (part.type === "v") span.classList.add("trans-v");
      if (part.implicit) span.classList.add("trans-implicit");
      span.textContent = part.text + " ";
      area.appendChild(span);
    });
  }
  function shake(el) {
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake");
    setTimeout(function () { el.classList.remove("shake"); }, 400);
  }
  function handleChunkClick(el) {
    var s = filtered[currentIdx];
    var pairs = getPairs(s);
    if (pairIdx >= pairs.length) return;
    if (el.dataset.done === "1") return;
    var word = el.dataset.word;
    var multi = pairs.length > 1;
    var cur = pairs[pairIdx];
    var needSub = !cur.skip && !subDone && !!cur.subject;
    if (needSub) {
      if (word === cur.subject) {
        subDone = true;
        el.dataset.done = "1";
        el.classList.add(multi ? "pair-s-" + (pairIdx % 7) : "subject-found", "pop");
        setTimeout(function () { el.classList.remove("pop"); }, 350);
      } else {
        shake(el);
      }
      return;
    }
    if (word === cur.verb) {
      el.dataset.done = "1";
      el.classList.add(multi ? "pair-v-" + (pairIdx % 7) : "verb-found", "pop");
      setTimeout(function () { el.classList.remove("pop"); }, 350);
      pairIdx++;
      if (pairIdx >= pairs.length) {
        renderTranslation(true);
      } else {
        subDone = !pairs[pairIdx].subject || !!pairs[pairIdx].skip;
        document.getElementById("counter").textContent = (currentIdx + 1) + " / " + filtered.length + " · 組 " + (pairIdx + 1) + "/" + pairs.length;
      }
    } else {
      shake(el);
    }
  }
  function renderSentence() {
    var s = filtered[currentIdx];
    if (!s) return;
    var pairs = getPairs(s);
    pairIdx = 0;
    subDone = pairs[0] ? (!pairs[0].subject || !!pairs[0].skip) : false;
    document.getElementById("counter").textContent = (currentIdx + 1) + " / " + filtered.length + (pairs.length > 1 ? (" · 組 1/" + pairs.length) : "");
    document.getElementById("prevBtn").disabled = (currentIdx === 0);
    document.getElementById("nextBtn").disabled = (currentIdx === filtered.length - 1);
    renderPairReminder();

    var area = document.getElementById("sentenceArea");
    area.innerHTML = "";
    if (hintShown) {
      s.words.forEach(function (w, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chunk " + CANDY_CLASSES[i % CANDY_CLASSES.length];
        btn.textContent = w;
        btn.dataset.word = w;
        btn.addEventListener("click", function () { handleChunkClick(btn); });
        area.appendChild(btn);
      });
    } else {
      var full = document.createElement("div");
      full.className = "sentence-full";
      full.textContent = s.words.join(" ");
      area.appendChild(full);
      var prompt = document.createElement("div");
      prompt.className = "hint-prompt";
      prompt.textContent = "👀 先讀完整句子，再按「💡 Show Hint」切換語意斷句。";
      area.appendChild(prompt);
    }
    renderTranslation(false);
  }
  function revealAnswer() {
    hintShown = true;
    renderSentence();
    var s = filtered[currentIdx];
    var pairs = getPairs(s);
    var multi = pairs.length > 1;
    var btns = Array.prototype.slice.call(document.querySelectorAll("#sentenceArea .chunk"));
    pairs.forEach(function (p, pi) {
      if (p.subject && !p.skip) {
        var sb = btns.find(function (b) { return b.dataset.word === p.subject && b.dataset.done !== "1"; });
        if (sb) { sb.dataset.done = "1"; sb.classList.add(multi ? "pair-s-" + (pi % 7) : "subject-found"); }
      }
      if (p.verb) {
        var vb = btns.find(function (b) { return b.dataset.word === p.verb && b.dataset.done !== "1"; });
        if (vb) { vb.dataset.done = "1"; vb.classList.add(multi ? "pair-v-" + (pi % 7) : "verb-found"); }
      }
    });
    pairIdx = pairs.length;
    renderTranslation(true);
  }

  document.getElementById("prevBtn").addEventListener("click", function () { if (currentIdx > 0) { currentIdx--; hintShown = false; renderSentence(); } });
  document.getElementById("nextBtn").addEventListener("click", function () { if (currentIdx < filtered.length - 1) { currentIdx++; hintShown = false; renderSentence(); } });
  document.getElementById("hintBtn").addEventListener("click", function () { if (!hintShown) { hintShown = true; renderSentence(); } });
  document.getElementById("resetBtn").addEventListener("click", function () { hintShown = false; renderSentence(); });
  document.getElementById("showAnsBtn").addEventListener("click", revealAnswer);
  document.getElementById("speakBtn").addEventListener("click", speakCurrent);

  document.querySelectorAll("#tabsBar .tabs-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      currentTab = btn.getAttribute("data-tab");
      document.querySelectorAll("#tabsBar .tabs-btn").forEach(function (x) { x.classList.toggle("active", x === btn); });
      filtered = getFiltered();
      currentIdx = 0;
      hintShown = false;
      renderSentence();
    });
  });

  filtered = getFiltered();
  renderSentence();
})();
