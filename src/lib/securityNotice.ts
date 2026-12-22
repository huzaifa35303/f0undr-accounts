import { createHmac } from "node:crypto";
import { after, type NextRequest, type NextResponse } from "next/server";

export function securityNotice(request: NextRequest, response: NextResponse | Response, email: string, id: string, changed = false) {
  const from = process.env.ACCOUNTS_EMAIL_FROM;
  const secret = process.env.RATE_LIMIT_SALT;
  const apiKey = process.env.RESEND_API_KEY;
  if (!from || !apiKey || !secret || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return;
  const device = request.headers.get("user-agent")?.slice(0,200) || "Unknown browser";
  const digest = createHmac("sha256",secret).update("known-browser:"+id+":"+device).digest("hex");
  const name = "accounts_known";
  if (!changed && request.cookies.get(name)?.value === digest) return;
  if (!changed && "cookies" in response) {
    response.cookies.set(name,digest,{httpOnly:true,secure:request.nextUrl.protocol==="https:",sameSite:"lax",maxAge:7776000,path:"/"});
  }
  const heading = changed ? "Your password changed" : "Sign-in from an unfamiliar browser";
  const time = new Date().toUTCString();
  const message = changed ? "Your f0undr Accounts password was updated." : "We detected a sign-in to f0undr Accounts from a browser we did not recognize. This can also happen after clearing cookies.";
  const text = message+" "+time+" If this was not you, reset your password and review your devices at https://accounts.f0undrteam.site/profile#devices";
  const html = '<div style="font:15px/1.6 Arial,sans-serif;max-width:480px;margin:auto;padding:24px;background:white;color:#18181b;border:1px solid #dedede;border-radius:18px"><strong>f0undr Accounts</strong><h2>'+heading+'</h2><p>'+message+'</p><p>'+time+'</p><p>If this was not you, reset your password and sign out unfamiliar devices.</p><a style="background:#18181b;color:white;padding:12px 20px;display:inline-block;border-radius:9px;text-decoration:none" href="https://accounts.f0undrteam.site/profile#devices">Review security</a></div>';
  after(async ()=>{
    try {
      const result = await fetch("https://api.resend.com/emails",{
        method:"POST",redirect:"error",signal:AbortSignal.timeout(8000),
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+apiKey,
          "Idempotency-Key":(changed?"password-":"device-")+digest+"-"+Math.floor(Date.now()/(changed?60000:3600000))},
        body:JSON.stringify({from,to:[email],subject:heading+" · f0undr Accounts",html,text})
      });
      if(!result.ok) console.error("Security email failed",result.status);
    }catch{console.error("Security email unavailable")}
  });
}
