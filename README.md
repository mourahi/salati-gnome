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
Ouvrez les préférences de l’extension pour choisir une ville et un pays, ou
saisir latitude et longitude. Vous pouvez aussi activer l’alarme de l’adhan,
qui utilise par défaut le fichier `adhan.mp3` inclus dans l’extension. Un autre
fichier audio peut être choisi dans les préférences ; le lecteur `paplay` doit
être installé. La prochaine prière est affichée en gras dans la liste.

La valeur initiale est Safi, Morocco. Pour une requête par ville, l’extension
utilise l’endpoint `timingsByCity` ; en mode coordonnées, elle utilise
`timings`. L’API ne nécessite pas de clé. Les données de localisation sont
envoyées à Aladhan pour obtenir les horaires. L’extension utilise le fuseau
horaire retourné par l’API pour la date, le compte à rebours et les alarmes.
Cela évite les décalages lorsque le fuseau horaire du PC diffère de celui du lieu
configuré.
