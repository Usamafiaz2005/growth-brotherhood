import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Start a project — Growth Brotherhood',
  description: 'Tell Growth Brotherhood what you’re building and where you need help with your website, brand, marketing, or AI automation.',
  alternates: { canonical: '/contact' },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
