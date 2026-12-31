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
  // Réglages à trois niveaux : type (base), organisation, site. Seuls les écarts sont enregistrés.
  `
  create function pg_temp.aplatir(r jsonb) returns jsonb language sql as $f$
    select jsonb_strip_nulls(jsonb_build_object(
      'mot.usager', r#>'{vocabulaire,usager}', 'mot.usagers', r#>'{vocabulaire,usagers}', 'mot.guichet', r#>'{vocabulaire,guichet}',
      'apparence.couleur', lower(r#>>'{apparence,couleur}'), 'priorites', r->'priorites',
      'absence.delai', r#>'{fonctionnement,delaiAbsent}', 'absence.retour', r#>'{fonctionnement,delaiRetour}',
      'ticket.horsHoraires', r#>'{fonctionnement,horsHoraires}', 'avis.actif', r#>'{fonctionnement,avis}',
      'accueil.important', r#>'{messages,accueil}', 'ecran.annonce', r#>'{messages,annonce}',
      'ecran.messages', case when coalesce(r#>>'{messages,ecran}', '') = '' then '[]'::jsonb else jsonb_build_array(r#>'{messages,ecran}') end))
  $f$;
  update types_etablissement set modele = jsonb_set(modele, '{reglages}', pg_temp.aplatir(modele->'reglages'));
  alter table organisations add column base jsonb not null default '{}', add column image text, add column image_v text;
  update organisations o set base = t.modele->'reglages' from types_etablissement t where t.nom = o.type_nom;
  update organisations o set reglages = coalesce((
    select jsonb_object_agg(e.key, e.value) from jsonb_each(pg_temp.aplatir(o.reglages)) e where e.value is distinct from o.base->e.key), '{}');
  alter table sites add column reglages jsonb not null default '{}';

  alter table demarches add column rang int not null default 0, add column icone text not null default '', add column prix text not null default '',
    add column horaires jsonb, add column champs jsonb not null default '[]', add column borne boolean not null default true;
  update demarches set rang = id;
  alter table guichets add column rang int not null default 0;
  update guichets g set rang = x.n from (select id, row_number() over (partition by site_id order by nom) as n from guichets) x where x.id = g.id;

  create table langues (
    id serial primary key,
    organisation_id int not null references organisations on delete cascade,
    nom text not null,
    code text not null default '',
    actif boolean not null default false,
    textes jsonb not null default '{}',
    unique (organisation_id, nom)
  );

  -- Informations demandées à l'usager : effacées à la clôture du ticket.
  alter table tickets add column infos jsonb, add column langue_id int references langues on delete set null,
    add column avis_sur smallint, add column avis_texte text, add column commentaire text;
  alter table tickets drop constraint tickets_avis_check;
  alter table tickets add constraint tickets_avis_check check (avis between 1 and 5 and avis <= avis_sur) not valid;
  update tickets set avis_sur = 3, avis_texte = (array['Pas satisfait', 'Moyen', 'Satisfait'])[avis] where avis is not null;
  alter table tickets validate constraint tickets_avis_check;

  -- Aperçu d'un réglage avant de l'enregistrer.
  create table brouillons (
    utilisateur_id int primary key references utilisateurs on delete cascade,
    cible text not null,
    valeurs jsonb not null
  );

  create function fuseau() returns text language sql stable as $f$
    select coalesce((select valeur->>'fuseau' from parametres where cle = 'plateforme'), 'Africa/Abidjan') $f$;
  create function jour_local() returns date language sql stable as $f$ select (now() at time zone fuseau())::date $f$;
  `,
  // Rendez-vous. Ni nom ni téléphone : un code court suffit.
  `
  alter table demarches add column rdv boolean not null default true;
  -- Personnes sur rendez-vous par créneau. Vide : calculé d'après les agents et la durée du service.
  alter table services add column rdv_places int check (rdv_places between 0 and 500);
  -- Jours et heures ouverts aux rendez-vous. Vide : les horaires du site.
  alter table sites add column rdv_horaires jsonb;
  -- Heure du rendez-vous, si la personne est arrivée à temps.
  alter table tickets add column rdv_a timestamptz;

  create table rendezvous (
    id bigserial primary key,
    jeton uuid not null unique default gen_random_uuid(),
    site_id int not null references sites on delete cascade,
    demarche_id int not null references demarches on delete cascade,
    code text not null,
    jour date not null,
    heure text not null,
    prevu_a timestamptz not null,
    statut text not null default 'pris' check (statut in ('pris', 'arrive', 'annule')),
    tard boolean not null default false,
    canal text not null default 'mobile' check (canal in ('mobile', 'accueil')),
    priorite text,
    appareil text,
    langue_id int references langues on delete set null,
    ticket_id bigint references tickets on delete set null,
    rappel1 boolean not null default false,
    rappel2 boolean not null default false,
    cree_a timestamptz not null default now()
  );
  create index rendezvous_site on rendezvous (site_id, jour);
  create index rendezvous_ticket on rendezvous (ticket_id);
  create index rendezvous_appareil on rendezvous (appareil) where statut = 'pris';
  create index rendezvous_prevus on rendezvous (prevu_a) where statut = 'pris';

  create table abonnements_rdv (
    rendezvous_id bigint not null references rendezvous on delete cascade,
    endpoint text not null,
    p256dh text not null,
    auth text not null,
    primary key (rendezvous_id, endpoint)
  );

  -- Place dans la file. Une priorité avance l'heure d'arrivée. Un rendez-vous arrivé attend son heure,
  -- puis passe juste devant la première personne du site venue sans rendez-vous ni priorité.
  create function ordre_file(t tickets) returns timestamptz language sql stable as $f$
    select case
      when t.rdv_a is null then t.entre_a - make_interval(mins => t.avance_min)
      when t.rdv_a > now() then t.rdv_a - make_interval(mins => t.avance_min)
      else least(t.rdv_a - make_interval(mins => t.avance_min), (
        select min(x.entre_a) - interval '1 second' from tickets x
        where x.site_id = t.site_id and x.jour = t.jour and x.statut = 'attente' and x.rdv_a is null and x.avance_min = 0))
    end $f$;
  `,
];

export async function migrer(jusqua = MIGRATIONS.length) {
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(424242)`;
    await tx`create table if not exists migrations (numero int primary key, fait_a timestamptz not null default now())`;
    const [{ n } = { n: 0 }] = await tx<{ n: number }[]>`select coalesce(max(numero), 0)::int as n from migrations`;
    for (let i = n; i < jusqua; i++) {
      await tx.unsafe(MIGRATIONS[i]!);
      await tx`insert into migrations (numero) values (${i + 1})`;
    }
  });
}
