import Link from 'next/link';
import { getMe } from '@/lib/auth';
import { SUBJECTS, EXAMS, TYPES, LEVELS, fd } from '@/lib/constants';
import { toggleBookmark } from '@/app/actions';
import UploadForm from '@/components/UploadForm';
import Opt from '@/components/Opt';

export default async function Library({ searchParams: sp }: { searchParams: Record<string, string> }) {
  const { supabase, user } = await getMe();
  const { data: bms } = await supabase.from('bookmarks').select('doc_id').eq('user_id', user.id);
  const bset = new Set((bms ?? []).map((b: any) => b.doc_id));

  let q = supabase
    .from('documents')
    .select('*, profiles(name)')
    .order('pinned', { ascending: false })
    .order('created_at', { ascending: false });
  if (sp.exam) q = q.eq('exam', sp.exam);
  if (sp.subject) q = q.eq('subject', sp.subject);
  if (sp.type) q = q.eq('doc_type', sp.type);
  if (sp.level) q = q.eq('level', sp.level);
  if (sp.q) {
    const t = sp.q.replace(/[,()%*]/g, ' ');
    q = q.or(`title.ilike.%${t}%,description.ilike.%${t}%,chapter.ilike.%${t}%`);
  }
  if (sp.bm) q = q.in('id', bset.size ? [...bset] : ['00000000-0000-0000-0000-000000000000']);
  const { data: docs } = await q;
  const grid = sp.view === 'grid';

  const star = (id: string) => (
    <form action={toggleBookmark}>
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-alt btn-sm" title="Đánh dấu">{bset.has(id) ? '★' : '☆'}</button>
    </form>
  );

  return (
    <div className="space-y-4">
      <h1>Thư viện tri thức</h1>
      <form className="card row" method="get">
        <input name="q" defaultValue={sp.q} className="input min-w-[180px] flex-1" placeholder="Tìm tài liệu, chủ đề…" />
        <select name="exam" defaultValue={sp.exam} className="input"><Opt list={EXAMS} all="Mọi kỳ thi" /></select>
        <select name="subject" defaultValue={sp.subject} className="input"><Opt list={SUBJECTS} all="Mọi môn" /></select>
        <select name="type" defaultValue={sp.type} className="input"><Opt list={TYPES} all="Mọi loại" /></select>
        <select name="level" defaultValue={sp.level} className="input"><Opt list={LEVELS} all="Mọi mức độ" /></select>
        <label className="text-sm"><input type="checkbox" name="bm" value="1" defaultChecked={!!sp.bm} /> Đã đánh dấu</label>
        <select name="view" defaultValue={sp.view ?? 'list'} className="input"><option value="list">Danh sách</option><option value="grid">Lưới</option></select>
        <button className="btn btn-sm">Lọc</button>
      </form>

      <div className="row justify-between">
        <span className="muted">{docs?.length ?? 0} tài liệu</span>
      </div>
      <UploadForm />

      {grid ? (
        <div className="grid-auto">
          {docs?.map((d: any) => (
            <div key={d.id} className={`card ${d.pinned ? 'tape' : ''}`}>
              <div className="row justify-between">
                <b>{d.pinned && '📌 '}<Link href={`/library/${d.id}`}>{d.title}</Link></b>
                {star(d.id)}
              </div>
              <div className="row my-1">
                <span className="tag tag-g">{d.subject}</span><span className="tag">{d.doc_type}</span><span className="tag tag-p">{d.level}</span>
              </div>
              <div className="muted">{d.chapter} · {d.profiles?.name} · {fd(d.created_at)} · v{d.version}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table>
            <thead><tr><th>Tên</th><th>Môn</th><th>Loại</th><th>Mức</th><th>Người đăng</th><th>Ngày</th><th></th></tr></thead>
            <tbody>
              {docs?.map((d: any) => (
                <tr key={d.id}>
                  <td>{d.pinned && '📌 '}<Link href={`/library/${d.id}`}>{d.title}</Link></td>
                  <td>{d.subject}</td><td>{d.doc_type}</td><td>{d.level}</td>
                  <td>{d.profiles?.name}</td><td>{fd(d.created_at)}</td>
                  <td>{star(d.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!docs?.length && <div className="muted p-3">Chưa có tài liệu nào khớp.</div>}
        </div>
      )}
    </div>
  );
}
