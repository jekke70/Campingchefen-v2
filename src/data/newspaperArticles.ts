export type NewspaperKind =
  | 'service_scandal'
  | 'service_apology'
  | 'stagnation_complaint'
  | 'luxury_praise'
  | 'competitor_plus'
  | 'world_event';

export type NewspaperIllustrationKey =
  | 'dirty_service'
  | 'clean_apology'
  | 'stagnation_campers'
  | 'luxury_praise'
  | 'rival_spa'
  | 'rival_shellfish'
  | 'rival_vip'
  | 'rival_island'
  | 'rival_mountains'
  | 'rival_weekend'
  | 'rival_expansion'
  | 'event_flood'
  | 'event_lightning'
  | 'event_storm'
  | 'event_heatwave'
  | 'event_boar'
  | 'event_festival'
  | 'event_award'
  | 'event_water_leak';

export interface NewspaperArticle {
  id: string;
  kind: NewspaperKind;
  paperName: string;
  sectionLabel: string;
  day: number;
  headline: string;
  subheadline: string;
  byline: string;
  lead: string;
  body: string;
  quote: string;
  quoteAuthor: string;
  illustration: NewspaperIllustrationKey;
  illustrationCaption?: string;
  closeButtonLabel?: string;
  impactBadge?: string;
  impactTone?: 'negative' | 'positive' | 'rival';
  plusFeatureHighlight?: string;
  rivalName?: string;
}

export interface RegionalPressProfile {
  paperName: string;
  regionLabel: string;
  waterPhrase: string;
  nearbyRivals: string[];
}

const REGIONAL_PRESS_BY_SITE: Record<number, RegionalPressProfile> = {
  1: {
    paperName: 'DALSLANDSPOSTEN',
    regionLabel: 'i Dalsland',
    waterPhrase: 'vid sjön',
    nearbyRivals: [
      'Laxsjöns Camping',
      'Håveruds Kanalcamp',
      'Bengtsfors Udde Camping',
      'Tisselskogs Sjöcamping',
    ],
  },
  2: {
    paperName: 'VÄTTERBLADET',
    regionLabel: 'vid Vättern',
    waterPhrase: 'vid Vätterns strand',
    nearbyRivals: [
      'Visingsö Sjöcamping',
      'Örserums Strandresort',
      'Vadstena Vättercamp',
      'Ombergs Gläntan Camping',
    ],
  },
  3: {
    paperName: 'ÖLANDSTIDNINGEN',
    regionLabel: 'på norra Öland',
    waterPhrase: 'vid sandstranden',
    nearbyRivals: [
      'Byxelkroks Havscamping',
      'Löttorps Sandresort',
      'Kårehamns Kustcamp',
      'Sandviks Semesterby',
    ],
  },
  4: {
    paperName: 'NORRA BOHUSPOSTEN',
    regionLabel: 'vid Kosterhavet',
    waterPhrase: 'vid granitklipporna',
    nearbyRivals: [
      'Daftövikens Camping',
      'Grebbestads Skärgårdscamp',
      'Tanumstrands Havsby',
      'Seläter Kustcamping',
    ],
  },
  5: {
    paperName: 'NORRBOTTENSPOSTEN',
    regionLabel: 'vid Bottenviken',
    waterPhrase: 'vid havsviken',
    nearbyRivals: [
      'Jävre Havscamping',
      'Pitsunds Rivieracamp',
      'Skellefteälvens Strandresort',
      'Luleå Skärgårdscamp',
    ],
  },
  6: {
    paperName: 'BOHUSLÄNS NYHETER',
    regionLabel: 'i Bohuslän',
    waterPhrase: 'vid Västerhavet',
    nearbyRivals: [
      'Smögens Klippcamping',
      'Lysekils Havsresort',
      'Tjörns Skärgårdscamp',
      'Hunnebostrands Vik',
    ],
  },
  7: {
    paperName: 'GOTLANDSPOSTEN',
    regionLabel: 'på Gotland',
    waterPhrase: 'vid kalkstenskusten',
    nearbyRivals: [
      'Kneippbyns Kustcamp',
      'Ljugarns Strandresort',
      'Fårösunds Raukcamping',
      'Snäckvikens Semesterby',
    ],
  },
  8: {
    paperName: 'HÖGA KUSTEN-BLADET',
    regionLabel: 'längs Höga Kusten',
    waterPhrase: 'vid skärgårdsfjärden',
    nearbyRivals: [
      'Docksta Fjärdcamping',
      'Norrfällsvikens Havsresort',
      'Nordingrå Utsiktscamp',
      'Ulvövikens Semesterby',
    ],
  },
  9: {
    paperName: 'DALARNAS CAMPINGPOST',
    regionLabel: 'kring Siljan',
    waterPhrase: 'vid Siljans strand',
    nearbyRivals: [
      'Leksands Strandcamping',
      'Tällbergs Utsiktsresort',
      'Mora Siljancamp',
      'Solleröns Sjöby',
    ],
  },
  10: {
    paperName: 'FJÄLLPOSTEN',
    regionLabel: 'i Årefjällen',
    waterPhrase: 'vid fjällsjön',
    nearbyRivals: [
      'Duveds Fjällcamping',
      'Undersåkers Älvresort',
      'Kallbygdens Fjällcamp',
      'Järpens Sjöglänta',
    ],
  },
};

