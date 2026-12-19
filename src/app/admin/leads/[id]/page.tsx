import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {requireMembership} from '@/lib/auth/dal';
export const dynamic='force-dynamic';
const stages=['new','contacted','qualified','proposal_sent','negotiation','won','lost'];
const priorities=['low','normal','high'];
const validId=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
async function save(id:string,form:FormData){
 'use server';
 const {client}=await requireMembership(['owner','manager']);
 if(!validId(id))notFound();
 const status=String(form.get('status')??''),priority=String(form.get('priority')??''),value=String(form.get('value')??'').trim(),date=String(form.get('followUp')??'');
 if(!stages.includes(status)||!priorities.includes(priority)||(value!==''&&!/^\d{1,12}(\.\d{1,2})?$/.test(value))||(date!==''&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date)))))redirect('/admin/leads/'+id+'?error=validation');
 const {data,error}=await client.from('lead_crm_details').update({status,priority,estimated_value:value===''?null:Number(value),follow_up_at:date===''?null:date+'T00:00:00Z'}).eq('lead_id',id).select('lead_id').maybeSingle();
 if(error||!data)redirect('/admin/leads/'+id+'?error=save');
 redirect('/admin/leads/'+id+'?saved=1');
}
export default async function LeadDetail({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{saved?:string;error?:string}>}){
 const {id}=await params;
 if(!validId(id))notFound();
 const {client,memberships}=await requireMembership();
 const {data:row,error}=await client.from('lead_crm_details').select('*').eq('lead_id',id).maybeSingle();
 if(error)throw new Error('Unable to load lead details');
 if(!row)notFound();
 const {data:lead,error:leadError}=await client.from('leads').select('*').eq('id',id).maybeSingle();
 if(leadError)throw new Error('Unable to load lead');
 if(!lead)notFound();
 const editable=memberships.some(m=>m.workspace_id===row.workspace_id&&['owner','manager'].includes(m.role));
 const feedback=await searchParams;
 return <div><Link href="/admin/leads">Back to leads</Link><h1>{lead.business}</h1><p>{lead.name} · {lead.email}</p>
 <article style={{padding:24,border:'1px solid #333',borderRadius:8,marginBottom:20}}><h2>Inquiry details</h2><p>Website: {lead.website||'Not provided'}</p><p>Services: {lead.needs.join(', ')}</p><p>Budget: {lead.budget}</p><p>Timeline: {lead.timeline}</p><p style={{whiteSpace:'pre-wrap'}}>Message: {lead.message||'Not provided'}</p></article>
 <article style={{padding:24,border:'1px solid #333',borderRadius:8}}><h2>Deal management</h2>
 {feedback.saved==='1'&&<p role="status">Lead saved.</p>}{feedback.error&&<p role="alert">Unable to save lead. Check your inputs and permissions.</p>}
 {editable?<form action={save.bind(null,id)} style={{display:'grid',gap:12,maxWidth:480}}><label>Status <select name="status" defaultValue={row.status}>{stages.map(s=><option key={s} value={s}>{s.replaceAll('_',' ')}</option>)}</select></label><label>Priority <select name="priority" defaultValue={row.priority}>{priorities.map(p=><option key={p}>{p}</option>)}</select></label><label>Estimated value (£) <input name="value" type="number" min="0" step="0.01" defaultValue={row.estimated_value??''}/></label><label>Follow-up date (UTC) <input name="followUp" type="date" defaultValue={row.follow_up_at?.slice(0,10)??''}/></label><button>Save changes</button></form>:<p>{row.status} · {row.priority} · £{row.estimated_value??'Not set'} · {row.follow_up_at??'No follow-up'}</p>}</article></div>;
}
