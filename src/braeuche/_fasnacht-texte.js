// Texte der Bamlacher Fasnacht, alle selbst geschrieben (die echten Nummern des Bunten Abends kennen wir nicht):
// Zurufe am Umzug, die Zwiegespräche der „zwei Bohnesäck“ und die Meldungen der „BNN – Bamlacher Neuschti
// Noochrichte“. Alemannisch wie in sprueche.js; es geht ums Dorfleben im Spiel, nie um echte Personen.
// Aus den Vorräten wird je Runde gemischt (fester Zufall je Spieltag und Runde), damit Wiederholungen nicht gleich sind.
import { umZeit } from '../uhrzeit.js';

// Spielzeiten (Stunden): Umzug der Bohnewaggis und Bunter Abend der Kolpingsfamilie
export const ZEIT = { aufstellung: 13.5, abmarsch: 14 + 11 / 60, zugEnde: 15.5, einlass: 19.5, beginn: 20 + 11 / 60, abendEnde: 23.5 };

// ---------- Umzug ----------
export const LACHEN = ['Hahaha, i ha s überall!', 'Gääch berguff!', 'No meh! No meh!', 'Jetz han i s au im Chrage …', 'Wart numme, du Waggis!', 'Hihihi!',
  'Des gitt e Sauerei deheim!', 'Juhu, Räppli!', 'Do, i ha no e Ohr frei!', 'Ha, verwütscht!'];
export const SCHIMPFEN = ['He! Mi früsch gwäschene Hoor!', 'Du Sauchaib, du!', 'Des find i an Oschtere no im Hemd!', 'Pfui Deifel, i ha s im Muul!',
  'Wart, wenn i di verwütsch!', 'Mi Glüehwii! Alles voll Räppli!', 'So öbbis Frächs!', 'Jetz längt s aber!'];
export const SCHON = ['I ha scho gnueg, nimm e andere!', 'Scho widder ich?!', 'Bi mir isch nüt meh suuber, gang wiiter!'];
export const DANKE = ['Merci, Waggis!', 'E Orange! Danke!', 'Mmh, danke vielmol!', 'Juhu! Hesch no eini für mi Brüederli?', 'Dankschön!'];
export const BETTELN = ['Waggis, Waggis, gimmer e Orange!', 'Do ane! Do ane!', 'I will au eini!', 'Bitte, bitte e Orange!'];
const VERS_KURZ = 'Bamlach, gääch berguff, egal woher me chunnt!';
export const ZURUFE = ['Gääch!', 'Berguff!', 'Lueg, d Bohnewaggis!', 'Die Gugge isch widder schön schräg!', 'So e schöne Umzug hen mir!', 'Bohne, Bohne, Bohnesack!', 'Bellgernarre – tschudriuu!', VERS_KURZ,
  'Im Storche gits nochhär e Schorle.', 'Hüt z Obe isch Bunte Obe in de Halle!', 'Hesch die Nase gseh?'];
export const WARTEN = ['Wenn chömme si denn?', `${umZeit(ZEIT.abmarsch).replace('am', 'Am')} goht s los.`, 'I ha chalti Füeß.', 'Hesch d Gugge scho ghört?', 'Mir stöhn guet do, do gsehsch alles.'];
export const WAGGIS_RUFE = ['Gääch berguff!', 'Wo sin d Chinder?', 'Räppli, Räppli!', 'Hejo, Bamlach!', 'Wär will no?', 'Achtung, jetz gitts Räppli!'];
export const ZUGMEISTER = ['Kei Waggis ohni Larve! Chumm ane ans Wägeli.', 'Orange un Räppli gits bi mir am Wägeli.', 'Schön im Zug bliibe!',
  `${umZeit(ZEIT.abmarsch).replace('am', 'Am')} goht s los – kei Minute früehner!`];

