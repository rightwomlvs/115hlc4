"use strict";
(function(){
  /* Inject Google Fonts per DESIGN.md if not already present */
  var FONTS_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Noto+Sans+TC:wght@400;500;700&family=Plus+Jakarta+Sans:wght@700;800&display=swap";
  if(!document.querySelector('link[data-b4-fonts]')){
    var fl = document.createElement("link");
    fl.rel = "stylesheet";
    fl.href = FONTS_HREF;
    fl.setAttribute("data-b4-fonts", "1");
    document.head.appendChild(fl);
  }

  var META = window.EXAM_META || {};
  var DATA = window.DATA || {sections: []};

  var NORM_RE = /[\s\.,，。;；:：!！?？"'“”‘’（）()\[\]【】\-、_]/g;
  function norm(s){ return (s == null ? "" : String(s)).toLowerCase().replace(NORM_RE, ""); }
  function hasAny(user, arr){
    var u = norm(user);
    if(!u) return false;
    return (arr || []).some(function(a){ return u === norm(a); });
  }
  function el(tag, cls, html){
    var e = document.createElement(tag);
    if(cls) e.className = cls;
    if(html != null) e.innerHTML = html;
    return e;
  }

  var theme = META.theme || "violet";
  document.body.classList.add("theme-" + theme);

  var score = 0;
  var total = 0;
  var results = {};
  var streak = 0;
  var bestStreak = 0;
  var timerId = null;
  var startMs = null;
  var elapsedSec = 0;
  var timerDone = false;
  var isSpeed = (META.mode === "speed");
  var totalGradableQuestions = 0;

  /* Pre-render Gate Lock UI */
  function renderLoadingShell(){
    var root = document.getElementById("exam-root") || document.body;
    root.innerHTML =
      "<div class='gate-shell'>" +
        "<div class='gate-loading-card'>" +
          "<p style='margin:0;font-weight:600'>正在確認考卷開放狀態…</p>" +
        "</div>" +
      "</div>";
  }

  function renderLockedShell(){
    /* Clear question data reference so nothing leaks in DOM or window.print() */
    window.DATA = {sections: []};
    DATA = {sections: []};
    var root = document.getElementById("exam-root") || document.body;
    root.innerHTML =
      "<div class='gate-shell'>" +
        "<div class='gate-locked-card' role='alert'>" +
          "<div class='gate-icon' aria-hidden='true'>🔒</div>" +
          "<h1>本測驗尚未開放</h1>" +
          "<p>請等待老師於課堂或管理後台開放後，再重新進入作答。字卡、S+V 挑戰與課本配套練習維持常駐開放。</p>" +
          "<a class='gate-home-btn' href='" + (META.homeUrl || "../index.html") + "'>← 返回課程總覽</a>" +
        "</div>" +
      "</div>";
  }

  /* Main Exam Shell: Natural Hero + 52px Compact Sticky HUD */
  function buildShell(){
    var printHdr = el("div", "print-only print-header");
    printHdr.id = "printHeader";
    printHdr.innerHTML =
      "<h1>" + (META.unit || "") + " " + (META.unitEn || DATA.en || "") + "｜<span id='printModeTitle'>練習卷</span></h1>" +
      "<div class='pm-sub'>" + (META.badge || "翰林技英 Choice 第四冊") + " · " + (META.unitZh || DATA.zh || "") + "</div>" +
      "<div class='pm-info'><span>班級：________</span><span>座號：______</span><span>姓名：____________</span><span>日期：__________</span><span>得分：______ / <span id='printTotal'>0</span></span></div>";

    var hero = el("header", "exam-hero");
    hero.innerHTML =
      "<div class='wrap'>" +
        "<div class='hero-nav'>" +
          "<a class='back-link' href='" + (META.homeUrl || "../index.html") + "'>← 返回首頁總覽</a>" +
          "<span class='badge'>" + (META.badge || "翰林技英 Choice 第四冊") + "</span>" +
        "</div>" +
        "<h1>" + (META.unitEn || DATA.en || "") + "</h1>" +
        "<p class='zh'>" + (META.unitZh || DATA.zh || "") + "</p>" +
        "<div class='hero-actions'>" +
          "<button class='action-btn' id='reset' type='button'>重新作答</button>" +
          "<button class='action-btn' id='revealAll' type='button'>全部顯示答案</button>" +
          "<button class='action-btn' id='printWrongBtn' type='button'>錯題訂正單</button>" +
          "<button class='action-btn' id='printBlankBtn' type='button'>列印空白卷</button>" +
        "</div>" +
      "</div>";

    var speedHtml = isSpeed
      ? "<span class='speed-chip' id='timerChip' title='累計作答時間'>00:00</span>" +
        "<span class='speed-chip streak' id='streakChip' title='連續答對次數'>🔥 <span class='streak-label'>連對 </span>0</span>"
      : "";

    var hud = el("div", "sticky-hud");
    hud.innerHTML =
      "<div class='wrap hud-inner'>" +
        "<div class='score-pill'><b id='score'>0</b> / <span id='total'>0</span></div>" +
        speedHtml +
        "<div class='progress' aria-label='得分進度'><div id='pbar'></div></div>" +
        "<button class='jump-btn' id='jumpToggleBtn' type='button' aria-expanded='false' aria-controls='secchipsDrawer'>大題 ▾</button>" +
        "<div class='secchips-drawer' id='secchipsDrawer'>" +
          "<div class='drawer-title'>點擊大題快速跳轉</div>" +
          "<div class='secchips' id='secchips'></div>" +
        "</div>" +
      "</div>";

    var main = el("main", "wrap");
    main.id = "app";

    var footer = el("footer", "wrap", META.sourceNote || "題目來源：翰林出版 115 下技高英文 Choice 版（四）配套資源。本頁面為互動教學練習教材，僅供課堂使用。");

    var root = document.getElementById("exam-root") || document.body;
    root.innerHTML = "";
    root.appendChild(printHdr);
    root.appendChild(hero);
    root.appendChild(hud);
    root.appendChild(main);
    root.appendChild(footer);
  }

  /* Speed timer helpers */
  function fmtTime(sec){
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function startTimer(){
    if(!isSpeed || timerId || timerDone) return;
    startMs = Date.now() - elapsedSec * 1000;
    timerId = setInterval(function(){
      elapsedSec = Math.floor((Date.now() - startMs) / 1000);
      var tc = document.getElementById("timerChip");
      if(tc) tc.textContent = fmtTime(elapsedSec);
    }, 500);
  }
  function stopTimer(){
    if(timerId){ clearInterval(timerId); timerId = null; }
  }
  function resetTimer(){
    stopTimer();
    elapsedSec = 0;
    startMs = null;
    timerDone = false;
    var tc = document.getElementById("timerChip");
    if(tc) tc.textContent = "00:00";
  }
  function updateStreak(ok){
    if(!isSpeed) return;
    if(ok){ streak++; if(streak > bestStreak) bestStreak = streak; }
    else { streak = 0; }
    var sc = document.getElementById("streakChip");
    if(sc){
      sc.innerHTML = "🔥 <span class='streak-label'>連對 </span>" + streak;
      sc.title = "目前連對 " + streak + "（最高 " + bestStreak + "）";
      if(ok){
        sc.classList.remove("pop");
        void sc.offsetWidth;
        sc.classList.add("pop");
      }
    }
  }

  /* Speech TTS (desktop + mobile safe) */
  var speechToast = null;
  function speechUnsupported(){
    try{
      if(speechToast) return;
      speechToast = el("div", "speech-note", "此環境無法播放語音朗讀：請使用支援 Web Speech API 的瀏覽器。");
      document.body.appendChild(speechToast);
      setTimeout(function(){ try{ if(speechToast){ speechToast.remove(); speechToast = null; } }catch(e){} }, 4800);
    }catch(e){}
  }
  function speak(text){
    try{
      if(!text || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined"){
        if(text) speechUnsupported();
        return;
      }
      var s = window.speechSynthesis;
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = "en-US";
      u.rate = 0.92;
      try{
        var vs = s.getVoices ? s.getVoices() : [];
        var v = null;
        for(var i = 0; i < vs.length; i++){ if(/^en[-_]?US/i.test(vs[i].lang || "")){ v = vs[i]; break; } }
        if(!v){ for(i = 0; i < vs.length; i++){ if(/^en/i.test(vs[i].lang || "")){ v = vs[i]; break; } } }
        if(v) u.voice = v;
      }catch(e1){}
      var np = (navigator && navigator.platform) ? navigator.platform : "";
      var touch = ("ontouchstart" in window) || ((navigator.maxTouchPoints || 0) > 0);
      var iOS = /iP(hone|ad|od)/.test(np) || (np === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
      s.cancel();
      s.speak(u);
      if(!iOS && !touch){
        try{ if(!s.paused){ s.pause(); s.resume(); } }catch(e2){}
      }
    }catch(e){}
  }
  (function(){
    if(!window.speechSynthesis) return;
    try{
      if(window.speechSynthesis.getVoices) window.speechSynthesis.getVoices();
      if(window.speechSynthesis.addEventListener){
        window.speechSynthesis.addEventListener("voiceschanged", function(){
          try{ window.speechSynthesis.getVoices(); }catch(e){}
        });
      }
    }catch(e){}
  })();

  /* Helpers for cloze sentences */
  function splitSents(text){
    var t = String(text || "");
    var chunks = [];
    var start = 0;
    var inTag = false;
    var inlineSpanDepth = 0;
    for(var i = 0; i < t.length; i++){
      var c = t.charAt(i);
      if(c === "<"){
        inTag = true;
        var tagTail = t.slice(i, i + 80);
        if(/^<span\b[^>]*>/i.test(tagTail) && !/^<span\b[^>]*\/>/i.test(tagTail)){
          inlineSpanDepth++;
        } else if(/^<\/span\b\s*>/i.test(tagTail) && inlineSpanDepth > 0){
          inlineSpanDepth--;
        }
        continue;
      }
      if(inTag){
        if(c === ">") inTag = false;
        continue;
      }
      if(inlineSpanDepth > 0) continue;
      if(c === "." || c === "!" || c === "?"){
        if(c === "."){
          var chPrev = i > 0 ? t.charAt(i - 1) : "";
          var chNext = i + 1 < t.length ? t.charAt(i + 1) : "";
          if(/[A-Za-z0-9]/.test(chPrev) && /[A-Za-z0-9]/.test(chNext)) continue;
          var back6 = t.slice(Math.max(0, i - 6), i);
          if(/\b(?:Mr|Mrs|Ms|Dr|Prof|St|No|vs|etc|adj|adv|vt|vi|phr|prep|conj|e\.g|i\.e)$/i.test(back6)) continue;
          var back2 = t.slice(Math.max(0, i - 2), i);
          if(/\b[A-Z]$/.test(back2)) continue;
        }
        var prev = t.slice(Math.max(0, i - 12), i);
        if(/[0-9]+__$/.test(prev)){
          var nx = t.slice(i + 1).replace(/^\s+/, "");
          if(nx && /^[a-z,]/.test(nx)) continue;
        }
        i++;
        while(i < t.length && /[.!?]/.test(t.charAt(i))) i++;
        var ch = t.slice(start, i).trim().replace(/\s+/g, " ");
        if(ch) chunks.push(ch);
        start = i;
        i--;
      }
    }
    var tail = t.slice(start).trim().replace(/\s+/g, " ");
    if(tail) chunks.push(tail);
    return chunks;
  }
  function badgeClean(s){
    return String(s).replace(/<span class='bk'>（\d+）<\/span>\.(?=\s*[a-z,])/g, function(m){ return m.slice(0, -1); });
  }
  function sentenceWithBlank(text, no, ans){
    var chs = splitSents(text);
    var ch = "";
    for(var i = 0; i < chs.length; i++){
      if(chs[i].indexOf("__" + no + "__") >= 0){ ch = chs[i]; break; }
    }
    if(!ch) return "";
    ch = String(ch).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    ch = ch.replace(new RegExp("__" + no + "__\\.(?=\\s*[a-z,])"), "__" + no + "__");
    return ch.replace(new RegExp("__" + no + "__", "g"), ans || "").replace(/\s+/g, " ").trim();
  }
  function refSentHTML(text, no){
    var chs = splitSents(text);
    var idx = -1;
    for(var i = 0; i < chs.length; i++){
      if(chs[i].indexOf("__" + no + "__") >= 0){ idx = i; break; }
    }
    if(idx < 0) return "";
    var cur = chs[idx].replace(/__(\d+)__/g, function(m, n){ return "<span class='bk'>（" + n + "）</span>"; });
    var out = "";
    if(idx > 0 && /^\s*__\d+__/.test(chs[idx])){
      var prev = chs[idx - 1].replace(/__(\d+)__/g, function(m, n){ return "<span class='bk'>（" + n + "）</span>"; });
      out += "<span class='ctx-prev'>" + badgeClean(prev) + "</span>";
    }
    out += "<span class='ctx-cur'>" + badgeClean(cur) + "</span>";
    return out;
  }
  function fullSentence(q){
    if(q.speakText) return q.speakText;
    if(q.en && q.blanks){
      return q.en.replace(/\(\((\d+)\)\)/g, function(m, n){ return (q.blanks[+n] || {}).ans || ""; });
    }
    if(q.type === "vocab") return q.word || "";
    if(q.type === "word" && q.sent){
      var s = String(q.sent).replace(/<span class='hint'>[^<]*<\/span>/g, q.answer || "");
      return s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    }
    if(q.type === "word" && q.answer) return q.answer;
    if(q.type === "match") return q.answer || "";
    if(q.type === "sentence") return q.answer || "";
    return String(q.stem || "").replace(/_{2,}/g, q.answer || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }

  function goToQuestion(card, no){
    var box = null;
    [].forEach.call(card.querySelectorAll(".q"), function(b){
      var qno = b.querySelector(".qno");
      if(!qno) return;
      if(String(qno.textContent || "").replace(/\s+/g, "") === no + ".") box = b;
    });
    if(!box) return;
    box.scrollIntoView({behavior: "smooth", block: "start"});
    expandEx(box);
    box.classList.add("jump-hl");
    setTimeout(function(){ box.classList.remove("jump-hl"); }, 1400);
  }
  function highlightSentence(box, no){
    var card = box.parentElement;
    if(!card) return;
    var target = null;
    [].forEach.call(card.querySelectorAll(".passage"), function(pa){
      if(!target) target = pa.querySelector("span[data-no='" + no + "']");
    });
    if(!target) return;
    [].forEach.call(card.querySelectorAll(".passage .sent"), function(s){ s.classList.remove("hl"); });
    target.classList.add("hl");
    clearTimeout(target._hlTimer);
    target._hlTimer = setTimeout(function(){ target.classList.remove("hl"); }, 3500);
  }

  /* Explanation Panel */
  function exBlock(cls, title, text){
    var b = el("div", "ex-block " + cls);
    b.appendChild(el("h4", null, title));
    b.appendChild(el("p", null, text || "—"));
    return b;
  }
  function exPanel(q){
    var exObj = q.ex || {};
    var ex = el("div", "ex");
    var grid = el("div", "ex-grid");
    var ans = "";
    if(q.type === "sentence" && q.answer) ans = q.answer;
    else if(q.type === "vocab" && q.word) ans = q.word + " — " + (q.answer || "");
    else if(q.type === "word" && q.answer) ans = q.answer;
    else if(q.type === "match" && q.answer) ans = (q.code ? q.code + ". " : "") + q.answer;
    else if(q.type === "fill" && q.en && q.blanks){
      ans = String(q.en).replace(/\(\((\d+)\)\)/g, function(m, n){
        return q.blanks[+n] ? "<b>" + q.blanks[+n].ans + "</b>" : m;
      });
    } else if((q.type === "choice" || q.type === "cloze") && q.answer){
      ans = (q.options && typeof q.ans === "number" ? String.fromCharCode(65 + q.ans) + ". " : "") + q.answer;
    } else if(q.type === "tf"){
      ans = q.ans ? "True（正確）" : "False（錯誤）";
    }
    if(ans) grid.appendChild(exBlock("ans", "正確答案", ans));
    grid.appendChild(exBlock("clue", "解題線索", exObj.clue));
    if((q.type === "choice" || q.type === "cloze") && q.options && exObj.opts_trans && exObj.opts_trans.length){
      var rows = q.options.map(function(o, i){
        return "<b>" + String.fromCharCode(65 + i) + ".</b> " + o + (exObj.opts_trans[i] ? " ／ " + exObj.opts_trans[i] : "");
      }).join("<br>");
      grid.appendChild(exBlock("opts", "選項解析", rows));
    }
    grid.appendChild(exBlock("words", "重要字詞", exObj.words));
    grid.appendChild(exBlock("grammar", "文法句型", exObj.grammar));
    if((q.type === "choice" || q.type === "cloze") && exObj.why){
      grid.appendChild(exBlock("why", "為何不選其他選項", exObj.why));
    }
    grid.appendChild(exBlock("trans", "中文翻譯", exObj.trans));
    ex.appendChild(grid);
    var tg = el("button", "toggle-ex", "查看詳解 ▾");
    tg.type = "button";
    tg.onclick = function(){
      ex.classList.toggle("show");
      tg.textContent = ex.classList.contains("show") ? "收合詳解 ▴" : "查看詳解 ▾";
    };
    ex.appendChild(tg);
    return ex;
  }
  function expandEx(box){
    var ex = box.querySelector(".ex");
    var tg = box.querySelector(".toggle-ex");
    if(ex && !ex.classList.contains("show")) ex.classList.add("show");
    if(tg) tg.textContent = "收合詳解 ▴";
  }
  function showResult(rbox, ok, msg){
    rbox.className = "qresult show " + (ok ? "good" : "bad");
    rbox.innerHTML = msg;
  }
  function showInfo(rbox, msg){
    rbox.className = "qresult show info";
    rbox.innerHTML = msg;
  }

  function markResult(box, rbox, q, ok, ansText, customPts){
    startTimer();
    var already = box.dataset.graded === "1";
    box.dataset.graded = "1";
    var earned = (typeof customPts === "number") ? customPts : (ok ? q.pts : 0);
    var prev = results[q.id];
    if(prev) score -= prev.pts;
    results[q.id] = {ok: ok, pts: earned};
    score += earned;
    if(!already) updateStreak(ok);
    updateScore();
    if(ok){
      showResult(rbox, true, "答對了，得 " + earned + " 分。");
    } else {
      showResult(rbox, false, "答錯了。正確答案：" + (ansText || q.answer));
    }
    expandEx(box);
    if(isSpeed && Object.keys(results).length >= totalGradableQuestions && totalGradableQuestions > 0){
      timerDone = true;
      stopTimer();
    }
  }

  function renderWordBank(bank){
    if(!bank || !bank.length) return null;
    var wb = el("div", "wordbank");
    wb.appendChild(el("div", "wordbank-title", "參考字詞庫（Word Bank）"));
    var grid = el("div", "wb-grid");
    bank.forEach(function(item){
      var pill = el("span", "wb-item");
      if(typeof item === "string"){
        pill.textContent = item;
      } else {
        pill.innerHTML = "<span class='wb-code'>" + item.code + ".</span>" + item.word + (item.zh ? " <span style='color:#64748b;font-weight:400'>(" + item.zh + ")</span>" : "");
      }
      grid.appendChild(pill);
    });
    wb.appendChild(grid);
    return wb;
  }

  function renderQ(sec, q){
    q.type = sec.type;
    q.sec = sec.id;
    q.secTitle = sec.title;

    var box = el("div", "q");
    box.setAttribute("data-qid", q.id);

    var head = el("div", "qhead");
    head.appendChild(el("span", "qno", q.no + "."));
    var dispPts = q.pts * (q.blanks ? q.blanks.length : 1);
    head.appendChild(el("span", "qpts", dispPts + " 分"));
    box.appendChild(head);

    var body = el("div", "qbody");
    var ctrl = el("div", "qctrl");
    var rbox = el("div", "qresult");

    if(sec.type === "choice" || sec.type === "cloze"){
      var stemText = q.stem || (sec.type === "cloze" ? q.refSent : "");
      if(stemText){
        body.appendChild(el("p", "qstem" + (sec.type === "cloze" && !q.stem ? " refsent" : ""), stemText));
      }
      var opts = el("div", q.compact ? "opts compact" : "opts");
      var selected = -1;
      (q.options || []).forEach(function(opt, i){
        var o = el("div", "opt");
        o.innerHTML = "<span class='ol'>" + String.fromCharCode(65 + i) + ".</span>" + opt;
        o.onclick = function(){
          if(box.dataset.graded === "1") return;
          Array.prototype.forEach.call(opts.children, function(c){ c.classList.remove("sel"); });
          o.classList.add("sel");
          selected = i;
        };
        opts.appendChild(o);
      });
      body.appendChild(opts);
      var chk = el("button", "btn btn-check", "檢查答案");
      chk.type = "button";
      chk.onclick = function(){
        if(sec.type === "cloze") highlightSentence(box, q.no);
        if(selected < 0){
          showInfo(rbox, "尚未選擇答案。可先查看下方詳解，再作答計分。");
          expandEx(box);
          return;
        }
        speak(fullSentence(q));
        var ok = (selected === q.ans);
        var label = String.fromCharCode(65 + q.ans) + ". " + (q.options[q.ans] || q.answer);
        markResult(box, rbox, q, ok, label);
        Array.prototype.forEach.call(opts.children, function(c, i){
          c.classList.remove("sel");
          if(i === q.ans) c.classList.add("correct");
          else if(i === selected && !ok) c.classList.add("wrong");
        });
      };
      ctrl.appendChild(chk);
    }
    else if(sec.type === "match"){
      if(q.prompt) body.appendChild(el("p", "qstem", q.prompt));
      var bank = sec.wordbank || [];
      var mOpts = el("div", "opts compact");
      var mSel = -1;
      bank.forEach(function(b, i){
        var code = b.code || String.fromCharCode(65 + i);
        var word = b.word || b;
        var o = el("div", "opt");
        o.setAttribute("data-code", code);
        o.innerHTML = "<span class='ol'>" + code + ".</span>" + (q.hideWordInOpts ? "" : word);
        o.onclick = function(){
          if(box.dataset.graded === "1") return;
          Array.prototype.forEach.call(mOpts.children, function(c){ c.classList.remove("sel"); });
          o.classList.add("sel");
          mSel = i;
        };
        mOpts.appendChild(o);
      });
      body.appendChild(mOpts);
      var mChk = el("button", "btn btn-check", "檢查答案");
      mChk.type = "button";
      mChk.onclick = function(){
        if(mSel < 0){ showInfo(rbox, "尚未選擇代號，請先點選選項。"); expandEx(box); return; }
        var chosenCode = bank[mSel].code || String.fromCharCode(65 + mSel);
        var ok = (norm(chosenCode) === norm(q.code));
        speak(q.answer || "");
        markResult(box, rbox, q, ok, q.code + ". " + q.answer);
        Array.prototype.forEach.call(mOpts.children, function(c){
          c.classList.remove("sel");
          var cc = c.getAttribute("data-code");
          if(norm(cc) === norm(q.code)) c.classList.add("correct");
          else if(norm(cc) === norm(chosenCode) && !ok) c.classList.add("wrong");
        });
      };
      ctrl.appendChild(mChk);
    }
    else if(sec.type === "tf"){
      body.appendChild(el("p", "qstem", q.stem || ""));
      var tfOpts = el("div", "opts compact");
      var tfSel = null;
      [{v: true, label: "True（正確）"}, {v: false, label: "False（錯誤）"}].forEach(function(item){
        var o = el("div", "opt", item.label);
        o.onclick = function(){
          if(box.dataset.graded === "1") return;
          Array.prototype.forEach.call(tfOpts.children, function(c){ c.classList.remove("sel"); });
          o.classList.add("sel");
          tfSel = item.v;
        };
        tfOpts.appendChild(o);
      });
      body.appendChild(tfOpts);
      var tfChk = el("button", "btn btn-check", "檢查答案");
      tfChk.type = "button";
      tfChk.onclick = function(){
        if(tfSel === null){ showInfo(rbox, "請先選擇 True 或 False。"); expandEx(box); return; }
        var ok = (tfSel === !!q.ans);
        markResult(box, rbox, q, ok, q.ans ? "True" : "False");
        Array.prototype.forEach.call(tfOpts.children, function(c, idx){
          c.classList.remove("sel");
          var val = (idx === 0);
          if(val === !!q.ans) c.classList.add("correct");
          else if(val === tfSel && !ok) c.classList.add("wrong");
        });
      };
      ctrl.appendChild(tfChk);
    }
    else if(sec.type === "vocab"){
      body.appendChild(el("p", "qstem", "請寫出「<b>" + q.answer + "</b>」的英文。"));
      var vinp = el("input");
      vinp.type = "text";
      vinp.placeholder = "輸入英文單字";
      vinp.addEventListener("keydown", function(e){ if(e.key === "Enter") vchk.click(); });
      body.appendChild(vinp);
      var vchk = el("button", "btn btn-check", "檢查答案");
      vchk.type = "button";
      vchk.onclick = function(){
        var v = vinp.value.trim();
        if(!v){ showInfo(rbox, "尚未輸入答案。可先查看詳解，作答後即可計分。"); expandEx(box); return; }
        speak(q.word);
        var ok = hasAny(v, [q.word].concat(q.accept_en || []));
        vinp.style.borderColor = ok ? "#16a34a" : "#dc2626";
        markResult(box, rbox, q, ok, q.word + "（" + q.answer + "）");
      };
      ctrl.appendChild(vchk);
    }
    else if(sec.type === "word"){
      if(q.cue){
        var cc = el("div", "cue-card");
        cc.innerHTML = "<div class='cue-emoji'>" + (q.cue.emoji || "💡") + "</div>" +
          "<div class='cue-text'><strong>" + (q.cue.title || "") + "</strong>" + (q.cue.desc || "") + "</div>";
        body.appendChild(cc);
      }
      if(q.sent){
        var sentHtml = String(q.sent).replace(/<span class='hint'>([a-zA-Z]+)\s+([a-zA-Z]+)<\/span>/g, function(m, a, b){
          var missing = Math.max(1, (q.answer || "").length - a.length - b.length);
          return "<span class='hint'>" + a + "</span><span class='uhint'>" + new Array(missing + 1).join("_") + "</span><span class='hint'>" + b + "</span>";
        });
        body.appendChild(el("p", "qstem", sentHtml));
      }
      var winp = el("input");
      winp.type = "text";
      winp.placeholder = q.placeholder || "輸入完整英文單字";
      winp.addEventListener("keydown", function(e){ if(e.key === "Enter") wchk.click(); });
      body.appendChild(winp);
      var wchk = el("button", "btn btn-check", "檢查答案");
      wchk.type = "button";
      wchk.onclick = function(){
        var v = winp.value.trim();
        if(!v){ showInfo(rbox, "尚未輸入答案。可先查看詳解，作答後即可計分。"); expandEx(box); return; }
        speak(fullSentence(q));
        var ok = hasAny(v, q.accept || [q.answer]);
        winp.style.borderColor = ok ? "#16a34a" : "#dc2626";
        markResult(box, rbox, q, ok);
      };
      ctrl.appendChild(wchk);
    }
    else if(sec.type === "fill"){
      body.appendChild(el("p", "qstem", "【中文】" + q.cn));
      var html = String(q.en).replace(/\(\((\d+)\)\)/g, function(m, n){
        var b = q.blanks[+n];
        var letters = [];
        var lm, lre = /\(([^)]+)\)/g;
        while((lm = lre.exec(b.label || ""))) letters.push(lm[1]);
        var fragA = letters[0] || "";
        var fragB = letters.length > 1 ? letters.slice(1).join("") : "";
        var missing = Math.max(2, (b.ans || "").length - fragA.length - fragB.length);
        var shown = fragA + new Array(missing + 1).join("_") + fragB;
        return " <span class='bblank'>" + shown + "</span> ";
      });
      body.appendChild(el("p", "qstem", html));
      var abox = el("div", "fbox");
      q.blanks.forEach(function(b, n){
        abox.appendChild(el("span", "lbl", "(" + (n + 1) + ")"));
        var inp = el("input", "inline-in");
        inp.type = "text";
        inp.placeholder = b.label ? b.label.replace(/[()]/g, "") + "..." : "";
        inp.style.width = Math.min(200, Math.max(88, (b.ans || "").length * 13)) + "px";
        inp.setAttribute("data-blank", String(n));
        abox.appendChild(inp);
      });
      body.appendChild(abox);
      var fchk = el("button", "btn btn-check", "檢查答案");
      fchk.type = "button";
      fchk.onclick = function(){
        var ins = abox.querySelectorAll("input[data-blank]");
        var emptyAll = true;
        ins.forEach(function(ip){ if(ip.value.trim()) emptyAll = false; });
        if(emptyAll){ showInfo(rbox, "尚未輸入答案。可先查看詳解，再作答計分。"); expandEx(box); return; }
        speak(fullSentence(q));
        var nOk = 0;
        ins.forEach(function(ip){
          var b = q.blanks[+ip.dataset.blank];
          var ok = hasAny(ip.value, b.accept || [b.ans]);
          if(ok) nOk++;
          ip.style.borderColor = ok ? "#16a34a" : "#dc2626";
        });
        var allOk = (nOk === q.blanks.length);
        var pts = nOk * q.pts;
        markResult(box, rbox, q, allOk, q.blanks.map(function(b){ return b.ans; }).join(" / "), pts);
        if(!allOk && nOk > 0){
          rbox.innerHTML = "答對 " + nOk + " / " + q.blanks.length + " 格，得 " + pts + " 分。正確答案：" + q.blanks.map(function(b){ return b.ans; }).join(" / ");
        }
      };
      ctrl.appendChild(fchk);
    }
    else if(sec.type === "sentence"){
      body.appendChild(el("p", "qstem", q.task));
      var ta = el("textarea");
      ta.placeholder = "請寫下完整的英文句子";
      body.appendChild(ta);
      var schk = el("button", "btn btn-check", "檢查答案");
      schk.type = "button";
      schk.onclick = function(){
        var v = ta.value.trim();
        if(!v){ showInfo(rbox, "尚未寫下句子。可先查看詳解，再作答計分。"); expandEx(box); return; }
        speak(q.answer);
        var ok = hasAny(v, q.accept || [q.answer]);
        if(ok){
          markResult(box, rbox, q, true);
        } else {
          markResult(box, rbox, q, false, q.answer);
          var note = el("div", "", "（若你的寫法文法正確、語意相同，也可自行核對後切換得分：）");
          note.style.marginTop = "6px";
          note.style.fontWeight = "400";
          note.style.fontSize = "13px";
          var self = el("div", "qctrl");
          var y = el("button", "btn btn-ok", "我寫對了");
          var n = el("button", "btn btn-bad", "我寫錯了");
          y.type = "button"; n.type = "button";
          y.onclick = function(){ markResult(box, rbox, q, true); };
          n.onclick = function(){ markResult(box, rbox, q, false); };
          self.appendChild(y); self.appendChild(n);
          rbox.appendChild(note);
          rbox.appendChild(self);
        }
      };
      ctrl.appendChild(schk);
    }

    var ttsBtn = el("button", "btn btn-tts", "🔊 朗讀");
    ttsBtn.type = "button";
    ttsBtn.onclick = function(){ speak(fullSentence(q)); };
    ctrl.appendChild(ttsBtn);

    box.appendChild(body);
    box.appendChild(ctrl);
    box.appendChild(rbox);
    box.appendChild(exPanel(q));

    var corr = el("div", "correction-lines", "<div>訂正與筆記：</div><div class='corr-line'></div><div class='corr-line'></div>");
    box.appendChild(corr);
    return box;
  }

  function renderReadAloudSection(sec, card){
    (sec.items || []).forEach(function(item){
      var row = el("div", "ra-item");
      var head = el("div", "ra-head");
      head.appendChild(el("span", "ra-title", item.title || ""));
      var btn = el("button", "btn btn-tts", "🔊 朗讀本段");
      btn.type = "button";
      btn.onclick = function(){ speak(item.en); };
      head.appendChild(btn);
      row.appendChild(head);
      row.appendChild(el("p", "ra-en", item.en || ""));
      if(item.zh) row.appendChild(el("p", "ra-zh", item.zh));
      card.appendChild(row);
    });
  }

  function questionById(qid){
    var found = null;
    DATA.sections.forEach(function(sec){
      if(sec.type === "readaloud") return;
      var list = sec.type === "cloze"
        ? (sec.passages || []).reduce(function(acc, p){ return acc.concat(p.questions || []); }, [])
        : (sec.questions || []);
      list.forEach(function(q){ if(q.id === qid) found = q; });
    });
    return found;
  }
  function sectionScore(secId){
    var tot = 0;
    Object.keys(results).forEach(function(k){
      var q = questionById(k);
      if(q && q.sec === secId) tot += results[k].pts;
    });
    return tot;
  }

  function updateScore(){
    var sEl = document.getElementById("score");
    if(sEl) sEl.textContent = score;
    var p = total ? Math.round(score / total * 100) : 0;
    var pb = document.getElementById("pbar");
    if(pb) pb.style.width = p + "%";
    DATA.sections.forEach(function(sec){
      if(sec.type === "readaloud") return;
      var ss = sectionScore(sec.id);
      var sNode = document.getElementById("ss-" + sec.id);
      if(sNode) sNode.textContent = ss;
      var chip = document.getElementById("chip-" + sec.id);
      if(chip){
        var scoreSpan = chip.querySelector(".chip-sc");
        if(scoreSpan) scoreSpan.textContent = ss + "/" + sec.points;
        if(ss >= sec.points && sec.points > 0) chip.classList.add("ok");
        else chip.classList.remove("ok");
      }
    });
  }

  function closeDrawer(){
    var dr = document.getElementById("secchipsDrawer");
    var jb = document.getElementById("jumpToggleBtn");
    if(dr) dr.classList.remove("open");
    if(jb) jb.setAttribute("aria-expanded", "false");
  }

  function buildChips(){
    var c = document.getElementById("secchips");
    if(!c) return;
    c.innerHTML = "";
    DATA.sections.forEach(function(sec){
      var ch = el("button", "chip");
      ch.type = "button";
      ch.id = "chip-" + sec.id;
      var label = sec.shortTitle || sec.title;
      if(sec.type === "readaloud"){
        ch.innerHTML = "<span>" + label + "</span><span class='chip-sc' style='opacity:.7'>朗讀</span>";
      } else {
        ch.innerHTML = "<span>" + label + "</span><span class='chip-sc'>0/" + sec.points + "</span>";
      }
      ch.onclick = function(){
        closeDrawer();
        var target = document.getElementById(sec.id);
        if(target) target.scrollIntoView({behavior: "smooth", block: "start"});
      };
      c.appendChild(ch);
    });
  }

  function updateChipActive(){
    var mark = null;
    DATA.sections.forEach(function(sec){
      var target = document.getElementById(sec.id);
      var ch = document.getElementById("chip-" + sec.id);
      if(!target || !ch) return;
      if(target.getBoundingClientRect().top <= 110) mark = ch;
    });
    document.querySelectorAll("#secchips .chip").forEach(function(ch){
      if(ch === mark) ch.classList.add("on");
      else ch.classList.remove("on");
    });
  }

  function renderApp(){
    var app = document.getElementById("app");
    total = 0;
    totalGradableQuestions = 0;

    DATA.sections.forEach(function(sec){
      var card = el("section", "card");
      card.id = sec.id;
      var head = el("div", "sec-head");
      head.appendChild(el("h2", null, sec.title));
      if(sec.subtitle) head.appendChild(el("p", "sub", sec.subtitle));
      if(sec.type !== "readaloud"){
        head.appendChild(el("span", "sec-score", "得分 <b id='ss-" + sec.id + "'>0</b>/" + sec.points));
        total += (sec.points || 0);
      }
      card.appendChild(head);

      if(sec.wordbank && sec.wordbank.length){
        card.appendChild(renderWordBank(sec.wordbank));
      }

      if(sec.type === "readaloud"){
        renderReadAloudSection(sec, card);
      } else if(sec.type === "cloze"){
        (sec.passages || []).forEach(function(pg){
          var pass = el("div", "passage");
          var pt = el("div", "ptitle", "<span>" + (pg.title || "閱讀文章") + "</span>" + (pg.date ? "<span class='pdate'>" + pg.date + "</span>" : ""));
          pass.appendChild(pt);
          var isRichBlock = /<(?:div|table|ul|ol|p|blockquote|figure|svg)\b/i.test(String(pg.text || ""));
          var pEl;
          if(isRichBlock){
            var richHtml = String(pg.text || "").replace(/__(\d+)__/g, function(m, n){ return "<span class='bk'>（" + n + "）</span>"; });
            pEl = el("div", "passage-rich", badgeClean(richHtml));
          } else {
            var text = splitSents(pg.text).map(function(ch){
              var no = (ch.match(/__(\d+)__/) || [])[1];
              var html = ch.replace(/__(\d+)__/g, function(m, n){ return "<span class='bk'>（" + n + "）</span>"; });
              return "<span class='sent'" + (no ? " data-no='" + no + "'" : "") + ">" + badgeClean(html) + "</span>";
            }).join(" ");
            pEl = el("p", null, text);
          }
          pass.appendChild(pEl);
          [].forEach.call(pEl.querySelectorAll(".bk"), function(bk){
            var n = parseInt(String(bk.textContent || "").replace(/[^0-9]+/g, ""), 10);
            if(!n) return;
            bk.classList.add("bk-link");
            bk.title = "跳到第 " + n + " 題解析";
            bk.onclick = function(){ goToQuestion(card, n); };
          });
          card.appendChild(pass);
          (pg.questions || []).forEach(function(q){
            q.speakText = sentenceWithBlank(pg.text, q.no, q.answer || (q.options ? q.options[q.ans] : ""));
            q.refSent = refSentHTML(pg.text, q.no);
            card.appendChild(renderQ(sec, q));
            totalGradableQuestions++;
          });
        });
      } else {
        (sec.questions || []).forEach(function(q){
          card.appendChild(renderQ(sec, q));
          totalGradableQuestions++;
        });
      }
      app.appendChild(card);
    });

    document.getElementById("total").textContent = total;
    var pt = document.getElementById("printTotal");
    if(pt) pt.textContent = total;
    buildChips();
    updateChipActive();
  }

  function revealAll(){
    document.querySelectorAll("#app .q").forEach(function(box){
      var q = questionById(box.dataset.qid);
      if(!q) return;
      expandEx(box);
      var ins = box.querySelectorAll("input[type=text], textarea");
      if(q.type === "vocab"){ if(ins[0]) ins[0].value = q.word; }
      else if(q.type === "word"){ if(ins[0]) ins[0].value = q.answer; }
      else if(q.type === "fill"){
        box.querySelectorAll("input[data-blank]").forEach(function(ip){
          ip.value = q.blanks[+ip.dataset.blank].ans;
        });
      }
      else if(q.type === "sentence"){ if(ins[0]) ins[0].value = q.answer; }
      else if(q.type === "choice" || q.type === "cloze"){
        box.querySelectorAll(".opt").forEach(function(o, i){ if(i === q.ans) o.classList.add("correct"); });
      }
      else if(q.type === "match"){
        box.querySelectorAll(".opt").forEach(function(o){
          if(norm(o.getAttribute("data-code")) === norm(q.code)) o.classList.add("correct");
        });
      }
      else if(q.type === "tf"){
        box.querySelectorAll(".opt").forEach(function(o, idx){
          if((idx === 0) === !!q.ans) o.classList.add("correct");
        });
      }
    });
  }

  function resetAll(){
    score = 0;
    results = {};
    streak = 0;
    bestStreak = 0;
    resetTimer();
    var sc = document.getElementById("streakChip");
    if(sc) sc.innerHTML = "🔥 <span class='streak-label'>連對 </span>0";
    document.querySelectorAll("#app .q").forEach(function(box){
      box.dataset.graded = "";
      box.querySelectorAll("input[type=text], textarea").forEach(function(i){ i.value = ""; i.style.borderColor = ""; });
      box.querySelectorAll(".opt").forEach(function(o){ o.className = "opt"; });
      var r = box.querySelector(".qresult");
      if(r){ r.className = "qresult"; r.innerHTML = ""; }
      var ex = box.querySelector(".ex");
      if(ex) ex.classList.remove("show");
      var tg = box.querySelector(".toggle-ex");
      if(tg) tg.textContent = "查看詳解 ▾";
    });
    updateScore();
  }

  function cleanupPrintClasses(){
    document.body.classList.remove("print-blank", "print-wrong");
    document.querySelectorAll(".print-hide").forEach(function(n){ n.classList.remove("print-hide"); });
  }
  function printBlank(){
    cleanupPrintClasses();
    closeDrawer();
    document.getElementById("printModeTitle").textContent = "空白練習卷";
    document.body.classList.add("print-blank");
    window.print();
    setTimeout(cleanupPrintClasses, 500);
  }
  function printWrongOnly(){
    cleanupPrintClasses();
    closeDrawer();
    var anyWrong = false;
    var anyGraded = Object.keys(results).length > 0;
    Object.keys(results).forEach(function(k){ if(!results[k].ok) anyWrong = true; });
    document.getElementById("printModeTitle").textContent = anyWrong ? "錯題訂正單（含四類詳解）" : "待作答／訂正練習單（含四類詳解）";
    document.body.classList.add("print-wrong");

    DATA.sections.forEach(function(sec){
      var card = document.getElementById(sec.id);
      if(!card) return;
      if(sec.type === "readaloud"){ card.classList.add("print-hide"); return; }
      var shownCount = 0;
      card.querySelectorAll(".q").forEach(function(box){
        var r = results[box.dataset.qid];
        var show = anyGraded ? (!r || !r.ok) : true;
        if(!show) box.classList.add("print-hide");
        else shownCount++;
      });
      if(shownCount === 0) card.classList.add("print-hide");
    });

    if(anyGraded && !anyWrong){
      var hasUnanswered = Object.keys(results).length < totalGradableQuestions;
      if(!hasUnanswered){
        alert("太棒了！全卷已全數答對，將為你改為列印空白複習卷。");
        cleanupPrintClasses();
        printBlank();
        return;
      }
      document.getElementById("printModeTitle").textContent = "未作答題目練習單（已答題目全數正確）";
    }
    window.print();
    setTimeout(cleanupPrintClasses, 500);
  }

  function mountExam(){
    buildShell();
    renderApp();
    updateScore();
    document.getElementById("reset").onclick = resetAll;
    document.getElementById("revealAll").onclick = revealAll;
    document.getElementById("printBlankBtn").onclick = printBlank;
    document.getElementById("printWrongBtn").onclick = printWrongOnly;

    var jb = document.getElementById("jumpToggleBtn");
    var dr = document.getElementById("secchipsDrawer");
    jb.addEventListener("click", function(e){
      e.stopPropagation();
      var open = dr.classList.toggle("open");
      jb.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", function(e){
      if(dr.classList.contains("open") && !dr.contains(e.target) && e.target !== jb){
        closeDrawer();
      }
    });

    window.addEventListener("scroll", updateChipActive, {passive: true});
    window.addEventListener("afterprint", cleanupPrintClasses);
  }

  /* Boot: Pre-render Gate Lock Check! */
  if(META.gateKey && META.unit){
    renderLoadingShell();
    fetch(META.configUrl || "../config.json", {cache: "no-store"}).then(function(r){
      if(!r.ok) return null;
      return r.json();
    }).then(function(cfg){
      if(cfg && cfg[META.gateKey] && cfg[META.gateKey][META.unit] === false){
        renderLockedShell();
      } else {
        mountExam();
      }
    }).catch(function(){
      /* Local file:// preview fallback */
      mountExam();
    });
  } else {
    mountExam();
  }
})();
