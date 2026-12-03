import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'GB Command Center', robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <section className="min-h-screen bg-[#101010] text-white px-6 py-32">{children}</section>;
}
