import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Soup from 'gi://Soup';
import St from 'gi://St';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const AVAILABLE_LANGUAGES = ['ar', 'fr', 'en', 'zh'];

// Display strings for each supported language. RTL styling is enabled for
// Arabic so labels flow correctly; the popup menu itself stays LTR.
const LOCALES = {
    ar: {
        rtl: true,
        defaultLabel: 'صلاتي',
        loading: 'جارٍ تحميل المواقيت…',
        stopAdhan: 'إيقاف الأذان',
        preferences: 'التفضيلات…',
        unavailable: 'المواقيت غير متاحة',
        errorPrefix: 'خطأ',
        errorSuffix: 'خطأ',
        formatActive: name => `${name} الآن`,
        formatNext: (name, remaining) => `الصلاة القادمة: ${name} — ${remaining}`,
        prayers: {
            Fajr: 'الفجر',
            Dhuhr: 'الظهر',
            Asr: 'العصر',
            Maghrib: 'المغرب',
            Isha: 'العشاء',
        },
    },
    fr: {
        rtl: false,
        defaultLabel: 'Salati',
        loading: 'Chargement des horaires…',
        stopAdhan: 'Arrêter l’adhan',
        preferences: 'Préférences…',
        unavailable: 'Horaires indisponibles',
        errorPrefix: 'Erreur',
        errorSuffix: 'erreur',
        formatActive: name => `${name} maintenant`,
        formatNext: (name, remaining) => `Prochaine prière : ${name} dans ${remaining}`,
        prayers: {
            Fajr: 'Fajr',
            Dhuhr: 'Dhuhr',
            Asr: 'Asr',
            Maghrib: 'Maghrib',
            Isha: 'Isha',
        },
    },
    en: {
        rtl: false,
        defaultLabel: 'Salati',
        loading: 'Loading prayer times…',
        stopAdhan: 'Stop adhan',
        preferences: 'Preferences…',
        unavailable: 'Schedule unavailable',
        errorPrefix: 'Error',
        errorSuffix: 'error',
        formatActive: name => `${name} now`,
        formatNext: (name, remaining) => `Next prayer: ${name} in ${remaining}`,
        prayers: {
            Fajr: 'Fajr',
            Dhuhr: 'Dhuhr',
            Asr: 'Asr',
            Maghrib: 'Maghrib',
            Isha: 'Isha',
        },
    },
    zh: {
        rtl: false,
        defaultLabel: 'Salati 礼拜',
        loading: '正在加载礼拜时间…',
        stopAdhan: '停止宣礼',
        preferences: '偏好设置…',
        unavailable: '时间不可用',
        errorPrefix: '错误',
        errorSuffix: '错误',
        formatActive: name => `${name} 现在`,
        formatNext: (name, remaining) => `下一次礼拜：${name}—还剩 ${remaining}`,
        prayers: {
            Fajr: '晨礼',
            Dhuhr: '晌礼',
            Asr: '晡礼',
            Maghrib: '昏礼',
            Isha: '宵礼',
        },
    },
};

function getLocale(lang) {
    return LOCALES[lang] || LOCALES.fr;
}

// Avoid stale retries hammering the API.
const REFRESH_ERROR_COOLDOWN_MS = 60_000;

// Cached Intl.DateTimeFormat instances per timezone. Both functions are hot
// paths called from the periodic tick.
const _datePartsFormatters = new Map();
const _dateTimePartsFormatters = new Map();

function getDatePartsFormatter(timeZone) {
    const key = timeZone ?? '';
    let fmt = _datePartsFormatters.get(key);
    if (!fmt) {
        fmt = new Intl.DateTimeFormat('en-CA', {
            timeZone: timeZone || undefined,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        });
        _datePartsFormatters.set(key, fmt);
    }
    return fmt;
}

function getDateTimePartsFormatter(timeZone) {
    const key = timeZone ?? '';
    let fmt = _dateTimePartsFormatters.get(key);
    if (!fmt) {
        fmt = new Intl.DateTimeFormat('en-CA', {
            timeZone: timeZone || undefined,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        });
        _dateTimePartsFormatters.set(key, fmt);
    }
    return fmt;
}

