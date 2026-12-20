import { NextResponse } from 'next/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { getMe } from '@/lib/auth';

const admin = () =>
  createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

export async function POST(req: Request) {
  const { profile } = await getMe();
  if (profile.role !== 'admin') return NextResponse.json({ error: 'Không có quyền' }, { status: 403 });
  const { username, name, password, role } = await req.json();
  const u = String(username ?? '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(u)) return NextResponse.json({ error: 'ID gồm 3-30 ký tự a-z, 0-9, . _ -' }, { status: 400 });
  if (String(password ?? '').length < 6) return NextResponse.json({ error: 'Mật khẩu tối thiểu 6 ký tự' }, { status: 400 });

  const sb = admin();
  const { count } = await sb.from('profiles').select('id', { count: 'exact', head: true });
  if ((count ?? 0) >= 10) return NextResponse.json({ error: 'Nhóm đã đủ 10 thành viên' }, { status: 400 });

  const { data, error } = await sb.auth.admin.createUser({
    email: `${u}@peony.app`,
    password,
    email_confirm: true,
    user_metadata: { username: u, name: name || u },
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (role === 'admin') await sb.from('profiles').update({ role: 'admin' }).eq('id', data.user.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { profile, user } = await getMe();
  if (profile.role !== 'admin') return NextResponse.json({ error: 'Không có quyền' }, { status: 403 });
  const { id } = await req.json();
  if (id === user.id) return NextResponse.json({ error: 'Không thể tự xóa mình' }, { status: 400 });
  const { error } = await admin().auth.admin.deleteUser(id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
