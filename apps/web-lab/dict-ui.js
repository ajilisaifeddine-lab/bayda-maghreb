/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 ajilisaifeddine-lab
 * This file is part of Bayda Lab. See LICENSE for the full terms.
 */
const allVocabularies = window.allVocabularies || {};

/* ============================================================
   dict-ui.js — طبقة عرض بطاقة القاموس التفاعلي (Bayda Lab)
   واجهة فقط. لا محرك، لا معجم، لا بيانات مفردات.
   كل الحقول «أماكن ظهور» تُملأ لاحقًا عند الربط.
   يُحمَّل بعد ui.js و settings.js.
   ============================================================ */

/* ---------- حالة العرض ---------- */
var DC = {
  chips: [],
  index: 0,
  pressTimer: null,
  pressFired: false,
  touchX: 0,
  touchY: 0,
  dragging: false,
  pinchStart: 0,
  scale: 1,
  mascotTaps: 0
};

/* ---------- أدوات ---------- */
function dcMode() {
  return document.body.getAttribute("data-mode") || "beginner";
}
function dcIsKid() { return dcMode() === "kid"; }
function dcIsPro() { return dcMode() === "pro"; }

function dcSfx(kind) {
  if (typeof beep !== "function") return;
  if (dcIsKid()) {
    /* صوت كرتوني: نغمتان متتاليتان */
    beep(kind === "err" ? "err" : "ok");
    setTimeout(function () { beep("tap"); }, 70);
  } else if (dcIsPro()) {
    beep("tap");
  } else {
    beep(kind || "tap");
  }
}

/* ---------- 1) شرائح المفردات (عناصر نائبة) ---------- */

var dcFilter = "beginner";
window.dcSetFilter = function(lvl) {
  dcFilter = lvl;
  document.getElementById("dc-filter-beginner")?.classList.toggle("active", lvl === "beginner");
  document.getElementById("dc-filter-all")?.classList.toggle("active", lvl === "all");
  dcRenderChips();
};

function dcRenderChips() {
  var box = document.getElementById("dict-chips");
  if (!box) return;
  var vocab = window.currentVocab || {};
  var words = Object.keys(vocab);
  var q = (document.getElementById("dc-search")?.value || "").trim().toLowerCase();
  if (q) {
    words = words.filter(w => w.toLowerCase().includes(q) || (vocab[w] && vocab[w].toLowerCase().includes(q)));
  } else if (dcFilter === "beginner") {
    words = words.slice(0, 30);
  }
  if (!words.length) {
    box.textContent = "";
    var none = document.createElement("span");
    none.style.cssText = "color:#64748b;font-size:0.9rem;padding:8px;";
    none.textContent = tx("dcNone", "لا توجد مفردات");
    box.appendChild(none);
    DC.chips = []; return;
  }
  box.textContent = "";
  words.forEach(function (w, i) {
    var b = document.createElement("button");
    b.className = "chip dc-chip dc-tap";
    b.setAttribute("data-w", w);
    b.setAttribute("data-i", String(i));
    b.textContent = w;
    box.appendChild(b);
  });
  DC.chips = box.querySelectorAll(".dc-chip");
  DC.currentWords = words;
  dcBindChips();
  dcRenderDots();
}
window.dcRenderChips = dcRenderChips;


function dcBindChips() {
  for (var i = 0; i < DC.chips.length; i++) {
    var c = DC.chips[i];

    /* نقرة واحدة */
    c.addEventListener("click", function (e) {
      if (DC.pressFired) { DC.pressFired = false; return; }
      dcRipple(e, this);
      dcOpenCard(parseInt(this.getAttribute("data-i"), 10));
    });

    /* ضغط مطوّل = نظرة سريعة */
    c.addEventListener("pointerdown", function (e) {
      var self = this;
      DC.pressFired = false;
      this.classList.add("dc-pressing");
      DC.pressTimer = setTimeout(function () {
        DC.pressFired = true;
        self.classList.remove("dc-pressing");
        dcPeek(self, e);
      }, 480);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
      c.addEventListener(ev, function () {
        clearTimeout(DC.pressTimer);
        this.classList.remove("dc-pressing");
      });
    });

    /* لوحة المفاتيح */
    c.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        dcOpenCard(parseInt(this.getAttribute("data-i"), 10));
      }
    });
  }
}

