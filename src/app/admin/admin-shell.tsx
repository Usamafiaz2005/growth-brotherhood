'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {logout} from './actions';
export default function AdminShell({children}:{children:React.ReactNode}){
 const path=usePathname();
 if(path==='/admin/login'||path==='/admin/mfa')return <section className="min-h-screen bg-[#101010] text-white">{children}</section>;
 return <div className="crm-shell"><aside className="crm-sidebar"><Link href="/admin" className="crm-brand">GB<span>.</span><small>COMMAND CENTER</small></Link><nav aria-label="CRM navigation">{[['Overview','/admin'],['Leads','/admin/leads']].map(([label,href])=><Link key={href} href={href} aria-current={(href==='/admin'?path===href:path.startsWith(href))?'page':undefined}>{label}</Link>)}</nav><footer><small>DEVELOPMENT WORKSPACE</small><form action={logout}><button>Sign out</button></form></footer></aside><div className="crm-main"><header>Growth Brotherhood <span> / CRM</span></header><div className="crm-content">{children}</div></div></div>;
}
