# Jeton Claude pour la relecture automatique des PR

Deux vérifications automatiques de GitHub utilisent Claude :

- **review** (`.github/workflows/claude-review.yml`) écrit le rapport en français sur chaque pull request ;
- **security-scan** (`.github/workflows/security-scan.yml`) cherche les failles de sécurité.

L'application Claude installée sur le dépôt leur permet de lire le code et de commenter. Pour faire travailler Claude,
elles ont aussi besoin d'un **jeton** rattaché à un abonnement Claude Pro ou Max. Il est rangé dans le secret GitHub
`CLAUDE_CODE_OAUTH_TOKEN`.

## Bon à savoir

- **Chaque relecture consomme l'abonnement** de la personne qui a créé le jeton, comme si elle utilisait Claude Code
  elle-même. Les jours chargés, la limite d'usage peut être atteinte : la vérification échoue, puis repasse plus tard.
- **Le jeton est valable un an.** Notez la date de création dans votre agenda, avec un rappel deux semaines avant :
  passé ce délai, les relectures échouent jusqu'au renouvellement.
- **Le jeton est personnel.** Si son propriétaire quitte l'équipe ou résilie son abonnement, les relectures
  s'arrêtent : quelqu'un d'autre doit en créer un nouveau.
- **Ne collez jamais le jeton** dans une conversation, un ticket, un fichier ou un message. Il ne va qu'à un seul
  endroit : le secret GitHub.

## Créer ou renouveler le jeton

Il faut un abonnement Claude Pro ou Max, et être administrateur du dépôt `MaCavePro/cavepro`.
Depuis Claude Code, tapez `/refresh-claude-token` : Claude vous guide et vérifie le résultat. Sinon, à la main :

1. Dans **votre propre terminal** (pas dans Claude Code), lancez :

   ```sh
   claude setup-token
   ```

   Le navigateur s'ouvre : connectez-vous avec le compte Claude dont l'abonnement paiera les relectures. Le
   terminal affiche ensuite le jeton.
2. Dans le même terminal, lancez :

   ```sh
   gh secret set CLAUDE_CODE_OAUTH_TOKEN -R MaCavePro/cavepro
   ```

   Collez le jeton quand la commande le demande, puis appuyez sur Entrée. Il ne s'affiche pas à l'écran : c'est
   normal.
3. Vérifiez la date de mise à jour du secret :

   ```sh
   gh secret list -R MaCavePro/cavepro
   ```

4. Sur une pull request ouverte, relancez la vérification **review** (onglet **Checks** → **Re-run**). Elle doit
   passer et publier son rapport.

## Quand le renouveler

- Chaque année, avant son expiration (un an après sa création).
- La vérification **review** ou **security-scan** échoue avec un message d'authentification (`401`, `invalid`,
  `expired`, `OAuth`).
- Le propriétaire du jeton change, ou change d'abonnement.

Si elle échoue avec un message de limite d'usage (`rate limit`, `usage limit`), le jeton est valide : attendez, ou
passez à un abonnement plus élevé.