/* ---------- 2) موجة النقر (Ripple) ---------- */
function dcRipple(e, node) {
  if (!node) return;
  var r = document.createElement("span");
  r.className = "dc-ripple";
  var rect = node.getBoundingClientRect();
  var size = Math.max(rect.width, rect.height) * 1.6;
  var x = (e && e.clientX ? e.clientX - rect.left : rect.width / 2) - size / 2;
  var y = (e && e.clientY ? e.clientY - rect.top : rect.height / 2) - size / 2;
  r.style.width = r.style.height = size + "px";
  r.style.left = x + "px";
  r.style.top = y + "px";
  node.appendChild(r);
  setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 620);
}

/* ---------- 3) نظرة سريعة (Long press) ---------- */
function dcPeek(node, e) {
  var old = document.getElementById("dc-peek");
  if (old) old.parentNode.removeChild(old);

  var tip = document.createElement("div");
  tip.className = "dc-peek";
  tip.id = "dc-peek";
  var tipW = document.createElement("b");
  tipW.textContent = node.getAttribute("data-w") || "+";
  var tipHint = document.createElement("span");
  tipHint.textContent = tx("dcHint", "اضغط مطوّلًا للمعاينة — التفاصيل تُفتح بالنقر");
  tip.appendChild(tipW);
  tip.appendChild(tipHint);

  var rect = node.getBoundingClientRect();
  tip.style.left = Math.max(8, rect.left) + "px";
  tip.style.top = (rect.top - 8) + "px";
  document.body.appendChild(tip);

  requestAnimationFrame(function () { tip.classList.add("show"); });
  dcSfx("tap");

  setTimeout(function () {
    tip.classList.remove("show");
    setTimeout(function () { if (tip.parentNode) tip.parentNode.removeChild(tip); }, 220);
  }, 1500);
}

/* ---------- 4) البطاقة ---------- */
/* مساحة للبطاقة (هاتف): تُصغَّر لوحتا المحرر والنتيجة بآلية اللوحات نفسها، وتعودان عند إغلاق البطاقة */
var dcShrunk = [];
var dcRoomMade = false;
function dcMakeRoom() {
  try {
    if (dcRoomMade) return;
    if (typeof isDrawerMode === "function" && isDrawerMode()) return;
    if (!window.matchMedia || !window.matchMedia("(max-width: 768px)").matches) return;
    if (typeof window.togglePane !== "function") return;
    var dp = document.getElementById("dict-pane");
    if (!dp || dp.classList.contains("hidden") || dp.classList.contains("pane-minimized")) return;
    dcRoomMade = true;
    ["editor-pane", "output-pane"].forEach(function (id) {
      var p = document.getElementById(id);
      if (!p || p.classList.contains("pane-minimized")) return;
      var b = p.querySelector('.icon-btn[onclick^="togglePane"]');
      if (!b) return;
      window.togglePane(id, b);
      dcShrunk.push([id, b]);
    });
  } catch (err) { console.error("dcMakeRoom:", err); }
}
function dcRestoreRoom() {
  try {
    dcCardState(false);
    dcRoomMade = false;
    var list = dcShrunk;
    dcShrunk = [];
    list.forEach(function (it) {
      var p = document.getElementById(it[0]);
      if (p && p.classList.contains("pane-minimized")) window.togglePane(it[0], it[1]);
    });
  } catch (err) { console.error("dcRestoreRoom:", err); }
}
window.dcRestoreRoom = dcRestoreRoom;

