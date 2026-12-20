import { getMe } from '@/lib/auth';
import { SUBJECTS } from '@/lib/constants';
import { addMinutes, setLeaderboard } from '@/app/actions';
import Opt from '@/components/Opt';

export default async function Progress() {
  const { supabase, user, profile } = await getMe();
  const [att, mins, reads, cards, lbOn, lb] = await Promise.all([
    supabase.from('attempts').select('subject,correct').eq('user_id', user.id),
    supabase.from('study_minutes').select('minutes').eq('user_id', user.id),
    supabase.from('doc_reads').select('doc_id').eq('user_id', user.id),
    supabase.from('cards').select('reps').eq('user_id', user.id),
    supabase.from('settings').select('value').eq('key', 'leaderboard').maybeSingle(),
    supabase.rpc('leaderboard'),
  ]);
  const a = att.data ?? [];
  const ok = a.filter((x: any) => x.correct).length;
  const total = (mins.data ?? []).reduce((s: number, m: any) => s + m.minutes, 0);
  const readCount = new Set((reads.data ?? []).map((r: any) => r.doc_id)).size;
  const on = lbOn.data?.value === true;
  const rows = [...(lb.data ?? [])]
    .map((r: any) => ({ ...r, score: Number(r.correct) * 2 + Number(r.cards_learned) + Math.floor(Number(r.minutes) / 10) }))
    .sort((x, y) => y.score - x.score);

  return (
    <div className="space-y-4">
      <h1>Theo dõi tiến độ</h1>
      <div className="grid-auto">
        <div className="card"><div className="big">{a.length}</div>câu đã luyện</div>
        <div className="card"><div className="big">{a.length ? Math.round((ok * 100) / a.length) : 0}%</div>tỷ lệ trả lời đúng</div>
        <div className="card"><div className="big">{total}</div>phút đã ghi giờ học</div>
        <div className="card"><div className="big">{readCount}</div>tài liệu đã đọc</div>
        <div className="card"><div className="big">{(cards.data ?? []).filter((c: any) => c.reps > 0).length}</div>thẻ đã học</div>
      </div>

      <div className="card tape">
        <h3>Tiến độ từng môn</h3>
        {SUBJECTS.map((s) => {
          const x = a.filter((r: any) => r.subject === s);
          const k = x.filter((r: any) => r.correct).length;
          return (
            <div key={s} className="my-2">
              <div className="row justify-between text-sm"><span>{s}</span><span className="muted">{x.length ? `${k}/${x.length} đúng` : 'chưa luyện'}</span></div>
              <div className="bar"><i style={{ width: `${x.length ? (k * 100) / x.length : 0}%` }} /></div>
            </div>
          );
        })}
      </div>

      <form action={addMinutes} className="card row">
        <h3 className="w-full">Ghi giờ học</h3>
        <input name="minutes" type="number" min={1} className="input w-32" placeholder="Số phút" required />
        <select name="subject" className="input"><Opt list={SUBJECTS} /></select>
        <button className="btn btn-sm">Ghi lại</button>
      </form>

      <div className="card">
        <div className="row justify-between">
          <h3>Bảng thành tích</h3>
          {profile.role === 'admin' && (
            <form action={setLeaderboard}>
              <input type="hidden" name="on" value={String(!on)} />
              <button className="btn btn-alt btn-sm">{on ? 'Tắt' : 'Bật'} bảng xếp hạng</button>
            </form>
          )}
        </div>
        {on ? (
          <>
            <table>
              <thead><tr><th>#</th><th>Thành viên</th><th>Đúng</th><th>Thẻ</th><th>Phút</th><th>Điểm</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.user_id}><td>{i + 1}</td><td>{r.name}</td><td>{r.correct}</td><td>{r.cards_learned}</td><td>{r.minutes}</td><td><b>{r.score}</b></td></tr>
                ))}
              </tbody>
            </table>
            <p className="muted mt-2">Điểm = 2 × câu đúng + thẻ đã học + 1 mỗi 10 phút học.</p>
          </>
        ) : (
          <div className="muted">Bảng xếp hạng đang tắt. Admin có thể bật khi cả nhóm muốn thi đua vui.</div>
        )}
      </div>
    </div>
  );
}
