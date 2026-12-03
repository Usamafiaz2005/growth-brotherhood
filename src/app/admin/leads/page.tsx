import Link from 'next/link';
import { requireMembership } from '@/lib/auth/dal';
export const dynamic='force-dynamic';
const stages=['new','contacted','qualified','proposal_sent','negotiation','won','lost'];
export default async function LeadsPage({searchParams}:{searchParams:Promise<{q?:string;status?:string}>}){
 const {client}=await requireMembership();
 const params=await searchParams;
 const q=typeof params.q==='string'?params.q.trim().slice(0,100):'';
 const status=typeof params.status==='string'&&stages.includes(params.status)?params.status:'';
 let query=client.from('lead_crm_details').select('lead_id,status,priority,follow_up_at,leads!inner(name,business,email,created_at)').order('lead_id').limit(100);
 if(status)query=query.eq('status',status);
 const {data,error}=await query;
 const rows=(data??[]).flatMap(row=>{
 const lead=Array.isArray(row.leads)?row.leads[0]:row.leads;
 return lead?[{...row,lead}]:[];
 }).filter(row=>!q||[row.lead.name,row.lead.business,row.lead.email].some(v=>String(v).toLowerCase().includes(q.toLowerCase())));
 return <div className="mx-auto max-w-5xl">
 <Link href="/admin">Back to overview</Link><h1>Leads</h1>
 <form method="get"><input name="q" defaultValue={q} placeholder="Search name, business or email" aria-label="Search leads"/><select name="status" defaultValue={status} aria-label="Filter by status"><option value="">All statuses</option>{stages.map(s=><option key={s} value={s}>{s.replaceAll('_',' ')}</option>)}</select><button>Filter</button></form>
 <p>Showing up to 100 authorized leads. Search applies to these results.</p>
 {error?<p role="alert">Unable to load leads.</p>:rows.length===0?<p>No matching leads.</p>:<div style={{overflowX:'auto'}}><table style={{width:'100%',textAlign:'left',borderCollapse:'collapse'}}><thead><tr>{['Name','Business','Email','Status','Priority'].map(h=><th key={h} style={{padding:12}}>{h}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.lead_id} style={{borderTop:'1px solid #ffffff26'}}><td style={{padding:12}}><Link href={'/admin/leads/'+row.lead_id}>{row.lead.name}</Link></td><td>{row.lead.business}</td><td>{row.lead.email}</td><td>{row.status.replaceAll('_',' ')}</td><td>{row.priority}</td></tr>)}</tbody></table></div>}
 </div>;
}
