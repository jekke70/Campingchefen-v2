import React, { useMemo, useState } from 'react';
import {
  AccessoryId,
  GuestMember,
  GuestSceneProfile,
  SceneBackdrop,
  VehiclePalette,
  VehicleStyle,
  pickFacilityVariant,
  resolveGuestSceneProfile,
} from '../data/guestSceneGenerator';

export interface SceneGuestInput {
  id: string;
  name: string;
  type: 'tent' | 'rv' | 'family';
  nightsLeft: number;
  plotId: number;
  scene?: GuestSceneProfile;
}

interface CampsiteSceneViewerProps {
  plotId: number;
  plotType:
    | 'tent'
    | 'rv'
    | 'vip'
    | 'kiosk'
    | 'restaurant'
    | 'pub'
    | 'shellfish'
    | 'service'
    | 'sauna'
    | 'golf'
    | 'spa'
    | 'pier'
    | 'canoe'
    | 'beachvolley';
  occupant?: SceneGuestInput;
  serviceDirtDays?: number;
}

const BACKDROP_THEMES: Record<
  SceneBackdrop,
  { skyTop: string; skyBottom: string; hill: string; groundTop: string; groundBottom: string; sun: string }
> = {
  sunny_meadow: {
    skyTop: '#60a5fa',
    skyBottom: '#dbeafe',
    hill: '#4d7c5b',
    groundTop: '#52b788',
    groundBottom: '#2d6a4f',
    sun: '#fde047',
  },
  birch_glade: {
    skyTop: '#38bdf8',
    skyBottom: '#e0f2fe',
    hill: '#3f6212',
    groundTop: '#65a30d',
    groundBottom: '#365314',
    sun: '#fef08a',
  },
  golden_hour: {
    skyTop: '#fb923c',
    skyBottom: '#fef3c7',
    hill: '#5c6b57',
    groundTop: '#6b9055',
    groundBottom: '#3a5a40',
    sun: '#fde68a',
  },
  coastal_breeze: {
    skyTop: '#0ea5e9',
    skyBottom: '#bae6fd',
    hill: '#0284c7',
    groundTop: '#58b368',
    groundBottom: '#2d6a4f',
    sun: '#fef08a',
  },
  nordic_morning: {
    skyTop: '#818cf8',
    skyBottom: '#e0e7ff',
    hill: '#375a4f',
    groundTop: '#40916c',
    groundBottom: '#1b4332',
    sun: '#fde68a',
  },
};

const ACCESSORY_LABELS: Record<AccessoryId, string> = {
  beach_ball: '🏐 Badboll',
  sandbox_toys: '🪣 Sandleksaker',
  scooter: '🛴 Sparkcykel',
  badminton: '🏸 Badminton',
  swim_flamingo: '🦩 Badring',
  kite: '🪁 Drake',
  bubbles: '🫧 Såpbubblor',
  play_tent: '⛺ Lektält',
  kettle_grill: '🔥 Klotgrill',
  camping_furniture: '🪑 Campingmöbler',
  parasol: '⛱️ Parasoll',
  hammock: '🌿 Hängmatta',
  guitar: '🎸 Gitarr',
  ebikes: '🚲 Elcyklar',
  lanterns: '🏮 Ljusslinga',
  fishing_gear: '🎣 Metspö',
  sun_loungers: '🛋️ Solstolar',
  fika_table: '☕ Fikabord',
  dog_bowl: '🦴 Hundskål',
  vip_deck: '✨ Trädäck VIP',
};