// ---------- Die zwei Bohnesäck: [Sprecher 0/1, Text], die letzte Zeile ist die Pointe ----------
export const SAECK = [
  [[0, 'Säckli, weisch, wieso mir Bamlacher Bohnesäck heiße?'], [1, 'Will mir so vil Bohne hen?'], [0, 'Nai. Will bi uns immer öbbis usechunnt, wenn eine de Sack uffmacht.'], [1, 'Bohne?'], [0, 'Gschwätz.']],
  [[1, 'Bohni, bsoffe Auto fahre choschtet z Bamlach Ansehe.'], [0, 'Un bsoffe riite?'], [1, 'Isch erlaubt.'], [0, 'Wieso jetz des?'], [1, 'Will s Ross nüechter isch!']],
  [[0, 'De Blitzer an de Alte Wiistroß het mi verwütscht.'], [1, 'Wie schnäll bisch gsi?'], [0, 'Kei Ahnig. Aber uf em Foti lach i so schön –'], [0, '– i ha s grad als Passbild gno.']],
  [[1, 'Im Fueßgängertunnel z Rhiiwiiler goht e Geischt um.'], [0, 'Hesch en gseh?'], [1, 'Nai, aber ghört. Er het gjommeret: „Huuu … wenn chunnt ändlig de Zug?“'], [0, 'Des isch kei Geischt. Des isch e Pendlerin.']],
  [[0, 'Am Stationeweg het eine eme Chind de Schlitte klaut!'], [1, 'Des git fünf Ansehe Abzug.'], [0, 'Un wenn er en zruckbringt?'], [1, 'Drei widder druff.'], [0, 'Wie bi de Bank: Zwei bliibe immer hänge.']],
  [[1, 'D Ente im Kurpark z Bellge sin so dick wore.'], [0, 'Vo was?'], [1, 'Vom Diätbrot vo de Kurgäscht.'], [0, 'D Kurgäscht nämme ab, d Ente nämme zue.'], [1, 'So bliibt s Gwicht wenigschtens in de Gmeind.']],
  [[0, 'Uf em Golfplatz het eine mit em Minibagger e Loch grabe.'], [1, 'Un jetz?'], [0, 'Jetz hen si neunzäh Löcher.'], [1, 'Un?'], [0, 'S neunzähnt isch s einzig, wo jede trifft.']],
  [[1, 'E Kurgascht het mi gfrogt, wo s do zum Meer goht.'], [0, 'Un was hesch gsait?'], [1, 'Immer de Rhii abe.'], [1, 'Noch achthundert Kilometer links.']],
  [[0, 'D Bahn het gsait, de Zug z Rhiiwiiler chunnt hüt pünktlich.'], [1, 'Un, isch er?'], [0, 'Uf d Minute!'], [0, 'Numme am falsche Dag.']],
  [[1, 'I ha jetz fufzig Stempel im Dorfpass.'], [0, 'Was hesch defür mache müeße?'], [1, 'Iichaufe, Pflanze schleppe, Esse usfahre, Wäge zruckschiebe …'], [0, 'Also alles, was de deheim nie machsch.']],
  [[0, 'D Füürwehr het geschtert usrucke müeße.'], [1, 'Het s brennt?'], [0, 'Nai. Eine het am Grillplatz d Würscht vergässe.'], [1, 'Un?'], [0, 'Graucht het s trotzdem – d ganz Mannschaft, vor Wuet.']],
  [[1, 'Z Bellge am Rewe schiebe si d Iichaufswäge zruck. Ehrenamtlich!'], [0, 'Für was?'], [1, 'Für e Kappe.'], [0, 'Für e Kappe?! Deheim mach i s für nüt –'], [0, '– un chrieg no eins uf d Kappe.']],
  [[0, 'Z Bamlach derf jede in de Chilchturm uffe un lüte.'], [1, 'Au z Nacht am drü?'], [0, 'Eimol.'], [0, 'Nochhär kennt di s ganz Dorf. Mit Vorname.']],
  [[1, 'Bohni, wieso stoht de Storch uf em Storche uf eim Bei?'], [0, 'Wenn er s ander au no lupft, kheit er abe.'], [1, 'Falsch.'], [1, 'Er het de Stammtisch gseh un überleit, öb er abe soll.']],
  [[0, 'In de Sauna z Bellge hen si e nöie Uffguss: „Rhiinebel“.'], [1, 'Un, wie isch er?'], [0, 'Schmeckt wie de Rhii.'], [0, 'Bi Niedrigwasser.']],
  [[1, 'I bi mit em E-Auto uf Bellge gfahre.'], [0, 'Un?'], [1, 'Akku leer. Zmitts uf de Stroß.'], [0, 'Wär het di abgschleppt?'], [1, 'E Traktor. Mit Aahänger. Un Applaus vom ganze Dorf.']],
];
// An der Fasnacht werden die Bellinger („Bellger“) dauernd aufgezogen: je Abend ein Witz über sie, danach der Spottruf
// der Bamlacher, „Bellgernarre – tschudriuu!“ (den rufen nur die Bamlacher, um die Bellinger zu ärgern)
export const BELLGER = [
  [[1, 'Bohni, wie vil Bellger bruucht s, zum uf Bamlach uffe z laufe?'], [0, 'Kei Ahnig.'], [1, 'Kein. Die nämme de Bus.'], [0, 'Gääch berguff isch halt nüt für Kurgäscht!']],
  [[0, 'D Bellger hen ihr Rathus iigrüschtet.'], [1, 'Wird s renoviert?'], [0, 'Nai. Dass d Hemdglunki s nümm finde.'], [1, 'Un, het s gnützt?'], [0, 'Nai. Die sin eifach em Kurkonzert noch.']],
  [[1, 'Z Bellge unte hen si Nebel bis am Zehni.'], [0, 'Un mir z Bamlach?'], [1, 'Mir hen Sunne. Mir sähn d Bellger numme nit.'], [0, 'Des isch jo s Schöne dra.']],
  [[0, 'E Bellger het mi gfrogt, wie mer uf Bamlach chunnt.'], [1, 'Un, was hesch gsait?'], [0, 'Gääch berguff!'], [1, 'Un, isch er acho?'], [0, 'Nai. Er het unte in de Therme e Pause gmacht. Sit drei Wuche.']],
  [[1, 'Weisch, was e Bellger an de Fasnacht macht?'], [0, 'Nai?'], [1, 'Er goht im Nachthemd uf d Stroß.'], [0, 'Un an de andere Däg?'], [1, 'Au. Aber do merkt s keine – wäge de Kurgäscht im Bademantel.']],
  [[0, 'D Bellger sage, bi ihne sig s Wasser so gsund.'], [1, 'Stimmt jo au.'], [0, 'Drum trinke mir z Bamlach Wii.'], [1, 'Mir wänn jo nit z gsund wäre.']],
  [[1, 'D Bellger hen jetz e Uffzug vom Bahnhof ins Dorf.'], [0, 'Für d Kurgäscht?'], [1, 'Nai, für sich sälber.'], [0, 'Die chämte jo sunscht nie uf e grüene Zwiig – gschwiige uf Bamlach.']],
];
export const BELLGER_RUF = ['Bellgernarre –', 'tschudriuu!'];
// Der Bamlacher Fasnachtsvers (von Florian überliefert); der Narrenruf dazu: „Gääch – berguff!“
export const VERS = [VERS_KURZ, 'Lögsch nach Bellge, goht s bergab –', 'so sind ma lieber Bohnesack!', 'Bamlach, gääch berguff, egal woher ma chunnt!'];
export const SACK_NAMEN = ['Bohni', 'Säckli'];
export const SACK_START = [[0, 'Solli mitenand! Mir sin s widder:'], [1, 'D zwei Bohnesäck! Zuebunde, aber nit z bremse.']];
export const SACK_ENDE = [[0, 'So, Säckli, mir müen. D Schnuer drückt.'], [1, 'Bhüet ech – un bliibe suuber, es sin scho gnueg Räppli do!'], ...VERS.map((t, i) => [i % 2, t])];

