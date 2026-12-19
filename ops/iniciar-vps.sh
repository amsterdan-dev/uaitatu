# Script carregado pelo entrypoint do PostgreSQL apenas na primeira inicialização.
(
    set -eu
    UAITATU_DB_PASSWORD=$(cat /run/secrets/app_password)
    export UAITATU_DB_PASSWORD
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv app_password UAITATU_DB_PASSWORD
CREATE ROLE uaitatu_app LOGIN PASSWORD :'app_password';
GRANT SELECT, UPDATE ON public.uaitatu_state_v1 TO uaitatu_app;
SQL
)
