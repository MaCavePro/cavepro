---
name: commit
description: Commit the current changes in CavePro as small, atomic Conventional Commits whose summary and body are plain French a non-technical reader understands. Use whenever you are about to commit, when asked to "commit", "save my work", "enregistrer", or before opening a pull request.
argument-hint: "[optional hint about what the change is for]"
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git add:*), Bash(git apply --cached:*), Bash(git restore --staged:*), Bash(git switch:*), Bash(git branch:*), Bash(git commit:*)
---

# Commit CavePro changes

Jonathan (founder, not technical) reads the history and the PRs built from it. Every commit must tell him, in
plain French, **what changes for a restaurant or a user, and why**. The code stays English; the message is French.

Context from the user, if any: $ARGUMENTS

## 1. Look before committing

1. `git status` and `git diff` (plus `git diff --staged` if something is staged already). Read every change.
2. If on `main`, create a branch first: `git switch -c <type>/<slug-court>` (e.g. `feat/prix-de-vente`).
   Never commit on `main`.
3. Stop and tell the user, without committing, if the diff contains:
   - secrets or `.env.local` (passwords, `DATABASE_URL`, API keys, tokens);
   - personal data (real names, e-mails, phone numbers);
   - a hand edit of a generated file (`packages/db/migrations`, `packages/db/src/schema/auth.ts`,
     `apps/*/workspace-packages.generated.ts`, `packages/ui/src/components`) with no change to its source.

## 2. Split into atomic commits

One commit = one change a reader can describe in one sentence and revert alone. Group files by purpose, not by
folder:

- A feature and the fix you noticed on the way are two commits. A refactor and the feature it prepares are two commits,
  refactor first.
- Keep together what only works together: a schema change **with** its generated migration; `auth-options.ts`
  **with** the regenerated `auth.ts`; a new message key in `fr.json` **with** the screen that uses it; code **with** its
  tests; a generator run **with** its `workspace-packages.generated.ts`.
- Formatting-only or dependency changes go in their own commit.
- When one file mixes two changes, stage part of it without interactive flags: write the wanted hunks to a patch
  (`git diff <file>` → keep the hunks → `git apply --cached <patch>`). If the hunks cannot be separated cleanly,
  commit them together and say so in the body.

Order commits so that each one leaves the project working.
Stage each group with `git add <paths>`, never `git add -A` or `git add .`.

## 3. Write the message

```
<type>(<scope>): <résumé en français, verbe à l'infinitif, 72 caractères max>

<Pourquoi ce changement, en 1 à 4 phrases simples, pour quelqu'un qui ne lit pas le code :
ce que ça change pour le restaurant ou l'utilisateur, ou pourquoi c'était nécessaire.>

<Optionnel : « À vérifier : … » si quelque chose doit être testé sur la preview.>
```

**type** (English keyword, as Conventional Commits require):

| type | Quand | Exemple de résumé |
| --- | --- | --- |
| `feat` | Nouvelle possibilité pour l'utilisateur | `feat(cellar): afficher le prix de vente sur la fiche vin` |
| `fix` | Correction d'un bug | `fix(auth): empêcher la déconnexion après 5 minutes` |
| `perf` | Plus rapide, sans changement visible | `perf(cellar): charger la cave en une seule requête` |
| `refactor` | Réorganisation du code, rien ne change pour l'utilisateur | `refactor(platform): regrouper les contrôles de droits` |
| `test` | Tests seulement | `test(cellar): vérifier qu'un restaurant ne voit pas la cave d'un autre` |
| `docs` | Documentation | `docs: expliquer l'installation sous Windows` |
| `build` | Dépendances, outillage, configuration du build | `build: mettre à jour Next.js en 16.6` |
| `ci` | Vérifications automatiques GitHub | `ci: lancer les tests de bout en bout sur chaque preview` |
| `chore` | Entretien sans effet sur le produit | `chore: ignorer les fichiers temporaires de Windows` |
| `revert` | Annuler un commit | `revert: annuler « afficher le prix de vente »` |

**scope**: the part of CavePro concerned, one of `cellar`, `bar`, `cocktails`, `auth`, `db`, `ui`, `i18n`,
`platform`, `web`, `backoffice`, `tools`, `infra`, `deps`. Leave it out when the change is repo-wide.

**Rules for the text**

- Plain French, no jargon. Avoid words like "refacto", "endpoint", "hook", "payload". When a technical term is
  unavoidable, explain it in the body ("la migration, c'est-à-dire la modification de la structure de la base").
- Use the glossary in `docs/adr/glossary.md` for business words (cave, millésime, référence…).
- Summary: starts with a lower-case infinitive, no final period, describes the result, not the work
  ("afficher…", not "j'ai modifié…" or "modifications diverses").
- Body: explain **why** and **the visible effect**. The diff already says how.
- Breaking change (a stored data shape, a URL or a permission that changes): add `!` after the scope
  (`feat(db)!: …`) and a final paragraph `BREAKING CHANGE: <ce qui change et ce qu'il faut faire>`.
- Database migrations: say so in the body; destructive steps need Bastien's review (see `CLAUDE.md`).
- Keep the `Co-Authored-By` trailer that Claude Code adds.

Commit with a heredoc so line breaks survive:

```sh
git commit -F - <<'MSG'
feat(cellar): afficher le prix de vente sur la fiche vin

Le sommelier voyait seulement le prix d'achat. Il voit maintenant aussi le prix de
vente au verre et à la bouteille, ce qui évite d'aller le chercher dans un tableur.

À vérifier : ouvrir une fiche vin avec le rôle Sommelier, puis avec le rôle Serveur.
MSG
```

## 4. When a hook refuses the commit

Git hooks (`hk.pkl`) run on every commit. They fix what they can (whitespace, ESLint autofixes) and re-stage it.
If a commit is refused, read the error, fix the cause, stage the fix in the same commit and try again. Never use
`HK=0` or `--no-verify`. Explain to the user in one plain sentence what was wrong.

## 5. Report

After the last commit, show `git log --oneline main..HEAD` (or the last commits on a new repo) and summarise each
commit in one French sentence for the user. Do not push, and do not open a pull request unless asked.
