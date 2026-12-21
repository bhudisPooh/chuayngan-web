-- A host can delete an event. The row stays (payments point at it and are kept as
-- financial records) but it is hidden everywhere, and its guest book is erased.
alter table events add column if not exists deleted_at timestamptz;
