# Ideen & Todos

## Rahmenbedingungen

- Das Rathaus ist nur noch ein Gebäude, kein geöffnetes Amt. Keine Aufgaben dort.
- Es gibt keine Polizei im Spiel.
- Die Rathausbesetzung beim Hemdglunki spielt nur vor dem Rathaus Bad Bellingen.

## Aufgaben (Quests)

Spieler bekommen Aufgaben, die beim Erfüllen der Bedingung als erledigt gelten.

Umgesetzt in `src/quests.js`: Aufgaben hängen an Aushängen in der Welt (gelbes „!“ darüber und auf der Minimap), E liest, Zahl/Klick nimmt an; J öffnet den Dorfpass mit Stempeln, Ansehen und Titelwahl (Titel erscheint im Multiplayer am Namensschild). Jede Aufgabe ist eine Datei in `src/quests/`. Eine Aufgabe gilt in ihrer Jahreszeit (`jahreszeit`), mit `'immer'` oder einer Liste auch in mehreren.

| # | Aufgabe | Beschreibung | Erledigt wenn … | Status |
|---|---------|--------------|-----------------|--------|
| 1 | Don't drink and drive | Fahre nach einem Bier oder Wein zu viel nach Hause. | man betrunken Auto fährt | erledigt |
| 2 | Nutze die Öffis | Fahr mit dem Bus. | man in den Bus steigt | erledigt |
| 3 | Man hilft sich aus | Bringe mit dem Gabelstapler Material in die Gärtnerei. | Material per Gabelstapler in der Gärtnerei abgeliefert | erledigt |
| 4 | Essen auf Rädern | Beim Metzger Fleisch kaufen und ins Altersheim bringen. | Fleisch vom Metzger im Altersheim abgegeben | erledigt |
| 5 | Andacht | In die Kirche oder die Kapelle gehen, um zu beten. | man in Kirche oder Kapelle betet | erledigt |
| 6 | Platzpflege | Mit dem Minibagger auf dem Golfplatz ein Loch buddeln. | Loch mit Minibagger auf dem Golfplatz gegraben | erledigt |
| 7 | Easy Rider | Einmal Motorrad fahren. | man auf ein Motorrad steigt und fährt | erledigt |
| 8 | Ehrenamt | Mit dem Feuerwehrauto die Feuertonne an der Baracke löschen. | Feuertonne per Feuerwehrauto gelöscht | erledigt |
| 9 | Kulturbanaus:in | Das Bäder- und Heimatmuseum besuchen. | man das Museum betritt | erledigt |
| 10 | Schlossherr:in | Zum Schloss gehen und auf den Rhein schauen. | man den Aussichtspunkt am Schloss erreicht | erledigt |
| 11 | Kindskopf | Auf der Schaukel schaukeln. | man schaukelt | erledigt |
| 12 | Elterntaxi | Ein Kind vom Kindergarten abholen und zur Schule oder nach Hause fahren. | Kind am Ziel abgesetzt | erledigt |
| 13 | Zu spät! | Vor dem Gong in der Schule sein. | Schule innerhalb des Zeitlimits erreicht | erledigt |
| 14 | Lehrling bei Kienzler | Mit dem Stapler Metallteile von der Halle zur Garage bringen. | Teile in der Garage abgeliefert | erledigt |
| 15 | Weinlese | Trauben im Rebberg sammeln und zum Storchen bringen. | Trauben im Storchen abgegeben | erledigt |
| 16 | Gärtnerei-Lieferung | Pflanzen aus der Gärtnerei auf den Friedhof oder ins Altersheim bringen. | Pflanzen am Ziel abgegeben | erledigt |
| 17 | Hole-in-One | Ein Loch auf dem Golfplatz spielen. | Ball eingelocht | erledigt |
| 18 | Matchball | Auf dem Tennisplatz einen Ball übers Netz schlagen. | Ball landet im gegnerischen Feld | erledigt |
| 19 | Grillmeister:in | Wurst beim Metzger kaufen und am Grillplatz grillen. | Wurst am Grillplatz gegrillt | erledigt |
| 20 | Camper:in | Am Camping-Kiosk Eis oder Schorle holen und am Rhein genießen. | Kiosk-Ware am Rheinufer verzehrt | erledigt |
| 21 | Raser:in | Auf der Autobahn ein bestimmtes Tempo erreichen. | Zieltempo auf der Autobahn erreicht | erledigt |
| 22 | Bahnfahrer:in | Mit dem Zug fahren. | man in den Zug steigt | erledigt |
| 23 | Ortskundig | Alle Ortsteile besuchen: Bamlach, Rheinweiler, Bad Bellingen. | alle Ortsteile betreten | erledigt |
| 24 | Pünktlich | Den Bus an der Haltestelle am Museum erwischen. | an der Museums-Haltestelle in den Bus gestiegen | erledigt |
| 25 | Kater | Nach dem Bier ausnüchtern, z. B. im Camping-Zelt schlafen. | betrunken geschlafen und nüchtern aufgewacht | erledigt |
| 26 | Stammgast | Im Storchen und in der Baracke je ein Bier trinken. | an beiden Orten ein Bier getrunken | erledigt |
| 27 | Nachbarschaftshilfe | Einen anderen Spieler im Auto mitnehmen (Multiplayer). | zwei Spieler im selben Fahrzeug gefahren | erledigt |
| 28 | Mutprobe | Einmal ganz durch den dunklen Fußgängertunnel unter der Bahn gehen, wo „de Tunnelgeischt“ haust (Hall, Zug über einem, Fledermaus). | zu Fuß am anderen Portal wieder heraus, ohne umzukehren | erledigt |
| 29 | Wocheneinkauf | Im Rewe in Bad Bellingen eine Einkaufstüte holen und den Senior:innen im Marienheim bringen. | Tüte im Hof des Marienheims abgegeben | erledigt |
| 30 | Einkaufswagen-Chip | Einen herumstehenden Einkaufswagen auf dem Rewe-Parkplatz zurück in die Box schieben. | Wagen in der Einkaufswagenbox | erledigt |
| 31 | Brezel-Frühstück | Butterbrezel bei der Bäckerei Armbruster kaufen und auf der Café-Terrasse essen. | Brezel auf der Terrasse gegessen | erledigt |
| 32 | Kühlkette | Mit dem roten Stapler eine Palette Leergut an der Rewe-Anlieferung vor das Rolltor bringen. | Palette vor dem Rolltor „Leergut“ abgesetzt | erledigt |
| 33 | Kurgast | Mit dem Bus bis zur Endhaltestelle „Thermalbad“ fahren und ins Becken steigen. | nach der Busfahrt in einem Becken der Balinea Thermen | erledigt |
| 34 | Sonnenschutz | Sonnencreme beim Rossmann kaufen und auf einer Liege im Badegarten eincremen. | auf einer Liege eingecremt | erledigt |
| 35 | Strömungskanal | Einmal ganz um die Insel in Becken B treiben. | volle Runde im Strömungskanal | erledigt |
| 36 | Saunagang | Erst ins Saunahaus, dann ins kalte Becken im Saunagarten. | beides nacheinander | erledigt |
| 37 | Wohnmobil-Urlaub | Ein Wohnmobil vom Stellplatz an der Therme zum Campingplatz fahren. | Wohnmobil auf dem Campingplatz | erledigt |
| 38 | Abenteuer-Golf | Alle 18 Bahnen im Kurpark spielen (unter Par: Bonus). | Runde komplett | erledigt |
| 39 | Entenfütterung | Brezel bei Armbruster kaufen und am Kurparkweiher die Enten füttern. | am Ufer verfüttert, Enten kommen angeschwommen | erledigt |
| 40 | Großer Spielplatz | Auf dem neuen Spielplatz „Wilde Wasser“ rutschen und schaukeln. | beides erledigt | erledigt |
| 41 | Kurlinie | Die ganze Buslinie von Rheinweiler Ort bis zum Thermalbad durchfahren, ohne auszusteigen. | an der Endhaltestelle angekommen | erledigt |
| 42 | Bad-Bellingen-Kenner:in | Kurpark, Thermen, Rewe, Wendeschleife, Rheinstraße und Rathaus besuchen. | alle sechs Orte besucht | erledigt |
| 43 | Kurkonzert | Beim Kurkonzert im Kurpark das Badnerlied ganz anhören und danach mitklatschen (Belohnung: Musikverein-Uniform). | ganz zugehört und im Applaus geklatscht (E) | erledigt |
| 44 | Hoch hinaus | Mit dem Aufzug an der Rheintreppe vom Kurpark hinauffahren und über den Steg zum Rathaus gehen. | oben am Rathaus angekommen | erledigt |
| 45 | Blitzlicht | Am neuen Blitzer auf der Kreisstraße vor Rewe und Rossmann vorbeirauschen (Titel Fotomodell). | mit mindestens 100 km/h geblitzt | erledigt |
| 46 | Am Stationenweg Schlittenfahren | Im Winter einen Schlitten im Fuhrpark kaufen (oder einem Kind klauen), am Abzweig des Stationenwegs aufsitzen und den verschneiten Feldweg hinunter bis zur Straße rodeln (Titel Schlittenflitzer:in). | oben aufgesessen und unten an der Straße angekommen | erledigt |
| 47 | Schiibe uff Frankriich | Im Winter am Fasnachtsfeuer westlich vom Grillplatz eine glühende Scheibe über Hang und Rhein bis nach Frankreich schlagen (Scheibenschlagen). Das Feuer brennt nur abends (18:10 Uhr bis Mitternacht). | Scheibe westlich der Mitte des Restrheins gelandet | erledigt |
| 48 | Fackelumzug | Im Winter an der Kiste der Feuerwehr vor der Halle Bamlach eine brennende Fackel nehmen (ab 17 Uhr, Abmarsch 17:30), zum Schibefüür-Platz mitlaufen und den Holzstoß anzünden (Titel Fackelträger:in, ein Punsch). | mitgelaufen und das Feuer angezündet | erledigt |
| 49 | Bohnewaggis | Im Winter beim Umzug (ab 13:30 Uhr, Abmarsch 14:11) am Leiterwägeli die Larve anziehen, Räppli werfen (R) und Kindern Orangen schenken (E). | 12 Zuschauer:innen eingeseift und 5 Orangen verschenkt | erledigt |
| 50 | Bunter Fasnachtsabend | Im Winter den Abend der Kolpingsfamilie in der Halle besuchen (Einlass 19:30, Beginn 20:11 Uhr): hinsetzen, klatschen (E), „Narro!“ rufen (R), bei der Gugge an die Gast-Pauke. | alle vier Programmpunkte ganz gesehen und mitgemacht | erledigt |
| 51 | Hemdglunki | Im Winter im Nachthemd vom Narrenbrunnen zum Rathaus Bad Bellingen ziehen (ab 18:30 Uhr), im Takt der Trommeln Lärm machen (R) und den Bürgermeister wecken. | bei der Schlüsselübergabe mitgemacht | erledigt |
| 52 | Osterbrunnen | Im Frühling Eier und Strohhasen auf dem Hofgut im St. Alban holen, die Eier ausblasen und bemalen lassen, Buchs und Blumen aus der Gärtnerei holen und den Dorfbrunnen schmücken. | der Brunnen österlich geschmückt ist | erledigt |
| 53 | Lichterfest | Im Sommer beim Lichterfest im Kurpark (ab 19 Uhr) Becher aufstellen oder anzünden und das Feuerwerk anschauen. | 150 Lichter und ein Feuerwerk aus dem Kurpark gesehen | erledigt |
| 54 | Rheinauenlauf | Im Frühling beim offiziellen Lauf am Vormittag (10 bis 12:30 Uhr) die 2,45-km-Runde durch die Rheinaue laufen und die Ausdauer einteilen. | beim offiziellen Lauf ins Ziel gekommen | erledigt |
| 55 | Straußi | Im Herbst in Männlins Straußi aushelfen (16 bis 23 Uhr): Besen raushängen, einschenken, Zwiebelwaie holen und servieren. | eine Schicht bedient | erledigt |
| 56 | Eigenes Rebstück | Für 150 € das Rebstück hinter dem Rebgärtle pachten, im Herbst lesen und an Männlins Trotte keltern lassen. | der erste eigene Wein im Keller am Rebhäusle liegt | erledigt |
| 57 | Eigene Straußi | Die Straußi am Rebhäusle in vier Stufen ausbauen (Besen 50 €, Tische und Bänke 100 €, Lichterkette 120 €, Holzofen 250 €). | alle vier Stufen gebaut | erledigt |
| 58 | Schlosser:in bei Kienzler | Das ganze Jahr: am Auftragsbrett in der Ladezone unter Tor 1 (7 bis 18 Uhr) ein Werkstück holen, an der Bandsäge aufs Maß schneiden, am Schweißtisch die Naht ziehen, an der Werkbank entgraten, mit dem Pritschenwagen ausliefern und montieren. Lohn nach Güte (3 bis 26 €). | ein Werkstück montiert | erledigt |
| 59 | Platzwart:in | Im Sommer an der Rezeption vom Campingplatz „Lug ins Land“ (8 bis 20 Uhr) eine Schicht aus drei Arbeiten machen: Wohnmobile einwinken, Zeltwiese mähen, Kiosk, Freibad-Aufsicht, Überdachung kurbeln, Tonnen, Fundsachen, Lagerfeuer. | mehr als die Hälfte der Schicht gut erledigt | erledigt |
| 60 | Gärtner:in | Das ganze Jahr: eine Schicht in der Gärtnerei Hugenschmidt arbeiten (8 bis 18 Uhr), drei Arbeiten, in jeder Jahreszeit andere (pikieren und beraten, Geranienkästen und Blumenkübel, Laub und Grabgestecke, Adventskranz und Christbäume). | Schicht mit mindestens zwei gelungenen Arbeiten | erledigt |

