import { getRegionalPress, NewspaperArticle } from './newspaperArticles';

export type WorldEventPlotType =
  | 'overgrown'
  | 'cleared'
  | 'tent'
  | 'rv'
  | 'service'
  | 'kiosk'
  | 'sauna'
  | 'golf'
  | 'restaurant'
  | 'pub'
  | 'vip'
  | 'shellfish'
  | 'spa'
  | 'pier'
  | 'canoe'
  | 'beachvolley';

export interface WorldEventPlotSnapshot {
  id: number;
  type: WorldEventPlotType;
  grassLevel: number;
  condition?: 'ok' | 'damaged' | 'destroyed';
}

export interface WorldEventGuestSnapshot {
  id: string;
  name: string;
  plotId: number;
}

export interface WorldEventPlotMutation {
  plotId: number;
  condition: 'damaged' | 'destroyed';
  damageNote: string;
  repairCost?: number;
  clearDebrisCost?: number;
  evictGuest?: boolean;
}

export interface WorldEventCampaignGrant {
  title: string;
  description: string;
  bonusGuests: number;
  durationDays: number;
}

export interface WorldEventOutcome {
  eventId: string;
  article: NewspaperArticle;
  plotMutations: WorldEventPlotMutation[];
  moneyDelta: number;
  ratingDelta: number;
  bonusCampaign?: WorldEventCampaignGrant;
  grassBoost?: number;
  evictOneGuest?: boolean;
  logText: string;
  logTone: 'info' | 'success' | 'warning';
}

export interface WorldEventContext {
  day: number;
  campsiteId: number;
  campsiteName: string;
  plots: WorldEventPlotSnapshot[];
  terrain: string[];
  guests: WorldEventGuestSnapshot[];
  rating: number;
  serviceDirtDays: number;
  seenEventIds: string[];
  costFactor: number;
  money: number;
  netIncome: number;
  unpaidLawnInvoice?: number;
}

const PLOT_LABELS_SV: Record<WorldEventPlotType, { singular: string; definite: string }> = {
  overgrown: { singular: 'igenvuxen tomt', definite: 'tomten' },
  cleared: { singular: 'röjd tomt', definite: 'tomten' },
  tent: { singular: 'tältplats', definite: 'tältplatsen' },
  rv: { singular: 'ställplats med el', definite: 'ställplatsen' },
  vip: { singular: 'VIP-ställplats', definite: 'VIP-ställplatsen' },
  service: { singular: 'servicehus', definite: 'servicehuset' },
  kiosk: { singular: 'glasskiosk', definite: 'glasskiosken' },
  sauna: { singular: 'bastuflotte', definite: 'bastuflotten' },
  golf: { singular: 'golfbana', definite: 'golfbanan' },
  restaurant: { singular: 'restaurang', definite: 'restaurangen' },
  pub: { singular: 'campingpub', definite: 'campingpuben' },
  shellfish: { singular: 'skaldjursrestaurang', definite: 'skaldjursrestaurangen' },
  spa: { singular: 'fjäll-spa', definite: 'fjäll-spaet' },
  pier: { singular: 'brygga', definite: 'bryggan' },
  canoe: { singular: 'kanotuthyrning', definite: 'kanotuthyrningen' },
  beachvolley: { singular: 'beachvolleyplan', definite: 'beachvolleyplanen' },
};

const scaleCost = (base: number, costFactor: number): number =>
  Math.max(100, Math.round((base * costFactor) / 50) * 50);

const getRepairCostForType = (type: WorldEventPlotType, costFactor: number): number => {
  const baseByType: Partial<Record<WorldEventPlotType, number>> = {
    tent: 150,
    rv: 250,
    vip: 400,
    pier: 350,
    canoe: 400,
    kiosk: 350,
    beachvolley: 350,
    service: 450,
    sauna: 500,
    golf: 550,
    pub: 550,
    restaurant: 600,
    shellfish: 650,
    spa: 700,
  };
  return scaleCost(baseByType[type] ?? 350, costFactor);
};

const getClearCostForType = (type: WorldEventPlotType, costFactor: number): number => {
  const baseByType: Partial<Record<WorldEventPlotType, number>> = {
    tent: 200,
    rv: 250,
    vip: 350,
    kiosk: 300,
    beachvolley: 250,
    golf: 350,
    canoe: 300,
    pier: 250,
    sauna: 350,
    pub: 400,
    restaurant: 450,
    shellfish: 450,
    spa: 500,
  };
  return scaleCost(baseByType[type] ?? 300, costFactor);
};

const isIntactBuilt = (p: WorldEventPlotSnapshot): boolean =>
  p.type !== 'overgrown' && p.type !== 'cleared' && (!p.condition || p.condition === 'ok');

const pickRandom = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

interface EventCandidate {
  id: string;
  weight: number;
  build: () => WorldEventOutcome;
}

