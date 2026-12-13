import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const DEFAULT_AUDIO_SUBTITLE = 'adhan.mp3 (fichier inclus)';
const MAX_RESULTS = 50;

const LANGUAGES = [
    {code: 'ar', name: 'العربية'},
    {code: 'fr', name: 'Français'},
    {code: 'en', name: 'English'},
    {code: 'zh', name: '中文'},
];

// Pre-approved highlight colors for the next-prayer row.
const PRESET_COLORS = [
    {name: 'Jaune or', hex: '#f5c04a'},
    {name: 'Orange', hex: '#f08a24'},
    {name: 'Vert', hex: '#5fba5f'},
    {name: 'Bleu', hex: '#4a90d9'},
    {name: 'Rouge', hex: '#e05252'},
    {name: 'Teal', hex: '#2fb3a8'},
    {name: 'Violet', hex: '#9b6dd8'},
    {name: 'Rose', hex: '#e36fb8'},
    {name: 'Blanc', hex: '#e8e8e8'},
    {name: 'Jaune', hex: '#e8d44a'},
];

// Curated list of cities recognised by the Aladhan timingsByCity endpoint.
// Sorted by country (alphabetical, French), then by city within country.
const CITIES = [
    // Afghanistan
    {city: 'Herat', country: 'Afghanistan'},
    {city: 'Jalalabad', country: 'Afghanistan'},
    {city: 'Kabul', country: 'Afghanistan'},
    {city: 'Kandahar', country: 'Afghanistan'},
    {city: 'Mazar-i-Sharif', country: 'Afghanistan'},
    // Afrique du Sud
    {city: 'Cape Town', country: 'South Africa'},
    {city: 'Durban', country: 'South Africa'},
    {city: 'Johannesburg', country: 'South Africa'},
    // Albanie
    {city: 'Shkodra', country: 'Albania'},
    {city: 'Tirana', country: 'Albania'},
    // Algérie
    {city: 'Algiers', country: 'Algeria'},
    {city: 'Annaba', country: 'Algeria'},
    {city: 'Batna', country: 'Algeria'},
    {city: 'Bejaia', country: 'Algeria'},
    {city: 'Blida', country: 'Algeria'},
    {city: 'Constantine', country: 'Algeria'},
    {city: 'Oran', country: 'Algeria'},
    {city: 'Setif', country: 'Algeria'},
    {city: 'Sidi Bel Abbes', country: 'Algeria'},
    {city: 'Tlemcen', country: 'Algeria'},
    // Allemagne
    {city: 'Berlin', country: 'Germany'},
    {city: 'Cologne', country: 'Germany'},
    {city: 'Frankfurt', country: 'Germany'},
    {city: 'Hamburg', country: 'Germany'},
    {city: 'Munich', country: 'Germany'},
    // Arabie saoudite
    {city: 'Abha', country: 'Saudi Arabia'},
    {city: 'Buraidah', country: 'Saudi Arabia'},
    {city: 'Dammam', country: 'Saudi Arabia'},
    {city: 'Ha\'il', country: 'Saudi Arabia'},
    {city: 'Hofuf', country: 'Saudi Arabia'},
    {city: 'Jeddah', country: 'Saudi Arabia'},
    {city: 'Jubail', country: 'Saudi Arabia'},
    {city: 'Khobar', country: 'Saudi Arabia'},
    {city: 'Mecca', country: 'Saudi Arabia'},
    {city: 'Medina', country: 'Saudi Arabia'},
    {city: 'Najran', country: 'Saudi Arabia'},
    {city: 'Riyadh', country: 'Saudi Arabia'},
    {city: 'Tabuk', country: 'Saudi Arabia'},
    {city: 'Taif', country: 'Saudi Arabia'},
    {city: 'Yanbu', country: 'Saudi Arabia'},
    // Argentine
    {city: 'Buenos Aires', country: 'Argentina'},
    {city: 'Cordoba', country: 'Argentina'},
    // Australie
    {city: 'Melbourne', country: 'Australia'},
    {city: 'Perth', country: 'Australia'},
    {city: 'Sydney', country: 'Australia'},
    // Autriche
    {city: 'Graz', country: 'Austria'},
    {city: 'Vienna', country: 'Austria'},
    // Azerbaïdjan
    {city: 'Baku', country: 'Azerbaijan'},
    // Bahreïn
    {city: 'Manama', country: 'Bahrain'},
    {city: 'Riffa', country: 'Bahrain'},
    // Bangladesh
    {city: 'Chittagong', country: 'Bangladesh'},
    {city: 'Dhaka', country: 'Bangladesh'},
    {city: 'Khulna', country: 'Bangladesh'},
    {city: 'Rajshahi', country: 'Bangladesh'},
    {city: 'Sylhet', country: 'Bangladesh'},
    // Belgique
    {city: 'Antwerp', country: 'Belgium'},
    {city: 'Brussels', country: 'Belgium'},
    {city: 'Liège', country: 'Belgium'},
    // Bosnie-Herzégovine
    {city: 'Banja Luka', country: 'Bosnia and Herzegovina'},
    {city: 'Mostar', country: 'Bosnia and Herzegovina'},
    {city: 'Sarajevo', country: 'Bosnia and Herzegovina'},
    // Brésil
    {city: 'Brasilia', country: 'Brazil'},
    {city: 'Rio de Janeiro', country: 'Brazil'},
    {city: 'São Paulo', country: 'Brazil'},
    // Brunei
    {city: 'Bandar Seri Begawan', country: 'Brunei'},
    // Bulgarie
    {city: 'Sofia', country: 'Bulgaria'},
    // Burkina Faso
    {city: 'Ouagadougou', country: 'Burkina Faso'},
    // Cameroun
    {city: 'Douala', country: 'Cameroon'},
    {city: 'Garoua', country: 'Cameroon'},
    {city: 'Yaoundé', country: 'Cameroon'},
    // Canada
    {city: 'Calgary', country: 'Canada'},
    {city: 'Montreal', country: 'Canada'},
    {city: 'Ottawa', country: 'Canada'},
    {city: 'Toronto', country: 'Canada'},
    {city: 'Vancouver', country: 'Canada'},
    // Chili
    {city: 'Santiago', country: 'Chile'},
    // Chine
    {city: 'Beijing', country: 'China'},
    {city: 'Guangzhou', country: 'China'},
    {city: 'Kashgar', country: 'China'},
    {city: 'Shanghai', country: 'China'},
    {city: 'Urumqi', country: 'China'},
    {city: 'Xining', country: 'China'},
    {city: 'Yinchuan', country: 'China'},
    // Chypre
    {city: 'Nicosia', country: 'Cyprus'},
    // Colombie
    {city: 'Bogota', country: 'Colombia'},
    // Corée du Sud
    {city: 'Seoul', country: 'South Korea'},
    // Côte d'Ivoire
    {city: 'Abidjan', country: 'Ivory Coast'},
    {city: 'Yamoussoukro', country: 'Ivory Coast'},
    // Danemark
    {city: 'Aarhus', country: 'Denmark'},
    {city: 'Copenhagen', country: 'Denmark'},
    // Egypte
    {city: 'Alexandria', country: 'Egypt'},
    {city: 'Aswan', country: 'Egypt'},
    {city: 'Asyut', country: 'Egypt'},
    {city: 'Cairo', country: 'Egypt'},
    {city: 'Damietta', country: 'Egypt'},
    {city: 'Faiyum', country: 'Egypt'},
    {city: 'Giza', country: 'Egypt'},
    {city: 'Hurghada', country: 'Egypt'},
    {city: 'Ismailia', country: 'Egypt'},
    {city: 'Luxor', country: 'Egypt'},
    {city: 'Mansoura', country: 'Egypt'},
    {city: 'Port Said', country: 'Egypt'},
    {city: 'Sharm El Sheikh', country: 'Egypt'},
    {city: 'Suez', country: 'Egypt'},
    {city: 'Tanta', country: 'Egypt'},
    // Émirats arabes unis
    {city: 'Abu Dhabi', country: 'United Arab Emirates'},
    {city: 'Ajman', country: 'United Arab Emirates'},
    {city: 'Al Ain', country: 'United Arab Emirates'},
    {city: 'Dubai', country: 'United Arab Emirates'},
    {city: 'Fujairah', country: 'United Arab Emirates'},
    {city: 'Ras Al Khaimah', country: 'United Arab Emirates'},
    {city: 'Sharjah', country: 'United Arab Emirates'},
    // Equateur
    {city: 'Quito', country: 'Ecuador'},
    // Espagne
    {city: 'Barcelona', country: 'Spain'},
    {city: 'Granada', country: 'Spain'},
    {city: 'Madrid', country: 'Spain'},
    // Estonie
    {city: 'Tallinn', country: 'Estonia'},
    // Etats-Unis
    {city: 'Charlotte', country: 'United States'},
    {city: 'Chicago', country: 'United States'},
    {city: 'Columbus', country: 'United States'},
    {city: 'Dallas', country: 'United States'},
    {city: 'Detroit', country: 'United States'},
    {city: 'Houston', country: 'United States'},
    {city: 'Indianapolis', country: 'United States'},
    {city: 'Jacksonville', country: 'United States'},
    {city: 'Los Angeles', country: 'United States'},
    {city: 'New York', country: 'United States'},
    {city: 'Philadelphia', country: 'United States'},
    {city: 'Phoenix', country: 'United States'},
    {city: 'San Antonio', country: 'United States'},
    {city: 'San Diego', country: 'United States'},
    {city: 'San Jose', country: 'United States'},
    // Ethiopie
    {city: 'Addis Ababa', country: 'Ethiopia'},
    // Finlande
    {city: 'Helsinki', country: 'Finland'},
    {city: 'Tampere', country: 'Finland'},
    // France
    {city: 'Lyon', country: 'France'},
    {city: 'Marseille', country: 'France'},
    {city: 'Nice', country: 'France'},
    {city: 'Paris', country: 'France'},
    {city: 'Strasbourg', country: 'France'},
    // Géorgie
    {city: 'Tbilisi', country: 'Georgia'},
    // Grèce
    {city: 'Athens', country: 'Greece'},
    {city: 'Thessaloniki', country: 'Greece'},
    // Guinée
    {city: 'Conakry', country: 'Guinea'},
    {city: 'Kankan', country: 'Guinea'},
    // Hongrie
    {city: 'Budapest', country: 'Hungary'},
    // Inde
    {city: 'Ahmedabad', country: 'India'},
    {city: 'Bangalore', country: 'India'},
    {city: 'Bhopal', country: 'India'},
    {city: 'Chennai', country: 'India'},
    {city: 'Delhi', country: 'India'},
    {city: 'Hyderabad', country: 'India'},
    {city: 'Jaipur', country: 'India'},
    {city: 'Kanpur', country: 'India'},
    {city: 'Kolkata', country: 'India'},
    {city: 'Lucknow', country: 'India'},
    {city: 'Mumbai', country: 'India'},
    {city: 'Nagpur', country: 'India'},
    {city: 'Pune', country: 'India'},
    {city: 'Srinagar', country: 'India'},
    {city: 'Surat', country: 'India'},
    // Indonésie
    {city: 'Bandung', country: 'Indonesia'},
    {city: 'Denpasar', country: 'Indonesia'},
    {city: 'Jakarta', country: 'Indonesia'},
    {city: 'Makassar', country: 'Indonesia'},
    {city: 'Malang', country: 'Indonesia'},
    {city: 'Medan', country: 'Indonesia'},
    {city: 'Padang', country: 'Indonesia'},
    {city: 'Palembang', country: 'Indonesia'},
    {city: 'Semarang', country: 'Indonesia'},
    {city: 'Surabaya', country: 'Indonesia'},
    // Irak
    {city: 'Baghdad', country: 'Iraq'},
    {city: 'Basra', country: 'Iraq'},
    {city: 'Erbil', country: 'Iraq'},
    {city: 'Hillah', country: 'Iraq'},
    {city: 'Karbala', country: 'Iraq'},
    {city: 'Kirkuk', country: 'Iraq'},
    {city: 'Mosul', country: 'Iraq'},
    {city: 'Najaf', country: 'Iraq'},
    {city: 'Nasiriyah', country: 'Iraq'},
    // Iran
    {city: 'Ahvaz', country: 'Iran'},
    {city: 'Ardabil', country: 'Iran'},
    {city: 'Bandar Abbas', country: 'Iran'},
    {city: 'Hamadan', country: 'Iran'},
    {city: 'Isfahan', country: 'Iran'},
    {city: 'Karaj', country: 'Iran'},
    {city: 'Kerman', country: 'Iran'},
    {city: 'Kermanshah', country: 'Iran'},
    {city: 'Mashhad', country: 'Iran'},
    {city: 'Qom', country: 'Iran'},
    {city: 'Rasht', country: 'Iran'},
    {city: 'Shiraz', country: 'Iran'},
    {city: 'Tabriz', country: 'Iran'},
    {city: 'Tehran', country: 'Iran'},
    {city: 'Urmia', country: 'Iran'},
    {city: 'Yazd', country: 'Iran'},
    {city: 'Zahedan', country: 'Iran'},
    // Irlande
    {city: 'Dublin', country: 'Ireland'},
    // Israël
    {city: 'Acre', country: 'Israel'},
    {city: 'Haifa', country: 'Israel'},
    {city: 'Jerusalem', country: 'Israel'},
    {city: 'Nazareth', country: 'Israel'},
    {city: 'Tel Aviv', country: 'Israel'},
    // Italie
    {city: 'Milan', country: 'Italy'},
    {city: 'Naples', country: 'Italy'},
    {city: 'Rome', country: 'Italy'},
    // Japon
    {city: 'Nagoya', country: 'Japan'},
    {city: 'Osaka', country: 'Japan'},
    {city: 'Tokyo', country: 'Japan'},
    // Jordanie
    {city: 'Amman', country: 'Jordan'},
    {city: 'Aqaba', country: 'Jordan'},
    {city: 'Irbid', country: 'Jordan'},
    {city: 'Jerash', country: 'Jordan'},
    {city: 'Madaba', country: 'Jordan'},
    {city: 'Zarqa', country: 'Jordan'},
    // Kazakhstan
    {city: 'Almaty', country: 'Kazakhstan'},
    {city: 'Astana', country: 'Kazakhstan'},
    // Kenya
    {city: 'Mombasa', country: 'Kenya'},
    {city: 'Nairobi', country: 'Kenya'},
    // Kosovo
    {city: 'Pristina', country: 'Kosovo'},
    // Koweït
    {city: 'Hawalli', country: 'Kuwait'},
    {city: 'Kuwait City', country: 'Kuwait'},
    {city: 'Salmiya', country: 'Kuwait'},
    // Kirghizistan
    {city: 'Bishkek', country: 'Kyrgyzstan'},
    // Liban
    {city: 'Baalbek', country: 'Lebanon'},
    {city: 'Beirut', country: 'Lebanon'},
    {city: 'Jounieh', country: 'Lebanon'},
    {city: 'Sidon', country: 'Lebanon'},
    {city: 'Tripoli', country: 'Lebanon'},
    {city: 'Tyre', country: 'Lebanon'},
    // Libye
    {city: 'Benghazi', country: 'Libya'},
    {city: 'Misrata', country: 'Libya'},
    {city: 'Tripoli', country: 'Libya'},
    {city: 'Zawiya', country: 'Libya'},
    // Macédoine du Nord
    {city: 'Skopje', country: 'North Macedonia'},
    // Malaisie
    {city: 'George Town', country: 'Malaysia'},
    {city: 'Ipoh', country: 'Malaysia'},
    {city: 'Johor Bahru', country: 'Malaysia'},
    {city: 'Kota Kinabalu', country: 'Malaysia'},
    {city: 'Kuala Lumpur', country: 'Malaysia'},
    {city: 'Kuching', country: 'Malaysia'},
    // Maldives
    {city: 'Addu City', country: 'Maldives'},
    {city: 'Malé', country: 'Maldives'},
    // Mali
    {city: 'Bamako', country: 'Mali'},
    {city: 'Timbuktu', country: 'Mali'},
    // Maroc
    {city: 'Agadir', country: 'Morocco'},
    {city: 'Al Hoceima', country: 'Morocco'},
    {city: 'Beni Mellal', country: 'Morocco'},
    {city: 'Casablanca', country: 'Morocco'},
    {city: 'Dakhla', country: 'Morocco'},
    {city: 'El Jadida', country: 'Morocco'},
    {city: 'Errachidia', country: 'Morocco'},
    {city: 'Fes', country: 'Morocco'},
    {city: 'Guelmim', country: 'Morocco'},
    {city: 'Ifrane', country: 'Morocco'},
    {city: 'Kenitra', country: 'Morocco'},
    {city: 'Khouribga', country: 'Morocco'},
    {city: 'Laayoune', country: 'Morocco'},
    {city: 'Larache', country: 'Morocco'},
    {city: 'Marrakech', country: 'Morocco'},
    {city: 'Meknes', country: 'Morocco'},
    {city: 'Mohammedia', country: 'Morocco'},
    {city: 'Nador', country: 'Morocco'},
    {city: 'Ouarzazate', country: 'Morocco'},
    {city: 'Oujda', country: 'Morocco'},
    {city: 'Rabat', country: 'Morocco'},
    {city: 'Safi', country: 'Morocco'},
    {city: 'Settat', country: 'Morocco'},
    {city: 'Tangier', country: 'Morocco'},
    {city: 'Taza', country: 'Morocco'},
    {city: 'Tetouan', country: 'Morocco'},
    // Mauritanie
    {city: 'Nouadhibou', country: 'Mauritania'},
    {city: 'Nouakchott', country: 'Mauritania'},
    // Mexique
    {city: 'Guadalajara', country: 'Mexico'},
    {city: 'Mexico City', country: 'Mexico'},
    {city: 'Monterrey', country: 'Mexico'},
    // Moldavie
    {city: 'Chisinau', country: 'Moldova'},
    // Monténégro
    {city: 'Podgorica', country: 'Montenegro'},
    // Mozambique
    {city: 'Maputo', country: 'Mozambique'},
    // Népal
    {city: 'Kathmandu', country: 'Nepal'},
    // Niger
    {city: 'Niamey', country: 'Niger'},
    // Nigéria
    {city: 'Abuja', country: 'Nigeria'},
    {city: 'Ibadan', country: 'Nigeria'},
    {city: 'Kaduna', country: 'Nigeria'},
    {city: 'Kano', country: 'Nigeria'},
    {city: 'Lagos', country: 'Nigeria'},
    // Norvège
    {city: 'Bergen', country: 'Norway'},
    {city: 'Oslo', country: 'Norway'},
    // Nouvelle-Zélande
    {city: 'Auckland', country: 'New Zealand'},
    // Oman
    {city: 'Muscat', country: 'Oman'},
    {city: 'Salalah', country: 'Oman'},
    {city: 'Sohar', country: 'Oman'},
    // Ouganda
    {city: 'Kampala', country: 'Uganda'},
    // Ouzbékistan
    {city: 'Samarkand', country: 'Uzbekistan'},
    {city: 'Tashkent', country: 'Uzbekistan'},
    // Pakistan
    {city: 'Faisalabad', country: 'Pakistan'},
    {city: 'Gujranwala', country: 'Pakistan'},
    {city: 'Hyderabad', country: 'Pakistan'},
    {city: 'Islamabad', country: 'Pakistan'},
    {city: 'Karachi', country: 'Pakistan'},
    {city: 'Lahore', country: 'Pakistan'},
    {city: 'Multan', country: 'Pakistan'},
    {city: 'Peshawar', country: 'Pakistan'},
    {city: 'Quetta', country: 'Pakistan'},
    {city: 'Rawalpindi', country: 'Pakistan'},
    // Palestine
    {city: 'Bethlehem', country: 'Palestine'},
    {city: 'Gaza', country: 'Palestine'},
    {city: 'Hebron', country: 'Palestine'},
    {city: 'Jenin', country: 'Palestine'},
    {city: 'Jericho', country: 'Palestine'},
    {city: 'Nablus', country: 'Palestine'},
    {city: 'Ramallah', country: 'Palestine'},
    // Pays-Bas
    {city: 'Amsterdam', country: 'Netherlands'},
    {city: 'Rotterdam', country: 'Netherlands'},
    {city: 'The Hague', country: 'Netherlands'},
    // Pérou
    {city: 'Lima', country: 'Peru'},
    // Philippines
    {city: 'Cotabato', country: 'Philippines'},
    {city: 'Manila', country: 'Philippines'},
    {city: 'Zamboanga', country: 'Philippines'},
    // Pologne
    {city: 'Krakow', country: 'Poland'},
    {city: 'Warsaw', country: 'Poland'},
    {city: 'Wroclaw', country: 'Poland'},
    // Portugal
    {city: 'Lisbon', country: 'Portugal'},
    {city: 'Porto', country: 'Portugal'},
    // Qatar
    {city: 'Al Rayyan', country: 'Qatar'},
    {city: 'Doha', country: 'Qatar'},
    // République tchèque
    {city: 'Prague', country: 'Czech Republic'},
    // Roumanie
    {city: 'Bucharest', country: 'Romania'},
    // Royaume-Uni
    {city: 'Birmingham', country: 'United Kingdom'},
    {city: 'Bradford', country: 'United Kingdom'},
    {city: 'Liverpool', country: 'United Kingdom'},
    {city: 'London', country: 'United Kingdom'},
    {city: 'Manchester', country: 'United Kingdom'},
    // Russie
    {city: 'Grozny', country: 'Russia'},
    {city: 'Kazan', country: 'Russia'},
    {city: 'Moscow', country: 'Russia'},
    {city: 'Saint Petersburg', country: 'Russia'},
    {city: 'Ufa', country: 'Russia'},
    // Sénégal
    {city: 'Dakar', country: 'Senegal'},
    {city: 'Touba', country: 'Senegal'},
    // Serbie
    {city: 'Belgrade', country: 'Serbia'},
    // Sierra Leone
    {city: 'Freetown', country: 'Sierra Leone'},
    // Singapour
    {city: 'Singapore', country: 'Singapore'},
    // Somalie
    {city: 'Hargeisa', country: 'Somalia'},
    {city: 'Mogadishu', country: 'Somalia'},
    // Soudan
    {city: 'Khartoum', country: 'Sudan'},
    {city: 'Omdurman', country: 'Sudan'},
    {city: 'Port Sudan', country: 'Sudan'},
    // Sri Lanka
    {city: 'Colombo', country: 'Sri Lanka'},
    {city: 'Jaffna', country: 'Sri Lanka'},
    {city: 'Kandy', country: 'Sri Lanka'},
    // Suède
    {city: 'Gothenburg', country: 'Sweden'},
    {city: 'Malmö', country: 'Sweden'},
    {city: 'Stockholm', country: 'Sweden'},
    // Suisse
    {city: 'Geneva', country: 'Switzerland'},
    {city: 'Zurich', country: 'Switzerland'},
    // Syrie
    {city: 'Aleppo', country: 'Syria'},
    {city: 'Damascus', country: 'Syria'},
    {city: 'Hama', country: 'Syria'},
    {city: 'Homs', country: 'Syria'},
    {city: 'Latakia', country: 'Syria'},
    // Tadjikistan
    {city: 'Dushanbe', country: 'Tajikistan'},
    // Tanzanie
    {city: 'Dar es Salaam', country: 'Tanzania'},
    {city: 'Zanzibar', country: 'Tanzania'},
    // Tchad
    {city: 'N\'Djamena', country: 'Chad'},
    // Thaïlande
    {city: 'Narathiwat', country: 'Thailand'},
    {city: 'Pattani', country: 'Thailand'},
    {city: 'Yala', country: 'Thailand'},
    // Togo
    {city: 'Lomé', country: 'Togo'},
    // Tunisie
    {city: 'Bizerte', country: 'Tunisia'},
    {city: 'Gabes', country: 'Tunisia'},
    {city: 'Gafsa', country: 'Tunisia'},
    {city: 'Kairouan', country: 'Tunisia'},
    {city: 'Monastir', country: 'Tunisia'},
    {city: 'Sfax', country: 'Tunisia'},
    {city: 'Sousse', country: 'Tunisia'},
    {city: 'Tozeur', country: 'Tunisia'},
    {city: 'Tunis', country: 'Tunisia'},
    // Turkménistan
    {city: 'Ashgabat', country: 'Turkmenistan'},
    // Turquie
    {city: 'Adana', country: 'Turkey'},
    {city: 'Ankara', country: 'Turkey'},
    {city: 'Antalya', country: 'Turkey'},
    {city: 'Bursa', country: 'Turkey'},
    {city: 'Diyarbakir', country: 'Turkey'},
    {city: 'Eskisehir', country: 'Turkey'},
    {city: 'Gaziantep', country: 'Turkey'},
    {city: 'Istanbul', country: 'Turkey'},
    {city: 'Izmir', country: 'Turkey'},
    {city: 'Kayseri', country: 'Turkey'},
    {city: 'Konya', country: 'Turkey'},
    {city: 'Mersin', country: 'Turkey'},
    // Ukraine
    {city: 'Kyiv', country: 'Ukraine'},
    // Venezuela
    {city: 'Caracas', country: 'Venezuela'},
    // Vietnam
    {city: 'Ho Chi Minh City', country: 'Vietnam'},
    // Yémen
    {city: 'Aden', country: 'Yemen'},
    {city: 'Hodeidah', country: 'Yemen'},
    {city: 'Sanaa', country: 'Yemen'},
    {city: 'Taiz', country: 'Yemen'},
];

