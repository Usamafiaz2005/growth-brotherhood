import { login, logout } from '../actions';
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <div className="mx-auto max-w-md rounded-xl border border-white/15 p-8">
    <p className="text-sm tracking-widest text-[#d49b75]">GROWTH BROTHERHOOD</p>
    <h1 className="my-4 text-3xl font-semibold">Command Center</h1>
    <p className="mb-6 text-gray-400">Authorized staff only. Development environment.</p>
    {error && <p role="alert" className="mb-4 text-red-300">Unable to complete the request. Check your credentials, access or configuration.</p>}
    <form action={login} className="grid gap-4">
      <label>Email<input name="email" type="email" autoComplete="username" required maxLength={254} className="mt-2 block w-full rounded border border-white/20 bg-black p-3"/></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={1024} className="mt-2 block w-full rounded border border-white/20 bg-black p-3"/></label>
      <button className="rounded bg-[#d49b75] p-3 font-semibold text-black">Sign in</button>
    </form>
    <form action={logout}><button className="mt-4 text-sm underline">Clear current session</button></form>
  </div>;
}