/* حالة البطاقة على لوحة القاموس: data-card="open" يفعّل (عبر CSS) شريط الكلمات الأفقي والبطاقة الممتدة */
function dcCardState(open) {
  try {
    var pane = document.getElementById("dict-pane");
    if (!pane) return;
    if (open) pane.setAttribute("data-card", "open");
    else pane.removeAttribute("data-card");
  } catch (err) { console.error("dcCardState:", err); }
}
/* الكلمة الحالية في الشريط: تُعلَّم وتُمرَّر إلى الوسط */
function dcMarkActive() {
  try {
    var chips = DC.chips || [];
    for (var i = 0; i < chips.length; i++) {
      if (i === DC.index) chips[i].setAttribute("aria-current", "true");
      else chips[i].removeAttribute("aria-current");
    }
    var cur = chips[DC.index];
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  } catch (err) { console.error("dcMarkActive:", err); }
}
window.dcCardState = dcCardState;
(function () {
  var w = document.getElementById("dw-word");
  if (!w || !window.MutationObserver) return;
  new MutationObserver(function () {
    var pane = document.getElementById("dict-pane");
    if (pane && pane.getAttribute("data-card") === "open") dcMarkActive();
  }).observe(w, { childList: true, characterData: true, subtree: true });
})();

/* نص المعنى في البطاقة: معرّف مفهوم (array_list) يُعنوَن "المفهوم البرمجي"، والمعنى العربي المباشر يُعرض كما هو */
function dcMeaningText(v) {
  if (typeof v !== "string" || !v) return "";
  return /^[a-z][a-z0-9_]*$/.test(v) ? tx("dcConcept", "المفهوم البرمجي: {v}", { v: v }) : v;
}

function dcOpenCard(i) {
  var card = document.getElementById("dc-card");
  if (!card) return;

  DC.index = (i < 0) ? 0 : i;

  /* إعادة ضبط الحقول إلى «مكان ظهور» فارغ */
  dcResetFields();

  /* شارة الوضع */
  var badges = document.getElementById("dc-badges");
  if (badges) {
    badges.textContent = "";
    var bMode = document.createElement("span");
    bMode.className = "dc-badge";
    bMode.textContent = dcIsKid() ? tx("dcModeKid", "وضع الطفل") : dcIsPro() ? tx("dcModePro", "وضع المحترف") : tx("dcModeBeg", "وضع المبتدئ");
    var bDia = document.createElement("span");
    bDia.className = "dc-badge dc-badge-empty";
    bDia.textContent = window.currentDialect || tx("dcGeneral", "عام");
    badges.appendChild(bMode);
    badges.appendChild(bDia);
  }

  /* عنوان الشريحة */
  var w = document.getElementById("dw-word");
  if (w) {
    var chip = DC.chips[DC.index];
    var wName = (DC.currentWords && DC.currentWords[DC.index]) || (chip ? chip.getAttribute("data-w") : "");
  w.textContent = wName;
  var ar = document.getElementById("dw-ar");
  if (ar && window.currentVocab) {
    var mv = window.currentVocab[wName];
    ar.textContent = dcMeaningText(mv);
    ar.classList.toggle("dc-empty", !mv);
    var rl=document.getElementById("dc-role"),ex=document.getElementById("dc-ex"),ds=window.BaydaEngine&&window.BaydaEngine.getDialect?window.BaydaEngine.getDialect():null;if(rl&&ds&&ds.keywords&&ds.keywords[wName]){rl.textContent=tx("dcConcept","المفهوم البرمجي: {v}").replace("{v}",ds.keywords[wName]);rl.classList.remove("dc-empty");}if(ex&&ex.classList.contains("dc-empty")&&ds&&ds.keywords){var pk=Object.keys(ds.keywords).find(function(k){return ds.keywords[k]==="print";});if(pk){ex.textContent=pk+"(\""+wName+"\")";ex.classList.remove("dc-empty");ex.dataset.src="dc-ex-fallback";}}
  }
  }

  /* حركة الدخول حسب الوضع */
  card.classList.remove("dc-in-kid", "dc-in-beginner", "dc-in-pro");
  void card.offsetWidth;
  card.classList.add("dc-in-" + dcMode());

  if (typeof openModal === "function") openModal("dict-dock");
  dcMakeRoom();
  dcCardState(true);
  var dk = document.getElementById("dict-dock");
  if (dk && dk.scrollIntoView) dk.scrollIntoView({ behavior: "smooth", block: "nearest" });
  dcSfx("open");
  dcRenderDots();
  dcApplyScale(1);
}

