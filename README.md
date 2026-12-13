# Salati

Extension GNOME Shell pour Fedora Linux. Elle affiche dans la barre supérieure
le temps restant avant la prochaine prière. En cliquant, le menu montre les
horaires du jour. Les horaires sont fournis par l’API publique Aladhan.

Pour installer directement depuis GitHub :

```sh
git clone https://github.com/mourahi/salati-gnome.git
cd salati-gnome
```

## Installation

Depuis ce dossier, copiez l’extension et compilez son schéma :

```sh
mkdir -p ~/.local/share/gnome-shell/extensions/salati@mourahi.local/schemas
cp metadata.json extension.js prefs.js adhan.mp3 \
  ~/.local/share/gnome-shell/extensions/salati@mourahi.local/
cp schemas/org.gnome.shell.extensions.salati.gschema.xml \
  ~/.local/share/gnome-shell/extensions/salati@mourahi.local/schemas/
glib-compile-schemas \
  ~/.local/share/gnome-shell/extensions/salati@mourahi.local/schemas/
```

Activez ensuite **Salati** dans l’application **Extensions**. Pour une session
GNOME X11, vous pouvez également vous déconnecter puis vous reconnecter.

## Fonctionnalités

- **Compte à rebours** en temps réel vers la prochaine prière, affiché dans
  la barre supérieure (rafraîchi toutes les 30 secondes).
- **Menu popup** listant les cinq prières du jour, centrées, avec heure exacte ;
  la prochaine prière est mise en évidence (gras + couleur configurable).
- **Pendant une prière** (10 minutes après le début), son nom remplace
  temporairement l’icône dans la barre.
- **Choix de la langue** : arabe (RTL), français, anglais ou chinois.
  Basculement instantané depuis les préférences.
- **Couleur de la prochaine prière** : jaune or, orange, vert, bleu, rouge,
  teal, violet, rose, blanc ou jaune (choisis dans les préférences).
- **Sélection de la ville** : recherche dans une liste de ~400 villes
  classées par pays, ou saisie manuelle de latitude / longitude.
- **Alarme de l’adhan** : lecture automatique au moment de chaque prière
  (lecteur `paplay`, fichier audio au choix, valeur par défaut `adhan.mp3`
  inclus). Bouton « Arrêter l’adhan » dans le menu.
- **Cache local** des horaires : l’API Aladhan n’est consultée qu’une fois
  par jour et après un changement d’emplacement.
- **Sortie de veille** : recalcul immédiat des horaires et alarmes. Une
  prière manquée pendant la veille peut déclencher l’adhan au réveil
  (jusqu’à 15 minutes de grâce).

## Configuration

La valeur initiale est Safi, Morocco. Pour une requête par ville, l’extension
utilise l’endpoint `timingsByCity` ; en mode coordonnées, elle utilise
`timings`. L’API ne nécessite pas de clé. Les données de localisation sont
envoyées à Aladhan pour obtenir les horaires. L’extension utilise le fuseau
horaire retourné par l’API pour la date, le compte à rebours et les alarmes,
ce qui évite les décalages lorsque le fuseau horaire du PC diffère de celui
du lieu configuré.
