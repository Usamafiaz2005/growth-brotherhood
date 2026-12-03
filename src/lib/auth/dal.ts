import 'server-only';
import { redirect } from 'next/navigation';
import { createAdminClient } from '../supabase/server';

export type WorkspaceRole = 'owner' | 'manager' | 'sales';
export async function requireMembership(roles: readonly WorkspaceRole[] = ['owner', 'manager', 'sales']) {
  const client = await createAdminClient();
  if (!client) redirect('/admin/login?error=configuration');
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user || user.is_anonymous) redirect('/admin/login');
  const { data: assurance, error: assuranceError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assuranceError || assurance?.currentLevel !== 'aal2') redirect('/admin/mfa');
  const { data, error: membershipError } = await client.from('workspace_members').select('workspace_id,role').eq('user_id', user.id);
  if (membershipError || !data) redirect('/admin/login?error=access');
  const memberships = data.filter((member) => roles.includes(member.role));
  if (!memberships.length) redirect('/admin/login?error=access');
  return { client, userId: user.id, memberships };
}