function dcResetFields() {
  var ids = ["dw-ar", "dc-role", "dc-js", "dc-py", "dc-ex", "dc-analogy"];
  for (var i = 0; i < ids.length; i++) {
    var n = document.getElementById(ids[i]);
    if (n) {
      n.textContent = "—";
      n.classList.add("dc-empty");
    }
  }
  var slots = document.getElementById("dc-slots");
  if (slots) {
    slots.innerHTML =
      '<div class="dc-slot dc-empty"><span>' + tx("dcSlotSym", "الرمز") + '</span><b>—</b></div>' +
      '<div class="dc-slot dc-empty"><span>' + tx("dcSlotVal", "القيمة") + '</span><b>—</b></div>' +
      '<div class="dc-slot dc-empty"><span>' + tx("dcSlotHint", "تلميح") + '</span><b>—</b></div>' +
      '<div class="dc-slot dc-empty"><span>' + tx("dcSlotCard", "بطاقة") + '</span><b>—</b></div>';
  }
}

function dcRenderDots() {
  var box = document.getElementById("dc-dots");
  if (!box) return;
  var html = "";
  for (var i = 0; i < DC.chips.length; i++) {
    html += '<i class="dc-dot' + (i === DC.index ? " on" : "") + '"></i>';
  }
  box.innerHTML = html;
}

/* ---------- 5) التنقل: سحب / أسهم ---------- */
function dcNext() { dcGo(1); }
function dcPrev() { dcGo(-1); }

function dcGo(dir) {
  var n = DC.chips.length;
  if (!n) return;
  var i = DC.index + dir;
  if (i < 0) i = n - 1;
  if (i >= n) i = 0;
  dcSlide(dir);
  setTimeout(function () { dcOpenCard(i); }, 150);
}

function dcSlide(dir) {
  var card = document.getElementById("dc-card");
  if (!card) return;
  card.classList.add(dir > 0 ? "dc-slide-l" : "dc-slide-r");
  setTimeout(function () {
    card.classList.remove("dc-slide-l", "dc-slide-r");
  }, 220);
}

function dcBindSwipe() {
  var card = document.getElementById("dc-card");
  if (!card) return;

  card.addEventListener("touchstart", function (e) {
    if (e.touches.length === 2) {
      DC.pinchStart = dcPinchDist(e.touches);
      return;
    }
    DC.touchX = e.touches[0].clientX;
    DC.touchY = e.touches[0].clientY;
    DC.dragging = true;
  }, { passive: true });

  card.addEventListener("touchmove", function (e) {
    if (e.touches.length === 2 && dcIsPro()) {
      var d = dcPinchDist(e.touches);
      var s = DC.scale * (d / (DC.pinchStart || d));
      dcApplyScale(Math.min(1.18, Math.max(0.92, s)));
      return;
    }
    if (!DC.dragging) return;
    var dx = e.touches[0].clientX - DC.touchX;
    card.style.transform = "translateX(" + (dx * 0.35) + "px)";
  }, { passive: true });

  card.addEventListener("touchend", function (e) {
    if (e.touches.length === 2) return;
    if (DC.pinchStart) { DC.scale = dcCurrentScale(); DC.pinchStart = 0; return; }
    DC.dragging = false;
    card.style.transform = "";
    var t = e.changedTouches[0];
    var dx = t.clientX - DC.touchX;
    var dy = t.clientY - DC.touchY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      dcGo(dx < 0 ? 1 : -1);
    }
  });
}

function dcPinchDist(t) {
  var dx = t[0].clientX - t[1].clientX;
  var dy = t[0].clientY - t[1].clientY;
  return Math.sqrt(dx * dx + dy * dy);
}
function dcCurrentScale() {
  var c = document.getElementById("dc-card");
  if (!c) return 1;
  var m = /scale\(([\d.]+)\)/.exec(c.style.transform || "");
  return m ? parseFloat(m[1]) : 1;
}
function dcApplyScale(s) {
  var c = document.getElementById("dc-card");
  if (!c) return;
  DC.scale = s;
  c.style.transform = "scale(" + s + ")";
}