// ---------- BNN: [Bild fürs Studio (Emoji), Schlagzeile, Meldung] ----------
export const BNN = [
  ['📸', 'Blitzer-Jubiläum', 'Bamlach. De Blitzer an de Alte Wiistroß het si tuusigschti Ufnahm gmacht. Uf em Bild: e Traktor mit vierzäh Sache. D Gmeind gratuliert.'],
  ['👻', 'Geist beschwert sich', 'Rhiiwiiler. De Tunnelgeischt het sich bi de Bahn beschwert: Wäge de vile Verspötige chönn er nümm pünktlich spuke.'],
  ['🦆', 'Enten im Streik', 'Bad Bellinge. D Ente im Kurpark sträike. Si fordere: Schluss mit Vollkornbrot, zruck zum Wißbrot. D Kurverwaltig prüeft.'],
  ['⛳', 'Rätselhaftes Loch', 'Golfplatz. Uf Bahn siebe isch e nöis Loch uftaucht, öbbe so groß wie e Minibagger. De Club meint: ändlig eis, wo au de Vorstand trifft.'],
  ['🧖', 'Kurgast wieder da', 'Bad Bellinge. E Kurgascht het sich z Bamlach verloffe un isch erscht noch drei Däg widder uftaucht – erholt wie no nie. D Therme nimmt s ins Programm.'],
  ['🚆', 'Zug pünktlich', 'Rhiiwiiler. E Zug isch geschtert uf d Minute pünktlich abgfahre. D Bahn entschuldigt sich: E paar Fahrgäscht sin no nit do gsi.'],
  ['🛷', 'Schlitten weg', 'Stationeweg. Scho widder isch e Schlitte verschwunde. Gsuecht wird e Person, wo sehr schnäll de Buck abe isch un debii „Juhu“ gruefe het.'],
  ['🚌', 'Bus wartet', 'Bamlach. De Bus het an de Haltstell zwei Stund uf e Fahrgascht gwartet. Denn het sich usegstellt: S isch e Plakat gsi.'],
  ['🪿', 'Storch will mitreden', 'Bamlach. De Storch uf em Storche het e Antrag gstellt: Er will au an de Stammtisch. D Wirtin sait: Erscht mit vollem Dorfpass.'],
  ['🎆', 'Dorfziel in Sicht', 'Bamlach. S Dorfziel isch fascht gschafft. Wenn alli no e bizzeli liefere, gits e Füürwerk überm Rhii. Z Frankriich mache si scho d Läde zue.'],
  ['🚲', 'Kinder regieren', 'Bamlach. D Kindergartechinder hen de Burgermeischter überstimmt: Ab sofort isch am Friitig Dreirad-Renne uf em Vorplatz.'],
  ['🔥', 'Scheibe in Paris?', 'Fasnachtsfüür. Bim Schiibeschlage isch e Schiibe bis uff Frankriich gfloge. Paris het Protescht iigleit, will aber wüsse, wie me des macht.'],
  ['🛒', 'Wagen auf Abwegen', 'Bad Bellinge. E Iichaufswage vom Rewe isch drei Kilometer wit wäg gfunde wore. De Wage sait, er heig numme emol s Dorf welle seh.'],
  ['🍇', 'Trauben verdunstet', 'Rebberg. Bi de Wiiläse sin vo zwölf Chischte Triibel elf im Storche acho. D zwölft heig sich unterwägs „verdunschtet“.'],
  ['🐴', 'Pferd bringt heim', 'Riitzentrum. E Ross het noch em Stammtisch elleini heimgfunde – mitsamt em Mensch obedruff. S Ross sait: Eine vo uns zwei het jo müeße nüechter bliibe.'],
  ['🍞', 'Brot-Rekord', 'Bamlach. Im Holzofe isch s gröscht Buurebrot vo de Gmeind bache wore. S het numme ei Fehler: Es goht nümm zum Ofe us.'],
  ['⛪', 'Glocken um drei', 'Bamlach. Öbber het z Nacht am drü d Chilcheglocke glütet. De Pfarrer sait: Wenigschtens emol eine, wo freiwillig in d Chilche chunnt.'],
  ['🏐', 'Winterpause', 'Grillplatz. D Beachvolleyballer mache Winterpause. Begründig: De Sand isch gfrore un de Ball het Angscht.'],
];
export const BNN_START = 'Solli mitenand! Do sin d BNN – d Bamlacher Neuschti Noochrichte. Alles wohr, s Meischt devo erfunde.';
export const BNN_WETTER = ['Un jetz s Wätter: Z Bamlach schneit s, z Rhiiwiiler au, un z Bellge het s im Thermalbad vierunddrißig Grad. Bliibe Si gsund!',
  'S Wätter: Morn wird s wie hüt, numme e Dag spöter. Für Aschermittwuch isch Kopfweh agseit.',
  'S Wätter: Am Rhii Nebel, am Buck Schnee, in de Halle heiß. Gueti Nacht – un gääch berguff!'];

