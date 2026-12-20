'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const NAV = [
  ['/', '🌼', 'Dashboard'],
  ['/library', '📚', 'Thư viện tri thức'],
  ['/study', '🌿', 'Không gian học'],
  ['/practice', '✏️', 'Luyện tập'],
  ['/cards', '🃏', 'Flashcards'],
  ['/progress', '📈', 'Tiến độ'],
  ['/community', '💬', 'Cộng tác'],
  ['/planner', '🗓️', 'Kế hoạch'],
  ['/personal', '🔒', 'Cá nhân'],
  ['/admin', '⚙️', 'Quản trị'],
];

export default function Sidebar({ profile }: { profile: any }) {
  const path = usePathname();
  const router = useRouter();
  const items = NAV.filter((n) => n[0] !== '/admin' || profile.role === 'admin');

  async function out() {
    await createClient().auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <aside className="flex flex-wrap gap-1 bg-sage p-3 md:sticky md:top-0 md:h-screen md:flex-col md:overflow-auto md:p-4">
      <div className="mb-2 flex w-full items-center gap-2 px-1 text-white">
        <img src="/icon.svg" width={36} height={36} alt="" />
        <div>
          <b className="font-display text-lg leading-tight">Peony Study Hub</b>
          <div className="font-hand text-base opacity-90">learn · organize · share</div>
        </div>
      </div>
      {items.map(([href, icon, label]) => {
        const on = href === '/' ? path === '/' : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`rounded-xl px-3 py-2 text-sm font-bold text-ink no-underline transition hover:translate-x-0.5 hover:bg-white/40 hover:no-underline ${on ? 'bg-cream shadow-[2px_2px_0_#66763c]' : ''}`}
          >
            {icon} {label}
          </Link>
        );
      })}
      <div className="mt-2 w-full rounded-2xl bg-white/40 p-3 text-sm md:mt-auto">
        <div className="font-bold">{profile.name}</div>
        <div className="muted">{profile.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</div>
        <button onClick={out} className="btn btn-alt btn-sm mt-2">Đăng xuất</button>
      </div>
    </aside>
  );
}
