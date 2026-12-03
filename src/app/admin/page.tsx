export const dynamic = 'force-dynamic';
import { requireMembership } from '@/lib/auth/dal';
import { logout } from './actions';
import Link from 'next/link';

export default async function AdminPage() {
 const {client,memberships}=await requireMembership();
 const stages=['new','contacted','qualified','proposal_sent','negotiation','won','lost'];
 const results=await Promise.all(memberships.map(async member=>{
 const counts=await Promise.all(stages.map(status=>client.from('lead_crm_details').select('lead_id',{count:'exact',head:true}).eq('workspace_id',member.workspace_id).eq('status',status)));
 const workspace=await client.from('workspaces').select('name').eq('id',member.workspace_id).single();
 return {member,counts,workspace};
 }));
 return <div className="mx-auto max-w-5xl">
 <h1 className="text-3xl font-semibold">GB Command Center</h1>
 <p>CRM overview · Development environment</p>
 <form action={logout}><button>Sign out</button></form>
 {results.map(({member,counts,workspace})=><section key={member.workspace_id} style={{display:'block',minHeight:0,padding:0}}>
 <h2>{workspace.data?.name ?? 'Workspace'} · {member.role}</h2>
 {counts.some(c=>c.error)||workspace.error?<p role="alert">Unable to load workspace statistics.</p>:<>
 <p>Total visible leads: {counts.reduce((sum,c)=>sum+(c.count??0),0)}</p>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:12}}>
 {stages.map((stage,i)=><article key={stage} style={{border:'1px solid #ffffff26',padding:16,borderRadius:8}}><p>{stage.replaceAll('_',' ')}</p><h2>{counts[i].count??0}</h2></article>)}
 </div>
 <Link href="/admin/leads">View leads</Link>
 </>}
 </section>)}
 </div>;
}