## Vereine

Jede Aufgabe gehört zu einem von neun Dorfvereinen und bringt dort Vereinspunkte. Mit dem ersten Punkt ist man dabei, dann geht es über fünf Ränge (jeder als Titel wählbar, bringt Ansehen), ganz oben hängt eine Urkunde im Dorfpass – dorthin kommt man nur mit wiederkehrenden Diensten. Je Spieltag hat jeder Verein einen Dienst des Tages mit doppeltem Lohn und doppelten Punkten.

| Verein | Ränge (unten → oben) | Aufgaben |
|--------|----------------------|----------|
| Feuerwehr | Anwärter:in → Kommandant:in | 8, 48 |
| Musikverein | Notenwart:in → Dirigent:in | 43, 53 |
| Kolpingsfamilie | Kolpinghelfer:in → Kolping-Vorsitz | 4, 29, 50 |
| Narrenzunft | Narresome → Zunftmeister:in | 47, 49, 51 |
| Sportvereine | Bankdrücker:in → Vereinslegende | 6, 17, 18, 38, 46, 54 |
| Rebleute | Erntehelfer:in → Weinkönig:in | 15, 26, 55, 56, 57 |
| Pfarrgemeinde | Kirchenbänkler:in → Pfarrgemeinderät:in | 5, 27 |
| Kur- und Bäderbetrieb | Badegast → Kurdirektor:in | 33–37, 39, 41, 42, 44 |
| Dorfgemeinschaft | Helfende Hand → Dorfälteste:r | 1–3, 7, 9–14, 16, 19–25, 28, 30–32, 40, 45, 52 |

