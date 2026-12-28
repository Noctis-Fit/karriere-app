/** Bekannte Rivalitäten. In jeder Gruppe gilt jede Paarung als Derby. */
const GRUPPEN: string[][] = [
  ['dortmund', 'schalke'], ['dortmund', 'bochum'], ['schalke', 'bochum'], ['schalke', 'essen'], ['duisburg', 'essen'], ['bayern', 'nuernberg'], ['bayern', 'dortmund'], ['nuernberg', 'fuerth'], ['hamburg', 'bremen'], ['hamburg', 'stpauli'], ['hertha', 'union'],
  ['koeln', 'gladbach'], ['koeln', 'leverkusen'], ['fkoeln', 'vkoeln'], ['duesseldorf', 'koeln'], ['stuttgart', 'karlsruhe'], ['frankfurt', 'mainz'], ['frankfurt', 'darmstadt'], ['mainz', 'kaiserslautern'], ['kaiserslautern', 'mannheim'], ['kaiserslautern', 'saarbruecken'], ['hannover', 'braunschweig'],
  ['bielefeld', 'muenster'], ['bielefeld', 'paderborn'], ['osnabrueck', 'muenster'], ['dresden', 'magdeburg'], ['cottbus', 'dresden'], ['kiel', 'hamburg'], ['aachen', 'essen'], ['freiburg', 'stuttgart'], ['augsburg', 'bayern'],
  ['manchestercity', 'manchesterunited'], ['liverpool', 'everton'], ['liverpool', 'manchesterunited'], ['arsenal', 'tottenhamhotspur', 'chelsea'], ['newcastleunited', 'sunderland'], ['astonvilla', 'birminghamcity'], ['crystalpalace', 'brightonhovealbion'], ['ipswichtown', 'norwichcity'], ['cardiffcity', 'swanseacity'], ['southampton', 'portsmouth'], ['westhamunited', 'millwall'], ['wolverhamptonwanderers', 'westbromwichalbion'],
  ['barcelona', 'realmadrid'], ['barcelona', 'espanyol'], ['realmadrid', 'atleticomadrid'], ['sevilla', 'realbetis'], ['athleticbilbao', 'realsociedad'], ['valencia', 'levante'], ['celtavigo', 'deportivoacoruna'], ['oviedo', 'sportinggijon'],
  ['acmilan', 'intermilan'], ['juventus', 'torino'], ['juventus', 'intermilan'], ['lazio', 'roma'], ['genoa', 'sampdoria'], ['hellasverona', 'vicenza'],
  ['parissaintgermain', 'marseille'], ['lyon', 'saintetienne'], ['lille', 'lens'], ['nice', 'monaco'], ['rennes', 'nantes'], ['metz', 'nancy'],
  ['ajax', 'feyenoord'], ['ajax', 'psveindhoven'], ['feyenoord', 'spartarotterdam'], ['twente', 'heerenveen'], ['benfica', 'sportingcp', 'porto'], ['braga', 'vitoriadeguimaraes'],
  ['olympiacos', 'panathinaikos', 'aekathens'], ['paok', 'aris'], ['alhilal', 'alnassr'], ['alahli', 'alittihad'], ['basel', 'zurich'], ['zurich', 'grasshopper'], ['lausannesport', 'servette'], ['anderlecht', 'clubbrugge'], ['anderlecht', 'standardliege'], ['clubbrugge', 'cerclebrugge'], ['genk', 'sinttruiden'], ['rapidwien', 'austriawien'], ['sturmgraz', 'grazerak'],
  // Übrige Länder, meist nach der Liste der Rivalitäten in der englischen Wikipedia (List of association football club rivalries in Europe, abgerufen im Dezember 2026)
  ['celtic', 'rangers'], ['heartofmidlothian', 'hibernian'], ['dundee', 'dundeeunited'], ['galatasaraysk', 'fenerbahcesk', 'besiktasjk'], ['cracovia', 'wislakrakow'], ['widzewlodz', 'lkslodz'], ['arkagdynia', 'lechiagdansk'], ['legiawarschau', 'poloniawarschau'], ['ruchchorzow', 'gornikzabrze'],
  ['aik', 'djurgardensif', 'hammarbyif'], ['malmoff', 'helsingborgsif'], ['spartakmoskau', 'cskamoskau', 'dynamomoskau', 'lokomotivmoskau'], ['spartakmoskau', 'zenitstpetersburg'], ['linfield', 'glentoran'], ['bohemians', 'shamrockrovers'], ['hapoeltelaviv', 'maccabitelaviv'], ['hapoelhaifa', 'maccabihaifa'],
  ['redstarbelgrade', 'partizan'], ['radnickinis', 'dubocica'], ['spartak', 'tsc'], ['dinamozagreb', 'hajduksplit'], ['hajduksplit', 'rijeka'], ['rijeka', 'istra1961'], ['slavenbelupo', 'varazdin'], ['osijek', 'vukovar1991'], ['sarajevo', 'zeljeznicar'], ['zrinjski', 'velez'], ['maribor', 'olimpijaljubljana'], ['mura', 'nafta1903'], ['maribor', 'celje'],
  ['spartaprague', 'slaviaprague'], ['slaviaprague', 'bohemians1905'], ['hradeckralove', 'pardubice'], ['jablonec', 'slovanliberec'], ['zbrojovkabrno', 'sigmaolomouc'], ['banikostrava', 'opava'], ['slovanbratislava', 'spartaktrnava'], ['zilina', 'trencin'], ['ruzomberok', 'duklabanskabystrica'], ['kosice', 'tatranpresov'],
  ['levskisofia', 'cskasofia'], ['botevplovdiv', 'lokomotivplovdiv'], ['chernomore', 'spartakvarna'], ['fcsb', 'dinamobucuresti', 'rapidbucuresti'], ['universitateacluj', 'cfrcluj'], ['ferencvarositc', 'ujpest'], ['ferencvarositc', 'mtk'], ['etogyor', 'gyirmot'], ['dynamo', 'shakhtardonetsk'], ['karpaty', 'veres'],
  ['brondby', 'copenhagen'], ['lyngby', 'nordsjlland'], ['viborg', 'midtjylland'], ['viborg', 'silkeborg'], ['randers', 'aarhusgymnastikforening'], ['valerenga', 'lyn'], ['lillestrom', 'valerenga'], ['rosenborg', 'brann'], ['molde', 'rosenborg'], ['sarpsborg', 'fredrikstad'], ['bodoglimt', 'tromso'], ['viking', 'haugesund'], ['brann', 'viking'], ['interturku', 'tps'], ['sjk', 'vps'],
  ['apoel', 'omonia'], ['apollonlimassol', 'aellimassol', 'arislimassol'], ['tirana', 'partizani', 'dinamo'], ['valletta', 'floriana', 'sliemawanderers'], ['drita', 'gjilani'], ['kr', 'valur'], ['b36', 'hb'], ['differdange03', 'f91dudelange'],
  ['luzern', 'kriens'], ['stgallen', 'luzern'], ['youngboys', 'thun'], ['basel', 'youngboys'], ['lask', 'svried'], ['lask', 'fcblauweilinz'], ['rapidwien', 'sturmgraz'], ['austrialustenau', 'scraltach'], ['maritimo', 'nacional'],
  // Italien nach ilpost.it, 9. Januar 2023
  ['atalanta', 'unionbrescia'], ['fiorentina', 'bologna'], ['fiorentina', 'juventus'], ['livorno', 'pisa'], ['napoli', 'roma'], ['hellasverona', 'intermilan'], ['catania', 'palermo'],
];
/** Dokumentierte Fanfreundschaften. Quellen: ran.de (März 2026), Sky Sport und 90min für Deutschland, ilpost.it (Januar 2023) für Italien, Wikipedia für Polen */
const FREUNDE: [string, string][] = [
  ['bayern', 'bochum'], ['schalke', 'nuernberg'], ['schalke', 'gladbach'], ['hertha', 'karlsruhe'], ['frankfurt', 'duisburg'], ['frankfurt', 'mannheim'], ['frankfurt', 'chemieleipzig'], ['frankfurt', 'atalanta'], ['leverkusen', 'kickersoffenbach'], ['gladbach', 'liverpool'], ['gladbach', 'union'], ['bremen', 'essen'],
  ['hamburg', 'bielefeld'], ['hamburg', 'hannover'], ['hamburg', 'rangers'], ['kaiserslautern', 'tsv1860munich'], ['stpauli', 'celtic'], ['liverpool', 'celtic'], ['paok', 'partizan'],
  ['napoli', 'palermo'], ['napoli', 'ancona'], ['napoli', 'dortmund'], ['napoli', 'celtic'], ['hellasverona', 'fiorentina'], ['hellasverona', 'sampdoria'], ['lazio', 'intermilan'], ['atalanta', 'nuovaternana'], ['acmilan', 'unionbrescia'], ['acmilan', 'reggina'], ['acmilan', 'partizan'], ['acmilan', 'cskasofia'], ['juventus', 'legiawarschau'], ['juventus', 'adodenhaag'],
  ['poloniabytom', 'arkagdynia'],
];
const PAARE = new Set(GRUPPEN.flatMap(g => g.flatMap(a => g.filter(b => b !== a).map(b => `${a}/${b}`))));
export const istDerby = (a: string, b: string) => PAARE.has(`${a}/${b}`);
/** Beide Kennungen in fester Reihenfolge, damit es jede Paarung nur einmal gibt */
export const paar = (a: string, b: string) => a < b ? `${a}/${b}` : `${b}/${a}`;
const verzeichnis = (l: string[][]) => { const m = new Map<string, Set<string>>(); for (const g of l) for (const a of g) for (const b of g) if (a !== b) (m.get(a) ?? m.set(a, new Set()).get(a)!).add(b); return m; };
const RIVALEN = verzeichnis(GRUPPEN), FREUNDSCHAFTEN = verzeichnis(FREUNDE);
export const bekannteRivalen = (id: string): string[] => [...(RIVALEN.get(id) ?? [])];
export const bekannteFreunde = (id: string): string[] => [...(FREUNDSCHAFTEN.get(id) ?? [])];
