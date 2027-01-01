// Same-origin API: Vercel forwards explicit account routes to the backend.
// No bearer token or identity is stored in browser storage.
export async function accountRequest(path, body, timeoutMs = 30000) {
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),timeoutMs);
  try {
    const response = await fetch("/api/" + path, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    let data;
    try { data = await response.json(); } catch { throw new Error("Account service unavailable. Try again later."); }
    if (!response.ok) throw Object.assign(new Error(data.message || "Unable to complete request"), { status: response.status });
    return data;
  } catch (error) {
    if (error.name === "AbortError" || error instanceof TypeError) throw new Error("Account service did not respond. Check your account before trying again.");
    throw error;
  } finally { clearTimeout(timeout); }
}
