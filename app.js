(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };
  const prefersReducedMotion = () => Boolean(reducedMotionQuery.matches);

  // Footer year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Unified theme toggle (works across index.html, security-research-scout.html, 404.html)
  const themeBtn = document.getElementById("themeBtn");
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');

  function syncThemeUI() {
    const isLight = document.documentElement.dataset.theme === "light";
    if (themeBtn) {
      themeBtn.textContent = isLight ? "☀" : "☾";
      themeBtn.setAttribute("aria-pressed", String(isLight));
      themeBtn.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
      themeBtn.title = isLight ? "Switch to dark theme" : "Switch to light theme";
    }
    if (metaThemeColor) {
      metaThemeColor.setAttribute("content", isLight ? "#f4f8f6" : "#07110d");
    }
  }

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "light" ? "" : "light";
    if (next) {
      document.documentElement.dataset.theme = next;
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      localStorage.setItem("ae-theme", next);
      localStorage.removeItem("theme");
    } catch (e) {}
    syncThemeUI();
  }

  syncThemeUI();
  if (themeBtn) {
    themeBtn.addEventListener("click", toggleTheme);
  }

  // Safe image fallback (CSP-compliant, preserves fallback image without hiding it)
  document.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      const fallback = img.dataset.fallback;
      if (fallback && img.dataset.fallbackApplied !== "true") {
        img.dataset.fallbackApplied = "true";
        const picture = img.closest("picture");
        if (picture) {
          picture.querySelectorAll("source").forEach((srcEl) => srcEl.remove());
        }
        img.src = fallback;
        if (img.dataset.fallbackClass) {
          img.classList.add(img.dataset.fallbackClass);
        }
        return;
      }
      img.style.display = "none";
    });
  });

  // Mobile / tablet navigation menu
  const nav = document.querySelector("nav");
  const menuBtn = document.getElementById("menuBtn");
  const navLinks = document.getElementById("navLinks");

  function closeMobileMenu() {
    if (!navLinks || !menuBtn) return;
    navLinks.classList.remove("mobile-open");
    document.body.classList.remove("nav-open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
  }

  function revealTargetAndAbove(target) {
    if (!target) return;
    target.classList.add("visible");
    const targetTop = target.getBoundingClientRect().top + window.scrollY;
    document.querySelectorAll(".reveal").forEach((el) => {
      const elTop = el.getBoundingClientRect().top + window.scrollY;
      if (elTop <= targetTop + 200) {
        el.classList.add("visible");
      }
    });
  }

  if (menuBtn && navLinks) {
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-controls", "navLinks");

    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("mobile-open");
      document.body.classList.toggle("nav-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });

    navLinks.querySelectorAll("a").forEach((anchor) => {
      anchor.addEventListener("click", () => {
        const href = anchor.getAttribute("href") || "";
        if (href.startsWith("#") && href.length > 1) {
          revealTargetAndAbove(document.getElementById(href.slice(1)));
        }
        closeMobileMenu();
      });
    });

    document.addEventListener("click", (e) => {
      if (nav && navLinks.classList.contains("mobile-open") && !nav.contains(e.target)) {
        closeMobileMenu();
      }
    });

    window.addEventListener(
      "resize",
      () => {
        if (window.innerWidth > 1024) {
          closeMobileMenu();
        }
      },
      { passive: true }
    );
  }

  // Reveal all anchor jumps cleanly
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", () => {
      const href = anchor.getAttribute("href") || "";
      if (href.length > 1) {
        revealTargetAndAbove(document.getElementById(href.slice(1)));
      }
    });
  });

  // Single passive rAF-throttled scroll handler (GPU-composited progress bar)
  const progress = document.getElementById("progress");
  const topBtn = document.getElementById("top");
  let scrollTicking = false;

  function updateScrollUI() {
    scrollTicking = false;
    const y = window.scrollY || 0;
    if (nav) {
      nav.classList.toggle("scrolled", y > 24);
    }
    if (progress) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, y / maxScroll));
      progress.style.transform = `scaleX(${ratio})`;
    }
    if (topBtn) {
      topBtn.classList.toggle("show", y > 600);
    }
  }

  if (nav || progress || topBtn) {
    window.addEventListener(
      "scroll",
      () => {
        if (!scrollTicking) {
          scrollTicking = true;
          window.requestAnimationFrame(updateScrollUI);
        }
      },
      { passive: true }
    );
    updateScrollUI();
  }

  if (topBtn) {
    topBtn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    });
  }

  // Active nav section observer
  const sections = [...document.querySelectorAll("main section[id]")];
  const navAnchors = [...document.querySelectorAll(".nav-links a[href^='#']")];
  if (sections.length && navAnchors.length && "IntersectionObserver" in window) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = "#" + entry.target.id;
            navAnchors.forEach((a) => {
              const active = a.getAttribute("href") === id;
              a.classList.toggle("active", active);
              if (active) a.setAttribute("aria-current", "location");
              else a.removeAttribute("aria-current");
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((s) => navObs.observe(s));
  }

  // Scroll reveal (reliable across mobile/hash jumps and reduced motion)
  const revealEls = [...document.querySelectorAll(".reveal")];
  if (revealEls.length) {
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("visible"));
    } else {
      const revealObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              revealObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.01, rootMargin: "0px 0px -24px 0px" }
      );
      revealEls.forEach((el) => revealObs.observe(el));

      if (window.location.hash && window.location.hash.length > 1) {
        revealTargetAndAbove(document.getElementById(window.location.hash.slice(1)));
      }
      window.addEventListener("hashchange", () => {
        if (window.location.hash && window.location.hash.length > 1) {
          revealTargetAndAbove(document.getElementById(window.location.hash.slice(1)));
        }
      });
    }
  }

  // Stats counter animation
  const statsContainer = document.querySelector(".stats");
  const statNumbers = [...document.querySelectorAll("[data-count]")];
  if (statsContainer && statNumbers.length) {
    const setFinalStats = () => {
      statNumbers.forEach((el) => {
        const target = Number(el.dataset.count) || 0;
        const suffix = el.dataset.suffix || "";
        el.textContent = target + suffix;
      });
    };

    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      setFinalStats();
    } else {
      const statObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              statNumbers.forEach((el) => {
                const target = Number(el.dataset.count) || 0;
                const suffix = el.dataset.suffix || "";
                let n = 0;
                const step = Math.max(1, Math.ceil(target / 35));
                const timer = window.setInterval(() => {
                  n = Math.min(target, n + step);
                  el.textContent = n + suffix;
                  if (n >= target) window.clearInterval(timer);
                }, 28);
              });
              statObs.disconnect();
            }
          });
        },
        { threshold: 0.25 }
      );
      statObs.observe(statsContainer);
    }
  }

  // Hero terminal (structured columns, instant initial boot lines, live cursor, pauses offscreen)
  const terminalOut = document.getElementById("terminalOutput");
  if (terminalOut) {
    const logs = [
      ["log-dim", "[sys]", "booting security profile console…"],
      ["log-ok", "[ok]", "profile loaded — Abdelrhman Elmsawy"],
      ["log-info", "[edu]", "Communications & Computer Engineering / 2027"],
      ["log-info", "[net]", "routing · switching · VLAN · OSPF · NAT/PAT"],
      ["log-ok", "[fw]", "firewall & access-control concepts loaded"],
      ["log-info", "[scan]", "vulnerability assessment workflow ready"],
      ["log-info", "[enum]", "reconnaissance + enumeration"],
      ["log-ok", "[tool]", "Nmap / Wireshark / Burp Suite / Metasploit"],
      ["log-warn", "[lab]", "controlled penetration-testing environment"],
      ["log-ok", "[train]", "DEPI Infrastructure & Security — COMPLETED / CERTIFICATE PENDING"],
      ["log-info", "[focus]", "cybersecurity / network security / networking"],
      ["log-ok", "[ready]", "expertise · projects · services · lab available"],
      ["log-dim", "[sys]", "session active"],
    ];

    const appendLine = (cls, tag, msg, withCursor = false) => {
      const row = document.createElement("div");
      row.className = "term-line " + cls;

      const tagEl = document.createElement("span");
      tagEl.className = "term-tag";
      tagEl.textContent = tag;

      const msgEl = document.createElement("span");
      msgEl.className = "term-msg";
      msgEl.textContent = msg;

      if (withCursor) {
        const cur = document.createElement("span");
        cur.className = "cursor";
        cur.setAttribute("aria-hidden", "true");
        msgEl.appendChild(cur);
      }

      row.appendChild(tagEl);
      row.appendChild(msgEl);
      terminalOut.appendChild(row);
      terminalOut.scrollTop = terminalOut.scrollHeight;
    };

    if (prefersReducedMotion()) {
      logs.forEach(([cls, tag, msg], idx) => appendLine(cls, tag, msg, idx === logs.length - 1));
    } else {
      // Pre-populate first 3 boot lines immediately so the terminal never appears empty on load
      let li = 0;
      const initialCount = 3;
      while (li < initialCount && li < logs.length) {
        const [cls, tag, msg] = logs[li];
        appendLine(cls, tag, msg, false);
        li += 1;
      }

      let timerId = null;
      let isVisible = true;

      const scheduleNext = (delay) => {
        if (timerId) window.clearTimeout(timerId);
        if (!isVisible || document.hidden || li >= logs.length) return;
        timerId = window.setTimeout(tick, delay);
      };

      const tick = () => {
        timerId = null;
        if (!isVisible || document.hidden || li >= logs.length) return;
        const [cls, tag, msg] = logs[li];
        const isLast = li === logs.length - 1;
        appendLine(cls, tag, msg, isLast);
        li += 1;
        if (!isLast) {
          scheduleNext(340 + Math.random() * 260);
        }
      };

      if ("IntersectionObserver" in window) {
        const termObs = new IntersectionObserver(
          (entries) => {
            isVisible = Boolean(entries[0]?.isIntersecting);
            if (isVisible && !document.hidden && !timerId && li < logs.length) {
              scheduleNext(260);
            } else if (!isVisible && timerId) {
              window.clearTimeout(timerId);
              timerId = null;
            }
          },
          { threshold: 0.05 }
        );
        termObs.observe(terminalOut);
      }

      document.addEventListener("visibilitychange", () => {
        if (document.hidden && timerId) {
          window.clearTimeout(timerId);
          timerId = null;
        } else if (!document.hidden && isVisible && !timerId && li < logs.length) {
          scheduleNext(300);
        }
      });

      scheduleNext(320);
    }
  }

  // Interactive controlled lab console
  const labOutput = document.getElementById("labOutput");
  const labButtons = [...document.querySelectorAll("[data-lab-cmd]")];
  if (labOutput && labButtons.length) {
    const labMessages = {
      recon:
        "$ recon\n[ok] Authorized lab scope loaded\n[ok] Host discovery workflow ready\n[next] Enumerate exposed services before assessment.",
      enum:
        "$ enum\n[ok] Service enumeration workflow ready\n[info] Collect ports, versions and banners\n[next] Correlate findings with known weaknesses.",
      scan:
        "$ vuln-scan\n[ok] Assessment workflow initialized\n[info] Review evidence, severity and affected assets\n[next] Validate findings manually in the lab.",
      report:
        "$ report\n[ok] Reporting template ready\n[info] Finding → evidence → impact → remediation\n[next] Keep conclusions tied to observed evidence.",
    };

    labButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        labButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        labOutput.textContent = labMessages[btn.dataset.labCmd] || "$ lab --help\nNo command selected.";
      });
    });
  }

  // Project filters, full-text search & empty state
  const cards = [...document.querySelectorAll(".project")];
  const filters = [...document.querySelectorAll(".filter")];
  const searchInput = document.getElementById("projectSearch");
  const projectsEmpty = document.getElementById("projectsEmpty");
  const projectsStatus = document.getElementById("projectsStatus");
  const resetProjectsBtn = document.getElementById("resetProjectsBtn");

  if (cards.length && filters.length && searchInput) {
    let activeCategory = "all";

    const renderProjects = (announce = false) => {
      const q = (searchInput.value || "").toLowerCase().trim();
      let visibleCount = 0;

      cards.forEach((card) => {
        const categories = (card.dataset.category || "")
          .toLowerCase()
          .split(/\s+/)
          .filter(Boolean);
        const okCat = activeCategory === "all" || categories.includes(activeCategory);
        const searchable = ((card.dataset.search || "") + " " + (card.textContent || "")).toLowerCase();
        const okSearch = !q || searchable.includes(q);
        const show = okCat && okSearch;
        card.classList.toggle("hidden", !show);
        if (show) visibleCount += 1;
      });

      if (projectsEmpty) {
        projectsEmpty.classList.toggle("hidden", visibleCount > 0);
      }
      if (announce && projectsStatus) {
        projectsStatus.textContent =
          visibleCount === 0
            ? "No matching projects found."
            : `Showing ${visibleCount} of ${cards.length} projects.`;
      }
    };

    filters.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.classList.contains("active")));
      btn.addEventListener("click", () => {
        filters.forEach((x) => {
          const isCurrent = x === btn;
          x.classList.toggle("active", isCurrent);
          x.setAttribute("aria-pressed", String(isCurrent));
        });
        activeCategory = btn.dataset.filter || "all";
        renderProjects(true);
      });
    });

    searchInput.addEventListener("input", () => renderProjects(true));

    if (resetProjectsBtn) {
      resetProjectsBtn.addEventListener("click", () => {
        searchInput.value = "";
        activeCategory = "all";
        filters.forEach((x) => {
          const isAll = x.dataset.filter === "all";
          x.classList.toggle("active", isAll);
          x.setAttribute("aria-pressed", String(isAll));
        });
        renderProjects(true);
        searchInput.focus();
      });
    }

    // Mouse convenience on project cards (no nested ARIA role="link")
    document.querySelectorAll(".project[data-project-file], .project[data-project-live]").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("button,a,input")) return;
        const selection = window.getSelection && window.getSelection().toString();
        if (selection) return;
        const url = card.dataset.projectFile || card.dataset.projectLive;
        if (url) {
          window.open(url, "_blank", "noopener,noreferrer");
        }
      });
    });
  }

  // Accessible Dialog Focus Trap Helper
  const FOCUSABLE_SELECTOR =
    'a[href]:not([disabled]), button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function getFocusable(container) {
    return [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter(
      (el) => !el.hidden && el.offsetParent !== null && getComputedStyle(el).visibility !== "hidden"
    );
  }

  function trapFocus(container, e) {
    if (e.key !== "Tab") return;
    const focusables = getFocusable(container);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function syncBodyDialogLock() {
    const anyOpen = Boolean(document.querySelector(".modal.open, .palette.open"));
    document.body.classList.toggle("dialog-open", anyOpen);
  }

  // Project details modal (safe DOM creation, accurate focus restore, focus trap)
  const modal = document.getElementById("modal");
  const modalClose = document.getElementById("modalClose");
  let lastModalOpener = null;

  const projectData = {
    hashcrypt: {
      tag: "CYBERSECURITY TOOLKIT",
      title: "HashCrypt — Hash Identification & Password-Auditing Toolkit",
      text: "An open-source toolkit built primarily with Python for hash-format identification and bounded password-auditing workflows in coursework, controlled labs and explicitly authorized assessments. It compares candidate values against supplied hashes; it does not decrypt hashes.",
      list: [
        "Hash identification using format markers, digest length and character composition.",
        "Bounded dictionary and brute-force candidate searches, including mixed-algorithm hashlists.",
        "CLI and Astro + React dashboard with local Flask serving and SQLite audit history.",
        "Experimental Rust backend for selected asynchronous workflows.",
      ],
      tools: ["Python", "Rust", "Astro + React", "Flask", "SQLite"],
      repo: "https://github.com/abdelrhman-elmsawy/HashCrypt",
      artifactLabel: "Open Live Site ↗",
      artifactUrl: "https://abdelrhman-elmsawy.github.io/HashCrypt/",
      scope: "AUTHORIZED SECURITY LABS · CLI + WEB DASHBOARD",
    },
    numera: {
      tag: "SOFTWARE / NUMERICAL COMPUTING",
      title: "Numera — Numerical Analysis & Computing Workspace",
      text: "A browser-based numerical computing workspace for ordinary differential equation initial-value problems and rectangular elliptic Poisson/Laplace boundary-value problems.",
      list: [
        "ODE methods: Forward Euler, Modified Euler / Heun, explicit midpoint RK2, classical RK4, and Taylor methods of selectable order 2–8.",
        "Elliptic PDE solver using a five-point finite-difference stencil and lexicographic Gauss–Seidel iteration with residual-based convergence checks.",
        "Step-by-step calculations, iteration tables, solution plots, 2D grid visualization, CSV export and browser print-to-PDF.",
        "Automated numerical regression tests and responsive Playwright browser tests; all calculations run client-side.",
      ],
      tools: ["React", "JavaScript", "Vite", "Math.js", "Playwright", "GitHub Actions"],
      repo: "https://github.com/abdelrhman-elmsawy/Numera",
      artifactLabel: "Open Live Workspace ↗",
      artifactUrl: "https://abdelrhman-elmsawy.github.io/Numera/",
      scope: "CLIENT-SIDE WEB APP · AUTOMATED PLAYWRIGHT TESTS",
    },
    security: {
      tag: "NETWORK SECURITY",
      title: "Network Security Implementation",
      text: "A Cisco Packet Tracer network implementation covering IP addressing, routing, DHCP, NAT and ACL-based access control.",
      list: [
        "Configured firewall and access-control concepts in a simulated environment.",
        "Identified common security threats and applied basic mitigation strategies.",
        "Produced technical documentation covering design, configurations and testing results.",
      ],
      tools: ["Firewall", "ACL", "Access Control", "Threat Mitigation"],
      repo: "",
      artifactLabel: "Open Technical Report (PDF) ↗",
      artifactUrl: "project-2.pdf",
      scope: "JAN–FEB 2026 · CISCO PACKET TRACER SIMULATION",
    },
    network: {
      tag: "NETWORK INFRASTRUCTURE",
      title: "Enterprise Network Design",
      text: "A hands-on Cisco Packet Tracer implementation covering IP addressing, DHCP, OSPF routing, SSH/Telnet access and device security.",
      list: [
        "Applied subnetting, VLAN segmentation, DHCP and OSPF.",
        "Implemented NAT/PAT, SSH/Telnet, ACLs, Port Security and DHCP Snooping concepts.",
        "Validated connectivity and performed troubleshooting for reliable communication.",
      ],
      tools: ["Cisco Packet Tracer", "VLAN", "OSPF", "NAT/PAT", "ACL", "DHCP"],
      repo: "",
      artifactLabel: "Open Technical Report (PDF) ↗",
      artifactUrl: "project-1.pdf",
      scope: "AUG–SEP 2025 · ENTERPRISE TOPOLOGY LAB",
    },
    pentest: {
      tag: "SECURITY LAB",
      title: "Network Security & Pentesting Lab",
      text: "A controlled lab for practicing reconnaissance, enumeration, vulnerability assessment and basic exploitation workflows.",
      list: [
        "Used Nmap and Wireshark for network discovery and traffic analysis.",
        "Practiced simulated web/network security testing with Burp Suite and Metasploit.",
        "Documented findings, testing results and basic remediation recommendations.",
      ],
      tools: ["Nmap", "Wireshark", "Burp Suite", "Metasploit", "Kali Linux"],
      repo: "",
      artifactLabel: "",
      artifactUrl: "",
      scope: "CONTROLLED LAB · RECON → ENUM → VA → REPORTING",
    },
  };

  function closeModal() {
    if (!modal || !modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    syncBodyDialogLock();
    const opener = lastModalOpener;
    lastModalOpener = null;
    if (opener && typeof opener.focus === "function") {
      window.requestAnimationFrame(() => opener.focus());
    }
  }

  if (modal) {
    document.querySelectorAll("button.details[data-project]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = projectData[btn.dataset.project];
        if (!d) return;

        lastModalOpener = btn;
        document.getElementById("modalTag").textContent = "// " + d.tag;
        document.getElementById("modalTitle").textContent = d.title;
        document.getElementById("modalText").textContent = d.text;

        const listEl = document.getElementById("modalList");
        listEl.replaceChildren();
        d.list.forEach((item) => {
          const li = document.createElement("li");
          li.textContent = item;
          listEl.appendChild(li);
        });

        const toolsEl = document.getElementById("modalTools");
        toolsEl.replaceChildren();
        d.tools.forEach((tool) => {
          const span = document.createElement("span");
          span.className = "chip";
          span.textContent = tool;
          toolsEl.appendChild(span);
        });

        // Dynamic evidence summary (replaces static placeholder text safely)
        const mediaEl = document.getElementById("modalMedia");
        if (mediaEl) {
          mediaEl.replaceChildren();
          const badge = document.createElement("div");
          badge.className = "modal-preview-badge";
          badge.textContent = d.scope;
          mediaEl.appendChild(badge);

          const summary = document.createElement("p");
          summary.className = "modal-preview-summary";
          summary.textContent = d.list[0] || d.text;
          mediaEl.appendChild(summary);

          if (d.artifactUrl && d.artifactLabel) {
            const link = document.createElement("a");
            link.className = "btn modal-preview-link";
            link.href = d.artifactUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = d.artifactLabel;
            mediaEl.appendChild(link);
          }
        }

        const repo = document.getElementById("modalRepo");
        const pending = document.getElementById("modalRepoPending");
        if (d.repo) {
          repo.href = d.repo;
          repo.classList.remove("hidden");
          pending.classList.add("hidden");
        } else {
          repo.removeAttribute("href");
          repo.classList.add("hidden");
          pending.classList.remove("hidden");
        }

        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        syncBodyDialogLock();
        if (modalClose) modalClose.focus();
      });
    });

    if (modalClose) {
      modalClose.addEventListener("click", closeModal);
    }
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    modal.addEventListener("keydown", (e) => trapFocus(modal, e));
  }

  // Command palette (resets filter on re-open, Enter works immediately, ArrowUp/Down supported)
  const palette = document.getElementById("palette");
  const paletteBtn = document.getElementById("paletteBtn");
  const paletteInput = document.getElementById("commandInput");
  const paletteEmpty = document.getElementById("paletteEmpty");
  const commandButtons = [...document.querySelectorAll(".command")];
  let lastPaletteOpener = null;
  let activeCommandIdx = 0;

  function getVisibleCommands() {
    return commandButtons.filter((c) => !c.hidden);
  }

  function updateCommandSelection(index) {
    const visible = getVisibleCommands();
    commandButtons.forEach((c) => {
      c.classList.remove("selected");
      c.setAttribute("aria-selected", "false");
    });
    if (!visible.length) {
      activeCommandIdx = -1;
      return;
    }
    activeCommandIdx = ((index % visible.length) + visible.length) % visible.length;
    const current = visible[activeCommandIdx];
    current.classList.add("selected");
    current.setAttribute("aria-selected", "true");
  }

  function filterCommands(query) {
    const q = (query || "").toLowerCase().trim();
    commandButtons.forEach((c) => {
      c.hidden = Boolean(q && !c.textContent.toLowerCase().includes(q));
    });
    const visible = getVisibleCommands();
    if (paletteEmpty) {
      paletteEmpty.classList.toggle("hidden", visible.length > 0);
    }
    updateCommandSelection(0);
  }

  function closePalette(restoreFocus = true) {
    if (!palette || !palette.classList.contains("open")) return;
    palette.classList.remove("open");
    palette.setAttribute("aria-hidden", "true");
    syncBodyDialogLock();
    const opener = lastPaletteOpener;
    lastPaletteOpener = null;
    if (restoreFocus && opener && typeof opener.focus === "function") {
      window.requestAnimationFrame(() => opener.focus());
    }
  }

  function openPalette() {
    if (!palette || !paletteInput) return;
    closeMobileMenu();
    lastPaletteOpener = document.activeElement;
    paletteInput.value = "";
    filterCommands("");
    palette.classList.add("open");
    palette.setAttribute("aria-hidden", "false");
    syncBodyDialogLock();
    window.setTimeout(() => paletteInput.focus(), 20);
  }

  function triggerCvDownload() {
    const a = document.createElement("a");
    a.href = "cv.pdf";
    a.download = "Abdelrhman_Elmsawy_CV.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function runCommandAction(action) {
    if (action === "theme") {
      toggleTheme();
      closePalette(true);
      return;
    }
    if (action === "cv") {
      triggerCvDownload();
      closePalette(true);
      return;
    }
    const sectionMap = {
      projects: "projects",
      expertise: "expertise",
      services: "services",
      lab: "lab",
      contact: "contact",
    };
    const targetId = sectionMap[action];
    if (targetId) {
      const target = document.getElementById(targetId);
      closePalette(false);
      revealTargetAndAbove(target);
      window.location.hash = "#" + targetId;
      if (target) {
        target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }
      return;
    }
    closePalette(true);
  }

  if (palette && paletteInput) {
    if (paletteBtn) {
      paletteBtn.addEventListener("click", openPalette);
    }
    palette.addEventListener("click", (e) => {
      if (e.target === palette) closePalette(true);
    });
    palette.addEventListener("keydown", (e) => trapFocus(palette, e));

    commandButtons.forEach((btn) => {
      btn.addEventListener("click", () => runCommandAction(btn.dataset.action));
      btn.addEventListener("mouseenter", () => {
        const idx = getVisibleCommands().indexOf(btn);
        if (idx !== -1) updateCommandSelection(idx);
      });
    });

    paletteInput.addEventListener("input", () => filterCommands(paletteInput.value));
    paletteInput.addEventListener("keydown", (e) => {
      const visible = getVisibleCommands();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (visible.length) updateCommandSelection(activeCommandIdx + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (visible.length) updateCommandSelection(activeCommandIdx - 1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        const targetBtn = visible[activeCommandIdx] || visible[0];
        if (targetBtn) runCommandAction(targetBtn.dataset.action);
      }
    });
  }

  // Global keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && palette) {
      e.preventDefault();
      if (palette.classList.contains("open")) {
        closePalette(true);
      } else {
        openPalette();
      }
    }
    if (e.key === "Escape") {
      closePalette(true);
      closeModal();
      closeMobileMenu();
    }
  });
})();