## Feste nach Spielzeit

Feste hängen an der Spieluhr und kommen jeden Spieltag wieder, die Uhrzeiten sind Spielzeit.

| Jahreszeit | Fest | Uhrzeit | Ort |
|------------|------|---------|-----|
| Frühling | Rheinauenlauf | 10:00–12:30 | Startbogen unterm Schloss Rheinweiler |
| Sommer | Lichterfest (Feuerwerk 22:30 und 23:30) | 19:00–24:00 | Kurpark Bad Bellingen |
| Herbst | Männlins Straußi | 16:00–23:00 | Kirchstraße, Bamlach |
| Winter | Umzug der Bohnewaggis (Abmarsch 14:11) | 13:30–15:30 | Halle Bamlach |
| Winter | Fackelumzug (Abmarsch 17:30) | 17:00–18:15 | Halle Bamlach → Schibefüür-Platz |
| Winter | Fasnachtsfeuer mit Scheibenschlagen | 18:10–24:00 | Schibefüür-Platz |
| Winter | Hemdglunkiumzug (Abmarsch 18:45) | 18:30–20:00 | Narrenbrunnen → Rathaus Bad Bellingen |
| Winter | Bunter Fasnachtsabend (Beginn 20:11) | 19:30–23:30 | Halle Bamlach |

