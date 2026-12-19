import { createAdminClient } from "@/lib/supabase/admin";
export async function GET(req: Request) {
  const key = process.env.CONTROL_DIRECTORY_KEY;
  if (!key || req.headers.get("authorization") !== "Bearer " + key) return new Response(null, {status:403});
  const page = Number(new URL(req.url).searchParams.get("page") || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100000) return new Response(null,{status:400});
  const {data,error} = await createAdminClient().auth.admin.listUsers({page, perPage:50});
  if (error) return new Response(null,{status:503});
  const rows = data.users.map(u => ({id:u.id,email:u.email,name:String(u.user_metadata?.display_name || ""),status:u.email_confirmed_at ? "Verified" : "Unconfirmed",created:u.created_at}));
  return Response.json({rows},{headers:{"Cache-Control":"private, no-store"}});
}
