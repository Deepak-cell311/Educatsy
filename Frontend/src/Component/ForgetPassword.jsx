import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const ForgetPassword = () => {
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setError("");
    if (busy) return;
    if (!email || !currentPassword || newPassword !== confirmPassword ||
        newPassword.length < 12 || new TextEncoder().encode(newPassword).length > 72) {
      setError("Enter your current password and matching new passwords of at least 12 characters (up to 72 UTF-8 bytes).");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('https://educatsy-3rtz.onrender.com/api/user/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, currentPassword, newPassword }),
      });
      const data = await response.json();
      if (response.ok && data.message === "Password changed successfully") {
        localStorage.removeItem("Users");
        toast.success("Password changed. Sign in again.");
        navigate('/login');
        window.location.reload();
      } else {
        setError(data.message || "Unable to change password.");
      }
    } catch (_error) {
      setError("Unable to change password. Try again later.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="d-flex flex-column align-items-center" style={{ margin: "5rem auto", padding: "1rem", maxWidth: "36rem" }}>
      <h1>Change your password</h1>
      <p>Forgot your password? Account recovery is currently unavailable. This form requires your current password.</p>
      <form onSubmit={handleChangePassword}>
        <label htmlFor="email">Email</label>
        <input required className="form-control" type="email" id="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
        <label htmlFor="currentPassword">Current password</label>
        <input required className="form-control" type="password" id="currentPassword" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
        <label htmlFor="newPassword">New password</label>
        <input required minLength={12} className="form-control" type="password" id="newPassword" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
        <label htmlFor="confirmPassword">Confirm new password</label>
        <input required minLength={12} className="form-control" type="password" id="confirmPassword" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
        {error && <div role="alert">{error}</div>}
        <button className="btn btn-primary mt-3" type="submit" disabled={busy}>{busy ? "Changing…" : "Change password"}</button>
      </form>
      <Link to="/login">Return to sign in</Link>
    </section>
  );
};
export default ForgetPassword;
