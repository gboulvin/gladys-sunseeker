# Sunseeker

Pilotez vos tondeuses robot Sunseeker depuis Gladys : démarrer, pause, retour à la base, batterie et état.

Cette intégration n'est pas affiliée à Sunseeker. Elle repose sur l'API non officielle de l'application Sunseeker, comme l'[intégration Home Assistant](https://github.com/Sdahl1234/Sunseeker-lawn-mower).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Sunseeker** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **E-mail** et **Mot de passe** : le compte de l'application mobile Sunseeker.
- **Famille de tondeuse** : _Sans fil_ (séries V, X, S) ou _Filaire_ (anciens modèles).
- **Région** : Europe ou États-Unis (modèles sans fil uniquement).
- **Intervalle de rafraîchissement** : fréquence de lecture de la batterie et de l'état (60 s minimum, 300 s par défaut).

Le bouton **Tester la connexion** vérifie le compte et indique le nombre de tondeuses trouvées. L'intégration passe par le **cloud Sunseeker** (pas de connexion locale) : les tondeuses doivent être en ligne. Le mot de passe est conservé par Gladys et jamais écrit dans les logs.

## Utilisation

Chaque tondeuse du compte apparaît comme un appareil avec :

- **Batterie** (%) ;
- **État** (texte) : `idle`, `working`, `paused`, `returning`, `charging`, `charged`, `error`, `stuck`, `offline`, `sleeping`... ;
- trois boutons : **Démarrer la tonte**, **Pause** et **Retour à la base**.

Pour voir vos tondeuses, ouvrez l'intégration, lancez la recherche puis ajoutez les appareils.

## Scènes et tableaux de bord

**Déclencheurs**

- _État de la tondeuse modifié_ : filtre par tondeuse et nouvel état. Variables : `status`, `previous_status`, `battery`.
- _Tondeuse en difficulté_ : déclenché sur `error`, `stuck` ou `offline`. Variables : `status`, `battery`.

**Actions** : _Démarrer la tonte_, _Mettre la tondeuse en pause_, _Retour à la base_ (sortie `sent`) et _Rafraîchir l'état_ (sorties `status`, `battery`).

**Widget** _Tondeuse robot_ : batterie, état et boutons Démarrer / Pause / Base. Choisissez la tondeuse dans les réglages du widget (la première par défaut).

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-sunseeker/issues).
