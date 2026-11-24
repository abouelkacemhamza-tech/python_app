# Backend   Gestion des emplois du temps 

API FastAPI qui gère les comptes et les ressources pédagogiques, puis génère les emplois du
temps avec le package **`timetablegen`** (modèle d'apprentissage par renforcement entraîné +
heuristique greedy). Le résultat est relu depuis PostgreSQL et exposé au frontend ; la
validation publie le planning et produit des PDF protégés.

## Architecture

- **PostgreSQL** uniquement (l'ancien schéma MySQL n'est plus utilisé).
- **Base principale** (`emploi_db`) : `users` (comptes) et `time_tables` (métadonnées des PDF).
  Elle est gérée par Alembic.
- **Une base par utilisateur** (`emploi_u<id>`) : créée automatiquement à l'inscription avec
  `timetablegen.create_schema`: elle contient **exactement** les tables du package
  (`major`, `cohort`, `tp_group`, `teacher`, `room`, `room_type`, `module`, `module_teacher`,
  `activity`, `timetable_run`, `placement`, `placement_slot`, tables de référence et vues).
  Le package lisant *toutes* les lignes de ses 8 tables d'entrée, cette isolation par base
  garantit que chaque utilisateur ne génère qu'avec ses propres données. Le rôle PostgreSQL
  de l'application doit donc avoir le droit `CREATEDB`.
- **Génération** : `timetablegen.generate(engine, mode, include_data=True)` exécuté dans un
  thread de travail (`asyncio.to_thread`). Le modèle RL est préchargé au démarrage
  (`preload_model`). Modes : `best` (RL + greedy, garde le meilleur), `rl`, `greedy`.
- Les identifiants sont générés côté serveur selon les conventions du modèle :
  `MAJ001`, `MAJ001_Y1`, `MAJ001_Y1_G1`, `T0001`, `R0001`, `MAJ001_Y1_M01`.

## Technologies et prérequis

- Python ≥ 3.10 (vérifié avec Python 3.14, torch 2.15 CPU).
- PostgreSQL ≥ 14 accessible, avec un rôle ayant `LOGIN CREATEDB`.
- Les dépendances de `requirements.txt` + le wheel `timetablegen.whl`
  (torch, stable-baselines3, sb3-contrib, gymnasium, numpy, SQLAlchemy, psycopg2-binary).

## Installation locale

```bash
cd gestion-emplois-backend
python3 -m venv .venv            # ola : uv venv .venv
source .venv/bin/activate
pip install -r requirements.txt  # ola : uv pip install --python .venv/bin/python -r requirements.txt
bash scripts/inst.sh
cp .env.example .env
```

> `scripts/install_model_pkg.sh` copie `Model/timetablegen.whl` vers un nom de fichier versionné
> (exigé par pip) dans un dossier temporaire puis l'installe. Le dossier `Model` n'est jamais modifié.
> Pour économiser du disque, installez d'abord torch CPU :
> `pip install torch --index-url https://download.pytorch.org/whl/cpu`.

## Base de données

Créez le rôle et la base principale (une seule fois) :

```sql
CREATE ROLE usr_si LOGIN PASSWORD 'passw_3ix' CREATEDB;
CREATE DATABASE emploi_db OWNER usr_si;
```

## Configuration (`.env`)

| Variable                                                                                                         | Rôle                                                                                                        | Obligatoire      |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------- |
| `DATABASE_URL`                                                                                                   | URL PostgreSQL de la base principale, ex. `postgresql+psycopg2://emploi:change-me@localhost:5432/emploi_db` | Oui              |
| `SECRET_KEY`                                                                                                     | Clé de signature des jetons JWT                                                                             | Oui              |
| `ALGORITHM`                                                                                                      | Algorithme JWT ; défaut `HS256`                                                                             | Non              |
| `ACCESS_TOKEN_EXPIRE_MINUTES`                                                                                    | Durée du jeton ; défaut `2880`                                                                              | Non              |
| `DEBUG`                                                                                                          | Mode debug ; défaut `True`                                                                                  | Non              |
| `MAIL_USERNAME` / `MAIL_PASSWORD` / `MAIL_FROM` / `MAIL_PORT` / `MAIL_SERVER` / `MAIL_STARTTLS` / `MAIL_SSL_TLS` | SMTP pour la réinitialisation de mot de passe                                                               | Non au démarrage |

Il n'y a plus de clé Groq/Gemini : la génération est 100 % locale via `timetablegen`.

## Démarrage

```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- Swagger : <http://localhost:8000/docs>
- Le CORS autorise `http://localhost:3000` et `http://127.0.0.1:3000`.
- Au démarrage, le modèle RL est préchargé (~8 s) ; en cas d'échec, le mode `greedy` reste disponible.

## API

Toutes les routes applicatives sont préfixées par `/api` et nécessitent un jeton Bearer
(sauf `auth/login`, `auth/register`, `auth/reset-password`).

| Méthode | Route | Fonction |
|---|---|---|
| `POST` | `/api/auth/register` | Crée le compte **et sa base timetablegen** |
| `POST` | `/api/auth/login` | Connexion ; retourne `token` |
| `POST` | `/api/auth/change-password` | Changement de mot de passe |
| `POST` | `/api/auth/reset-password` | Envoi d'un mot de passe temporaire par e-mail |
| `GET/PUT/DELETE` | `/api/user` | Profil courant |
| `CRUD` | `/api/majors` | Filières (`id`, `name`) |
| `CRUD` | `/api/cohorts` | Années d'une filière (`major_id`, `academic_year`, `student_count`, `tp_group_count`) ; les groupes TP sont répartis équitablement et leur somme = effectif |
| `CRUD` | `/api/teachers` | Enseignants (`name`, `max_weekly_hours`) |
| `CRUD` | `/api/rooms` | Salles (`name`, `capacity`, `activity_types` ⊆ COURSE/TD/TP/COURSE_TD) |
| `CRUD` | `/api/modules` | Modules (`name`, `cohort_id`, `weekly_hours` ∈ 2/4/6, `two_hour_type` si 2h, `teachers` par type d'activité) |
| `GET` | `/api/generation/data` | Vue d'ensemble des données (diagnostic) |
| `POST` | `/api/generation/generate?mode=best\|rl\|greedy` | Génère via le package ; retourne `GenerationResult` (+ `data` si valide) ; le run est sauvegardé |
| `POST` | `/api/generation/seed-demo?profile=tiny\|small\|medium\|large` | Remplit les tables **vides** avec l'université synthétique du package |
| `GET` | `/api/generation/runs` | Historique des runs |
| `GET` | `/api/generation/runs/{id}` | Détail + JSON complet du planning (placements avec noms) |
| `POST` | `/api/generation/runs/{id}/validate` | Publie le run + génère un PDF par cohorte |
| `DELETE` | `/api/generation/runs/{id}` | Supprime le run (cascade placements) et ses PDF |
| `GET` | `/api/time-tables` | Liste des PDF de l'utilisateur |
| `GET` | `/api/time-tables/{id}/download` | Téléchargement protégé (propriétaire uniquement) |
| `DELETE` | `/api/time-tables/{id}` | Supprime un PDF |

Erreurs de génération : `422` avec `{message, errors|issues}` pour données invalides/infaisables
(listes détaillées du package), `400` mode inconnu, `503` base injoignable.
