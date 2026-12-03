import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/server';
import { logout } from '../actions';

export const dynamic = 'force-dynamic';

async function memberClient(writable = false) {
  const client = await createAdminClient(writable);
  if (!client) redirect('/admin/login?error=configuration');
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user || user.is_anonymous) redirect('/admin/login');
  const { data, error: membershipError } = await client.from('workspace_members').select('role').eq('user_id', user.id);
  if (membershipError || !data?.some(m => ['owner','manager','sales'].includes(m.role))) redirect('/admin/login?error=access');
  return client;
}

async function enroll() {
  'use server';
  const client = await memberClient(true);
  const { data: factors, error } = await client.auth.mfa.listFactors();
  if (error || !factors) redirect('/admin/mfa?error=setup');
  if (factors.totp.length) redirect('/admin/mfa');
  // Only remove incomplete TOTP enrollments; never remove verified factors.
  for (const factor of factors.all.filter(f => f.factor_type === 'totp' && f.status === 'unverified')) {
    const { error: removalError } = await client.auth.mfa.unenroll({ factorId: factor.id });
    if (removalError) redirect('/admin/mfa?error=setup');
  }
  const { data, error: enrollError } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'GB Command Center' });
  if (enrollError || !data) redirect('/admin/mfa?error=setup');
  return { id: data.id, secret: data.totp.secret };
}

async function verify(form: FormData) {
  'use server';
  const client = await memberClient(true);
  const factorId = form.get('factorId');
  const code = form.get('code');
  if (typeof factorId !== 'string' || typeof code !== 'string' || !/^\d{6}$/.test(code)) redirect('/admin/mfa?error=code');
  const { data: factors, error } = await client.auth.mfa.listFactors();
  if (error || !factors?.all.some(f => f.id === factorId && f.factor_type === 'totp')) redirect('/admin/mfa?error=code');
  const { error: verifyError } = await client.auth.mfa.challengeAndVerify({ factorId, code });
  if (verifyError) redirect('/admin/mfa?error=code');
  redirect('/admin');
}

import Enrollment from './enrollment';

export default async function MfaPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const client = await memberClient();
  const { data: assurance } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel === 'aal2') redirect('/admin');
  const { data: factors, error } = await client.auth.mfa.listFactors();
  const params = await searchParams;
  return <div className="mx-auto max-w-md rounded border border-white/20 p-8">
    <h1 className="text-2xl font-semibold">Two-factor authentication</h1>
    {params.error && <p role="alert">Verification or setup failed. Please try again.</p>}
    {error || !factors ? <p>Unable to load authentication factors. Try again later.</p> : <Enrollment enroll={enroll} verify={verify} factors={factors.totp.map(f => ({ id: f.id, name: f.friendly_name || 'Authenticator' }))}/>}
    <form action={logout}><button className="underline">Sign out</button></form>
  </div>;
}
