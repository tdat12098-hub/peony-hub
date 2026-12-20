'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { recordAttempt } from '@/app/actions';

export default function Quiz({ questions, timed, redo }: { questions: any[]; timed: boolean; redo: boolean }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [res, setRes] = useState<any>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [left, setLeft] = useState(questions.length * 60);

  useEffect(() => {
    if (!timed || done) return;
    const t = setInterval(() => setLeft((l) => (l <= 1 ? (setDone(true), 0) : l - 1)), 1000);
    return () => clearInterval(t);
  }, [timed, done]);

  const q = questions[i];

  async function pick(n: number) {
    if (picked !== null) return;
    setPicked(n);
    const r = await recordAttempt(q.id, n, redo);
    setRes(r);
    if (r.correct) setScore((s) => s + 1);
  }

  function next() {
    if (i + 1 < questions.length) {
      setI(i + 1);
      setPicked(null);
      setRes(null);
    } else setDone(true);
  }

  if (done)
    return (
      <div className="card tape">
        <h2>Kết quả</h2>
        <div className="big">{score}/{questions.length}</div>
        <p className="muted my-2">Kết quả đã được lưu vào tiến độ của bạn.</p>
        <div className="row">
          <Link href="/practice" className="btn">Luyện tiếp</Link>
          <Link href="/practice?tab=wrong" className="btn btn-alt">Xem sổ câu sai</Link>
        </div>
      </div>
    );

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  return (
    <div className="card tape">
      <div className="row justify-between">
        <b>Câu {i + 1}/{questions.length}</b>
        {timed && <span>⏱ <b>{mm}:{ss}</b></span>}
      </div>
      <div className="row my-2">
        <span className="tag tag-g">{q.subject}</span>
        {q.chapter && <span className="tag">{q.chapter}</span>}
        {q.level && <span className="tag tag-p">{q.level}</span>}
      </div>
      <h2 className="!text-ink">{q.body}</h2>
      {q.options.map((o: string, n: number) => {
        let cls = '';
        if (res) cls = n === res.answer ? '!border-olive !bg-green-100' : n === picked ? '!border-pink !bg-pink/20' : '';
        return (
          <button key={n} className={`opt ${cls}`} disabled={picked !== null} onClick={() => pick(n)}>
            {'ABCD'[n]}. {o}
          </button>
        );
      })}
      {res && (
        <div className="card note mt-3">
          <b>{res.correct ? 'Chính xác!' : 'Chưa đúng.'}</b> {res.solution}
        </div>
      )}
      {res && <button className="btn mt-3" onClick={next}>{i + 1 < questions.length ? 'Câu tiếp' : 'Xem kết quả'}</button>}
    </div>
  );
}
