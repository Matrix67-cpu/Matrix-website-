-- MATRIX Social: preserve historical groups and expose only active groups.
-- Safe to re-run. This migration archives legacy groups rather than deleting them.
-- Authenticated users can read active groups; only MATRIX moderators can add or edit.
-- Permanent DELETE remains revoked for authenticated users.

ALTER TABLE public.matrix_social_groups
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;

DROP POLICY IF EXISTS matrix_social_groups_admin_delete
  ON public.matrix_social_groups;

DROP POLICY IF EXISTS matrix_social_groups_read
  ON public.matrix_social_groups;

CREATE POLICY matrix_social_groups_read
  ON public.matrix_social_groups
  FOR SELECT
  TO authenticated
  USING (archived_at IS NULL);

CREATE OR REPLACE FUNCTION public.matrix_social_list_groups()
RETURNS TABLE(
  id uuid,
  slug text,
  name text,
  description text,
  group_kind text,
  is_joinable boolean,
  allow_member_posts boolean,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SET search_path TO ''
AS $function$
  SELECT
    g.id,
    g.slug,
    g.name,
    g.description,
    g.group_kind,
    g.is_joinable,
    g.allow_member_posts,
    g.created_at
  FROM public.matrix_social_groups g
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND g.archived_at IS NULL
  ORDER BY
    CASE WHEN g.slug = 'general' THEN 0 ELSE 1 END,
    g.created_at;
$function$;

GRANT SELECT, INSERT, UPDATE
  ON TABLE public.matrix_social_groups
  TO authenticated;

REVOKE DELETE
  ON TABLE public.matrix_social_groups
  FROM authenticated;

UPDATE public.matrix_social_groups
SET archived_at = now()
WHERE slug IN (
  'resources',
  'student-lounge',
  'exam-prep',
  'first-year',
  'second-year',
  'third-year',
  'fourth-year',
  'student-help',
  'study-partners',
  'projects',
  'ideas',
  'general-talk',
  'resources-sharing',
  'important-notices'
)
AND archived_at IS NULL;
