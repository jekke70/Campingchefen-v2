export type GuestMemberRole = 'adult' | 'child' | 'pet';

export interface GuestMember {
  name: string;
  role: GuestMemberRole;
  age?: number;
  shirtColor: string;
  hairColor: string;
  skinTone: string;
  hat?: 'cap' | 'sunhat' | 'beanie' | 'none';
  petBreed?: 'golden' | 'terrier' | 'dachshund';
}

export type VehicleStyle =
  | 'dome_tent'
  | 'tunnel_tent'
  | 'tipi_tent'
  | 'aframe_tent'
  | 'rooftop_tent'
  | 'alcove_rv'
  | 'camper_van'
  | 'integrated_rv'
  | 'swedish_caravan'
  | 'teardrop_caravan'
  | 'family_caravan';

export type AccessoryId =
  // Kids accessories
  | 'beach_ball'
  | 'sandbox_toys'
  | 'scooter'
  | 'badminton'
  | 'swim_flamingo'
  | 'kite'
  | 'bubbles'
  | 'play_tent'
  // Adults-only accessories
  | 'kettle_grill'
  | 'camping_furniture'
  | 'parasol'
  | 'hammock'
  | 'guitar'
  | 'ebikes'
  | 'lanterns'
  | 'fishing_gear'
  | 'sun_loungers'
  | 'fika_table'
  // Special / universal
  | 'dog_bowl'
  | 'vip_deck';

export type SceneBackdrop = 'sunny_meadow' | 'birch_glade' | 'golden_hour' | 'coastal_breeze' | 'nordic_morning';

export interface VehiclePalette {
  id: string;
  primary: string;
  secondary: string;
  accent: string;
  trim: string;
}

export interface GuestSceneProfile {
  vehicle: VehicleStyle;
  vehicleLabel: string;
  palette: VehiclePalette;
  backdrop: SceneBackdrop;
  members: GuestMember[];
  accessories: AccessoryId[];
  hasKids: boolean;
  hasPet: boolean;
  moodCaption: string;
  sceneSeed: number;
}

export interface GeneratedGuestBundle {
  displayName: string;
  type: 'tent' | 'rv' | 'family';
  scene: GuestSceneProfile;
}

const VEHICLE_PALETTES: VehiclePalette[] = [
  { id: 'swedish_red', primary: '#c1121f', secondary: '#fdf0d5', accent: '#780000', trim: '#ffffff' },
  { id: 'forest_pine', primary: '#2d6a4f', secondary: '#d8f3dc', accent: '#1b4332', trim: '#f4f1ea' },
  { id: 'nordic_sky', primary: '#2b6cb0', secondary: '#ebf8ff', accent: '#1a365d', trim: '#ffd166' },
  { id: 'retro_mint', primary: '#38a3a5', secondary: '#f0fdfa', accent: '#22577a', trim: '#f4a261' },
  { id: 'mustard_sun', primary: '#d97706', secondary: '#fef3c7', accent: '#92400e', trim: '#fffbeb' },
  { id: 'terracotta', primary: '#bc6c25', secondary: '#faedcd', accent: '#7f4f24', trim: '#fefae0' },
  { id: 'ocean_navy', primary: '#1d3557', secondary: '#f1faee', accent: '#e63946', trim: '#a8dadc' },
  { id: 'berry_plum', primary: '#7b2cbf', secondary: '#f3e8ff', accent: '#3c096c', trim: '#ffd166' },
];

const BACKDROPS: SceneBackdrop[] = [
  'sunny_meadow',
  'birch_glade',
  'golden_hour',
  'coastal_breeze',
  'nordic_morning',
];

const TENT_VEHICLES: { style: VehicleStyle; label: string }[] = [
  { style: 'dome_tent', label: 'Kupoltält' },
  { style: 'tunnel_tent', label: 'Familjetunneltält' },
  { style: 'tipi_tent', label: 'Glamping-tältkåta' },
  { style: 'aframe_tent', label: 'Klassiskt ryggåstält' },
  { style: 'rooftop_tent', label: 'Bil med taktält' },
];

const RV_VEHICLES: { style: VehicleStyle; label: string }[] = [
  { style: 'alcove_rv', label: 'Alkovhusbil' },
  { style: 'camper_van', label: 'Plåtis / Camper Van' },
  { style: 'integrated_rv', label: 'Lyxhusbil (Helintegrerad)' },
  { style: 'swedish_caravan', label: 'Svensk husvagn med bil' },
  { style: 'teardrop_caravan', label: 'Retro-husvagn (Teardrop)' },
  { style: 'family_caravan', label: 'Familjehusvagn med förtält' },
];