function dateString(date, timeZone = null) {
    const parts = getDatePartsFormatter(timeZone).formatToParts(date);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.day}-${values.month}-${values.year}`;
}

function isLocalTimeZone(timeZone) {
    if (!timeZone)
        return true;
    try {
        return GLib.TimeZone.new_local().get_identifier() === timeZone;
    } catch {
        return false;
    }
}

function shiftDateString(date, days) {
    const [, day, month, year] = /^(\d{2})-(\d{2})-(\d{4})$/.exec(date);
    const shifted = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) + days));
    return `${String(shifted.getUTCDate()).padStart(2, '0')}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${shifted.getUTCFullYear()}`;
}

function timeOnDate(date, time, timeZone = null) {
    const match = /^(\d{1,2}):(\d{2})/.exec(time);
    if (!match)
        throw new Error(`Heure de prière invalide : ${time}`);

    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour > 23 || minute > 59)
        throw new Error(`Heure de prière invalide : ${time}`);

    const dateMatch = /^(\d{2})-(\d{2})-(\d{4})$/.exec(date);
    if (!dateMatch)
        throw new Error(`Date de prière invalide : ${date}`);
    const [, day, month, year] = dateMatch;

    if (isLocalTimeZone(timeZone)) {
        const zonedDate = GLib.DateTime.new(
            GLib.TimeZone.new_local(),
            Number(year),
            Number(month),
            Number(day),
            hour,
            minute,
            0
        );
        return new Date(zonedDate.to_unix() * 1000);
    }

    const formatter = getDateTimePartsFormatter(timeZone);
    const wallTime = Date.UTC(Number(year), Number(month) - 1, Number(day), hour, minute);
    const getOffset = instant => {
        const values = Object.fromEntries(
            formatter.formatToParts(new Date(instant))
                .map(part => [part.type, Number(part.value)])
        );
        return Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute) - instant;
    };

    const firstEstimate = wallTime - getOffset(wallTime);
    return new Date(wallTime - getOffset(firstEstimate));
}

function formatRemaining(milliseconds) {
    const totalMinutes = Math.max(0, Math.ceil(milliseconds / 60000));
    if (totalMinutes < 60)
        return `${totalMinutes}m`;

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes === 0 ? `${hours}h` : `${hours}h${minutes}m`;
}

function rtlStyle(locale) {
    return locale.rtl ? 'direction: rtl;' : '';
}

function headerStyle(locale) {
    return `font-weight: bold; ${rtlStyle(locale)}`.trim();
}

export default class SalatiExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._session = new Soup.Session({timeout: 15});
        this._cancellable = new Gio.Cancellable();
        this._locale = getLocale(this._settings.get_string('language'));
        this._timeZone = null;
        this._today = null;
        this._tomorrow = null;
        this._refreshing = false;
        this._refreshAgain = false;
        this._playedAlarms = new Set();
        this._audioProcesses = new Set();
        this._stoppedAudioProcesses = new Set();
        this._suspendAt = null;
        this._resumeAlarmGraceUntil = 0;
        this._alarmDay = null;
        this._lastRefreshError = 0;
        this._lastErrorMessage = null;
        this._locationTimeout = 0;

        this._button = new PanelMenu.Button(0.0, 'Salati');
        this._indicatorBox = new St.BoxLayout({
            style_class: 'panel-status-menu-box',
        });
        this._prayerIcon = new St.Icon({
            icon_name: 'weather-clear-night-symbolic',
            style_class: 'system-status-icon',
        });
        this._indicatorBox.add_child(this._prayerIcon);
        this._label = new St.Label({
            text: this._locale.defaultLabel,
            y_align: Clutter.ActorAlign.CENTER,
            style: `margin-left: 6px; ${rtlStyle(this._locale)}`.trim(),
        });
        this._indicatorBox.add_child(this._label);
        this._button.add_child(this._indicatorBox);

        this._nextPrayerItem = new PopupMenu.PopupMenuItem(this._locale.loading);
        this._nextPrayerItem.setSensitive(false);
        this._nextPrayerItem.label.set_style(headerStyle(this._locale));
        this._button.menu.addMenuItem(this._nextPrayerItem);
        this._button.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this._prayerItems = PRAYERS.map(key => {
            const item = new PopupMenu.PopupMenuItem(
                `${this._locale.prayers[key]}  —  --:--`
            );
            item.setSensitive(false);
            item.label.set_style(rtlStyle(this._locale));
            this._button.menu.addMenuItem(item);
            return item;
        });
        this._button.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this._stopAdhanItem = new PopupMenu.PopupMenuItem(this._locale.stopAdhan);
        this._stopAdhanItem.connect('activate', () => this._stopAdhan());
        this._stopAdhanItem.hide();
        this._button.menu.addMenuItem(this._stopAdhanItem);
        this._errorItem = new PopupMenu.PopupMenuItem('');
        this._errorItem.setSensitive(false);
        this._errorItem.hide();
        this._button.menu.addMenuItem(this._errorItem);
        this._preferencesItem = new PopupMenu.PopupMenuItem(this._locale.preferences);
        this._preferencesItem.connect('activate', () => this.openPreferences());
        this._button.menu.addMenuItem(this._preferencesItem);

        Main.panel.addToStatusArea(this.uuid, this._button);
        if (this._restoreCachedPrayerTimes()) {
            this._renderPrayerTimes();
            this._checkAlarms();
        }

        this._loginSubscription = Gio.DBus.system.signal_subscribe(
            'org.freedesktop.login1',
            'org.freedesktop.login1.Manager',
            'PrepareForSleep',
            '/org/freedesktop/login1',
            null,
            Gio.DBusSignalFlags.NONE,
            (_connection, _sender, _objectPath, _interfaceName, _signalName, parameters) =>
                this._prepareForSleep(parameters.get_child_value(0).get_boolean())
        );

        this._settingsSignals = [
            this._settings.connect('changed::location-mode', () => this._locationChanged()),
            this._settings.connect('changed::city', () => this._locationChanged()),
            this._settings.connect('changed::country', () => this._locationChanged()),
            this._settings.connect('changed::latitude', () => this._locationChanged()),
            this._settings.connect('changed::longitude', () => this._locationChanged()),
            this._settings.connect('changed::language', () => this._languageChanged()),
        ];
        this._tickId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 30, () => {
            this._updateCountdown();
            this._checkAlarms();
            if (!this._today ||
                dateString(new Date(), this._timeZone) !== this._today.date)
                this._refresh();
            return GLib.SOURCE_CONTINUE;
        });
        this._refresh();
    }

    disable() {
        if (this._tickId) {
            GLib.Source.remove(this._tickId);
            this._tickId = null;
        }
        if (this._locationTimeout) {
            GLib.Source.remove(this._locationTimeout);
            this._locationTimeout = null;
        }
        if (this._loginSubscription) {
            Gio.DBus.system.signal_unsubscribe(this._loginSubscription);
            this._loginSubscription = null;
        }
        for (const id of this._settingsSignals ?? [])
            this._settings.disconnect(id);
        this._settingsSignals = [];
        this._cancellable?.cancel();
        this._session?.abort();
        for (const process of this._audioProcesses ?? [])
            process.force_exit();
        this._audioProcesses?.clear();
        this._stoppedAudioProcesses?.clear();
        this._playedAlarms?.clear();
        this._button?.destroy();
        this._button = null;
        this._session = null;
        this._settings = null;
    }

    _locationChanged() {
        this._timeZone = null;
        this._today = null;
        this._tomorrow = null;
        this._lastRefreshError = 0;
        if (this._locationTimeout)
            GLib.Source.remove(this._locationTimeout);
        this._locationTimeout = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => {
            this._locationTimeout = null;
            this._refresh();
            return GLib.SOURCE_REMOVE;
        });
    }

    _languageChanged() {
        this._locale = getLocale(this._settings.get_string('language'));
        this._label.style = `margin-left: 6px; ${rtlStyle(this._locale)}`.trim();
        this._nextPrayerItem.label.set_style(headerStyle(this._locale));
        this._stopAdhanItem.label.text = this._locale.stopAdhan;
        this._preferencesItem.label.text = this._locale.preferences;
        this._prayerItems.forEach((item, index) => {
            item.label.set_style(rtlStyle(this._locale));
        });

        if (this._errorItem.visible && this._lastErrorMessage) {
            this._errorItem.label.text = `${this._locale.errorPrefix} : ${this._lastErrorMessage}`;
            this._label.text = `${this._locale.defaultLabel} — ${this._locale.errorSuffix}`;
        } else if (!this._today) {
            this._nextPrayerItem.label.text = this._locale.loading;
            this._label.text = this._locale.defaultLabel;
        }

        if (this._today)
            this._renderPrayerTimes();
    }

    _prepareForSleep(preparing) {
        if (!this._button)
            return;

        if (preparing) {
            this._suspendAt = new Date();
            return;
        }

        const resumedAt = new Date();
        if (this._suspendAt)
            this._resumeAlarmGraceUntil = resumedAt.getTime() + 15 * 60_000;

        this._updateCountdown();
        this._checkAlarms();
        this._refresh();
    }

    _apiUrl(date) {
        const encodedDate = encodeURIComponent(date);
        if (this._settings.get_string('location-mode') === 'coordinates') {
            const latitude = this._settings.get_double('latitude');
            const longitude = this._settings.get_double('longitude');
            return `https://api.aladhan.com/v1/timings/${encodedDate}?latitude=${latitude}&longitude=${longitude}`;
        }

        const city = encodeURIComponent(this._settings.get_string('city').trim());
        const country = encodeURIComponent(this._settings.get_string('country').trim());
        return `https://api.aladhan.com/v1/timingsByCity/${encodedDate}?city=${city}&country=${country}`;
    }

    _locationKey() {
        if (this._settings.get_string('location-mode') === 'coordinates')
            return JSON.stringify([
                'coordinates',
                this._settings.get_double('latitude'),
                this._settings.get_double('longitude'),
            ]);

        return JSON.stringify([
            'city',
            this._settings.get_string('city').trim(),
            this._settings.get_string('country').trim(),
        ]);
    }

    _restoreCachedPrayerTimes() {
        const cached = this._settings.get_string('prayer-times-cache');
        if (!cached)
            return false;

        let data;
        try {
            data = JSON.parse(cached);
        } catch (error) {
            console.error(`Salati: cache des horaires invalide : ${error.message}`);
            return false;
        }

        if (!data || data.location !== this._locationKey() ||
            typeof data.today?.date !== 'string' ||
            typeof data.tomorrow?.date !== 'string' ||
            !data.today.timings || !data.tomorrow.timings ||
            (data.timeZone !== null && typeof data.timeZone !== 'string') ||
            !/^\d{2}-\d{2}-\d{4}$/.test(data.today.date) ||
            !/^\d{2}-\d{2}-\d{4}$/.test(data.tomorrow.date))
            return false;

        let today;
        try {
            today = dateString(new Date(), data.timeZone);
        } catch (error) {
            console.error(`Salati: fuseau horaire invalide dans le cache : ${error.message}`);
            return false;
        }
        if (data.today.date !== today ||
            data.tomorrow.date !== shiftDateString(today, 1))
            return false;

        this._timeZone = data.timeZone;
        this._today = data.today;
        this._tomorrow = data.tomorrow;
        this._alarmDay = data.today.date;
        return true;
    }

    _httpGetViaSoup(url) {
        return new Promise((resolve, reject) => {
            const message = Soup.Message.new('GET', url);
            this._session.send_and_read_async(
                message,
                GLib.PRIORITY_DEFAULT,
                this._cancellable,
                (session, result) => {
                    try {
                        const bytes = session.send_and_read_finish(result);
                        if (message.status_code < 200 || message.status_code >= 300)
                            reject(new Error(`Erreur HTTP ${message.status_code}`));
                        else
                            resolve(new TextDecoder().decode(bytes.get_data()));
                    } catch (error) {
                        reject(error);
                    }
                }
            );
        });
    }

    _httpGetViaCurl(url) {
        return new Promise((resolve, reject) => {
            let proc;
            try {
                proc = Gio.Subprocess.new(
                    ['curl', '-sS', '-m', '30', '--connect-timeout', '10',
                     '-w', '\n%{http_code}', url],
                    Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE
                );
            } catch (error) {
                reject(new Error(`curl indisponible : ${error.message}`));
                return;
            }
            proc.communicate_utf8_async(null, this._cancellable, (subprocess, result) => {
                let success, stdout, stderr;
                try {
                    [success, stdout, stderr] = subprocess.communicate_utf8_finish(result);
                } catch (error) {
                    reject(error);
                    return;
                }
                const text = (stdout ?? '').trimEnd();
                const nl = text.lastIndexOf('\n');
                const httpCode = nl >= 0 ? Number.parseInt(text.slice(nl + 1), 10) : NaN;
                const body = nl >= 0 ? text.slice(0, nl) : text;
                if (!success || isNaN(httpCode) || httpCode < 200 || httpCode >= 300) {
                    const detail = stderr?.trim() || `HTTP ${isNaN(httpCode) ? '?' : httpCode}`;
                    reject(new Error(`curl : ${detail}`));
                    return;
                }
                resolve(body);
            });
        });
    }

    async _httpGet(url) {
        try {
            return await this._httpGetViaSoup(url);
        } catch (soupError) {
            // Do not fall back to a subprocess when the extension is being
            // disabled or the context was cancelled.
            if (!this._button || this._cancellable.is_cancelled())
                throw soupError;
            // Some GNOME Shell contexts cannot resolve hostnames through the
            // Soup resolver; curl uses the system resolver and succeeds.
            console.error(`Salati: Soup a échoué (${soupError.message}), repli sur curl`);
            return await this._httpGetViaCurl(url);
        }
    }

    async _fetchDay(date) {
        const url = this._apiUrl(date);
        // Retry the request a few times: network is sometimes flaky, and the
        // first attempt can fail on a transient DNS/connectivity hiccup.
        let lastError = null;
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                const raw = await this._httpGet(url);
                const response = JSON.parse(raw);
                if (response.code !== 200 || !response.data?.timings)
                    throw new Error(response.status || 'Réponse API invalide');
                return response.data;
            } catch (error) {
                if (!this._button || this._cancellable.is_cancelled())
                    throw error;
                lastError = error;
                if (attempt < 2)
                    await new Promise(resolve => setTimeout(resolve, 1500));
            }
        }
        throw lastError || new Error('Échec de la requête API');
    }

    async _refresh() {
        if (!this._button)
            return;
        if (this._refreshing) {
            this._refreshAgain = true;
            return;
        }
        if (this._today && this._tomorrow &&
            dateString(new Date(), this._timeZone) === this._today.date)
            return;
        if (Date.now() - this._lastRefreshError < REFRESH_ERROR_COOLDOWN_MS)
            return;

        this._refreshing = true;
        this._errorItem.hide();
        try {
            const today = dateString(new Date(), this._timeZone);
            const tomorrow = shiftDateString(today, 1);
            const [todayData, tomorrowData] = await Promise.all([
                this._fetchDay(today),
                this._fetchDay(tomorrow),
            ]);
            if (!this._button)
                return;

            this._timeZone = todayData.meta?.timezone || this._timeZone;
            const locationToday = dateString(new Date(), this._timeZone);
            if (locationToday !== today) {
                this._refreshAgain = true;
                return;
            }
            this._today = {date: today, timings: todayData.timings};
            this._tomorrow = {date: tomorrow, timings: tomorrowData.timings};
            this._alarmDay = today;
            const cache = JSON.stringify({
                location: this._locationKey(),
                timeZone: this._timeZone,
                today: this._today,
                tomorrow: this._tomorrow,
            });
            if (!this._settings.set_string('prayer-times-cache', cache))
                console.error('Salati: impossible d’enregistrer le cache des horaires.');
            this._lastErrorMessage = null;
            this._label.text = this._locale.defaultLabel;
            this._renderPrayerTimes();
            this._checkAlarms();

        } catch (error) {
            if (!this._button || this._cancellable.is_cancelled())
                return;
            this._lastRefreshError = Date.now();
            console.error(`Salati: impossible de récupérer les horaires : ${error.message}`);
            this._lastErrorMessage = error.message;
            this._errorItem.label.text = `${this._locale.errorPrefix} : ${this._lastErrorMessage}`;
            this._errorItem.show();
            this._nextPrayerItem.label.text = this._locale.unavailable;
            this._label.text = `${this._locale.defaultLabel} — ${this._locale.errorSuffix}`;
        } finally {
            this._refreshing = false;
            if (this._refreshAgain && this._button) {
                this._refreshAgain = false;
                this._refresh();
            }
        }
    }

    _renderPrayerTimes() {
        if (!this._today)
            return;
        this._prayerItems.forEach((item, index) => {
            const key = PRAYERS[index];
            const time = this._today.timings[key]?.slice(0, 5);
            item.label.text = `${this._locale.prayers[key]}  —  ${time || '--:--'}`;
        });
        this._updateCountdown();
    }

    _updateCountdown() {
        if (!this._today || !this._tomorrow || !this._button)
            return;

        const now = new Date();
        let activePrayer = null;
        for (const day of [this._today, this._tomorrow]) {
            for (const key of PRAYERS) {
                const time = day.timings[key]?.slice(0, 5);
                if (!time)
                    continue;

                const at = timeOnDate(day.date, time, this._timeZone);
                if (now >= at && now.getTime() < at.getTime() + 10 * 60_000)
                    activePrayer = {name: this._locale.prayers[key]};
            }
        }
        if (activePrayer) {
            this._prayerIcon.hide();
            this._label.text = this._locale.formatActive(activePrayer.name);
        } else {
            this._prayerIcon.show();
        }

        let next = null;
        for (const key of PRAYERS) {
            const time = this._today.timings[key]?.slice(0, 5);
            if (!time)
                continue;
            const at = timeOnDate(this._today.date, time, this._timeZone);
            if (at > now) {
                next = {key, name: this._locale.prayers[key], at};
                break;
            }
        }

        if (!next) {
            const fajr = this._tomorrow.timings.Fajr?.slice(0, 5);
            if (fajr)
                next = {
                    key: 'Fajr',
                    name: this._locale.prayers.Fajr,
                    at: timeOnDate(this._tomorrow.date, fajr, this._timeZone),
                };
        }
        if (!next)
            return;

        const remaining = formatRemaining(next.at.getTime() - now.getTime());
        if (!activePrayer)
            this._label.text = `${next.name} — ${remaining}`;
        this._nextPrayerItem.label.text = this._locale.formatNext(next.name, remaining);
        this._prayerItems.forEach((item, index) => {
            const isNext = PRAYERS[index] === next.key;
            item.label.set_style(isNext
                ? headerStyle(this._locale)
                : rtlStyle(this._locale));
        });
    }

    _checkAlarms() {
        if (!this._settings.get_boolean('adhan-alarm-enabled'))
            return;

        const configuredAudioFile = this._settings.get_string('adhan-audio-file').trim();
        const audioFile = configuredAudioFile || GLib.build_filenamev([this.path, 'adhan.mp3']);

        const today = dateString(new Date(), this._timeZone);
        if (this._alarmDay !== today) {
            this._alarmDay = today;
            this._playedAlarms.clear();
        }

        const now = new Date();
        for (const day of [this._today, this._tomorrow]) {
            if (!day)
                continue;
            for (const key of PRAYERS) {
                const time = day.timings[key]?.slice(0, 5);
                if (!time)
                    continue;

                const at = timeOnDate(day.date, time, this._timeZone);
                const alarmId = `${day.date}:${key}`;
                const elapsed = now.getTime() - at.getTime();
                const missedDuringSuspend =
                    this._suspendAt &&
                    now.getTime() <= this._resumeAlarmGraceUntil &&
                    at >= this._suspendAt &&
                    elapsed >= 0 &&
                    elapsed < 15 * 60_000;
                if (elapsed < 0 ||
                    (!missedDuringSuspend && elapsed >= 60_000) ||
                    this._playedAlarms.has(alarmId))
                    continue;

                this._playedAlarms.add(alarmId);
                this._playAdhan(audioFile);
            }
        }
    }

    _playAdhan(audioFile) {
        let process;
        try {
            process = Gio.Subprocess.new(['paplay', audioFile], Gio.SubprocessFlags.NONE);
        } catch (error) {
            console.error(`Salati: impossible de lire l’adhan : ${error.message}`);
            return;
        }

        this._audioProcesses.add(process);
        this._updateStopAdhanItem();
        process.wait_check_async(null, (subprocess, result) => {
            this._audioProcesses.delete(subprocess);
            const wasStopped = this._stoppedAudioProcesses.delete(subprocess);
            this._updateStopAdhanItem();
            try {
                if (!subprocess.wait_check_finish(result) && this._button && !wasStopped)
                    console.error('Salati: la lecture de l’adhan a échoué.');
            } catch (error) {
                if (this._button && !wasStopped)
                    console.error(`Salati: erreur pendant la lecture de l’adhan : ${error.message}`);
            }
        });
    }

    _stopAdhan() {
        for (const process of this._audioProcesses) {
            this._stoppedAudioProcesses.add(process);
            process.force_exit();
        }
        this._audioProcesses.clear();
        this._updateStopAdhanItem();
    }

    _updateStopAdhanItem() {
        if (!this._stopAdhanItem || !this._button)
            return;

        if (this._audioProcesses.size > 0)
            this._stopAdhanItem.show();
        else
            this._stopAdhanItem.hide();
    }
}