export const getRegionalPress = (campsiteId: number): RegionalPressProfile => {
  return REGIONAL_PRESS_BY_SITE[campsiteId] || REGIONAL_PRESS_BY_SITE[1];
};

export const createServiceScandalArticle = (
  campsiteId: number,
  campsiteName: string,
  day: number,
  dirtDays: number,
  totalLostRating: number
): NewspaperArticle => {
  const region = getRegionalPress(campsiteId);
  return {
    id: `service_scandal_day_${day}`,
    kind: 'service_scandal',
    paperName: region.paperName,
    sectionLabel: 'Lokalnytt · Granskning',
    day,
    headline: `Gäster rasar mot städningen på ${campsiteName}`,
    subheadline: `Servicehuset har stått ostädat i ${dirtDays} dagar – besökare varnar andra campare på nätet.`,
    byline: 'Av Karin Lindholm, lokalreporter',
    lead: `Flera husbils- och tältgäster på ${campsiteName} riktar nu skarp kritik mot skötseln av campingens servicehus efter flera dagar utan städning.`,
    body: `Enligt gäster som tidningen pratat med har både duschar, toaletter och diskrum förfallit under de senaste dygnen. Betyget har redan rasat med totalt ${totalLostRating.toFixed(1)} stjärnor, och flera familjer överväger att åka vidare till granncampingar ${region.regionLabel} om inte ledningen agerar omedelbart.`,
    quote: 'Vi älskar naturen här, men efter fyra dagar utan städning i servicehuset går det inte att blunda längre. Här behövs en ordentlig storstädning direkt!',
    quoteAuthor: 'Familjen Bergström, plats 4',
    illustration: 'dirty_service',
    impactBadge: `Betygstapp hittills: -${totalLostRating.toFixed(1)} ⭐ · Städa servicehuset för att rädda ryktet`,
    impactTone: 'negative',
  };
};

export const createServiceApologyArticle = (
  campsiteId: number,
  campsiteName: string,
  day: number,
  recoveredRating: number,
  cleanCost: number
): NewspaperArticle => {
  const region = getRegionalPress(campsiteId);
  return {
    id: `service_apology_day_${day}`,
    kind: 'service_apology',
    paperName: region.paperName,
    sectionLabel: 'Lokalnytt · Uppföljning',
    day,
    headline: `Campingchefen ber om ursäkt – hyr in proffsstädning på ${campsiteName}`,
    subheadline: `Efter gårdagens kritik skiner nu servicehuset igen och gästerna hyllar det snabba agerandet.`,
    byline: 'Av Karin Lindholm, lokalreporter',
    lead: `Ledningen på ${campsiteName} går idag ut med en öppen ursäkt till alla gäster efter missen med städningen – och har nu anlitat professionell städhjälp (${cleanCost.toLocaleString('sv-SE')} kr).`,
    body: `Under morgonen har ett specialteam skurat varenda dusch, toalett och handfat tills allt blänker. Flera gäster har redan uppdaterat sina recensioner i positiv riktning, vilket återställer 60 % av de förlorade betygsstjärnorna.`,
    quote: 'Vi tog kritiken på största allvar och lovar daglig tillsyn framöver. Nu doftar det nyskurat och fräscht igen – och gästerna ler!',
    quoteAuthor: `Campingchefen, ${campsiteName}`,
    illustration: 'clean_apology',
    impactBadge: `Ryktet reparerat: +${recoveredRating.toFixed(1)} ⭐ tillbaka (60 % av förlorat betyg)`,
    impactTone: 'positive',
  };
};

