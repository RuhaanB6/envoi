"""Hand-written SQL for the mailbox. Values always use psycopg parameters."""

ACTIVE_PENPALSHIPS = """
SELECT p.id, u.id AS correspondent_id, u.display_name AS correspondent_name, p.status
FROM penpalships p
JOIN users u ON u.id = CASE WHEN p.user_a_id = %s THEN p.user_b_id ELSE p.user_a_id END
WHERE (p.user_a_id = %s OR p.user_b_id = %s) AND p.status = 'active'
ORDER BY u.display_name, p.id
"""

# Every join is to one primary-key row. The OR includes each letter only once.
MAILBOX_REPORT = """
WITH matching AS (
    SELECT l.*, s.display_name AS sender_name, r.display_name AS recipient_name,
           letter_word_count(l.body) AS word_count,
           l.sender_id = %s AS is_sent,
           (l.sender_id = %s AND l.status = 'draft') AS can_edit
    FROM letters l
    JOIN users s ON s.id = l.sender_id
    JOIN users r ON r.id = l.recipient_id
    WHERE (l.sender_id = %s OR (l.recipient_id = %s AND l.status = 'delivered'))
      AND (%s::bigint IS NULL OR l.sender_id = %s OR l.recipient_id = %s)
      AND (%s::text IS NULL OR l.mode = %s)
      AND (%s::text IS NULL OR l.status = %s)
      AND (%s::date IS NULL OR l.created_at >= (%s::date)::timestamp AT TIME ZONE 'UTC')
      AND (%s::date IS NULL OR l.created_at < (%s::date + 1)::timestamp AT TIME ZONE 'UTC')
)
SELECT count(*) AS matching_count,
       coalesce(round(avg(word_count), 1), 0) AS average_word_count,
       count(*) FILTER (WHERE is_sent) AS sent_count,
       count(*) FILTER (WHERE NOT is_sent) AS received_count,
       coalesce(jsonb_agg(to_jsonb(matching) ORDER BY created_at DESC, id DESC),
                '[]'::jsonb) AS letters
FROM matching
"""

CREATE_LETTER = """
INSERT INTO letters(sender_id, recipient_id, penpalship_id, subject, body, mode, status)
VALUES (%s, %s, %s, %s, %s, %s, 'draft')
RETURNING id
"""

UPDATE_LETTER = """
UPDATE letters SET recipient_id = %s, penpalship_id = %s, subject = %s,
                   body = %s, mode = %s
WHERE id = %s AND sender_id = %s AND status = 'draft'
RETURNING id
"""

DELETE_LETTER = """
DELETE FROM letters WHERE id = %s AND sender_id = %s AND status = 'draft'
RETURNING id
"""


SEND_LETTER = """
UPDATE letters
SET status = CASE WHEN mode = 'direct' THEN 'delivered' ELSE 'in_transit' END,
    send_at = statement_timestamp(),
    deliver_at = statement_timestamp() +
        CASE WHEN mode = 'penpal' THEN %s * interval '1 second' ELSE interval '0' END,
    delivered_at = CASE WHEN mode = 'direct' THEN statement_timestamp() ELSE NULL END
WHERE id = %s AND sender_id = %s AND status = 'draft'
RETURNING id
"""

DELIVER_DUE_LETTERS = """
WITH due AS (
    SELECT id FROM letters
    WHERE status = 'in_transit' AND deliver_at <= statement_timestamp()
    ORDER BY deliver_at, id
    LIMIT 100
    FOR UPDATE SKIP LOCKED
)
UPDATE letters l SET status = 'delivered', delivered_at = statement_timestamp()
FROM due WHERE l.id = due.id
RETURNING l.id
"""