const VIP_VEHICLES: { style: VehicleStyle; label: string }[] = [
  { style: 'integrated_rv', label: 'VIP-Liner Husbil' },
  { style: 'family_caravan', label: 'Exklusiv Tandem-husvagn' },
  { style: 'camper_van', label: 'Design-Plåtis Deluxe' },
  { style: 'swedish_caravan', label: 'Lyxhusvagn med träaltan' },
];

const KIDS_ACCESSORIES: AccessoryId[] = [
  'beach_ball',
  'sandbox_toys',
  'scooter',
  'badminton',
  'swim_flamingo',
  'kite',
  'bubbles',
  'play_tent',
];

const ADULT_ACCESSORIES: AccessoryId[] = [
  'kettle_grill',
  'camping_furniture',
  'parasol',
  'hammock',
  'guitar',
  'ebikes',
  'lanterns',
  'fishing_gear',
  'sun_loungers',
  'fika_table',
];

const ADULT_FEMALE_NAMES = [
  'Maria', 'Anna', 'Karin', 'Eva', 'Sara', 'Linda', 'Helena', 'Sofia', 'Emma', 'Grete',
  'Barbro', 'Ingrid', 'Astrid', 'Malin', 'Johanna', 'Camilla', 'Freja', 'Lotte', 'Anneli', 'Kerstin',
];

const ADULT_MALE_NAMES = [
  'Anders', 'Lars', 'Johan', 'Måns', 'Erik', 'Viktor', 'Olof', 'Hermann', 'Bengt', 'Göran',
  'Henrik', 'Fredrik', 'Mats', 'Niklas', 'Stefan', 'Pelle', 'Jonas', 'Klas', 'Willem', 'Torsten',
];

const CHILD_NAMES = [
  'Ella', 'Leo', 'Alva', 'Liam', 'Maja', 'Noah', 'Wilma', 'Hugo', 'Ebba', 'Oliver',
  'Astrid', 'Lucas', 'Vera', 'Filip', 'Saga', 'Oskar', 'Nora', 'Viggo', 'Alma', 'Theo',
];

const SURNAMES = [
  'Andersson', 'Lindqvist', 'Svensson', 'Bergström', 'Holm', 'Ekström', 'Nyström',
  'Lundgren', 'Sjöberg', 'Forsberg', 'Engström', 'Müller', 'Van Dijk', 'Solberg',
  'Sandberg', 'Wikström', 'Håkansson', 'Blomqvist', 'Dahl', 'Wallin',
];

const PET_NAMES = [
  'Buster', 'Bella', 'Ludde', 'Molly', 'Sigge', 'Milo', 'Ozzy', 'Bamse', 'Doris', 'Bosse', 'Luna', 'Charlie',
];

const SHIRT_COLORS = [
  '#e63946', '#2a9d8f', '#e9c46a', '#457b9d', '#f4a261', '#6d597a',
  '#52b788', '#3a86ff', '#fb5607', '#ff006e', '#264653', '#8338ec',
];

const HAIR_COLORS = ['#2b2118', '#6b4423', '#d4a34f', '#9b4d2b', '#1c1917', '#b8b2a6', '#4a3219'];
const SKIN_TONES = ['#fbd3b5', '#f1c27d', '#e0ac69', '#c68642', '#ffdfc4'];

const KID_MOOD_CAPTIONS = [
  'Full fart med lek & skratt vid tomten!',
  'Barnen planerar dagens äventyr & bad.',
  'Sommarglädje, såpbubblor och lek hela dagen.',
  'Familjemys i solen med massor av spring i benen!',
  'Sandslott, bollspel och glasspaus på schemat.',
];

const ADULT_MOOD_CAPTIONS = [
  'Avkopplande kaffestund under parasollet.',
  'Kvällsgrillen tänds i lugn och ro.',
  'Fika, fågelkvitter och semesterpuls på topp!',
  'Solstolar, god bok och njutning i naturen.',
  'Livsnjutare på rull med utsikt över campingen.',
];

// Rolling anti-repetition memory so consecutive guests & facility views stay fresh
const recentVehiclePaletteKeys: string[] = [];
const recentAccessorySignatures: string[] = [];
const recentNameKeys: string[] = [];
const recentFacilityVariantMap: Record<string, number[]> = {};

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickFrom<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