export const createStagnationComplaintArticle = (
  campsiteId: number,
  campsiteName: string,
  day: number,
  stagnationDays: number,
  ratingDrop: number
): NewspaperArticle => {
  const region = getRegionalPress(campsiteId);
  const nearbyRival = region.nearbyRivals[0] || 'granncampingen';
  return {
    id: `stagnation_complaint_day_${day}`,
    kind: 'stagnation_complaint',
    paperName: region.paperName,
    sectionLabel: 'Lokalnytt · Campingkoll',
    day,
    headline: `Campare tröttnar på ${campsiteName}: ”Ingenting utvecklas – vi funderar på att flytta”`,
    subheadline: `Inte en enda ny satsning på ${stagnationDays} dagar får gästerna att höja rösten och se sig om efter andra campingar ${region.regionLabel}.`,
    byline: 'Av Henrik Sjöberg, lokalreporter',
    lead: `Besvikna säsongsgäster och husbilsåkare på ${campsiteName} hör nu av sig till ${region.paperName}. Trots fulla dagar på platsen står utvecklingen helt stilla.`,
    body: `Gästerna uppger att inget nytt har byggts, röjts eller förbättrats på ${stagnationDays} dagar i rad. Flera familjer berättar att de nu överväger att packa ihop och flytta över till ${nearbyRival} om inte campingchefen börjar utveckla anläggningen med fler platser, aktiviteter eller marknadsföring.`,
    quote: 'Det räcker inte att bara klippa gräset och vänta på nästa dag. Vi vill se att campingen lever och utvecklas – annars rullar vi vidare imorgon!',
    quoteAuthor: 'Säsongscamparna på sektion A',
    illustration: 'stagnation_campers',
    impactBadge: `Betyget sjönk med -${ratingDrop.toFixed(1)} ⭐ · Bygg, röj, uppgradera eller marknadsför för att vända trenden`,
    impactTone: 'negative',
  };
};

