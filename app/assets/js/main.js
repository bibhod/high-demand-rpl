/* High Demand RPL: site behaviour.
   Contact details come from settings.js (edit that file, not this one). */
(function () {
  "use strict";

  var S = window.SITE_SETTINGS || {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function isPlaceholder(v) { return !v || /^\s*\[/.test(String(v)); }
  function digits(v) { return String(v || "").replace(/[^\d+]/g, ""); }
  function phoneIsReal() { return !isPlaceholder(S.phone) && digits(S.phone).replace("+", "").length >= 8; }
  function emailIsReal() { return !isPlaceholder(S.email) && /@/.test(S.email); }
  function telHref() {
    var d = digits(S.phone);
    if (d.charAt(0) === "0" && d.length === 10) d = "+61" + d.slice(1); // Australian number
    return "tel:" + d;
  }
  function address() {
    var a = (S.street || "25 Dumaresq Street") + ", " + (S.suburb || "Campbelltown") + " " + (S.state || "NSW");
    if (S.showPostcode && S.postcode) a += " " + S.postcode;
    return a;
  }

  /* ---------- 1. Fill in contact details from settings ---------- */
  function applySettings() {
    var values = {
      phone: S.phone, email: S.email, abn: S.abn, businessName: S.businessName,
      address: address(), paymentPlans: S.paymentPlans
    };
    $$("[data-site]").forEach(function (el) {
      var key = el.getAttribute("data-site");
      if (key === "openingHours") {
        var hours = S.openingHours || [];
        if (!hours.length) return;
        el.innerHTML = "";
        hours.forEach(function (line) { var li = document.createElement("li"); li.textContent = line; el.appendChild(li); });
        return;
      }
      if (values[key] !== undefined && values[key] !== "") el.textContent = values[key];
      if (key === "paymentPlans" && !isPlaceholder(S.paymentPlans)) el.classList.remove("placeholder");
    });

    $$('[data-site-link="phone"]').forEach(function (a) {
      if (phoneIsReal()) {
        a.setAttribute("href", telHref());
        if (!a.getAttribute("aria-label") && !a.querySelector('[data-site="phone"]')) a.setAttribute("aria-label", a.textContent.trim() + " " + S.phone);
      }
    });
    $$('[data-site-link="email"]').forEach(function (a) {
      if (emailIsReal()) a.setAttribute("href", "mailto:" + S.email.trim());
    });

    // Local business info for Google (schema.org)
    var schemaEl = document.getElementById("business-schema");
    if (schemaEl) {
      try {
        var data = JSON.parse(schemaEl.textContent);
        var base = (S.websiteUrl || "").replace(/\/+$/, "");
        if (base && !/example\.com/.test(base)) {
          data.url = base + "/";
          data["@id"] = base + "/#business";
          data.logo = base + "/assets/logo/logo-full.png";
          data.image = base + "/assets/logo/og-image.png";
        }
        if (phoneIsReal()) data.telephone = S.phone;
        if (emailIsReal()) data.email = S.email.trim();
        if (S.showPostcode && S.postcode) data.address.postalCode = S.postcode;
        if (!isPlaceholder(S.abn)) data.taxID = S.abn;
        schemaEl.textContent = JSON.stringify(data);
      } catch (e) { /* leave schema as written */ }
    }

    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- 2. Header: shadow on scroll + mobile menu ---------- */
  function setupHeader() {
    var header = $(".site-header");
    var onScroll = function () { if (header) header.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var btn = $(".menu-toggle");
    var menu = $("#mobile-menu");
    if (!btn || !menu) return;
    function setOpen(open) {
      document.body.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.querySelector("span").textContent = open ? "Close" : "Menu";
      if (open) { var first = menu.querySelector("a"); if (first) first.focus(); }
    }
    btn.addEventListener("click", function () { setOpen(!document.body.classList.contains("menu-open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu-open")) { setOpen(false); btn.focus(); }
    });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    window.addEventListener("resize", function () { if (window.innerWidth >= 1120) setOpen(false); });
  }

  /* ---------- 3. Qualification finder (industries page) ---------- */
  function setupFilter() {
    var grid = $("#industry-grid");
    if (!grid) return;
    var sections = $$(".ind-section", grid);
    var rows = $$(".qual-row", grid);
    var buttons = $$(".filter-btn");
    var search = $("#ind-search");
    var level = $("#level-filter");
    var clear = $("#clear-filters");
    var status = $("#filter-status");
    var noResults = $("#no-results");
    var current = "all";
    function codeOf(r) { var c = r.querySelector(".qual-code"); return c ? c.textContent.trim() : ""; }
    function uniqueCount(list) { var seen = {}; list.forEach(function (r) { if (!r.classList.contains("qual-ask")) seen[codeOf(r)] = 1; }); return Object.keys(seen).length; }
    var total = uniqueCount(rows);

    function apply() {
      var q = (search && search.value || "").trim().toLowerCase();
      var lv = level ? level.value : "all";
      var shown = 0, shownRows = [];
      sections.forEach(function (sec) {
        var okCat = current === "all" || sec.getAttribute("data-category") === current;
        var visibleRows = 0;
        $$(".qual-row", sec).forEach(function (r) {
          var okText = !q || r.getAttribute("data-search").indexOf(q) !== -1;
          var okLevel = lv === "all" || r.getAttribute("data-level") === lv;
          var show = okCat && okText && okLevel;
          r.hidden = !show;
          if (show) { visibleRows++; shownRows.push(r); }
        });
        sec.hidden = !okCat || visibleRows === 0;
      });
      shown = uniqueCount(shownRows);
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filter") === current ? "true" : "false"); });
      var filtered = current !== "all" || q || lv !== "all";
      if (status) status.textContent = !filtered ? "Showing all " + total + " qualifications" : "Showing " + shown + " of " + total + " qualifications";
      if (noResults) noResults.classList.toggle("show", !sections.some(function (s) { return !s.hidden; }));
      if (clear) clear.hidden = !filtered;
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        current = b.getAttribute("data-filter");
        if (history.replaceState) history.replaceState(null, "", current === "all" ? location.pathname : "#" + current);
        apply();
      });
    });
    if (search) search.addEventListener("input", apply);
    if (level) level.addEventListener("change", apply);
    if (clear) clear.addEventListener("click", function () {
      current = "all"; if (search) search.value = ""; if (level) level.value = "all";
      if (history.replaceState) history.replaceState(null, "", location.pathname);
      apply(); if (search) search.focus();
    });

    function fromHash() {
      var h = (location.hash || "").replace("#", "");
      if (h && sections.some(function (c) { return c.getAttribute("data-category") === h; })) {
        current = h;
        apply();
        var target = document.getElementById("finder");
        if (target) setTimeout(function () { target.scrollIntoView({ block: "start" }); }, 0);
      }
    }
    window.addEventListener("hashchange", fromHash);
    apply();
    fromHash();
  }

  /* ---------- 3b. FAQ search + topic highlight ---------- */
  function setupFaq() {
    var input = $("#faq-search");
    if (!input) return;
    var items = $$(".faq-item"), groups = $$(".faq-group"), status = $("#faq-status");
    input.addEventListener("input", function () {
      var q = input.value.trim().toLowerCase(), n = 0;
      items.forEach(function (it) {
        var hit = !q || it.textContent.toLowerCase().indexOf(q) !== -1;
        it.hidden = !hit; if (hit) n++;
        if (q && hit) it.open = true;
      });
      groups.forEach(function (g) { g.hidden = !$$(".faq-item", g).some(function (i) { return !i.hidden; }); });
      status.textContent = q ? (n ? n + " matching question" + (n === 1 ? "" : "s") : "No matches. Try another word, or contact us.") : "";
    });
  }

  /* ---------- 3c. Back to top + in-page menu highlight ---------- */
  function setupScrollHelpers() {
    var top = $(".to-top");
    if (top) {
      var onScroll = function () { top.classList.toggle("show", window.scrollY > 700); };
      window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
      top.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    }
    var links = $$(".page-toc a, .faq-topics a");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { var id = a.getAttribute("href").slice(1); var el = document.getElementById(id); if (el) map[id] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); });
          var a = map[en.target.id]; if (a) { a.classList.add("active"); a.setAttribute("aria-current", "true"); }
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }

  /* ---------- 4. Free Skills Check multi-step form ---------- */
  function setupForm() {
    var form = $("#skills-form");
    if (!form) return;
    var steps = $$(".form-step", form);
    var back = $("#btn-back"), next = $("#btn-next"), submit = $("#btn-submit");
    var fill = $("#progress-fill"), label = $("#progress-label"), pname = $("#progress-name");
    var dots = $$(".progress-steps li", form);
    var alertBox = $("#form-alert");
    var success = $("#form-success");
    var step = 1;

    // Pre-select industry from the link, e.g. contact.html?industry=building
    var params = new URLSearchParams(location.search);
    var pre = params.get("industry");
    var sel = $("#industry");
    if (pre && sel && sel.querySelector('option[value="' + pre.replace(/[^a-z-]/g, "") + '"]')) sel.value = pre;
    var qualInput = $("#qualification");
    var preQual = params.get("qualification");
    if (preQual && qualInput) qualInput.value = preQual.slice(0, 160);
    // Suggest qualifications for the chosen industry
    var qualData = {};
    try { qualData = JSON.parse(($("#qual-data") || {}).textContent || "{}"); } catch (e) { qualData = {}; }
    var dl = $("#qual-list");
    function fillList() {
      if (!dl) return;
      dl.innerHTML = "";
      var list = qualData[sel.value] || Object.keys(qualData).reduce(function (all, k) { return all.concat(qualData[k]); }, []);
      list.forEach(function (t) { var o = document.createElement("option"); o.value = t; dl.appendChild(o); });
    }
    // A course from another industry (e.g. left over from a link) would block the new suggestions, so clear it
    function clearMismatch() {
      if (!qualInput || !sel.value || !qualData[sel.value]) return;
      var v = qualInput.value.trim();
      var listed = Object.keys(qualData).some(function (k) { return qualData[k].indexOf(v) !== -1; });
      if (v && listed && qualData[sel.value].indexOf(v) === -1) qualInput.value = "";
    }
    if (sel) sel.addEventListener("change", function () { clearMismatch(); fillList(); });
    fillList();

    function setError(field, on) {
      var wrap = field.closest(".field");
      if (wrap) wrap.classList.toggle("invalid", on);
      if (field.setAttribute) field.setAttribute("aria-invalid", on ? "true" : "false");
    }
    function checkRadio(name) {
      var picked = !!form.querySelector('input[name="' + name + '"]:checked');
      var fs = form.querySelector('input[name="' + name + '"]').closest(".field");
      fs.classList.toggle("invalid", !picked);
      return picked;
    }
    function validate(n) {
      var ok = true, firstBad = null;
      function bad(el) { ok = false; if (!firstBad) firstBad = el; }
      if (n === 1) {
        var bad1 = !sel.value; setError(sel, bad1); if (bad1) bad(sel);
      } else if (n === 2) {
        if (!checkRadio("experience")) bad(form.querySelector('input[name="experience"]'));
      } else if (n === 4) {
        var name = $("#name"), phone = $("#phone"), email = $("#email"), consent = $("#consent");
        var nb = name.value.trim().length < 2; setError(name, nb); if (nb) bad(name);
        var pb = digits(phone.value).replace("+", "").length < 8; setError(phone, pb); if (pb) bad(phone);
        var eb = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()); setError(email, eb); if (eb) bad(email);
        if (!checkRadio("start")) bad(form.querySelector('input[name="start"]'));
        var cb = !consent.checked; setError(consent, cb); if (cb) bad(consent);
      }
      if (firstBad) firstBad.focus();
      return ok;
    }
    function show(n, focus) {
      step = n;
      steps.forEach(function (s) { s.hidden = Number(s.getAttribute("data-step")) !== n; });
      back.hidden = n === 1;
      next.hidden = n === steps.length;
      submit.hidden = n !== steps.length;
      fill.style.width = (n / steps.length * 100) + "%";
      label.textContent = "Step " + n + " of " + steps.length;
      pname.textContent = steps[n - 1].getAttribute("data-name");
      dots.forEach(function (d, i) { d.className = i + 1 < n ? "done" : (i + 1 === n ? "current" : ""); });
      alertBox.classList.remove("show");
      if (focus) { var h = steps[n - 1].querySelector("h2"); if (h) h.focus(); }
    }
    next.addEventListener("click", function () { if (validate(step)) show(step + 1, true); });
    back.addEventListener("click", function () { show(step - 1, true); });
    // Enter key on text inputs moves to next step instead of submitting early
    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox" && e.target.type !== "radio" && step < steps.length) {
        e.preventDefault(); next.click();
      }
    });
    // Clear errors as people fix them
    form.addEventListener("change", function (e) {
      var f = e.target.closest(".field");
      if (f && f.classList.contains("invalid")) f.classList.remove("invalid");
    });

    function summary() {
      var fd = new FormData(form);
      var ind = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : "";
      return [
        "FREE SKILLS CHECK",
        "Industry: " + ind,
        "Qualification: " + (fd.get("qualification") || "Not sure"),
        "Experience: " + (fd.get("experience") || ""),
        "Documents: " + (fd.getAll("documents").join(", ") || "None ticked"),
        "Name: " + (fd.get("name") || ""),
        "Phone: " + (fd.get("phone") || ""),
        "Email: " + (fd.get("email") || ""),
        "Start: " + (fd.get("start") || ""),
        "Consent: yes"
      ].join("\n");
    }
    function done(extra, heading) {
      if (heading) { var h2 = success.querySelector("h2"); if (h2) h2.textContent = heading; }
      form.hidden = true;
      success.hidden = false;
      $("#success-extra").textContent = extra || "";
      success.focus();
      success.scrollIntoView({ block: "start" });
    }
    function fail() {
      submit.disabled = false;
      var contactBits = [];
      if (phoneIsReal()) contactBits.push("call us on " + S.phone);
      if (emailIsReal()) contactBits.push("email " + S.email);
      alertBox.textContent = "Sorry, your Skills Check didn't send. Please try again" + (contactBits.length ? ", or " + contactBits.join(" or ") : "") + ".";
      alertBox.classList.add("show");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(4)) return;
      if (form.querySelector('[name="bot-field"]').value) return; // spam bot
      submit.disabled = true;
      var service = (S.formService || "auto").toLowerCase();
      var fd = new FormData(form);
      fd.set("industry", sel.options[sel.selectedIndex].text);
      fd.set("documents", fd.getAll("documents").join(", "));

      // Last resort, so no enquiry is lost: open the visitor's email app with the answers filled in
      function viaEmailApp() {
        if (!emailIsReal()) { fail(); return; }
        var a = document.createElement("a");
        a.href = "mailto:" + S.email.trim() + "?subject=" + encodeURIComponent("Free Skills Check: " + (fd.get("name") || "")) + "&body=" + encodeURIComponent(summary());
        a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove();
        done("Your email app should open with your answers ready. Please press Send so they reach us. If it doesn't open, call us on " + (phoneIsReal() ? S.phone : "the number below") + ".", "Almost there! Please press Send in your email app.");
      }
      // FormSubmit: emails the answers to the address in settings.js, works on any host
      function viaFormSubmit() {
        if (!emailIsReal() || !window.fetch) { viaEmailApp(); return; }
        var data = {
          _subject: "New Free Skills Check: " + (fd.get("name") || "") + " (" + fd.get("industry") + ")",
          _template: "table", _captcha: "false",
          Name: fd.get("name") || "", Phone: fd.get("phone") || "", email: fd.get("email") || "",
          Industry: fd.get("industry") || "", Qualification: fd.get("qualification") || "Not sure",
          Experience: fd.get("experience") || "", Documents: fd.get("documents") || "None ticked",
          "Wants to start": fd.get("start") || "", Consent: "Yes", Page: location.href
        };
        fetch("https://formsubmit.co/ajax/" + encodeURIComponent(S.email.trim()), {
          method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data)
        }).then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (j) { if (j && (j.success === true || j.success === "true")) done(); else viaEmailApp(); })
          .catch(viaEmailApp);
      }
      function viaNetlify(next) {
        if (!/^https?:$/.test(location.protocol)) { next(); return; }
        fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fd).toString() })
          .then(function (r) { if (r.ok) done(); else next(); }).catch(next);
      }
      function viaFormspree() {
        if (!S.formspreeLink) { viaFormSubmit(); return; }
        fetch(S.formspreeLink, { method: "POST", body: fd, headers: { "Accept": "application/json" } })
          .then(function (r) { if (r.ok) done(); else viaFormSubmit(); }).catch(viaFormSubmit);
      }

      if (service === "email") viaEmailApp();
      else if (service === "formspree") viaFormspree();
      else if (service === "netlify") viaNetlify(viaFormSubmit);
      else if (/\.netlify\.app$/i.test(location.hostname)) viaNetlify(viaFormSubmit);
      else viaFormSubmit();
    });

    show(1, false);
    window.__skillsCheck = { show: show, validate: validate, getStep: function () { return step; } };
  }

  // Cards slide in as they scroll into view (skipped when the person prefers less motion)
  function setupAnimations() {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var sel = ".card, .qual-card, .ind-card, .step, .myth, .facts-list li, .trust-list li, .qs-card, .equation, .panel, .price-steps li, .team-card, .founder-card";
    var items = Array.prototype.slice.call(document.querySelectorAll(sel));
    if (!items.length) return;
    var vh = window.innerHeight || 800;
    items.forEach(function (el) {
      if (el.closest(".hero") || el.getBoundingClientRect().top < vh) return; // already on screen: leave as is
      var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--d", Math.min(sibs, 5) * 0.08 + "s");
      el.classList.add("anim");
    });
    document.documentElement.classList.add("js-anim");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { if (el.classList.contains("anim")) io.observe(el); });
  }

  function init() {
    applySettings();
    setupHeader();
    setupFilter();
    setupFaq();
    setupScrollHelpers();
    setupForm();
    setupAnimations();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
