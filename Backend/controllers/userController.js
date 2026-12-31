const User = require("../models/User");
const bcrypt = require("bcryptjs");

// bcrypt only uses the first 72 bytes. Reject longer values rather than
// silently accepting/truncating them. Existing short passwords may log in.
const validEmail = value => typeof value === "string" &&
  value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const validPassword = value => typeof value === "string" &&
  value.length > 0 && Buffer.byteLength(value, "utf8") <= 72;
const validNewPassword = value => validPassword(value) && value.length >= 12;
const publicUser = user => ({
  _id: user._id,
  username: user.username,
  email: user.email,
});
// Dummy comparison also runs for an unknown account, reducing timing
// differences. It is not an account password or a signing secret.
const dummyHash = bcrypt.hashSync("unused-dummy-password-for-timing", 10);
const invalidCredentials = res => res.status(400).json({ message: "Invalid credentials" });
const serverError = res => res.status(500).json({ message: "Unable to complete request" });

const resetPassword = async (_req, res) => {
  // No verified recovery channel exists. The old endpoint must never
  // mutate an account, even if a cached frontend still calls it.
  return res.status(410).json({
    message: "Password recovery is unavailable. Change your password using your current password.",
  });
};

const changePassword = async (req, res) => {
  try {
    const { email, currentPassword, newPassword } = req.body || {};
    if (!validEmail(email) || !validPassword(currentPassword) ||
        !validNewPassword(newPassword)) {
      return res.status(400).json({ message: "Provide a valid email, current password and a new password of at least 12 characters (up to 72 UTF-8 bytes)" });
    }
    const user = await User.findOne({ email });
    const matches = await bcrypt.compare(currentPassword, user ? user.password : dummyHash);
    if (!user || !matches) return invalidCredentials(res);
    const hash = await bcrypt.hash(newPassword, 10);
    // Compare-and-swap: a concurrent password change invalidates this
    // request before any write, instead of allowing a stale credential.
    const result = await User.updateOne(
      { _id: user._id, password: user.password },
      { $set: { password: hash }, $unset: { sessionDigest: 1, sessionExpiresAt: 1 } },
    );
    if (result.modifiedCount !== 1) return invalidCredentials(res);
    return res.status(200).json({ message: "Password changed successfully" });
  } catch (_error) {
    return serverError(res);
  }
};

const signup = async (req, res) => {
  try {
    const { username, email, password } = req.body || {};
    if (typeof username !== "string" || !username.trim() ||
        username.length > 100 || !validEmail(email) || !validNewPassword(password)) {
      return res.status(400).json({ message: "Provide a username, valid email and a password of at least 12 characters (up to 72 UTF-8 bytes)" });
    }
    if (await User.findOne({ email })) {
      return res.status(400).json({ message: "user already exist" });
    }
    const user = new User({
      username: username.trim(),
      email,
      password: await bcrypt.hash(password, 10),
    });
    await user.save();
    return res.status(200).json({ message: "Created user successfully", user: publicUser(user) });
  } catch (error) {
    // Duplicate-key races should have the same result as an existing email.
    if (error && error.code === 11000) {
      return res.status(400).json({ message: "user already exist" });
    }
    return serverError(res);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!validEmail(email) || !validPassword(password)) return invalidCredentials(res);
    const user = await User.findOne({ email });
    const matches = await bcrypt.compare(password, user ? user.password : dummyHash);
    if (!user || !matches) return invalidCredentials(res);
    return res.status(200).json({ message: "Login successful", user: publicUser(user) });
  } catch (_error) {
    return serverError(res);
  }
};

module.exports = { signup, login, resetPassword, changePassword };
