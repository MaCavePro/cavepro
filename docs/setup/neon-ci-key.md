# Clé Neon pour les vérifications automatiques

Cinq vérifications automatiques de GitHub créent et suppriment des copies de la base de données sur Neon :

- **Branch, migrate, seed, isolation tests** (`.github/workflows/ci.yml`) crée une copie `pr-<numéro>` pour chaque
  pull request qui touche à la base, y applique les migrations et les données de démonstration, puis lance les
  tests d'isolement entre restaurants ;
- **Shared preview database** (même fichier) tient à jour, à chaque fusion qui touche à la base, la copie partagée
  `preview` qu'utilisent les aperçus des autres pull requests ;
- **Web** et **Backoffice** (`.github/workflows/web.yml`, `backoffice.yml`) lisent l'adresse de la copie
  `pr-<numéro>` pour que les aperçus de la pull request l'utilisent ;
- **pr-closed** (`.github/workflows/pr-closed.yml`) supprime la copie `pr-<numéro>` quand la pull request est fermée ;
- **agent-branch** (`.github/workflows/agent-branch.yml`) recrée chaque nuit la copie anonymisée `agent-nightly`, la
  seule que les assistants IA peuvent lire.

Elles ont besoin de deux réglages dans GitHub :

| Nom | Type | Contenu |
| --- | --- | --- |
| `NEON_PROJECT_ID` | Variable (pas secrète) | L'identifiant du projet Neon, par exemple `aged-sunset-66155734` |
| `NEON_API_KEY` | Secret | Une clé d'accès Neon **limitée à ce projet** |

## Bon à savoir

- **Utilisez une clé limitée au projet** (« project-scoped »). Elle ne voit aucun autre projet et ne peut ni créer de
  projet ni créer d'autres clés. Elle peut en revanche modifier et supprimer tout ce qui se trouve **dans** le projet,
  y compris la base principale : elle ne va que dans le secret GitHub.
- **Il faut être administrateur de l'organisation Neon** qui possède le projet pour créer ce type de clé.
- **La clé appartient à l'organisation**, pas à une personne : elle continue de fonctionner si son créateur quitte
  l'équipe.
- **Elle cesse de fonctionner si le projet change d'organisation.** Après un transfert, créez-en une nouvelle.
- **Ne collez jamais la clé** dans une conversation, un ticket ou un fichier. La commande ci-dessous l'envoie
  directement de Neon à GitHub, sans qu'elle s'affiche.

> Aujourd'hui, le projet `macavepro-dev` est dans le compte Neon personnel de Bastien. Il doit passer dans une
> organisation MaCavePro avant d'y mettre des données réelles ; il faudra alors refaire cette procédure.

## Créer ou renouveler la clé

Depuis Claude Code, tapez `/refresh-neon-key` : Claude fait les étapes ci-dessous et vérifie le résultat. Sinon, à la
main, dans votre terminal (il faut avoir lancé `neonctl auth` et être connecté à GitHub avec `gh auth login`) :

1. Remplacez `<projet>` par l'identifiant du projet (Neon → le projet → **Settings** → **General**), puis lancez :

   **macOS, Linux ou Git Bash**

   ```sh
   neonctl api-keys create --name github-ci --project-id <projet> | tail -n 1 | gh secret set NEON_API_KEY -R MaCavePro/cavepro
   gh variable set NEON_PROJECT_ID --body <projet> -R MaCavePro/cavepro
   ```

   **PowerShell (Windows)**

   ```powershell
   (neonctl api-keys create --name github-ci --project-id <projet>)[-1] | gh secret set NEON_API_KEY -R MaCavePro/cavepro
   gh variable set NEON_PROJECT_ID --body <projet> -R MaCavePro/cavepro
   ```

   La première ligne crée la clé et l'envoie directement dans le secret GitHub.

2. Vérifiez la date de mise à jour :

   ```sh
   gh secret list -R MaCavePro/cavepro
   gh variable list -R MaCavePro/cavepro
   ```

3. Sur une pull request ouverte, relancez la vérification **Branch, migrate, seed, isolation tests** (onglet
   **Checks** → **Re-run**). Elle doit passer.
4. Une fois la vérification passée, supprimez l'ancienne clé s'il y en a une : Neon → **Organization settings** →
   **API keys**, la plus ancienne nommée `github-ci` → **Revoke**. Ce qui l'utilise encore cesse aussitôt de fonctionner.

Sans terminal, la clé se crée aussi dans Neon (**Organization settings** → **API keys** → **Create new** →
**Project-scoped**), puis se colle dans GitHub (**Settings** → **Secrets and variables** → **Actions** →
`NEON_API_KEY`).

## Quand la renouveler

- Une vérification Neon échoue avec `401`, `Unauthorized`, `invalid API key` ou `Cannot run interactive auth in CI`
  (ce dernier message signifie que le secret est vide).
- Le projet a changé d'organisation.
- La clé a pu être vue par quelqu'un d'autre : renouvelez-la et révoquez l'ancienne immédiatement.
