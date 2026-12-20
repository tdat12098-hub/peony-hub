'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { EXAMS, SUBJECTS, TYPES, LEVELS, EXT } from '@/lib/constants';
import Opt from './Opt';

export default function UploadForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setErr('');
    try {
      const f = new FormData(form);
      const file = f.get('file') as File;
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Chưa đăng nhập');

      const title = String(f.get('title')).trim();
      const { data: dup } = await supabase.from('documents').select('id').ilike('title', title).limit(1);
      if (dup?.length && !confirm('Đã có tài liệu cùng tên. Vẫn tải lên?')) {
        setBusy(false);
        return;
      }

      let meta: any = {};
      let docType = String(f.get('doc_type'));
      if (file && file.size > 0) {
        const ext = file.name.split('.').pop()!.toLowerCase();
        if (!EXT[ext]) throw new Error('Định dạng .' + ext + ' chưa được hỗ trợ');
        if (file.size > 50 * 1024 * 1024) throw new Error('Tệp lớn hơn 50 MB');
        docType = EXT[ext];
        const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from('documents').upload(path, file, { contentType: file.type || undefined });
        if (up.error) throw up.error;
        meta = { file_path: path, file_name: file.name, file_size: file.size, file_mime: file.type };
      }

      const { error } = await supabase.from('documents').insert({
        title,
        exam: f.get('exam'),
        subject: f.get('subject'),
        chapter: String(f.get('chapter')).trim(),
        doc_type: docType,
        level: f.get('level'),
        tags: String(f.get('tags')).split(',').map((x) => x.trim()).filter(Boolean),
        source: String(f.get('source')).trim(),
        description: String(f.get('description')).trim(),
        owner: user.id,
        ...meta,
      });
      if (error) throw error;
      await supabase.from('activity').insert({ user_id: user.id, text: `đã tải lên "${title}"` });
      form.reset();
      setOpen(false);
      router.refresh();
    } catch (e: any) {
      setErr(e.message ?? 'Có lỗi xảy ra');
    }
    setBusy(false);
  }

  if (!open) return <button className="btn" onClick={() => setOpen(true)}>+ Tải lên</button>;

  return (
    <form onSubmit={submit} className="card tape mt-4 w-full space-y-2">
      <h3>Tải tài liệu lên</h3>
      <input name="title" className="input w-full" placeholder="Tên tài liệu" required />
      <div className="row">
        <select name="exam" className="input"><Opt list={EXAMS} /></select>
        <select name="subject" className="input"><Opt list={SUBJECTS} /></select>
        <input name="chapter" className="input" placeholder="Chương / chủ đề" />
      </div>
      <div className="row">
        <select name="doc_type" className="input"><Opt list={TYPES} /></select>
        <select name="level" className="input"><Opt list={LEVELS} /></select>
      </div>
      <input name="tags" className="input w-full" placeholder="Tags, cách nhau bằng dấu phẩy" />
      <input name="source" className="input w-full" placeholder="Nguồn tài liệu" />
      <textarea name="description" className="input w-full" rows={2} placeholder="Mô tả" />
      <input name="file" type="file" className="text-sm" accept={Object.keys(EXT).map((x) => '.' + x).join(',')} />
      {err && <div className="text-sm text-red-700">{err}</div>}
      <div className="row">
        <button className="btn" disabled={busy}>{busy ? 'Đang tải lên…' : 'Lưu'}</button>
        <button type="button" className="btn btn-alt" onClick={() => setOpen(false)}>Hủy</button>
      </div>
    </form>
  );
}