function pushBounded(list: string[], value: string, maxLen: number) {
  list.push(value);
  if (list.length > maxLen) list.shift();
}

function createMember(
  name: string,
  role: GuestMemberRole,
  rng: () => number,
  age?: number
): GuestMember {
  const hats: Array<'cap' | 'sunhat' | 'beanie' | 'none'> =
    role === 'child' ? ['cap', 'none', 'cap', 'sunhat'] : ['none', 'sunhat', 'cap', 'none', 'beanie'];
  const breeds: Array<'golden' | 'terrier' | 'dachshund'> = ['golden', 'terrier', 'dachshund'];
  return {
    name,
    role,
    age,
    shirtColor: pickFrom(SHIRT_COLORS, rng),
    hairColor: pickFrom(HAIR_COLORS, rng),
    skinTone: pickFrom(SKIN_TONES, rng),
    hat: role === 'pet' ? 'none' : pickFrom(hats, rng),
    petBreed: role === 'pet' ? pickFrom(breeds, rng) : undefined,
  };
}

export function generateRichGuest(
  plotType: 'tent' | 'rv' | 'vip',
  seedOverride?: number
): GeneratedGuestBundle {
  const seed = seedOverride ?? Math.floor(Math.random() * 9999999) + Date.now() % 100000;
  const rng = seededRandom(seed);

  // Decide party composition
  let hasKids = false;
  let guestType: 'tent' | 'rv' | 'family' = 'tent';

  if (plotType === 'tent') {
    hasKids = rng() < 0.38;
    guestType = hasKids ? 'family' : 'tent';
  } else if (plotType === 'vip') {
    hasKids = rng() < 0.32;
    guestType = hasKids ? 'family' : 'rv';
  } else {
    hasKids = rng() < 0.52;
    guestType = hasKids ? 'family' : 'rv';
  }

  const hasPet = rng() < 0.34;

  // Build members & display name with anti-repetition
  let displayName = '';
  let members: GuestMember[] = [];

  for (let attempt = 0; attempt < 8; attempt++) {
    const m: GuestMember[] = [];
    const female = pickFrom(ADULT_FEMALE_NAMES, rng);
    const male = pickFrom(ADULT_MALE_NAMES, rng);
    const surname = pickFrom(SURNAMES, rng);

    if (hasKids) {
      const twoParents = rng() < 0.85;
      if (twoParents) {
        m.push(createMember(female, 'adult', rng));
        m.push(createMember(male, 'adult', rng));
      } else {
        m.push(createMember(rng() > 0.5 ? female : male, 'adult', rng));
      }
      const kidCount = rng() < 0.55 ? 2 : 1;
      const usedKids = new Set<string>();
      for (let k = 0; k < kidCount; k++) {
        let kidName = pickFrom(CHILD_NAMES, rng);
        while (usedKids.has(kidName)) kidName = pickFrom(CHILD_NAMES, rng);
        usedKids.add(kidName);
        const age = Math.floor(rng() * 9) + 3; // 3–11 år
        m.push(createMember(kidName, 'child', rng, age));
      }
      displayName = `Familjen ${surname}`;
    } else {
      const isCouple = rng() < 0.72;
      if (isCouple) {
        const sameGender = rng() < 0.18;
        if (sameGender) {
          const pool = rng() > 0.5 ? ADULT_FEMALE_NAMES : ADULT_MALE_NAMES;
          const n1 = pickFrom(pool, rng);
          let n2 = pickFrom(pool, rng);
          while (n2 === n1) n2 = pickFrom(pool, rng);
          m.push(createMember(n1, 'adult', rng));
          m.push(createMember(n2, 'adult', rng));
          displayName = `${n1} & ${n2}`;
        } else {
          m.push(createMember(male, 'adult', rng));
          m.push(createMember(female, 'adult', rng));
          displayName = `${male} & ${female}`;
        }
      } else {
        const solo = rng() > 0.5 ? female : male;
        m.push(createMember(solo, 'adult', rng));
        displayName = solo;
      }
    }

    if (hasPet) {
      const petName = pickFrom(PET_NAMES, rng);
      m.push(createMember(petName, 'pet', rng));
    }

    members = m;
    if (!recentNameKeys.includes(displayName)) break;
  }
  pushBounded(recentNameKeys, displayName, 16);

  // Pick vehicle + palette avoiding recent repeats
  const vehiclePool =
    plotType === 'tent' ? TENT_VEHICLES : plotType === 'vip' ? VIP_VEHICLES : RV_VEHICLES;

  let chosenVehicle = pickFrom(vehiclePool, rng);
  let chosenPalette = pickFrom(VEHICLE_PALETTES, rng);

  for (let attempt = 0; attempt < 12; attempt++) {
    const candidateV = pickFrom(vehiclePool, rng);
    const candidateP = pickFrom(VEHICLE_PALETTES, rng);
    const key = `${candidateV.style}_${candidateP.id}`;
    if (!recentVehiclePaletteKeys.includes(key)) {
      chosenVehicle = candidateV;
      chosenPalette = candidateP;
      break;
    }
  }
  pushBounded(recentVehiclePaletteKeys, `${chosenVehicle.style}_${chosenPalette.id}`, 18);

  const backdrop = pickFrom(BACKDROPS, rng);

  // Pick mix-and-match accessories tailored to kids vs adults
  let accessories: AccessoryId[] = [];
  for (let attempt = 0; attempt < 10; attempt++) {
    const chosen: AccessoryId[] = [];
    if (hasKids) {
      // 2-3 kid accessories + 1 cozy family comfort item (grill or furniture or parasol)
      const shuffledKids = [...KIDS_ACCESSORIES].sort(() => rng() - 0.5);
      chosen.push(shuffledKids[0], shuffledKids[1]);
      if (rng() > 0.4) chosen.push(shuffledKids[2]);
      const familyComfort: AccessoryId[] = ['camping_furniture', 'kettle_grill', 'parasol', 'fika_table'];
      chosen.push(pickFrom(familyComfort, rng));
    } else {
      // Adults only: grill, camping furniture, parasol, hammock, guitar, ebikes, etc.
      const shuffledAdults = [...ADULT_ACCESSORIES].sort(() => rng() - 0.5);
      chosen.push(shuffledAdults[0], shuffledAdults[1], shuffledAdults[2]);
      if (rng() > 0.45) chosen.push(shuffledAdults[3]);
    }

    if (hasPet) chosen.push('dog_bowl');
    if (plotType === 'vip') chosen.push('vip_deck');

    const sig = [...chosen].sort().join('+');
    accessories = chosen;
    if (!recentAccessorySignatures.includes(sig)) break;
  }
  pushBounded(recentAccessorySignatures, [...accessories].sort().join('+'), 14);

  const moodCaption = hasKids ? pickFrom(KID_MOOD_CAPTIONS, rng) : pickFrom(ADULT_MOOD_CAPTIONS, rng);

  return {
    displayName,
    type: guestType,
    scene: {
      vehicle: chosenVehicle.style,
      vehicleLabel: chosenVehicle.label,
      palette: chosenPalette,
      backdrop,
      members,
      accessories,
      hasKids,
      hasPet,
      moodCaption,
      sceneSeed: seed,
    },
  };
}

