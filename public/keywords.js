// SRT word -> what SIGNAL does. First matching rule wins (most specific first).
// act: rig ACT name · env: environment · prop: hand prop · mood: colour of the light
// English + Somali keywords. Add new rules at the top when the user asks for something new.
export const RULES = [
  // vehicles / travel
  {k:/\b(drive|driving|drove|car|cars|lambo|ferrari|benz|bmw|baabuur|gaari|gaadhi|wad(a|ay|ii)?|wadid)\b/i, act:'drive', env:'road'},
  {k:/\b(plane|fly|flight|airport|diyaarad|safar|travel|journey)\b/i, act:'walk', env:'city', prop:'bag'},
  // sleep / morning
  {k:/\b(run|running|runs|ran|chase|race|orod|orda|cararay)\b/i, act:'run', env:'street'},
  {k:/\b(sleep|sleeping|bed|lazy|stuck|hurdo|seexo|seexday|jiif|caajis|caajisnimo)\b/i, act:'lie', env:'room'},
  {k:/\b(wake|woke|alarm|4 ?am|5 ?am|morning|subax|kac|toos|waaberi)\b/i, act:'wake', env:'room'},
  // pain / sadness
  {k:/\b(cry|cried|cries|crying|tears|tear|ilmo|oohin|ooy|ooyay)\b/i, act:'sitSad', env:'rain', fx:'tears'},
  {k:/\b(alone|lonely|nobody|no one|empty|kali|keli|qofna|cidla)\b/i, act:'sitBench', env:'street', mood:'cold'},
  {k:/\b(pain|hurt|broken|broke|stress|depress\w*|xanuun|murug\w*|jab\w*|walwal|cadaadis)\b/i, act:'stress', env:'void', mood:'red'},
  {k:/\b(fall|fell|fail\w*|lost|lose|dhac|dhacay|guuldarr\w*|lumay)\b/i, act:'fall', env:'void', mood:'red'},
  {k:/\b(give up|quit|tired|exhausted|daal|daalay|ka quus|quus)\b/i, act:'kneel', env:'rain'},
  {k:/\b(angry|anger|rage|xanaaq|caro|careysan)\b/i, act:'angry', env:'void', mood:'red'},
  {k:/\b(scream|shout|yell|qaylo|qayli)\b/i, act:'shout', env:'void', mood:'red'},
  // faith / mind
  {k:/\b(pray|prayed|praying|prayer|allah|god|dua|du'?a|duco|salaad|ilaahay|alxamdulillah|alhamdulillah)\b/i, act:'dua', env:'night', mood:'gold'},
  {k:/\b(think|thinking|mind|idea|plan|focus|fikir|ka fikir|maskax|qorshe|feker)\b/i, act:'think', env:'void'},
  {k:/\b(read|book|learn|study|school|akhri|buug|baro|waxbarasho|iskuul)\b/i, act:'read', env:'room', prop:'book'},
  {k:/\b(dream|dreamed|vision|riyo|hammi)\b/i, act:'lookUp', env:'night', fx:'stars'},
  // work / money
  {k:/\b(laptop|computer|online|business|code|email|kombiyuutar|ganacsi)\b/i, act:'type', env:'office', prop:'laptop'},
  {k:/\b(work|worked|working|job|shifts?|boxes|carrying|warehouse|shaqo|shaqeey\w*)\b/i, act:'carry', env:'warehouse', prop:'box'},
  {k:/\b(money|cash|rich|paid|income|salary|million|lacag|hodan|mushahar|dakhli)\b/i, act:'count', env:'office', prop:'money', fx:'bills'},
  {k:/\b(phone|call|text|message|scroll\w*|telefoon|taleefan|fariin|wac)\b/i, act:'phone', env:'room', prop:'phone'},
  // body / training
  {k:/\b(gym|lift|lifted|lifting|weights?|rep|reps|strong|strength|muscle|jimicsi|culays|xoog)\b/i, act:'lift', env:'gym', prop:'dumbbells'},
  {k:/\b(push ?ups?|train|training|sweat|discipline|tababar|dhidid|anshax)\b/i, act:'pushup', env:'gym'},
  {k:/\b(fight|fighting|punch|war|battle|boxing|dagaal|feer|legdan)\b/i, act:'box', env:'gym', mood:'red'},
  {k:/\b(climb|climbed|climbing|higher|top|level|rise|stairs|kor|fuul|heer|jaranjar)\b/i, act:'climb', env:'stairs'},
  {k:/\b(jump|jumped|bood|boodi)\b/i, act:'jump', env:'city'},
  {k:/\b(walk|walking|step|steps|road|path|soco|socod|lug|jid|waddo)\b/i, act:'walk', env:'street'},
  // people / love
  {k:/\b(give|gave|gift|keys?|furayaal|fure|sii|siiyay|hadiyad)\b/i, act:'give', env:'home', prop:'keys', second:'mother'},
  {k:/\b(mother|mom|mum|hooyo|hooyadey|aabo|father|dad|family|qoys|walaal|brother|sister)\b/i, act:'hug', env:'home', fx:'hearts', second:'mother'},
  {k:/\b(hug|hugged|hugging|love|heart|wife|marry|wedding|jacayl|jeclahay|naag|xaas|aroos)\b/i, act:'hug', env:'night', fx:'hearts', second:'partner'},
  {k:/\b(friends?|crew|team|saaxib\w*|asxaab|koox)\b/i, act:'wave', env:'street', second:'friend'},
  {k:/\b(eat|food|hungry|cun|cunto|gaajo)\b/i, act:'eat', env:'office', prop:'food'},
  // home / success
  {k:/\b(house|home|guri|guriga|aqal)\b/i, act:'point', env:'home'},
  {k:/\b(win|wins|won|winner|winning|success|champion|goal|achieve\w*|guul|guuleyst\w*|libin|hadaf)\b/i, act:'celebrate', env:'city', fx:'confetti', mood:'gold'},
  {k:/\b(proud|thank|grateful|ku faan|mahad)\b/i, act:'clap', env:'city', mood:'gold'},
  {k:/\b(dance|party|qoob|ciyaar|faraxsan|happy|farax)\b/i, act:'dance', env:'city', fx:'confetti'},
  {k:/\b(why|what|how|don'?t know|maxaa|sidee|ma garanayo)\b/i, act:'shrug', env:'void'},
  {k:/\b(look|see|watch|eeg|daawo|arag)\b/i, act:'lookUp', env:'city'},
  {k:/\b(you|listen|remember|stop|now|adiga|dhageyso|xasuuso|jooji|hadda)\b/i, act:'point', env:'void'},
];
export function pickAction(text, i){
  for(const r of RULES){ if(r.k.test(text)) return {...r}; }
  // no keyword: alternate talking / walking so it never freezes
  return i%3===2 ? {act:'walk', env:'street'} : {act:'talk', env:'void'};
}
