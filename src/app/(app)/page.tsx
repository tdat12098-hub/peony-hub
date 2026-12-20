import Link from 'next/link';
import { getMe } from '@/lib/auth';
import { SUBJECTS, fd } from '@/lib/constants';

export default async function Dashboard() {
  const { supabase, user, profile } = await getMe();
  const today = new Date().toISOString().slice(0, 10);
  const [tasks, due, docs, acts, att, reads] = await Promise.all([
    supabase.from('tasks').select('*').eq('user_id', user.id).eq('done', false).order('due').limit(5),
    supabase.from('cards').select('id', { count: 'exact', head: true }).eq('user_id', user.id).lte('due', new Date().toISOString()),
    supabase.from('documents').select('id,title,subject,created_at,profiles(name)').order('created_at', { ascending: false }).limit(4),
    supabase.from('activity').select('text,created_at,profiles(name)').order('created_at', { ascending: false }).limit(6),
    supabase.from('attempts').select('correct').eq('user_id', user.id),
    supabase.from('doc_reads').select('doc_id,created_at,documents(id,title)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
  ]);
  const n = att.data?.length ?? 0;
  const ok = att.data?.filter((a: any) => a.correct).length ?? 0;
  const acc = n ? Math.round((ok * 100) / n) : 0;
  const seen = new Map<string, any>();
  (reads.data ?? []).forEach((r: any) => r.documents && !seen.has(r.doc_id) && seen.set(r.doc_id, r.documents));

  return (
    <div className="space-y-6">
      <div>
        <div className="font-hand text-3xl text-pink">Chào {profile.name} 🌸</div>
        <h1>Hôm nay học gì nhỉ?</h1>
      </div>

      <div className="grid-auto">
        <div className="card tape">
          <h3>Lịch hôm nay</h3>
          {tasks.data?.length ? tasks.data.map((t: any) => (
            <div key={t.id} className="row justify-between text-sm">
              <span>{t.due && t.due < today ? '⚠️ ' : ''}{t.title}</span>
              <span className="tag">{t.due === today ? 'hôm nay' : t.due ? fd(t.due) : '—'}</span>
            </div>
          )) : <div className="muted">Chưa có việc nào sắp đến hạn.</div>}
          <Link href="/planner" className="btn btn-alt btn-sm mt-2">Mở kế hoạch</Link>
        </div>
        <div className="card note">
          <h3>Ôn tập hôm nay</h3>
          <div className="big">{due.count ?? 0}</div>
          <div className="muted mb-2">thẻ flashcard cần ôn</div>
          <Link href="/cards" className="btn btn-pink btn-sm">Ôn ngay</Link>
        </div>
        <div className="card tape">
          <h3>Tiến độ tổng quan</h3>
          <div className="big">{acc}%</div>
          <div className="muted">đúng trên {n} câu đã luyện</div>
          <div className="bar mt-2"><i style={{ width: `${acc}%` }} /></div>
        </div>
      </div>

      <div>
        <h2>Các môn đang học</h2>
        <div className="row">
          {SUBJECTS.map((s) => (
            <Link key={s} href={`/study?subject=${encodeURIComponent(s)}`} className="btn btn-alt btn-sm">{s}</Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h3>Tài liệu vừa tải lên</h3>
          {docs.data?.map((d: any) => (
            <div key={d.id} className="border-b border-dashed border-line py-2 last:border-0">
              <Link href={`/library/${d.id}`}>{d.title}</Link>
              <div className="muted">{d.subject} · {d.profiles?.name} · {fd(d.created_at)}</div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>Vừa truy cập</h3>
          {seen.size ? [...seen.values()].slice(0, 4).map((d: any) => (
            <div key={d.id} className="py-1"><Link href={`/library/${d.id}`}>{d.title}</Link></div>
          )) : <div className="muted">Bạn chưa mở tài liệu nào.</div>}
        </div>
        <div className="card md:col-span-2">
          <h3>Hoạt động gần đây của nhóm</h3>
          {acts.data?.map((a: any, i: number) => (
            <div key={i} className="border-b border-dashed border-line py-1.5 text-sm last:border-0">
              <b>{a.profiles?.name}</b> {a.text} <span className="muted">· {fd(a.created_at)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
