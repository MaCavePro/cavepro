# Installer CavePro sur Windows 10 / 11

Ce guide installe tout ce qu'il faut pour lancer CavePro sur votre ordinateur et travailler avec Claude Code.
Comptez 30 à 45 minutes la première fois. Aucune connaissance technique n'est nécessaire : copiez-collez les
commandes telles quelles.

Vous aurez besoin :

- d'un Windows 10 (version 21H2 ou plus récente) ou Windows 11, avec un compte qui peut installer des logiciels ;
- d'un accès au dépôt CavePro sur GitHub (demandez à Bastien de vous inviter) ;
- d'un accès au projet Neon `macavepro-dev` et à l'équipe Vercel (idem) ;
- d'un abonnement Claude (Pro, Max, Team ou Enterprise) pour Claude Code.

## 1. Installer UniGetUI

UniGetUI est un « magasin d'applications » qui installe et met à jour les logiciels pour vous.

1. Ouvrez <https://devolutions.net/unigetui> et téléchargez UniGetUI, ou cherchez **UniGetUI** dans le Microsoft Store
   (éditeur : Devolutions).
2. Lancez l'installation et acceptez les options par défaut.

> ⚠️ Les sites `wingetui.com` et `unigetui.com` sont des faux : n'y téléchargez rien.

## 2. Installer les outils avec le lot CavePro

Le fichier `cavepro.ubundle` contient la liste des logiciels nécessaires :

| Logiciel | À quoi il sert |
| --- | --- |
| Git | Récupérer le code et envoyer vos modifications |
| mise | Installer automatiquement les bonnes versions de Node.js, pnpm et des outils Neon et Vercel |
| Claude Code | L'assistant qui modifie CavePro à votre demande |
| PowerShell 7 | Le terminal moderne de Microsoft (celui fourni avec Windows est trop ancien) |
| Windows Terminal | La fenêtre dans laquelle on tape les commandes (déjà présent sur Windows 11) |
| Visual Studio Code | Ouvrir et lire les fichiers du projet si besoin |

1. Sur GitHub, ouvrez le dépôt CavePro, puis le fichier `docs/setup/cavepro.ubundle`, et cliquez sur le bouton
   **Download raw file** (icône de téléchargement en haut à droite du fichier).
2. Ouvrez UniGetUI, allez dans **Package Bundles** (menu de gauche), cliquez sur **Open** et choisissez le fichier
   téléchargé.
3. Cochez tous les logiciels, puis cliquez sur **Install selection**. Acceptez les fenêtres d'autorisation Windows.
4. Quand tout est installé, **redémarrez l'ordinateur** (les nouveaux programmes ne sont visibles qu'après).

UniGetUI vous proposera ensuite les mises à jour de ces logiciels : acceptez-les.

## 3. Préparer le terminal (une seule fois)

1. Ouvrez **Terminal** depuis le menu Démarrer. En haut de la fenêtre, cliquez sur la flèche ⌄ et choisissez
   **PowerShell** (icône noire, pas « Windows PowerShell » bleu). Pour l'avoir par défaut : flèche ⌄ → Paramètres →
   Profil par défaut → PowerShell → Enregistrer.
2. Copiez-collez ce bloc, puis appuyez sur Entrée :

   ```powershell
   $shims = "$env:LOCALAPPDATA\mise\shims"
   $path = [Environment]::GetEnvironmentVariable("Path", "User")
   if (-not ($path -split ";" -contains $shims)) {
     [Environment]::SetEnvironmentVariable("Path", "$shims;$path", "User")
   }
   if (-not (Test-Path $PROFILE)) { New-Item -ItemType File -Path $PROFILE -Force | Out-Null }
   if (-not (Select-String -Path $PROFILE -Pattern "mise activate" -Quiet)) {
     Add-Content $PROFILE '(&mise activate pwsh) | Out-String | Invoke-Expression'
   }
   git config --global core.autocrlf false
   ```

   Ce bloc rend les outils de mise visibles partout (terminal, Visual Studio Code, Claude Code) et règle Git pour
   le projet.
3. Fermez le terminal et rouvrez-le.
4. Indiquez à Git votre nom et votre e-mail (ceux de votre compte GitHub) :

   ```powershell
   git config --global user.name "Prénom Nom"
   git config --global user.email "vous@exemple.fr"
   ```

