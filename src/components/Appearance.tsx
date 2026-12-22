'use client';

import { useEffect, useState } from 'react';

export function Appearance() {
  const [theme,setTheme] = useState('dark');
  useEffect(()=>{
    const frame = requestAnimationFrame(()=>setTheme(document.documentElement.dataset.theme || 'dark'));
    return ()=>cancelAnimationFrame(frame);
  },[]);
  return <label className="flex items-center gap-2 text-sm">Appearance
    <select className="rounded-lg border border-border-strong bg-bg px-2 py-1" value={theme} onChange={e=>{
      const value=e.target.value;
      setTheme(value);
      document.documentElement.dataset.theme=value;
      try {localStorage.setItem('accounts-theme',value)} catch {}
    }}>
      <option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option><option value="oled">OLED black</option>
    </select>
  </label>;
}