export const createLuxuryCampsiteArticle = (
  campsiteId: number,
  campsiteName: string,
  day: number,
  facilityType: 'spa' | 'shellfish' | 'vip',
  bonusGuests: number,
  bonusDays: number
): NewspaperArticle => {
  const region = getRegionalPress(campsiteId);

  if (facilityType === 'spa') {
    return {
      id: `luxury_praise_spa_day_${day}`,
      kind: 'luxury_praise',
      paperName: region.paperName,
      sectionLabel: 'Lokalnytt · Lyx & Resor',
      day,
      headline: `Lyxsatsning på ${campsiteName} – utvecklas mot en riktig lyxcamping!`,
      subheadline: `Det nya Fjäll-Spaet med varm pool får gästerna att jubla och sätter campingen på kartan ${region.regionLabel}.`,
      byline: 'Av Sofia Lindqvist, nöjes- och reseredaktör',
      lead: `${campsiteName} tar ett stort kliv mot femstjärnig lyxcamping efter invigningen av den nya spaanläggningen.`,
      body: `Resemagasin och campingforum hyllar redan satsningen som ett av säsongens mest spännande lyft ${region.regionLabel}. Flera nyfikna husbils- och husvagnsgäster har redan börjat boka in extra nätter för att få testa spabadet.`,
      quote: 'Det här känns inte som en vanlig camping längre – det är en riktig lyxresort i naturen! Hit tipsar vi alla våra vänner att åka.',
      quoteAuthor: 'Helena & Mats, husbilsgäster',
      illustration: 'luxury_praise',
      impactBadge: `✨ Lyxpress-effekt: +${bonusGuests} extra gäster lockas under ${bonusDays} dagar!`,
      impactTone: 'positive',
    };
  }

  if (facilityType === 'shellfish') {
    return {
      id: `luxury_praise_shellfish_day_${day}`,
      kind: 'luxury_praise',
      paperName: region.paperName,
      sectionLabel: 'Lokalnytt · Mat & Resor',
      day,
      headline: `${campsiteName} satsar på gourmetlyx – ny skaldjursrestaurang lockar besökare!`,
      subheadline: `Campingen tar tydliga steg mot en exklusiv lyxcamping med färska skaldjur och havskänsla ${region.regionLabel}.`,
      byline: 'Av Sofia Lindqvist, nöjes- och reseredaktör',
      lead: `Doften av nykokta havskräftor och räkor lockar långväga gäster när ${campsiteName} öppnar sin nya skaldjursrestaurang.`,
      body: `Lokala matälskare och semesterfirare strömmar redan till campingen. Enligt branschbedömare gör satsningar av den här kalibern att anläggningen snabbt klättrar i anseende och utvecklas till en eftertraktad lyxcamping.`,
      quote: 'Att kunna sitta ute i kvällssolen och äta färska skaldjur direkt på campingen är ren guldkant på semestern!',
      quoteAuthor: 'Restauranggäst på premiärkvällen',
      illustration: 'luxury_praise',
      impactBadge: `✨ Lyxpress-effekt: +${bonusGuests} extra gäster lockas under ${bonusDays} dagar!`,
      impactTone: 'positive',
    };
  }

  return {
    id: `luxury_praise_vip_day_${day}`,
    kind: 'luxury_praise',
    paperName: region.paperName,
    sectionLabel: 'Lokalnytt · Campingnytt',
    day,
    headline: `VIP-lyx på ${campsiteName} – campingen tar klivet mot toppklass!`,
    subheadline: `Nya exklusiva VIP-ställplatser med extra komfort gör att campingen nu omtalas som en framväxande lyxcamping.`,
    byline: 'Av Sofia Lindqvist, nöjes- och reseredaktör',
    lead: `${campsiteName} fortsätter att imponera med nya påkostade VIP-platser som ger husbils- och husvagnsgäster extra utrymme och premiumservice.`,
    body: `Nyheten sprider sig snabbt bland campare ${region.regionLabel} och i sociala medier. Många berömmer ambitionsnivån och flera nya sällskap väntas rulla in de kommande dagarna för att uppleva lyxkänslan.`,
    quote: 'Man märker verkligen att campingchefen satsar på kvalitet! De nya VIP-platserna lyfter hela campingen till en helt ny nivå.',
    quoteAuthor: 'Anders & Carina, långväga besökare',
    illustration: 'luxury_praise',
    impactBadge: `✨ Lyxpress-effekt: +${bonusGuests} extra gäster lockas under ${bonusDays} dagar!`,
    impactTone: 'positive',
  };
};

interface CompetitorStoryTemplate {
  storyId: string;
  illustration: NewspaperIllustrationKey;
  plusFeatureHighlight: string;
  build: (ctx: {
    rivalName: string;
    regionLabel: string;
    waterPhrase: string;
    playerCampsiteName: string;
  }) => {
    headline: string;
    subheadline: string;
    lead: string;
    body: string;
    quote: string;
    quoteAuthor: string;
  };
}

