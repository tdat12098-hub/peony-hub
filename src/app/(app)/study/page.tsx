import Link from 'next/link';
import { getMe } from '@/lib/auth';
import { SUBJECTS } from '@/lib/constants';
import { addChapter, addStudyItem, deleteStudyItem } from '@/app/actions';

export default async function Study({ searchParams: sp }: { searchParams: Record<string, string> }) {
  const { supabase, user } = await getMe();
  const subject = SUBJECTS.includes(sp.subject) ? sp.subject : SUBJECTS[0];

  const [chs, docs, qs, items, wrong] = await Promise.all([
    supabase.from('chapters').select('*').eq('subject', subject).order('name'),
    supabase.from('documents').select('id,title,chapter').eq('subject', subject).order('created_at', { ascending: false }),
    supabase.from('questions').select('id,chapter').eq('subject', subject),
    supabase.from('study_items').select('*, profiles(name)').eq('subject', subject).order('created_at'),
    supabase.from('wrong_notes').select('history, questions!inner(body,chapter,subject)').eq('user_id', user.id).eq('questions.subject', subject),
  ]);
  const names = new Set<string>([...(chs.data ?? []).map((c: any) => c.name), ...(docs.data ?? []).map((d: any) => d.chapter).filter(Boolean), ...(qs.data ?? []).map((q: any) => q.chapter).filter(Boolean)]);
  const formulas = items.data?.filter((i: any) => i.kind === 'formula') ?? [];
  const terms = items.data?.filter((i: any) => i.kind === 'term') ?? [];

  const del = (id: string) => (
    <form action={deleteStudyItem} className="inline"><input type="hidden" name="id" value={id} /><button className="muted underline">xóa</button></form>
  );

  return (
    <div className="space-y-4">
      <h1>Không gian học tập</h1>
      <div className="row">
        {SUBJECTS.map((s) => (
          <Link key={s} href={`/study?subject=${encodeURIComponent(s)}`} className={`btn btn-sm ${s === subject ? '' : 'btn-alt'}`}>{s}</Link>
        ))}
      </div>

      <div className="card tape">
        <h3>Danh sách chương</h3>
        <table>
          <thead><tr><th>Chương</th><th>Tài liệu</th><th>Câu hỏi</th></tr></thead>
          <tbody>
            {[...names].map((n) => (
              <tr key={n}>
                <td>{n}</td>
                <td>{docs.data?.filter((d: any) => d.chapter === n).length}</td>
                <td>{qs.data?.filter((q: any) => q.chapter === n).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <form action={addChapter} className="row mt-2">
          <input type="hidden" name="subject" value={subject} />
          <input name="name" className="input" placeholder="Thêm chương mới" />
          <button className="btn btn-sm">Thêm</button>
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card note">
          <h3>Công thức quan trọng</h3>
          {formulas.map((f: any) => (
            <div key={f.id} className="py-1 text-sm"><b>{f.title}</b>{f.body && `: ${f.body}`} {del(f.id)}</div>
          ))}
          {!formulas.length && <div className="muted">Chưa có công thức.</div>}
          <form action={addStudyItem} className="mt-2 space-y-1">
            <input type="hidden" name="subject" value={subject} /><input type="hidden" name="kind" value="formula" />
            <input name="title" className="input w-full" placeholder="Tên / công thức" />
            <input name="body" className="input w-full" placeholder="Ghi chú" />
            <button className="btn btn-sm">Thêm</button>
          </form>
        </div>
        <div className="card">
          <h3>Glossary</h3>
          {terms.map((f: any) => (
            <div key={f.id} className="py-1 text-sm"><b>{f.title}</b>: {f.body} {del(f.id)}</div>
          ))}
          {!terms.length && <div className="muted">Chưa có thuật ngữ.</div>}
          <form action={addStudyItem} className="mt-2 space-y-1">
            <input type="hidden" name="subject" value={subject} /><input type="hidden" name="kind" value="term" />
            <input name="title" className="input w-full" placeholder="Thuật ngữ" />
            <input name="body" className="input w-full" placeholder="Định nghĩa" />
            <button className="btn btn-sm">Thêm</button>
          </form>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h3>Tài liệu tham khảo</h3>
          {docs.data?.map((d: any) => <div key={d.id} className="py-1 text-sm"><Link href={`/library/${d.id}`}>{d.title}</Link> <span className="muted">{d.chapter}</span></div>)}
          {!docs.data?.length && <div className="muted">Chưa có tài liệu.</div>}
        </div>
        <div className="card">
          <h3>Dạng bài bạn hay sai</h3>
          {wrong.data?.map((w: any, i: number) => (
            <div key={i} className="py-1 text-sm">{w.questions.body}<div className="muted">{w.questions.chapter} · sai {w.history.filter((h: boolean) => !h).length} lần</div></div>
          ))}
          {!wrong.data?.length && <div className="muted">Chưa có câu sai ở môn này.</div>}
        </div>
      </div>
    </div>
  );
}
