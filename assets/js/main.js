/* ==========================================================================
   Swasthya Homeopathy — site scripts (vanilla JS, no dependencies)
   ========================================================================== */
(function () {
  "use strict";

  var CLINIC = {
    whatsapp: "918527601627"
  };

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Current year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Sticky header state + back-to-top ---------- */
  var header = $("#siteHeader");
  var toTop = $(".to-top");
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (toTop) toTop.classList.toggle("is-visible", y > 700);
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  /* ---------- Mobile navigation ---------- */
  var toggle = $(".nav-toggle");
  var mobileNav = $("#mobileNav");
  function setNav(open, focusFirst) {
    if (!toggle || !mobileNav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileNav.classList.toggle("is-open", open);
    mobileNav.setAttribute("aria-hidden", String(!open));
    if ("inert" in mobileNav) mobileNav.inert = !open;
    document.body.classList.toggle("no-scroll", open);
    if (open && focusFirst) {
      var first = $("a", mobileNav);
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 350);
    }
  }
  if (toggle && mobileNav) {
    if ("inert" in mobileNav) mobileNav.inert = true;
    toggle.addEventListener("click", function (e) {
      // e.detail === 0 means the button was activated from the keyboard:
      // move focus into the menu for keyboard users only.
      setNav(toggle.getAttribute("aria-expanded") !== "true", e.detail === 0);
    });
    $$("a", mobileNav).forEach(function (a) { a.addEventListener("click", function () { setNav(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mobileNav.classList.contains("is-open")) { setNav(false); toggle.focus(); }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1024 && mobileNav.classList.contains("is-open")) setNav(false);
    });
  }

  /* ---------- Treatments dropdown (desktop mega menu) ---------- */
  var megaItem = $(".nav__item--mega");
  if (megaItem) {
    var caret = $(".nav__caret", megaItem);
    var megaLinks = $$(".mega a", megaItem);
    var setMega = function (open) {
      megaItem.classList.toggle("is-open", open);
      caret.setAttribute("aria-expanded", String(open));
      caret.setAttribute("aria-label", open ? "Hide treatments" : "Show all treatments");
    };

    // Click / tap / keyboard on the caret button
    caret.addEventListener("click", function (e) {
      var open = !megaItem.classList.contains("is-open");
      megaItem.classList.remove("is-closing");
      setMega(open);
      if (open && e.detail === 0 && megaLinks[0]) megaLinks[0].focus();
    });

    // Keep aria-expanded in step with mouse hover
    megaItem.addEventListener("mouseenter", function () {
      if (window.matchMedia("(hover: hover)").matches) caret.setAttribute("aria-expanded", "true");
    });
    megaItem.addEventListener("mouseleave", function () {
      megaItem.classList.remove("is-closing");
      if (!megaItem.classList.contains("is-open")) caret.setAttribute("aria-expanded", "false");
    });

    // Close when focus or a click moves outside, or on Escape
    megaItem.addEventListener("focusout", function (e) {
      if (!megaItem.contains(e.relatedTarget)) setMega(false);
    });
    document.addEventListener("click", function (e) {
      if (!megaItem.contains(e.target)) setMega(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && (megaItem.classList.contains("is-open") || megaItem.matches(":hover"))) {
        setMega(false);
        megaItem.classList.add("is-closing");
        caret.focus();
      }
    });

    // Hide the panel once a treatment is chosen (same-page links don't reload)
    megaLinks.forEach(function (a) {
      a.addEventListener("click", function () {
        setMega(false);
        megaItem.classList.add("is-closing");
        a.blur();
      });
    });
  }

  /* ---------- Treatments sub-menu inside the mobile menu ---------- */
  var mToggle = $(".mnav-toggle");
  var mSub = $("#mnavSub");
  if (mToggle && mSub) {
    mToggle.addEventListener("click", function () {
      var open = mToggle.getAttribute("aria-expanded") !== "true";
      mToggle.setAttribute("aria-expanded", String(open));
      mToggle.setAttribute("aria-label", open ? "Hide treatments" : "Show all treatments");
      mSub.classList.toggle("is-open", open);
    });
  }

  /* ---------- Scroll reveal ---------- */
  $$("[data-stagger]").forEach(function (group) {
    var step = parseInt(group.getAttribute("data-stagger"), 10) || 90;
    var cols = parseInt(group.getAttribute("data-cols"), 10) || 4;
    $$(":scope > [data-reveal]", group).forEach(function (child, i) {
      child.style.setProperty("--d", (i % cols) * step + "ms");
    });
  });

  var revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Treatments: search + category filter ---------- */
  var grid = $("#svcGrid");
  if (grid) {
    var cards = $$(".svc-card[data-cat]", grid);
    var helpCard = $("#svcHelp");
    var chips = $$(".chip[data-filter]");
    var search = $("#svcSearch");
    var count = $("#svcCount");
    var empty = $("#svcEmpty");
    var activeCat = "all";
    var query = "";

    var apply = function () {
      var shown = 0;
      cards.forEach(function (card) {
        var matchCat = activeCat === "all" || card.getAttribute("data-cat") === activeCat;
        var matchText = !query || (card.getAttribute("data-search") || "").indexOf(query) !== -1;
        var visible = matchCat && matchText;
        card.hidden = !visible;
        if (visible) { shown++; card.classList.add("is-in"); }
      });
      if (count) count.textContent = shown;
      if (empty) empty.hidden = shown > 0;
      if (helpCard) helpCard.hidden = shown === 0;
    };

    var setCat = function (cat) {
      activeCat = cat;
      chips.forEach(function (c) {
        var on = c.getAttribute("data-filter") === cat;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-pressed", String(on));
      });
      apply();
    };

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () { setCat(chip.getAttribute("data-filter")); });
    });

    if (search) {
      search.addEventListener("input", function () {
        query = search.value.trim().toLowerCase();
        apply();
      });
    }

    $$("[data-reset-filters]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (search) search.value = "";
        query = "";
        setCat("all");
        if (search) search.focus();
      });
    });

    // Highlight a treatment linked from another page (e.g. services.html#kidney-care)
    var highlight = function () {
      var id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      var target = document.getElementById(id);
      if (!target || !target.classList.contains("svc-card")) return;
      if (target.hidden) { if (search) search.value = ""; query = ""; setCat("all"); }
      target.classList.add("is-in");
      target.classList.remove("is-target");
      void target.offsetWidth;
      target.classList.add("is-target");
      setTimeout(function () { target.scrollIntoView({ behavior: "smooth", block: "center" }); }, 60);
    };
    window.addEventListener("hashchange", highlight);
    highlight();
  }

  /* ---------- Treatment image switcher (e.g. Allergy / Asthma) ---------- */
  $$("[data-gallery]").forEach(function (gallery) {
    var slides = $$(".svc-card__img", gallery);
    var tabs = $$(".svc-card__tabs button", gallery);
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var n = parseInt(tab.getAttribute("data-slide"), 10);
        slides.forEach(function (s, i) {
          var on = i === n;
          s.classList.toggle("is-active", on);
          if (on) { s.removeAttribute("tabindex"); s.removeAttribute("aria-hidden"); }
          else { s.setAttribute("tabindex", "-1"); s.setAttribute("aria-hidden", "true"); }
        });
        tabs.forEach(function (t, i) {
          t.classList.toggle("is-active", i === n);
          t.setAttribute("aria-pressed", String(i === n));
        });
      });
    });
  });

  /* ---------- Image lightbox ---------- */
  var lbLinks = $$("a[data-lightbox]");
  if (lbLinks.length && typeof HTMLDialogElement === "function") {
    var lb = document.createElement("dialog");
    lb.className = "lightbox";
    lb.setAttribute("aria-label", "Image viewer");
    lb.innerHTML =
      '<figure class="lightbox__figure"><img class="lightbox__img" alt=""><figcaption class="lightbox__cap"></figcaption></figure>' +
      '<button type="button" class="lightbox__btn lightbox__close" aria-label="Close"><i class="ph ph-x"></i></button>' +
      '<button type="button" class="lightbox__btn lightbox__prev" aria-label="Previous image"><i class="ph ph-caret-left"></i></button>' +
      '<button type="button" class="lightbox__btn lightbox__next" aria-label="Next image"><i class="ph ph-caret-right"></i></button>';
    document.body.appendChild(lb);
    var lbImg = $(".lightbox__img", lb);
    var lbCap = $(".lightbox__cap", lb);
    var lbPrev = $(".lightbox__prev", lb);
    var lbNext = $(".lightbox__next", lb);
    var group = [];
    var current = 0;

    var show = function (i) {
      current = (i + group.length) % group.length;
      var link = group[current];
      var thumb = $("img", link);
      lbImg.src = link.getAttribute("href");
      lbImg.alt = thumb ? thumb.alt : "";
      lbCap.textContent = link.getAttribute("data-caption") || "";
      lbPrev.hidden = lbNext.hidden = group.length < 2;
    };

    lbLinks.forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        var name = link.getAttribute("data-lightbox");
        group = lbLinks.filter(function (l) { return l.getAttribute("data-lightbox") === name; });
        show(group.indexOf(link));
        lb.showModal();
        document.body.classList.add("no-scroll");
      });
    });

    var unlock = function () { document.body.classList.remove("no-scroll"); };
    var closeLb = function () {
      if (lb.open) lb.close();
      unlock();
    };

    lbPrev.addEventListener("click", function () { show(current - 1); });
    lbNext.addEventListener("click", function () { show(current + 1); });
    $(".lightbox__close", lb).addEventListener("click", closeLb);
    // Click on the dark backdrop (outside the image) closes the viewer
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    lb.addEventListener("keydown", function (e) {
      if (group.length < 2) return;
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });
    // Escape key closes the dialog natively
    lb.addEventListener("cancel", unlock);
    lb.addEventListener("close", unlock);
  }

  /* ---------- Appointment form → WhatsApp ---------- */
  var form = $("#appointmentForm");
  if (form) {
    var success = $("#formSuccess");
    var concernSelect = form.elements.concern;
    var dateInput = form.elements.date;

    // Pre-select a concern passed in the URL: contact.html?concern=kidney-care
    var params = new URLSearchParams(window.location.search);
    var preset = params.get("concern");
    if (preset && concernSelect) {
      $$("option", concernSelect).forEach(function (opt) {
        if (opt.getAttribute("data-slug") === preset) opt.selected = true;
      });
    }

    // No past dates
    if (dateInput) {
      var now = new Date();
      var pad = function (n) { return (n < 10 ? "0" : "") + n; };
      dateInput.min = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
    }

    var validateField = function (field) {
      var wrap = field.closest(".field");
      var ok = field.checkValidity();
      if (field.name === "phone" && field.value.trim()) {
        var digits = field.value.replace(/\D/g, "");
        ok = digits.length >= 10 && digits.length <= 13;
      }
      if (wrap) wrap.classList.toggle("has-error", !ok);
      return ok;
    };

    $$("input, select, textarea", form).forEach(function (field) {
      var evt = field.tagName === "SELECT" ? "change" : "input";
      field.addEventListener(evt, function () {
        var wrap = field.closest(".field");
        if (wrap && wrap.classList.contains("has-error")) validateField(field);
      });
    });

    var formatDate = function (value) {
      if (!value) return "";
      var parts = value.split("-");
      var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var fields = $$("[required], input[name=phone], input[name=date], input[name=age]", form);
      var firstInvalid = null;
      fields.forEach(function (f) {
        if (!validateField(f) && !firstInvalid) firstInvalid = f;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      var data = new FormData(form);
      var get = function (k) { return (data.get(k) || "").toString().trim(); };
      var lines = [
        "Hello Swasthya Homeopathy, I would like to book a consultation.",
        "",
        "Name: " + get("name"),
        "Phone: " + get("phone")
      ];
      if (get("age")) lines.push("Age: " + get("age"));
      lines.push("Health concern: " + get("concern"));
      lines.push("Consultation type: " + get("mode"));
      if (get("date")) lines.push("Preferred date: " + formatDate(get("date")));
      if (get("message")) lines.push("Details: " + get("message"));
      var text = lines.join("\n");

      window.open("https://wa.me/" + CLINIC.whatsapp + "?text=" + encodeURIComponent(text), "_blank", "noopener");

      if (success) {
        success.classList.add("is-visible");
        success.setAttribute("tabindex", "-1");
        success.focus({ preventScroll: true });
      }
    });
  }
})();
