// ==========================================================================
// ORDIOR · Resilient Zero-Dependency API Client
// ==========================================================================

const DEFAULT_TIMEOUT_MS = 6000;

export async function fetchApi(pathname) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const res = await fetch(pathname, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload || payload.ok !== true) {
      return { ok: false, status: res.status, payload };
    }
    return { ok: true, status: res.status, data: payload.data ?? payload };
  } catch {
    return { ok: false, status: 0, payload: null };
  } finally {
    clearTimeout(timer);
  }
}

export async function postInquiry(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch("/api/inquiries", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const payload = await res.json().catch(() => null);
    return {
      ok: res.ok && Boolean(payload?.ok),
      status: res.status,
      data: payload?.data ?? null,
      error: payload?.error ?? null
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: {
        code: "NETWORK_ERROR",
        message: "网络连接异常，请检查本地或服务器连接后重试。"
      }
    };
  } finally {
    clearTimeout(timer);
  }
}
