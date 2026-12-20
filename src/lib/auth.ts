import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';

export async function getMe() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  const profile: any = data ?? { id: user.id, name: user.email, username: user.email, role: 'member' };
  return { supabase, user, profile };
}
