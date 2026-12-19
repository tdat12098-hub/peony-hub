import { getMe } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await getMe();
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <Sidebar profile={profile} />
      <main className="mx-auto w-full max-w-5xl p-4 pb-16 md:p-8">{children}</main>
    </div>
  );
}