// Meldungen über die Spieler:in selbst: was im Spielstand steht (ohne „er“ oder „sie“, der Name wird wiederholt)
// s: { name, done(id), n (Stempel), ansehen, geld, blitz (km/h), bsoffe, schlitten, scheibe (m), cheat, waggis }
export const BNN_EIGEN = [
  (s) => s.bsoffe && ['🍺', `${s.name} am Steuer`, `Bamlach. ${s.name} isch bsoffe am Stüür gsähne wore. S ganz Dorf schwätzt. Unse Tipp, ${s.name}: s nächscht Mol s Ross nämme – sell isch erlaubt!`],
  (s) => s.blitz > 0 && ['📸', `${s.name} geblitzt`, `Alti Wiistroß. ${s.name} isch mit ${Math.round(s.blitz)} Sache in de Blitzer gfahre. De Blitzer het nochhär e Autogramm welle.`],
  (s) => s.schlitten && ['🛷', 'Schlitten-Affäre', `Stationeweg. ${s.name} het eme Chind de Schlitte klaut. D Redaktion meint: Pfui! Un frogt: Wie schnäll isch er gloffe, de Schlitte?`],
  (s) => s.ansehen < 0 && ['😈', 'Dorfschreck der Woche', `Bamlach. Dorfschreck vo de Wuche isch ${s.name}. D Gmeind überleit, öb si am Ortsiigang e Warnschild ufstellt.`],
  (s) => s.ansehen >= 250 && ['🏅', `${s.name} ist Urgestein`, `Bamlach. ${s.name} isch jetz Urgestein. De Burgermeischter het Angscht um si Poschte un grüeßt scho vo wiitem.`],
  (s) => s.done('weinlese') && ['🍇', 'Lesehilfe mit Durst', `Rebberg. ${s.name} het bi de Wiiläse ghulfe. D Reblüt sage danke – un zelle sither d Triibel zweimol.`],
  (s) => s.done('hole-in-one') && ['⛳', 'Hole-in-One', `Golfplatz. ${s.name} het e Hole-in-One gschafft. De Ball sait, er heig sich verloffe.`],
  (s) => s.done('entenfuetterung') && ['🦆', 'Ehrenente', `Kurpark. D Ente hen ${s.name} zum Ehremitglied gmacht. Begründig: bringt Brot, schwätzt wenig.`],
  (s) => s.done('ehrenamt') && ['🚒', 'Neu bei der Feuerwehr', `Bamlach. ${s.name} isch jetz bi de Füürwehr. Erschte Iisatz: de eige Grill.`],
  (s) => s.done('saunagang') && ['🧖', 'In der Sauna gesehen', `Bad Bellinge. ${s.name} isch in de Sauna gsähne wore. Meh sage mir nit. Aber gsähne hen mir s.`],
  (s) => s.done('andacht') && ['🔔', 'Geläut im Dorf', `Bamlach. ${s.name} het in de Chilche glütet. Drei Bamlacher sin vor Schreck katholisch wore. Si sin s scho gsi.`],
  (s) => s.done('kurkonzert') && ['🎺', 'Applaus für den Applaus', `Kurpark. ${s.name} het bim Kurkonzert so lut klatscht, dass sich de Dirigent umdrüllt un verbeugt het – vor ${s.name}.`],
  (s) => s.scheibe > 100 && ['🔥', 'Weiter Wurf', `Fasnachtsfüür. ${s.name} het e Schiibe ${Math.round(s.scheibe)} Meter wit gschlage. D Schiibe wird no gsuecht, ${s.name} au.`],
  (s) => s.cheat > 0 && ['💶', 'Rätselhaftes Geld', `Bamlach. Im Dorf isch Gäld uftaucht, wo keine verdient het. D Spur füehrt zu ${s.name}. D Redaktion sait numme: Mir hen nüt gsähne. Hüt.`],
  (s) => s.geld >= 150 && ['👛', 'Dicker Geldbeutel', `Halle. ${s.name} het ${Math.round(s.geld)} Euro im Gäldbüttel. D Kolpingsfamilie erinneret: D Theke isch hinte rächts.`],
  (s) => s.waggis && ['🎭', 'Räppli bis Ostern', `Bamlach. ${s.name} isch hüt Mittag als Waggis dur s Dorf. D Räppli findet me no an Oschtere – un zwar überall.`],
  (s) => s.n >= 25 && ['📜', 'Stempel-Rekord', `Bamlach. ${s.name} het scho ${s.n} Stempel im Dorfpass. S Dorf frogt sich, wenn ${s.name} eigentlich schloft.`],
  (s) => s.n < 6 && ['👋', 'Neu im Dorf', `Bamlach. Neu im Dorf: ${s.name}, erscht ${s.n} Stempel im Dorfpass. D Redaktion sait: Des wird scho – z Bamlach het no jede öbbis z tue gfunde.`],
  (s) => ['🪑', 'Im Publikum entdeckt', `Halle. Hüt z Obe im Publikum: ${s.name}. Klatscht bis jetz ganz ordentlich. Mir beobachte des wiiter.`],
];

