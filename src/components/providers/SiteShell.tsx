'use client';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/navigation/Navbar';
import CustomCursor from '@/components/cursor/CustomCursor';
import ScrollProgress from '@/components/ui/ScrollProgress';
import ConsoleFilter from '@/components/utils/ConsoleFilter';
import SmoothScroll from '@/components/providers/SmoothScroll';
import Footer from '@/components/layout/Footer';

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === '/admin' || path.startsWith('/admin/')) return <main id="main-content" className="gb-admin-shell">{children}</main>;
  return <><ConsoleFilter/><CustomCursor/><Navbar/><SmoothScroll><main id="main-content">{children}</main></SmoothScroll><Footer/><ScrollProgress/></>;
}