## Tag und Nacht

Ein Spieltag dauert 3 echte Stunden und ist für alle gleich: 115 Minuten Tag, 50 Minuten Abend (Sonnenuntergang bis Mitternacht), 15 Minuten tiefe Nacht. Sonnenauf- und -untergang je Jahreszeit: Frühling und Herbst 6:45/19:15, Sommer 5:30/21:30, Winter 8/17 Uhr. Abends gehen Fenster, Laternen und Scheinwerfer an, eine kleine Uhr sitzt über der Minimap.

## Ausrufer

In Bamlach und in Bad Bellingen geht von 6 Uhr bis Mitternacht je ein Dorfbüttel mit Schelle um. Er ruft laufende und bald beginnende Feste auf Alemannisch aus, sonst ab und zu die Uhrzeit; E: was heute noch kommt, das nächste Fest wird Ziel auf der Minimap. Dazu Meldungen fünf Minuten vor und zum Beginn und der Abschnitt „Heute in Bamlach“ im Dorfpass.

## Bestenlisten

Der Server führt je Disziplin eine Dorfliste, zu sehen im Dorfpass (J) und teils auf Ergebnistafeln neben den Spielen:

- Scheibenschlagen (Weite)
- Schlittenfahren am Stationenweg (Zeit)
- Abenteuer-Golf, 18 Bahnen (Schläge)
- Tennis (längster Ballwechsel)
- Rheinauenlauf (Zeit)
- Straußi (Umsatz einer Schicht)
- Gugge-Auftritt (Punkte)
- Schlosser:in (Güte des besten Werkstücks)

