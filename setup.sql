-- ============================================================
-- SmartPark: Database Setup Script
-- Run this in your Supabase SQL Editor (one query at a time).
-- ============================================================

-- 1. Create bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id         BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id    UUID        REFERENCES auth.users NOT NULL,
  slot_name  TEXT        NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time   TIMESTAMPTZ NOT NULL,
  status     TEXT        DEFAULT 'confirmed'
              CHECK (status IN ('confirmed', 'cancelled', 'completed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Enable Row Level Security
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies
CREATE POLICY "Users select own bookings"
  ON bookings FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users insert own bookings"
  ON bookings FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users update own bookings"
  ON bookings FOR UPDATE
  USING (user_id = auth.uid());

-- 4. Enable Realtime for parking_slots (if not already enabled)
--    First check if the table is already in the publication:
--    SELECT * FROM pg_publication_tables WHERE tablename = 'parking_slots';
--    If it is NOT listed, run:
ALTER PUBLICATION supabase_realtime ADD TABLE parking_slots;

-- 5. (Optional) Add some sample parking_slots data if needed:
-- INSERT INTO parking_slots (slot_name, status)
-- VALUES
--   ('slot1', 'empty'),
--   ('slot2', 'occupied'),
--   ('slot3', 'empty'),
--   ('slot4', 'occupied');