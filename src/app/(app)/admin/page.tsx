import { getMe } from '@/lib/auth';
import { fd } from '@/lib/constants';
import { setLeaderboard } from '@/app/actions';
import AdminUsers from '@/components/AdminUsers';

export default async function Admin() {
  const { supabase, user, profile } = await getMe();
  if (profile.role !== 'admin') return <div className="card note">Chỉ admin mới vào được khu vực này.</div>;

  const [users, acts, lb] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at'),
    supabase.from('activity').select('text,created_at,profiles(name)').order('created_at', { ascending: false }).limit(15),
    supabase.from('settings').select('value').eq('key', 'leaderboard').maybeSingle(),
  ]);
  const on = lb.data?.value === true;

  return (
    <div className="space-y-4">
      <h1>Quản trị hệ thống</h1>
      <AdminUsers users={users.data ?? []} meId={user.id} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h3>Cài đặt nhóm</h3>
          <form action={setLeaderboard} className="row">
            <input type="hidden" name="on" value={String(!on)} />
            <span>Bảng xếp hạng: <b>{on ? 'đang bật' : 'đang tắt'}</b></span>
            <button className="btn btn-alt btn-sm">{on ? 'Tắt' : 'Bật'}</button>
          </form>
        </div>
        <div className="card">
          <h3>Sao lưu</h3>
          <p className="muted mb-2">Xuất dữ liệu chung (tài liệu, câu hỏi, thảo luận…). Dữ liệu cá nhân không nằm trong bản sao lưu. Tệp gốc nằm trong Supabase Storage.</p>
          <a className="btn btn-sm" href="/api/backup">Tải bản sao lưu JSON</a>
        </div>
      </div>
      <div className="card">
        <h3>Lịch sử hoạt động</h3>
        {acts.data?.map((a: any, i: number) => (
          <div key={i} className="border-b border-dashed border-line py-1.5 text-sm last:border-0"><b>{a.profiles?.name}</b> {a.text} <span className="muted">· {fd(a.created_at)}</span></div>
        ))}
      </div>
    </div>
  );
}