## 4. Récupérer le projet

```powershell
cd ~
git clone https://github.com/<organisation>/macavepro.git
cd macavepro
```

Une fenêtre de connexion GitHub s'ouvre la première fois : connectez-vous dans le navigateur.

Puis installez les outils du projet (Node.js, pnpm, Neon, Vercel) et ses dépendances :

```powershell
mise trust
mise install
pnpm install
```

`mise trust` autorise mise à lire la configuration du projet ; il ne se fait qu'une fois. `pnpm install` met aussi en
place les vérifications automatiques : à chaque enregistrement (commit), elles corrigent la mise en forme, refusent
les mots de passe et vérifient que le message suit le format du projet.

## 5. Créer votre base de données personnelle

Chaque personne a sa propre copie de la base, anonymisée (aucune donnée réelle de restaurant).

```powershell
neonctl auth
```

Le navigateur s'ouvre : connectez-vous à Neon et acceptez. Puis :

```powershell
pnpm db:branch
pnpm db:seed
```

`db:branch` crée votre copie (nommée `dev-<votre nom d'utilisateur Windows>`) et écrit ses accès dans le fichier
`.env.local`. Ce fichier contient des mots de passe : ne le partagez jamais. `db:seed` y ajoute un restaurant de
démonstration.

## 6. Lancer CavePro

```powershell
pnpm dev
```

Attendez la ligne `Ready`, puis ouvrez <http://localhost:3000>. Comptes de démonstration (mot de passe
`cavepro-demo-password`) :

| E-mail | Rôle |
| --- | --- |
| `proprietaire@demo.cavepro.test` | Propriétaire |
| `sommelier@demo.cavepro.test` | Sommelier |
| `serveur@demo.cavepro.test` | Serveur |

Pour arrêter : <kbd>Ctrl</kbd>+<kbd>C</kbd> dans le terminal.

## 7. Utiliser Claude Code

Dans un **second** onglet du terminal (le premier fait tourner `pnpm dev`) :

```powershell
cd ~\macavepro
claude
```

- La première fois, Claude Code ouvre le navigateur pour vous connecter à votre compte Claude.
- Il demande si vous faites confiance au dossier : répondez oui.
- Tapez `/mcp`, puis connectez-vous à **vercel** et **neon** (une fois chacun). Claude pourra alors lire les erreurs
  du site en ligne et la structure de la base, sans rien pouvoir y modifier.

Ensuite, décrivez simplement ce que vous voulez, en français.

## Mettre à jour

- **Logiciels** : acceptez les mises à jour proposées par UniGetUI.
- **Projet** : dans le dossier `macavepro`, lancez :

  ```powershell
  git pull
  mise install
  pnpm install
  ```

- **Repartir d'une base propre** : `pnpm db:branch --reset`, puis `pnpm db:seed`.

## En cas de problème

| Message | Solution |
| --- | --- |
| `mise`, `git` ou `claude` « n'est pas reconnu » | Redémarrez l'ordinateur ; si cela persiste, réinstallez le logiciel depuis UniGetUI. |
| `node` ou `pnpm` « n'est pas reconnu » | Refaites l'étape 3, fermez et rouvrez le terminal, puis `mise install` dans le dossier du projet. |
| `Config files in … are not trusted` | Lancez `mise trust` dans le dossier `macavepro`. |
| `cannot reach Neon project` | Lancez `neonctl auth`, puis recommencez. Si cela persiste, demandez à Bastien l'accès au projet Neon. |
| Script bloqué par la « stratégie d'exécution » | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, puis rouvrez le terminal. |
| Le port 3000 est déjà utilisé | Un `pnpm dev` tourne déjà dans un autre onglet : utilisez-le ou arrêtez-le avec <kbd>Ctrl</kbd>+<kbd>C</kbd>. |
| Trop de tentatives de connexion (erreur 429) | Attendez une minute. |
| Un commit est refusé (`no-commit-to-main`, `eslint`, `conventional-commit`…) | C'est voulu : demandez à Claude Code « le commit est refusé, corrige le problème ». Ne contournez pas la vérification. |
| `Git hooks NOT installed` pendant `pnpm install` | Lancez `mise install`, puis `pnpm install` à nouveau. |

Sinon, demandez à Claude Code : « `pnpm dev` affiche cette erreur, aide-moi » en collant le message.
