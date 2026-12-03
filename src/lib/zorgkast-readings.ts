// Existing published reading families, verified in Winschoon's free library.
// No translations or recordings are generated here.
export const readingFamilies = [
  'grip-op-je-geld','stop-met-piekeren','beter-slapen','grip-op-je-geld-30-dagen','mijn-nieuwe-start','dichter-bij-elkaar','meer-zelfvertrouwen','rustig-opvoeden',
  'minder-schermtijd','eerste-huis-kopen','energie-besparen','mantelzorg','rust-1-stress-uit-je-lijf','rust-2-laat-los','rust-3-vriendelijk-hoofd','rust-4-gewoontes','rust-5-sterke-relaties',
  'noor-verdwaalde-sok','verdwenen-sneeuwster','sjaal-voor-twee','wind-naam-kwijt','huis-vier-ramen','leesspeurders','ai-werkwijzer','digitaal-opruimen','goede-voornemens',
  'sparen-30-dagen','digitale-detox','opruimchallenge','hardloopstarter','kleine-stappen','ontspullen-14-dagen','zelfgemaakte-kerstcadeaus','zzp-startersboek','jaarterugblik',
] as const;
export type ReadingFamily = typeof readingFamilies[number];
const matches: [string, ReadingFamily][] = [
  ['grip op je geld 2027','grip-op-je-geld'],['stop met piekeren:','stop-met-piekeren'],['stop overthinking:','stop-met-piekeren'],['beter slapen:','beter-slapen'],['sleep better:','beter-slapen'],
  ['grip op je geld:','grip-op-je-geld-30-dagen'],['money under control:','grip-op-je-geld-30-dagen'],['mijn nieuwe start:','mijn-nieuwe-start'],['my fresh start:','mijn-nieuwe-start'],
  ['dichter bij elkaar:','dichter-bij-elkaar'],['closer together:','dichter-bij-elkaar'],['meer zelfvertrouwen:','meer-zelfvertrouwen'],['more confidence:','meer-zelfvertrouwen'],
  ['rustig opvoeden:','rustig-opvoeden'],['calm parenting:','rustig-opvoeden'],['minder schermtijd in 21 dagen','minder-schermtijd'],['je eerste huis kopen 2027','eerste-huis-kopen'],
  ['energie besparen in huis 2027','energie-besparen'],['mantelzorg planner 2027','mantelzorg'],['voorleesboek (pdf) - noor','noor-verdwaalde-sok'],['winterspeurtocht: de verdwenen sneeuwster','verdwenen-sneeuwster'],
  ['voorleesverhaal - een sjaal voor twee','sjaal-voor-twee'],['voorleesverhaal: de wind die zijn naam kwijt was','wind-naam-kwijt'],['het huis met vier ramen','huis-vier-ramen'],
  ['leesspeurders 2027','leesspeurders'],['ai werkwijzer 2027','ai-werkwijzer'],['digitaal opruimen','digitaal-opruimen'],['goede voornemens volhouden','goede-voornemens'],
  ['sparen in 30 dagen','sparen-30-dagen'],['digitale detox 2027','digitale-detox'],['opruimchallenge 2027','opruimchallenge'],['hardloopstarter 2027','hardloopstarter'],['kleine stappen -','kleine-stappen'],
  ['ontspullen 14 dagen','ontspullen-14-dagen'],['zelfgemaakte kerstcadeaus','zelfgemaakte-kerstcadeaus'],['zzp startersboek 2027','zzp-startersboek'],['jaarterugblik 2026','jaarterugblik'],
];
export function zorgkastReadingFamilies(title: string): ReadingFamily[] {
  const key = title.toLowerCase().trim();
  if (key.startsWith('rust in je hoofd 2027 – 5 werkboeken')) return readingFamilies.filter(f => f.startsWith('rust-'));
  const family = matches.find(([prefix]) => key.startsWith(prefix))?.[1];
  return family ? [family] : [];
}
export function zorgkastReadingUrl(family: ReadingFamily, language: 'nl'|'en'|'ps', part = 1) {
  return `https://www.winschoon.com/pages/gratis-lezen-${family}-${language}${part > 1 ? `-deel-${part}` : ''}`;
}