## Geld mit Ziel

Eigenes Rebstück mit Rebhäusle: Pacht 150 €, übers Jahr schneiden, binden, Laubarbeit (mehr Kisten, höhere Güte), im Herbst lesen und keltern lassen (4 € je Kiste). Den Wein verkauft man an den Storchen oder schenkt ihn in der eigenen Straußi aus:

| Stufe | Preis |
|-------|-------|
| Besen und Schankerlaubnis | 50 € |
| Tische und Bänke | 100 € |
| Lichterkette (abends bis 23 Uhr) | 120 € |
| Holzofen für Zwiebelwaie | 250 € |

Dauerstellplatz C20 auf dem Campingplatz beim Freibad, nach drei Schichten als Platzwart:in: Wohnwagen mit Namensschild in drei Stufen (90 €, 45 €, 30 €), darin kann man schlafen (zählt für „Kater“).

Arbeit mit Laufbahn: Schlosser:in (Azubi, Gesell:in, Meister:in mit Meisterstück vor der Halle), Gärtner:in (Aushilfe, Gärtner:in, Vorarbeiter:in, Gärtnermeister:in), Platzwart:in. Was man dabei schafft, bleibt im Dorf stehen: montierte Geländer, Anlehnbügel und Handläufe, sechs Blumenkübel, die je Jahreszeit umgepflanzt werden.

