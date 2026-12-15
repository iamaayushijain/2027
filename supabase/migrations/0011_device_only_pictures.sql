-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — pictures stay on the device
-- Run this once in Supabase → SQL Editor (or `supabase db push`), after 0010.
-- ═══════════════════════════════════════════════════════════════════════════

-- The app now keeps pictures in the browser (IndexedDB) and never uploads them, so nobody
-- needs to add or overwrite files in the "pictures" bucket any more. Removing these policies
-- means a signed-in user can't fill our storage by calling the API directly.
-- Reading and deleting stay allowed, so pictures uploaded before this change still show and
-- can still be removed (including when someone deletes their account).
drop policy if exists "own pictures: insert" on storage.objects;
drop policy if exists "own pictures: update" on storage.objects;
