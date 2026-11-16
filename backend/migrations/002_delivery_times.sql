-- Depends on: 001_stage_two
-- Only a due delivery transition may update a non-draft; content stays locked.
CREATE OR REPLACE FUNCTION guard_letter() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status = 'in_transit'
       AND NEW.status = 'delivered' AND OLD.deliver_at <= clock_timestamp()
       AND NEW.delivered_at >= OLD.deliver_at
       AND NEW.delivered_at <= clock_timestamp()
       AND (to_jsonb(NEW) - ARRAY['status', 'delivered_at']) =
           (to_jsonb(OLD) - ARRAY['status', 'delivered_at']) THEN
        NEW.updated_at := clock_timestamp();
        RETURN NEW;
    END IF;
    IF TG_OP IN ('UPDATE', 'DELETE') AND OLD.status <> 'draft' THEN
        RAISE EXCEPTION 'Only draft letters can be edited or deleted' USING ERRCODE = '23514';
    END IF;
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    IF NEW.penpalship_id IS NOT NULL THEN
        -- Hold the pair stable until the letter write commits.
        PERFORM 1 FROM penpalships
        WHERE id = NEW.penpalship_id
          AND user_a_id = least(NEW.sender_id, NEW.recipient_id)
          AND user_b_id = greatest(NEW.sender_id, NEW.recipient_id)
        FOR SHARE;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Letter participants must match the selected pen-palship'
                USING ERRCODE = '23514';
        END IF;
    END IF;
    IF TG_OP = 'UPDATE' THEN
        NEW.updated_at := clock_timestamp();
    END IF;
    RETURN NEW;
END;
$$;

-- Worker scans only queued arrivals, ordered by expected arrival.
CREATE INDEX letters_due_delivery_idx ON letters(deliver_at, id)
WHERE status = 'in_transit';
