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

    var online = /^https?:$/.test(location.protocol);

    // ---- Step 3: document uploads (PDF/JPG, 5 MB each, 5 files max). Files upload as soon as they're picked. ----
    var MAX_BYTES = 5 * 1024 * 1024, MAX_FILES = 5, CHUNK = 2000000;
    var uploads = [];  // { name, size, parts, id, status: "uploading" | "done" | "error", li }
    var fileInput = $("#doc-files"), fileList = $("#file-list"), dropzone = $("#dropzone"), uploadError = $("#upload-error");
    function mb(n) { return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(1) + " MB"; }
    function uploadMsg(text) { if (!uploadError) return; uploadError.textContent = text || ""; uploadError.classList.toggle("show", !!text); }
    function activeUploads() { return uploads.filter(function (u) { return u.status !== "error"; }); }
    function setFileState(u, status, text, pct) {
      u.status = status;
      u.li.className = status;
      u.li.querySelector(".file-state").textContent = text;
      var bar = u.li.querySelector(".file-bar");
      bar.hidden = status !== "uploading";
      if (pct != null) bar.firstChild.style.width = pct + "%";
    }
    function sendChunk(u, i, blob, type) {
      return new Promise(function (resolve, reject) {
        var xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/upload?part=" + i + "&parts=" + u.parts + (u.id ? "&id=" + encodeURIComponent(u.id) : ""));
        xhr.setRequestHeader("Content-Type", type);
        xhr.upload.onprogress = function (e) {
          if (e.lengthComputable) setFileState(u, "uploading", "Uploading…", Math.round(((i * CHUNK) + e.loaded) / u.size * 100));
        };
        xhr.onload = function () {
          var j = {}; try { j = JSON.parse(xhr.responseText); } catch (e) {}
          if (xhr.status >= 200 && xhr.status < 300 && j.id) resolve(j.id); else reject(new Error(j.error || "upload_failed"));
        };
        xhr.onerror = function () { reject(new Error("network")); };
        xhr.send(blob);
      });
    }
    function startUpload(u, file) {
      var type = /\.pdf$/i.test(file.name) ? "application/pdf" : "image/jpeg";
      var i = 0;
      function next() {
        if (u.removed) return;
        if (i >= u.parts) { setFileState(u, "done", "Uploaded · " + mb(u.size)); return; }
        sendChunk(u, i, file.slice(i * CHUNK, (i + 1) * CHUNK), type).then(function (id) { u.id = id; i++; next(); }, function (e) {
          if (u.removed) return;
          setFileState(u, "error", e.message === "bad_type" ? "Only PDF or JPG files can be uploaded." : "Upload failed. Remove it and try again, or send it to us later.");
        });
      }
      setFileState(u, "uploading", "Uploading…", 0);
      next();
    }
    function addFiles(list) {
      uploadMsg("");
      Array.prototype.forEach.call(list, function (file) {
        var li = document.createElement("li");
        li.innerHTML = '<div class="file-info"><span class="file-name"></span><span class="file-state"></span><div class="file-bar"><span></span></div></div><button type="button" class="file-remove">Remove</button>';
        li.querySelector(".file-name").textContent = file.name;
        var u = { name: file.name, size: file.size, parts: Math.max(1, Math.ceil(file.size / CHUNK)), li: li };
        li.querySelector(".file-remove").setAttribute("aria-label", "Remove " + file.name);
        li.querySelector(".file-remove").addEventListener("click", function () {
          u.removed = true; uploads.splice(uploads.indexOf(u), 1); li.remove(); uploadMsg("");
        });
        fileList.appendChild(li);
        if (!/\.(pdf|jpe?g)$/i.test(file.name) || (file.type && !/^(application\/pdf|image\/jpe?g)$/i.test(file.type))) {
          uploads.push(u); setFileState(u, "error", "Only PDF or JPG files can be uploaded."); return;
        }
        if (file.size > MAX_BYTES) { uploads.push(u); setFileState(u, "error", "This file is " + mb(file.size) + ". Each file must be 5 MB or less."); return; }
        if (file.size === 0) { uploads.push(u); setFileState(u, "error", "This file is empty."); return; }
        if (activeUploads().length >= MAX_FILES) { li.remove(); uploadMsg("You can upload up to " + MAX_FILES + " files. Send any others to us later."); return; }
        uploads.push(u);
        if (!online) { setFileState(u, "error", "Uploads only work on the live website."); return; }
        startUpload(u, file);
      });
    }
    if (fileInput) {
      fileInput.addEventListener("change", function () { addFiles(fileInput.files); fileInput.value = ""; });
      ["dragenter", "dragover"].forEach(function (ev) { dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.add("drag"); }); });
      ["dragleave", "drop"].forEach(function (ev) { dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.remove("drag"); }); });
      dropzone.addEventListener("drop", function (e) { if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); });
    }
    function uploadedFiles() {
      return uploads.filter(function (u) { return u.status === "done"; }).map(function (u) { return { id: u.id, name: u.name, parts: u.parts }; });
    }

    // ---- Step 4: optional 30-minute appointment ----
    var bookingBox = $("#booking"), picker = $("#booking-picker"), daysEl = $("#booking-days"), timesEl = $("#booking-times");
    var bookingStatus = $("#booking-status"), modeBox = $("#booking-mode"), slotInput = $("#booking-slot"), chosen = $("#booking-chosen");
    var slotDays = null, slotsLoading = false, bookingAvailable = true, pickedDay = null;
    function wantsBooking() { var r = form.querySelector('input[name="book"]:checked'); return !!r && r.value === "yes" && bookingAvailable; }
    function bookingLabel() {
      if (!slotInput || !slotInput.value || !slotDays) return "";
      for (var i = 0; i < slotDays.length; i++) for (var k = 0; k < slotDays[i].slots.length; k++) {
        if (slotDays[i].slots[k].key === slotInput.value) return slotDays[i].label + ", " + slotDays[i].slots[k].label + " (30 minutes, Sydney time)";
      }
      return "";
    }
    function bookingMode() { var r = form.querySelector('input[name="bookingMode"]:checked'); return r ? r.value : "Phone call"; }
    function pressed(container, btn) { $$("button", container).forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); }); }
    function showTimes(day) {
      pickedDay = day.date;
      timesEl.innerHTML = "";
      day.slots.forEach(function (s) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = s.label; b.setAttribute("aria-pressed", s.key === slotInput.value ? "true" : "false");
        b.addEventListener("click", function () {
          slotInput.value = s.key; pressed(timesEl, b);
          modeBox.hidden = false; chosen.hidden = false;
          chosen.textContent = "Selected: " + bookingLabel() + ". It's booked when you send your Skills Check.";
          bookingBox.classList.remove("invalid");
        });
        timesEl.appendChild(b);
      });
    }
    function renderDays() {
      daysEl.innerHTML = ""; timesEl.innerHTML = "";
      if (!slotDays.length) { bookingStatus.textContent = "There are no free times in the next 3 weeks. We'll contact you to arrange one."; return; }
      bookingStatus.textContent = "Choose a day, then a time. Each chat is 30 minutes. Times are Sydney time.";
      var keep = null;
      slotDays.forEach(function (day) {
        var parts = day.label.split(" ");  // "Thu 10 Dec"
        var b = document.createElement("button");
        b.type = "button"; b.innerHTML = "<span></span><small></small>";
        b.firstChild.textContent = parts[0]; b.lastChild.textContent = parts.slice(1).join(" ");
        b.setAttribute("aria-label", day.label);
        b.addEventListener("click", function () { pressed(daysEl, b); showTimes(day); });
        daysEl.appendChild(b);
        if (day.date === pickedDay) keep = { b: b, day: day };
      });
      if (keep) { pressed(daysEl, keep.b); showTimes(keep.day); }
    }
    function loadSlots(force) {
      if (slotsLoading || (slotDays && !force)) return;
      slotsLoading = true;
      bookingStatus.textContent = "Loading available times…";
      var fail = function () {
        slotsLoading = false; bookingAvailable = false; daysEl.innerHTML = ""; timesEl.innerHTML = "";
        bookingStatus.textContent = "Online booking isn't available right now. Send your Skills Check and we'll contact you to arrange a time.";
      };
      if (!online || !window.fetch) { fail(); return; }
      fetch("/api/slots", { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (j) {
        slotsLoading = false; bookingAvailable = true; slotDays = j.days || [];
        if (slotInput.value && !bookingLabel()) { slotInput.value = ""; modeBox.hidden = true; chosen.hidden = true; }
        renderDays();
      }).catch(fail);
    }
    $$('input[name="book"]', form).forEach(function (r) {
      r.addEventListener("change", function () {
        var yes = r.value === "yes" && r.checked;
        picker.hidden = !yes;
        bookingBox.classList.remove("invalid");
        if (yes) loadSlots(false);
      });
    });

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
      } else if (n === 3) {
        if (uploads.some(function (u) { return u.status === "uploading"; })) { uploadMsg("Please wait for your files to finish uploading."); bad(fileInput); }
      } else if (n === 4) {
        var name = $("#name"), phone = $("#phone"), email = $("#email"), consent = $("#consent");
        var nb = name.value.trim().length < 2; setError(name, nb); if (nb) bad(name);
        var pb = digits(phone.value).replace("+", "").length < 8; setError(phone, pb); if (pb) bad(phone);
        var eb = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()); setError(email, eb); if (eb) bad(email);
        if (!checkRadio("start")) bad(form.querySelector('input[name="start"]'));
        if (wantsBooking() && !slotInput.value) {
          bookingBox.classList.add("invalid");
          bad(timesEl.querySelector("button") || daysEl.querySelector("button") || $("#book-yes"));
        }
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
        "Requested appointment: " + requestedAppointment(),
        "Consent: yes"
      ].join("\n");
    }
    function requestedAppointment() {
      return wantsBooking() && bookingLabel() ? bookingLabel() + ", " + bookingMode() + " (not yet confirmed: please confirm with them)" : "None, please contact them";
    }
    var fallbackNote = "";
    function done(extra, heading) {
      if (extra == null) extra = fallbackNote;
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
          "Wants to start": fd.get("start") || "", "Requested appointment": requestedAppointment(), Consent: "Yes", Page: location.href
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

      // The older ways of sending (answers only: no files, and the appointment is a request, not a booking)
      function legacy() {
        var notes = [];
        if (uploadedFiles().length) notes.push("We couldn't receive your documents online, so please email them to " + (emailIsReal() ? S.email : "us") + ".");
        if (wantsBooking() && slotInput.value) notes.push("We'll contact you to confirm your appointment time.");
        fallbackNote = notes.join(" ");
        if (service === "email") viaEmailApp();
        else if (service === "formspree") viaFormspree();
        else if (service === "netlify") viaNetlify(viaFormSubmit);
        else if (/\.netlify\.app$/i.test(location.hostname)) viaNetlify(viaFormSubmit);
        else viaFormSubmit();
      }
      // Main way: our Netlify Function emails everything (with the documents attached) and books the time
      function viaApi() {
        if (!online || !window.fetch) { legacy(); return; }
        var booked = wantsBooking() && slotInput.value;
        fetch("/api/skills-check", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: fd.get("name"), phone: fd.get("phone"), email: fd.get("email"),
            industry: fd.get("industry"), qualification: fd.get("qualification"), experience: fd.get("experience"),
            documents: fd.get("documents"), start: fd.get("start"), consent: true, page: location.href,
            files: uploadedFiles(), booking: booked ? slotInput.value : null, bookingMode: booked ? bookingMode() : null,
            botField: form.querySelector('[name="bot-field"]').value
          })
        }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; });
        }).then(function (res) {
          var j = res.j || {};
          if (res.status === 200 && j.ok) {
            var extra = [];
            if (j.appointment) extra.push("Your free 30-minute chat is booked for " + j.appointment + " (" + j.mode + "). We've emailed you a confirmation.");
            if (j.files) extra.push("We received " + j.files + (j.files === 1 ? " document." : " documents."));
            done(extra.join(" "), j.appointment ? "Thanks! Your chat is booked." : null);
          } else if (res.status === 409) {
            submit.disabled = false;
            slotInput.value = ""; modeBox.hidden = true; chosen.hidden = true;
            bookingBox.classList.add("invalid");
            loadSlots(true);
            alertBox.textContent = "Sorry, that time was just booked by someone else. Please pick another time.";
            alertBox.classList.add("show");
            bookingBox.scrollIntoView({ block: "center" });
          } else if (res.status === 400 && /file|type/.test(j.error || "")) {
            submit.disabled = false;
            alertBox.textContent = "One of your documents couldn't be read. Please go back to step 3, remove it and upload it again (PDF or JPG, 5 MB or less).";
            alertBox.classList.add("show");
          } else {
            legacy();  // not set up yet, or the email service failed: don't lose the enquiry
          }
        }).catch(legacy);
      }
      viaApi();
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

  /* ---------- Testimonials (home page), from settings.js ---------- */
  function setupTestimonials() {
    var section = $("#testimonials"), grid = $("#testi-grid");
    if (!section || !grid) return;
    var list = (Array.isArray(S.testimonials) ? S.testimonials : []).filter(function (t) {
      return t && !isPlaceholder(t.quote) && !isPlaceholder(t.name) && String(t.quote).trim() && String(t.name).trim();
    });
    if (!list.length) return;  // nothing real yet: keep the section hidden
    var star = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
    list.forEach(function (t) {
      var fig = document.createElement("figure");
      fig.className = "card testi-card";
      var rating = Math.round(Number(t.rating));
      if (rating >= 1 && rating <= 5) {
        var stars = document.createElement("div");
        stars.className = "testi-stars"; stars.setAttribute("role", "img"); stars.setAttribute("aria-label", rating + " out of 5 stars");
        for (var i = 1; i <= 5; i++) stars.insertAdjacentHTML("beforeend", i <= rating ? star : star.replace('class="icon"', 'class="icon off"'));
        fig.appendChild(stars);
      }
      var q = document.createElement("blockquote"); q.textContent = String(t.quote).trim(); fig.appendChild(q);
      var cap = document.createElement("figcaption");
      var av = document.createElement("span"); av.className = "testi-avatar"; av.setAttribute("aria-hidden", "true"); av.textContent = String(t.name).trim().charAt(0).toUpperCase();
      var who = document.createElement("span");
      var nm = document.createElement("span"); nm.className = "testi-name"; nm.textContent = String(t.name).trim();
      var meta = [t.trade, t.qualification, t.suburb].filter(function (v) { return v && !isPlaceholder(v); }).join(" · ");
      who.appendChild(nm);
      if (meta) { var mt = document.createElement("span"); mt.className = "testi-meta"; mt.textContent = meta; who.appendChild(mt); }
      cap.appendChild(av); cap.appendChild(who); fig.appendChild(cap);
      grid.appendChild(fig);
    });
    if (list.length % 3 === 0 || list.length > 4) grid.classList.add("three");
    if (S.googleReviewsUrl && /^https:\/\//.test(S.googleReviewsUrl)) {
      $("#testi-more-link").href = S.googleReviewsUrl; $("#testi-more").hidden = false;
    }
    section.hidden = false;
  }

  function init() {
    applySettings();
    setupTestimonials();
    setupHeader();
    setupFilter();
    setupFaq();
    setupScrollHelpers();
    setupForm();
    setupAnimations();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
