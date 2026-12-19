'use server';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/server';

export async function login(form: FormData) {
  const email = form.get('email');
  const password = form.get('password');
  if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || !email.includes('@') || !password || password.length > 1024) redirect('/admin/login?error=credentials');
  const client = await createAdminClient(true);
  if (!client) redirect('/admin/login?error=configuration');
  const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) redirect('/admin/login?error=credentials');
  redirect('/admin');
}
export async function logout() {
  const client = await createAdminClient(true);
  if (client) {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) redirect('/admin/login?error=logout');
  }
  redirect('/admin/login');
}
