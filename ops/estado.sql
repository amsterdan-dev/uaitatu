-- Executar uma vez em um banco vazio, com uma função proprietária separada.
BEGIN;
CREATE TABLE public.uaitatu_state_v1 (
    name text PRIMARY KEY CHECK (name IN ('admissions', 'deliveries')),
    body bytea NOT NULL CHECK (octet_length(body) > 0),
    status text NOT NULL DEFAULT 'starting' CHECK (status IN ('starting','ok','paused','limited','gap')),
    checked_at timestamptz,
    retry_at timestamptz,
    consecutive_limits integer NOT NULL DEFAULT 0 CHECK (consecutive_limits BETWEEN 0 AND 5)
);
INSERT INTO public.uaitatu_state_v1(name,body) VALUES
    ('admissions', convert_to('{"Released":0,"Entries":[],"Links":[]}', 'UTF8')),
    ('deliveries', convert_to(json_build_object('Links',json_build_object(),'Last',0,'Since',now())::text,'UTF8'));
COMMIT;