/* ---------- 6) الثيم الفوري ---------- */
function dcQuickTheme() {
  if (typeof cycleTheme === "function") {
    cycleTheme();
    dcSfx("ok");
  }
}

/* ---------- 7) النطق ---------- */
function dcSpeak(slow){var w=document.getElementById("dw-word"),txt=w?(w.textContent||"").trim():"";if(!txt||txt==="—"){if(typeof toast==="function")toast(tx("dcNoText","لا يوجد نص بعد"));return;}if(typeof window.baydaSpeak==="function"){window.baydaSpeak(txt,{slow:!!slow});return;}if("speechSynthesis" in window){try{window.speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(txt);u.lang="ar";u.rate=slow?0.62:0.92;window.speechSynthesis.speak(u);}catch(e){}}}
function dcInsertWord(){var w=document.getElementById("dw-word"),txt=w?(w.textContent||"").trim():"";if(!txt||txt==="—")return;var lrn=document.getElementById("view-learn"),ed=document.getElementById((lrn&&lrn.style.display!=="none")?"lesson-editor":"editor");if(!ed)return;var s0=ed.selectionStart||0,s1=ed.selectionEnd||0;ed.value=ed.value.slice(0,s0)+txt+ed.value.slice(s1);ed.selectionStart=ed.selectionEnd=s0+txt.length;ed.focus();ed.dispatchEvent(new Event("input"));var dp=document.getElementById("dict-pane");if(dp)dp.removeAttribute("data-drawer");dcSfx("ok");if(typeof toast==="function")toast("📥 "+tx("dcInserted","تم الإدراج في المحرر"),1600);}
/* ---------- 8) المرشد + البيضة الفصحية (وضع الطفل) ---------- */
function dcMascotTap() {
  if (!dcIsKid()) { dcSfx("tap"); return; }
  DC.mascotTaps++;
  var m = document.getElementById("dc-mascot");
  if (m) {
    m.classList.remove("dc-hop");
    void m.offsetWidth;
    m.classList.add("dc-hop");
  }
  dcSfx("ok");
  if (DC.mascotTaps >= 5) {
    DC.mascotTaps = 0;
    dcConfetti();
    if (typeof toast === "function") toast("وجدت البيضة الفصحية! 🥚✨");
  }
}

function dcConfetti() {
  var host = document.getElementById("dict-dock");
  if (!host) return;
  var colors = ["#f43f5e", "#f59e0b", "#22c55e", "#0ea5e9", "#a855f7", "#ec4899"];
  for (var i = 0; i < 26; i++) {
    var p = document.createElement("i");
    p.className = "dc-confetti";
    p.style.left = (10 + Math.random() * 80) + "%";
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = (Math.random() * 0.35) + "s";
    p.style.setProperty("--dx", (Math.random() * 120 - 60) + "px");
    p.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
    host.appendChild(p);
    (function (n) { setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 1600); })(p);
  }
}

/* ---------- 9) الأزرار السفلية ---------- */
function dcBindActions() {
  var card = document.getElementById("dc-card");
  if (!card) return;
  card.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".dc-tap") : null;
    if (b) dcRipple(e, b);
  });
}

