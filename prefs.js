import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class SalatiPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage();
        const locationGroup = new Adw.PreferencesGroup({
            title: 'Emplacement',
            description: 'Choisissez une ville ou saisissez vos coordonnées.',
        });
        const modeRow = new Adw.ComboRow({
            title: 'Type d’emplacement',
            model: Gtk.StringList.new(['Ville', 'Coordonnées']),
        });
        modeRow.selected = settings.get_string('location-mode') === 'coordinates' ? 1 : 0;
        locationGroup.add(modeRow);

        const cityRow = new Adw.EntryRow({title: 'Ville'});
        cityRow.text = settings.get_string('city');
        cityRow.connect('changed', () => settings.set_string('city', cityRow.text));
        locationGroup.add(cityRow);

        const countryRow = new Adw.EntryRow({title: 'Pays'});
        countryRow.text = settings.get_string('country');
        countryRow.connect('changed', () => settings.set_string('country', countryRow.text));
        locationGroup.add(countryRow);

        const latitudeRow = new Adw.EntryRow({title: 'Latitude (-90 à 90)'});
        latitudeRow.text = String(settings.get_double('latitude'));
        latitudeRow.connect('changed', () => {
            if (!latitudeRow.text.trim())
                return;
            const value = Number(latitudeRow.text.replace(',', '.'));
            if (Number.isFinite(value) && value >= -90 && value <= 90)
                settings.set_double('latitude', value);
        });
        locationGroup.add(latitudeRow);

        const longitudeRow = new Adw.EntryRow({title: 'Longitude (-180 à 180)'});
        longitudeRow.text = String(settings.get_double('longitude'));
        longitudeRow.connect('changed', () => {
            if (!longitudeRow.text.trim())
                return;
            const value = Number(longitudeRow.text.replace(',', '.'));
            if (Number.isFinite(value) && value >= -180 && value <= 180)
                settings.set_double('longitude', value);
        });
        locationGroup.add(longitudeRow);

        const updateVisibility = () => {
            const useCoordinates = modeRow.selected === 1;
            cityRow.visible = !useCoordinates;
            countryRow.visible = !useCoordinates;
            latitudeRow.visible = useCoordinates;
            longitudeRow.visible = useCoordinates;
            settings.set_string('location-mode', useCoordinates ? 'coordinates' : 'city');
        };
        modeRow.connect('notify::selected', updateVisibility);
        updateVisibility();

        const alarmGroup = new Adw.PreferencesGroup({
            title: 'Alarme de l’adhan',
            description: 'Lit le fichier audio choisi à chaque heure de prière.',
        });
        const alarmRow = new Adw.SwitchRow({
            title: 'Activer l’alarme',
            subtitle: 'Le lecteur paplay doit être installé.',
        });
        settings.bind('adhan-alarm-enabled', alarmRow, 'active', 0);
        alarmGroup.add(alarmRow);

        const audioRow = new Adw.ActionRow({
            title: 'Fichier audio',
            subtitle: settings.get_string('adhan-audio-file') || 'adhan.mp3 (fichier inclus)',
        });
        const chooseButton = new Gtk.Button({
            label: 'Choisir…',
            valign: Gtk.Align.CENTER,
        });
        chooseButton.connect('clicked', () => {
            const chooser = Gtk.FileChooserNative.new(
                'Choisir un fichier audio d’adhan',
                window,
                Gtk.FileChooserAction.OPEN,
                'Choisir',
                'Annuler'
            );
            chooser.connect('response', (dialog, response) => {
                if (response === Gtk.ResponseType.ACCEPT) {
                    const path = dialog.get_file()?.get_path();
                    if (path) {
                        settings.set_string('adhan-audio-file', path);
                        audioRow.subtitle = path;
                    }
                }
                dialog.destroy();
            });
            chooser.show();
        });
        audioRow.add_suffix(chooseButton);
        alarmGroup.add(audioRow);

        page.add(locationGroup);
        page.add(alarmGroup);
        window.add(page);
    }
}