// ---------- Ansager:in ----------
export const ANSAGE = {
  einlass: [`Nämme Platz, glii goht s los! ${umZeit(ZEIT.beginn).replace('am', 'Am')}, kei Sekunde früehner.`, 'An de Theke gits Bier un Fasnachtschüechli – no isch Zit!', 'Gääch! … I ha gsait: GÄÄCH!'],
  gugge: 'Mached Platz, mached Lärm: Do chunnt d Gugge!',
  guggeEnde: 'E Applaus für unsi Gugge! Schräg isch nit falsch – schräg isch Absicht!',
  saeck: 'Jetz wird s eng uf de Bühni: d zwei Bohnesäck!',
  bnn: 'Rueh im Saal! Jetz chömme d Noochrichte – d BNN!',
  finale: 'Alli uf d Bühni! Des isch er gsi, de Bunt Obe vo de Kolpingsfamilie!',
  vers: VERS_KURZ,
  narri: ['E dreifachs Gääch –', 'Gääch –', 'Un no eimol: Gääch –'],
  pause: ['Churzi Pause! Glii goht s vo vorne los – für alli, wo z spot cho sin.', 'Zit für e Schorle. In e paar Minute chunnt d Gugge widder!'],
  schluss: 'Des isch s gsi für hüt. Chömme guet heim – un morn widder!',
};
export const PUBLIKUM = ['Pssst!', 'Nonig klatsche!', 'Schsch, mir verstöhn nüt!'];
export const WIRT = ['E Bier oder e Chüechli?', 'Proscht – gääch berguff!', 'Frisch us em Fett – d Chüechli sin no warm.'];

// Festkalender (feste.js): was der Ausrufer ruft (er setzt „Bekanntmachung!“ davor)
const gross = (s) => s.replace(/^./, (c) => c.toUpperCase());
export const AUSRUF = {
  bohnewaggis: `${gross(umZeit(ZEIT.abmarsch))}: D Bohnewaggis ziehn mit de Gugge durchs Dorf! Ufstellig ab ${umZeit(ZEIT.aufstellung).replace('am ', '')} an de Halle am Brückleweg!`,
  fasnachtsabend: `Hüt z Obe ${umZeit(ZEIT.beginn)}: Bunte Fasnachtsobe vo de Kolpingsfamilie in de Halle! Mit Gugge, de zwei Bohnesäck un de BNN. Iilass ab ${umZeit(ZEIT.einlass).replace('am ', '')}!`,
};
