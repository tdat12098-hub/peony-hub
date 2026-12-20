'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function Preview({ path, name }: { path: string; name: string }) {
  const [url, setUrl] = useState<string>();
  const [text, setText] = useState<string>();
  const [err, setErr] = useState('');
  const ext = name.split('.').pop()!.toLowerCase();

  useEffect(() => {
    createClient()
      .storage.from('documents')
      .createSignedUrl(path, 3600, { download: false })
      .then(async ({ data, error }) => {
        if (error || !data) return setErr('Không tạo được liên kết xem tệp.');
        setUrl(data.signedUrl);
        if (['txt', 'md', 'csv'].includes(ext)) {
          const r = await fetch(data.signedUrl);
          setText((await r.text()).slice(0, 200000));
        }
      });
  }, [path, ext]);

  if (err) return <div className="text-sm text-red-700">{err}</div>;
  if (!url) return <div className="muted">Đang tải bản xem trước…</div>;

  const download = (
    <a className="btn btn-sm" href={url} download={name}>Tải xuống</a>
  );

  let body: React.ReactNode;
  if (ext === 'pdf') body = <iframe src={url} className="h-[75vh] w-full rounded-xl border-2 border-line bg-white" />;
  else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) body = <img src={url} alt={name} className="max-h-[75vh] rounded-xl border-2 border-line" />;
  else if (['mp4', 'mov'].includes(ext)) body = <video src={url} controls className="max-h-[75vh] w-full rounded-xl" />;
  else if (text !== undefined) body = <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap rounded-xl border-2 border-line bg-white p-3 text-sm">{text}</pre>;
  else if (['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'].includes(ext))
    body = (
      <iframe
        src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`}
        className="h-[75vh] w-full rounded-xl border-2 border-line bg-white"
      />
    );
  else body = <div className="muted">Định dạng này không xem trước được. Hãy tải xuống.</div>;

  return (
    <div className="space-y-2">
      <div className="row">{download}</div>
      {body}
    </div>
  );
}
