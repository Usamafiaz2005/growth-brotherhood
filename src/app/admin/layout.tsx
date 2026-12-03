import type { Metadata } from 'next';
import AdminShell from './admin-shell';
import './crm.css';
export const metadata: Metadata = { title: 'GB Command Center', robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
 return <AdminShell>{children}</AdminShell>;
}
