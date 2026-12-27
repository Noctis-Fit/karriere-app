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
];
const PAARE = new Set(GRUPPEN.flatMap(g => g.flatMap(a => g.filter(b => b !== a).map(b => `${a}/${b}`))));
export const istDerby = (a: string, b: string) => PAARE.has(`${a}/${b}`);
