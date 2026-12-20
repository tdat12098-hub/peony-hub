import { getMe } from '@/lib/auth';
import { SUBJECTS, fd } from '@/lib/constants';
import { addThread, deleteThread, toggleLike, addReply, deleteReply } from '@/app/actions';
import Opt from '@/components/Opt';

export default async function Community() {
  const { supabase, user, profile } = await getMe();
  const { data } = await supabase
    .from('threads')
    .select('*, profiles(name), replies(*, profiles(name)), thread_likes(user_id)')
    .order('created_at', { ascending: false });
  const admin = profile.role === 'admin';

  return (
    <div className="space-y-4">
      <h1>Cộng tác &amp; thảo luận</h1>
      <form action={addThread} className="card tape space-y-2">
        <h3>Tạo chủ đề</h3>
        <div className="row">
          <select name="subject" className="input"><Opt list={SUBJECTS} /></select>
          <input name="title" className="input flex-1" placeholder="Tiêu đề" required />
        </div>
        <textarea name="body" className="input w-full" rows={2} placeholder="Nội dung / câu hỏi" />
        <button className="btn btn-sm">Đăng</button>
      </form>

      {data?.map((t: any) => {
        const liked = t.thread_likes.some((l: any) => l.user_id === user.id);
        const replies = [...t.replies].sort((a: any, b: any) => a.created_at.localeCompare(b.created_at));
        return (
          <div key={t.id} className="card">
            <div className="row justify-between">
              <div><span className="tag tag-g">{t.subject}</span> <b>{t.title}</b></div>
              {(t.user_id === user.id || admin) && (
                <form action={deleteThread}><input type="hidden" name="id" value={t.id} /><button className="muted underline">xóa</button></form>
              )}
            </div>
            <div className="muted">{t.profiles?.name} · {fd(t.created_at)}</div>
            <p className="my-2">{t.body}</p>
            <form action={toggleLike}>
              <input type="hidden" name="id" value={t.id} />
              <button className="btn btn-alt btn-sm">❤ {t.thread_likes.length}{liked ? ' (bạn)' : ''}</button>
            </form>
            <div className="mt-2">
              {replies.map((r: any) => (
                <div key={r.id} className="border-b border-dashed border-line py-1.5 text-sm">
                  <b>{r.profiles?.name}</b>: {r.body} <span className="muted">· {fd(r.created_at)}</span>
                  {(r.user_id === user.id || admin) && (
                    <form action={deleteReply} className="ml-2 inline"><input type="hidden" name="id" value={r.id} /><button className="muted underline">xóa</button></form>
                  )}
                </div>
              ))}
            </div>
            <form action={addReply} className="row mt-2">
              <input type="hidden" name="thread_id" value={t.id} />
              <input name="body" className="input flex-1" placeholder="Trả lời (gõ @Tên để gắn thẻ)" required />
              <button className="btn btn-sm">Gửi</button>
            </form>
          </div>
        );
      })}
      {!data?.length && <div className="muted">Chưa có chủ đề nào.</div>}
    </div>
  );
}
