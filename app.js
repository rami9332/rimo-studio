/* Rimo Studio – app.js
   Vanilla JS, keine Bibliotheken. Wird im <head> geladen, damit das Intro
   bei wiederholten Besuchen nicht kurz aufblitzt. Alles andere läuft nach
   dem Laden des HTML. Inhalte stehen fest im HTML, JS macht nur Komfort. */
(function () {
  "use strict";

  var WHATSAPP = "491797918787";
  var EMAIL = "rami@rimo-studio.de";
  var root = document.documentElement;
  root.classList.add("js");

  // ---- Intro nur einmal pro Sitzung ----------------------------------------
  try {
    if (sessionStorage.getItem("rimoIntro")) root.classList.add("intro-seen");
    else sessionStorage.setItem("rimoIntro", "1");
  } catch (e) { /* privater Modus: Intro trotzdem zeigen */ }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(function () {
    // ---- Intro entfernen (Klick, Ende der Animation, Sicherheitsnetz) -------
    var intro = document.getElementById("intro");
    if (intro) {
      var removeIntro = function () { if (intro && intro.parentNode) intro.parentNode.removeChild(intro); intro = null; };
      if (root.classList.contains("intro-seen") || reduce.matches) removeIntro();
      else {
        intro.addEventListener("click", removeIntro);
        ["keydown", "focusin", "touchstart", "wheel"].forEach(function (ev) {
          document.addEventListener(ev, removeIntro, { once: true, passive: true });
        });
        intro.addEventListener("animationend", function (e) { if (e.target === intro) removeIntro(); });
        setTimeout(removeIntro, 4000);
      }
    }

    // ---- Mobiler Drawer ----------------------------------------------------
    var drawer = document.getElementById("drawer");
    var openBtn = document.querySelector(".menu-btn");
    var closeBtn = drawer && drawer.querySelector(".close-btn");
    var behind = document.querySelectorAll("header.top, main, footer");
    function setInert(on) {
      behind.forEach(function (el) { if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert"); });
    }
    function openDrawer() {
      drawer.hidden = false;
      setInert(true);
      document.body.classList.add("locked");
      openBtn.setAttribute("aria-expanded", "true");
      closeBtn.focus();
    }
    function closeDrawer(returnFocus) {
      drawer.hidden = true;
      setInert(false);
      document.body.classList.remove("locked");
      openBtn.setAttribute("aria-expanded", "false");
      if (returnFocus) openBtn.focus();
    }
    if (drawer && openBtn && closeBtn) {
      openBtn.addEventListener("click", openDrawer);
      closeBtn.addEventListener("click", function () { closeDrawer(true); });
      drawer.addEventListener("click", function (e) {
        if (e.target === drawer) closeDrawer(true);
        else if (e.target.closest("a")) closeDrawer(false);
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !drawer.hidden) closeDrawer(true);
      });
      window.matchMedia("(min-width: 769px)").addEventListener("change", function (m) {
        if (m.matches && !drawer.hidden) closeDrawer(false);
      });
    }

    // ---- Kapitel sanft einblenden -------------------------------------------
    var chapters = document.querySelectorAll(".chapter");
    if (reduce.matches || !("IntersectionObserver" in window)) {
      chapters.forEach(function (c) { c.classList.add("in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        });
      }, { threshold: 0, rootMargin: "0px 0px -12% 0px" });
      chapters.forEach(function (c) {
        io.observe(c);
        c.addEventListener("focusin", function () { c.classList.add("in"); });
      });
    }

    // ---- Anfrage: WhatsApp (Haupt-Button) oder E-Mail (Textlink) -----------
    var form = document.getElementById("form");
    var nameEl = document.getElementById("f-name");
    var typeEl = document.getElementById("f-type");
    var textEl = document.getElementById("f-text");
    var msg = document.getElementById("msg");
    var mailLink = document.getElementById("mail-link");

    function say(text, isError) {
      msg.textContent = text;
      msg.classList.toggle("err", !!isError);
    }
    function compose() {
      var name = nameEl.value.trim();
      var lines = ["Hallo Rami,", ""];
      lines.push(name ? "ich bin " + name + "." : "ich habe eine Anfrage.");
      lines.push("Thema: " + typeEl.value);
      var t = textEl.value.trim();
      if (t) lines.push("", t);
      return lines.join("\n");
    }
    function updateMailLink() {
      mailLink.href = "mailto:" + EMAIL +
        "?subject=" + encodeURIComponent("Anfrage: " + typeEl.value) +
        "&body=" + encodeURIComponent(compose());
    }

    // Paket-Buttons wählen das passende Thema im Formular vor
    document.querySelectorAll("[data-topic]").forEach(function (a) {
      a.addEventListener("click", function () {
        if (typeEl) { typeEl.value = a.getAttribute("data-topic"); updateMailLink(); }
      });
    });

    if (form) {
      [nameEl, typeEl, textEl].forEach(function (el) {
        el.addEventListener("input", function () {
          updateMailLink();
          if (el === nameEl && nameEl.value.trim()) { nameEl.removeAttribute("aria-invalid"); say(""); }
        });
      });
      updateMailLink();

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!nameEl.value.trim()) {
          nameEl.setAttribute("aria-invalid", "true");
          say("Bitte gib kurz deinen Namen an.", true);
          nameEl.focus();
          return;
        }
        var url = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(compose());
        var win = window.open(url, "_blank");
        if (win) win.opener = null;
        else window.location.href = url; // Popup blockiert: im selben Tab öffnen
        say("WhatsApp öffnet sich mit deiner Nachricht.");
      });
    }
  });
})();
