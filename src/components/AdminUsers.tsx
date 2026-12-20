'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminUsers({ users, meId }: { users: any[]; meId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg('');
    const body = Object.fromEntries(new FormData(form));
    const r = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(j.error ?? 'Lỗi');
    form.reset();
    setMsg('Đã tạo tài khoản.');
    router.refresh();
  }

  async function del(id: string, name: string) {
    if (!confirm(`Xóa thành viên ${name}? Toàn bộ dữ liệu cá nhân của họ sẽ mất.`)) return;
    const r = await fetch('/api/admin/users', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? 'Lỗi');
    router.refresh();
  }

  return (
    <div className="card tape">
      <h3>Thành viên ({users.length}/10)</h3>
      <table>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.name} <span className="muted">@{u.username}</span></td>
              <td><span className={`tag ${u.role === 'admin' ? 'tag-p' : ''}`}>{u.role}</span></td>
              <td>{u.id !== meId && <button className="btn btn-danger btn-sm" onClick={() => del(u.id, u.name)}>Xóa</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <form onSubmit={add} className="mt-3 grid gap-2 sm:grid-cols-2">
        <input name="username" className="input" placeholder="ID đăng nhập" required />
        <input name="name" className="input" placeholder="Tên hiển thị" required />
        <input name="password" type="text" className="input" placeholder="Mật khẩu (≥ 6 ký tự)" required />
        <select name="role" className="input"><option value="member">Thành viên</option><option value="admin">Admin</option></select>
        <button className="btn sm:col-span-2" disabled={busy}>Tạo tài khoản</button>
      </form>
      {msg && <div className="muted mt-2">{msg}</div>}
    </div>
  );
}
