-- Fixes "Couldn't create that group." in Convo.
-- When a group is created, the app first inserts the conversation, then adds the members.
-- Between those two steps the creator isn't a member yet, so the old conversations_select
-- policy hid the new row from them: the insert could not return it, and the members insert
-- (which checks created_by through that same policy) failed too.
-- This lets the creator of a group see and update it. Run once in the Supabase SQL editor.
-- Safe to run again. Staging and the live site share this database, so it fixes both.

drop policy if exists "conversations_select" on conversations;
create policy "conversations_select" on conversations for select
  using (
    auth.uid() = user_a_id or auth.uid() = user_b_id
    or auth.uid() = created_by
    or is_conversation_participant(conversations.id, auth.uid())
  );

drop policy if exists "conversations_update" on conversations;
create policy "conversations_update" on conversations for update
  using (
    auth.uid() = user_a_id or auth.uid() = user_b_id
    or auth.uid() = created_by
    or is_conversation_participant(conversations.id, auth.uid())
  );
