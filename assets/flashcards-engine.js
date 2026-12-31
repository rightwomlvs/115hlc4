"use strict";
(function () {
  var FONTS_HREF = "https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Noto+Sans+TC:wght@400;500;700&family=Plus+Jakarta+Sans:wght@700;800&display=swap";
  if (!document.querySelector('link[data-b4-fonts]')) {
    var fl = document.createElement("link");
    fl.rel = "stylesheet";
    fl.href = FONTS_HREF;
    fl.setAttribute("data-b4-fonts", "1");
    document.head.appendChild(fl);
  }

  var DATA = window.FLASHCARD_DATA || { lesson: "L0X", title: "Vocabulary List", homeUrl: "../index.html", cards: [] };
  var cards = DATA.cards || [];
  var activeFilter = "all";
  var currentIdx = -1;

  function speak(text) {
    if (!text || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = "en-US";
      u.rate = 0.85;
      var vs = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      var pv = vs.find(function (x) { return (x.name || "").indexOf("Google US English") >= 0; }) ||
        vs.find(function (x) { return /^en[-_]?US/i.test(x.lang || ""); }) ||
        vs.find(function (x) { return /^en/i.test(x.lang || ""); });
      if (pv) u.voice = pv;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var root = document.getElementById("flashcards-root") || document.body;
  root.innerHTML =
    '<header class="topbar">' +
      '<div class="topbar-left">' +
        '<a class="nav-pill" href="' + esc(DATA.homeUrl || "../index.html") + '">← 返回首頁</a>' +
        '<div class="topbar-titles"><h1>' + esc(DATA.title || (DATA.lesson + " Vocabulary")) + '</h1>' +
        (DATA.subtitle ? '<div class="sub">' + esc(DATA.subtitle) + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<button id="backBtn" class="nav-pill hidden" type="button">返回字卡總覽</button>' +
    '</header>' +
    '<div class="filter-pills" id="filterBar">' +
      '<button class="fc-filter active" data-f="all" type="button">全部 (' + cards.length + ')</button>' +
      '<button class="fc-filter" data-f="word" type="button">單字 Words (' + cards.filter(function (c) { return c.kind !== "phrase"; }).length + ')</button>' +
      '<button class="fc-filter" data-f="phrase" type="button">片語 Idioms (' + cards.filter(function (c) { return c.kind === "phrase"; }).length + ')</button>' +
    '</div>' +
    '<div class="grid-wrap" id="gridView"><div id="cardGrid"></div></div>' +
    '<div class="slide-stage hidden" id="slideStage">' +
      '<div id="slideHost" style="width:100%"></div>' +
      '<div class="slide-nav">' +
        '<button class="nav-pill" id="prevCardBtn" type="button">← 上一張</button>' +
        '<span class="slide-counter" id="slideCounter">1 / ' + cards.length + '</span>' +
        '<button class="nav-pill" id="nextCardBtn" type="button">下一張 →</button>' +
      '</div>' +
    '</div>' +
    '<div class="example-panel" id="examplePanel" role="dialog" aria-modal="true">' +
      '<div class="ep-header">' +
        '<div class="ep-header-left"><span class="ep-badge">EXAMPLES</span><span class="ep-title" id="epTitle"></span></div>' +
        '<div class="ep-header-right">' +
          '<button class="ep-supp-btn hidden" id="epSuppBtn" type="button">衍生字與補充</button>' +
          '<button class="ep-close" id="epCloseBtn" type="button" aria-label="關閉例句視窗">&#x2715;</button>' +
        '</div>' +
      '</div>' +
      '<div class="ep-subtitle" id="epSubtitle">課文與搭配詞例句</div>' +
      '<div class="ep-body" id="epBody"></div>' +
      '<div class="supp-view hidden" id="epSuppView"></div>' +
    '</div>';

  var gridView = document.getElementById("gridView");
  var cardGrid = document.getElementById("cardGrid");
  var filterBar = document.getElementById("filterBar");
  var slideStage = document.getElementById("slideStage");
  var slideHost = document.getElementById("slideHost");
  var backBtn = document.getElementById("backBtn");
  var slideCounter = document.getElementById("slideCounter");
  var examplePanel = document.getElementById("examplePanel");
  var epTitle = document.getElementById("epTitle");
  var epBody = document.getElementById("epBody");
  var epSuppBtn = document.getElementById("epSuppBtn");
  var epSuppView = document.getElementById("epSuppView");
  var epSubtitle = document.getElementById("epSubtitle");

  function renderGrid() {
    cardGrid.innerHTML = "";
    cards.forEach(function (c, idx) {
      if (activeFilter === "word" && c.kind === "phrase") return;
      if (activeFilter === "phrase" && c.kind !== "phrase") return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "card";
      var isPhr = c.kind === "phrase";
      btn.innerHTML =
        '<span class="card-pos' + (isPhr ? " phr" : "") + '">' + esc(c.pos) + '</span>' +
        '<div class="card-word' + (isPhr ? " phrase" : "") + '">' + esc(c.word) + '</div>' +
        (c.ipa ? '<div class="card-ipa">' + esc(c.ipa) + '</div>' : '') +
        '<div class="card-def">' + esc(c.zh) + '</div>' +
        ((c.syn || c.ant) ? '<div class="card-meta">' +
          (c.syn ? '<span class="card-syn">SYN ' + esc(c.syn) + '</span>' : '') +
          (c.ant ? '<span class="card-ant">ANT ' + esc(c.ant) + '</span>' : '') +
        '</div>' : '');
      btn.addEventListener("click", function () { showSlide(idx); });
      cardGrid.appendChild(btn);
    });
  }

  function renderPhonics(phonics) {
    if (!phonics || !phonics.length) return "";
    return '<div class="phonics-container">' + phonics.map(function (p) {
      var cls = p.t === "v" ? "ph-vowel" : (p.t === "s" ? "silent-mark" : "ph-cons");
      var stress = p.stress ? '<span class="stress-mark">' + esc(p.stress) + '</span>' : "";
      return '<div class="phonics-pair"><div class="char-top">' + esc(p.g) + '</div><div class="char-bottom ' + cls + '">' + stress + esc(p.p) + '</div></div>';
    }).join("") + '</div>';
  }

  function showSlide(idx) {
    if (idx < 0 || idx >= cards.length) return;
    currentIdx = idx;
    var c = cards[idx];
    var isPhr = c.kind === "phrase";

    gridView.classList.add("hidden");
    filterBar.classList.add("hidden");
    slideStage.classList.remove("hidden");
    backBtn.classList.remove("hidden");
    slideCounter.textContent = (idx + 1) + " / " + cards.length;
    document.getElementById("prevCardBtn").disabled = (idx === 0);
    document.getElementById("nextCardBtn").disabled = (idx === cards.length - 1);

    slideHost.innerHTML =
      '<div class="slide-container">' +
        '<div class="centered-layout">' +
          '<div class="main-content-wrapper">' +
            '<div class="word-header">' +
              '<span class="pos-tag' + (isPhr ? " phr" : "") + '">' + esc(c.pos) + '</span>' +
              '<h2 class="headword' + (isPhr ? " phrase" : "") + '">' + esc(c.word) + '</h2>' +
              '<button class="audio-btn" id="speakWordBtn" type="button" title="朗讀單字" aria-label="朗讀單字">🔊</button>' +
            '</div>' +
            (c.syllablesText ? '<div class="syllable-text">' + esc(c.syllablesText) + '</div>' : '') +
            (c.ipa ? '<div class="ipa-line">' + esc(c.ipa) + '</div>' : '') +
            (c.phonics ? renderPhonics(c.phonics) : '') +
            (c.grammarNote ? '<div class="grammar-note">' + esc(c.grammarNote) + '</div>' : '') +
          '</div>' +
          '<div class="definition-container">' +
            '<div class="definition">' + esc(c.zh) + '</div>' +
            (c.enDef ? '<span class="def-en">' + esc(c.enDef) + '</span>' : '') +
            (c.syn ? '<div class="syn-line"><span class="syn-label">SYN</span><span class="syn-words">' + esc(c.syn) + '</span></div>' : '') +
            (c.ant ? '<div class="ant-line"><span class="ant-label">ANT</span><span class="ant-words">' + esc(c.ant) + '</span></div>' : '') +
            '<div class="slide-actions">' +
              '<button class="example-tab-btn" id="openExBtn" type="button">查看例句與補充 →</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById("speakWordBtn").addEventListener("click", function () { speak(c.speak || c.word); });
    document.getElementById("openExBtn").addEventListener("click", function () { openExamples(c); });
    window.scrollTo({ top: 0, behavior: "smooth" });
    speak(c.speak || c.word);
  }

  function showGrid() {
    examplePanel.classList.remove("visible");
    slideStage.classList.add("hidden");
    backBtn.classList.add("hidden");
    gridView.classList.remove("hidden");
    filterBar.classList.remove("hidden");
  }

  function openExamples(c) {
    epTitle.textContent = c.word;
    epSubtitle.textContent = "課文與搭配詞例句";
    epBody.classList.remove("hidden");
    epSuppView.classList.add("hidden");
    epSuppBtn.classList.remove("active");
    epSuppBtn.textContent = "衍生字與補充";

    var exs = c.examples || [];
    epBody.innerHTML = exs.length ? exs.map(function (ex) {
      return '<div class="ep-ex">' +
        '<div class="ep-ex-en">' + ex.en + '</div>' +
        '<div class="ep-ex-zh">' + ex.zh + '</div>' +
        '<button class="ep-speak" type="button" data-text="' + esc(ex.speak) + '" title="朗讀例句" aria-label="朗讀例句">🔊</button>' +
      '</div>';
    }).join("") : '<div class="ep-ex"><div class="ep-ex-zh">尚無例句</div></div>';

    epBody.querySelectorAll(".ep-speak").forEach(function (b) {
      b.addEventListener("click", function () { speak(b.getAttribute("data-text")); });
    });

    var hasSupp = (c.derivatives && c.derivatives.length) || (c.notes && c.notes.length);
    if (hasSupp) {
      epSuppBtn.classList.remove("hidden");
      var sHtml = '<div class="supp-title">核心衍生字與字詞運用</div>';
      if (c.derivatives && c.derivatives.length) {
        sHtml += c.derivatives.map(function (d) {
          return '<div class="supp-deriv-header">' + esc(d.title) + '</div>' +
            (d.en ? '<div class="supp-ex"><div class="supp-ex-en">' + d.en + '</div><div class="supp-ex-zh">' + (d.zh || "") + '</div>' +
              (d.speak ? '<button class="ep-speak" type="button" data-text="' + esc(d.speak) + '" title="朗讀例句" aria-label="朗讀例句">🔊</button>' : '') +
            '</div>' : '');
        }).join("");
      }
      if (c.notes && c.notes.length) {
        sHtml += '<div class="supp-notes">' + c.notes.map(function (n) {
          return '<div class="supp-note"><span class="supp-note-label">' + esc(n.label || "提示") + '</span>' + n.text + '</div>';
        }).join("") + '</div>';
      }
      epSuppView.innerHTML = sHtml;
      epSuppView.querySelectorAll(".ep-speak").forEach(function (b) {
        b.addEventListener("click", function () { speak(b.getAttribute("data-text")); });
      });
    } else {
      epSuppBtn.classList.add("hidden");
    }

    examplePanel.classList.add("visible");
  }

  epSuppBtn.addEventListener("click", function () {
    var showingSupp = !epSuppView.classList.contains("hidden");
    if (!showingSupp) {
      epSuppView.classList.remove("hidden");
      epBody.classList.add("hidden");
      epSubtitle.textContent = "衍生字與補充用法";
      epSuppBtn.classList.add("active");
      epSuppBtn.textContent = "返回例句";
    } else {
      epSuppView.classList.add("hidden");
      epBody.classList.remove("hidden");
      epSubtitle.textContent = "課文與搭配詞例句";
      epSuppBtn.classList.remove("active");
      epSuppBtn.textContent = "衍生字與補充";
    }
  });

  document.getElementById("epCloseBtn").addEventListener("click", function () { examplePanel.classList.remove("visible"); });
  examplePanel.addEventListener("click", function (e) { if (e.target === examplePanel) examplePanel.classList.remove("visible"); });
  backBtn.addEventListener("click", showGrid);
  document.getElementById("prevCardBtn").addEventListener("click", function () { showSlide(currentIdx - 1); });
  document.getElementById("nextCardBtn").addEventListener("click", function () { showSlide(currentIdx + 1); });

  filterBar.querySelectorAll(".fc-filter").forEach(function (b) {
    b.addEventListener("click", function () {
      activeFilter = b.getAttribute("data-f");
      filterBar.querySelectorAll(".fc-filter").forEach(function (x) { x.classList.toggle("active", x === b); });
      renderGrid();
    });
  });

  window.addEventListener("keydown", function (e) {
    if (examplePanel.classList.contains("visible")) {
      if (e.key === "Escape") examplePanel.classList.remove("visible");
      return;
    }
    if (!slideStage.classList.contains("hidden")) {
      if (e.key === "ArrowLeft") showSlide(currentIdx - 1);
      else if (e.key === "ArrowRight") showSlide(currentIdx + 1);
      else if (e.key === "Escape") showGrid();
    }
  });

  renderGrid();
})();
