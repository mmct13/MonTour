import { sql } from "./db.ts";

/** Migrations jouées dans l'ordre, une seule fois. Ne jamais modifier une entrée déjà livrée : en ajouter une. */
const MIGRATIONS: string[] = [
  `
  create table types_etablissement (
    id serial primary key,
    nom text not null unique,
    description text not null default '',
    modele jsonb not null,
    actif boolean not null default true
  );

  create table organisations (
    id serial primary key,
    slug text not null unique,
    nom text not null,
    type_nom text not null default '',
    reglages jsonb not null,
    logo text,
    actif boolean not null default true,
    demo boolean not null default false,
    cree_a timestamptz not null default now()
  );

  create table sites (
    id serial primary key,
    organisation_id int not null references organisations on delete cascade,
    slug text not null,
    nom text not null,
    adresse text not null default '',
    horaires jsonb not null default '{}',
    fermetures jsonb not null default '[]',
    actif boolean not null default true,
    unique (organisation_id, slug)
  );

  -- Un service traite une file. Une démarche est ce que l'usager vient faire : elle traverse un ou plusieurs services.
  create table services (
    id serial primary key,
    site_id int not null references sites on delete cascade,
    nom text not null,
    lettre text not null check (lettre ~ '^[A-Z]$'),
    duree_min int not null check (duree_min between 1 and 240),
    actif boolean not null default true,
    unique (site_id, lettre)
  );

  create table demarches (
    id serial primary key,
    site_id int not null references sites on delete cascade,
    nom text not null,
    description text not null default '',
    pieces jsonb not null default '[]',
    etapes int[] not null check (cardinality(etapes) between 1 and 8),
    limite_jour int check (limite_jour > 0),
    actif boolean not null default true
  );

  create table guichets (
    id serial primary key,
    site_id int not null references sites on delete cascade,
    nom text not null,
    actif boolean not null default true,
    unique (site_id, nom)
  );

  create table utilisateurs (
    id serial primary key,
    organisation_id int references organisations on delete cascade,
    site_id int references sites on delete cascade,
    identifiant text not null unique,
    nom text not null,
    hash text not null,
    role text not null check (role in ('super', 'admin', 'responsable', 'agent')),
    actif boolean not null default true,
    automate boolean not null default false,
    check ((role = 'super') = (organisation_id is null)),
    check (role not in ('responsable', 'agent') or site_id is not null)
  );

  create table agent_services (
    utilisateur_id int not null references utilisateurs on delete cascade,
    service_id int not null references services on delete cascade,
    primary key (utilisateur_id, service_id)
  );

  create table sessions (
    empreinte text primary key,
    utilisateur_id int not null references utilisateurs on delete cascade,
    expire_a timestamptz not null
  );

  -- Un agent installé à un guichet. L'unicité empêche deux agents au même guichet.
  create table postes (
    utilisateur_id int primary key references utilisateurs on delete cascade,
    guichet_id int not null unique references guichets on delete cascade,
    en_pause boolean not null default false,
    vu_a timestamptz not null default now()
  );

  create table compteurs (
    site_id int not null references sites on delete cascade,
    jour date not null,
    lettre text not null,
    dernier int not null,
    primary key (site_id, jour, lettre)
  );

  create table tickets (
    id bigserial primary key,
    jeton uuid not null unique default gen_random_uuid(),
    site_id int not null references sites on delete cascade,
    demarche_id int not null references demarches on delete cascade,
    jour date not null,
    numero text not null,
    etapes int[] not null,
    etape int not null default 0,
    service_id int not null references services,
    statut text not null default 'attente'
      check (statut in ('attente', 'appele', 'en_cours', 'termine', 'absent', 'annule')),
    priorite text,
    avance_min int not null default 0,
    guichet_id int references guichets,
    agent_id int references utilisateurs on delete set null,
    appareil text,
    retours int not null default 0,
    cree_a timestamptz not null default now(),
    entre_a timestamptz not null default now(),
    appele_a timestamptz,
    annonce_a timestamptz,
    debut_a timestamptz,
    fin_a timestamptz,
    unique (site_id, jour, numero)
  );
  create index tickets_file on tickets (service_id, jour, statut);
  create index tickets_site on tickets (site_id, jour);
  create unique index un_ticket_par_agent on tickets (agent_id, jour) where statut in ('appele', 'en_cours');

  create table passages (
    id bigserial primary key,
    ticket_id bigint not null references tickets on delete cascade,
    service_id int not null references services on delete cascade,
    agent_id int references utilisateurs on delete set null,
    issue text not null,
    entre_a timestamptz not null,
    appele_a timestamptz,
    debut_a timestamptz,
    fin_a timestamptz not null default now()
  );
  create index passages_service on passages (service_id, fin_a desc);

  create table journal (
    id bigserial primary key,
    organisation_id int references organisations on delete cascade,
    auteur text not null,
    action text not null,
    fait_a timestamptz not null default now()
  );
  create index journal_org on journal (organisation_id, fait_a desc);
  `,
  // Deux organisations peuvent utiliser le même identifiant.
  `
  alter table utilisateurs drop constraint utilisateurs_identifiant_key;
  create unique index utilisateurs_identifiant on utilisateurs (coalesce(organisation_id, 0), lower(identifiant));
  `,
  `
  alter table tickets add column canal text not null default 'mobile' check (canal in ('mobile', 'borne', 'accueil'));
  alter table tickets add column approche boolean not null default false;

  create table parametres (cle text primary key, valeur jsonb not null);

  create table abonnements (
    ticket_id bigint not null references tickets on delete cascade,
    endpoint text not null,
    p256dh text not null,
    auth text not null,
    primary key (ticket_id, endpoint)
  );

  create table bornes (
    id serial primary key,
    site_id int not null references sites on delete cascade,
    nom text not null,
    code text unique,
    code_expire_a timestamptz,
    empreinte text unique,
    vu_a timestamptz
  );
  `,
  `
  -- 3 : satisfait, 2 : moyen, 1 : pas satisfait.
  alter table tickets add column avis smallint check (avis between 1 and 3);

  alter table passages add column guichet_id int references guichets on delete set null;
  update passages p set guichet_id = t.guichet_id from tickets t where t.id = p.ticket_id and p.issue in ('termine', 'absent');
  create index passages_ticket on passages (ticket_id);

  -- Créé par le compte public de démonstration : effacé à la remise à zéro.
  alter table organisations add column ephemere boolean not null default false;
  alter table types_etablissement add column ephemere boolean not null default false;
  `,
];

export async function migrer() {
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(424242)`;
    await tx`create table if not exists migrations (numero int primary key, fait_a timestamptz not null default now())`;
    const [{ n } = { n: 0 }] = await tx<{ n: number }[]>`select coalesce(max(numero), 0)::int as n from migrations`;
    for (let i = n; i < MIGRATIONS.length; i++) {
      await tx.unsafe(MIGRATIONS[i]!);
      await tx`insert into migrations (numero) values (${i + 1})`;
    }
  });
}
