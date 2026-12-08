BEGIN;

ALTER TABLE contact_requests
  ADD CONSTRAINT contact_requests_review_relation_unique
  UNIQUE (id, requester_account_id, artist_account_id);

ALTER TABLE artist_reviews
  ALTER COLUMN contact_request_id SET NOT NULL;

ALTER TABLE artist_reviews
  DROP CONSTRAINT IF EXISTS artist_reviews_contact_request_id_fkey,
  ADD CONSTRAINT artist_reviews_verified_request_fkey
    FOREIGN KEY (contact_request_id, reviewer_account_id, artist_account_id)
    REFERENCES contact_requests (id, requester_account_id, artist_account_id)
    ON DELETE CASCADE;

CREATE FUNCTION enforce_closed_contact_request_review()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM 1
    FROM contact_requests
   WHERE id = NEW.contact_request_id
     AND requester_account_id = NEW.reviewer_account_id
     AND artist_account_id = NEW.artist_account_id
     AND status = 'closed'
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Artist reviews require a closed contact request belonging to both accounts'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER artist_reviews_require_closed_request
  BEFORE INSERT OR UPDATE OF contact_request_id, reviewer_account_id, artist_account_id
  ON artist_reviews
  FOR EACH ROW
  EXECUTE FUNCTION enforce_closed_contact_request_review();

CREATE FUNCTION prevent_reopening_reviewed_contact_request()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.status = 'closed'
     AND NEW.status <> 'closed'
     AND EXISTS (
       SELECT 1
         FROM artist_reviews
        WHERE contact_request_id = OLD.id
     ) THEN
    RAISE EXCEPTION 'A contact request with a review cannot be reopened'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER contact_requests_keep_reviewed_closed
  BEFORE UPDATE OF status
  ON contact_requests
  FOR EACH ROW
  EXECUTE FUNCTION prevent_reopening_reviewed_contact_request();

COMMIT;