/**
 * Ensures even legacy saved guests (from before rich profiles existed) get a consistent, rich scene profile.
 */
export function resolveGuestSceneProfile(
  guest: {
    id: string;
    name: string;
    type: 'tent' | 'rv' | 'family';
    scene?: GuestSceneProfile;
  },
  plotType: 'tent' | 'rv' | 'vip'
): GuestSceneProfile {
  if (guest.scene && guest.scene.members && guest.scene.members.length > 0) {
    return guest.scene;
  }

  const seed = hashString(`${guest.id}_${guest.name}_${plotType}`);
  const rng = seededRandom(seed);
  const isFamily = guest.type === 'family' || guest.name.toLowerCase().includes('familjen');
  const members: GuestMember[] = [];

  if (isFamily) {
    members.push(createMember(pickFrom(ADULT_FEMALE_NAMES, rng), 'adult', rng));
    members.push(createMember(pickFrom(ADULT_MALE_NAMES, rng), 'adult', rng));
    members.push(createMember(pickFrom(CHILD_NAMES, rng), 'child', rng, Math.floor(rng() * 7) + 4));
    if (rng() > 0.4) {
      members.push(createMember(pickFrom(CHILD_NAMES, rng), 'child', rng, Math.floor(rng() * 6) + 3));
    }
  } else if (guest.name.includes('&')) {
    const parts = guest.name.split('&').map(s => s.trim()).filter(Boolean);
    parts.forEach(p => members.push(createMember(p, 'adult', rng)));
  } else {
    members.push(createMember(guest.name.replace(/ med husbil/i, ''), 'adult', rng));
  }

  const hasPet = rng() < 0.35;
  if (hasPet) {
    members.push(createMember(pickFrom(PET_NAMES, rng), 'pet', rng));
  }

  const vehiclePool =
    plotType === 'tent' ? TENT_VEHICLES : plotType === 'vip' ? VIP_VEHICLES : RV_VEHICLES;
  const chosenVehicle = pickFrom(vehiclePool, rng);
  const chosenPalette = pickFrom(VEHICLE_PALETTES, rng);
  const backdrop = pickFrom(BACKDROPS, rng);

  const accessories: AccessoryId[] = [];
  if (isFamily) {
    const shuffledKids = [...KIDS_ACCESSORIES].sort(() => rng() - 0.5);
    accessories.push(shuffledKids[0], shuffledKids[1], 'camping_furniture');
  } else {
    const shuffledAdults = [...ADULT_ACCESSORIES].sort(() => rng() - 0.5);
    accessories.push(shuffledAdults[0], shuffledAdults[1], shuffledAdults[2]);
  }
  if (hasPet) accessories.push('dog_bowl');
  if (plotType === 'vip') accessories.push('vip_deck');

  return {
    vehicle: chosenVehicle.style,
    vehicleLabel: chosenVehicle.label,
    palette: chosenPalette,
    backdrop,
    members,
    accessories,
    hasKids: isFamily,
    hasPet,
    moodCaption: isFamily ? pickFrom(KID_MOOD_CAPTIONS, rng) : pickFrom(ADULT_MOOD_CAPTIONS, rng),
    sceneSeed: seed,
  };
}