export const rollDirectWorldEvent = (ctx: WorldEventContext): WorldEventOutcome | null => {
  const {
    day,
    campsiteId,
    campsiteName,
    plots,
    terrain,
    guests,
    rating,
    serviceDirtDays,
    seenEventIds,
    costFactor,
    money,
    netIncome,
    unpaidLawnInvoice = 0,
  } = ctx;

  const region = getRegionalPress(campsiteId);
  const intactBuilt = plots.filter(isIntactBuilt);
  const intactByType = (types: WorldEventPlotType[]) =>
    intactBuilt.filter(p => types.includes(p.type));
  const intactCampingPlots = intactByType(['tent', 'rv', 'vip']);

  // Financial hardship safeguard: never trigger costly/destructive world events (which have no free option)
  // when the player has low funds, low daily net income, unpaid debt, or a tiny starter campsite (< 4 built plots).
  const minHealthyCash = Math.round(1200 * costFactor);
  const minHealthyNetIncome = Math.round(350 * costFactor);
  const allowCostlyEvents =
    unpaidLawnInvoice <= 0 &&
    intactBuilt.length >= 4 &&
    money >= minHealthyCash &&
    netIncome >= minHealthyNetIncome;
  const canSafelyHitCampingPlot = intactCampingPlots.length >= 2;

  const candidates: EventCandidate[] = [];

  // 1. DAM BURST & FLOODING (Exact user scenario: golf course destroyed + pier damaged, or adapts to built shore/water plots)
  const golfPlot = intactByType(['golf'])[0];
  const pierPlot = intactByType(['pier'])[0];
  const fallbackDestroyTarget =
    golfPlot ||
    intactByType(canSafelyHitCampingPlot ? ['beachvolley', 'canoe', 'kiosk', 'tent'] : ['beachvolley', 'canoe', 'kiosk']).find(
      p => terrain[p.id] === 'beach' || terrain[p.id] === 'water'
    ) ||
    intactByType(canSafelyHitCampingPlot ? ['beachvolley', 'kiosk', 'tent'] : ['beachvolley', 'kiosk'])[0];
  const fallbackDamageTarget =
    pierPlot ||
    intactByType(canSafelyHitCampingPlot ? ['canoe', 'sauna', 'kiosk', 'rv', 'service'] : ['canoe', 'sauna', 'kiosk', 'service']).find(
      p => p.id !== fallbackDestroyTarget?.id
    );

  if (allowCostlyEvents && (fallbackDestroyTarget || fallbackDamageTarget)) {
    // Give higher priority when player actually built golf or pier so they get the signature experience!
    const floodWeight = golfPlot && pierPlot ? 3.2 : golfPlot || pierPlot ? 2.2 : 1.1;
    candidates.push({
      id: 'dam_flood',
      weight: floodWeight,
      build: () => {
        const mutations: WorldEventPlotMutation[] = [];
        const impactParts: string[] = [];

        if (fallbackDestroyTarget) {
          const clearCost = getClearCostForType(fallbackDestroyTarget.type, costFactor);
          const lbl = PLOT_LABELS_SV[fallbackDestroyTarget.type];
          mutations.push({
            plotId: fallbackDestroyTarget.id,
            condition: 'destroyed',
            damageNote: `Totalförstörd när dammen brast och vattnet svämmade över stranden. Rensa ${lbl.definite} (${clearCost} kr) för att bygga vad du vill på tomten.`,
            clearDebrisCost: clearCost,
            evictGuest: true,
          });
          impactParts.push(`${lbl.definite} förstördes (rensa tomt #${fallbackDestroyTarget.id + 1})`);
        }

        if (fallbackDamageTarget) {
          const repairCost = getRepairCostForType(fallbackDamageTarget.type, costFactor);
          const lbl = PLOT_LABELS_SV[fallbackDamageTarget.type];
          mutations.push({
            plotId: fallbackDamageTarget.id,
            condition: 'damaged',
            damageNote: `Skadades av de kraftiga vattenmassorna efter dammbristningen och behöver lagas (${repairCost} kr) innan den kan användas igen.`,
            repairCost,
            evictGuest: true,
          });
          impactParts.push(`${lbl.definite} skadades (laga tomt #${fallbackDamageTarget.id + 1})`);
        }

        const destroyedName = fallbackDestroyTarget
          ? PLOT_LABELS_SV[fallbackDestroyTarget.type].definite
          : null;
        const damagedName = fallbackDamageTarget
          ? PLOT_LABELS_SV[fallbackDamageTarget.type].definite
          : null;

        const headline =
          destroyedName && damagedName
            ? `Damm brast i kanalen – ${destroyedName} förstörd och ${damagedName} skadad!`
            : destroyedName
            ? `Damm brast högre upp i kanalen – ${destroyedName} på ${campsiteName} spolades bort!`
            : `Översvämning vid ${campsiteName} – ${damagedName} skadad av vattenmassorna!`;

        const subheadline =
          destroyedName && damagedName
            ? `Stranden vid ${campsiteName} svämmade över i natt: ${destroyedName} gick inte att rädda medan ${damagedName} behöver repareras.`
            : `Kraftiga vattenmassor från en brusten damm högre upp i kanalen nådde stranden vid ${campsiteName} under morgontimmarna.`;

        const body =
          destroyedName && damagedName
            ? `Räddningstjänsten meddelar att ingen person kom till skada, men förödelsen är tydlig: ${destroyedName} på plats #${fallbackDestroyTarget!.id + 1} är helt förstörd och måste rensas bort innan ny byggnation kan ske. Samtidigt klarade sig ${damagedName} på plats #${fallbackDamageTarget!.id + 1} med lindrigare skador och kan lagas till rimlig kostnad.`
            : destroyedName
            ? `Ingen gäst kom till skada, men vattenmassorna förstörde ${destroyedName} på plats #${fallbackDestroyTarget!.id + 1}. Klicka på tomten för att rensa bråtet så kan du sedan bygga vad du vill på platsen.`
            : `Ingen gäst kom till skada, men ${damagedName} på plats #${fallbackDamageTarget!.id + 1} fick rejäla skador och är avstängd tills den har lagats.`;

        return {
          eventId: 'dam_flood',
          plotMutations: mutations,
          moneyDelta: 0,
          ratingDelta: 0,
          logText: `🌊 Dammbristning i kanalen! ${impactParts.join(' · ')}. Klicka på drabbade rutor för att rensa eller laga.`,
          logTone: 'warning',
          article: {
            id: `world_dam_flood_day_${day}`,
            kind: 'world_event',
            paperName: region.paperName,
            sectionLabel: `Extranytt · Översvämning ${region.regionLabel}`,
            day,
            headline,
            subheadline,
            byline: 'Av Martin Ekström, nyhetsreporter',
            lead: `En gammal fördämning högre upp i kanalsystemet brast under natten och skickade en våg av vatten rakt in över strandkanten vid ${campsiteName}.`,
            body,
            quote: 'Vattnet steg på bara några minuter! Som tur var hann alla gäster i säkerhet, men stranden fick sig en rejäl törn.',
            quoteAuthor: 'Ögonvittne på campingen',
            illustration: 'event_flood',
            illustrationCaption: 'Vattenmassorna från kanalen svämmade över stranden under natten.',
            closeButtonLabel: 'Inspektera skadorna på kartan',
            impactBadge: `🌊 Direkt påverkan: ${impactParts.join(' · ')}`,
            impactTone: 'negative',
          },
        };
      },
    });
  }

  // 2. LIGHTNING STRIKE ON SPECIFIC PLOT (Exact user scenario: lightning on plot #X, guests safe, 600 kr insurance deductible)
  if (allowCostlyEvents && intactBuilt.length > 0 && money >= 1500) {
    const occupiedPlots = intactBuilt.filter(p => guests.some(g => g.plotId === p.id));
    const campingPlots = intactByType(['rv', 'tent', 'vip']);
    const lightningTarget =
      occupiedPlots.length > 0
        ? pickRandom(occupiedPlots)
        : campingPlots.length > 0
        ? pickRandom(campingPlots)
        : pickRandom(intactBuilt);
    const deductible = 600;
    const plotNum = lightningTarget.id + 1;
    const occupant = guests.find(g => g.plotId === lightningTarget.id);

    candidates.push({
      id: 'lightning_strike',
      weight: 1.6,
      build: () => ({
        eventId: 'lightning_strike',
        plotMutations: [],
        moneyDelta: -deductible,
        ratingDelta: 0,
        logText: `⚡ Blixtnedslag på plats #${plotNum}! Gästerna klarade sig helt oskadda, men campingen betalar ${deductible} kr i försäkringssjälvrisk.`,
        logTone: 'warning',
        article: {
          id: `world_lightning_day_${day}`,
          kind: 'world_event',
          paperName: region.paperName,
          sectionLabel: `Lokalnytt · Dramatik ${region.regionLabel}`,
          day,
          headline: `Blixtnedslag på plats ${plotNum} vid ${campsiteName} – gästerna klarade sig!`,
          subheadline: `Ett kraftigt åskoväder drog förbi under natten. Ingen skadades men campingen får stå för försäkringens självrisk på ${deductible} kr.`,
          byline: 'Av Karin Lindholm, lokalreporter',
          lead: `Det small ordentligt när blixten slog ner alldeles intill plats #${plotNum} på ${campsiteName} i nattens åskväder.`,
          body: `${occupant ? `Gästerna (${occupant.name}) på platsen` : 'Gästerna på platsen'} klarade sig helt utan skador tack vare snabba insatser och jordfelsbrytare. Försäkringsbolaget täcker skadorna på utrustningen, men campingen står för självrisken på ${deductible} kr.`,
          quote: 'Det blixtrade till och luktade svavel, men personalen var framme på en minut och såg till att vi mådde bra. Otrolig tur i oturen!',
          quoteAuthor: occupant ? `${occupant.name}, plats ${plotNum}` : `Gäst på plats ${plotNum}`,
          illustration: 'event_lightning',
          illustrationCaption: `Plats #${plotNum} klarade sig utan personskador efter nattens blixtnedslag.`,
          closeButtonLabel: `Betala självrisk (${deductible} kr) & fortsätt`,
          impactBadge: `⚡ Försäkringssjälvrisk: -${deductible} kr drogs från kassan · Alla gäster oskadda`,
          impactTone: 'negative',
        },
      }),
    });
  }

  // 3. FALLEN PINE TREE DESTROYS A PLOT (Clear debris -> build anything!)
  const pineTargets = intactByType(canSafelyHitCampingPlot ? ['tent', 'rv', 'kiosk', 'beachvolley'] : ['kiosk', 'beachvolley']);
  if (allowCostlyEvents && pineTargets.length > 0) {
    const target = pickRandom(pineTargets);
    const lbl = PLOT_LABELS_SV[target.type];
    const clearCost = getClearCostForType(target.type, costFactor);
    const plotNum = target.id + 1;

    candidates.push({
      id: 'fallen_pine',
      weight: 1.2,
      build: () => ({
        eventId: 'fallen_pine',
        plotMutations: [
          {
            plotId: target.id,
            condition: 'destroyed',
            damageNote: `En gammal jättetall föll över ${lbl.definite} i stormbyn. Rensa tomten (${clearCost} kr) så kan du bygga nytt här.`,
            clearDebrisCost: clearCost,
            evictGuest: true,
          },
        ],
        moneyDelta: 0,
        ratingDelta: 0,
        logText: `🌲 Stormfälld tall förstörde ${lbl.definite} på plats #${plotNum}! Klicka på rutan för att rensa (${clearCost} kr) och bygga nytt.`,
        logTone: 'warning',
        article: {
          id: `world_fallen_pine_day_${day}`,
          kind: 'world_event',
          paperName: region.paperName,
          sectionLabel: `Lokalnytt · Väder ${region.regionLabel}`,
          day,
          headline: `Jättetall föll över plats ${plotNum} på ${campsiteName}`,
          subheadline: `Plötslig fallvind knäckte en hundraårig tall – ${lbl.definite} krossades men ingen person kom till skada.`,
          byline: 'Av Martin Ekström, nyhetsreporter',
          lead: `En kraftig vindby slet under morgonen omkull en stor tall vid ${campsiteName}, som föll rakt över ${lbl.definite} på plats #${plotNum}.`,
          body: `Som väl var stod ingen i vägen när trädet knäcktes. Anläggningen på plats #${plotNum} är dock helt förstörd och måste röjas och rensas bort innan tomten kan bebyggas på nytt.`,
          quote: 'Vilket brak! Det lät som ett godståg genom tallskogen. Skönt att alla klarade sig helskinnade.',
          quoteAuthor: 'Granne på campingen',
          illustration: 'event_storm',
          illustrationCaption: `Plats #${plotNum} behöver rensas från grenar och bråte innan något nytt kan byggas.`,
          closeButtonLabel: 'Till kartan – rensa platsen',
          impactBadge: `🌲 Plats #${plotNum} (${lbl.singular}) förstörd · Klicka på rutan för att rensa (${clearCost} kr)`,
          impactTone: 'negative',
        },
      }),
    });
  }

  // 4. COASTAL / LAKE STORM DAMAGES A FACILITY + BLOWS LEAVES ONTO GRASS
  const stormTargets = intactByType([
    'kiosk',
    'sauna',
    'pier',
    'canoe',
    'restaurant',
    'pub',
    'spa',
    'shellfish',
    'beachvolley',
  ]);
  if (allowCostlyEvents && stormTargets.length > 0) {
    const target = pickRandom(stormTargets);
    const lbl = PLOT_LABELS_SV[target.type];
    const repairCost = getRepairCostForType(target.type, costFactor);
    const plotNum = target.id + 1;

    candidates.push({
      id: 'autumn_storm',
      weight: 1.2,
      build: () => ({
        eventId: 'autumn_storm',
        plotMutations: [
          {
            plotId: target.id,
            condition: 'damaged',
            damageNote: `Tak och fasad skadades i nattens stormbyar. Laga ${lbl.definite} (${repairCost} kr) för att öppna igen.`,
            repairCost,
          },
        ],
        moneyDelta: 0,
        ratingDelta: 0,
        grassBoost: 20,
        logText: `💨 Hård blåst skadade ${lbl.definite} på plats #${plotNum}! Klicka på rutan för att laga (${repairCost} kr).`,
        logTone: 'warning',
        article: {
          id: `world_storm_day_${day}`,
          kind: 'world_event',
          paperName: region.paperName,
          sectionLabel: `Vädervarning · ${region.regionLabel}`,
          day,
          headline: `Kuling drog in över ${campsiteName} – ${lbl.definite} skadad`,
          subheadline: `Lösa plankor, grenar på gräsmattorna och tillfälligt stopp i verksamheten tills skadorna reparerats.`,
          byline: 'Av Henrik Sjöberg, lokalreporter',
          lead: `Ett oväntat lågtryck med hårda vindbyar svepte in ${region.regionLabel} under natten och lämnade spår efter sig på ${campsiteName}.`,
          body: `Värst drabbad blev ${lbl.definite} på plats #${plotNum}, som fick vindskador och håller stängt tills en hantverkare lagat den. Dessutom täcktes gräsmattorna av kvistar och löv.`,
          quote: 'Markiserna fladdrade rejält i natt, men nu när vinden mojnat hoppas vi snart kunna besöka anläggningen igen!',
          quoteAuthor: 'Stamgäst på campingen',
          illustration: 'event_storm',
          illustrationCaption: `Vindbyarna skadade ${lbl.definite} – klicka på byggnaden för att laga den.`,
          closeButtonLabel: 'Se skadan på kartan',
          impactBadge: `🔧 ${lbl.definite} (plats #${plotNum}) skadad – laga för ${repairCost} kr · Extra löv på gräsmattan`,
          impactTone: 'negative',
        },
      }),
    });
  }

  // 5. POWER GRID SURGE DAMAGES 1-2 RV / VIP ELECTRIC POSTS
  const electricPlots = intactByType(['rv', 'vip']);
  if (allowCostlyEvents && canSafelyHitCampingPlot && electricPlots.length > 0) {
    const shuffled = [...electricPlots].sort(() => Math.random() - 0.5);
    const maxAffected = Math.min(2, Math.max(1, intactCampingPlots.length - 1), shuffled.length);
    const affected = shuffled.slice(0, maxAffected);
    const repairCost = scaleCost(250, costFactor);
    const plotNumsLabel = affected.map(p => `#${p.id + 1}`).join(' och ');

    candidates.push({
      id: 'power_grid_surge',
      weight: 1.15,
      build: () => ({
        eventId: 'power_grid_surge',
        plotMutations: affected.map(p => ({
          plotId: p.id,
          condition: 'damaged' as const,
          damageNote: `Elstolpen slog ut vid nattens överspänning. Laga elstolpen (${repairCost} kr) så kan platsen hyras ut igen.`,
          repairCost,
          evictGuest: true,
        })),
        moneyDelta: 0,
        ratingDelta: 0,
        logText: `🔌 Överspänning slog ut elstolpen på plats ${plotNumsLabel}! Laga för ${repairCost} kr/plats.`,
        logTone: 'warning',
        article: {
          id: `world_power_surge_day_${day}`,
          kind: 'world_event',
          paperName: region.paperName,
          sectionLabel: `Lokalnytt · Elnät ${region.regionLabel}`,
          day,
          headline: `Strömspik slog ut elstolpar på ${campsiteName}`,
          subheadline: `Plats ${plotNumsLabel} står strömlösa efter en störning i det lokala elnätet och behöver lagas innan nya husbilar kan checka in.`,
          byline: 'Av Karin Lindholm, lokalreporter',
          lead: `En plötslig överspänning i det regionala elnätet brände säkringar och eluttag vid ${campsiteName} under morgonen.`,
          body: `Elstolparna på plats ${plotNumsLabel} har stängts av av säkerhetsskäl och ger inga intäkter förrän de åtgärdats. Klicka på respektive skadad plats på kartan för att laga elstolpen.`,
          quote: 'Kaffebryggaren dog mitt i morgonkaffet! Men det är skönt att campingen tar elsäkerheten på allvar.',
          quoteAuthor: 'Husbilsgäst vid receptionen',
          illustration: 'event_lightning',
          illustrationCaption: `Elstolparna på plats ${plotNumsLabel} behöver lagas innan de kan hyras ut igen.`,
          closeButtonLabel: 'Inspektera elstolparna',
          impactBadge: `🔌 ${affected.length} elstolpe(ar) skadade (${plotNumsLabel}) · Laga för ${repairCost} kr st`,
          impactTone: 'negative',
        },
      }),
    });
  }

  // 6. WATER PIPE BURST IN SERVICE HOUSE / RESTAURANT / SPA / SHELLFISH
  const waterBuildings = intactByType(['service', 'restaurant', 'shellfish', 'spa']);
  if (allowCostlyEvents && waterBuildings.length > 0) {
    const target = pickRandom(waterBuildings);
    const lbl = PLOT_LABELS_SV[target.type];
    const repairCost = scaleCost(450, costFactor);
    const plotNum = target.id + 1;

    candidates.push({
      id: 'water_pipe_burst',
      weight: 1.15,
      build: () => ({
        eventId: 'water_pipe_burst',
        plotMutations: [
          {
            plotId: target.id,
            condition: 'damaged',
            damageNote: `En vattenledning sprack under natten. Laga rören (${repairCost} kr) så att ${lbl.definite} kan öppna igen.`,
            repairCost,
          },
        ],
        moneyDelta: 0,
        ratingDelta: 0,
        logText: `🚰 Vattenläcka i ${lbl.definite} (plats #${plotNum})! Stängd tills den lagas (${repairCost} kr).`,
        logTone: 'warning',
        article: {
          id: `world_water_leak_day_${day}`,
          kind: 'world_event',
          paperName: region.paperName,
          sectionLabel: `Lokalnytt · Driftstörning`,
          day,
          headline: `Vattenläcka stoppar ${lbl.definite} på ${campsiteName}`,
          subheadline: `Sprucken ledning tvingade fram tillfällig avstängning – rörläggare står redo att rycka in.`,
          byline: 'Av Martin Ekström, nyhetsreporter',
          lead: `Under tidiga morgontimmarna upptäcktes en kraftig vattenläcka vid ${lbl.definite} (plats #${plotNum}) på ${campsiteName}.`,
          body: `Huvudkranen stängdes snabbt av för att undvika större skador, men anläggningen står nu ur drift tills ledningen lagats. Reparationen kostar ${repairCost} kr direkt från tomtmenyn.`,
          quote: 'Personalen reagerade blixtsnabbt med avstängningen! Nu hoppas vi att rörläggaren får igång vattnet snarast.',
          quoteAuthor: 'Morgonpigg campare',
          illustration: 'event_water_leak',
          illustrationCaption: `Plats #${plotNum} (${lbl.singular}) är tillfälligt avstängd tills läckan lagas.`,
          closeButtonLabel: 'Till kartan – laga läckan',
          impactBadge: `🚰 ${lbl.definite} (plats #${plotNum}) avstängd · Laga vattenläckan för ${repairCost} kr`,
          impactTone: 'negative',
        },
      }),
    });
  }

  // 7. WILD BOAR RAID (Tears up turf + destroys a golf/tent plot OR fence repair bill)
  if (allowCostlyEvents && intactBuilt.length > 0) {
    const boarTarget = intactByType(canSafelyHitCampingPlot ? ['golf', 'tent', 'beachvolley'] : ['golf', 'beachvolley'])[0];
    const clearCost = boarTarget ? getClearCostForType(boarTarget.type, costFactor) : 0;
    const fenceCost = scaleCost(350, costFactor);

    candidates.push({
      id: 'wild_boar_raid',
      weight: 1.05,
      build: () => {
        if (boarTarget) {
          const lbl = PLOT_LABELS_SV[boarTarget.type];
          const plotNum = boarTarget.id + 1;
          return {
            eventId: 'wild_boar_raid',
            plotMutations: [
              {
                plotId: boarTarget.id,
                condition: 'destroyed',
                damageNote: `Vildsvin bökade upp hela ${lbl.definite} i natt! Rensa tomten (${clearCost} kr) så kan du bygga vad du vill här.`,
                clearDebrisCost: clearCost,
                evictGuest: true,
              },
            ],
            moneyDelta: 0,
            ratingDelta: 0,
            grassBoost: 30,
            logText: `🐗 Vildsvin bökade upp ${lbl.definite} på plats #${plotNum} och gräsmattorna! Rensa tomten (${clearCost} kr).`,
            logTone: 'warning',
            article: {
              id: `world_wild_boar_day_${day}`,
              kind: 'world_event',
              paperName: region.paperName,
              sectionLabel: `Lokalnytt · Natur & Vilt ${region.regionLabel}`,
              day,
              headline: `Vildsvinsflock bökade upp ${campsiteName} i natt!`,
              subheadline: `Hela ${lbl.definite} på plats ${plotNum} förvandlades till åkermark – och gräsmattorna behöver klippas.`,
              byline: 'Av Henrik Sjöberg, lokalreporter',
              lead: `En nyfiken vildsvinsflock tog sig in på ${campsiteName} i gryningen och gick hårt åt både gräsmattor och ${lbl.definite}.`,
              body: `Ingen gäst kom nära djuren, men plats #${plotNum} är helt uppbökad och måste rensas innan något nytt kan byggas där. Dessutom behöver gräsklipparen en extra runda efter nattens besök.`,
              quote: 'Jag kikade ut genom husvagnsfönstret vid fyra på morgonen och såg sju vildsvin springa förbi! Vilket äventyr!',
              quoteAuthor: 'Barnfamilj på besök',
              illustration: 'event_boar',
              illustrationCaption: `Plats #${plotNum} (${lbl.singular}) bökades upp helt av nattens vildsvinsbesök.`,
              closeButtonLabel: 'Inspektera tomten',
              impactBadge: `🐗 ${lbl.definite} (plats #${plotNum}) förstörd · Rensa för ${clearCost} kr + gräsmattor uppbökade`,
              impactTone: 'negative',
            },
          };
        }

        return {
          eventId: 'wild_boar_raid',
          plotMutations: [],
          moneyDelta: -fenceCost,
          ratingDelta: 0,
          grassBoost: 35,
          logText: `🐗 Vildsvin bökade upp gräsmattorna och staketet! Lagning av staket: -${fenceCost} kr.`,
          logTone: 'warning',
          article: {
            id: `world_wild_boar_day_${day}`,
            kind: 'world_event',
            paperName: region.paperName,
            sectionLabel: `Lokalnytt · Natur & Vilt ${region.regionLabel}`,
            day,
            headline: `Vildsvin på nattligt besök vid ${campsiteName}`,
            subheadline: `Staketet fick lagas i gryningen (${fenceCost} kr) och gräsmattorna behöver en rejäl runda med klipparen.`,
            byline: 'Av Henrik Sjöberg, lokalreporter',
            lead: `En flock vildsvin tryckte sig igenom ytterstaketet på ${campsiteName} under natten och bökade upp flera gräsytor.`,
            body: `Campingens anläggningar klarade sig utan skador, men akut reparation av staketet kostade ${fenceCost} kr och gräsmattorna ser nu rejält tilltufsade ut.`,
            quote: 'Vildsvinen verkade trivas lika bra här som vi! Tur att staketet lagades direkt på morgonen.',
            quoteAuthor: 'Morgonpromenerande gäst',
            illustration: 'event_boar',
            illustrationCaption: 'Staketet har lagats, men gräsmattorna bär tydliga spår efter nattens vildsvin.',
            closeButtonLabel: 'Förstått',
            impactBadge: `🐗 Staketlagning: -${fenceCost} kr · Gräsnivån ökade kraftigt`,
            impactTone: 'negative',
          },
        };
      },
    });
  }

  // 8. MOSQUITO INVASION AFTER RAIN (Negative operational hit)
  const trapCost = scaleCost(300, costFactor);
  if (allowCostlyEvents && guests.length >= 2 && money >= trapCost * 2.5) {
    candidates.push({
      id: 'mosquito_invasion',
      weight: 0.95,
      build: () => ({
        eventId: 'mosquito_invasion',
        plotMutations: [],
        moneyDelta: -trapCost,
        ratingDelta: -0.2,
        evictOneGuest: true,
        logText: `🦟 Mygginvasion efter regnvädret! Inköp av myggfällor (-${trapCost} kr), 1 gäst åkte tidigt och betyget sjönk -0.2 ⭐.`,
        logTone: 'warning',
        article: {
          id: `world_mosquito_day_${day}`,
          kind: 'world_event',
          paperName: region.paperName,
          sectionLabel: `Sommarnytt · ${region.regionLabel}`,
          day,
          headline: `Mygginvasion drar in över ${campsiteName} efter varma skurar`,
          subheadline: `En familj packade ihop i förtid och campingen tvingades akutköpa myggfällor för ${trapCost} kr.`,
          byline: 'Av Karin Lindholm, lokalreporter',
          lead: `Efter varma nätter och fuktig luft har myggorna slagit till med full kraft ${region.regionLabel}.`,
          body: `På ${campsiteName} köpte ledningen snabbt in extra myggspiraler och fällor för ${trapCost} kr för att lugna gästerna. En gäst valde ändå att åka hem en dag tidigare och betyget dippade med 0,2 stjärnor.`,
          quote: 'Vi älskar campingen, men ikväll kändes det som att myggen bar bort grillkorven själva!',
          quoteAuthor: 'Skrattande men myggbiten gäst',
          illustration: 'event_boar',
          illustrationCaption: 'Campingledningen satte snabbt ut myggfällor runt hela området.',
          closeButtonLabel: 'Jaga bort myggen & fortsätt',
          impactBadge: `🦟 Myggfällor: -${trapCost} kr · Betyg: -0.2 ⭐ · 1 gäst checkade ut tidigt`,
          impactTone: 'negative',
        },
      }),
    });
  }

  // 9. HEATWAVE & BEACH RECORD (Positive!)
  candidates.push({
    id: 'heatwave_boom',
    weight: 1.1,
    build: () => ({
      eventId: 'heatwave_boom',
      plotMutations: [],
      moneyDelta: 450,
      ratingDelta: 0.2,
      bonusCampaign: {
        title: 'Värmebölja & badrekord',
        description: 'Soliga sommartidningar lockar +4 extra gäster i 3 dagar',
        bonusGuests: 4,
        durationDays: 3,
      },
      logText: '☀️ Värmebölja & badrekord! +450 kr i extra glass- & dryckesförsäljning, +0.2 ⭐ och +4 extra gäster i 3 dagar!',
      logTone: 'success',
      article: {
        id: `world_heatwave_day_${day}`,
        kind: 'world_event',
        paperName: region.paperName,
        sectionLabel: `Sommarnytt · Väderrekord`,
        day,
        headline: `Hett sommarväder skapar gästboom på ${campsiteName}!`,
        subheadline: `29 grader i skuggan och rekordförsäljning av glass och kylda drycker – nya gäster strömmar till ${region.regionLabel}.`,
        byline: 'Av Sofia Lindqvist, nöjes- och reseredaktör',
        lead: `Semesterfirare från hela landet styr nu kosan mot ${campsiteName} när sommarens varmaste vecka rullar in.`,
        body: `Kassan klirrar extra (+450 kr) efter rekordförsäljning i värmen, stämningen är på topp (+0,2 ⭐) och de kommande tre dagarna väntas rejält med extragäster som vill svalka sig ${region.waterPhrase}.`,
        quote: 'Det här är svensk sommar när den är som allra bäst – sol, bad och fantastisk stämning!',
        quoteAuthor: 'Semesterfirare på stranden',
        illustration: 'event_heatwave',
        illustrationCaption: 'Strålande solsken lockar semesterfirare från hela regionen.',
        closeButtonLabel: 'Härligt – öppna bommarna! ☀️',
        impactBadge: '☀️ Bonus: +450 kr i kassan · +0.2 ⭐ betyg · +4 extra gäster i 3 dagar',
        impactTone: 'positive',
      },
    }),
  });

  // 10. TRAVEL TV SHOW FILMS AT THE CAMPSITE (Positive!)
  if (intactBuilt.length >= 2) {
    candidates.push({
      id: 'travel_tv_feature',
      weight: 1.0,
      build: () => ({
        eventId: 'travel_tv_feature',
        plotMutations: [],
        moneyDelta: 0,
        ratingDelta: 0.3,
        bonusCampaign: {
          title: 'TV-inslag: Sommarpärlor',
          description: 'Populärt reseprogram ger +5 extra gäster i 3 dagar',
          bonusGuests: 5,
          durationDays: 3,
        },
        logText: `📺 Reseprogram filmade på ${campsiteName}! +0.3 ⭐ betyg och +5 extra gäster under 3 dagar!`,
        logTone: 'success',
        article: {
          id: `world_tv_feature_day_${day}`,
          kind: 'world_event',
          paperName: region.paperName,
          sectionLabel: `Nöje & Resor · TV-succé`,
          day,
          headline: `TV-program hyllar ${campsiteName} som ”sommarens hetaste smultronställe”`,
          subheadline: `Efter gårdagens TV-sändning har bokningstelefonen gått varm – gästerna strömmar in.`,
          byline: 'Av Sofia Lindqvist, nöjes- och reseredaktör',
          lead: `Hundratusentals tittare bänkade sig i sofforna när populära reseprogrammet ”Svenska Sommarpärlor” sände direkt från ${campsiteName}.`,
          body: `Programledaren öste beröm över atmosfären ${region.regionLabel}. Effekten lät inte vänta på sig: betyget hoppar upp med +0,3 stjärnor och +5 extra gäster per dag lockas hit under de kommande tre dygnen.`,
          quote: 'Vi såg campingen på TV igår kväll och packade husbilen direkt imorse – det är ännu finare i verkligheten!',
          quoteAuthor: 'Nyanlända husbilsgäster',
          illustration: 'event_festival',
          illustrationCaption: 'TV-teamets besök gav campingen rikstäckande reklam helt gratis.',
          closeButtonLabel: 'Fantastiskt – välkomna gästerna! 📺',
          impactBadge: '📺 TV-effekt: +0.3 ⭐ betyg · +5 extra gäster i 3 dagar!',
          impactTone: 'positive',
        },
      }),
    });
  }

  // 11. LOCAL SUMMER MUSIC FESTIVAL INFLUX (Positive!)
  candidates.push({
    id: 'music_festival_influx',
    weight: 1.0,
    build: () => ({
      eventId: 'music_festival_influx',
      plotMutations: [],
      moneyDelta: 600,
      ratingDelta: 0.1,
      bonusCampaign: {
        title: 'Sommarfestival i grannbyn',
        description: 'Festivalbesökare söker boende (+6 extra gäster i 3 dagar)',
        bonusGuests: 6,
        durationDays: 3,
      },
      logText: '🎸 Sommarfestival i grannbyn! +600 kr i förskottsbokningar och +6 extra gäster i 3 dagar!',
      logTone: 'success',
      article: {
        id: `world_festival_day_${day}`,
        kind: 'world_event',
        paperName: region.paperName,
        sectionLabel: `Kultur & Nöje · ${region.regionLabel}`,
        day,
        headline: `Sommarfestivalen drar rekordpublik – full rusning till ${campsiteName}!`,
        subheadline: `Hotellen i trakten är slutsålda och festivalbesökarna bokar tält- och husbilsplatser i förskott.`,
        byline: 'Av Sofia Lindqvist, nöjes- och reseredaktör',
        lead: `Helgens stora musik- och matfestival i grannbyn har skapat en riktig bokningsrusch för ${campsiteName}.`,
        body: `Flera glada festivalgäster har redan betalat förskottsavgifter (+600 kr direkt i kassan) och de kommande tre dagarna väntas en rejäl våg av extra besökare.`,
        quote: 'Bästa boendet under festivalen – lugnt på morgonen och bara en kort cykeltur till scenen!',
        quoteAuthor: 'Festivalbesökare med gitarr',
        illustration: 'event_festival',
        illustrationCaption: 'Glada festivalbesökare skapar liv och rörelse på campingen.',
        closeButtonLabel: 'Sätt på musiken! 🎸',
        impactBadge: '🎸 Festivalbonus: +600 kr i förskottsbokningar · +0.1 ⭐ · +6 extra gäster i 3 dagar',
        impactTone: 'positive',
      },
    }),
  });

  // 12. MUNICIPALITY ECO & TOURISM AWARD (Positive, requires good rating & clean service)
  if (rating >= 2.8 && serviceDirtDays === 0) {
    candidates.push({
      id: 'municipality_eco_award',
      weight: 1.0,
      build: () => ({
        eventId: 'municipality_eco_award',
        plotMutations: [],
        moneyDelta: 1200,
        ratingDelta: 0.2,
        logText: `🏅 ${campsiteName} vann kommunens turism- och miljöpris! +1 200 kr i stipendium och +0.2 ⭐ betyg!`,
        logTone: 'success',
        article: {
          id: `world_eco_award_day_${day}`,
          kind: 'world_event',
          paperName: region.paperName,
          sectionLabel: `Lokalnytt · Utmärkelse`,
          day,
          headline: `${campsiteName} tilldelas årets turism- och miljöpris!`,
          subheadline: `Kommunstyrelsen lyfter fram välskött miljö och högt gästbetyg – delar ut 1 200 kr i utvecklingsstipendium.`,
          byline: 'Av Karin Lindholm, lokalreporter',
          lead: `Under en ceremoni i kommunhuset idag utsågs ${campsiteName} till vinnare av årets lokala turism- och miljöutmärkelse ${region.regionLabel}.`,
          body: `Juryns motivering betonar det fina skicket på campingen och den varma gästfriheten. Utöver äran och +0,2 stjärnor i betyg får anläggningen 1 200 kr direkt in i campingkassan.`,
          quote: 'En förebild för hela besöksnäringen i vår kommun – stort grattis till campingchefen!',
          quoteAuthor: 'Kommunens turismchef',
          illustration: 'event_award',
          illustrationCaption: 'Stipendium och diplom delas ut till en stolt campingchef.',
          closeButtonLabel: 'Ta emot priset (+1 200 kr) 🏅',
          impactBadge: '🏅 Utmärkelse: +1 200 kr stipendium · +0.2 ⭐ i betyg',
          impactTone: 'positive',
        },
      }),
    });
  }

  if (candidates.length === 0) return null;

  // Anti-repetition: prefer events not seen recently
  const recentSet = new Set(seenEventIds.slice(-7));
  const unseen = candidates.filter(c => !recentSet.has(c.id));
  const pool = unseen.length > 0 ? unseen : candidates;

  // Weighted random pick
  const totalWeight = pool.reduce((sum, c) => sum + c.weight, 0);
  let r = Math.random() * totalWeight;
  for (const cand of pool) {
    r -= cand.weight;
    if (r <= 0) return cand.build();
  }
  return pool[pool.length - 1].build();
};
