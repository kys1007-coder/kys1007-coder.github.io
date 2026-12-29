(function () {
  "use strict";

  var liveStatus = document.getElementById("live-status");

  function announce(msg) {
    if (!liveStatus) return;
    liveStatus.textContent = "";
    window.setTimeout(function () {
      liveStatus.textContent = msg;
    }, 20);
  }

  function fallbackCopy(text, restoreFocusEl) {
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "0";
    document.body.appendChild(textarea);
    textarea.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(textarea);
    if (restoreFocusEl && typeof restoreFocusEl.focus === "function") {
      try {
        restoreFocusEl.focus({ preventScroll: true });
      } catch (_) {
        restoreFocusEl.focus();
      }
    }
    return ok;
  }

  function showButtonState(button, defaultLabel, label, cls, statusMsg) {
    if (button._copyTimer) {
      window.clearTimeout(button._copyTimer);
    }
    button.classList.remove("is-copied", "is-error");
    button.textContent = label;
    button.classList.add(cls);
    announce(statusMsg);
    button._copyTimer = window.setTimeout(function () {
      button.textContent = defaultLabel;
      button.classList.remove("is-copied", "is-error");
      button._copyTimer = null;
    }, 1800);
  }

  function copyText(text, button, defaultLabel) {
    function onSuccess() {
      showButtonState(button, defaultLabel, "Copied", "is-copied", "Copied to clipboard.");
    }

    function onFailure() {
      showButtonState(button, defaultLabel, "Copy failed", "is-error", "Could not copy to clipboard.");
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard
        .writeText(text)
        .then(onSuccess)
        .catch(function () {
          if (fallbackCopy(text, button)) {
            onSuccess();
          } else {
            onFailure();
          }
        });
    } else if (fallbackCopy(text, button)) {
      onSuccess();
    } else {
      onFailure();
    }
  }

  /* Copy email & Copy BibTeX buttons */
  document.querySelectorAll("[data-copy-text]").forEach(function (btn) {
    var defaultLabel = btn.textContent.trim();
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy-text") || "";
      copyText(text, btn, defaultLabel);
    });
  });

  document.querySelectorAll("[data-copy-target]").forEach(function (btn) {
    var defaultLabel = btn.textContent.trim();
    btn.addEventListener("click", function () {
      var targetId = btn.getAttribute("data-copy-target");
      var target = targetId ? document.getElementById(targetId) : null;
      if (target) {
        copyText(target.textContent.trim(), btn, defaultLabel);
      }
    });
  });

  /* Expandable BibTeX panels */
  document.querySelectorAll("[data-bib-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var panelId = btn.getAttribute("aria-controls");
      var panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;
      var willOpen = panel.hasAttribute("hidden");
      if (willOpen) {
        panel.removeAttribute("hidden");
      } else {
        panel.setAttribute("hidden", "");
      }
      btn.setAttribute("aria-expanded", String(willOpen));
    });
  });

  /* Lightbox modal for published Optica representative figures */
  var lightbox = document.getElementById("fig-lightbox");
  var lbImg = document.getElementById("fig-lightbox-img");
  var lbCaption = document.getElementById("fig-lightbox-caption");
  var lbDoi = document.getElementById("fig-lightbox-doi");
  var lbClose = document.getElementById("fig-lightbox-close");
  var lastTrigger = null;

  function closeLightbox() {
    if (!lightbox || !lightbox.open) return;
    lightbox.close();
  }

  if (lightbox && lbImg && lbCaption && lbClose) {
    document.querySelectorAll("[data-lightbox-src]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        lastTrigger = btn;
        lbImg.setAttribute("src", btn.getAttribute("data-lightbox-src") || "");
        lbImg.setAttribute("alt", btn.getAttribute("data-lightbox-alt") || "");
        lbCaption.textContent = btn.getAttribute("data-lightbox-caption") || "";
        var doi = btn.getAttribute("data-lightbox-doi") || "";
        if (lbDoi) {
          if (doi) {
            lbDoi.setAttribute("href", doi);
            lbDoi.hidden = false;
          } else {
            lbDoi.hidden = true;
          }
        }
        if (typeof lightbox.showModal === "function") {
          lightbox.showModal();
        } else {
          lightbox.setAttribute("open", "");
        }
      });
    });

    lbClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) {
        closeLightbox();
      }
    });
    lightbox.addEventListener("close", function () {
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        try {
          lastTrigger.focus({ preventScroll: true });
        } catch (_) {
          lastTrigger.focus();
        }
      }
    });
  }

  /* Sync CSS --nav-h to real header height for exact anchor scroll clearance */
  var header = document.querySelector(".site-header");
  function syncNavHeight() {
    if (!header) return;
    var h = Math.ceil(header.getBoundingClientRect().height);
    if (h > 0) {
      document.documentElement.style.setProperty("--nav-h", h + "px");
    }
  }
  syncNavHeight();

  /* Deterministic section scrollspy */
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('.site-nav a[href^="#"]')
  );
  var sections = navLinks
    .map(function (link) {
      var id = link.getAttribute("href").slice(1);
      var el = document.getElementById(id);
      return el ? { id: id, el: el, link: link } : null;
    })
    .filter(Boolean);

  if (sections.length > 0) {
    var ticking = false;

    function updateScrollspy() {
      ticking = false;
      var headerH = header ? header.getBoundingClientRect().height : 60;
      var triggerY = headerH + 80;
      var activeId = null;

      var doc = document.documentElement;
      var atBottom =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= doc.scrollHeight - 4;

      if (atBottom) {
        activeId = sections[sections.length - 1].id;
      } else {
        for (var i = 0; i < sections.length; i++) {
          if (sections[i].el.getBoundingClientRect().top <= triggerY) {
            activeId = sections[i].id;
          }
        }
      }

      sections.forEach(function (s) {
        var isActive = s.id === activeId;
        s.link.classList.toggle("is-active", isActive);
        if (isActive) {
          s.link.setAttribute("aria-current", "location");
        } else {
          s.link.removeAttribute("aria-current");
        }
      });
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScrollspy);
      }
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", function () {
      syncNavHeight();
      requestUpdate();
    }, { passive: true });
    window.addEventListener("hashchange", requestUpdate);
    updateScrollspy();
  }
})();
