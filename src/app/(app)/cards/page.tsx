import { getMe } from '@/lib/auth';
import { SUBJECTS, fd } from '@/lib/constants';
import { addCard, deleteCard } from '@/app/actions';
import CardReview from '@/components/CardReview';
import Opt from '@/components/Opt';

export default async function Cards() {
  const { supabase, user } = await getMe();
  const { data } = await supabase.from('cards').select('*').eq('user_id', user.id).order('due');
  const now = Date.now();
  const due = (data ?? []).filter((c: any) => new Date(c.due).getTime() <= now);
  const learned = (data ?? []).filter((c: any) => c.reps > 0).length;

  return (
    <div className="space-y-4">
      <h1>Flashcards &amp; ôn tập ngắt quãng</h1>
      <p className="muted">Lịch ôn được tính theo thuật toán SM-2.</p>
      <CardReview cards={due} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h3>Thống kê</h3>
          Tổng {data?.length ?? 0} thẻ · đã học {learned} · cần ôn {due.length}
        </div>
        <form action={addCard} className="card space-y-2">
          <h3>Thêm thẻ mới</h3>
          <select name="subject" className="input"><Opt list={SUBJECTS} /></select>
          <input name="front" className="input w-full" placeholder="Mặt trước (câu hỏi)" required />
          <input name="back" className="input w-full" placeholder="Mặt sau (đáp án)" required />
          <button className="btn btn-sm">Thêm thẻ</button>
        </form>
      </div>
      <div className="card">
        <h3>Bộ thẻ của bạn</h3>
        <table>
          <tbody>
            {data?.map((c: any) => (
              <tr key={c.id}>
                <td>{c.subject}</td><td>{c.front}</td>
                <td className="muted">{c.reps ? `ôn lại: ${fd(c.due)}` : 'chưa học'}</td>
                <td><form action={deleteCard}><input type="hidden" name="id" value={c.id} /><button className="muted underline">xóa</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
