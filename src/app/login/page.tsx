'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const f = new FormData(e.currentTarget);
    const username = String(f.get('username')).trim().toLowerCase();
    const { error } = await createClient().auth.signInWithPassword({
      email: `${username}@peony.app`,
      password: String(f.get('password')),
    });
    if (error) {
      setErr('Sai ID hoặc mật khẩu.');
      setBusy(false);
      return;
    }
    router.push('/');
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card tape w-full max-w-sm space-y-3">
        <div className="text-center">
          <div className="font-hand text-2xl text-pink">learn · organize · share</div>
          <h1>Peony Study Hub</h1>
        </div>
        <input name="username" className="input w-full" placeholder="ID đăng nhập" required autoComplete="username" />
        <input name="password" type="password" className="input w-full" placeholder="Mật khẩu" required autoComplete="current-password" />
        {err && <div className="text-sm text-red-700">{err}</div>}
        <button className="btn w-full" disabled={busy}>{busy ? 'Đang vào…' : 'Đăng nhập'}</button>
        <p className="muted text-center">Tài khoản do admin cấp.</p>
      </form>
    </div>
  );
}
