import type { Verein } from './typen.ts';
/**
 * Namen der Fanszenen. Sie sind erfunden, beziehen sich aber auf den Verein: Spitzname, Farben, Wappentier, Viertel, Stadion oder Gründungsjahr.
 * Bekannte echte Gruppen gehören nicht hinein. Aufbau je Zeile: Kennung | Name | Bezug
 */
const LISTE = `
bayern|Isarbündnis 1900|Der Verein wurde 1900 in München gegründet, der Stadt an der Isar.
dortmund|Kollektiv Borsigplatz 1909|Am Borsigplatz wurde der Verein 1909 gegründet.
leverkusen|Werkself-Bündnis 1904|Werkself heißt die Mannschaft, weil der Verein 1904 aus dem Bayer-Werk entstand.
leipzig|Block Zentralstadion 2009|Der Verein besteht seit 2009 und spielt am Ort des alten Zentralstadions.
stuttgart|Brustring-Kollektiv 1893|Der rote Brustring gehört zum Trikot, 1893 ist das Gründungsjahr.
frankfurt|Mainadler 1899|Der Adler steht im Wappen, Frankfurt liegt am Main.
freiburg|Dreisam-Bündnis 1904|Am Fluss Dreisam stand lange das Stadion des Vereins.
hoffenheim|Kraichgau-Block 1899|Der Verein kommt aus dem Kraichgau und wurde 1899 gegründet.
mainz|Narrenblock 05|Mainz ist Fastnachtsstadt, die Mannschaft gilt als Karnevalsverein.
gladbach|Fohlenblock 1900|Die Mannschaft heißt seit den Sechzigern Fohlenelf.
bremen|Weserblock 1899|Das Weserstadion liegt direkt am Fluss.
augsburg|Fuggerstädter 1907|Augsburg ist die Stadt der Fugger.
union|Eiserne Schlosserjungs|Schlosserjungs hießen die Spieler früher wegen ihrer blauen Trikots, dazu der Ruf „Eisern Union“.
koeln|Hennes-Kollektiv 1948|Geißbock Hennes ist das Maskottchen, 1948 das Gründungsjahr.
hamburg|Rothosen-Bündnis 1887|Der Verein spielt in roten Hosen.
schalke|Königsblaue Knappen 1904|Königsblau ist die Vereinsfarbe, Knappen sind Bergleute.
elversberg|Kaiserlinde-Block 1907|Das Stadion heißt nach der Kaiserlinde.
paderborn|Paderquellen-Block 07|In Paderborn entspringt die Pader.
hertha|Dampfer-Kollektiv 1892|Der Verein ist nach einem Dampfer namens Hertha benannt.
bielefeld|Alm-Kollektiv 1905|Das Stadion heißt bei den Fans Alm.
bochum|Kollektiv Castroper Straße|An der Castroper Straße steht das Ruhrstadion.
braunschweig|Löwenbündnis 1895|Der Löwe steht im Wappen von Stadt und Verein.
cottbus|Lausitz-Kollektiv 1966|Cottbus liegt in der Lausitz, 1966 ist das Gründungsjahr.
darmstadt|Lilienblock 98|Die Mannschaft heißt wegen des Wappens die Lilien.
dresden|Kollektiv Elbflorenz 1953|Elbflorenz ist der Beiname von Dresden.
fuerth|Kleeblatt-Bündnis 1903|Das Kleeblatt ist das Wappen von Stadt und Verein.
hannover|Maschsee-Block 96|Das Stadion liegt am Maschsee.
heidenheim|Brenztal-Block 1846|Heidenheim liegt an der Brenz, 1846 steht im Vereinsnamen.
kaiserslautern|Betzenberg-Kollektiv 1900|Auf dem Betzenberg steht das Stadion.
karlsruhe|Fächerstädter 1894|Karlsruhe ist wie ein Fächer angelegt.
kiel|Störche von der Förde|Störche ist der Spitzname, Kiel liegt an der Förde.
magdeburg|Elbbündnis 1965|Magdeburg liegt an der Elbe, 1965 ist das Gründungsjahr.
nuernberg|Noris-Block 1900|Noris ist ein alter Name für Nürnberg.
osnabrueck|Lila-Weiße Brücke 1899|Lila und Weiß sind die Farben, das Stadion heißt Bremer Brücke.
stpauli|Kiezkollektiv Millerntor|Der Kiez ist das Viertel, das Millerntor das Stadion.
wolfsburg|Wölfe vom Mittellandkanal|Wölfe ist der Spitzname, Wolfsburg liegt am Mittellandkanal.
aachen|Tivoli-Kollektiv 1900|Das Stadion heißt Tivoli.
duisburg|Zebraherde 1902|Zebras heißt die Mannschaft wegen der gestreiften Trikots.
duesseldorf|Flingern-Bündnis 1895|Der Verein stammt aus dem Stadtteil Flingern.
essen|Hafenstraßen-Block 1907|An der Hafenstraße steht das Stadion.
grossaspach|Dorfklub-Kollektiv 1994|Dorfklub ist der Spitzname des Vereins.
havelse|Garbsener Block 1912|Havelse gehört zur Stadt Garbsen.
ingolstadt|Schanzer Bündnis 04|Schanzer ist der Spitzname der Ingolstädter.
fkoeln|Südstadt-Kollektiv 1948|Der Verein ist in der Kölner Südstadt zu Hause.
vkoeln|Höhenberg-Block 1904|Im Stadtteil Höhenberg steht das Stadion.
mannheim|Waldhof-Buben 1907|Waldhof-Buben hießen die Spieler schon in der Bundesliga.
meppen|Emsland-Block 1912|Meppen liegt im Emsland.
muenster|Bündnis Hammer Straße 1906|An der Hammer Straße steht das Stadion.
regensburg|Jahnblock Donau|Jahn steht im Vereinsnamen, Regensburg liegt an der Donau.
rostock|Kogge-Kollektiv 1965|Die Kogge ist das Wappen des Vereins.
saarbruecken|Ludwigspark-Block 1903|Das Stadion heißt Ludwigspark.
verl|Poststraßen-Block 1924|An der Poststraße liegt das Stadion.
wiesbaden|Halberg-Kollektiv 1926|Am Halberg in Taunusstein-Wehen spielte der Verein früher.
wuerzburg|Dallenberg-Block 1907|Am Dallenberg steht das Stadion.
tsv1860munich|Giesinger Löwen 1860|Der Löwe ist das Wappentier, Giesing das Viertel.
kickersoffenbach|Bieberer-Berg-Block 1901|Am Bieberer Berg steht das Stadion.
ssvulm|Donauspatzen 1846|Der Spatz ist das Wahrzeichen von Ulm.
erzgebirgeaue|Schachtkollektiv 1946|Der Verein ist im Bergbau verwurzelt und hieß lange Wismut Aue.
chemieleipzig|Leutzscher Holz|Leutzscher Holz ist das Waldstück am Stadion.
lokomotiveleipzig|Probstheidaer Block|Im Stadtteil Probstheida steht das Stadion.
carlzeissjena|Paradies-Bündnis 1903|Das Paradies ist der Park an der Saale beim Stadion.
rotweierfurt|Steigerwald-Block 1966|Das Stadion heißt Steigerwaldstadion.
chemnitzerfc|Himmelblaues Bündnis 1966|Himmelblau ist die Vereinsfarbe.
svbabelsberg|Karli-Kollektiv 03|Karli heißt das Karl-Liebknecht-Stadion.
rotweioberhausen|Kleeblatt-Block Niederrhein|Kleeblätter ist der Spitzname des Vereins.
wuppertalersv|Schwebebahn-Block 1954|Die Schwebebahn ist das Wahrzeichen der Stadt.
kfcuerdingen05|Grotenburg-Block 1905|Das Stadion heißt Grotenburg.
stuttgarterkickers|Blaue vom Degerloch|Die Blauen spielen auf der Waldau in Degerloch.
hessenkassel|Löwenblock Auestadion|Der Löwe ist das Wappentier, das Auestadion die Heimat.
sveintrachttrier05|Moselblock 1905|Das Moselstadion ist die Heimat des Vereins.
vfblubeck|Lohmühlen-Block 1919|An der Lohmühle steht das Stadion.
tennisborussiaberlin|Veilchen-Bündnis 1902|Veilchen heißt die Mannschaft wegen der Farbe Lila.
svsandhausen|Hardtwald-Block 1916|Am Hardtwald steht das Stadion.
fsvfrankfurt|Bornheimer Block 1899|Der Verein kommt aus dem Stadtteil Bornheim.
1fcschweinfurt|Schnüdel-Block 1905|Schnüdel ist der Spitzname der Schweinfurter.
arsenal|Cannon Collective 1886|Die Kanone ist das Wappen, der Verein entstand in einer Waffenfabrik.
astonvilla|Claret Lions 1874|Weinrot ist die Farbe, der Löwe das Wappentier.
bournemouth|Cherries Collective 1899|Cherries, die Kirschen, ist der Spitzname.
brentford|Bees of Griffin Park|Bees ist der Spitzname, Griffin Park das alte Stadion.
brightonhovealbion|Seagulls Collective 1901|Die Möwe ist das Wappentier.
chelsea|Blue Lions 1905|Blau ist die Farbe, der Löwe das Wappentier.
coventrycity|Sky Blue Elephants 1883|Himmelblau ist die Farbe, der Elefant steht im Wappen.
crystalpalace|Eagles of Selhurst|Eagles ist der Spitzname, Selhurst Park das Stadion.
everton|Toffee Collective 1878|Toffees ist der Spitzname.
fulham|Craven Cottagers 1879|Das Stadion heißt Craven Cottage.
hullcity|Amber Tigers 1904|Tigers heißt die Mannschaft wegen der Farben Schwarz und Bernstein.
ipswichtown|Tractor Collective 1878|Tractor Boys ist der Spitzname, Suffolk ist Bauernland.
leedsunited|White Rose Collective 1919|Die weiße Rose ist das Zeichen von Yorkshire.
liverpool|Liver Birds 1892|Der Liver Bird ist das Wappentier von Stadt und Verein.
manchestercity|Sky Blue Moon 1894|Himmelblau ist die Farbe, „Blue Moon“ das Lied der Fans.
manchesterunited|Newton Heath Devils|Red Devils ist der Spitzname, als Newton Heath wurde der Verein gegründet.
newcastleunited|Magpie Collective 1892|Magpies, die Elstern, ist der Spitzname.
nottinghamforest|Trentside Foresters 1865|Das Stadion liegt am Fluss Trent.
sunderland|Wearside Black Cats|Black Cats ist der Spitzname, Wear heißt der Fluss.
tottenhamhotspur|Cockerel Collective 1882|Der Hahn ist das Wappentier.
birminghamcity|Blue Noses 1875|Bluenoses heißen die Fans des Vereins.
blackburnrovers|Red Rose Rovers 1875|Die rote Rose von Lancashire steht im Wappen.
boltonwanderers|Trotters Collective 1874|Trotters ist der Spitzname.
bristolcity|Robins of Ashton Gate|Robins ist der Spitzname, Ashton Gate das Stadion.
burnley|Clarets of Turf Moor|Clarets ist der Spitzname, Turf Moor das Stadion.
cardiffcity|Bluebirds Collective 1899|Bluebirds ist der Spitzname.
charltonathletic|Valley Addicks 1905|Addicks ist der Spitzname, The Valley das Stadion.
derbycounty|Rams Collective 1884|Der Widder ist das Wappentier.
lincolncity|Imps of Sincil Bank|Der Kobold Lincoln Imp ist das Wahrzeichen der Stadt, Sincil Bank das Stadion.
norwichcity|Canary Collective 1902|Der Kanarienvogel ist das Wappentier.
middlesbrough|Teesside Smoggies 1876|Smoggies heißen die Leute aus der alten Industrieregion Teesside.
millwall|Lions of the Den|Der Löwe ist das Wappentier, The Den das Stadion.
portsmouth|Pompey Chimes 1898|Pompey ist der Spitzname, die Chimes das alte Lied der Fans.
prestonnorthend|Lilywhites of Deepdale|Lilywhites ist der Spitzname, Deepdale das Stadion.
queensparkrangers|Hoops of Loftus Road|Hoops steht für die Ringeltrikots, Loftus Road für das Stadion.
sheffieldunited|Blades of Bramall Lane|Blades, die Klingen, steht für die Stahlstadt, Bramall Lane für das Stadion.
southampton|St Mary's Saints 1885|Der Verein entstand in der Gemeinde St. Mary's.
stokecity|Potters Collective 1863|Potters, die Töpfer, steht für die Keramikstadt.
swanseacity|Swans of the Vetch|Der Schwan ist das Wappentier, Vetch Field war das Stadion.
watford|Hornets of Vicarage Road|Hornets ist der Spitzname, Vicarage Road das Stadion.
westbromwichalbion|Hawthorns Baggies 1878|Baggies ist der Spitzname, The Hawthorns das Stadion.
westhamunited|Thames Hammers 1895|Der Verein entstand 1895 in einer Werft an der Themse.
wolverhamptonwanderers|Molineux Pack 1877|Das Wolfsrudel spielt im Stadion Molineux.
wrexham|Red Dragons 1864|Der rote Drache ist das Zeichen von Wales.
leicestercity|Filbert Foxes 1884|Der Fuchs ist das Wappentier, an der Filbert Street stand das Stadion.
sheffieldwednesday|Hillsborough Owls 1867|Die Eule ist das Wappentier, Hillsborough das Stadion.
alaves|Peña Babazorra 1921|Babazorros, die Bohnenesser, ist der Spitzname der Leute aus Álava.
athleticbilbao|Peña Leones de San Mamés|Leones, die Löwen, ist der Spitzname, San Mamés das Stadion.
atleticomadrid|Peña Colchonera 1903|Colchoneros, die Matratzenmacher, heißt die Mannschaft wegen der Streifen.
barcelona|Penya Les Corts 1899|In Les Corts stand das Stadion vor dem Camp Nou.
celtavigo|Peña Olívica 1923|Olívica heißt die Stadt Vigo nach ihrem Olivenbaum.
deportivoacoruna|Peña Torre de Hércules 1906|Der Herkulesturm ist das Wahrzeichen von La Coruña.
elche|Peña del Palmeral 1923|Der Palmenhain von Elche ist Weltkulturerbe.
espanyol|Penya Sarrià 1900|Im Stadion Sarrià spielte der Verein bis 1997.
getafe|Peña Azulona 1983|Azulones heißt die Mannschaft wegen des dunklen Blaus.
levante|Penya Granota 1909|Granotes, die Frösche, ist der Spitzname.
malaga|Peña Boquerona La Rosaleda|Boquerones, die Sardellen, ist der Spitzname, La Rosaleda das Stadion.
osasuna|Peña Rojilla 1920|Rojillos, die Roten, ist der Spitzname.
racingsantander|Peña Verdiblanca del Sardinero|Grün und Weiß sind die Farben, El Sardinero das Stadion.
rayovallecano|Peña Franja de Vallecas|Die rote Schärpe ist das Trikot, Vallecas das Viertel.
realbetis|Peña Heliópolis 1907|Im Viertel Heliópolis steht das Stadion.
realmadrid|Peña Chamartín 1902|Im Stadtteil Chamartín steht das Stadion.
realsociedad|Peña Txuri-Urdin 1909|Txuri-urdin ist baskisch für Weiß und Blau.
sevilla|Peña Nervión 1890|Im Viertel Nervión steht das Stadion.
valencia|Penya Rat Penat 1919|Rat penat ist die Fledermaus aus dem Wappen.
villarreal|Penya Submarí Groc 1923|Das gelbe U-Boot ist der Spitzname.
cadiz|Peña Submarino Amarillo 1910|Das gelbe U-Boot ist der Spitzname.
zaragoza|Peña La Romareda 1932|La Romareda heißt das Stadion.
sportinggijon|Peña El Molinón 1905|El Molinón heißt das Stadion.
oviedo|Peña Carbayona 1926|Carbayones heißen die Leute aus Oviedo nach einer alten Eiche.
laspalmas|Peña Pío-Pío 1949|„Pío-pío“ rufen die Fans der Kanarienvögel.
tenerife|Peña Heliodoro 1922|Heliodoro Rodríguez López heißt das Stadion.
mallorca|Penya Bermellona 1916|Bermellones heißt die Mannschaft wegen der roten Trikots.
valladolid|Peña Pucela 1928|Pucela ist der Beiname von Valladolid.
granada|Peña Los Cármenes 1931|Los Cármenes heißt das Stadion.
girona|Penya Montilivi 1930|Montilivi heißt das Stadion.
eibar|Peña Ipurua 1940|Ipurua heißt das Stadion.
leganes|Peña Pepinera 1928|Pepineros, die Gurkenbauern, ist der Spitzname.
cordoba|Peña El Arcángel 1954|El Arcángel heißt das Stadion.
atalanta|Nerazzurri della Dea 1907|La Dea, die Göttin, ist der Spitzname.
bologna|Torri Rossoblù 1909|Die zwei Türme sind das Wahrzeichen von Bologna.
cagliari|Quattro Mori Rossoblù|Die vier Mohren stehen in der Flagge Sardiniens.
como|Lariani 1907|Lario ist der alte Name des Comer Sees.
fiorentina|Giglio Viola 1926|Die Lilie ist das Wappen, Violett die Farbe.
frosinone|Leoni Ciociari|Der Löwe ist das Wappentier, die Ciociaria die Region.
genoa|Grifone Rossoblù 1893|Der Greif ist das Wappentier.
intermilan|Biscione Nerazzurro 1908|Die Schlange ist das alte Zeichen Mailands und des Vereins.
juventus|Zebre Bianconere 1897|Das Zebra steht für die gestreiften Trikots.
lazio|Aquile Biancocelesti 1900|Der Adler ist das Wappentier.
lecce|Lupi del Salento|Der Wolf ist das Wappentier, der Salento die Region.
acmilan|Diavolo Rossonero 1899|Der Teufel ist das Zeichen des Vereins.
monza|Brianza Biancorossa 1912|Monza ist die Hauptstadt der Brianza.
napoli|Ciucci Azzurri 1926|Der Esel, ciuccio, ist das Maskottchen.
parma|Crociati Gialloblù 1913|Das Kreuz auf dem Trikot gab den Crociati den Namen.
roma|Lupa Giallorossa 1927|Die Wölfin ist das Wappentier.
sassuolo|Distretto Neroverde 1920|Schwarz und Grün sind die Farben, Sassuolo ist das Zentrum des Keramikbezirks.
torino|Toro Granata 1906|Der Stier ist das Wappentier, Granatrot die Farbe.
udinese|Zebrette Friulane 1896|Zebrette heißt die Mannschaft, Udine liegt im Friaul.
venezia|Leone Arancioneroverde 1907|Der Markuslöwe trägt hier die Farben Orange, Schwarz und Grün.
palermo|Aquile Rosanero 1900|Der Adler ist das Wappentier, Rosa und Schwarz sind die Farben.
sampdoria|Baciccia Blucerchiata 1946|Baciccia ist der Seemann im Wappen.
hellasverona|Mastini Gialloblù 1903|Mastini, die Doggen, ist der Spitzname.
pisa|Torre Nerazzurra 1909|Der Schiefe Turm steht neben dem Stadion.
bari|Galletti Biancorossi 1908|Der Hahn ist das Wappentier.
cesena|Cavallucci Bianconeri 1940|Das Seepferdchen ist das Wappentier.
modena|Canarini Gialloblù 1912|Canarini, die Kanarienvögel, ist der Spitzname.
cremonese|Tigri Grigiorosse 1903|Der Tiger ist das Zeichen, Grau und Rot sind die Farben.
catania|Elefanti Rossazzurri 1946|Der Elefant ist das Wahrzeichen von Catania.
salernitana|Ippocampi Granata 1919|Das Seepferdchen ist das Wappentier.
avellino|Lupi Irpini 1912|Der Wolf ist das Wappentier, Irpinien die Region.
vicenza|Lane Biancorosse 1902|Lane steht für die Wollstadt und das alte Lanerossi Vicenza.
livorno|Triglie Amaranto 1915|Triglie, die Meerbarben, ist der Spitzname.
ascoli|Picchi Bianconeri 1898|Der Specht ist das Wappentier.
benevento|Streghe Giallorosse 1929|Die Hexe ist das Zeichen von Benevent.
perugia|Grifoni Biancorossi 1905|Der Greif ist das Wappentier.
pescara|Delfini Biancazzurri 1936|Der Delfin ist das Wappentier.
angers|Kop Noir et Blanc 1919|Schwarz und Weiß sind die Farben.
auxerre|Kop Abbé-Deschamps 1905|Der Abt Deschamps gründete den Verein, das Stadion trägt seinen Namen.
brest|Kop des Ty-Zefs|Ty-Zefs ist der Spitzname der Leute aus Brest.
lehavre|Kop Ciel et Marine|Himmelblau und Marineblau sind die Farben.
lens|Gueules Noires 1906|Gueules noires, die schwarzen Gesichter, sind die Bergleute.
lille|Kop des Dogues 1944|Dogues, die Doggen, ist der Spitzname.
lorient|Kop des Merlus 1926|Merlus, die Seehechte, ist der Spitzname der Hafenstadt.
lyon|Lions de Gerland 1950|Der Löwe ist das Wappentier, Gerland das alte Stadion.
marseille|Phocéens 1899|Phokäer gründeten Marseille in der Antike.
monaco|Rocher Rouge et Blanc 1924|Der Fels ist das Wahrzeichen, Rot und Weiß sind die Farben.
nice|Aiglons de la Baie|Aiglons, die jungen Adler, ist der Spitzname, die Engelsbucht liegt vor der Stadt.
parisfc|Kop Charléty 1969|Im Stadion Charléty spielte der Verein viele Jahre.
parissaintgermain|Rouge et Bleu 1970|Rot und Blau sind die Farben.
rennes|Hermines 1901|Das Hermelin ist das Zeichen der Bretagne.
strasbourg|Cigognes 1906|Der Storch ist das Zeichen des Elsass.
toulouse|Violets de la Garonne|Violett ist die Farbe, die Garonne der Fluss.
nantes|Canaris 1943|Canaris, die Kanarienvögel, ist der Spitzname.
saintetienne|Verts du Forez|Grün ist die Farbe, das Forez die Region.
metz|Grenats de Lorraine 1932|Granatrot ist die Farbe, Lothringen die Region.
reims|Champagne Rouge et Blanc 1931|Reims liegt in der Champagne.
nancy|Chardons 1967|Die Distel ist das Wappen.
montpellier|Pailladins 1974|La Paillade heißt das Viertel mit dem Stadion.
sochaux|Lionceaux 1928|Der Löwe ist das Wappentier.
redstar|Étoile de Saint-Ouen 1897|Der rote Stern ist das Wappen, Saint-Ouen die Heimat.
ajax|Godenzonen 1900|Godenzonen, die Göttersöhne, ist der Spitzname.
feyenoord|Stadionclub Rotterdam-Zuid|De Stadionclub ist der Spitzname, der Süden Rotterdams die Heimat.
psveindhoven|Lichtstad 1913|Eindhoven ist die Lichtstadt, der Verein entstand bei Philips.
az|Kaasstad 1967|Alkmaar ist die Käsestadt.
twente|Tukkers 1965|Tukkers heißen die Leute aus Twente.
utrecht|Domstad 1970|Utrecht ist die Domstadt.
groningen|Trots van het Noorden 1971|Der Stolz des Nordens ist der Spitzname.
heerenveen|Pompeblêden 1920|Die roten Seerosenblätter der friesischen Flagge sind auf dem Trikot.
spartarotterdam|Kasteelheren 1888|Das Stadion heißt Het Kasteel, das Schloss.
adodenhaag|Ooievaars 1905|Der Storch ist das Wappentier.
willemii|Tricolores 1896|Tricolores heißt die Mannschaft wegen der Farben Rot, Weiß und Blau.
peczwolle|Blauwvingers 1910|Blaufinger heißen die Leute aus Zwolle.
goaheadeagles|Adelaarshorst 1902|De Adelaarshorst heißt das Stadion.
telstar|Witte Leeuwen 1963|Weiße Löwen ist der Spitzname.
benfica|Águias da Luz 1904|Der Adler ist das Wappentier, Estádio da Luz das Stadion.
sportingcp|Leões de Alvalade 1906|Der Löwe ist das Wappentier, Alvalade das Stadion.
porto|Dragões Azuis 1893|Der Drache ist das Wappentier, Blau die Farbe.
braga|Guerreiros do Minho 1921|Guerreiros, die Krieger, ist der Spitzname, der Minho die Region.
vitoriadeguimaraes|Conquistadores 1922|Conquistadores ist der Spitzname, nach dem ersten König Portugals.
maritimo|Leões da Madeira 1910|Der Löwe ist das Wappentier, Madeira die Insel.
casapia|Gansos 1920|Gansos, die Gänse, ist der Spitzname.
gilvicente|Galos de Barcelos 1924|Der Hahn von Barcelos ist ein Wahrzeichen Portugals.
galatasaraysk|Sarı-Kırmızı Aslanlar 1905|Die Löwen ist der Spitzname, Gelb und Rot sind die Farben.
fenerbahcesk|Sarı Kanaryalar 1907|Die gelben Kanarienvögel ist der Spitzname.
besiktasjk|Kara Kartallar 1903|Die schwarzen Adler ist der Spitzname.
trabzonspor|Karadeniz Fırtınası 1967|Der Schwarzmeersturm ist der Spitzname.
samsunspor|Kırmızı Şimşekler 1965|Die roten Blitze ist der Spitzname.
konyaspor|Anadolu Kartalı|Der Adler Anatoliens ist der Spitzname.
genclerbirligi|Alkaralar 1923|Alkara steht für Rot und Schwarz.
anderlecht|Paars-Wit 1908|Violett und Weiß sind die Farben.
clubbrugge|Blauw-Zwart 1891|Blau und Schwarz sind die Farben.
standardliege|Rouches 1898|Rouches, die Roten, ist der Spitzname.
gent|Buffalo's Gent|Buffalo's ist der Spitzname, seit Buffalo Bill in Gent auftrat.
antwerp|Stamnummer 1|Der älteste Verein Belgiens trägt die Stammnummer 1.
genk|Mijnwerkers 1988|Genk ist eine alte Bergbaustadt.
mechelen|Maneblussers 1904|Mondlöscher heißen die Leute aus Mechelen.
charleroi|Zèbres 1904|Zebras heißt die Mannschaft wegen der Trikots.
rapidwien|Hütteldorfer 1899|Im Stadtteil Hütteldorf steht das Stadion.
austriawien|Favoritner Veilchen 1911|Veilchen ist der Spitzname, Favoriten der Bezirk.
sturmgraz|Schwoazen 1909|Die Schwoazen ist der Spitzname.
grazerak|Rotjacken 1902|Rotjacken ist der Spitzname.
lask|Athletiker 1908|Athletiker steht für das A im Vereinsnamen.
redbullsalzburg|Mozartstädter|Salzburg ist die Mozartstadt.
svried|Wikinger 1912|Wikinger ist der Spitzname.
wolfsbergerac|Lavanttaler Wölfe|Der Wolf ist das Wappentier, das Lavanttal die Heimat.
basel|Bebbi 1893|Bebbi heißen die Basler.
grasshopper|Hoppers 1886|Hoppers ist der Spitzname.
youngboys|Wankdorfer 1898|Das Stadion heißt Wankdorf.
luzern|Leuchtenstädter 1901|Luzern ist die Leuchtenstadt.
stgallen|Espen 1879|Im Espenmoos stand das alte Stadion.
servette|Grenats du Lac 1890|Granatrot ist die Farbe, Genf liegt am See.
lugano|Bianconeri del Ceresio 1908|Schwarz und Weiß sind die Farben, Ceresio heißt der Luganersee.
celtic|Paradise Bhoys 1888|Bhoys ist der Spitzname, Paradise heißt das Stadion bei den Fans.
rangers|Ibrox Gers 1872|Gers ist der Spitzname, Ibrox das Stadion.
heartofmidlothian|Gorgie Jambos 1874|Jambos ist der Spitzname, Gorgie das Viertel.
hibernian|Leith Hibees 1875|Hibees ist der Spitzname, Leith der Stadtteil.
aberdeen|Granite Dons 1903|Dons ist der Spitzname, Aberdeen die Granitstadt.
dundeeunited|Tannadice Tangerines 1909|Orange ist die Farbe, Tannadice das Stadion.
olympiacos|Thrylos 1925|Thrylos, die Legende, ist der Spitzname.
panathinaikos|Trifylli 1908|Das Kleeblatt ist das Wappen.
aekathens|Dikefalos Aetos 1924|Der Doppeladler ist das Wappentier.
paok|Dikefalos tou Vorra 1926|Der Doppeladler des Nordens ist der Spitzname.
dinamozagreb|Modri Zagreb|Modri, die Blauen, ist der Spitzname.
hajduksplit|Majstori s mora 1911|Die Meister vom Meer ist der Spitzname.
redstarbelgrade|Marakana 1945|Marakana heißt das Stadion bei den Fans.
partizan|Crno-beli 1945|Crno-beli, die Schwarz-Weißen, ist der Spitzname.
legiawarschau|Wojskowi 1916|Der Verein entstand 1916 in der Armee.
lechpoznan|Kolejorz 1922|Kolejorz, der Eisenbahner, ist der Spitzname.
slaviaprague|Sešívaní 1892|Die Zusammengenähten heißt die Mannschaft wegen der zweifarbigen Trikots.
spartaprague|Letenští 1893|Auf der Letná steht das Stadion.
ferencvarositc|Zöld Sasok 1899|Grüne Adler ist der Spitzname.
copenhagen|Løverne 1992|Løverne, die Löwen, ist der Spitzname.
malmoff|Himmelsblått 1910|Himmelblau ist die Farbe.
aik|Gnaget 1891|Gnaget ist der alte Spitzname.
hammarbyif|Bajen 1915|Bajen ist der Spitzname.
`;
export const FESTE_NAMEN: ReadonlyMap<string, { name: string; bezug: string }> = new Map(LISTE.trim().split('\n').map(z => { const [id, name, bezug] = z.split('|'); return [id, { name, bezug }] as const; }));
/** Vorn oder hinten in der Sprache des Landes, dazwischen der Verein. Schlüssel ist der Anfang der Ligakennung, sonst gilt die deutsche Form. */
const EN = ['* Faithful', '* Voices', '* Terrace'], ES = ['Peña *', 'Grada *'], IT = ['Gradinata *', 'Settore *'], NL = ['Vak *', 'Tribune *'], NORD = ['Tribunen *'];
const FORM: Record<string, readonly string[]> = { en: EN, sc: EN, wa: EN, ni: EN, ie: EN, gi: EN, es: ES, ad: ES, it: IT, sm: IT, fr: ['Kop *', 'Tribune *'], pt: ['Bancada *', 'Claque *'], nl: NL, be: NL, pl: ['Trybuna *', 'Sektor *'], tr: ['* Tribünü'], se: ['Klacken *', 'Läktaren *'], dk: NORD, no: NORD };
const DEUTSCH = ['Block *', 'Kurve *', 'Bündnis *', 'Kollektiv *'];
/** Vereinsname ohne vorangestellte Abkürzung: „TSV 1860 Rosenheim“ wird „1860 Rosenheim“ */
const kern = (n: string) => n.replace(/^(?:(?:\d\. )?(?:FC|SC|SV|TSV|VfB|VfL|VfR|FSV|SG|SSV|TSG|TuS|SpVgg|SpVg|ASV|FV|DJK|BSV|MTSV|AFC|SSVg|CfR|FK|SK|IF|IK|AC|AS|CD|UD|CF) )+(?=\S{3})/, '').replace(/ (?:FC|CF|FK|SK)$/, '');
/** Name der Fanszene und woher er kommt. Bei weniger bekannten Vereinen steckt der Verein selbst im Namen. */
export function fanname(v: Pick<Verein, 'id' | 'name' | 'liga'>, h: number): { name: string; bezug?: string } { const f = FORM[v.liga.slice(0, 2)] ?? DEUTSCH; return FESTE_NAMEN.get(v.id) ?? { name: f[h % f.length].replace('*', () => kern(v.name)) }; }