/* ---------- 10) تشغيل ---------- */
function dcInit() {
  dcRenderChips();
  dcBindSwipe();
  dcBindActions();

  /* إعادة الرسم عند تغيير الوضع */
  var sel = document.getElementById("mode-select");
  if (sel) {
    sel.addEventListener("change", function () {
      setTimeout(function () {
        dcRenderChips();
        var card = document.getElementById("dc-card");
        if (card) {
          card.classList.remove("dc-in-kid", "dc-in-beginner", "dc-in-pro");
          card.classList.add("dc-in-" + dcMode());
        }
      }, 60);
    });
  }

  /* دعم لوحة المفاتيح داخل البطاقة */
  document.addEventListener("keydown", function (e) {
    var modal = document.getElementById("dict-dock");
    if (!modal || !modal.classList.contains("active")) return;
    if (e.key === "ArrowLeft") dcNext();
    if (e.key === "ArrowRight") dcPrev();
    if (e.key === "Escape" && typeof closeDictCard === "function") closeDictCard();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", dcInit);
} else {
  dcInit();
}

document.getElementById("dc-search")?.addEventListener("input", () => dcRenderChips());

window.dcForceRender = function() {
    if (typeof dcRenderChips === "function") dcRenderChips();
};

/* === SW_SUGGEST_MOBILE === */
function swMountSuggest() {
  var openBtn = document.getElementById("sw-open-btn");
  var SW = window.BaydaSuggestWord;
  if (openBtn === null || SW === undefined || openBtn.dataset.swReady === "1") return;
  openBtn.dataset.swReady = "1";

  var ov = null;
  var selDialect = null;
  var syncFn = null;

  function closeModal() {
    if (ov === null) return;
    ov.remove();
    ov = null;
    document.removeEventListener("keydown", onEsc);
    openBtn.focus();
  }

  function onEsc(e) {
    if (e.key === "Escape") closeModal();
  }

  function openModal() {
    if (dcIsKid() || ov !== null) return;
    ov = document.createElement("div");
    ov.className = "swm-ov";
    ov.setAttribute("role", "presentation");

    var dlg = document.createElement("div");
    dlg.className = "swm-dialog";
    dlg.setAttribute("role", "dialog");
    dlg.setAttribute("aria-modal", "true");
    dlg.setAttribute("aria-label", "اقترح كلمة بلهجتك");

    var head = document.createElement("div");
    head.className = "swm-head";
    var h3 = document.createElement("h3");
    h3.textContent = "+ اقترح كلمة أو تصحيحاً";
    var xBtn = document.createElement("button");
    xBtn.type = "button";
    xBtn.className = "swm-x";
    xBtn.setAttribute("aria-label", "إغلاق");
    xBtn.textContent = "×";
    xBtn.addEventListener("click", closeModal);
    head.appendChild(h3);
    head.appendChild(xBtn);
    dlg.appendChild(head);

    var rule = document.createElement("p");
    rule.className = "swm-rule";
    rule.textContent = "حروف عربية/لاتينية/تيفيناغ وأرقام الفرانكو فقط (2–32 حرفاً). تُمنع الروابط ووسوم HTML ورموز العمليات.";
    dlg.appendChild(rule);

    function mkField(title, el, maxLen) {
      var wrap = document.createElement("label");
      wrap.className = "swm-lbl";
      var top = document.createElement("span");
      top.className = "swm-row";
      var name = document.createElement("span");
      name.textContent = title;
      top.appendChild(name);
      var cnt = null;
      if (maxLen > 0) {
        cnt = document.createElement("span");
        cnt.className = "swm-cnt";
        cnt.textContent = "0/" + maxLen;
        top.appendChild(cnt);
      }
      wrap.appendChild(top);
      el.className = "swm-in";
      wrap.appendChild(el);
      dlg.appendChild(wrap);
      return cnt;
    }

    selDialect = document.createElement("select");
    Object.keys(SW.DIALECT_OPTION_LABELS).forEach(function (id) {
      var opt = document.createElement("option");
      opt.value = id;
      opt.textContent = SW.DIALECT_OPTION_LABELS[id];
      selDialect.appendChild(opt);
    });
    if (typeof window.currentDialect === "string" && SW.DIALECT_OPTION_LABELS[window.currentDialect]) {
      selDialect.value = window.currentDialect;
    }
    mkField("اللهجة", selDialect, 0);

    var selKind = document.createElement("select");
    Object.keys(SW.KIND_OPTION_LABELS).forEach(function (k) {
      var opt = document.createElement("option");
      opt.value = k;
      opt.textContent = SW.KIND_OPTION_LABELS[k];
      selKind.appendChild(opt);
    });
    mkField("نوع الاقتراح", selKind, 0);

    var inWord = document.createElement("input");
    inWord.type = "text";
    inWord.maxLength = SW.LIMITS.wordMax;
    inWord.placeholder = "مثال: اطبع / ktab / ⴰⵔⵓ";
    var cntWord = mkField("الكلمة المقترحة", inWord, SW.LIMITS.wordMax);

    var inConcept = document.createElement("input");
    inConcept.type = "text";
    inConcept.maxLength = SW.LIMITS.conceptMax;
    inConcept.placeholder = "مثال: print / if / while";
    var cntConcept = mkField("المفهوم أو المعنى (اختياري)", inConcept, SW.LIMITS.conceptMax);

    var inExample = document.createElement("input");
    inExample.type = "text";
    inExample.maxLength = SW.LIMITS.exampleMax;
    inExample.placeholder = "مثال: ktab salam";
    var cntExample = mkField("مثال قصير (اختياري)", inExample, SW.LIMITS.exampleMax);

    var termsLbl = document.createElement("label");
    termsLbl.className = "swm-terms";
    var inTerms = document.createElement("input");
    inTerms.type = "checkbox";
    var termsTxt = document.createElement("span");
    termsTxt.textContent = "كلمة تعليمية لائقة بلا روابط، وأوافق على رخصة AGPL-3.0.";
    termsLbl.appendChild(inTerms);
    termsLbl.appendChild(termsTxt);
    dlg.appendChild(termsLbl);

    var errEl = document.createElement("p");
    errEl.className = "swm-err";
    errEl.hidden = true;
    dlg.appendChild(errEl);

    var acts = document.createElement("div");
    acts.className = "swm-acts";
    var goLink = document.createElement("a");
    goLink.className = "swm-go disabled";
    goLink.target = "_blank";
    goLink.rel = "noopener noreferrer";
    goLink.textContent = "أكمل الحقول للمتابعة";
    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "swm-copy";
    copyBtn.textContent = "نسخ النص";
    copyBtn.disabled = true;
    acts.appendChild(goLink);
    acts.appendChild(copyBtn);
    dlg.appendChild(acts);

    var lastPreview = "";
    syncFn = function () {
      cntWord.textContent = inWord.value.trim().length + "/" + SW.LIMITS.wordMax;
      cntConcept.textContent = inConcept.value.trim().length + "/" + SW.LIMITS.conceptMax;
      cntExample.textContent = inExample.value.trim().length + "/" + SW.LIMITS.exampleMax;
      var res = SW.buildDialectWordIssueUrl({
        dialectId: selDialect.value,
        kind: selKind.value,
        word: inWord.value,
        concept: inConcept.value,
        example: inExample.value,
        termsAccepted: inTerms.checked
      });
      if (res.ok) {
        errEl.hidden = true;
        goLink.href = res.url;
        goLink.classList.remove("disabled");
        goLink.textContent = "فتح في GitHub ↗";
        copyBtn.disabled = false;
        lastPreview = res.preview;
      } else {
        var showErr = inWord.value.length > 0 || inTerms.checked;
        errEl.hidden = showErr === false;
        errEl.textContent = res.error;
        goLink.removeAttribute("href");
        goLink.classList.add("disabled");
        goLink.textContent = "أكمل الحقول للمتابعة";
        copyBtn.disabled = true;
        lastPreview = "";
      }
    };

    [selDialect, selKind, inWord, inConcept, inExample, inTerms].forEach(function (el) {
      el.addEventListener("input", syncFn);
      el.addEventListener("change", syncFn);
    });

    copyBtn.addEventListener("click", function () {
      if (lastPreview.length === 0 || navigator.clipboard === undefined) return;
      navigator.clipboard.writeText(lastPreview).then(function () {
        copyBtn.textContent = "تم النسخ ✓";
        setTimeout(function () { copyBtn.textContent = "نسخ النص"; }, 1600);
      }).catch(function () {});
    });

    ov.addEventListener("click", function (e) { if (e.target === ov) closeModal(); });
    document.addEventListener("keydown", onEsc);
    ov.appendChild(dlg);
    document.body.appendChild(ov);
    syncFn();
    inWord.focus();
  }

  openBtn.addEventListener("click", openModal);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", swMountSuggest);
else swMountSuggest();
