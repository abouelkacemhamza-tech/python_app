# Frontend — Gestion des emplois du temps

Interface web React/TypeScript pour l’authentification, la gestion des ressources, la génération d’emplois du temps, leur validation et l’accès aux PDF.

Le backend et ses instructions d’installation sont documentés dans [`gestion-emplois-backend/README.md`](../gestion-emplois-backend/README.md).

## Technologies

- React 19 et TypeScript 5.9
- Vite 7
- React Router
- Axios
- Tailwind CSS et composants Radix UI

Les versions minimales de Node.js officiellement prises en charge ne sont pas déclarées. Les vérifications locales récentes ont utilisé Node.js 24.18.1 et npm 11.16.0.

## Installation et démarrage

Depuis la racine du dépôt, dans PowerShell :

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Le serveur Vite est configuré sur le port `3000`. Ouvrez <http://localhost:3000>.

Le backend doit être démarré séparément sur le port `8000`. Son CORS autorise actuellement l’origine exacte `http://localhost:3000`; utilisez `localhost`, et non `127.0.0.1`, pour éviter une origine différente.

## Configuration de l’API

Par défaut, Axios utilise `http://localhost:8000/api`. Pour utiliser une autre URL, créez `frontend/.env.local` :

```dotenv
VITE_API_URL=http://localhost:8000/api
```

Ne mettez pas de secret serveur ni de clé Groq dans une variable `VITE_*` : les variables Vite sont exposées au navigateur. Les clés et identifiants backend doivent rester dans `gestion-emplois-backend/.env`.

## Parcours principaux

1. Créez un compte puis connectez-vous. Le frontend conserve le jeton retourné par l’API et l’ajoute aux requêtes protégées.
2. Créez les filières, professeurs, salles et cours.
3. Associez les cours à une filière et à un semestre. Le formulaire de cours ne saisit pas le semestre ; la mise à jour API observée est `PUT /api/courses/{course_id}` avec `field_ids` et `semester`.
4. Depuis le tableau de bord, lancez la génération. Le frontend appelle `POST /api/generation/generate?semester_group=1` ou `=2`.
5. Examinez l’aperçu puis utilisez **Validate** pour sauvegarder les séances et demander la création du PDF.
6. Consultez les emplois du temps sauvegardés ; **View** ouvre le PDF protégé du backend.

Groupes de semestres utilisés par le backend :

- `semester_group=1` : S1, S3 et S5 ;
- `semester_group=2` : S2 et S4.

La génération seule retourne des données et ne les sauvegarde pas. La validation depuis l’application déclenche la sauvegarde via l’API.

## Scripts disponibles

Depuis `frontend/` :

```powershell
npm run dev
npm run lint
npm run build
npm run preview
```

- `dev` : serveur de développement sur le port 3000.
- `lint` : ESLint.
- `build` : vérification TypeScript puis build Vite dans `dist/`.
- `preview` : prévisualisation locale du build.

Aucun script de test frontend n’est défini dans `package.json`.

## Vérifications observées

- `npm run build` a réussi après les corrections d’affichage PDF. Un avertissement non bloquant signale un bundle supérieur à 500 kB.
- `npm run lint` a terminé avec zéro erreur et un avertissement TanStack Table lors d’une vérification antérieure. Il n’a pas été relancé après le dernier changement au bouton **View**.
- Une capture récente montre un emploi du temps exporté avec cinq matières et les jours de semaine.

## Dépannage connu

- **Erreur réseau ou CORS** : vérifiez que le backend répond sur `http://localhost:8000` et ouvrez le frontend via `http://localhost:3000`.
- **404 d’API** : les routes d’API sont sous `/api`, par exemple `http://localhost:8000/api/generation/data?semester_group=1`. `/docs` est uniquement l’interface Swagger.
- **Génération sans cours** : vérifiez les associations cours-filière-semestre pour le groupe demandé. Le groupe 1 nécessite des cours S1/S3/S5 ; le groupe 2 des cours S2/S4.
- **Page d’export ouverte sans données** : l’export frontend possède encore des données de démonstration de secours. Ouvrez un aperçu généré ou utilisez **View** sur un emploi du temps sauvegardé.

## Limites connues

- Aucun test frontend automatisé n’est configuré.
- Le générateur utilise des créneaux fixes de 1 h 45 et des contraintes universitaires ; il ne reproduit pas directement le planning scolaire source fourni pendant les essais.
- Les règles de contribution et la version minimale officiellement supportée de Node.js sont **À compléter**.
