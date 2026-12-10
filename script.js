(function () {
  const root = document.documentElement;
  const themeToggles = document.querySelectorAll("#themeToggle, #themeToggleMobile");
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  const toast = document.getElementById("toast");
  const yearEl = document.getElementById("year");
  const THEME_KEY = "portfolio-theme";

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Storage can throw (e.g. Safari with storage blocked); never let that stop the rest of the script.
  function readStoredTheme() {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return value === "light" || value === "dark" ? value : null;
    } catch {
      return null;
    }
  }

  function storeTheme(value) {
    try {
      localStorage.setItem(THEME_KEY, value);
    } catch {
      /* preference just won't persist */
    }
  }

  // Theme: the inline <head> script already applied the saved/OS theme before first paint.
  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const next = theme === "dark" ? "light" : "dark";
    themeToggles.forEach((btn) => {
      btn.setAttribute("aria-label", `Switch to ${next} theme`);
      btn.setAttribute("title", `Switch to ${next} theme`);
    });
  }

  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");

  themeToggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
      storeTheme(nextTheme);
    });
  });

  // Follow OS theme changes until the visitor picks a theme explicitly.
  if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = (e) => {
      if (!readStoredTheme()) applyTheme(e.matches ? "dark" : "light");
    };
    if (mq.addEventListener) mq.addEventListener("change", onSchemeChange);
  }

  // Mobile nav menu
  if (navToggle && navLinks) {
    const closeNav = () => {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    };

    navToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navLinks.classList.contains("open")) {
        closeNav();
        navToggle.focus();
      }
    });
  }

  // Toast helper
  let toastTimer = null;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2400);
  }

  // Copy email buttons
  document.querySelectorAll(".copy-email-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const email = btn.getAttribute("data-email") || "vishnu.var.reddy@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
        showToast(`Copied ${email} to clipboard`);
      } catch {
        showToast(`Email: ${email}`);
      }
    });
  });

  // Interactive career timeline filtering & role expand/collapse
  const roleFilterTriggers = document.querySelectorAll("[data-role-filter]");
  const timelineItems = document.querySelectorAll(".timeline-item[data-role]");
  const toggleAllRolesBtn = document.getElementById("toggleAllRolesBtn");

  function setRoleOpen(card, open) {
    card.classList.toggle("is-open", open);
    const toggleBtn = card.querySelector(".role-toggle");
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-expanded", String(open));
      const icon = toggleBtn.querySelector(".toggle-icon");
      if (icon) icon.textContent = open ? "−" : "+";
    }
  }

  function visibleRoleCards() {
    return Array.from(timelineItems)
      .filter((item) => !item.classList.contains("is-hidden"))
      .map((item) => item.querySelector(".timeline-card"))
      .filter(Boolean);
  }

  function syncGlobalRoleToggleLabel() {
    if (!toggleAllRolesBtn) return;
    const anyOpen = visibleRoleCards().some((c) => c.classList.contains("is-open"));
    toggleAllRolesBtn.textContent = anyOpen ? "Collapse Details" : "Expand Details";
  }

  roleFilterTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const targetRole = trigger.getAttribute("data-role-filter") || "all";

      roleFilterTriggers.forEach((el) => {
        const isMatch = el.getAttribute("data-role-filter") === targetRole;
        el.classList.toggle("active", isMatch);
        el.setAttribute("aria-pressed", String(isMatch));
      });

      timelineItems.forEach((item) => {
        const card = item.querySelector(".timeline-card");
        // Close cards a previous filter auto-opened, so switching filters doesn't leave them expanded.
        if (card && card.dataset.autoOpened) {
          delete card.dataset.autoOpened;
          setRoleOpen(card, false);
        }

        const match = targetRole === "all" || item.getAttribute("data-role") === targetRole;
        item.classList.toggle("is-hidden", !match);
        if (match) {
          item.classList.add("visible");
          if (card && targetRole !== "all" && !card.classList.contains("is-open")) {
            card.dataset.autoOpened = "1";
            setRoleOpen(card, true);
          }
        }
      });

      syncGlobalRoleToggleLabel();
    });
  });

  document.querySelectorAll(".timeline-card .role-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".timeline-card");
      if (!card) return;
      delete card.dataset.autoOpened; // a manual choice wins over the filter's auto-open
      setRoleOpen(card, !card.classList.contains("is-open"));
      syncGlobalRoleToggleLabel();
    });
  });

  if (toggleAllRolesBtn) {
    toggleAllRolesBtn.addEventListener("click", () => {
      const cards = visibleRoleCards();
      const anyOpen = cards.some((c) => c.classList.contains("is-open"));
      cards.forEach((c) => {
        delete c.dataset.autoOpened;
        setRoleOpen(c, !anyOpen);
      });
      syncGlobalRoleToggleLabel();
    });
    syncGlobalRoleToggleLabel();
  }

  // Project category filtering
  const filterButtons = document.querySelectorAll(".filter-btn");
  const projectItems = document.querySelectorAll("[data-category]");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.getAttribute("data-filter") || "all";

      filterButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");

      projectItems.forEach((item) => {
        const categories = (item.getAttribute("data-category") || "").split(/\s+/);
        const match = filter === "all" || categories.includes(filter);
        item.classList.toggle("is-hidden", !match);
        if (match) {
          item.classList.add("visible");
        }
      });
    });
  });

  // Active nav link highlight on scroll
  const sections = document.querySelectorAll("main section[id]");
  const navAnchors = document.querySelectorAll(".sidebar-links a[href^='#']");

  if ("IntersectionObserver" in window && sections.length && navAnchors.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            navAnchors.forEach((a) => {
              a.classList.toggle("active-link", a.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    sections.forEach((s) => navObserver.observe(s));
  }

  // Scroll reveal animation (CSS only hides .reveal when <html> has the .js class)
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }
})();
