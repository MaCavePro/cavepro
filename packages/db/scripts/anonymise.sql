-- Run on the nightly agent branch only (.github/workflows/agent-branch.yml), never on main.
-- Removes everything that identifies a person or lets anyone sign in. Business data (wines,
-- prices, stock) stays, because that is what agents need to debug.
BEGIN;

UPDATE "user"
SET name = 'Utilisateur ' || left(id, 6),
    email = 'user-' || id || '@anon.cavepro.test',
    image = NULL,
    locale = NULL;

UPDATE organization
SET name = 'Restaurant ' || left(id, 6),
    logo = NULL;

UPDATE account
SET password = NULL,
    access_token = NULL,
    refresh_token = NULL,
    id_token = NULL;

UPDATE invitation SET email = 'invite-' || id || '@anon.cavepro.test';

DELETE FROM session;
DELETE FROM verification;
DELETE FROM two_factor;
DELETE FROM rate_limit;

COMMIT;
