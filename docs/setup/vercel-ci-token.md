# Jetons Vercel pour les vérifications automatiques

CavePro a deux applications, chacune dans son propre projet Vercel : l'application des restaurants (**web**) et
l'administration CavePro (**backoffice**). Quand une pull request modifie la base de données, une vérification
automatique crée une copie de la base pour cette PR, puis indique aux deux aperçus Vercel de l'utiliser. Pour parler
à Vercel, elle a besoin de ces réglages dans GitHub :

| Nom | Type | Contenu |
| --- | --- | --- |
| `VERCEL_ORG_ID` | Variable (pas secrète) | L'identifiant de l'équipe Vercel, `team_…` |
| `VERCEL_WEB_PROJECT_ID` | Variable (pas secrète) | L'identifiant du projet web, `prj_…` |
| `VERCEL_BACKOFFICE_PROJECT_ID` | Variable (pas secrète) | L'identifiant du projet backoffice, `prj_…` |
| `VERCEL_WEB_TOKEN` | Secret | Un jeton Vercel **limité au projet web**, avec une date d'expiration |
| `VERCEL_BACKOFFICE_TOKEN` | Secret | Un jeton Vercel **limité au projet backoffice**, avec une date d'expiration |

Les tests de bout en bout utilisent aussi `VERCEL_WEB_BYPASS_SECRET` et `VERCEL_BACKOFFICE_BYPASS_SECRET` : voir
[plus bas](#secret-de-contournement-pour-les-tests).

## Bon à savoir

- **Un jeton par application.** Chaque jeton ne peut agir que sur son propre projet : celui du web ne peut rien
  faire sur l'administration, et inversement. Il peut en revanche tout modifier dans son projet, y compris ses
  variables : il ne va que dans le secret GitHub.
- **Ils expirent au bout d'un an** (durée réglable). Créez-les le même jour, notez la date que donne la commande et
  prévoyez un rappel deux semaines avant.
- **Les jetons sont personnels** : ils agissent au nom de la personne qui les a créés. Si elle quitte l'équipe
  Vercel, ils cessent de fonctionner ; quelqu'un d'autre doit en créer de nouveaux.
- **Ne collez jamais un jeton** dans une conversation, un ticket ou un fichier. Le script ci-dessous l'envoie
  directement de Vercel à GitHub, sans l'afficher ni l'écrire nulle part.

## Créer ou renouveler les jetons

Depuis Claude Code, tapez `/refresh-vercel-token` : Claude fait les étapes ci-dessous et vérifie le résultat.
Sinon, à la main, dans le dossier du projet :

1. Récupérez les identifiants :
   - **équipe** : Vercel → l'équipe → **Settings** → **General** → **Team ID** (`team_…`) ;
   - **chaque projet** : Vercel → le projet → **Settings** → **General** → **Project ID** (`prj_…`).
2. Connectez-vous une fois si ce n'est pas déjà fait : `vercel login` et `gh auth login`.
3. Lancez la commande une fois par application :

   ```sh
   node scripts/vercel-ci-token.mjs --app web --team team_… --project prj_…
   node scripts/vercel-ci-token.mjs --app backoffice --team team_… --project prj_…
   ```

   Chaque commande crée un jeton nommé `github-ci-web` ou `github-ci-backoffice`, limité à ce projet et valable
   un an (`--days 90` pour une durée plus courte). Elle le range dans `VERCEL_WEB_TOKEN` ou
   `VERCEL_BACKOFFICE_TOKEN`, règle les variables, puis affiche la date d'expiration, jamais le jeton.
4. Vérifiez : `gh secret list -R MaCavePro/cavepro` doit montrer les deux secrets mis à jour à l'instant.
5. Supprimez les anciens jetons, s'il y en a : `vercel tokens list`, puis `vercel tokens revoke <id>` pour chaque
   ancien `github-ci-web`, `github-ci-backoffice` ou `github-ci`. Ce qui les utilise encore cesse aussitôt de
   fonctionner. L'ancien secret `VERCEL_TOKEN` ne sert plus : supprimez-le aussi
   (`gh secret delete VERCEL_TOKEN -R MaCavePro/cavepro`).

Sans terminal : Vercel → avatar → **Account Settings** → **Tokens** → **Create**, une fois par projet. Choisissez
l'équipe et le projet, puis une date d'expiration. Collez chaque jeton dans GitHub (**Settings** → **Secrets and
variables** → **Actions**) sous le nom ci-dessus, et réglez les variables au même endroit, onglet **Variables**.

## Quand les renouveler

- Avant leur date d'expiration.
- La vérification « Web » ou « Backoffice », job « Point the preview at the PR's database », échoue à l'étape
  **Point the Vercel preview at this branch** avec `403`, `invalid token`, `expired` ou `Not authorized`. Le nom de
  la vérification dit quel projet est concerné.
- Leur créateur quitte l'équipe Vercel, ou un projet est recréé (nouvel identifiant `prj_…` : renouvelez le jeton
  de ce projet, qui met aussi la variable à jour).
- Un jeton a pu être vu par quelqu'un d'autre : renouvelez-le et révoquez l'ancien immédiatement.

## Secret de contournement pour les tests

Les aperçus Vercel ne s'ouvrent qu'aux membres de l'équipe Vercel connectés. Pour que les tests de bout en bout
puissent les ouvrir, chaque projet Vercel fournit son propre secret de contournement. Il en faut donc deux :

| Projet Vercel | Secret GitHub |
| --- | --- |
| `cavepro-web` | `VERCEL_WEB_BYPASS_SECRET` |
| `cavepro-admin` | `VERCEL_BACKOFFICE_BYPASS_SECRET` |

Pour chacun :

1. Vercel → le projet → **Settings** → **Deployment Protection** → **Protection Bypass for Automation** → créer le
   secret.
2. Copiez-le directement dans GitHub, **Settings** → **Secrets and variables** → **Actions**, sous le nom du
   tableau, ou avec `gh secret set VERCEL_WEB_BYPASS_SECRET -R MaCavePro/cavepro` (collez-le quand la commande le
   demande ; même chose avec `VERCEL_BACKOFFICE_BYPASS_SECRET`).

Sans lui, la vérification « E2E on preview » de l'application échoue tout de suite à l'étape **Settings**, avec le
nom du secret manquant. L'ancien secret unique `VERCEL_AUTOMATION_BYPASS_SECRET` ne sert plus.

Les tests de l'administration ne démarrent que si son projet Vercel signale ses déploiements à GitHub (déploiements
« Preview – cavepro-admin » dans l'onglet **Deployments** du dépôt). S'il n'y en a aucun, vérifiez dans Vercel →
`cavepro-admin` → **Settings** → **Git** que les événements de déploiement vers GitHub sont activés.

Il n'expire pas. Renouvelez-le seulement s'il a pu être vu : Vercel permet de le régénérer au même endroit.
