(() => {
  try {
    const saved = localStorage.getItem("ae-theme") || localStorage.getItem("theme") || "";
    if (saved === "light") {
      document.documentElement.dataset.theme = "light";
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute("content", "#f4f8f6");
      if (!localStorage.getItem("ae-theme")) {
        localStorage.setItem("ae-theme", "light");
      }
    }
  } catch (e) {}
})();
