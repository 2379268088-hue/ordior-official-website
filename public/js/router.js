// ==========================================================================
// ORDIOR · Clean 6-Route History API Router
// Supports pushState, popstate, trailing-slash normalization, query params &
// legacy #hash redirects while keeping all API-hydrated state alive in memory.
// ==========================================================================

export const ROUTE_TITLES = Object.freeze({
  "/": "海南临绪元畴智能科技有限公司 · ORDIOR 临绪元畴 | 产教融合型数字化服务",
  "/dual-mode": "01 产教融合双模式 · ORDIOR 临绪元畴",
  "/systems": "02 核心场景与系统演示台 · ORDIOR 临绪元畴",
  "/workshop": "03 鸿蒙双创工坊与实训梯队 · ORDIOR 临绪元畴",
  "/research": "04 试验区调研档案 · ORDIOR 临绪元畴",
  "/contact": "05 合作洽谈与梯队加入 · ORDIOR 临绪元畴"
});

const HASH_TO_ROUTE = Object.freeze({
  "#top": "/",
  "#dual-mode": "/dual-mode",
  "#workbench": "/systems",
  "#systems": "/systems",
  "#workshop": "/workshop",
  "#research": "/research",
  "#inquiry": "/contact",
  "#contact": "/contact"
});

function normalizePath(pathname) {
  if (!pathname || pathname === "/") return "/";
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed || "/";
}

export function resolveCleanDestination(rawHref) {
  const parsed = new URL(rawHref, window.location.origin);
  const hashKey = parsed.hash ? parsed.hash.toLowerCase() : "";

  if (hashKey && Object.hasOwn(HASH_TO_ROUTE, hashKey)) {
    const mappedRoute = HASH_TO_ROUTE[hashKey];
    return {
      route: mappedRoute,
      search: parsed.search,
      canonicalUrl: `${mappedRoute}${parsed.search}`,
      searchParams: parsed.searchParams,
      redirected: true
    };
  }

  const normalized = normalizePath(parsed.pathname);
  if (Object.hasOwn(ROUTE_TITLES, normalized)) {
    const canonicalUrl = `${normalized}${parsed.search}`;
    const currentFull = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    return {
      route: normalized,
      search: parsed.search,
      canonicalUrl,
      searchParams: parsed.searchParams,
      redirected: canonicalUrl !== currentFull
    };
  }

  return {
    route: "/",
    search: "",
    canonicalUrl: "/",
    searchParams: new URLSearchParams(),
    redirected: true
  };
}

export function initRouter({ closeMobileMenu, onRouteChange } = {}) {
  const views = Array.from(document.querySelectorAll("[data-route-view]"));
  const navLinks = Array.from(document.querySelectorAll("[data-nav-route]"));

  function renderDestination(dest, { scrollToTop = true } = {}) {
    for (const view of views) {
      view.hidden = view.dataset.routeView !== dest.route;
    }

    for (const link of navLinks) {
      if (link.dataset.navRoute === dest.route) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }

    document.title = ROUTE_TITLES[dest.route] || ROUTE_TITLES["/"];

    if (typeof closeMobileMenu === "function") {
      closeMobileMenu();
    }

    if (typeof onRouteChange === "function") {
      onRouteChange({ route: dest.route, searchParams: dest.searchParams });
    }

    if (scrollToTop) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }

  function navigate(targetHref, { replace = false, scrollToTop = true } = {}) {
    const dest = resolveCleanDestination(targetHref);
    const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (replace || dest.redirected) {
      if (currentHref !== dest.canonicalUrl) {
        window.history.replaceState({ route: dest.route }, "", dest.canonicalUrl);
      }
    } else if (currentHref !== dest.canonicalUrl) {
      window.history.pushState({ route: dest.route }, "", dest.canonicalUrl);
    }

    renderDestination(dest, { scrollToTop });
  }

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const anchor = e.target?.closest?.("a[href]");
    if (!anchor) return;
    if (anchor.target && anchor.target !== "_self") return;
    if (anchor.hasAttribute("download")) return;

    const rawAttr = anchor.getAttribute("href") || "";
    if (!rawAttr) return;

    // Preserve intra-page accessibility anchors (#main-content, #field-*) while redirecting legacy section hashes
    if (rawAttr.startsWith("#")) {
      const lower = rawAttr.toLowerCase();
      if (Object.hasOwn(HASH_TO_ROUTE, lower)) {
        e.preventDefault();
        navigate(HASH_TO_ROUTE[lower]);
      }
      return;
    }

    let parsed;
    try {
      parsed = new URL(anchor.href, window.location.origin);
    } catch {
      return;
    }

    if (parsed.origin !== window.location.origin) return;
    if (parsed.pathname.startsWith("/api/")) return;
    if (/\.[a-z0-9]{1,8}$/i.test(parsed.pathname)) return;

    e.preventDefault();
    navigate(`${parsed.pathname}${parsed.search}${parsed.hash}`);
  });

  window.addEventListener("popstate", () => {
    const dest = resolveCleanDestination(window.location.href);
    if (dest.redirected) {
      window.history.replaceState({ route: dest.route }, "", dest.canonicalUrl);
    }
    renderDestination(dest, { scrollToTop: true });
  });

  window.addEventListener("hashchange", () => {
    const lower = window.location.hash.toLowerCase();
    if (Object.hasOwn(HASH_TO_ROUTE, lower)) {
      navigate(HASH_TO_ROUTE[lower], { replace: true, scrollToTop: true });
    }
  });

  // Initial synchronous activation before first paint
  navigate(window.location.href, { replace: true, scrollToTop: false });

  return { navigate };
}
