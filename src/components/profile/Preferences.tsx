'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function Preferences({contact,subscribed}:{contact:string;subscribed:boolean}) {
  const [saved,setSaved]=useState(contact);
  const [email,setEmail]=useState('');
  const [receipt,setReceipt]=useState('');
  const [code,setCode]=useState('');
  const [updates,setUpdates]=useState(subscribed);
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  async function change(action:string) {
    setBusy(true);
    setStatus('');
    try {
      if(action==='updates'){
        const {error}=await createClient().auth.updateUser({data:{product_updates:!updates}});
        if(error)throw Error('Unable to save your preference.');
        setUpdates(!updates);
        setStatus('Subscription preference saved.');
        return;
      }
      const response=await fetch('/api/account/backup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,email,receipt,code})});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'Unable to update the backup contact.');
      if(action==='send'){
        setReceipt(data.receipt);
        setStatus('Check your backup inbox. The code expires in 10 minutes.');
      }else{
        setSaved(action==='remove'?'':email.trim().toLowerCase());
        setCode('');setReceipt('');setEmail('');
        setStatus(action==='remove'?'Backup contact removed.':'Backup contact verified.');
      }
    }catch(error){setStatus(error instanceof Error ? error.message : 'Please try again.')}
    finally{setBusy(false)}
  }
  return <section id="preferences" className="glass-surface space-y-4 rounded-2xl p-6 text-sm">
    <h2 className="text-lg font-medium">Contact and updates</h2>
    <label className="flex items-center gap-2"><input type="checkbox" checked={updates} disabled={busy} onChange={()=>change('updates')}/> Email me f0undr Accounts product updates</label>
    <p className="text-text-secondary">Drive has a separate subscription in <a className="underline" href="https://drive.f0undrteam.site/">Drive settings</a>.</p>
    <h3 className="font-medium">Backup email</h3>
    <p className="text-text-secondary">This verifies a contact address. Password resets still require your primary inbox.</p>
    {saved?<div className="flex flex-wrap justify-between gap-2"><span className="break-all">{saved} · Verified</span><button disabled={busy} className="underline" onClick={()=>{if(confirm('Remove this backup contact?'))void change('remove')}}>Remove</button></div>:
    <form className="space-y-3" onSubmit={e=>{e.preventDefault();void change(receipt?'verify':'send')}}>
      <input className="w-full rounded-lg border border-border-strong bg-bg p-3" type="email" required aria-label="Backup email" value={email} placeholder="Another email address" disabled={!!receipt||busy} onChange={e=>setEmail(e.target.value)}/>
      {receipt&&<input className="w-full rounded-lg border border-border-strong bg-bg p-3" required autoComplete="one-time-code" aria-label="Verification code" inputMode="numeric" pattern="[0-9]{6}" placeholder="Six-digit code" value={code} onChange={e=>setCode(e.target.value)}/>}
      <button disabled={busy} className="rounded-lg border border-border-strong px-4 py-2">{receipt?'Verify address':'Send verification code'}</button>
      {receipt&&<button className="ml-3 underline" type="button" disabled={busy} onClick={()=>{setReceipt('');setCode('');setStatus('')}}>Start over</button>}
    </form>}
    <p role="status">{status}</p>
  </section>;
}
