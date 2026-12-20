import { NextResponse } from 'next/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { getMe } from '@/lib/auth';

// Chỉ sao lưu dữ liệu CHUNG. Dữ liệu cá nhân (ghi chú, flashcards, câu sai...) không được xuất.
const SHARED = ['documents', 'comments', 'chapters', 'study_items', 'questions', 'threads', 'replies', 'settings'];

export async function GET() {
  const { profile } = await getMe();
  if (profile.role !== 'admin') return NextResponse.json({ error: 'Không có quyền' }, { status: 403 });
  const sb = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  const out: Record<string, any> = { exported_at: new Date().toISOString() };
  for (const t of SHARED) {
    const { data } = await sb.from(t).select('*');
    out[t] = data ?? [];
  }
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="peony-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
