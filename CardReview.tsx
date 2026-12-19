'use client';
import { useState } from 'react';
import { gradeCard } from '@/app/actions';

export default function CardReview({ cards }: { cards: any[] }) {
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const c = cards[i];

  if (!c)
    return (
      <div className="card note">
        <h3>Hôm nay không còn thẻ cần ôn 🎉</h3>
      </div>
    );

  async function grade(g: number) {
    setBusy(true);
    await gradeCard(c.id, g);
    setShow(false);
    setI(i + 1);
    setBusy(false);
  }

  return (
    <div className="card tape">
      <div className="row justify-between">
        <b>{c.subject}</b>
        <span className="muted">còn {cards.length - i} thẻ cần ôn</span>
      </div>
      <div className="my-3 flex min-h-[150px] items-center justify-center rounded-2xl border-2 border-dashed border-sage bg-white p-5 text-center font-display text-xl">
        {show ? c.back : c.front}
      </div>
      {show ? (
        <div className="row justify-center">
          <button disabled={busy} className="btn btn-danger btn-sm" onClick={() => grade(1)}>Quên</button>
          <button disabled={busy} className="btn btn-alt btn-sm" onClick={() => grade(3)}>Khó</button>
          <button disabled={busy} className="btn btn-sm" onClick={() => grade(4)}>Tốt</button>
          <button disabled={busy} className="btn btn-pink btn-sm" onClick={() => grade(5)}>Dễ</button>
        </div>
      ) : (
        <div className="text-center"><button className="btn" onClick={() => setShow(true)}>Hiện đáp án</button></div>
      )}
    </div>
  );
}
