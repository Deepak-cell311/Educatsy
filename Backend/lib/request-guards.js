const crypto = require("node:crypto");
// Bounded single-process demo throttling; proxy forwarding headers are deliberately
// not trusted. A distributed production limiter and actual edge rate controls remain required.
function credentialThrottle({ max = 20, total = 240, windowMs = 10 * 60 * 1000, maxKeys = 4096 } = {}) {
  let reset = Date.now() + windowMs, count = 0;
  const keys = new Map();
  return (req,res,next) => {
    if (Date.now() >= reset) { reset = Date.now() + windowMs; count = 0; keys.clear(); }
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0,254) : "_invalid";
    const key = crypto.createHash("sha256").update(email).digest("hex");
    if (count >= total || (keys.get(key) || 0) >= max || (!keys.has(key) && keys.size >= maxKeys)) {
      return res.status(429).set("Retry-After", String(Math.max(1, Math.ceil((reset-Date.now())/1000)))).json({ message: "Too many attempts. Try again later." });
    }
    count++;
    keys.set(key,(keys.get(key)||0)+1);
    next();
  };
}
function sameOrigin(origins) {
  return (req,res,next) => {
    res.set("Cache-Control","no-store");
    if (req.method === "GET" || req.method === "HEAD") return next();
    if (!origins.has(req.get("Origin"))) return res.status(403).json({ message: "Invalid request origin" });
    if (!req.is("application/json")) return res.status(415).json({ message: "JSON required" });
    next();
  };
}
module.exports = {credentialThrottle,sameOrigin};
