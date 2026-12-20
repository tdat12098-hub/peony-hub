import Link from 'next/link';
import { getMe } from '@/lib/auth';
import { SUBJECTS, LEVELS } from '@/lib/constants';
import { addQuestion, deleteQuestion, saveReason } from '@/app/actions';
import Quiz from '@/components/Quiz';
import Opt from '@/components/Opt';

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

export default async function Practice({ searchParams: sp }: { searchParams: Record<string, string> }) {
  const { supabase, user, profile } = await getMe();
  const tab = sp.tab ?? 'quiz';
  const tabs = [['quiz', 'Luyện tập'], ['wrong', 'Sổ câu sai'], ['bank', 'Ngân hàng câu hỏi']];
  const head = (
    <>
      <h1>Trung tâm luyện tập</h1>
      <div className="row mb-3">
        {tabs.map(([k, l]) => <Link key={k} href={`/practice?tab=${k}`} className={`btn btn-sm ${tab === k ? '' : 'btn-alt'}`}>{l}</Link>)}
      </div>
    </>
  );

  // ---- Đang làm bài ----
  if (tab === 'quiz' && (sp.start || sp.redo)) {
    let list: any[] = [];
    const cols = 'id,subject,chapter,level,body,options';
    if (sp.redo) {
      const { data: w } = await supabase.from('wrong_notes').select('question_id').eq('user_id', user.id);
      const ids = (w ?? []).map((x: any) => x.question_id);
      if (ids.length) list = (await supabase.from('questions').select(cols).in('id', ids)).data ?? [];
    } else {
      let q = supabase.from('questions').select(cols);
      if (sp.subject) q = q.eq('subject', sp.subject);
      if (sp.level) q = q.eq('level', sp.level);
      list = (await q).data ?? [];
    }
    list = shuffle(list).slice(0, Math.max(1, Number(sp.n) || 10));
    return (
      <div>
        {head}
        {list.length ? <Quiz questions={list} timed={!!sp.timed} redo={!!sp.redo} /> : <div className="card note">Chưa có câu hỏi phù hợp. Hãy thêm vào ngân hàng câu hỏi.</div>}
      </div>
    );
  }

  // ---- Sổ câu sai ----
  if (tab === 'wrong') {
    const { data } = await supabase.from('wrong_notes').select('*, questions(*)').eq('user_id', user.id);
    return (
      <div>
        {head}
        <div className="card space-y-3">
          <h3>Sổ câu sai của bạn</h3>
          {data?.map((w: any) => (
            <div key={w.question_id} className="border-b border-dashed border-line pb-3 last:border-0">
              <b>{w.questions.body}</b>
              <div className="muted">{w.questions.subject} · {w.questions.chapter} · làm lại {w.redo_count} lần · {w.history.map((h: boolean) => (h ? '✅' : '❌')).join('')}</div>
              <div className="my-1 text-sm">Bạn chọn: <span className="tag tag-p">{w.questions.options[w.chosen]}</span> Đúng: <span className="tag tag-g">{w.questions.options[w.questions.answer]}</span></div>
              <div className="muted">Lời giải: {w.questions.solution}</div>
              <form action={saveReason} className="row mt-1">
                <input type="hidden" name="qid" value={w.question_id} />
                <input name="reason" defaultValue={w.reason} className="input flex-1" placeholder="Nguyên nhân sai (tự ghi)" />
                <button className="btn btn-sm">Lưu</button>
              </form>
            </div>
          ))}
          {!data?.length && <div className="muted">Chưa có câu sai. Tốt lắm!</div>}
          {!!data?.length && <Link href="/practice?redo=1" className="btn btn-pink">Luyện lại các câu sai</Link>}
        </div>
      </div>
    );
  }

  // ---- Ngân hàng ----
  if (tab === 'bank') {
    const { data } = await supabase.from('questions').select('*').order('created_at', { ascending: false });
    return (
      <div className="space-y-4">
        {head}
        <details className="card tape">
          <summary className="cursor-pointer font-bold text-olive">+ Thêm câu hỏi</summary>
          <form action={addQuestion} className="mt-3 space-y-2">
            <div className="row">
              <select name="subject" className="input"><Opt list={SUBJECTS} /></select>
              <select name="level" className="input"><Opt list={LEVELS} /></select>
              <input name="chapter" className="input" placeholder="Chương" />
              <input name="source" className="input" placeholder="Nguồn câu hỏi" />
            </div>
            <textarea name="body" className="input w-full" rows={2} placeholder="Nội dung câu hỏi" required />
            {['a', 'b', 'c', 'd'].map((k) => <input key={k} name={k} className="input w-full" placeholder={`Phương án ${k.toUpperCase()}`} required />)}
            <select name="answer" className="input"><option value="0">Đáp án đúng: A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select>
            <textarea name="solution" className="input w-full" rows={2} placeholder="Lời giải chi tiết" />
            <button className="btn btn-sm">Lưu câu hỏi</button>
          </form>
        </details>
        <div className="card overflow-x-auto">
          <h3>{data?.length ?? 0} câu hỏi</h3>
          <table>
            <thead><tr><th>Câu hỏi</th><th>Môn</th><th>Mức</th><th></th></tr></thead>
            <tbody>
              {data?.map((q: any) => (
                <tr key={q.id}>
                  <td>{q.body}</td><td>{q.subject}</td><td>{q.level}</td>
                  <td>{(q.created_by === user.id || profile.role === 'admin') && <form action={deleteQuestion}><input type="hidden" name="id" value={q.id} /><button className="muted underline">xóa</button></form>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ---- Chọn chế độ ----
  return (
    <div>
      {head}
      <form className="card tape space-y-3" method="get">
        <input type="hidden" name="start" value="1" />
        <h3>Chọn chế độ luyện</h3>
        <div className="row">
          <select name="subject" className="input"><Opt list={SUBJECTS} all="Tất cả môn" /></select>
          <select name="level" className="input"><Opt list={LEVELS} all="Mọi mức độ" /></select>
          <input name="n" type="number" min={1} max={50} defaultValue={10} className="input w-20" /> câu
        </div>
        <label className="block text-sm"><input type="checkbox" name="timed" value="1" /> Thi thử giới hạn thời gian (1 phút/câu)</label>
        <button className="btn">Bắt đầu</button>
      </form>
    </div>
  );
}