const COMPETITOR_STORY_TEMPLATES: CompetitorStoryTemplate[] = [
  {
    storyId: 'spa',
    illustration: 'rival_spa',
    plusFeatureHighlight: 'Fjäll-Spa & Pool (+1 800 kr/dag) ingår i Campingchefen Plus',
    build: ({ rivalName, regionLabel, waterPhrase }) => ({
      headline: `Nu har ${rivalName} byggt ett spa ${waterPhrase} – gästerna hurrar!`,
      subheadline: `Varma utomhusbad och lyxig avkoppling gör att nya gäster strömmar till granncampingen ${regionLabel}.`,
      lead: `Det råder riktig sommaryra vid ${rivalName} bara ett par mil bort. Efter invigningen av deras nya Spa & utomhuspool ringer bokningstelefonen oavbrutet.`,
      body: `Besökarna beskriver anläggningen som "en lyxresort mitt i naturen" och stannar i snitt dubbelt så länge. Branschexperter menar att campingar med eget Spa tar hem både toppbetyg och rekordintäkter på +1 800 kr om dagen.`,
      quote: `Att kliva direkt från husbilen ner i en varm pool ${waterPhrase} är helt magiskt! Hit åker vi varje helg i sommar.`,
      quoteAuthor: 'Helena & Per, långväga husbilsgäster',
    }),
  },
  {
    storyId: 'shellfish',
    illustration: 'rival_shellfish',
    plusFeatureHighlight: 'Skaldjursrestaurang (+1 400 kr/dag) låses upp med Campingchefen Plus',
    build: ({ rivalName, regionLabel, waterPhrase }) => ({
      headline: `Succé för ${rivalName}s nya skaldjursrestaurang – fullbokat varje kväll!`,
      subheadline: `Färska räkor, havskräftor och kvällssol drar köpstarka gäster från hela området ${regionLabel}.`,
      lead: `Granncampingen ${rivalName} har slagit publikrekord efter att ha öppnat en exklusiv skaldjursrestaurang ${waterPhrase}.`,
      body: `Flera gäster som tidigare stannade på enklare campingar ${regionLabel} bokar nu om sina semestrar för att få njuta av skaldjursplatå vid solnedgången. Restaurangen ger enligt branschsiffror hela +1 400 kr per dag i klirr i kassan.`,
      quote: 'En vanlig glasskiosk räcker helt enkelt inte längre när man provat nykokta kräftor i kvällssolen här!',
      quoteAuthor: 'Matbloggen Husbil & Smak',
    }),
  },
  {
    storyId: 'vip',
    illustration: 'rival_vip',
    plusFeatureHighlight: 'VIP-ställplatser (+600 kr/dag) ingår i Campingchefen Plus',
    build: ({ rivalName, regionLabel, waterPhrase }) => ({
      headline: `VIP-ställplatserna på ${rivalName} säljer slut månader i förväg`,
      subheadline: `Lyxiga tomter med trädäck ${waterPhrase} lockar Sveriges mest betalningsvilliga campare.`,
      lead: `Medan många mindre campingar ${regionLabel} kämpar om tältgästerna har ${rivalName} satsat stort på exklusiva VIP-ställplatser – och kassan svämmar över.`,
      body: `De stora, välutrustade VIP-tomterna lockar moderna långfärdshusbilar som glatt betalar 600 kr per natt. Konkurrenterna i trakten märker nu att premiumgästerna frågar efter samma standard.`,
      quote: 'Har man väl stått på en riktig VIP-plats med gott om utrymme och toppservice vill man aldrig trängas igen.',
      quoteAuthor: 'Stefan, Husbilsklubben Sverige',
    }),
  },
  {
    storyId: 'destinations',
    illustration: 'rival_island',
    plusFeatureHighlight: 'Bana 4–10 (Kosterhavet, Bohuslän, Gotland, Höga Kusten, Siljan & Åre) ingår i Plus',
    build: ({ rivalName, regionLabel }) => ({
      headline: `${rivalName} expanderar till Sveriges mest eftertraktade Plus-destinationer!`,
      subheadline: `Grannen ${regionLabel} tar klivet vidare mot Gotland, Bohuslän och fjällen – turisterna vallfärdar.`,
      lead: `Ägarna bakom ${rivalName} meddelade i morse att de bygger ut kedjan med nya drömcampingar på några av landets hetaste semestermål.`,
      body: `Större kartor, högre betalningsvilja och fler lyxbyggnader gör att rivalen snabbt drar ifrån lokala aktörer som nöjer sig med grundbanorna.`,
      quote: 'Det är som att spela i en helt ny division när man expanderar till Gotland, Höga Kusten och Årefjällen!',
      quoteAuthor: 'Branschtidningen Svensk Turism',
    }),
  },
  {
    storyId: 'weekend_luxury',
    illustration: 'rival_weekend',
    plusFeatureHighlight: 'Lås upp alla lyxbyggnader & 10 banor med Campingchefen Plus',
    build: ({ rivalName, regionLabel, playerCampsiteName }) => ({
      headline: `Weekend-lyx med spa och skaldjur får ${rivalName} att rusa i betyg`,
      subheadline: `Campingguiden delar ut toppbetyg efter att rivalen ${regionLabel} uppgraderat hela anläggningen.`,
      lead: `${rivalName} klättrar högst upp på årets topplista sedan de kombinerat VIP-tomter med både spa och skaldjursservering.`,
      body: `Redaktionen konstaterar att konkurrensen mot bland annat ${playerCampsiteName} har hårdnat rejält. Vill lokala campingchefer knipa förstaplatsen krävs starka satsningar på komfort och guldkant.`,
      quote: 'Man känner sig som en kunglig gäst från första minuten. Bästa semestern på tio år!',
      quoteAuthor: 'Recension i Campingguiden (5/5 ⭐)',
    }),
  },
  {
    storyId: 'capital_headstart',
    illustration: 'rival_mountains',
    plusFeatureHighlight: '+15 % extra startkapital på varje bana ingår i Campingchefen Plus',
    build: ({ rivalName, regionLabel }) => ({
      headline: `${rivalName} slår byggrekord ${regionLabel}: "Starkare startkapital avgör"`,
      subheadline: `Med större investeringsutrymme hinner granncampingen bygga ut både service och nöjen snabbare.`,
      lead: `Lokalpressen har besökt ${rivalName}, där nybyggnationerna avlöser varandra i rasande takt redan tidigt på säsongen.`,
      body: `Med +15 % högre startkapital på varje ny destination hinner Plus-campingar skaffa sig ett rejält försprång mot konkurrenter som startar från grundbudget.`,
      quote: 'Att slippa vänta på kassan i starten gjorde att vi fick in toppgäster redan första veckan!',
      quoteAuthor: 'Anna-Karin, näringslivskrönikör',
    }),
  },
  {
    storyId: 'local_rivalry',
    illustration: 'rival_expansion',
    plusFeatureHighlight: 'Konkurrera på högsta nivå med VIP, Spa & Skaldjursrestaurang i Plus',
    build: ({ rivalName, regionLabel, playerCampsiteName }) => ({
      headline: `${rivalName} utmanar ${playerCampsiteName} – "Gästerna vill ha Plus-klass"`,
      subheadline: `Dubblade dagskassor när granncampingen ${regionLabel} tar klivet till lyxcamping.`,
      lead: `På ${rivalName} har man tröttnat på att enbart sälja enkla tältplatser. Efter en offensiv satsning på VIP-tomter och spa-avdelning har bokningarna skjutit i höjden.`,
      body: `Flera stamgäster ${regionLabel} pratar nu varmt om utbyggnaden. Frågan alla ställer sig är hur ${playerCampsiteName} tänker svara på utmaningen.`,
      quote: 'Konkurrensen har aldrig varit roligare – den camping som bjuder på mest lyx och omtanke tar hem sommaren!',
      quoteAuthor: 'Lokal turismkrönika',
    }),
  },
];

