'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getMe } from '@/lib/auth';

const g = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const rv = (...p: string[]) => p.forEach((x) => revalidatePath(x));
async function log(sb: any, uid: string, text: string) {
  await sb.from('activity').insert({ user_id: uid, text });
}

// ---------- Thư viện ----------
export async function toggleBookmark(f: FormData) {
  const { supabase, user } = await getMe();
  const id = g(f, 'id');
  const { data } = await supabase.from('bookmarks').select('doc_id').eq('user_id', user.id).eq('doc_id', id).maybeSingle();
  if (data) await supabase.from('bookmarks').delete().eq('user_id', user.id).eq('doc_id', id);
  else await supabase.from('bookmarks').insert({ user_id: user.id, doc_id: id });
  rv('/library', '/personal', `/library/${id}`);
}

export async function togglePin(f: FormData) {
  const { supabase } = await getMe();
  const id = g(f, 'id');
  await supabase.from('documents').update({ pinned: g(f, 'pinned') !== 'true' }).eq('id', id);
  rv('/library', `/library/${id}`);
}

export async function deleteDoc(f: FormData) {
  const { supabase, user, profile } = await getMe();
  const id = g(f, 'id');
  const { data: d } = await supabase.from('documents').select('title,file_path').eq('id', id).maybeSingle();
  if (d?.file_path) await supabase.storage.from('documents').remove([d.file_path]);
  await supabase.from('documents').delete().eq('id', id);
  await log(supabase, user.id, `đã xóa tài liệu "${d?.title ?? ''}"`);
  rv('/library', '/');
  redirect('/library');
}

export async function updateDoc(f: FormData) {
  const { supabase, user } = await getMe();
  const id = g(f, 'id');
  const { data: d } = await supabase.from('documents').select('*').eq('id', id).single();
  const history = [...(d.history ?? []), { v: d.version, at: new Date().toISOString(), by: user.id, title: d.title }];
  await supabase
    .from('documents')
    .update({
      title: g(f, 'title') || d.title,
      chapter: g(f, 'chapter'),
      level: g(f, 'level'),
      source: g(f, 'source'),
      description: g(f, 'description'),
      tags: g(f, 'tags').split(',').map((x) => x.trim()).filter(Boolean),
      version: d.version + 1,
      history,
    })
    .eq('id', id);
  await log(supabase, user.id, `cập nhật tài liệu "${d.title}" (v${d.version + 1})`);
  rv('/library', `/library/${id}`, '/');
}

export async function reportDoc(f: FormData) {
  const { supabase, user } = await getMe();
  await log(supabase, user.id, `báo cáo tài liệu "${g(f, 'title')}" sai hoặc trùng`);
  rv('/');
}

export async function addComment(f: FormData) {
  const { supabase, user } = await getMe();
  const id = g(f, 'doc_id');
  if (!g(f, 'body')) return;
  await supabase.from('comments').insert({ doc_id: id, user_id: user.id, body: g(f, 'body') });
  await log(supabase, user.id, `bình luận dưới tài liệu "${g(f, 'title')}"`);
  rv(`/library/${id}`, '/');
}

export async function deleteComment(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('comments').delete().eq('id', g(f, 'id'));
  rv(`/library/${g(f, 'doc_id')}`);
}

// ---------- Không gian học ----------
export async function addChapter(f: FormData) {
  const { supabase } = await getMe();
  if (g(f, 'name')) await supabase.from('chapters').insert({ subject: g(f, 'subject'), name: g(f, 'name') });
  rv('/study');
}

export async function addStudyItem(f: FormData) {
  const { supabase, user } = await getMe();
  if (g(f, 'title')) await supabase.from('study_items').insert({ subject: g(f, 'subject'), kind: g(f, 'kind'), title: g(f, 'title'), body: g(f, 'body'), user_id: user.id });
  rv('/study');
}

export async function deleteStudyItem(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('study_items').delete().eq('id', g(f, 'id'));
  rv('/study');
}

// ---------- Luyện tập ----------
export async function recordAttempt(questionId: string, chosen: number, redo: boolean) {
  const { supabase, user } = await getMe();
  const { data: q } = await supabase.from('questions').select('*').eq('id', questionId).single();
  const correct = q.answer === chosen;
  await supabase.from('attempts').insert({ user_id: user.id, question_id: q.id, subject: q.subject, chosen, correct });
  const { data: w } = await supabase.from('wrong_notes').select('*').eq('user_id', user.id).eq('question_id', q.id).maybeSingle();
  if (!correct) {
    const history = [...(w?.history ?? []), false];
    await supabase.from('wrong_notes').upsert({
      user_id: user.id, question_id: q.id, chosen, history,
      reason: w?.reason ?? '', redo_count: (w?.redo_count ?? 0) + (redo ? 1 : 0),
    });
  } else if (w) {
    const history = [...(w.history ?? []), true];
    if (redo && history.slice(-2).every(Boolean)) {
      await supabase.from('wrong_notes').delete().eq('user_id', user.id).eq('question_id', q.id);
    } else {
      await supabase.from('wrong_notes').update({ history, redo_count: w.redo_count + 1 }).eq('user_id', user.id).eq('question_id', q.id);
    }
  }
  rv('/progress', '/practice', '/');
  return { correct, answer: q.answer, solution: q.solution };
}