export interface FacilityVariantInfo {
  variantIndex: number;
  headline: string;
  subline: string;
  accentColor: string;
  secondaryColor: string;
  propTag: string;
  visitors: string[];
}

const FACILITY_VARIANTS: Record<string, Omit<FacilityVariantInfo, 'variantIndex'>[]> = {
  kiosk: [
    {
      headline: 'Dagens kulglass: Saltlakrits & Jordgubb',
      subline: 'Soligt kötryck vid glassluckan — mjukglass med strössel är storsäljaren!',
      accentColor: '#ec4899',
      secondaryColor: '#fde68a',
      propTag: '🍦 Strössel & våfflor',
      visitors: ['Lina (kassan)', 'Ella & Leo', 'Göran'],
    },
    {
      headline: 'Mjukglass-party & nybryggt bryggkaffe',
      subline: 'Barnen väljer polkagris-dipp medan föräldrarna fikar i skuggan.',
      accentColor: '#0ea5e9',
      secondaryColor: '#fecdd3',
      propTag: '☕ Kaffe & mjukglass',
      visitors: ['Emil (kassan)', 'Familjen Holm', 'Sara'],
    },
    {
      headline: 'Päronsplit, kanelbullar & kall läsk',
      subline: 'Markisen fladdrar i sommarbrisen och musiken spelar från disken.',
      accentColor: '#10b981',
      secondaryColor: '#fef08a',
      propTag: '🥐 Nybakade bullar',
      visitors: ['Moa (kassan)', 'Karin & Bosse', 'Wilma'],
    },
    {
      headline: 'Sommarkvällens slush & kulglass-special',
      subline: 'Ljusslingan tänds över glassbaren — kön ringlar glad och förväntansfull.',
      accentColor: '#f59e0b',
      secondaryColor: '#fbcfe8',
      propTag: '🍧 Blåbärsslush',
      visitors: ['Tove (kassan)', 'Alva & Hugo', 'Viktor'],
    },
  ],
  restaurant: [
    {
      headline: 'Kvällens special: Grillbuffé & nypotatis',
      subline: 'Kocken vänder entrecôte på utegrillen medan gästerna skålar på altanen.',
      accentColor: '#dc2626',
      secondaryColor: '#fde68a',
      propTag: '🔥 Kolgrill på altanen',
      visitors: ['Kocken Johan', 'Anders & Maria', 'Hermann & Grete'],
    },
    {
      headline: 'Klassisk räkmacka & kall sommardryck',
      subline: 'Parasollen gungar lätt över fullsatta bord med utsikt mot campingen.',
      accentColor: '#b45309',
      secondaryColor: '#fed7aa',
      propTag: '🦐 Handskalade räkor',
      visitors: ['Servitrisen Alma', 'Familjen Svensson', 'Eva'],
    },
    {
      headline: 'Vedugnsbakad pizza & trubadurafton',
      subline: 'Akustisk gitarr på uteserveringen och doft av nygräddad pizza i luften.',
      accentColor: '#15803d',
      secondaryColor: '#fef3c7',
      propTag: '🍕 Pizza & livemusik',
      visitors: ['Trubaduren Pelle', 'Lars & Eva', 'Liam & Maja'],
    },
    {
      headline: 'Svensk husmanskost & jordgubbstårta',
      subline: 'Ljusslingorna glöder varmt när skymningen lägger sig över borden.',
      accentColor: '#9f1239',
      secondaryColor: '#fde68a',
      propTag: '🍓 Sommartårta',
      visitors: ['Kocken Astrid', 'Bengt & Barbro', 'Sofia'],
    },
  ],
  pub: [
    {
      headline: 'Trubadurkväll & lokalt hantverksöl (18+)',
      subline: 'Akustisk gitarr på verandan, skummande sejdlar och glad vuxenstämning i sommarkvällen.',
      accentColor: '#b45309',
      secondaryColor: '#fde68a',
      propTag: '🍺 Endast 18+ · Trubadur',
      visitors: ['Bartendern Micke', 'Anders & Maria', 'Henrik'],
    },
    {
      headline: 'Campingens stora Pubquiz (18+)',
      subline: 'Vuxengästerna klurar på 80-talsmusik och geografi runt de mysiga träborden.',
      accentColor: '#92400e',
      secondaryColor: '#fef08a',
      propTag: '🧠 Endast 18+ · Pubquiz',
      visitors: ['Quizmaster Sara', 'Karin & Olof', 'Willem & Lotte'],
    },
    {
      headline: 'Dartturnering & kall IPA på uteserveringen (18+)',
      subline: 'Pilarna viner mot darttavlan och vännerna skålar under ljusslingorna.',
      accentColor: '#78350f',
      secondaryColor: '#fed7aa',
      propTag: '🎯 Endast 18+ · Dartkväll',
      visitors: ['Bartendern Frida', 'Johan & Emma', 'Hermann'],
    },
    {
      headline: 'Skymningsskål & akustisk allsång (18+)',
      subline: 'Varm pubbelysning, välkylda drycker och skön semesterstämning för vuxna.',
      accentColor: '#a16207',
      secondaryColor: '#fde68a',
      propTag: '🎸 Endast 18+ · Kvällspub',
      visitors: ['Trubaduren Pelle', 'Lars & Eva', 'Viktor'],
    },
  ],
  shellfish: [
    {
      headline: 'Färska havskräftor & räkor direkt från båten',
      subline: 'Kustens finaste skaldjursplatå serveras på bryggdäcket med aioli.',
      accentColor: '#dc2626',
      secondaryColor: '#bae6fd',
      propTag: '🦞 Dagens fångst',
      visitors: ['Fiskaren Klas', 'Familjen Lindqvist', 'Willem & Lotte'],
    },
    {
      headline: 'Krabbklor, ostron & solnedgång över havet',
      subline: 'Måsarna seglar förbi sjöboden medan glasen klingar på uteserveringen.',
      accentColor: '#0369a1',
      secondaryColor: '#fecaca',
      propTag: '🥂 Skärgårdsplatå',
      visitors: ['Kocken Maja', 'Henrik & Linda', 'Göran'],
    },
    {
      headline: 'Varm fisk- & skaldjurssoppa med surdegsbröd',
      subline: 'Ångande grytor och maritim västkuststämning vid sjöboden.',
      accentColor: '#b91c1c',
      secondaryColor: '#fef08a',
      propTag: '🍲 Kustsoppa',
      visitors: ['Servitören Oskar', 'Karin & Olof', 'Emma'],
    },
  ],
  service: [
    {
      headline: 'Skinande rent & varmt duschvatten',
      subline: 'Nystädade duschar, fräscht diskhus och handdukar som fladdrar i solen.',
      accentColor: '#7c3aed',
      secondaryColor: '#ddd6fe',
      propTag: '✨ Nystädat & fräscht',
      visitors: ['Städteamet', 'Johan (diskar)', 'Familjen Holm'],
    },
    {
      headline: 'Morgonrusning vid diskrum & kaffeautomat',
      subline: 'Ånga stiger från varma duschar och glada grannar småpratar vid tvättstugan.',
      accentColor: '#2563eb',
      secondaryColor: '#bfdbfe',
      propTag: '🚿 Varmvatten på topp',
      visitors: ['Eva', 'Lars', 'Maja'],
    },
    {
      headline: 'Familjebadrum & nyfylld tvål i alla bås',
      subline: 'Gästerna berömmer det skinande golvet och de blommande blomlådorna.',
      accentColor: '#059669',
      secondaryColor: '#a7f3d0',
      propTag: '🌸 Blomlådor & doft',
      visitors: ['Familjen Bergström', 'Ingrid'],
    },
  ],
  sauna: [
    {
      headline: '85 °C vedeldad värme & svalkande sjödopp',
      subline: 'Björkveden sprakar, skorstenen ryker och gästerna hoppar rakt i vattnet!',
      accentColor: '#ea580c',
      secondaryColor: '#fed7aa',
      propTag: '🔥 Björkved & badstege',
      visitors: ['Erik (hoppar i!)', 'Maria', 'Hermann'],
    },
    {
      headline: 'Kvällsbastu med björkris & sjöbris',
      subline: 'Varmt ljus från bastufönstret speglas i det stilla vattnet.',
      accentColor: '#c2410c',
      secondaryColor: '#fef08a',
      propTag: '🌿 Aufguss & björkris',
      visitors: ['Sara & Måns', 'Viktor'],
    },
    {
      headline: 'Morgondopp & ångande bastubad',
      subline: 'Frisk sjöluft, varma stenar och glada skratt från bastudäcket.',
      accentColor: '#d97706',
      secondaryColor: '#bae6fd',
      propTag: '💦 Sjöbad 19 °C',
      visitors: ['Karin', 'Bengt', 'Sofia'],
    },
  ],
  golf: [
    {
      headline: 'Hole-in-one vid väderkvarnen!',
      subline: 'Väderkvarnens vingar snurrar och hela familjen jublar över en perfekt putt.',
      accentColor: '#16a34a',
      secondaryColor: '#fef08a',
      propTag: '⛳ Väderkvarnsbanan',
      visitors: ['Ella (puttar!)', 'Anders', 'Leo'],
    },
    {
      headline: 'Fyrtornshålet & familjeturnering',
      subline: 'Spännande hinderbana med broar, flaggor och skratt på varje bana.',
      accentColor: '#0d9488',
      secondaryColor: '#fde68a',
      propTag: '🏆 Familjecupen',
      visitors: ['Familjen Nyström', 'Wilma', 'Hugo'],
    },
    {
      headline: 'Kvällsputtning & glasspris till vinnaren',
      subline: 'Gröna filtmattor och klirrande golfbollar i hålkoppen.',
      accentColor: '#65a30d',
      secondaryColor: '#fed7aa',
      propTag: '🎯 18-håls äventyr',
      visitors: ['Lars & Eva', 'Olof'],
    },
  ],
  spa: [
    {
      headline: '38 °C utomhuspool & bubblande fjäll-spa',
      subline: 'Ångande turkost vatten, morgonrockar och maximal semesterlyx.',
      accentColor: '#0d9488',
      secondaryColor: '#99f6e4',
      propTag: '♨️ Varm utomhuspool',
      visitors: ['Helena', 'Fredrik', 'Camilla'],
    },
    {
      headline: 'Bubbelbad, örtte & panoramavy',
      subline: 'Lugna bubblor, tända lyktor och fullständig återhämtning.',
      accentColor: '#0891b2',
      secondaryColor: '#fef08a',
      propTag: '🕯️ Relax & örtte',
      visitors: ['Karin & Klas', 'Ingrid'],
    },
    {
      headline: 'Aromaterapi & svalkande fruktdrinkar',
      subline: 'Gästerna njuter på solbäddarna bredvid den glittrande poolkanten.',
      accentColor: '#14b8a6',
      secondaryColor: '#fbcfe8',
      propTag: '🥂 VIP-poolbar',
      visitors: ['Barbro & Göran', 'Malin'],
    },
  ],
  pier: [
    {
      headline: 'Metspö, flöte & dinglande ben vid bryggan',
      subline: 'Abborren nappar i det klara vattnet medan solen glittrar på ytan.',
      accentColor: '#0284c7',
      secondaryColor: '#fde68a',
      propTag: '🎣 Abborre nappar!',
      visitors: ['Leo (fiskar!)', 'Morfar Bengt', 'Nora'],
    },
    {
      headline: 'Badstege, hopp i sjön & solbad',
      subline: 'Plask och skratt från bryggkanten hela sommardagen.',
      accentColor: '#0ea5e9',
      secondaryColor: '#fed7aa',
      propTag: '🏊 Badtemp 21 °C',
      visitors: ['Alva & Noah', 'Sara'],
    },
    {
      headline: 'Lugn kvällsutsikt över spegelblankt vatten',
      subline: 'Brygglyktan tänds och gästerna njuter av kvällsbrisen.',
      accentColor: '#1d4ed8',
      secondaryColor: '#fef3c7',
      propTag: '🌅 Kvällsmys',
      visitors: ['Johan & Emma'],
    },
  ],
  canoe: [
    {
      headline: 'Paddling i klar sjö & kanotkö vid bryggan',
      subline: 'Röda och gula kanoter glider ljudlöst ut mot öarna.',
      accentColor: '#0284c7',
      secondaryColor: '#facc15',
      propTag: '🛶 2-manskanoter',
      visitors: ['Måns & Sara', 'Familjen Ekström'],
    },
    {
      headline: 'Familjeutflykt med fikakorg i kanoten',
      subline: 'Flytvästar på, paddlarna i takt och fågelsång längs vassen.',
      accentColor: '#0d9488',
      secondaryColor: '#fb923c',
      propTag: '🧺 Fikatur på sjön',
      visitors: ['Anders, Maria & Ella'],
    },
    {
      headline: 'SUP-brädor & kajaker på spegelblank vik',
      subline: 'Solsken och mjuka paddeltag genom campingens skärgård.',
      accentColor: '#2563eb',
      secondaryColor: '#a7f3d0',
      propTag: '🏄 Kajak & SUP',
      visitors: ['Viktor', 'Johanna'],
    },
  ],
  beachvolley: [
    {
      headline: 'Spännande beachvolley-match i fin sand!',
      subline: 'Bollen flyger högt över nätet till publikens hejarop under parasollen.',
      accentColor: '#f59e0b',
      secondaryColor: '#38bdf8',
      propTag: '🏐 Sommarturnering',
      visitors: ['Liam & Maja', 'Viktor & Sofia'],
    },
    {
      headline: 'Baggerslag, smash & strandkänsla',
      subline: 'Barfota i varm sand med musik och svalkande vattenflaskor vid sidan.',
      accentColor: '#ea580c',
      secondaryColor: '#fde047',
      propTag: '☀️ Strandfest',
      visitors: ['Niklas & Linda', 'Oliver & Saga'],
    },
    {
      headline: 'Familjematch: Barnen leder med 14–12!',
      subline: 'Glada skratt, höga hopp och härlig sandstrandstämning.',
      accentColor: '#d97706',
      secondaryColor: '#7dd3fc',
      propTag: '🏅 Matchboll!',
      visitors: ['Familjen Lundgren', 'Familjen Sjöberg'],
    },
  ],
};

