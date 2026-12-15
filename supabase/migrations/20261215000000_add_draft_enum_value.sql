-- Add 'draft' status so users can save created terms privately before
-- choosing to submit them for community review.
-- Kept in its own migration so the new enum value is committed before
-- subsequent policies and functions reference it.
alter type public.entry_status add value if not exists 'draft' before 'pending_review';