const SceneSkyAndTrees: React.FC<{ backdrop: SceneBackdrop; waterHint?: boolean }> = ({
  backdrop,
  waterHint,
}) => {
  const th = BACKDROP_THEMES[backdrop];
  const gradId = `sky_${backdrop}`;
  const groundId = `grd_${backdrop}`;
  return (
    <>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={th.skyTop} />
          <stop offset="100%" stopColor={th.skyBottom} />
        </linearGradient>
        <linearGradient id={groundId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={th.groundTop} />
          <stop offset="100%" stopColor={th.groundBottom} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="320" height="175" fill={`url(#${gradId})`} />

      {/* Glowing Sun */}
      <circle cx="272" cy="28" r="16" fill={th.sun} opacity="0.28" />
      <circle cx="272" cy="28" r="10.5" fill={th.sun} />

      {/* Drifting Clouds */}
      <g className="animate-cloud-drift" opacity="0.88">
        <ellipse cx="62" cy="26" rx="16" ry="7" fill="#ffffff" />
        <ellipse cx="73" cy="24" rx="12" ry="6" fill="#ffffff" />
        <ellipse cx="52" cy="28" rx="10" ry="5" fill="#ffffff" />
      </g>
      <g className="animate-cloud-drift" style={{ animationDelay: '-4.5s' }} opacity="0.78">
        <ellipse cx="186" cy="20" rx="14" ry="6" fill="#ffffff" />
        <ellipse cx="197" cy="19" rx="10" ry="5" fill="#ffffff" />
      </g>

      {/* Distant hills / lake */}
      {waterHint || backdrop === 'coastal_breeze' ? (
        <>
          <path d="M0 98 Q80 86 160 95 T320 92 L320 112 L0 112 Z" fill="#38bdf8" opacity="0.75" />
          <line x1="24" y1="102" x2="66" y2="102" stroke="#ffffff" strokeWidth="1.2" opacity="0.6" className="animate-water-shimmer" />
          <line x1="210" y1="100" x2="262" y2="100" stroke="#ffffff" strokeWidth="1.2" opacity="0.6" className="animate-water-shimmer" />
        </>
      ) : (
        <path d="M0 105 Q75 82 155 96 T320 88 L320 118 L0 118 Z" fill={th.hill} opacity="0.55" />
      )}

      {/* Swedish Pines in background */}
      <g opacity="0.78">
        <polygon points="18,104 28,74 38,104" fill="#1b4332" />
        <polygon points="21,88 28,68 35,88" fill="#2d6a4f" />
        <rect x="26.5" y="102" width="3" height="8" fill="#5c4033" />

        <polygon points="282,106 294,72 306,106" fill="#1b4332" />
        <polygon points="286,88 294,65 302,88" fill="#2d6a4f" />
        <rect x="292.5" y="104" width="3" height="8" fill="#5c4033" />

        <polygon points="258,107 266,84 274,107" fill="#2d6a4f" />
        <rect x="265" y="105" width="2" height="6" fill="#5c4033" />
      </g>

      {/* Meadow Ground */}
      <rect x="0" y="106" width="320" height="70" fill={`url(#${groundId})`} />
      <ellipse cx="160" cy="144" rx="142" ry="20" fill="#74c69d" opacity="0.22" />
    </>
  );
};

const RenderVehicle: React.FC<{ style: VehicleStyle; palette: VehiclePalette }> = ({
  style,
  palette,
}) => {
  switch (style) {
    case 'dome_tent':
      return (
        <g transform="translate(86, 68)">
          <ellipse cx="62" cy="54" rx="56" ry="7" fill="#000000" opacity="0.18" />
          <path d="M12 52 Q62 -8 112 52 Z" fill={palette.primary} stroke={palette.accent} strokeWidth="2" />
          <path d="M35 52 Q62 8 89 52 Z" fill={palette.secondary} opacity="0.92" />
          <path d="M52 52 Q62 24 72 52 Z" fill="#1f2937" />
          <path d="M12 52 Q62 -6 112 52" fill="none" stroke={palette.trim} strokeWidth="2" strokeDasharray="4 3" />
          {/* Guy lines */}
          <line x1="12" y1="52" x2="2" y2="55" stroke="#e5e7eb" strokeWidth="1" />
          <line x1="112" y1="52" x2="122" y2="55" stroke="#e5e7eb" strokeWidth="1" />
        </g>
      );

    case 'tunnel_tent':
      return (
        <g transform="translate(68, 66)">
          <ellipse cx="78" cy="55" rx="70" ry="7" fill="#000000" opacity="0.18" />
          <path d="M12 53 C18 10 138 10 144 53 Z" fill={palette.primary} stroke={palette.accent} strokeWidth="2" />
          <path d="M46 53 C50 18 56 18 60 53" fill="none" stroke={palette.trim} strokeWidth="2.5" />
          <path d="M96 53 C100 18 106 18 110 53" fill="none" stroke={palette.trim} strokeWidth="2.5" />
          <path d="M104 53 Q122 25 138 53 Z" fill="#1e293b" />
          <rect x="64" y="30" width="22" height="12" rx="3" fill={palette.secondary} stroke={palette.accent} strokeWidth="1.2" />
          <line x1="75" y1="30" x2="75" y2="42" stroke={palette.accent} strokeWidth="1" />
        </g>
      );

    case 'tipi_tent':
      return (
        <g transform="translate(92, 54)">
          <ellipse cx="56" cy="68" rx="48" ry="7" fill="#000000" opacity="0.18" />
          {/* Crossed wooden poles */}
          <line x1="48" y1="0" x2="64" y2="20" stroke="#7c4a2d" strokeWidth="2.5" />
          <line x1="64" y1="0" x2="48" y2="20" stroke="#7c4a2d" strokeWidth="2.5" />
          {/* Bell/Tipi canvas */}
          <polygon points="56,10 10,66 102,66" fill={palette.secondary} stroke={palette.accent} strokeWidth="1.8" />
          <polygon points="56,10 38,66 74,66" fill={palette.primary} opacity="0.22" />
          {/* Decorative bunting */}
          <path d="M22 52 Q56 60 90 52" fill="none" stroke={palette.primary} strokeWidth="2.5" strokeDasharray="5 4" />
          <polygon points="56,34 45,66 67,66" fill="#1e293b" />
          <polygon points="56,34 40,66 46,66" fill={palette.primary} />
          <polygon points="56,34 66,66 72,66" fill={palette.primary} />
        </g>
      );

    case 'aframe_tent':
      return (
        <g transform="translate(86, 68)">
          <ellipse cx="62" cy="54" rx="54" ry="6.5" fill="#000000" opacity="0.18" />
          <polygon points="24,52 62,12 114,52" fill={palette.primary} stroke={palette.accent} strokeWidth="1.8" />
          <polygon points="10,52 42,12 74,52" fill={palette.secondary} stroke={palette.accent} strokeWidth="1.8" />
          <polygon points="42,18 28,52 56,52" fill="#1f2937" />
          <line x1="42" y1="12" x2="62" y2="12" stroke={palette.trim} strokeWidth="2.5" />
        </g>
      );

    case 'rooftop_tent':
      return (
        <g transform="translate(66, 54)">
          <ellipse cx="78" cy="68" rx="64" ry="7" fill="#000000" opacity="0.2" />
          {/* SUV Body */}
          <rect x="20" y="38" width="116" height="24" rx="7" fill={palette.primary} stroke={palette.accent} strokeWidth="1.8" />
          <path d="M36 38 L46 24 L112 24 L124 38 Z" fill={palette.primary} stroke={palette.accent} strokeWidth="1.6" />
          <rect x="50" y="27" width="24" height="10" rx="2" fill="#bae6fd" />
          <rect x="80" y="27" width="28" height="10" rx="2" fill="#bae6fd" />
          {/* Wheels */}
          <circle cx="44" cy="62" r="9.5" fill="#1f2937" />
          <circle cx="44" cy="62" r="4.5" fill="#cbd5e1" />
          <circle cx="114" cy="62" r="9.5" fill="#1f2937" />
          <circle cx="114" cy="62" r="4.5" fill="#cbd5e1" />
          {/* Pop-up Rooftop Tent */}
          <polygon points="42,24 52,2 108,10 108,24" fill={palette.secondary} stroke={palette.accent} strokeWidth="1.8" />
          <rect x="64" y="11" width="16" height="10" rx="2" fill="#1e293b" />
          {/* Ladder */}
          <line x1="88" y1="24" x2="96" y2="66" stroke="#d4d4d8" strokeWidth="2.2" />
          <line x1="95" y1="24" x2="103" y2="66" stroke="#d4d4d8" strokeWidth="2.2" />
          <line x1="90" y1="36" x2="97" y2="36" stroke="#d4d4d8" strokeWidth="1.5" />
          <line x1="92" y1="48" x2="99" y2="48" stroke="#d4d4d8" strokeWidth="1.5" />
          <line x1="94" y1="58" x2="101" y2="58" stroke="#d4d4d8" strokeWidth="1.5" />
        </g>
      );

    case 'alcove_rv':
      return (
        <g transform="translate(56, 52)">
          <ellipse cx="94" cy="70" rx="82" ry="7" fill="#000000" opacity="0.2" />
          {/* Awning */}
          <polygon points="32,26 122,26 130,36 24,36" fill={palette.primary} opacity="0.9" />
          <line x1="32" y1="36" x2="32" y2="66" stroke="#d6d3d1" strokeWidth="1.6" />
          <line x1="122" y1="36" x2="122" y2="66" stroke="#d6d3d1" strokeWidth="1.6" />
          {/* Main Coach Body + Alcove overhang */}
          <path
            d="M22 62 L22 22 Q22 14 32 14 L148 14 Q166 14 166 26 L166 34 L176 44 L176 62 Z"
            fill="#ffffff"
            stroke="#475569"
            strokeWidth="1.8"
          />
          {/* Stripes */}
          <rect x="23" y="45" width="128" height="7" fill={palette.primary} />
          <rect x="23" y="52" width="128" height="3" fill={palette.trim} />
          {/* Cab Windshield & Windows */}
          <path d="M148 33 L164 33 L172 45 L148 45 Z" fill="#7dd3fc" stroke="#334155" strokeWidth="1.3" />
          <rect x="38" y="24" width="28" height="15" rx="3" fill="#bae6fd" stroke="#334155" strokeWidth="1.3" />
          <rect x="76" y="24" width="22" height="15" rx="3" fill="#bae6fd" stroke="#334155" strokeWidth="1.3" />
          <rect x="106" y="26" width="17" height="35" rx="2" fill="#f8fafc" stroke="#64748b" strokeWidth="1.3" />
          <circle cx="110" cy="45" r="1.4" fill="#334155" />
          {/* Alcove mini window */}
          <ellipse cx="146" cy="21" rx="7" ry="4" fill="#bae6fd" stroke="#334155" strokeWidth="1.1" />
          {/* Wheels */}
          <circle cx="52" cy="64" r="10" fill="#1e293b" />
          <circle cx="52" cy="64" r="4.5" fill="#e2e8f0" />
          <circle cx="152" cy="64" r="10" fill="#1e293b" />
          <circle cx="152" cy="64" r="4.5" fill="#e2e8f0" />
        </g>
      );

    case 'camper_van':
      return (
        <g transform="translate(68, 56)">
          <ellipse cx="82" cy="66" rx="72" ry="7" fill="#000000" opacity="0.2" />
          {/* Pop-top Roof */}
          <polygon points="34,26 42,8 124,18 124,26" fill={palette.secondary} stroke={palette.accent} strokeWidth="1.5" />
          <polygon points="40,8 126,18 126,15 40,4" fill={palette.primary} />
          {/* Van Body */}
          <path
            d="M22 60 L22 30 Q22 24 32 24 L132 24 Q142 24 148 38 L152 46 L152 60 Z"
            fill="#ffffff"
            stroke="#334155"
            strokeWidth="1.8"
          />
          <path d="M22 44 L152 44 L152 60 L22 60 Z" fill={palette.primary} />
          {/* Windows */}
          <rect x="34" y="29" width="26" height="12" rx="2.5" fill="#bae6fd" stroke="#334155" strokeWidth="1.2" />
          <rect x="66" y="29" width="32" height="12" rx="2.5" fill="#bae6fd" stroke="#334155" strokeWidth="1.2" />
          <path d="M106 29 L134 29 L142 41 L106 41 Z" fill="#7dd3fc" stroke="#334155" strokeWidth="1.2" />
          {/* Headlight & Wheels */}
          <circle cx="149" cy="51" r="3" fill="#fef08a" />
          <circle cx="46" cy="61" r="9.5" fill="#1e293b" />
          <circle cx="46" cy="61" r="4.5" fill="#f1f5f9" />
          <circle cx="128" cy="61" r="9.5" fill="#1e293b" />
          <circle cx="128" cy="61" r="4.5" fill="#f1f5f9" />
        </g>
      );

    case 'integrated_rv':
      return (
        <g transform="translate(46, 52)">
          <ellipse cx="104" cy="70" rx="92" ry="7" fill="#000000" opacity="0.22" />
          {/* Luxury Liner Body */}
          <path
            d="M18 62 L18 22 Q18 14 28 14 L178 14 Q190 14 192 30 L194 62 Z"
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="1.8"
          />
          {/* Sleek Luxury Accent Wave */}
          <path d="M18 44 Q90 38 193 48 L193 56 Q90 48 18 52 Z" fill={palette.primary} />
          <line x1="20" y1="56" x2="192" y2="56" stroke="#f59e0b" strokeWidth="2" />
          {/* Panoramic Front & Tinted Side Windows */}
          <path d="M164 20 L187 20 Q190 22 191 40 L164 40 Z" fill="#38bdf8" stroke="#1e293b" strokeWidth="1.4" />
          <rect x="30" y="22" width="40" height="16" rx="3" fill="#1e3a5f" stroke="#475569" strokeWidth="1.2" />
          <rect x="78" y="22" width="44" height="16" rx="3" fill="#1e3a5f" stroke="#475569" strokeWidth="1.2" />
          <rect x="130" y="24" width="20" height="36" rx="2.5" fill="#ffffff" stroke="#64748b" strokeWidth="1.2" />
          {/* Satellite Dish on roof */}
          <path d="M62 14 Q70 5 78 10" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
          <line x1="70" y1="14" x2="70" y2="9" stroke="#64748b" strokeWidth="1.8" />
          {/* Wheels */}
          <circle cx="52" cy="64" r="10.5" fill="#0f172a" />
          <circle cx="52" cy="64" r="5" fill="#cbd5e1" />
          <circle cx="164" cy="64" r="10.5" fill="#0f172a" />
          <circle cx="164" cy="64" r="5" fill="#cbd5e1" />
        </g>
      );

    case 'swedish_caravan':
      return (
        <g transform="translate(54, 56)">
          <ellipse cx="92" cy="66" rx="84" ry="7" fill="#000000" opacity="0.18" />
          {/* Caravan Body (Kabe-inspired) */}
          <path
            d="M16 58 L16 26 Q16 14 34 14 L108 14 Q126 14 134 38 L134 58 Z"
            fill="#ffffff"
            stroke="#475569"
            strokeWidth="1.8"
          />
          <rect x="17" y="42" width="116" height="10" fill={palette.primary} />
          <rect x="30" y="24" width="28" height="14" rx="3" fill="#bae6fd" stroke="#334155" strokeWidth="1.2" />
          <rect x="64" y="25" width="16" height="32" rx="2" fill="#f8fafc" stroke="#64748b" strokeWidth="1.2" />
          <rect x="88" y="24" width="28" height="14" rx="3" fill="#bae6fd" stroke="#334155" strokeWidth="1.2" />
          {/* Hitch */}
          <line x1="134" y1="54" x2="152" y2="54" stroke="#475569" strokeWidth="2.5" />
          <line x1="146" y1="54" x2="146" y2="64" stroke="#64748b" strokeWidth="2" />
          {/* Parked Tow Car peek on right */}
          <rect x="148" y="42" width="38" height="16" rx="5" fill={palette.accent} />
          <path d="M154 42 L160 32 L178 32 L183 42 Z" fill={palette.accent} />
          <rect x="161" y="34" width="14" height="7" rx="1.5" fill="#bae6fd" />
          <circle cx="158" cy="59" r="6" fill="#1e293b" />
          <circle cx="179" cy="59" r="6" fill="#1e293b" />
          {/* Caravan Wheel */}
          <circle cx="72" cy="60" r="9.5" fill="#1e293b" />
          <circle cx="72" cy="60" r="4.5" fill="#e2e8f0" />
        </g>
      );

    case 'teardrop_caravan':
      return (
        <g transform="translate(76, 62)">
          <ellipse cx="70" cy="60" rx="60" ry="6.5" fill="#000000" opacity="0.18" />
          {/* Retro Teardrop Silhouette */}
          <path
            d="M22 54 C22 18 60 12 92 22 C112 28 122 40 122 54 Z"
            fill={palette.secondary}
            stroke={palette.accent}
            strokeWidth="2"
          />
          <path d="M22 42 L122 42 L122 54 L22 54 Z" fill={palette.primary} />
          {/* Round Door & Porthole */}
          <path d="M56 54 L56 32 Q66 26 76 32 L76 54 Z" fill="#ffffff" stroke="#475569" strokeWidth="1.4" />
          <circle cx="66" cy="38" r="4.5" fill="#7dd3fc" stroke="#334155" strokeWidth="1.1" />
          {/* Hitch */}
          <line x1="122" y1="50" x2="138" y2="50" stroke="#475569" strokeWidth="2.4" />
          <circle cx="76" cy="56" r="8.5" fill="#1e293b" />
          <circle cx="76" cy="56" r="4" fill="#fef08a" />
        </g>
      );

    case 'family_caravan':
    default:
      return (
        <g transform="translate(46, 52)">
          <ellipse cx="102" cy="70" rx="90" ry="7" fill="#000000" opacity="0.2" />
          {/* Big Twin-Axle Caravan */}
          <path
            d="M16 62 L16 24 Q16 14 34 14 L152 14 Q168 14 176 38 L176 62 Z"
            fill="#ffffff"
            stroke="#475569"
            strokeWidth="1.8"
          />
          <rect x="17" y="45" width="158" height="9" fill={palette.primary} />
          {/* Striped Awning (Förtält) */}
          <polygon points="48,22 146,22 156,34 38,34" fill={palette.primary} />
          <polygon points="58,22 72,22 68,34 52,34" fill={palette.secondary} />
          <polygon points="88,22 102,22 102,34 88,34" fill={palette.secondary} />
          <polygon points="118,22 132,22 136,34 122,34" fill={palette.secondary} />
          <line x1="42" y1="34" x2="42" y2="64" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="152" y1="34" x2="152" y2="64" stroke="#cbd5e1" strokeWidth="1.8" />
          {/* Windows */}
          <rect x="26" y="26" width="16" height="14" rx="2.5" fill="#bae6fd" stroke="#334155" strokeWidth="1.1" />
          <rect x="64" y="34" width="28" height="12" rx="2" fill="#bae6fd" stroke="#334155" strokeWidth="1.1" />
          <rect x="108" y="34" width="26" height="12" rx="2" fill="#bae6fd" stroke="#334155" strokeWidth="1.1" />
          {/* Twin Axle Wheels */}
          <circle cx="84" cy="64" r="8.5" fill="#1e293b" />
          <circle cx="84" cy="64" r="4" fill="#e2e8f0" />
          <circle cx="106" cy="64" r="8.5" fill="#1e293b" />
          <circle cx="106" cy="64" r="4" fill="#e2e8f0" />
        </g>
      );
  }
};

const RenderAccessory: React.FC<{ id: AccessoryId; slotIndex: number }> = ({ id, slotIndex }) => {
  // Spread accessories nicely left, center-front, right without overlapping vehicle center
  const slots = [
    { x: 22, y: 126 },
    { x: 256, y: 124 },
    { x: 64, y: 140 },
    { x: 214, y: 138 },
    { x: 140, y: 142 },
  ];
  const pos = slots[slotIndex % slots.length];

  switch (id) {
    case 'vip_deck':
      return (
        <g>
          <rect x="52" y="122" width="212" height="14" rx="3" fill="#a47148" stroke="#6f4e37" strokeWidth="1.2" opacity="0.9" />
          <line x1="56" y1="127" x2="260" y2="127" stroke="#7f5539" strokeWidth="0.9" />
          <line x1="56" y1="132" x2="260" y2="132" stroke="#7f5539" strokeWidth="0.9" />
          {/* Warm VIP string lights */}
          <path d="M54 58 Q160 72 266 56" fill="none" stroke="#475569" strokeWidth="1" />
          {[76, 108, 140, 172, 204, 236].map((lx, i) => (
            <circle key={lx} cx={lx} cy={61 + (i % 2) * 3} r="2.6" fill="#fde047" className="animate-pulse" />
          ))}
        </g>
      );

    case 'kettle_grill':
      return (
        <g transform={`translate(${pos.x}, ${pos.y})`}>
          <circle cx="12" cy="14" r="3" fill="#e2e8f0" className="animate-steam-curl" />
          <circle cx="17" cy="12" r="3.5" fill="#f1f5f9" className="animate-steam-curl" style={{ animationDelay: '0.7s' }} />
          <path d="M4 20 A10 8 0 0 0 24 20 Z" fill="#1f2937" stroke="#111827" strokeWidth="1" />
          <rect x="6" y="18" width="16" height="2.2" rx="1" fill="#f97316" className="animate-pulse" />
          <line x1="9" y1="26" x2="6" y2="35" stroke="#94a3b8" strokeWidth="1.8" />
          <line x1="19" y1="26" x2="22" y2="35" stroke="#94a3b8" strokeWidth="1.8" />
          <circle cx="22" cy="35" r="2.2" fill="#1f2937" />
        </g>
      );

    case 'parasol':
      return (
        <g transform={`translate(${pos.x}, ${pos.y - 26})`}>
          <g className="animate-parasol-sway">
            <line x1="18" y1="16" x2="18" y2="54" stroke="#78350f" strokeWidth="2.2" />
            <path d="M0 18 Q18 0 36 18 Z" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.2" />
            <path d="M9 18 Q18 3 27 18 Z" fill="#ffffff" />
          </g>
        </g>
      );

    case 'camping_furniture':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 4})`}>
          {/* Folding Table */}
          <rect x="6" y="12" width="26" height="4" rx="1.5" fill="#fef3c7" stroke="#b45309" strokeWidth="1" />
          <line x1="10" y1="16" x2="8" y2="27" stroke="#78716c" strokeWidth="1.5" />
          <line x1="28" y1="16" x2="30" y2="27" stroke="#78716c" strokeWidth="1.5" />
          {/* Coffee mugs */}
          <rect x="13" y="8" width="4" height="4" rx="1" fill="#dc2626" />
          <rect x="21" y="8" width="4" height="4" rx="1" fill="#2563eb" />
          {/* Left & Right camp chairs */}
          <path d="M0 10 L3 20 L10 20" fill="none" stroke="#1d4ed8" strokeWidth="2.4" />
          <line x1="3" y1="20" x2="1" y2="28" stroke="#64748b" strokeWidth="1.4" />
          <line x1="9" y1="20" x2="10" y2="28" stroke="#64748b" strokeWidth="1.4" />
          <path d="M38 10 L35 20 L28 20" fill="none" stroke="#1d4ed8" strokeWidth="2.4" />
          <line x1="35" y1="20" x2="37" y2="28" stroke="#64748b" strokeWidth="1.4" />
        </g>
      );

    case 'fika_table':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 4})`}>
          <rect x="4" y="11" width="28" height="5" rx="1.5" fill="#dc2626" />
          <rect x="8" y="11" width="6" height="5" fill="#ffffff" />
          <rect x="20" y="11" width="6" height="5" fill="#ffffff" />
          <line x1="8" y1="16" x2="6" y2="27" stroke="#78350f" strokeWidth="1.6" />
          <line x1="28" y1="16" x2="30" y2="27" stroke="#78350f" strokeWidth="1.6" />
          {/* Cinnamon buns & coffee thermos */}
          <circle cx="14" cy="9" r="3" fill="#d97706" />
          <circle cx="19" cy="9" r="3" fill="#b45309" />
          <rect x="24" y="4" width="4" height="7" rx="1" fill="#0f766e" />
        </g>
      );

    case 'beach_ball':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 12})`}>
          <g className="animate-ball-hop">
            <circle cx="10" cy="10" r="8" fill="#ffffff" stroke="#334155" strokeWidth="1" />
            <path d="M10 2 A8 8 0 0 1 18 10 L10 10 Z" fill="#ef4444" />
            <path d="M10 18 A8 8 0 0 1 2 10 L10 10 Z" fill="#3b82f6" />
            <path d="M2 10 A8 8 0 0 1 10 2 L10 10 Z" fill="#facc15" />
          </g>
        </g>
      );

    case 'sandbox_toys':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 10})`}>
          {/* Sand mound */}
          <path d="M2 22 Q16 10 30 22 Z" fill="#fde68a" stroke="#d97706" strokeWidth="1" />
          {/* Bucket */}
          <polygon points="8,12 18,12 16,22 10,22" fill="#ef4444" stroke="#991b1b" strokeWidth="1" />
          <path d="M8 12 Q13 6 18 12" fill="none" stroke="#facc15" strokeWidth="1.3" />
          {/* Shovel */}
          <line x1="22" y1="9" x2="26" y2="21" stroke="#2563eb" strokeWidth="2" />
          <ellipse cx="27" cy="21" rx="3" ry="2" fill="#3b82f6" />
        </g>
      );

    case 'scooter':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 6})`}>
          <line x1="22" y1="6" x2="26" y2="24" stroke="#ec4899" strokeWidth="2.2" />
          <line x1="18" y1="6" x2="26" y2="6" stroke="#1f2937" strokeWidth="2.2" />
          <line x1="8" y1="24" x2="26" y2="24" stroke="#ec4899" strokeWidth="2.8" />
          <circle cx="8" cy="26" r="3.5" fill="#1f2937" />
          <circle cx="26" cy="26" r="3.5" fill="#1f2937" />
        </g>
      );

    case 'swim_flamingo':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 10})`} className="animate-gentle-bob">
          <ellipse cx="16" cy="18" rx="12" ry="6" fill="#f472b6" stroke="#db2777" strokeWidth="1.2" />
          <ellipse cx="16" cy="18" rx="5" ry="2.5" fill="#52b788" />
          <path d="M24 16 Q28 4 21 5" fill="none" stroke="#f472b6" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="20" cy="5" r="2.2" fill="#f472b6" />
          <polygon points="18,5 15,7 18,7" fill="#1f2937" />
        </g>
      );

    case 'kite':
      return (
        <g transform={`translate(${pos.x}, 24)`}>
          <path d="M16 32 Q6 66 2 104" fill="none" stroke="#ffffff" strokeWidth="0.9" opacity="0.7" />
          <g className="animate-kite-float">
            <polygon points="16,4 28,18 16,32 4,18" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.2" />
            <polygon points="16,4 28,18 16,18" fill="#ef4444" />
            <polygon points="16,18 4,18 16,32" fill="#3b82f6" />
            <circle cx="14" cy="38" r="2" fill="#ec4899" />
            <circle cx="11" cy="44" r="2" fill="#22c55e" />
          </g>
        </g>
      );

    case 'bubbles':
      return (
        <g transform={`translate(${pos.x}, ${pos.y - 6})`}>
          <circle cx="8" cy="16" r="4" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1" className="animate-bubble-rise" />
          <circle cx="19" cy="20" r="3" fill="#fce7f3" stroke="#f472b6" strokeWidth="1" className="animate-bubble-rise" style={{ animationDelay: '0.8s' }} />
          <circle cx="14" cy="10" r="5" fill="#fef9c3" stroke="#60a5fa" strokeWidth="1" className="animate-bubble-rise" style={{ animationDelay: '1.5s' }} />
        </g>
      );

    case 'badminton':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 4})`}>
          <line x1="2" y1="8" x2="2" y2="28" stroke="#e2e8f0" strokeWidth="1.8" />
          <line x1="34" y1="8" x2="34" y2="28" stroke="#e2e8f0" strokeWidth="1.8" />
          <rect x="2" y="10" width="32" height="8" fill="#ffffff" opacity="0.55" stroke="#cbd5e1" strokeWidth="0.8" />
          <circle cx="18" cy="6" r="2.6" fill="#ffffff" stroke="#ef4444" strokeWidth="1" className="animate-kid-bounce" />
        </g>
      );

    case 'play_tent':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 2})`}>
          <polygon points="16,4 2,28 30,28" fill="#fde047" stroke="#ca8a04" strokeWidth="1.2" />
          <polygon points="16,14 11,28 21,28" fill="#7c2d12" />
          <circle cx="16" cy="4" r="2.2" fill="#ef4444" />
        </g>
      );

    case 'hammock':
      return (
        <g transform={`translate(${pos.x - 4}, ${pos.y + 2})`}>
          <line x1="2" y1="6" x2="2" y2="28" stroke="#78350f" strokeWidth="2.5" />
          <line x1="42" y1="6" x2="42" y2="28" stroke="#78350f" strokeWidth="2.5" />
          <path d="M2 10 Q22 28 42 10 Q22 21 2 10 Z" fill="#f97316" stroke="#c2410c" strokeWidth="1" className="animate-gentle-bob" />
        </g>
      );

    case 'guitar':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 4})`}>
          <text x="18" y="4" fontSize="10" className="animate-note-float">🎵</text>
          <line x1="12" y1="4" x2="18" y2="18" stroke="#78350f" strokeWidth="2.5" />
          <ellipse cx="19" cy="23" rx="6.5" ry="5.5" fill="#d97706" stroke="#92400e" strokeWidth="1.2" />
          <circle cx="18" cy="22" r="2" fill="#451a03" />
        </g>
      );

    case 'ebikes':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 6})`}>
          <circle cx="6" cy="22" r="5.5" fill="none" stroke="#1e293b" strokeWidth="1.8" />
          <circle cx="24" cy="22" r="5.5" fill="none" stroke="#1e293b" strokeWidth="1.8" />
          <path d="M6 22 L13 13 L22 13 L24 22 L13 22 Z" fill="none" stroke="#0ea5e9" strokeWidth="2" />
          <line x1="21" y1="10" x2="25" y2="10" stroke="#1e293b" strokeWidth="2" />
        </g>
      );

    case 'lanterns':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 2})`}>
          <line x1="14" y1="6" x2="14" y2="28" stroke="#334155" strokeWidth="1.8" />
          <circle cx="14" cy="10" r="6" fill="#fef08a" opacity="0.45" className="animate-pulse" />
          <rect x="10" y="6" width="8" height="9" rx="2" fill="#fde047" stroke="#92400e" strokeWidth="1.2" />
        </g>
      );

    case 'fishing_gear':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 2})`}>
          <path d="M4 28 Q14 6 28 2" fill="none" stroke="#78350f" strokeWidth="1.8" />
          <line x1="28" y1="2" x2="28" y2="22" stroke="#e2e8f0" strokeWidth="0.9" />
          <circle cx="28" cy="22" r="2.2" fill="#ef4444" className="animate-gentle-bob" />
          <rect x="6" y="21" width="12" height="7" rx="1.5" fill="#15803d" stroke="#14532d" strokeWidth="1" />
        </g>
      );

    case 'sun_loungers':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 10})`}>
          <path d="M2 16 L12 8 L32 16" fill="none" stroke="#0284c7" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="8" y1="14" x2="6" y2="22" stroke="#64748b" strokeWidth="1.5" />
          <line x1="26" y1="15" x2="28" y2="22" stroke="#64748b" strokeWidth="1.5" />
          {/* Cooler box */}
          <rect x="28" y="13" width="10" height="9" rx="1.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />
        </g>
      );

    case 'dog_bowl':
      return (
        <g transform={`translate(${pos.x}, ${pos.y + 18})`}>
          <polygon points="4,10 18,10 20,16 2,16" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
          <ellipse cx="11" cy="10" rx="6" ry="2" fill="#38bdf8" />
        </g>
      );

    default:
      return null;
  }
};

const RenderMemberCharacter: React.FC<{ member: GuestMember; index: number; total: number }> = ({
  member,
  index,
  total,
}) => {
  // Space characters naturally in front of the campsite
  const spacing = total <= 2 ? 42 : total === 3 ? 34 : 28;
  const startX = 160 - ((total - 1) * spacing) / 2;
  const x = startX + index * spacing;
  const y = member.role === 'pet' ? 140 : member.role === 'child' ? 132 : 124;

  if (member.role === 'pet') {
    const coat =
      member.petBreed === 'golden' ? '#e6a94f' : member.petBreed === 'dachshund' ? '#7c3f1d' : '#a8a29e';
    return (
      <g transform={`translate(${x - 10}, ${y})`}>
        {/* Animated Wagging Tail */}
        <line
          x1="2"
          y1="8"
          x2="-5"
          y2="2"
          stroke={coat}
          strokeWidth="2.5"
          strokeLinecap="round"
          className="animate-tail-wag"
        />
        <ellipse cx="10" cy="10" rx="9" ry="5.5" fill={coat} />
        <circle cx="19" cy="6" r="5" fill={coat} />
        <ellipse cx="16" cy="7" rx="2" ry="3.5" fill="#78350f" opacity="0.6" />
        <circle cx="21" cy="5" r="1" fill="#111827" />
        <circle cx="23.5" cy="7" r="1.2" fill="#111827" />
        <line x1="5" y1="14" x2="5" y2="20" stroke={coat} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="14" y1="14" x2="14" y2="20" stroke={coat} strokeWidth="2.4" strokeLinecap="round" />
      </g>
    );
  }

  const isChild = member.role === 'child';
  const scale = isChild ? 0.78 : 1;
  const animClass = isChild ? 'animate-kid-bounce' : 'animate-gentle-bob';

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <g className={animClass} style={{ animationDelay: `${index * 0.35}s` }}>
        {/* Shadow */}
        <ellipse cx="0" cy="31" rx="8" ry="2.5" fill="#000000" opacity="0.2" />
        {/* Legs */}
        <line x1="-3" y1="20" x2="-4" y2="30" stroke="#1e3a5f" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="3" y1="20" x2="4" y2="30" stroke="#1e3a5f" strokeWidth="3.2" strokeLinecap="round" />
        {/* Torso / Shirt */}
        <rect x="-7" y="8" width="14" height="14" rx="4.5" fill={member.shirtColor} stroke="#1f2937" strokeWidth="0.7" />
        {/* Arms */}
        <line x1="-7" y1="11" x2="-12" y2={isChild ? '5' : '16'} stroke={member.skinTone} strokeWidth="2.6" strokeLinecap="round" />
        <line x1="7" y1="11" x2="12" y2={index % 2 === 0 ? '4' : '16'} stroke={member.skinTone} strokeWidth="2.6" strokeLinecap="round" />
        {/* Head */}
        <circle cx="0" cy="1" r="6.8" fill={member.skinTone} stroke="#1f2937" strokeWidth="0.6" />
        {/* Hair */}
        <path d="M-6.8 0 A6.8 6.8 0 0 1 6.8 0 Q3 -3 0 -2 Q-3 -3 -6.8 0 Z" fill={member.hairColor} />
        {/* Eyes & Smile */}
        <circle cx="-2.2" cy="1" r="0.9" fill="#111827" />
        <circle cx="2.2" cy="1" r="0.9" fill="#111827" />
        <path d="M-2.2 3.8 Q0 5.6 2.2 3.8" fill="none" stroke="#7c2d12" strokeWidth="0.9" strokeLinecap="round" />
        {/* Optional Hat */}
        {member.hat === 'cap' && (
          <g>
            <path d="M-6.5 -2 A6.5 5 0 0 1 6.5 -2 Z" fill={member.shirtColor} />
            <line x1="1" y1="-2" x2="10" y2="-2" stroke={member.shirtColor} strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {member.hat === 'sunhat' && (
          <g>
            <ellipse cx="0" cy="-3" rx="10" ry="2.2" fill="#facc15" stroke="#ca8a04" strokeWidth="0.8" />
            <path d="M-5 -3 Q0 -9 5 -3 Z" fill="#fde047" />
          </g>
        )}
      </g>
      {/* Floating Tiny Name Tag Pill inside Scene */}
      <g transform={`translate(0, ${isChild ? 39 : 38})`}>
        <rect x="-22" y="-7" width="44" height="12" rx="6" fill="#ffffff" opacity="0.92" stroke="#1b4332" strokeWidth="0.6" />
        <text
          x="0"
          y="1.5"
          textAnchor="middle"
          fontSize="7.5"
          fontWeight="700"
          fill="#1b4332"
        >
          {member.name}
        </text>
      </g>
    </g>
  );
};

const FacilityAnimatedScene: React.FC<{
  buildingType: string;
  accentColor: string;
  secondaryColor: string;
  variantIndex: number;
  serviceDirtDays?: number;
}> = ({ buildingType, accentColor, secondaryColor, variantIndex, serviceDirtDays = 0 }) => {
  const backdrop: SceneBackdrop =
    buildingType === 'pub'
      ? 'golden_hour'
      : variantIndex % 3 === 0
      ? 'sunny_meadow'
      : variantIndex % 3 === 1
      ? 'golden_hour'
      : 'coastal_breeze';
  const isWaterBuilding = buildingType === 'sauna' || buildingType === 'pier' || buildingType === 'canoe';

  return (
    <svg viewBox="0 0 320 175" className="w-full h-full block" role="img" aria-label={buildingType}>
      <SceneSkyAndTrees backdrop={backdrop} waterHint={isWaterBuilding} />

      {isWaterBuilding && (
        <g>
          <rect x="0" y="106" width="320" height="70" fill="#0284c7" />
          <rect x="0" y="106" width="320" height="22" fill="#38bdf8" opacity="0.5" />
          {[28, 118, 214, 72, 178, 260].map((wx, i) => (
            <line
              key={wx}
              x1={wx}
              y1={118 + (i % 3) * 18}
              x2={wx + 32}
              y2={118 + (i % 3) * 18}
              stroke="#bae6fd"
              strokeWidth="1.6"
              strokeLinecap="round"
              className="animate-water-shimmer"
              style={{ animationDelay: `${i * 0.4}s` }}
            />
          ))}
        </g>
      )}

      {buildingType === 'kiosk' && (
        <g>
          {/* Kiosk Wooden Booth */}
          <rect x="92" y="54" width="136" height="82" rx="6" fill="#fef3c7" stroke="#92400e" strokeWidth="2" />
          {/* Striped Awning */}
          <polygon points="84,56 236,56 244,74 76,74" fill={accentColor} />
          {[96, 128, 160, 192].map(sx => (
            <polygon key={sx} points={`${sx},56 ${sx + 16},56 ${sx + 18},74 ${sx - 2},74`} fill="#ffffff" />
          ))}
          {/* Giant Ice Cream Sign on Roof */}
          <g transform="translate(152, 16)" className="animate-gentle-bob">
            <polygon points="8,36 2,18 14,18" fill="#d97706" />
            <circle cx="8" cy="14" r="7" fill="#f472b6" />
            <circle cx="5" cy="8" r="5" fill="#fef08a" />
            <circle cx="11" cy="9" r="5" fill="#60a5fa" />
          </g>
          {/* Serving Counter Window & Smiling Vendor */}
          <rect x="114" y="78" width="92" height="32" rx="4" fill="#1e293b" />
          <circle cx="160" cy="92" r="8" fill="#fbd3b5" />
          <rect x="151" y="100" width="18" height="10" rx="3" fill={accentColor} />
          <rect x="108" y="108" width="104" height="6" rx="2" fill="#b45309" />
          {/* Animated Ice Cream Queue Guests */}
          <g className="animate-kid-bounce" transform="translate(64, 118)">
            <circle cx="0" cy="0" r="6" fill="#fbd3b5" />
            <rect x="-6" y="6" width="12" height="14" rx="4" fill="#3b82f6" />
            <text x="8" y="4" fontSize="12">🍦</text>
          </g>
          <g className="animate-gentle-bob" transform="translate(248, 116)">
            <circle cx="0" cy="0" r="6.5" fill="#f1c27d" />
            <rect x="-6.5" y="6" width="13" height="16" rx="4" fill="#10b981" />
            <text x="-18" y="4" fontSize="12">🍧</text>
          </g>
          {/* Side Parasol Table */}
          <g transform="translate(24, 102)" className="animate-parasol-sway">
            <line x1="18" y1="14" x2="18" y2="48" stroke="#78350f" strokeWidth="2" />
            <path d="M2 16 Q18 0 34 16 Z" fill={secondaryColor} stroke={accentColor} strokeWidth="1.5" />
          </g>
        </g>
      )}

      {(buildingType === 'restaurant' || buildingType === 'shellfish') && (
        <g>
          {/* Timber / Coastal Restaurant Building */}
          <rect x="64" y="46" width="192" height="84" rx="6" fill={buildingType === 'shellfish' ? '#b91c1c' : '#9a3412'} stroke="#451a03" strokeWidth="2" />
          <polygon points="56,48 160,18 264,48" fill="#334155" stroke="#1e293b" strokeWidth="2" />
          {/* Warm Glowing Windows */}
          <rect x="82" y="66" width="44" height="30" rx="4" fill="#fef08a" stroke="#ffffff" strokeWidth="2" />
          <rect x="194" y="66" width="44" height="30" rx="4" fill="#fef08a" stroke="#ffffff" strokeWidth="2" />
          {/* Entrance & Sign */}
          <rect x="142" y="74" width="36" height="56" rx="3" fill="#451a03" stroke="#ffffff" strokeWidth="1.8" />
          <rect x="116" y="38" width="88" height="18" rx="4" fill="#ffffff" stroke={accentColor} strokeWidth="1.6" />
          <text x="160" y="50" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={accentColor}>
            {buildingType === 'shellfish' ? '🦞 SKALDJUR' : '🍽️ BISTRO'}
          </text>
          {/* String Lights on Patio */}
          <path d="M40 94 Q160 108 280 94" fill="none" stroke="#475569" strokeWidth="1" />
          {[62, 96, 130, 164, 198, 232, 260].map(lx => (
            <circle key={lx} cx={lx} cy="100" r="2.8" fill="#fde047" className="animate-pulse" />
          ))}
          {/* Outdoor Grill Smoke / Steam */}
          <circle cx="52" cy="110" r="4" fill="#ffffff" opacity="0.8" className="animate-steam-curl" />
          <circle cx="58" cy="106" r="5" fill="#f1f5f9" opacity="0.7" className="animate-steam-curl" style={{ animationDelay: '0.6s' }} />
          {/* Dining Patio Tables & Guests */}
          <g transform="translate(80, 128)" className="animate-gentle-bob">
            <rect x="0" y="8" width="34" height="5" rx="2" fill="#ffffff" stroke="#b45309" strokeWidth="1.2" />
            <circle cx="-6" cy="2" r="5.5" fill="#fbd3b5" />
            <circle cx="40" cy="2" r="5.5" fill="#f1c27d" />
            <text x="11" y="6" fontSize="10">{buildingType === 'shellfish' ? '🦞' : '🍽️'}</text>
          </g>
          <g transform="translate(206, 128)" className="animate-gentle-bob" style={{ animationDelay: '0.5s' }}>
            <rect x="0" y="8" width="34" height="5" rx="2" fill="#ffffff" stroke="#b45309" strokeWidth="1.2" />
            <circle cx="-6" cy="2" r="5.5" fill="#ffdfc4" />
            <circle cx="40" cy="2" r="5.5" fill="#e0ac69" />
            <text x="11" y="6" fontSize="10">🥂</text>
          </g>
        </g>
      )}

      {buildingType === 'pub' && (
        <g>
          {/* Warm Timber Pub Building (18+) */}
          <rect x="64" y="48" width="192" height="82" rx="6" fill="#78350f" stroke="#451a03" strokeWidth="2" />
          <polygon points="54,50 160,18 266,50" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          {/* Glowing Amber Pub Windows */}
          <rect x="80" y="68" width="44" height="28" rx="4" fill="#fbbf24" stroke="#fef3c7" strokeWidth="2" />
          <line x1="102" y1="68" x2="102" y2="96" stroke="#78350f" strokeWidth="1.6" />
          <rect x="196" y="68" width="44" height="28" rx="4" fill="#fbbf24" stroke="#fef3c7" strokeWidth="2" />
          <line x1="218" y1="68" x2="218" y2="96" stroke="#78350f" strokeWidth="1.6" />
          {/* Wooden Door */}
          <rect x="142" y="76" width="36" height="54" rx="3" fill="#451a03" stroke="#fde68a" strokeWidth="1.6" />
          <circle cx="171" cy="104" r="2.2" fill="#facc15" />
          {/* Glowing PUB 18+ Sign */}
          <rect x="108" y="34" width="104" height="20" rx="5" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
          <text x="160" y="47.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#fde047">
            🍺 PUB · 18+
          </text>
          {/* Warm String Lights */}
          <path d="M36 92 Q160 108 284 92" fill="none" stroke="#334155" strokeWidth="1.1" />
          {[56, 92, 128, 164, 200, 236, 266].map((lx, i) => (
            <circle
              key={lx}
              cx={lx}
              cy="99"
              r="3"
              fill={i % 2 === 0 ? '#fde047' : '#fb923c'}
              className="animate-pulse"
              style={{ animationDelay: `${i * 0.25}s` }}
            />
          ))}
          {/* Floating Music Notes from Troubadour */}
          <text x="44" y="84" fontSize="11" className="animate-note-float">🎵</text>
          <text x="266" y="80" fontSize="10" className="animate-note-float" style={{ animationDelay: '0.8s' }}>🎶</text>
          {/* Wooden Beer Barrels & Patio Tables (Adults 18+ Only) */}
          <g transform="translate(70, 126)" className="animate-gentle-bob">
            <rect x="0" y="10" width="38" height="6" rx="2" fill="#b45309" stroke="#451a03" strokeWidth="1.2" />
            <circle cx="-6" cy="2" r="6" fill="#fbd3b5" />
            <rect x="-11" y="8" width="10" height="12" rx="3" fill="#1d4ed8" />
            <circle cx="44" cy="2" r="6" fill="#f1c27d" />
            <rect x="39" y="8" width="10" height="12" rx="3" fill="#0f766e" />
            <text x="12" y="8" fontSize="11">🍻</text>
          </g>
          <g transform="translate(206, 126)" className="animate-gentle-bob" style={{ animationDelay: '0.6s' }}>
            <rect x="0" y="10" width="38" height="6" rx="2" fill="#b45309" stroke="#451a03" strokeWidth="1.2" />
            <circle cx="-6" cy="2" r="6" fill="#ffdfc4" />
            <rect x="-11" y="8" width="10" height="12" rx="3" fill="#9f1239" />
            <circle cx="44" cy="2" r="6" fill="#e0ac69" />
            <rect x="39" y="8" width="10" height="12" rx="3" fill="#374151" />
            <text x="12" y="8" fontSize="11">🍺</text>
          </g>
        </g>
      )}

      {buildingType === 'service' && (
        <g>
          {/* Swedish Service Building (reflects cleanliness vs dirtiness!) */}
          <rect
            x="74"
            y="54"
            width="172"
            height="78"
            rx="6"
            fill={serviceDirtDays >= 3 ? '#991b1b' : '#dc2626'}
            stroke="#7f1d1d"
            strokeWidth="2"
          />
          <polygon points="66,56 160,26 254,56" fill="#475569" stroke="#1e293b" strokeWidth="2" />
          {/* White Corner Trim */}
          <rect x="74" y="54" width="7" height="78" fill={serviceDirtDays >= 2 ? '#e7e5e4' : '#ffffff'} />
          <rect x="239" y="54" width="7" height="78" fill={serviceDirtDays >= 2 ? '#e7e5e4' : '#ffffff'} />
          {/* Shower & WC Doors */}
          <rect x="96" y="82" width="28" height="50" rx="2" fill={serviceDirtDays >= 2 ? '#f5f5f4' : '#ffffff'} stroke="#334155" strokeWidth="1.4" />
          <text x="110" y="102" textAnchor="middle" fontSize="12">🚿</text>
          <rect x="146" y="82" width="28" height="50" rx="2" fill={serviceDirtDays >= 2 ? '#f5f5f4' : '#ffffff'} stroke="#334155" strokeWidth="1.4" />
          <text x="160" y="102" textAnchor="middle" fontSize="12">🚻</text>
          <rect x="196" y="82" width="28" height="50" rx="2" fill={serviceDirtDays >= 2 ? '#f5f5f4' : '#ffffff'} stroke="#334155" strokeWidth="1.4" />
          <text x="210" y="102" textAnchor="middle" fontSize="12">🍽️</text>
          {serviceDirtDays === 0 ? (
            <>
              {/* Clean Sparkles & Steam */}
              <circle cx="110" cy="48" r="5" fill="#ffffff" opacity="0.78" className="animate-steam-curl" />
              <circle cx="118" cy="44" r="4" fill="#e0f2fe" opacity="0.72" className="animate-steam-curl" style={{ animationDelay: '0.8s' }} />
              <text x="256" y="72" fontSize="14" className="animate-pulse">✨</text>
              <text x="52" y="78" fontSize="12" className="animate-pulse" style={{ animationDelay: '0.5s' }}>✨</text>
            </>
          ) : (
            <>
              {/* Dirt Mud/Grime Splatters & Flies when uncleaned */}
              <ellipse cx="112" cy="134" rx="18" ry="4.5" fill="#78350f" opacity={Math.min(0.85, 0.35 + serviceDirtDays * 0.15)} />
              <ellipse cx="176" cy="137" rx="22" ry="5" fill="#65a30d" opacity={Math.min(0.85, 0.25 + serviceDirtDays * 0.15)} />
              {serviceDirtDays >= 2 && (
                <>
                  <text x="150" y="72" fontSize="12" className="animate-mosquito-a">🪰</text>
                  <text x="212" y="68" fontSize="11" className="animate-mosquito-b">🪰</text>
                </>
              )}
              {serviceDirtDays >= 3 && (
                <>
                  <text x="95" y="64" fontSize="13" className="animate-steam-curl">💨</text>
                  <text x="246" y="86" fontSize="15" className="animate-pulse">🚨</text>
                </>
              )}
            </>
          )}
          {/* Fluttering Towels */}
          <line x1="22" y1="114" x2="68" y2="114" stroke="#e2e8f0" strokeWidth="1.2" />
          <rect x="28" y="114" width="12" height="18" rx="2" fill="#38bdf8" className="animate-flag-flutter" />
          <rect x="46" y="114" width="12" height="18" rx="2" fill="#f472b6" className="animate-flag-flutter" style={{ animationDelay: '0.4s' }} />
        </g>
      )}

      {buildingType === 'sauna' && (
        <g>
          {/* Floating Sauna Raft */}
          <g className="animate-gentle-bob">
            <rect x="76" y="116" width="168" height="14" rx="4" fill="#92400e" stroke="#451a03" strokeWidth="1.8" />
            <rect x="96" y="64" width="114" height="54" rx="4" fill="#b45309" stroke="#78350f" strokeWidth="2" />
            <polygon points="88,66 153,42 218,66" fill="#451a03" />
            {/* Chimney + Curling Wood Smoke */}
            <rect x="182" y="34" width="10" height="22" fill="#334155" />
            <circle cx="187" cy="28" r="5" fill="#f1f5f9" opacity="0.8" className="animate-steam-curl" />
            <circle cx="192" cy="22" r="6" fill="#ffffff" opacity="0.7" className="animate-steam-curl" style={{ animationDelay: '0.7s' }} />
            {/* Glowing Sauna Window */}
            <rect x="114" y="78" width="38" height="24" rx="3" fill="#fb923c" stroke="#fef3c7" strokeWidth="2" />
            <rect x="164" y="76" width="26" height="42" rx="2" fill="#78350f" stroke="#fde68a" strokeWidth="1.2" />
          </g>
          {/* Jumping Swimmer Splash */}
          <g transform="translate(248, 108)" className="animate-kid-bounce">
            <circle cx="0" cy="0" r="6" fill="#fbd3b5" />
            <rect x="-5" y="6" width="10" height="12" rx="3" fill="#ef4444" />
            <text x="-8" y="28" fontSize="13">💦</text>
          </g>
        </g>
      )}

      {buildingType === 'golf' && (
        <g>
          {/* Green Mini-Golf Fairway */}
          <path d="M40 156 L108 112 L226 112 L286 156 Z" fill="#16a34a" stroke="#f8fafc" strokeWidth="3" />
          {/* Spinning Windmill Obstacle */}
          <rect x="142" y="62" width="36" height="52" rx="4" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.8" />
          <path d="M152 114 L152 96 A8 8 0 0 1 168 96 L168 114 Z" fill="#1e293b" />
          <g className="animate-windmill-spin" transform="translate(160, 74)">
            <rect x="-3" y="-26" width="6" height="52" rx="2" fill="#fef3c7" stroke="#b45309" strokeWidth="1" />
            <rect x="-26" y="-3" width="52" height="6" rx="2" fill="#fef3c7" stroke="#b45309" strokeWidth="1" />
            <circle cx="0" cy="0" r="4" fill="#facc15" />
          </g>
          {/* Golf Flag & Animated Ball */}
          <line x1="224" y1="90" x2="224" y2="124" stroke="#ffffff" strokeWidth="2" />
          <polygon points="224,90 242,96 224,102" fill="#ef4444" className="animate-flag-flutter" />
          <ellipse cx="224" cy="126" rx="6" ry="3" fill="#0f172a" />
          <circle cx="110" cy="138" r="4.5" fill="#ffffff" stroke="#475569" strokeWidth="1" className="animate-ball-hop" />
          {/* Putting Player */}
          <g transform="translate(82, 118)" className="animate-gentle-bob">
            <circle cx="0" cy="0" r="6" fill="#fbd3b5" />
            <rect x="-5.5" y="6" width="11" height="15" rx="3.5" fill={accentColor} />
            <line x1="5" y1="14" x2="18" y2="28" stroke="#cbd5e1" strokeWidth="2" />
          </g>
        </g>
      )}

      {buildingType === 'spa' && (
        <g>
          {/* Wooden Spa Terrace & Steaming Infinity Pool */}
          <rect x="42" y="96" width="236" height="62" rx="10" fill="#a47148" stroke="#78350f" strokeWidth="2" />
          <rect x="64" y="106" width="192" height="42" rx="14" fill="#2dd4bf" stroke="#f0fdfa" strokeWidth="3" />
          {/* Rising Spa Steam & Bubbles */}
          {[96, 140, 184, 224].map((sx, i) => (
            <circle
              key={sx}
              cx={sx}
              cy="102"
              r={4 + (i % 2)}
              fill="#ffffff"
              opacity="0.72"
              className="animate-steam-curl"
              style={{ animationDelay: `${i * 0.45}s` }}
            />
          ))}
          {/* Relaxing Spa Guests in Pool */}
          <g className="animate-gentle-bob" transform="translate(120, 118)">
            <circle cx="0" cy="0" r="7" fill="#fbd3b5" />
            <ellipse cx="0" cy="-6" rx="7" ry="4" fill="#ffffff" />
            <circle cx="-2.5" cy="0" r="1.8" fill="#22c55e" />
            <circle cx="2.5" cy="0" r="1.8" fill="#22c55e" />
          </g>
          <g className="animate-gentle-bob" style={{ animationDelay: '0.7s' }} transform="translate(198, 120)">
            <circle cx="0" cy="0" r="7" fill="#f1c27d" />
            <ellipse cx="0" cy="-6" rx="7" ry="4" fill="#ffffff" />
          </g>
          {/* Spa Pavilion Behind */}
          <rect x="108" y="48" width="104" height="48" rx="6" fill="#0f766e" stroke="#134e4a" strokeWidth="2" />
          <text x="160" y="76" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fef08a">
            ♨️ FJÄLL-SPA
          </text>
        </g>
      )}

      {buildingType === 'pier' && (
        <g>
          {/* Wooden Pier Extending Out */}
          <polygon points="0,122 232,122 222,146 0,146" fill="#b07d4f" stroke="#6f4e37" strokeWidth="2" />
          {[32, 68, 104, 140, 176, 208].map(px => (
            <line key={px} x1={px} y1="122" x2={px - 4} y2="146" stroke="#78350f" strokeWidth="1.5" />
          ))}
          {/* Pier Lantern Post */}
          <line x1="210" y1="88" x2="210" y2="124" stroke="#451a03" strokeWidth="3.5" />
          <circle cx="210" cy="86" r="6" fill="#fde047" className="animate-pulse" />
          {/* Fishing Kid & Bobbing Float */}
          <g transform="translate(178, 100)">
            <circle cx="0" cy="0" r="6" fill="#fbd3b5" />
            <rect x="-5" y="6" width="10" height="14" rx="3" fill="#2563eb" />
            <path d="M5 10 Q42 -10 80 4" fill="none" stroke="#78350f" strokeWidth="1.8" />
            <line x1="80" y1="4" x2="80" y2="48" stroke="#e2e8f0" strokeWidth="1" />
            <circle cx="80" cy="48" r="3.5" fill="#ef4444" className="animate-gentle-bob" />
          </g>
        </g>
      )}

      {buildingType === 'canoe' && (
        <g>
          {/* Canoe Rack on Shore */}
          <rect x="18" y="88" width="66" height="24" rx="3" fill="#78350f" opacity="0.85" />
          <ellipse cx="50" cy="94" rx="28" ry="5" fill="#ef4444" />
          <ellipse cx="50" cy="106" rx="28" ry="5" fill="#facc15" />
          {/* Gliding Animated Canoe on Lake */}
          <g className="animate-canoe-glide" transform="translate(132, 120)">
            <path d="M0 16 Q44 32 88 16 Q44 20 0 16 Z" fill={secondaryColor} stroke="#92400e" strokeWidth="1.6" />
            {/* Paddlers */}
            <circle cx="28" cy="6" r="5.5" fill="#fbd3b5" />
            <rect x="23" y="11" width="10" height="8" rx="2" fill="#f97316" />
            <circle cx="60" cy="6" r="5.5" fill="#f1c27d" />
            <rect x="55" y="11" width="10" height="8" rx="2" fill="#f97316" />
            <line x1="20" y1="12" x2="12" y2="28" stroke="#78350f" strokeWidth="2" />
            <line x1="66" y1="12" x2="76" y2="28" stroke="#78350f" strokeWidth="2" />
          </g>
        </g>
      )}

      {buildingType === 'beachvolley' && (
        <g>
          {/* Golden Beach Sand */}
          <rect x="0" y="106" width="320" height="70" fill="#fde68a" />
          <rect x="28" y="118" width="264" height="44" rx="4" fill="#fcd34d" stroke="#ffffff" strokeWidth="2.5" />
          {/* Volleyball Net */}
          <line x1="160" y1="74" x2="160" y2="154" stroke="#475569" strokeWidth="3" />
          <rect x="148" y="78" width="24" height="28" fill="#ffffff" opacity="0.55" stroke="#94a3b8" strokeWidth="1" />
          {/* Jumping Players & Arcing Volleyball */}
          <g transform="translate(106, 114)" className="animate-kid-bounce">
            <circle cx="0" cy="0" r="6" fill="#fbd3b5" />
            <rect x="-5.5" y="6" width="11" height="15" rx="3" fill="#0ea5e9" />
          </g>
          <g transform="translate(212, 114)" className="animate-kid-bounce" style={{ animationDelay: '0.6s' }}>
            <circle cx="0" cy="0" r="6" fill="#e0ac69" />
            <rect x="-5.5" y="6" width="11" height="15" rx="3" fill="#ec4899" />
          </g>
          <g transform="translate(120, 96)">
            <circle cx="0" cy="0" r="7" fill="#ffffff" stroke="#d97706" strokeWidth="1.5" className="animate-volleyball-arc" />
          </g>
          {/* Beach Parasol on side */}
          <g transform="translate(22, 92)" className="animate-parasol-sway">
            <line x1="18" y1="14" x2="18" y2="50" stroke="#78350f" strokeWidth="2.2" />
            <path d="M0 16 Q18 -2 36 16 Z" fill="#0284c7" />
            <path d="M9 16 Q18 2 27 16 Z" fill="#ffffff" />
          </g>
        </g>
      )}
    </svg>
  );
};

export const CampsiteSceneViewer: React.FC<CampsiteSceneViewerProps> = ({
  plotId,
  plotType,
  occupant,
  serviceDirtDays = 0,
}) => {
  const [facilityCycle, setFacilityCycle] = useState(0);
  const isRentalPlot = plotType === 'tent' || plotType === 'rv' || plotType === 'vip';

  const guestProfile = useMemo(() => {
    if (!isRentalPlot || !occupant) return null;
    return resolveGuestSceneProfile(occupant, plotType);
  }, [isRentalPlot, occupant, plotType]);

  const facilityVariant = useMemo(() => {
    if (isRentalPlot) return null;
    return pickFacilityVariant(plotType, plotId, facilityCycle);
  }, [isRentalPlot, plotType, plotId, facilityCycle]);

  // 1. Occupied Rental Plot (Tent / RV / VIP)
  if (isRentalPlot && occupant && guestProfile) {
    return (
      <div className="flex flex-col gap-2">
        <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden border border-emerald-900/20 shadow-inner bg-sky-100 select-none">
          <svg
            viewBox="0 0 320 175"
            className="w-full h-full block"
            role="img"
            aria-label={`${guestProfile.vehicleLabel} – ${occupant.name}`}
          >
            <SceneSkyAndTrees backdrop={guestProfile.backdrop} />
            {guestProfile.accessories.includes('vip_deck') && (
              <RenderAccessory id="vip_deck" slotIndex={0} />
            )}
            <RenderVehicle style={guestProfile.vehicle} palette={guestProfile.palette} />
            {guestProfile.accessories
              .filter(a => a !== 'vip_deck')
              .map((accId, idx) => (
                <RenderAccessory key={accId} id={accId} slotIndex={idx} />
              ))}
            {guestProfile.members.map((member, idx) => (
              <RenderMemberCharacter
                key={`${member.name}_${idx}`}
                member={member}
                index={idx}
                total={guestProfile.members.length}
              />
            ))}
          </svg>

          {/* Subtle Live Scene Badge */}
          <div className="absolute top-1.5 left-1.5 bg-white/90 backdrop-blur-xs text-[#1b4332] px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-xs border border-emerald-900/15 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{guestProfile.vehicleLabel}</span>
          </div>
          <div className="absolute top-1.5 right-1.5 bg-[#1b4332]/85 text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs">
            {guestProfile.hasKids ? '👨‍👩‍👧‍👦 Barnfamilj' : '☀️ Vuxensällskap'}
          </div>
        </div>

        {/* Residents & Accessories Info Box */}
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-2 flex flex-col gap-1.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-1">
            <span className="font-bold text-[#1b4332] mr-0.5">Bor här:</span>
            {guestProfile.members.map((m, idx) => (
              <span
                key={`${m.name}_${idx}`}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-semibold border ${
                  m.role === 'child'
                    ? 'bg-amber-100 text-amber-950 border-amber-300'
                    : m.role === 'pet'
                    ? 'bg-orange-100 text-orange-950 border-orange-300'
                    : 'bg-white text-[#1b4332] border-emerald-200'
                }`}
              >
                <span>{m.role === 'pet' ? '🐕' : m.role === 'child' ? '🧒' : '🧑'}</span>
                <span>
                  {m.name}
                  {m.role === 'child' && m.age ? ` (${m.age} år)` : ''}
                </span>
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {guestProfile.accessories.map(acc => (
              <span
                key={acc}
                className="bg-white/90 text-stone-700 border border-stone-200 px-1.5 py-0.5 rounded-md text-[10px] font-medium"
              >
                {ACCESSORY_LABELS[acc]}
              </span>
            ))}
          </div>

          <p className="text-[10px] italic text-emerald-900/80 leading-snug">
            “{guestProfile.moodCaption}”
          </p>
        </div>
      </div>
    );
  }

  // 2. Empty Ready-to-Book Rental Plot
  if (isRentalPlot) {
    return (
      <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden border border-emerald-900/20 shadow-inner select-none">
        <svg viewBox="0 0 320 175" className="w-full h-full block" role="img" aria-label="Ledig campingplats">
          <SceneSkyAndTrees backdrop="sunny_meadow" />
          {plotType === 'vip' && <RenderAccessory id="vip_deck" slotIndex={0} />}
          {/* Pitch Number Sign */}
          <g transform="translate(66, 108)">
            <line x1="12" y1="14" x2="12" y2="38" stroke="#78350f" strokeWidth="3" />
            <rect x="0" y="0" width="26" height="16" rx="3" fill="#ffffff" stroke="#1b4332" strokeWidth="1.5" />
            <text x="13" y="11" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1b4332">
              #{plotId + 1}
            </text>
          </g>
          {/* Electric hookup pillar for RV / VIP */}
          {(plotType === 'rv' || plotType === 'vip') && (
            <g transform="translate(222, 98)">
              <rect x="0" y="6" width="14" height="36" rx="3" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />
              <circle cx="7" cy="14" r="3" fill="#22c55e" className="animate-pulse" />
              <text x="7" y="30" textAnchor="middle" fontSize="9">⚡</text>
            </g>
          )}
          {/* Fluttering Butterfly */}
          <text x="152" y="102" fontSize="14" className="animate-kite-float">🦋</text>
          <rect x="96" y="138" width="128" height="20" rx="10" fill="#ffffff" opacity="0.9" />
          <text x="160" y="151" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1b4332">
            Ledig plats — väntar på gäster!
          </text>
        </svg>
      </div>
    );
  }

  // 3. Facility Building (Glasskiosk, Restaurang, Skaldjur, Servicehus, Bastu, Golf, Spa, Brygga, Kanot, Beachvolley)
  if (facilityVariant) {
    return (
      <div className="flex flex-col gap-2">
        <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden border border-stone-300 shadow-inner select-none">
          <FacilityAnimatedScene
            buildingType={plotType}
            accentColor={facilityVariant.accentColor}
            secondaryColor={facilityVariant.secondaryColor}
            variantIndex={facilityVariant.variantIndex}
            serviceDirtDays={serviceDirtDays}
          />
          <div className="absolute top-1.5 left-1.5 bg-white/92 backdrop-blur-xs text-[#1b4332] px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-xs border border-stone-200">
            {plotType === 'service' && serviceDirtDays > 0
              ? serviceDirtDays >= 3
                ? `🚨 Ostädat (${serviceDirtDays} dagar)`
                : `🧹 Behöver städas (${serviceDirtDays} dag${serviceDirtDays > 1 ? 'ar' : ''})`
              : facilityVariant.propTag}
          </div>
          <button
            type="button"
            onClick={() => setFacilityCycle(c => c + 1)}
            className="absolute top-1.5 right-1.5 bg-[#1b4332]/85 hover:bg-[#1b4332] text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs cursor-pointer transition-colors"
            title="Visa en annan stund på anläggningen"
          >
            🔄 Ny stund
          </button>
        </div>

        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-2 flex flex-col gap-1 text-[11px]">
          <div className="font-extrabold text-[#1b4332] leading-snug">{facilityVariant.headline}</div>
          <p className="text-[10px] text-stone-600 leading-snug">{facilityVariant.subline}</p>
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            <span className="text-[10px] font-bold text-stone-500">På plats nu:</span>
            {facilityVariant.visitors.map(v => (
              <span
                key={v}
                className="bg-white text-[#1b4332] border border-amber-200 px-1.5 py-0.5 rounded-md text-[10px] font-semibold"
              >
                🧑 {v}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
