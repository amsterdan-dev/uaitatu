-- Execute como proprietário após criar ou restaurar a tabela, em banco dedicado.
-- A senha é definida separadamente com \password no psql.
BEGIN;
CREATE ROLE uaitatu_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON public.uaitatu_state_v1 FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO uaitatu_app;
GRANT SELECT, UPDATE ON public.uaitatu_state_v1 TO uaitatu_app;
COMMIT;
