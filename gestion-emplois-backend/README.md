# Backend — Gestion des emplois du temps

API FastAPI qui gère les comptes et les ressources pédagogiques, prépare les données de génération, appelle Groq, sauvegarde les séances et crée des PDF protégés.

Le guide du frontend est dans [`frontend/README.md`](../frontend/README.md).

## Technologies et prérequis

- Python ; version minimale officiellement prise en charge : **À compléter**. Le code utilise des annotations compatibles avec Python 3.10+ ; l’environnement local vérifié récemment était Python 3.14.7.
- MySQL ou MariaDB accessible.
- Une clé Groq valide pour la génération.
- Les dépendances Python listées dans `requirements.txt`.

Technologies principales : FastAPI, Pydantic 2, SQLAlchemy 2, Alembic, PyMySQL, Groq et ReportLab. Le dépôt contient aussi un service Gemini et `google-generativeai`, mais la route de génération active appelle Groq.

## Installation locale

Depuis la racine du dépôt, dans PowerShell :

```powershell
Set-Location .\gestion-emplois-backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Configurez ensuite `.env` comme indiqué ci-dessous. Ne publiez jamais ce fichier.

## Base de données et migrations

La configuration d’exemple cible une base `emploi_db` locale sur le port MySQL standard `3306`. Créez la base si nécessaire :

```sql
CREATE DATABASE emploi_db CHARACTER SET utf8mb4;
```

Puis, depuis `gestion-emplois-backend/`, appliquez les migrations :

```powershell
alembic upgrade head
```

Alembic lit `DATABASE_URL` depuis `.env` via `alembic/env.py`. Les migrations présentes sont dans `alembic/versions/`.

Les migrations créent la table `types`, mais ne la peuplent pas. Vérifiez d’abord son contenu :

```sql
SELECT id, name FROM types;
```

Si la table est vide, le jeu de types utilisé par le générateur est :

```sql
INSERT INTO types (id, name)
VALUES (1, 'Cours'), (2, 'TD'), (3, 'TP');
```

N’exécutez pas cet `INSERT` si les lignes existent déjà.

## Configuration

Les paramètres sont définis dans `app/core/config.py` et l’exemple est `gestion-emplois-backend/.env.example`.

| Variable | Rôle | Obligatoire |
|---|---|---|
| `DATABASE_URL` | URL SQLAlchemy. Exemple : `mysql+pymysql://username:password@localhost:3306/emploi_db` | Oui |
| `SECRET_KEY` | Clé privée de signature des jetons | Oui |
| `GROQ_API_KEY` | Clé d’accès au service Groq | Oui |
| `DEBUG` | Mode debug ; défaut du code : `True` | Non |
| `ALGORITHM` | Algorithme JWT ; défaut : `HS256` | Non |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Durée du jeton ; défaut du code : `2880` minutes | Non |
| `MAIL_USERNAME` | Compte SMTP | Non au démarrage ; requis pour envoyer des e-mails |
| `MAIL_PASSWORD` | Mot de passe SMTP | Non au démarrage ; requis pour envoyer des e-mails |
| `MAIL_FROM` | Adresse expéditrice | Non au démarrage ; requis pour envoyer des e-mails |
| `MAIL_PORT` | Port SMTP ; défaut : `587` | Non |
| `MAIL_SERVER` | Serveur SMTP ; défaut : `smtp.gmail.com` | Non |
| `MAIL_STARTTLS` | Active STARTTLS ; défaut : `True` | Non |
| `MAIL_SSL_TLS` | Active SSL/TLS ; défaut : `False` | Non |

Exemple sans secret réel :

```dotenv
DATABASE_URL=mysql+pymysql://username:password@localhost:3306/emploi_db
SECRET_KEY=replace-with-a-long-random-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
DEBUG=True
GROQ_API_KEY=your-groq-api-key
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_FROM=
MAIL_PORT=587
MAIL_SERVER=smtp.gmail.com
MAIL_STARTTLS=True
MAIL_SSL_TLS=False
```

La valeur `60` ci-dessus est celle de l’exemple de configuration ; si la variable est absente, le code utilise `2880`. Les paramètres SMTP sont optionnels pour démarrer, mais la route de réinitialisation du mot de passe dépend de l’envoi d’e-mails. Le fichier `.env.example` actuel contient `DEBUG` deux fois ; n’en conservez qu’une seule valeur dans votre `.env`.

## Démarrage

Depuis `gestion-emplois-backend/`, après activation de l’environnement virtuel et configuration de la base :

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- Swagger : <http://localhost:8000/docs>
- OpenAPI : <http://localhost:8000/openapi.json>

Le CORS est actuellement configuré pour `http://localhost:3000`. Un frontend ouvert via `http://127.0.0.1:3000` a une origine différente.

## API et parcours

Toutes les routes applicatives sont préfixées par `/api`. Consultez Swagger pour les schémas complets.