export const pickCompetitorPlusArticle = (
  day: number,
  campsiteId: number,
  playerCampsiteName: string,
  seenKeys: string[]
): NewspaperArticle => {
  const region = getRegionalPress(campsiteId);

  // Pick a story angle that hasn't been seen recently
  const unseenStories = COMPETITOR_STORY_TEMPLATES.filter(
    t => !seenKeys.includes(`story:${t.storyId}`)
  );
  const storyPool = unseenStories.length > 0 ? unseenStories : COMPETITOR_STORY_TEMPLATES;
  const chosenStory = storyPool[Math.floor(Math.random() * storyPool.length)];

  // Pick a nearby rival campsite in the CURRENT campsite's region that wasn't just featured
  const unseenRivals = region.nearbyRivals.filter(
    name => !seenKeys.includes(`rival:${campsiteId}:${name}`)
  );
  const rivalPool = unseenRivals.length > 0 ? unseenRivals : region.nearbyRivals;
  const chosenRival = rivalPool[Math.floor(Math.random() * rivalPool.length)];

  const content = chosenStory.build({
    rivalName: chosenRival,
    regionLabel: region.regionLabel,
    waterPhrase: region.waterPhrase,
    playerCampsiteName,
  });

  return {
    id: `story:${chosenStory.storyId}|rival:${campsiteId}:${chosenRival}`,
    kind: 'competitor_plus',
    paperName: region.paperName,
    sectionLabel: `Branschnytt · Konkurrenskoll ${region.regionLabel}`,
    day,
    headline: content.headline,
    subheadline: content.subheadline,
    byline: 'Av Henrik Sjöberg, turismredaktör',
    lead: content.lead,
    body: content.body,
    quote: content.quote,
    quoteAuthor: content.quoteAuthor,
    illustration: chosenStory.illustration,
    impactBadge: chosenStory.plusFeatureHighlight,
    impactTone: 'rival',
    plusFeatureHighlight: chosenStory.plusFeatureHighlight,
    rivalName: chosenRival,
  };
};
