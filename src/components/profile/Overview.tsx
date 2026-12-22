'use client';

import { useState } from 'react';
import { ArrowUpRight, Bell, ShieldCheck, Download } from 'lucide-react';
import type { DeviceSession } from './DevicesCard';
import { PasskeyButton } from '../ProviderOptions';

type Props = {
  email: string;
  name: string;
  created: string;
  verified: boolean;
  secure: boolean;
  sessions: DeviceSession[];
};

export function Overview({ email, name, created, verified, secure, sessions }: Props) {
  const [locale, setLocale] = useState('en');
  const [hidden, setHidden] = useState(true);
  const other = Math.max(0, sessions.length - 1);
  const alerts = [
    ...(!verified ? ['Verify your email to finish setup.'] : []),
    ...(!secure ? ['Add an authenticator for extra sign-in protection.'] : []),
    ...(other ? ['Review your other signed-in devices and remove any you do not recognize.'] : []),
  ];
  function download() {
    const data = { name, email, created, verified, twoStepVerification: secure,
      sessions: sessions.map(({created_at,updated_at,user_agent,aal})=>({created_at,updated_at,user_agent,aal})) };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    link.download = 'f0undr-profile.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  }
  return <section id="overview" className="glass-surface space-y-5 rounded-2xl p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-medium"><ShieldCheck size={20}/>Account overview</h2>
      <a href="https://drive.f0undrteam.site/" className="inline-flex items-center gap-1 text-sm text-accent">Open Drive <ArrowUpRight size={16}/></a>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      {[
        ['Email',verified?'Verified':'Pending','#profile'],
        ['Two-step verification',secure?'On':'Set up','#verification'],
        ['Active sessions',String(sessions.length),'#devices']
      ].map(([title,value,href])=><a key={title} href={href} className="rounded-xl border border-border-strong p-4 hover:bg-bg-hover">
        <span className="text-xs text-text-secondary">{title}</span>
        <strong className="mt-1 block text-xl font-medium">{value}</strong>
      </a>)}
    </div>
    <details open={alerts.length>0} className="text-sm">
      <summary className="cursor-pointer"><Bell size={15} className="mr-2 inline"/>Security recommendations ({alerts.length})</summary>
      {alerts.map(alert=><p className="mt-2 text-text-secondary" key={alert}>{alert}</p>)}
      {!alerts.length && <p className="mt-2">No outstanding setup reminders.</p>}
    </details>
    <PasskeyButton/>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4 text-sm">
      <span>Member since {new Date(created).toLocaleDateString(locale,{dateStyle:'medium'})}</span>
      <label>Date format <select className="rounded bg-bg p-2" value={locale} onChange={e=>setLocale(e.target.value)}>
        <option value="en">US</option><option value="en-GB">UK</option><option value="en-PK">Pakistan</option><option value="de">Germany</option>
      </select></label>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <button className="break-all underline" onClick={()=>setHidden(!hidden)}>{hidden?'Reveal email':email}</button>
      <button className="inline-flex items-center gap-2" onClick={download}><Download size={15}/>Export profile and session summary</button>
      <a className="underline" href="/forgot-password">Recover account</a>
    </div>
  </section>;
}
