export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request);
    const headers = new Headers(res.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("X-Frame-Options", "DENY");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    const ct = headers.get("Content-Type") || "";
    if (ct.includes("text/css") || ct.includes("javascript")) {
      headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
    } else if (ct.includes("text/html")) {
      headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    }
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers
    });
  }
};
