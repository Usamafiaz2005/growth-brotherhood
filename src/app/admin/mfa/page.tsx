import { logout } from '../actions';
export default function MfaPage() {
  return <div className="mx-auto max-w-md rounded border border-white/20 p-8"><h1 className="text-2xl font-semibold">Multi-factor authentication required</h1><p className="my-4 text-gray-400">Dashboard access is blocked until MFA enrollment and verification are implemented.</p><form action={logout}><button className="underline">Sign out</button></form></div>;
}