| Méthode | Route | Fonction |
|---|---|---|
| `POST` | `/api/auth/register` | Création de compte |
| `POST` | `/api/auth/login` | Connexion ; retourne `token` |
| `GET` | `/api/generation/data?semester_group=1` | Données du groupe S1/S3/S5 |
| `GET` | `/api/generation/data?semester_group=2` | Données du groupe S2/S4 |
| `POST` | `/api/generation/generate?semester_group=1` | Génération pour le groupe 1 |
| `POST` | `/api/generation/generate?semester_group=2` | Génération pour le groupe 2 |
| `PUT` | `/api/courses/{course_id}` | Mise à jour du cours et de ses associations |
| `POST` | `/api/seances/bulk` | Sauvegarde des séances et génération des PDF |
| `GET` | `/api/time-tables` | Liste des PDF enregistrés pour l’utilisateur |
| `GET` | `/api/time-tables/{id}/download` | Téléchargement protégé du PDF |

Les routes de données nécessitent un jeton Bearer. La connexion renvoie un jeton dans le champ `token`.

La génération filtre les cours selon leurs associations cours-filière-semestre. Pour le groupe 1, associez les cours à `S1`, `S3` ou `S5`; pour le groupe 2, à `S2` ou `S4`. Le schéma de cours accepte notamment `field_ids` et `semester` lors d’une mise à jour.

La route de génération retourne un aperçu en JSON ; elle ne sauvegarde pas. La sauvegarde en lot attend des données de séances et un `display_timetable`. Dans l’application, le bouton **Validate** envoie ces données et déclenche la génération du PDF. Les fichiers sont stockés sous `app/static/timetables/`, puis servis par la route protégée de téléchargement, qui vérifie le propriétaire.

## Dépendances entre composants

1. Le frontend envoie les requêtes à l’API avec le jeton Bearer.
2. Le backend récupère les ressources appartenant à l’utilisateur et filtre les cours selon le groupe de semestres.
3. Le service Groq reçoit ces données et retourne un JSON de séances.
4. Le backend transforme les identifiants en noms pour l’aperçu.
5. Après validation, les séances et les métadonnées sont sauvegardées et un PDF est produit avec ReportLab.

Le prompt actuel demande quatre créneaux par jour (`08:30–10:15`, `10:30–12:15`, `14:30–16:15`, `16:30–18:15`) et 2 h de Cours, 2 h de TD et 2 h de TP pour chaque cours. Ces règles ne reproduisent pas directement le planning scolaire à périodes de 55/60 minutes fourni lors des essais.

## Vérifications et tests

Commandes disponibles pour vérifier la syntaxe Python :

```powershell
python -m compileall -q app
```

Le dépôt contient `test_pdf_gen.py`, un script manuel de génération PDF. Aucune suite pytest n’a été recensée et le résultat d’exécution récent de ce script n’est pas confirmé.

Résultats de développement rapportés :

- `python -m compileall -q app` a réussi.
- `/docs` et `/openapi.json` ont répondu HTTP 200 lors des vérifications précédentes.
- Un parcours antérieur a testé inscription, connexion, génération, sauvegarde et PDF. Le téléchargement a répondu 200 pour le propriétaire et 403 pour un autre utilisateur ; l’accès direct non protégé a été refusé.
- Après préparation d’un jeu de cinq cours S1, la génération a retourné 15 séances et une capture a montré le PDF. Ces essais sont manuels et ne constituent pas une suite de régression automatisée.

## Dépannage connu

- **Port 8000 indisponible / `WinError 10013`** : un autre processus écoutait déjà sur ce port lors d’un essai. Vérifiez si un serveur Uvicorn existe avant d’en démarrer un second.
- **Génération `502`** : examinez la réponse de l’API et `GET /api/generation/data?semester_group=...`. Des listes `courses` ou `course_fields` vides indiquent généralement que les cours ne sont pas associés à la filière et au semestre recherchés. Une erreur Groq ou une réponse sans séance peut aussi produire un 502.
- **`404 Not Found`** : les URL d’API commencent par `/api`, par exemple `http://localhost:8000/api/generation/data?semester_group=1`. `/docs` est l’interface Swagger ; ne l’ajoutez pas au chemin API.
- **Erreur CORS depuis le frontend** : utilisez `http://localhost:3000`, origine autorisée actuellement.
- **PDF absent** : vérifiez que la sauvegarde a réussi et que le fichier existe dans `app/static/timetables/`. Le téléchargement doit passer par `/api/time-tables/{id}/download` avec le jeton de son propriétaire.

## État et limites connues

- Le flux S1 a été vérifié avec cinq cours associés à une filière ; aucune donnée S2/S4 n’était présente dans ce jeu de démonstration.
- La sortie Groq est pilotée par prompt ; aucune validation déterministe complète des conflits et règles métier avant sauvegarde n’a été confirmée.
- Les exceptions Groq sont ramenées à un message général dans certains cas, ce qui limite le diagnostic d’un échec fournisseur.
- Les fichiers PDF sont stockés sur le système de fichiers local. Une stratégie de sauvegarde, de rétention et de stockage de production n’est pas documentée.
- Aucune procédure de déploiement en production ni suite backend automatisée n’a été recensée.
- Licence, règles de contribution, mainteneurs et version Python minimale officielle : **À compléter**.
