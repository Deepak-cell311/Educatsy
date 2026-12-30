const crypto = require("node:crypto");
const User = require("../models/User");

const lifetime = 8 * 60 * 60 * 1000;
function cookieOptions(dev) {
  return { httpOnly: true, secure: !dev, sameSite: "strict", path: "/" };
}
function cookieName(dev) { return dev ? "aaroh_session_dev" : "__Host-aaroh_session"; }
function digest(token) { return crypto.createHash("sha256").update(token).digest("hex"); }
function sessionFilter(req, dev) {
  const key = cookieName(dev);
  const matches = (req.headers.cookie || "").split(";").map(x => x.trim())
    .filter(x => x.startsWith(key + "=")).map(x => x.slice(key.length + 1));
  if (matches.length !== 1 || !/^[a-f0-9]{64}$/.test(matches[0])) return null;
  return { sessionDigest: digest(matches[0]), sessionExpiresAt: { $gt: new Date() } };
}
const publicUser = user => ({ _id: user._id, username: user.username, email: user.email });
const progress = user => Object.fromEntries((user.learningCompleted || []).map(key => [key,true]));
const account = user => ({ user: publicUser(user), progress: progress(user) });
async function issueSession(user, res, dev) {
  const token = crypto.randomBytes(32).toString("hex");
  const saved = await User.findOneAndUpdate(
    { _id: user._id, password: user.password },
    { $set: { sessionDigest: digest(token), sessionExpiresAt: new Date(Date.now() + lifetime) } },
    { new: true }
  );
  if (!saved) return null;
  res.cookie(cookieName(dev), token, { ...cookieOptions(dev), maxAge: lifetime });
  return account(saved);
}
function clearSessionCookie(res, dev) { res.clearCookie(cookieName(dev), cookieOptions(dev)); }
module.exports = { sessionFilter, issueSession, clearSessionCookie, account,progress };
