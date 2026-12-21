(() => {
  // Theme switcher (shares localStorage pattern with fde.huaqloud.com)
  const THEME_KEY = "fde_playbook_theme";
  const toggleBtn = document.getElementById("themeToggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
    });
  }

  // Mobile nav menu
  const navToggle = document.getElementById("navToggle");
  const mmenu = document.getElementById("mmenu");
  if (navToggle && mmenu) {
    navToggle.addEventListener("click", () => {
      const open = mmenu.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Copy buttons for code blocks and contact chips
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy-target], .copy-btn");
    if (!btn) return;
    let text = "";
    if (btn.dataset.copyText) {
      text = btn.dataset.copyText;
    } else if (btn.classList.contains("copy-btn")) {
      const code = btn.closest(".code-wrap")?.querySelector("pre code");
      if (code) text = code.textContent || "";
    }
    if (!text) return;
    const old = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "已复制";
    } catch (_) {
      btn.textContent = "请手动复制";
    }
    setTimeout(() => { btn.textContent = old; }, 1400);
  });

  // Active TOC highlight on scroll
  const tocLinks = Array.from(document.querySelectorAll(".toc-list a[href^='#']"));
  if (tocLinks.length > 0) {
    const headings = tocLinks
      .map((a) => document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))))
      .filter(Boolean);
    const updateToc = () => {
      let current = headings[0]?.id;
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= 120) current = h.id;
      }
      tocLinks.forEach((a) => {
        const match = decodeURIComponent(a.getAttribute("href").slice(1)) === current;
        a.classList.toggle("active", match);
      });
    };
    window.addEventListener("scroll", updateToc, { passive: true });
    updateToc();
  }

  // Initialize local Mermaid diagrams if present
  if (document.querySelector(".mermaid") && window.mermaid) {
    window.mermaid.initialize({
      startOnLoad: true,
      theme: "neutral",
      securityLevel: "strict",
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
      flowchart: { htmlLabels: true, curve: "basis" }
    });
  }
})();
