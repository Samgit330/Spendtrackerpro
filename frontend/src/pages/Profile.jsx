import { useState } from "react";
import { Key, User } from "@phosphor-icons/react";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED"];

function Notice({ msg }) {
  if (!msg) return null;
  return (
    <p
      role="status"
      className={`rounded-[10px] border px-4 py-2.5 text-sm ${
        msg.ok ? "border-pos/25 bg-pos/10 text-pos" : "border-neg/25 bg-neg/10 text-neg"
      }`}
    >
      {msg.text}
    </p>
  );
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({ name: user?.name ?? "", currency: user?.currency ?? "INR" });
  const [pwd, setPwd] = useState({ current_password: "", new_password: "" });
  const [msg1, setMsg1] = useState(null);
  const [msg2, setMsg2] = useState(null);

  const saveProfile = async (e) => {
    e.preventDefault();
    setMsg1(null);
    try {
      const r = await client.put("/users/me", profile);
      setUser(r.data);
      setMsg1({ ok: true, text: "Profile saved." });
    } catch (err) {
      setMsg1({ ok: false, text: getErrorMessage(err) });
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setMsg2(null);
    try {
      await client.put("/users/change-password", pwd);
      setPwd({ current_password: "", new_password: "" });
      setMsg2({ ok: true, text: "Password updated." });
    } catch (err) {
      setMsg2({ ok: false, text: getErrorMessage(err) });
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Profile settings</h1>
        <p className="mt-1 text-sm text-muted">Your account details and credentials.</p>
      </header>

      {/* Personal info */}
      <form onSubmit={saveProfile} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <User size={16} weight="duotone" className="text-accent" /> Personal info
        </h2>
        <Notice msg={msg1} />
        <div>
          <label className="label" htmlFor="pf-name">Full name</label>
          <input
            id="pf-name"
            required
            minLength={2}
            autoComplete="name"
            className="input"
            value={profile.name}
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
          />
        </div>
        <div>
          <label className="label" htmlFor="pf-email">Email</label>
          <input id="pf-email" disabled readOnly className="input cursor-not-allowed bg-canvas text-muted" value={user?.email ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="pf-cur">Preferred currency</label>
          <select
            id="pf-cur"
            className="input w-auto"
            value={profile.currency}
            onChange={(e) => setProfile({ ...profile, currency: e.target.value })}
          >
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <button className="btn-primary">Save profile</button>
      </form>

      {/* Password */}
      <form onSubmit={savePassword} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <Key size={16} weight="duotone" className="text-accent" /> Change password
        </h2>
        <Notice msg={msg2} />
        <div>
          <label className="label" htmlFor="pw-current">Current password</label>
          <input
            id="pw-current"
            type="password"
            required
            autoComplete="current-password"
            className="input"
            value={pwd.current_password}
            onChange={(e) => setPwd({ ...pwd, current_password: e.target.value })}
          />
        </div>
        <div>
          <label className="label" htmlFor="pw-new">New password</label>
          <input
            id="pw-new"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            className="input"
            placeholder="Six characters minimum"
            value={pwd.new_password}
            onChange={(e) => setPwd({ ...pwd, new_password: e.target.value })}
          />
        </div>
        <button className="btn-primary">Update password</button>
      </form>

      {user?.created_at && (
        <p className="text-xs text-faint">
          Member since{" "}
          {new Date(user.created_at).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      )}
    </div>
  );
}
