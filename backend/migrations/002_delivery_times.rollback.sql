DROP INDEX letters_due_delivery_idx;
CREATE OR REPLACE FUNCTION guard_letter() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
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
