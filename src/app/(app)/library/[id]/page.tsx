import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMe } from '@/lib/auth';
import { LEVELS, fd, kb } from '@/lib/constants';
import { toggleBookmark, togglePin, deleteDoc, updateDoc, reportDoc, addComment, deleteComment } from '@/app/actions';
import Preview from '@/components/Preview';
import Opt from '@/components/Opt';

export default async function DocPage({ params }: { params: { id: string } }) {
  const { supabase, user, profile } = await getMe();
  const { data: d } = await supabase.from('documents').select('*, profiles(name)').eq('id', params.id).maybeSingle();
  if (!d) notFound();

  await supabase.from('doc_reads').insert({ user_id: user.id, doc_id: d.id });
  const [{ data: comments }, { data: bm }] = await Promise.all([
    supabase.from('comments').select('*, profiles(name)').eq('doc_id', d.id).order('created_at'),
    supabase.from('bookmarks').select('doc_id').eq('user_id', user.id).eq('doc_id', d.id).maybeSingle(),
  ]);
  const can = d.owner === user.id || profile.role === 'admin';

  return (
    <div className="space-y-4">
      <Link href="/library" className="muted">← Thư viện</Link>
      <div className="row justify-between">
        <h1>{d.pinned && '📌 '}{d.title}</h1>
        <div className="row">
          <form action={toggleBookmark}><input type="hidden" name="id" value={d.id} /><button className="btn btn-alt btn-sm">{bm ? '★ Đã đánh dấu' : '☆ Đánh dấu'}</button></form>
          {can && <form action={togglePin}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="pinned" value={String(!!d.pinned)} /><button className="btn btn-alt btn-sm">{d.pinned ? 'Bỏ ghim' : 'Ghim'}</button></form>}
          <form action={reportDoc}><input type="hidden" name="title" value={d.title} /><button className="btn btn-alt btn-sm">Báo cáo sai/trùng</button></form>
        </div>
      </div>

      <div className="card">
        <div className="row mb-2">
          <span className="tag tag-g">{d.subject}</span><span className="tag">{d.doc_type}</span><span className="tag tag-p">{d.level}</span><span className="tag">v{d.version}</span>
        </div>
        <table>
          <tbody>
            <tr><td>Kỳ thi</td><td>{d.exam}</td></tr>
            <tr><td>Chương</td><td>{d.chapter || '—'}</td></tr>
            <tr><td>Người đăng</td><td>{d.profiles?.name}, {fd(d.created_at)}</td></tr>
            <tr><td>Nguồn</td><td>{d.source || '—'}</td></tr>
            <tr><td>Tags</td><td>{d.tags?.map((t: string) => <span key={t} className="tag mr-1">{t}</span>) ?? '—'}</td></tr>
            <tr><td>Tệp</td><td>{d.file_name ? `${d.file_name} (${kb(d.file_size)})` : 'Không có tệp đính kèm'}</td></tr>
          </tbody>
        </table>
        {d.description && <p className="mt-2">{d.description}</p>}
        {d.history?.length > 0 && (
          <p className="muted mt-2">Lịch sử: {d.history.map((h: any) => `v${h.v} (${fd(h.at)})`).join(' · ')}</p>
        )}
      </div>

      {d.file_path && (
        <div className="card">
          <h3>Xem trước</h3>
          <Preview path={d.file_path} name={d.file_name} />
        </div>
      )}

      {can && (
        <details className="card">
          <summary className="cursor-pointer font-bold text-olive">Sửa thông tin (tạo phiên bản mới)</summary>
          <form action={updateDoc} className="mt-3 space-y-2">
            <input type="hidden" name="id" value={d.id} />
            <input name="title" defaultValue={d.title} className="input w-full" />
            <div className="row">
              <input name="chapter" defaultValue={d.chapter} className="input" placeholder="Chương" />
              <select name="level" defaultValue={d.level} className="input"><Opt list={LEVELS} /></select>
              <input name="source" defaultValue={d.source} className="input" placeholder="Nguồn" />
            </div>
            <input name="tags" defaultValue={d.tags?.join(', ')} className="input w-full" placeholder="Tags" />
            <textarea name="description" defaultValue={d.description} className="input w-full" rows={2} />
            <div className="row">
              <button className="btn btn-sm">Lưu</button>
            </div>
          </form>
          <form action={deleteDoc} className="mt-3">
            <input type="hidden" name="id" value={d.id} />
            <button className="btn btn-danger btn-sm">Xóa tài liệu</button>
          </form>
        </details>
      )}

      <div className="card">
        <h3>Bình luận ({comments?.length ?? 0})</h3>
        {comments?.map((c: any) => (
          <div key={c.id} className="border-b border-dashed border-line py-2 text-sm last:border-0">
            <b>{c.profiles?.name}</b> <span className="muted">{fd(c.created_at)}</span>
            <div>{c.body}</div>
            {(c.user_id === user.id || profile.role === 'admin') && (
              <form action={deleteComment} className="inline">
                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="doc_id" value={d.id} />
                <button className="muted underline">xóa</button>
              </form>
            )}
          </div>
        ))}
        <form action={addComment} className="row mt-2">
          <input type="hidden" name="doc_id" value={d.id} /><input type="hidden" name="title" value={d.title} />
          <input name="body" className="input flex-1" placeholder="Viết bình luận…" required />
          <button className="btn btn-sm">Gửi</button>
        </form>
      </div>
    </div>
  );
}
