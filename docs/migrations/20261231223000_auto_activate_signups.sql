-- Auto-confirm email and auto-activate member profiles on signup so new
-- registrations do not require Gmail verification or administrator approval.
-- Idempotent: safe to run more than once in Supabase SQL Editor.

CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  is_first_user boolean;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('giapha_os_first_user'));
  SELECT NOT EXISTS (SELECT 1 FROM auth.users WHERE id <> NEW.id) INTO is_first_user;

  INSERT INTO public.profiles (id, role, is_active)
  VALUES (
    NEW.id,
    CASE WHEN is_first_user THEN 'admin'::public.user_role_enum ELSE 'member'::public.user_role_enum END,
    true
  )
  ON CONFLICT (id) DO UPDATE
    SET is_active = CASE
      WHEN public.profiles.locked_at IS NULL THEN true
      ELSE public.profiles.is_active
    END;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.handle_first_user_confirmation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = auth
AS $$
BEGIN
  NEW.email_confirmed_at := COALESCE(NEW.email_confirmed_at, NOW());
  NEW.last_sign_in_at := COALESCE(NEW.last_sign_in_at, NOW());
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.handle_first_user_confirmation() FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION private.handle_new_user() TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION private.handle_first_user_confirmation() TO supabase_auth_admin;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE private.handle_new_user();

DROP TRIGGER IF EXISTS on_auth_user_created_confirm ON auth.users;
CREATE TRIGGER on_auth_user_created_confirm
  BEFORE INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE private.handle_first_user_confirmation();

-- Activate any previously registered unlocked accounts waiting for confirmation/approval.
UPDATE auth.users
SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
WHERE email_confirmed_at IS NULL;

UPDATE public.profiles
SET is_active = true
WHERE is_active = false AND locked_at IS NULL;

CREATE OR REPLACE FUNCTION private.schema_version()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_recorded text;
BEGIN
  IF to_regclass('public.app_migrations') IS NOT NULL THEN
    SELECT max(substring(m.migration_id FROM '([^/]+)\.sql$') COLLATE "C")
    INTO v_recorded
    FROM public.app_migrations m
    WHERE m.migration_id LIKE 'docs/migrations/%';
  END IF;

  RETURN greatest(
    v_recorded COLLATE "C",
    '20261231223000_auto_activate_signups' COLLATE "C"
  );
END;
$$;
