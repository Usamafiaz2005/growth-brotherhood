export function adminConfig() {
  const url = process.env.CRM_SUPABASE_URL;
  const key = process.env.CRM_SUPABASE_PUBLISHABLE_KEY;
  if (url !== 'https://qhdeozsulppocmubrelj.supabase.co' || !key?.startsWith('sb_publishable_')) return null;
  return { url, key };
}
