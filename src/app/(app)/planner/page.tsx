import { getMe } from '@/lib/auth';
import { SUBJECTS, fd } from '@/lib/constants';
import { addTask, toggleTask, deleteTask } from '@/app/actions';
import Opt from '@/components/Opt';

export default async function Planner() {
  const { supabase, user } = await getMe();
  const { data } = await supabase.from('tasks').select('*').eq('user_id', user.id).order('done').order('due');
  const today = new Date().toISOString().slice(0, 10);
  const done = data?.filter((t: any) => t.done).length ?? 0;
  const total = data?.length ?? 0;

  return (
    <div className="space-y-4">
      <h1>Kế hoạch học tập</h1>
      <form action={addTask} className="card tape row">
        <input name="title" className="input min-w-[180px] flex-1" placeholder="Nhiệm vụ" required />
        <select name="subject" className="input"><Opt list={SUBJECTS} /></select>
        <input name="due" type="date" defaultValue={today} className="input" />
        <button className="btn btn-sm">Thêm</button>
      </form>
      <div className="card">
        <div className="row justify-between"><h3>Nhiệm vụ của bạn</h3><span className="muted">{done}/{total} hoàn thành</span></div>
        <div className="bar mb-2"><i style={{ width: `${total ? (done * 100) / total : 0}%` }} /></div>
        {data?.map((t: any) => (
          <div key={t.id} className="row justify-between border-b border-dashed border-line py-1.5 last:border-0">
            <form action={toggleTask} className="row">
              <input type="hidden" name="id" value={t.id} /><input type="hidden" name="done" value={String(t.done)} />
              <button className="text-lg" title="Đổi trạng thái">{t.done ? '☑' : '☐'}</button>
              <span className={t.done ? 'line-through opacity-60' : ''}>{t.title}</span>
              <span className="tag tag-g">{t.subject}</span>
            </form>
            <div className="row">
              {t.due && <span className={`tag ${t.due < today && !t.done ? 'tag-p' : ''}`}>{fd(t.due)}</span>}
              <form action={deleteTask}><input type="hidden" name="id" value={t.id} /><button className="muted underline">xóa</button></form>
            </div>
          </div>
        ))}
        {!total && <div className="muted">Chưa có nhiệm vụ.</div>}
      </div>
    </div>
  );
}