## Belohnungen

**Startempfehlung:** Stempelheft + Titel + eine Freischaltung pro Aufgabe.

### Freischaltungen
- Fahrzeuge: Nach „Easy Rider“ steht ein eigenes, schnelleres, spezielles Motorrad vor der Tür; nach „Man hilft sich aus“ darf man den Gabelstapler frei nutzen.
- Orte: Nach „Andacht“ öffnet der Kirchturm mit Aussicht, nach „Weinlese“ der Weinkeller.
- Schnellreise: Bushaltestellen und Bahnhöfe (Rheinweiler, Bad Bellingen) werden zu Teleportpunkten, sobald „Nutze die Öffis“ erledigt ist.

### Kosmetisch
- Kleidung für die Spielfigur: Feuerwehrhelm, Metzgerschürze, Golfmütze, Motorradjacke, Bademantel, Rewe-Kappe, Sonnenbrille, Saunahandtuch, Schiebermütze, Musikverein-Uniform (wählbar, sobald freigeschaltet).
- Fahrzeugfarben oder Hupen, z. B. das Storchen-Klappern als Hupe; dazu Rückwärts-Piepser, Aufguss-Zischen und Enten-Quaken, Lack Rewe-Rot und RVL-Blau.
- Titel neben dem Namen im Multiplayer: „Ehrenbürger“, „Stammgast“, „Grillmeister“.
- Aus den Bräuchen dazugekommen – Kleidung: Waggis-Larve, Narrenkappe, Hemdglunki-Nachthemd, Lampion am Stecken, Osterkranz, Laufshirt mit Startnummer, Winzerschürze.
- Hupen: Fasnachts-Rätsche, Gugge-Tusch, Topfdeckel-Scheppern.
- Titel: Fackelträger:in, Bohnewaggis, Stimmungskanone, Hemdglunki, Brunnenschmücker:in, Lichtermeister:in, Rheinauenläufer:in, Aushilfswirt:in, Rebbesitzer:in, Straußwirt:in, dazu die Vereinsränge.
- Aus den Tätigkeiten – Kleidung: Schweißerschürze, Platzwart-Polo, Strohhut mit Gärtnerschürze. Hupen: Flex, Trillerpfeife, Gießkanne. Titel: Schlosser:in, Schlossergesell:in, Schlossermeister:in, Platzwart:in, Gärtner:in.

### Dorf-Ansehen
- Ansehen-Punkte pro Aufgabe; ab bestimmten Stufen grüßen Fußgänger, der Bürgermeister überreicht einen Schlüssel oder es gibt ein Dorffest.
- Negatives Ansehen: Wer betrunken fährt, wird von Fußgängern beschimpft.

### Sammelbares
- Stempelheft / Dorfpass: ein Stempel pro Aufgabe, voller Pass bringt eine Belohnung.
- Postkarten mit einem Motiv pro Ort (z. B. echte Fotos aus Bamlach).

### Spielerisch
- Gutscheine: Freibier im Storchen, Freiessen beim Metzger.
- Dauerhafte Spuren in der Welt: Golfloch bleibt, Gärtnerei blüht mehr, Senioren im Altersheim winken.

### Multiplayer
- Bestenliste mit den meisten erledigten Aufgaben.
- Gemeinsame Dorfziele, z. B. 50 Lieferungen → Feuerwerk über dem Rhein.

## Ideen

-

## Todos

-