/**
 * Picks a non-repeating facility scene variant for the given building type and plot.
 */
export function pickFacilityVariant(buildingType: string, plotId: number, cycleOffset = 0): FacilityVariantInfo {
  const list = FACILITY_VARIANTS[buildingType];
  if (!list || list.length === 0) {
    return {
      variantIndex: 0,
      headline: 'Aktivitet på campingen',
      subline: 'Gästerna trivs på anläggningen!',
      accentColor: '#1b4332',
      secondaryColor: '#d8f3dc',
      propTag: '🏕️ Campingliv',
      visitors: ['Campinggäster'],
    };
  }

  const key = `${buildingType}_${plotId}`;
  const history = recentFacilityVariantMap[key] ?? [];
  let chosenIdx = (plotId + cycleOffset) % list.length;

  if (cycleOffset === 0) {
    const candidates = list.map((_, i) => i).filter(i => !history.includes(i));
    if (candidates.length > 0) {
      chosenIdx = candidates[Math.floor(Math.random() * candidates.length)];
    } else {
      const last = history[history.length - 1];
      const alt = list.map((_, i) => i).filter(i => i !== last);
      chosenIdx = alt.length > 0 ? alt[Math.floor(Math.random() * alt.length)] : 0;
    }
    history.push(chosenIdx);
    if (history.length >= list.length) history.shift();
    recentFacilityVariantMap[key] = history;
  }

  return {
    variantIndex: chosenIdx,
    ...list[chosenIdx],
  };
}
