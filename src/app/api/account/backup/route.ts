import { randomInt, randomUUID, createHmac } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { allowMail, directMail, sendMail, validReceipt } from "@/lib/accountMail";
import { readFields } from "@/lib/requestBody";

function fail(error:string,status=400) {
  return Response.json({error},{status});
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if(origin && new URL(request.url).origin!==origin)return fail("Invalid origin.",403);
  const input=await readFields(request,{email:"string",code:"string",receipt:"string",action:"string"});
  if (!input || !["send","verify","remove"].includes(input.action||"")) return fail("Invalid action.");
  const client=await createClient();
  const {data:{user}}=await client.auth.getUser();
  if (!user?.email || !user.email_confirmed_at) return fail("Verify your primary email first.",401);
  const {data:aal,error}=await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if(error || !aal?.currentLevel || aal.currentLevel!==aal.nextLevel)return fail("Complete two-step verification first.",403);
  const email=input.email?.trim().toLowerCase()||"";
  if(input.action!=="remove"){
    if(!directMail||!process.env.RATE_LIMIT_SALT)return fail("Email verification unavailable.",503);
    if(email===user.email.toLowerCase()||email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email))return fail("Enter a different valid email.");
    const scope="backup:"+input.action;
    if(!await allowMail(request,user.id,scope)||!await allowMail(request,email,scope+"-destination"))return fail("Try again later.",429);
    const subject="backup:"+user.id;
    if(input.action==="send"){
      const code=String(randomInt(100000,1000000));
      const receipt=String(Date.now()+600000)+"."+randomUUID();
      const tag=createHmac("sha256",process.env.RATE_LIMIT_SALT).update(JSON.stringify(["password",receipt,subject,email,code])).digest("hex");
      await sendMail(email,"backup",{Token:code});
      return Response.json({receipt:receipt+"."+tag},{headers:{"Cache-Control":"no-store"}});
    }
    if(!input.code || !/^\d{6}$/.test(input.code) || !validReceipt(input.receipt||"",subject,email,input.code))return fail("Code incorrect or expired.");
  }
  const result=await createAdminClient().auth.admin.updateUserById(user.id,{app_metadata:{backup_contact:input.action==="remove"?null:email}});
  if(result.error)return fail("Unable to save the backup contact.",503);
  return Response.json({ok:true});
}
