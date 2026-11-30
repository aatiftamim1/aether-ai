-- Cover the message_id foreign key for efficient message deletes and joins.
create index if not exists idx_attachments_message on public.attachments(message_id);