export async function saveReason(f: FormData) {
  const { supabase, user } = await getMe();
  await supabase.from('wrong_notes').update({ reason: g(f, 'reason') }).eq('user_id', user.id).eq('question_id', g(f, 'qid'));
  rv('/practice');
}

export async function addQuestion(f: FormData) {
  const { supabase, user } = await getMe();
  const options = [g(f, 'a'), g(f, 'b'), g(f, 'c'), g(f, 'd')];
  if (!g(f, 'body') || options.some((o) => !o)) return;
  await supabase.from('questions').insert({
    subject: g(f, 'subject'), chapter: g(f, 'chapter'), level: g(f, 'level'),
    body: g(f, 'body'), options, answer: Number(g(f, 'answer')), solution: g(f, 'solution'),
    source: g(f, 'source'), created_by: user.id,
  });
  await log(supabase, user.id, 'thêm một câu hỏi vào ngân hàng');
  rv('/practice');
}

export async function deleteQuestion(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('questions').delete().eq('id', g(f, 'id'));
  rv('/practice');
}

// ---------- Flashcards (SM-2) ----------
export async function addCard(f: FormData) {
  const { supabase, user } = await getMe();
  if (g(f, 'front') && g(f, 'back')) await supabase.from('cards').insert({ user_id: user.id, subject: g(f, 'subject'), front: g(f, 'front'), back: g(f, 'back') });
  rv('/cards', '/');
}

export async function deleteCard(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('cards').delete().eq('id', g(f, 'id'));
  rv('/cards', '/');
}

export async function gradeCard(id: string, grade: number) {
  const { supabase } = await getMe();
  const { data: c } = await supabase.from('cards').select('*').eq('id', id).single();
  let { ef, reps, interval_days: iv } = c;
  if (grade < 3) { reps = 0; iv = 1; }
  else { reps += 1; iv = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(iv * ef); }
  ef = Math.max(1.3, ef + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  await supabase.from('cards').update({ ef, reps, interval_days: iv, due: new Date(Date.now() + iv * 864e5).toISOString() }).eq('id', id);
  rv('/cards', '/', '/progress');
}

// ---------- Tiến độ ----------
export async function addMinutes(f: FormData) {
  const { supabase, user } = await getMe();
  const m = Number(g(f, 'minutes'));
  if (m > 0) {
    await supabase.from('study_minutes').insert({ user_id: user.id, subject: g(f, 'subject'), minutes: m });
    await log(supabase, user.id, `ghi ${m} phút học ${g(f, 'subject')}`);
  }
  rv('/progress', '/');
}

export async function setLeaderboard(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('settings').upsert({ key: 'leaderboard', value: g(f, 'on') === 'true' });
  rv('/progress', '/admin');
}

// ---------- Cộng tác ----------
export async function addThread(f: FormData) {
  const { supabase, user } = await getMe();
  if (!g(f, 'title')) return;
  await supabase.from('threads').insert({ user_id: user.id, subject: g(f, 'subject'), title: g(f, 'title'), body: g(f, 'body') });
  await log(supabase, user.id, `mở chủ đề "${g(f, 'title')}"`);
  rv('/community', '/');
}

export async function deleteThread(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('threads').delete().eq('id', g(f, 'id'));
  rv('/community');
}

export async function toggleLike(f: FormData) {
  const { supabase, user } = await getMe();
  const id = g(f, 'id');
  const { data } = await supabase.from('thread_likes').select('thread_id').eq('thread_id', id).eq('user_id', user.id).maybeSingle();
  if (data) await supabase.from('thread_likes').delete().eq('thread_id', id).eq('user_id', user.id);
  else await supabase.from('thread_likes').insert({ thread_id: id, user_id: user.id });
  rv('/community');
}

export async function addReply(f: FormData) {
  const { supabase, user } = await getMe();
  if (!g(f, 'body')) return;
  await supabase.from('replies').insert({ thread_id: g(f, 'thread_id'), user_id: user.id, body: g(f, 'body') });
  await log(supabase, user.id, 'trả lời một thảo luận');
  rv('/community', '/');
}

export async function deleteReply(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('replies').delete().eq('id', g(f, 'id'));
  rv('/community');
}

// ---------- Kế hoạch & cá nhân ----------
export async function addTask(f: FormData) {
  const { supabase, user } = await getMe();
  if (g(f, 'title')) await supabase.from('tasks').insert({ user_id: user.id, title: g(f, 'title'), subject: g(f, 'subject'), due: g(f, 'due') || null });
  rv('/planner', '/');
}

export async function toggleTask(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('tasks').update({ done: g(f, 'done') !== 'true' }).eq('id', g(f, 'id'));
  rv('/planner', '/');
}

export async function deleteTask(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('tasks').delete().eq('id', g(f, 'id'));
  rv('/planner', '/');
}

export async function addNote(f: FormData) {
  const { supabase, user } = await getMe();
  if (g(f, 'body')) await supabase.from('notes').insert({ user_id: user.id, body: g(f, 'body') });
  rv('/personal');
}

export async function deleteNote(f: FormData) {
  const { supabase } = await getMe();
  await supabase.from('notes').delete().eq('id', g(f, 'id'));
  rv('/personal');
}
