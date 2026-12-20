import Link from 'next/link';
import { getMe } from '@/lib/auth';
import { fd } from '@/lib/constants';
import { addNote, deleteNote } from '@/app/actions';

export default async function Personal() {
  const { supabase, user, profile } = await getMe();
  const [notes, bms] = await Promise.all([
    supabase.from('notes').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    supabase.from('bookmarks').select('documents(id,title,subject)').eq('user_id', user.id),
  ]);

  return (
    <div className="space-y-4">
      <h1>Không gian cá nhân</h1>
      <p className="muted">Chỉ {profile.name} xem được phần này. Thành viên khác và admin không truy cập được, vì dữ liệu được khóa ở tầng database.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card note">
          <h3>Nhật ký học tập</h3>
          <form action={addNote} className="space-y-2">
            <textarea name="body" className="input w-full" rows={3} placeholder="Hôm nay mình học được…" required />
            <button className="btn btn-sm">Lưu ghi chú</button>
          </form>
          {notes.data?.map((n: any) => (
            <div key={n.id} className="mt-2 border-t border-dashed border-yellow-300 pt-2 text-sm">
              {n.body}
              <div className="muted">{fd(n.created_at)}
                <form action={deleteNote} className="ml-2 inline"><input type="hidden" name="id" value={n.id} /><button className="underline">xóa</button></form>
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>Bộ sưu tập yêu thích</h3>
          {bms.data?.map((b: any) => b.documents && (
            <div key={b.documents.id} className="py-1 text-sm"><Link href={`/library/${b.documents.id}`}>{b.documents.title}</Link> <span className="muted">{b.documents.subject}</span></div>
          ))}
          {!bms.data?.length && <div className="muted">Bấm ☆ ở thư viện để thêm.</div>}
        </div>
      </div>
    </div>
  );
}