export default class SalatiPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage();

        const displayGroup = new Adw.PreferencesGroup({
            title: 'Affichage',
            description: 'Choisissez la langue et la couleur de la prochaine prière.',
        });
        const languageRow = new Adw.ComboRow({
            title: 'Langue',
            model: Gtk.StringList.new(LANGUAGES.map(l => l.name)),
        });
        const currentLang = settings.get_string('language');
        languageRow.selected = Math.max(0, LANGUAGES.findIndex(l => l.code === currentLang));
        languageRow.connect('notify::selected', () => {
            const code = LANGUAGES[languageRow.selected]?.code;
            if (code)
                settings.set_string('language', code);
        });
        displayGroup.add(languageRow);

        const colorRow = new Adw.ComboRow({
            title: 'Couleur de la prochaine prière',
            model: Gtk.StringList.new(PRESET_COLORS.map(c => c.name)),
        });
        const currentColor = settings.get_string('highlight-color');
        colorRow.selected = Math.max(0, PRESET_COLORS.findIndex(c => c.hex === currentColor));
        colorRow.connect('notify::selected', () => {
            const hex = PRESET_COLORS[colorRow.selected]?.hex;
            if (hex)
                settings.set_string('highlight-color', hex);
        });
        displayGroup.add(colorRow);
        page.add(displayGroup);

        const locationGroup = new Adw.PreferencesGroup({
            title: 'Emplacement',
            description: 'Choisissez une ville dans la liste ou saisissez vos coordonnées.',
        });
        const modeRow = new Adw.ComboRow({
            title: 'Type d’emplacement',
            model: Gtk.StringList.new(['Ville', 'Coordonnées']),
        });
        modeRow.selected = settings.get_string('location-mode') === 'coordinates' ? 1 : 0;
        locationGroup.add(modeRow);

        // === City search & list ===
        const searchRow = new Adw.EntryRow({
            title: 'Rechercher une ville ou un pays',
        });
        locationGroup.add(searchRow);

        // Track only the dynamically added city rows so we don't touch the
        // fixed rows (modeRow, searchRow, lat/long). Adwaita 1.10 does not
        // support nested PreferencesGroup instances inside another.
        const cityRows = [];
        const refreshCityList = () => {
            for (const row of cityRows)
                locationGroup.remove(row);
            cityRows.length = 0;

            const query = searchRow.text.toLowerCase().trim();
            let cities = CITIES;
            if (query)
                cities = cities.filter(({city, country}) =>
                    city.toLowerCase().includes(query) ||
                    country.toLowerCase().includes(query));

            const currentCity = settings.get_string('city').trim();
            const currentCountry = settings.get_string('country').trim();

            if (cities.length === 0) {
                const empty = new Adw.ActionRow({
                    title: 'Aucune correspondance',
                    sensitive: false,
                });
                cityRows.push(empty);
                locationGroup.add(empty);
                return;
            }

            const shown = cities.slice(0, MAX_RESULTS);
            for (const {city, country} of shown) {
                const row = new Adw.ActionRow({
                    title: city,
                    subtitle: country,
                    activatable: true,
                });
                if (city === currentCity && country === currentCountry) {
                    row.add_prefix(new Gtk.Image({
                        icon_name: 'object-select-symbolic',
                        valign: Gtk.Align.CENTER,
                    }));
                    row.subtitle = `${country} (sélectionné)`;
                }
                row.connect('activated', () => {
                    settings.set_string('city', city);
                    settings.set_string('country', country);
                    refreshCityList();
                });
                cityRows.push(row);
                locationGroup.add(row);
            }

            if (cities.length > MAX_RESULTS) {
                const remaining = cities.length - MAX_RESULTS;
                const moreRow = new Adw.ActionRow({
                    title: `… ${remaining} autre${remaining > 1 ? 's' : ''} ville${remaining > 1 ? 's' : ''}. Affinez la recherche.`,
                    sensitive: false,
                });
                cityRows.push(moreRow);
                locationGroup.add(moreRow);
            }
        };

        searchRow.connect('changed', refreshCityList);
        settings.connect('changed::city', refreshCityList);
        settings.connect('changed::country', refreshCityList);
        refreshCityList();

        // === Coordinates ===
        const latitudeRow = new Adw.EntryRow({
            title: 'Latitude (-90 à 90)',
        });
        latitudeRow.text = String(settings.get_double('latitude'));
        latitudeRow.connect('changed', () => {
            const text = latitudeRow.text.trim();
            if (!text) {
                latitudeRow.text = String(settings.get_double('latitude'));
                return;
            }
            const value = Number(text.replace(',', '.'));
            if (Number.isFinite(value) && value >= -90 && value <= 90)
                settings.set_double('latitude', value);
            else
                latitudeRow.text = String(settings.get_double('latitude'));
        });
        locationGroup.add(latitudeRow);

        const longitudeRow = new Adw.EntryRow({
            title: 'Longitude (-180 à 180)',
        });
        longitudeRow.text = String(settings.get_double('longitude'));
        longitudeRow.connect('changed', () => {
            const text = longitudeRow.text.trim();
            if (!text) {
                longitudeRow.text = String(settings.get_double('longitude'));
                return;
            }
            const value = Number(text.replace(',', '.'));
            if (Number.isFinite(value) && value >= -180 && value <= 180)
                settings.set_double('longitude', value);
            else
                longitudeRow.text = String(settings.get_double('longitude'));
        });
        locationGroup.add(longitudeRow);

        const updateVisibility = () => {
            const useCoordinates = modeRow.selected === 1;
            searchRow.visible = !useCoordinates;
            for (const row of cityRows)
                row.visible = !useCoordinates;
            latitudeRow.visible = useCoordinates;
            longitudeRow.visible = useCoordinates;
            settings.set_string('location-mode', useCoordinates ? 'coordinates' : 'city');
        };
        modeRow.connect('notify::selected', updateVisibility);
        updateVisibility();

        // === Alarm group ===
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
            subtitle: settings.get_string('adhan-audio-file') || DEFAULT_AUDIO_SUBTITLE,
        });
        settings.connect('changed::adhan-audio-file', () => {
            audioRow.subtitle = settings.get_string('adhan-audio-file') || DEFAULT_AUDIO_SUBTITLE;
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
        const resetButton = new Gtk.Button({
            icon_name: 'edit-clear-symbolic',
            valign: Gtk.Align.CENTER,
            tooltip_text: 'Réinitialiser au fichier inclus',
        });
        resetButton.connect('clicked', () => {
            settings.set_string('adhan-audio-file', '');
        });
        audioRow.add_suffix(resetButton);
        alarmGroup.add(audioRow);

        page.add(locationGroup);
        page.add(alarmGroup);
        window.add(page);
    }
}
