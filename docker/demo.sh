#!/bin/sh
# Démonstration tout-en-un : PostgreSQL et MonTour dans le même conteneur.
# Les données sont fictives. Chaque nouveau conteneur repart de l'état préparé à la construction.
set -e
base() { pg_ctl -D "$PGDATA" -s -w "$@"; }
sql() { psql -qAt -v ON_ERROR_STOP=1 -U montour -h 127.0.0.1 "$@"; }
export NODE_COMPILE_CACHE=/app/.cache-node
export DOMAINE="${DOMAINE:-${RENDER_EXTERNAL_HOSTNAME:-localhost}}"

if [ "$1" = "preparer" ]; then
  initdb -D "$PGDATA" -U montour --auth=trust --encoding=UTF8 --locale=C >/dev/null
  cat >> "$PGDATA/postgresql.conf" <<CONF
listen_addresses = '127.0.0.1'
max_connections = 25
shared_buffers = 32MB
fsync = off
synchronous_commit = off
full_page_writes = off
jit = off
CONF
  base start -l /tmp/pg.log
  createdb -U montour -h 127.0.0.1 montour
  node server.js & app=$!
  i=0
  until wget -qO- "http://127.0.0.1:$PORT/api/sante" >/dev/null 2>&1; do i=$((i + 1)); [ $i -lt 90 ]; sleep 1; done
  # Visiter les pages une fois met leur code compilé de côté pour les prochains démarrages.
  lieu=$(sql -c "select o.slug || '/' || s.slug from sites s join organisations o on o.id = s.organisation_id order by s.id limit 1")
  for page in "" connexion borne "lieu/$lieu" "ecran/$lieu"; do wget -qO /dev/null "http://127.0.0.1:$PORT/$page"; done
  kill "$app"; wait "$app" || true
  sql -c "delete from tickets where jour >= jour_local(); delete from rendezvous where jour >= jour_local(); delete from compteurs; delete from parametres where cle not in ('demo_raz');"
  sql -c "vacuum full analyze"
  base stop -m fast
  exit
fi

base start -l /tmp/pg.log
# L'activité inventée suit le calendrier : on la décale par semaines entières, sans changer les jours.
semaines=$(sql -c "select greatest(0, ceil((jour_local() - (valeur #>> '{}')::timestamptz::date) / 7.0))::int from parametres where cle = 'demo_raz'")
if [ "${semaines:-0}" -gt 0 ]; then
  sql -v n="$semaines" <<'REQUETES'
begin;
set local session_replication_role = replica;
alter table tickets drop constraint tickets_site_id_jour_numero_key;
drop index tickets_file, tickets_site, passages_service;
update tickets set jour = jour + 7 * :n, cree_a = cree_a + :n * interval '7 days', entre_a = entre_a + :n * interval '7 days', fin_a = fin_a + :n * interval '7 days';
update passages set entre_a = entre_a + :n * interval '7 days', appele_a = appele_a + :n * interval '7 days', debut_a = debut_a + :n * interval '7 days', fin_a = fin_a + :n * interval '7 days';
update rendezvous set jour = jour + 7 * :n, prevu_a = prevu_a + :n * interval '7 days', cree_a = cree_a + :n * interval '7 days';
delete from passages p using tickets t where t.id = p.ticket_id and t.jour >= jour_local();
delete from tickets where jour >= jour_local();
delete from rendezvous where jour >= jour_local();
alter table tickets add constraint tickets_site_id_jour_numero_key unique (site_id, jour, numero);
create index tickets_file on tickets (service_id, jour, statut);
create index tickets_site on tickets (site_id, jour);
create index passages_service on passages (service_id, fin_a desc);
commit;
REQUETES
fi
sql -c "insert into parametres (cle, valeur) values ('demo_raz', to_jsonb(now())) on conflict (cle) do update set valeur = excluded.valeur"

node server.js & app=$!
arreter() { kill "$app" 2>/dev/null || true; wait "$app" || true; base stop -m fast; exit 0; }
trap arreter TERM INT
code=0; wait "$app" || code=$?
base stop -m fast || true
exit "$code"
