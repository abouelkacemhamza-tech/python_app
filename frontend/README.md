# Frontend   Gestion des emplois du temps

Interface web React/TypeScript pour l'authentification, la gestion des ressources pédagogiques
au format du modèle RL, la génération d'emplois du temps via le package `timetablegen`, leur
visualisation (grille hebdomadaire) et l'accès aux PDF.


## Technologies

- React 19 et TypeScript 5.9
- Vite 7 (port 3000)
- React Router, Axios
- Tailwind CSS et composants Radix UI / shadcn

## Installation et démarrage

```bash
cd frontend
npm ci
npm run dev
```

## Structure des données 

Les pages de gestion reflètent exactement les 8 tables d'entrée du package :

| Page | Table(s) | Champs |
|---|---|---|
| **Majors** | `major` | nom (id auto `MAJ001`) |
| **Cohorts** | `cohort`, `tp_group` | filière, année, effectif, nombre de groupes TP (répartition équitable, somme = effectif) |
| **Teachers** | `teacher` | nom, max d'heures/semaine |
| **Modules** | `module`, `module_teacher` | nom, cohorte, 2/4/6 h, type si 2 h (Cours/TD/TP), enseignants autorisés par type d'activité |
| **Rooms** | `room`, `room_type` | nom, capacité, types d'activités accueillis (Cours, TD, TP, Cours+TD) |

Règles du modèle rappelées dans l'interface : 2 h ⇒ un type COURSE/TD/TP ; 4 h ⇒ bloc
Cours+TD ; 6 h ⇒ bloc Cours+TD + TP par groupe ; au moins un enseignant par type requis.

## Scripts disponibles

```bash
npm run dev      
npm run lint    
npm run build    
```

