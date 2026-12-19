'use client';
import { useState, useTransition } from 'react';

export default function Enrollment({ enroll, verify, factors }: {
  enroll: () => Promise<{ id: string; secret: string }>;
  verify: (form: FormData) => Promise<void>;
  factors: { id: string; name: string }[];
}) {
  const [setup, setSetup] = useState<{ id: string; secret: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const factor = setup?.id || factors[0]?.id;
  return <>
    {!factor && <><p>Open your authenticator app and add a time-based account.</p><button disabled={pending} className="rounded bg-[#d49b75] text-black" onClick={() => startTransition(async () => setSetup(await enroll()))}>{pending ? 'Preparing…' : 'Set up authenticator'}</button></>}
    {setup && <><p>Choose manual setup in your authenticator app. Name the account Growth Brotherhood and enter this setup key:</p><p className="break-all font-mono text-[#d49b75]">{setup.secret}</p><p>Keep this key private. Do not share or screenshot it.</p></>}
    {factor && <form action={verify} className="grid gap-4">
      {factors.length > 1 && !setup ? <label>Authenticator<select name="factorId" className="block w-full bg-black">{factors.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label> : <input type="hidden" name="factorId" value={factor}/>}
      <label>Six-digit code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required className="block w-full rounded border border-white/20 bg-black"/></label>
      <button className="rounded bg-[#d49b75] text-black">Verify and continue</button>
    </form>}
  </>;
}
