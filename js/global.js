/* =========================
   GLOBAL SITE JS
========================= */

document.addEventListener("DOMContentLoaded", async () => {
  const body = document.body;
  const nav = document.querySelector(".site-nav");
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.getElementById("mobileMenu");
  const overlay = document.getElementById("menuOverlay");
  const backToTop = document.getElementById("back-to-top");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =========================
     THEME TOGGLE
  ========================= */

  const themeToggle = document.querySelector(".theme-toggle");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const prefersDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  const getEffectiveTheme = () => {
    const stored = document.documentElement.getAttribute("data-theme");
    if (stored === "dark" || stored === "light") return stored;
    return prefersDarkQuery.matches ? "dark" : "light";
  };

  const syncThemeColor = () => {
    if (!themeColorMeta) return;
    themeColorMeta.setAttribute(
      "content",
      getEffectiveTheme() === "dark" ? "#0b1120" : "#ffffff"
    );
  };

  syncThemeColor();
  prefersDarkQuery.addEventListener("change", syncThemeColor);

  if (themeToggle) {
    themeToggle.setAttribute(
      "aria-label",
      getEffectiveTheme() === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );

    themeToggle.addEventListener("click", () => {
      const next = getEffectiveTheme() === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
      syncThemeColor();
      themeToggle.setAttribute(
        "aria-label",
        next === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
    });
  }

  /* =========================
     NAV + MOBILE MENU
  ========================= */

  const setNavShadow = () => {
    if (!nav) return;
    nav.classList.toggle("scrolled", window.scrollY > 18);
  };

  setNavShadow();
  window.addEventListener("scroll", setNavShadow, { passive: true });

  if (toggle && menu && overlay) {
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "mobileMenu");

    const closeMenu = () => {
      menu.classList.remove("open");
      overlay.classList.remove("active");
      body.classList.remove("no-scroll");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    };

    const openMenu = () => {
      menu.classList.add("open");
      overlay.classList.add("active");
      body.classList.add("no-scroll");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close menu");
    };

    toggle.addEventListener("click", () => {
      if (menu.classList.contains("open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    overlay.addEventListener("click", closeMenu);

    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 820) {
        closeMenu();
      }
    });
  }

  /* =========================
     BACK TO TOP
  ========================= */

  if (backToTop) {
    const updateBackToTop = () => {
      backToTop.classList.toggle("visible", window.scrollY > 420);
    };

    updateBackToTop();
    window.addEventListener("scroll", updateBackToTop, { passive: true });
  }

  /* =========================
     REVEAL ANIMATION
  ========================= */

  const revealTargets = [...document.querySelectorAll(".reveal")];
  revealTargets.forEach((target) => target.classList.add("is-visible"));
  document.documentElement.classList.add("js");

  /* =========================
     SECTION NAV ACTIVE STATE
  ========================= */

  document.querySelectorAll(".section-nav").forEach((navElement) => {
    const links = [...navElement.querySelectorAll('a[href^="#"]')];
    const sections = links
      .map((link) => ({
        link,
        target: document.querySelector(link.getAttribute("href"))
      }))
      .filter((item) => item.target);

    if (!sections.length) return;

    let lastActive = null;
    // The section picked from the menu stays current until the reader
    // scrolls by hand. Images load during the smooth scroll and push
    // sections down, so once the scroll settles it is corrected.
    let pinned = null;
    let settleTimer = 0;
    let corrections = 0;

    // From 981px the section nav is a left sidebar beside the content column,
    // not above it, so its own (often tall) height must not be added to the
    // scroll offset the way a horizontal sticky bar's height is.
    const isSidebarOutline = () => window.matchMedia("(min-width: 981px)").matches;

    const getScrollOffset = () => {
      const navHeight = nav?.offsetHeight || 0;

      if (isSidebarOutline()) {
        return navHeight + 20;
      }

      const navStyles = window.getComputedStyle(navElement);
      const stickyTop = Number.parseFloat(navStyles.top);

      if (navStyles.position === "sticky" && Number.isFinite(stickyTop)) {
        return stickyTop + navElement.offsetHeight + 16;
      }

      return navHeight + 20;
    };

    const scrollToSection = (target) => {
      const top = window.scrollY + target.getBoundingClientRect().top - getScrollOffset();

      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    };

    const updateActiveLink = () => {
      const marker = window.scrollY + getScrollOffset();
      let current = sections[0];

      sections.forEach((item) => {
        if (marker >= item.target.offsetTop) {
          current = item;
        }
      });

      // The last section is often too short to reach the marker, so once the
      // page is scrolled to the bottom, highlight the last link.
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) {
        current = sections[sections.length - 1];
      }

      if (pinned) {
        current = pinned;
      }

      links.forEach((link) => {
        const isActive = current && link === current.link;
        link.classList.toggle("active", isActive);
      });

      // Below the sidebar breakpoint the menu is a horizontal row: keep the
      // current section's link in view as the reader scrolls.
      if (current && current.link !== lastActive) {
        lastActive = current.link;
        if (!isSidebarOutline() && navElement.scrollWidth > navElement.clientWidth) {
          const linkBox = current.link.getBoundingClientRect();
          const navBox = navElement.getBoundingClientRect();
          const left = navElement.scrollLeft + linkBox.left - navBox.left - (navBox.width - linkBox.width) / 2;
          navElement.scrollTo({ left: Math.max(0, left), behavior: prefersReducedMotion ? "auto" : "smooth" });
        }
      }
    };

    links.forEach((link) => {
      link.addEventListener("click", (event) => {
        const hash = link.getAttribute("href");
        const target = hash ? document.querySelector(hash) : null;
        if (!target) return;

        event.preventDefault();
        pinned = sections.find((item) => item.link === link) || null;
        corrections = 0;
        scrollToSection(target);
        window.history.pushState(null, "", hash);
        updateActiveLink();
      });
    });

    const settle = () => {
      if (!pinned || corrections >= 3) return;
      const maxY = document.documentElement.scrollHeight - window.innerHeight;
      const top = Math.min(maxY, Math.max(0, window.scrollY + pinned.target.getBoundingClientRect().top - getScrollOffset()));
      if (Math.abs(top - window.scrollY) > 2) {
        corrections += 1;
        window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    };

    const release = () => {
      pinned = null;
    };

    updateActiveLink();
    window.addEventListener("scroll", () => {
      updateActiveLink();
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, 150);
    }, { passive: true });
    window.addEventListener("hashchange", () => {
      release();
      updateActiveLink();
    });
    window.addEventListener("popstate", release);
    ["wheel", "touchstart", "keydown"].forEach((type) => {
      window.addEventListener(type, release, { passive: true });
    });
  });

  /* =========================
     BEYOND GALLERY
  ========================= */

  const captureGallery = document.querySelector(".capture-gallery[data-autoload]");

  if (captureGallery) {
    const emptyState = document.querySelector(".capture-empty");
    const galleryData = document.getElementById("beyond-gallery-data");
    const basePath = captureGallery.dataset.basePath || "/assets/beyond";
    const extensions = (captureGallery.dataset.extensions || "webp,png,jpg,jpeg")
      .split(",")
      .map((extension) => extension.trim())
      .filter(Boolean);
    const maxItems = Number.parseInt(captureGallery.dataset.maxItems || "24", 10) || 24;

    let metadataEntries = [];

    if (galleryData) {
      try {
        metadataEntries = JSON.parse(galleryData.textContent || "[]");
      } catch (error) {
        console.warn("Beyond gallery metadata could not be parsed.", error);
      }
    }

    const escapeHtml = (value = "") => String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

    const findImageSource = (stem) => new Promise((resolve) => {
      let pointer = 0;

      const tryNext = () => {
        if (pointer >= extensions.length) {
          resolve(null);
          return;
        }

        const src = `${basePath}/${stem}.${extensions[pointer]}`;
        const probe = new Image();

        probe.onload = () => resolve(src);
        probe.onerror = () => {
          pointer += 1;
          tryNext();
        };
        probe.src = src;
      };

      tryNext();
    });

    const getKnownImageSource = (file) => {
      const value = String(file || "").trim();
      if (!value) return null;
      if (/^(?:https?:)?\/\//i.test(value) || value.startsWith("/")) return value;
      if (/\.[^.]+$/i.test(value)) return `${basePath}/${value}`;
      return null;
    };

    const createGalleryFrame = (target, src) => {
      const { index, metadata = {} } = target;
      const commonName = String(metadata.common || "").trim();
      const scientificName = String(metadata.scientific || "").trim();
      const location = String(metadata.location || "").trim();
      const note = String(metadata.note || "").trim();
      const frameLabel = `Frame ${String(index).padStart(2, "0")}`;
      const speciesLabel = commonName || frameLabel;
      const captionHtml = commonName
        ? `${escapeHtml(commonName)}${scientificName ? ` <em>(${escapeHtml(scientificName)})</em>` : ""}${location ? ` &middot; ${escapeHtml(location)}` : ""}`
        : frameLabel;
      const lightboxCaption = note
        ? `${captionHtml}<span class="lightbox-note">${escapeHtml(note)}</span>`
        : captionHtml;

      const frame = document.createElement("figure");
      const image = document.createElement("img");
      const caption = document.createElement("figcaption");

      frame.className = "media-card lightbox-trigger";
      frame.tabIndex = 0;
      frame.setAttribute("role", "button");
      frame.setAttribute("aria-label", `Open ${speciesLabel} in lightbox`);
      frame.dataset.lightboxCaption = lightboxCaption;

      image.src = src;
      image.alt = commonName
        ? `${commonName}${scientificName ? ` (${scientificName})` : ""}${location ? `, ${location}` : ""}`
        : `Wildlife photograph ${index} by Johan Ajnabi`;
      image.loading = "lazy";
      image.decoding = "async";

      caption.className = "media-card__caption";
      caption.innerHTML = captionHtml;

      frame.appendChild(image);
      frame.appendChild(caption);

      if (note) {
        const detail = document.createElement("span");
        detail.className = "capture-detail";
        detail.textContent = note;
        frame.appendChild(detail);
      }

      return frame;
    };

    const galleryTargets = metadataEntries.length
      ? metadataEntries.map((item, originalIndex) => ({
          file: String(item.file || "").trim(),
          metadata: item,
          stem: String(item.file || `${originalIndex + 1}`).replace(/\.[^.]+$/, ""),
          index: originalIndex + 1
        }))
      : Array.from({ length: maxItems }, (_, offset) => ({
          file: "",
          metadata: {},
          stem: String(offset + 1),
          index: offset + 1
        }));

    let foundCount = 0;
    const unresolvedTargets = [];

    galleryTargets.forEach((target) => {
      const src = getKnownImageSource(target.file);
      if (src) {
        captureGallery.appendChild(createGalleryFrame(target, src));
        emptyState?.setAttribute("hidden", "");
        foundCount += 1;
        return;
      }

      unresolvedTargets.push(target);
    });

    for (const target of unresolvedTargets) {
      const src = await findImageSource(target.stem);
      if (!src) continue;

      captureGallery.appendChild(createGalleryFrame(target, src));
      emptyState?.setAttribute("hidden", "");
      foundCount += 1;
    }

    if (foundCount > 0) {
      emptyState?.setAttribute("hidden", "");
    } else {
      emptyState?.removeAttribute("hidden");
    }
  }

  /* =========================
     LIGHTBOX
  ========================= */

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.querySelector(".lightbox-img");
  const lightboxCaption = document.querySelector(".lightbox-caption");
  const lightboxClose = document.querySelector(".lightbox-close");
  const lightboxNext = document.querySelector(".lightbox-next");
  const lightboxPrev = document.querySelector(".lightbox-prev");

  if (lightbox && lightboxImg && lightboxCaption) {
    let currentIndex = 0;
    let activeTrigger = null;

    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", "Image viewer");

    const collectItems = () => [...document.querySelectorAll(".lightbox-trigger")]
      .map((trigger) => ({
        trigger,
        image: trigger.querySelector("img"),
        caption: trigger.dataset.lightboxCaption
          || trigger.querySelector(".media-card__caption")?.innerHTML
          || ""
      }))
      .filter((item) => item.image);

    const showImage = (index) => {
      const items = collectItems();
      const item = items[index];
      if (!item) return;

      lightboxImg.style.opacity = "0";

      window.setTimeout(() => {
        lightboxImg.src = item.image.src;
        lightboxImg.alt = item.image.alt || "";
        lightboxCaption.innerHTML = item.caption;
        lightboxImg.style.opacity = "1";
      }, 100);
    };

    const openLightbox = (index) => {
      const items = collectItems();
      if (!items.length) return;

      currentIndex = index;
      activeTrigger = items[index]?.trigger || null;
      showImage(currentIndex);
      lightbox.classList.add("active");
      body.classList.add("no-scroll");
      lightbox.setAttribute("aria-hidden", "false");
      lightboxClose?.focus();
    };

    const closeLightbox = () => {
      lightbox.classList.remove("active");
      body.classList.remove("no-scroll");
      lightbox.setAttribute("aria-hidden", "true");
      activeTrigger?.focus();
      activeTrigger = null;
    };

    const nextImage = () => {
      const items = collectItems();
      if (!items.length) return;
      currentIndex = (currentIndex + 1) % items.length;
      showImage(currentIndex);
    };

    const prevImage = () => {
      const items = collectItems();
      if (!items.length) return;
      currentIndex = (currentIndex - 1 + items.length) % items.length;
      showImage(currentIndex);
    };

    const bindLightboxTriggers = () => {
      collectItems().forEach(({ trigger }) => {
        if (trigger.dataset.lightboxBound === "true") return;

        const openFromTrigger = () => {
          const items = collectItems();
          const index = items.findIndex((item) => item.trigger === trigger);
          if (index >= 0) openLightbox(index);
        };

        trigger.dataset.lightboxBound = "true";
        trigger.addEventListener("click", openFromTrigger);
        trigger.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openFromTrigger();
          }
        });
      });
    };

    bindLightboxTriggers();

    lightboxClose?.addEventListener("click", closeLightbox);
    lightboxNext?.addEventListener("click", (event) => {
      event.stopPropagation();
      nextImage();
    });
    lightboxPrev?.addEventListener("click", (event) => {
      event.stopPropagation();
      prevImage();
    });

    lightboxImg.addEventListener("click", (event) => {
      event.stopPropagation();
      nextImage();
    });

    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (event) => {
      if (!lightbox.classList.contains("active")) return;

      if (event.key === "Tab") {
        const focusable = [...lightbox.querySelectorAll("button:not([disabled])")];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }

      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowRight") nextImage();
      if (event.key === "ArrowLeft") prevImage();
    });

    const galleryObserver = new MutationObserver(() => {
      bindLightboxTriggers();
    });

    galleryObserver.observe(captureGallery || document.body, {
      childList: true,
      subtree: true
    });
  }
});

/* =========================
   "NEW" LABELS
   Publications show "New" for 60 days after their "added:" date
   (_includes/publications/new-badge.html). The build leaves the label
   out once that date has passed; this also hides it between pushes.
========================= */

document.querySelectorAll(".pub-new[data-until]").forEach((badge) => {
  if (new Date().toISOString().slice(0, 10) > badge.dataset.until) badge.remove();
});
