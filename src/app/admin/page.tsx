export const dynamic = 'force-dynamic';

import { requireMembership } from '@/lib/auth/dal';
import { logout } from './actions';
export default async function AdminPage() {
  const { memberships } = await requireMembership();
  return <div className="mx-auto max-w-5xl">
    <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-semibold">GB Command Center</h1><form action={logout}><button className="rounded border border-white/30 px-4 py-2">Sign out</button></form></div>
    <p className="my-6 text-gray-400">Development workspace access verified. Lead management is not enabled yet.</p>
    {memberships.map((member) => <div key={member.workspace_id} className="mb-3 rounded border border-white/15 p-5"><p className="text-[#d49b75] capitalize">{member.role}</p><p className="break-all text-sm">{member.workspace_id}</p></div>)}
  </div>;
}
