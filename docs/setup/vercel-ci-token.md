# Jeton Vercel pour les vérifications automatiques

Quand une pull request modifie la base de données, une vérification automatique crée une copie de la base pour
cette PR, puis indique à l'aperçu Vercel de l'application web de l'utiliser. Pour parler à Vercel, elle a besoin de
trois réglages dans GitHub :

| Nom | Type | Contenu |
| --- | --- | --- |
| `VERCEL_TOKEN` | Secret | Un jeton Vercel **limité au projet de l'application web**, avec une date d'expiration |
| `VERCEL_ORG_ID` | Variable (pas secrète) | L'identifiant de l'équipe Vercel, `team_…` |
| `VERCEL_WEB_PROJECT_ID` | Variable (pas secrète) | L'identifiant du projet de l'application web, `prj_…` |

Les tests de bout en bout utilisent aussi un quatrième réglage, `VERCEL_AUTOMATION_BYPASS_SECRET` : voir
[plus bas](#secret-de-contournement-pour-les-tests).

## Bon à savoir

- **Le jeton est limité au projet web.** Il ne peut rien faire sur l'administration ni sur les autres projets de
  l'équipe, mais peut tout modifier dans le projet web, y compris ses variables : il ne va que dans le secret GitHub.
- **Il expire au bout d'un an** (durée réglable). Notez la date que donne la commande et prévoyez un rappel deux
  semaines avant.
- **Le jeton est personnel** : il agit au nom de la personne qui l'a créé. Si elle quitte l'équipe Vercel, il cesse de
  fonctionner ; quelqu'un d'autre doit en créer un nouveau.
- **Ne collez jamais le jeton** dans une conversation, un ticket ou un fichier. Le script ci-dessous l'envoie
  directement de Vercel à GitHub, sans l'afficher ni l'écrire nulle part.

## Créer ou renouveler le jeton

Depuis Claude Code, tapez `/refresh-vercel-token` : Claude fait les étapes ci-dessous et vérifie le résultat.
Sinon, à la main, dans le dossier du projet :

1. Récupérez les deux identifiants :
   - **équipe** : Vercel → l'équipe → **Settings** → **General** → **Team ID** (`team_…`) ;
   - **projet web** : Vercel → le projet de l'application web → **Settings** → **General** → **Project ID** (`prj_…`).
2. Connectez-vous une fois si ce n'est pas déjà fait : `vercel login` et `gh auth login`.
3. Lancez :

   ```sh
   node scripts/vercel-ci-token.mjs --team team_… --project prj_…
   ```

   Le script crée un jeton nommé `github-ci`, limité au projet web et valable un an (`--days 90` pour une durée plus
   courte). Il le range dans le secret `VERCEL_TOKEN`, règle les deux variables, puis affiche la date d'expiration,
   jamais le jeton.
4. Vérifiez : `gh secret list -R MaCavePro/cavepro` doit montrer `VERCEL_TOKEN` mis à jour à l'instant.
5. Supprimez l'ancien jeton, s'il y en a un : `vercel tokens list`, puis `vercel tokens revoke <id>` pour le plus
   ancien nommé `github-ci`. Ce qui l'utilise encore cesse aussitôt de fonctionner.

Sans terminal : Vercel → avatar → **Account Settings** → **Tokens** → **Create**. Choisissez l'équipe et le projet
web, puis une date d'expiration. Collez ensuite le jeton dans GitHub (**Settings** → **Secrets and variables** →
**Actions** → `VERCEL_TOKEN`), et réglez les deux variables au même endroit, onglet **Variables**.

## Quand le renouveler

- Avant sa date d'expiration.
- La vérification « Branch, migrate, seed, isolation tests » échoue à l'étape **Point the Vercel preview at this
  branch** avec `403`, `invalid token`, `expired` ou `Not authorized`.
- Son créateur quitte l'équipe Vercel, ou le projet web est recréé (nouvel identifiant `prj_…`).
- Le jeton a pu être vu par quelqu'un d'autre : renouvelez-le et révoquez l'ancien immédiatement.

## Secret de contournement pour les tests

Les aperçus Vercel sont protégés par mot de passe. Pour que les tests de bout en bout puissent les ouvrir, Vercel
fournit un secret de contournement :

1. Vercel → projet web → **Settings** → **Deployment Protection** → **Protection Bypass for Automation** → créer le
   secret.
2. Copiez-le directement dans GitHub, **Settings** → **Secrets and variables** → **Actions** →
   `VERCEL_AUTOMATION_BYPASS_SECRET`, ou avec `gh secret set VERCEL_AUTOMATION_BYPASS_SECRET -R MaCavePro/cavepro`
   (collez-le quand la commande le demande).

Il n'expire pas. Renouvelez-le seulement s'il a pu être vu : Vercel permet de le régénérer au même endroit.
