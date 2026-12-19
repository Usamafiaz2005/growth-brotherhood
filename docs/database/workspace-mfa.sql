create policy workspace_mfa_required on public.workspaces as restrictive for select to authenticated using ((select auth.jwt()->>'aal') = 'aal2');
-- Self membership remains readable before MFA for enrollment authorization. No CRM lead access is granted.
