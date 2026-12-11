-- depends: 001_stage_two 002_delivery_times

-- GET /api/options: find active pen-palships where the user is participant B.
CREATE INDEX penpalships_user_b_active_idx ON penpalships(user_b_id)
WHERE status = 'active';
