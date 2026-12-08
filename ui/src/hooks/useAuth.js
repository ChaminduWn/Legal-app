import { useState } from "react";
import { getCurrentAccount, registerAccount, signIn as authenticate, signOut as endSession } from "../api/auth.js";

export default function useAuth() {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(false);

  async function signIn(credentials, administrator = false) {
    setLoading(true);
    try { const result = await authenticate(credentials, administrator); setAccount(result.account || null); return result; }
    finally { setLoading(false); }
  }

  async function register(details) {
    setLoading(true);
    try { const result = await registerAccount(details); setAccount(result.account || null); return result; }
    finally { setLoading(false); }
  }

  async function loadAccount() {
    setLoading(true);
    try { const result = await getCurrentAccount(); setAccount(result); return result; }
    finally { setLoading(false); }
  }

  async function signOut() { await endSession(); setAccount(null); }
  return { account, loading, signIn, register, loadAccount, signOut };
}
