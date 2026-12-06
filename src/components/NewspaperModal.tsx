import React from 'react';
import { Crown, Newspaper, X } from 'lucide-react';
import { NewspaperArticle, NewspaperIllustrationKey } from '../data/newspaperArticles';

interface NewspaperModalProps {
  article: NewspaperArticle;
  isPlusUnlocked: boolean;
  onClose: () => void;
  onOpenPlus: () => void;
}

const EditorialIllustration: React.FC<{ kind: NewspaperIllustrationKey }> = ({ kind }) => {
  if (kind === 'dirty_service') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av ostädat servicehus">
        <rect width="360" height="120" fill="#efe7d6" />
        <rect x="0" y="92" width="360" height="28" fill="#d6cbb4" />
        <rect x="105" y="34" width="150" height="62" rx="3" fill="#c7b99e" stroke="#3f3a32" strokeWidth="2" />
        <polygon points="95,38 180,10 265,38" fill="#7c2d12" stroke="#3f3a32" strokeWidth="2" />
        <rect x="122" y="56" width="26" height="40" fill="#e7e0d0" stroke="#3f3a32" strokeWidth="1.5" />
        <rect x="167" y="56" width="26" height="40" fill="#e7e0d0" stroke="#3f3a32" strokeWidth="1.5" />
        <rect x="212" y="56" width="26" height="40" fill="#e7e0d0" stroke="#3f3a32" strokeWidth="1.5" />
        {/* Stink lines & puddles */}
        <path d="M135 50 Q130 42 137 36 M180 48 Q186 40 179 34 M225 50 Q220 42 227 36" stroke="#65a30d" strokeWidth="2" fill="none" strokeLinecap="round" />
        <ellipse cx="145" cy="100" rx="22" ry="5" fill="#78350f" opacity="0.55" />
        <ellipse cx="215" cy="102" rx="26" ry="5" fill="#4d7c0f" opacity="0.5" />
        {/* Concerned guests silhouette */}
        <circle cx="52" cy="68" r="9" fill="#3f3a32" />
        <path d="M40 96 Q52 78 64 96" fill="#57534e" />
        <text x="64" y="58" fontSize="14" fontWeight="bold" fill="#991b1b">!?</text>
        <circle cx="308" cy="68" r="9" fill="#3f3a32" />
        <path d="M296 96 Q308 78 320 96" fill="#57534e" />
        <text x="282" y="58" fontSize="14" fontWeight="bold" fill="#991b1b">!</text>
      </svg>
    );
  }

  if (kind === 'clean_apology') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av nystädat servicehus">
        <rect width="360" height="120" fill="#e7f3ec" />
        <rect x="0" y="92" width="360" height="28" fill="#c7e0cf" />
        <rect x="105" y="34" width="150" height="62" rx="3" fill="#ffffff" stroke="#1b4332" strokeWidth="2" />
        <polygon points="95,38 180,10 265,38" fill="#2d6a4f" stroke="#1b4332" strokeWidth="2" />
        <rect x="122" y="56" width="26" height="40" fill="#f0fdf4" stroke="#1b4332" strokeWidth="1.5" />
        <rect x="167" y="56" width="26" height="40" fill="#f0fdf4" stroke="#1b4332" strokeWidth="1.5" />
        <rect x="212" y="56" width="26" height="40" fill="#f0fdf4" stroke="#1b4332" strokeWidth="1.5" />
        {/* Sparkles */}
        <path d="M84 36 L87 44 L95 47 L87 50 L84 58 L81 50 L73 47 L81 44 Z" fill="#059669" />
        <path d="M276 30 L278 36 L284 38 L278 40 L276 46 L274 40 L268 38 L274 36 Z" fill="#059669" />
        <path d="M180 18 L182 23 L187 25 L182 27 L180 32 L178 27 L173 25 L178 23 Z" fill="#d97706" />
        {/* Cleaning crew van */}
        <rect x="24" y="68" width="58" height="26" rx="4" fill="#1b4332" />
        <rect x="64" y="73" width="14" height="10" rx="1.5" fill="#d8f3dc" />
        <circle cx="38" cy="95" r="6" fill="#292524" />
        <circle cx="68" cy="95" r="6" fill="#292524" />
        <text x="30" y="84" fontSize="8" fill="#ffffff" fontWeight="bold">PROFFS</text>
      </svg>
    );
  }

  if (kind === 'stagnation_campers') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av campare som funderar på att flytta">
        <rect width="360" height="120" fill="#f3ead8" />
        <rect x="0" y="90" width="360" height="30" fill="#d6cbb4" />
        {/* Empty overgrown plots on left */}
        <rect x="24" y="68" width="66" height="22" rx="2" fill="#cbd5c0" stroke="#57534e" strokeWidth="1.5" strokeDasharray="4 3" />
        <text x="36" y="83" fontSize="9" fill="#57534e" fontWeight="bold">INGET NYTT</text>
        {/* Packing caravan on right */}
        <rect x="192" y="48" width="96" height="40" rx="8" fill="#fffdf7" stroke="#292524" strokeWidth="2" />
        <rect x="210" y="57" width="26" height="15" rx="2" fill="#e0f2fe" stroke="#292524" strokeWidth="1.5" />
        <rect x="246" y="57" width="26" height="15" rx="2" fill="#e0f2fe" stroke="#292524" strokeWidth="1.5" />
        <circle cx="218" cy="90" r="8" fill="#292524" />
        <circle cx="266" cy="90" r="8" fill="#292524" />
        {/* Motion lines showing ready to leave */}
        <line x1="296" y1="62" x2="318" y2="62" stroke="#991b1b" strokeWidth="2" strokeLinecap="round" />
        <line x1="298" y1="72" x2="326" y2="72" stroke="#991b1b" strokeWidth="2" strokeLinecap="round" />
        <line x1="296" y1="82" x2="314" y2="82" stroke="#991b1b" strokeWidth="2" strokeLinecap="round" />
        {/* Dissatisfied campers */}
        <circle cx="136" cy="64" r="8" fill="#3f3a32" />
        <path d="M124 92 Q136 74 148 92" fill="#57534e" />
        <circle cx="164" cy="66" r="7.5" fill="#3f3a32" />
        <path d="M153 92 Q164 76 175 92" fill="#57534e" />
        {/* Speech bubble */}
        <rect x="108" y="20" width="94" height="24" rx="6" fill="#ffffff" stroke="#991b1b" strokeWidth="1.5" />
        <text x="116" y="36" fontSize="10" fontWeight="bold" fill="#991b1b">Vi flyttar snart!</text>
      </svg>
    );
  }

  if (kind === 'luxury_praise') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av en framväxande lyxcamping">
        <rect width="360" height="120" fill="#fef7e6" />
        {/* Warm sunrise glow */}
        <circle cx="290" cy="30" r="20" fill="#fbbf24" opacity="0.45" />
        <path d="M0 84 Q100 72 195 82 T360 78 L360 120 L0 120 Z" fill="#cde5d5" />
        <path d="M0 98 Q120 92 240 100 T360 96 L360 120 L0 120 Z" fill="#7dd3fc" opacity="0.55" />
        {/* Luxury resort pavilion */}
        <rect x="108" y="38" width="144" height="52" rx="4" fill="#ffffff" stroke="#1b4332" strokeWidth="2" />
        <polygon points="98,40 180,12 262,40" fill="#d97706" stroke="#1b4332" strokeWidth="2" />
        <rect x="124" y="54" width="32" height="22" rx="2" fill="#e0f2fe" stroke="#1b4332" strokeWidth="1.5" />
        <rect x="167" y="52" width="26" height="38" rx="2" fill="#fef3c7" stroke="#1b4332" strokeWidth="1.5" />
        <rect x="204" y="54" width="32" height="22" rx="2" fill="#e0f2fe" stroke="#1b4332" strokeWidth="1.5" />
        {/* Golden stars / sparkles */}
        <path d="M72 30 L75 38 L83 41 L75 44 L72 52 L69 44 L61 41 L69 38 Z" fill="#d97706" />
        <path d="M276 46 L278 52 L284 54 L278 56 L276 62 L274 56 L268 54 L274 52 Z" fill="#059669" />
        <path d="M180 18 L182 23 L187 25 L182 27 L180 32 L178 27 L173 25 L178 23 Z" fill="#fef08a" />
        {/* Arriving luxury camper */}
        <rect x="20" y="70" width="62" height="22" rx="5" fill="#1b4332" />
        <rect x="62" y="74" width="14" height="9" rx="1.5" fill="#fef3c7" />
        <circle cx="34" cy="93" r="5.5" fill="#292524" />
        <circle cx="66" cy="93" r="5.5" fill="#292524" />
        <text x="27" y="84" fontSize="8" fill="#fef08a" fontWeight="bold">LYX</text>
      </svg>
    );
  }

  if (kind === 'event_flood') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av översvämning efter dammbristning">
        <rect width="360" height="120" fill="#dbeafe" />
        {/* Stormy sky & broken dam in background */}
        <path d="M0 32 Q60 18 125 28 T260 24 T360 32 L360 0 L0 0 Z" fill="#94a3b8" opacity="0.55" />
        <rect x="20" y="34" width="68" height="36" fill="#64748b" stroke="#1e293b" strokeWidth="2" />
        <polygon points="56,34 72,34 64,70 48,70" fill="#0284c7" />
        {/* Rushing flood waves */}
        <path d="M0 72 Q45 58 95 72 T195 70 T295 74 T360 66 L360 120 L0 120 Z" fill="#0284c7" />
        <path d="M0 88 Q55 78 115 88 T235 86 T360 88 L360 120 L0 120 Z" fill="#0369a1" />
        {/* Flooded golf flag */}
        <line x1="168" y1="36" x2="174" y2="80" stroke="#475569" strokeWidth="2.5" />
        <polygon points="168,36 196,44 170,52" fill="#dc2626" />
        {/* Tilted damaged wooden pier */}
        <polygon points="236,74 328,58 332,68 240,84" fill="#92400e" stroke="#451a03" strokeWidth="1.5" />
        <line x1="252" y1="80" x2="250" y2="104" stroke="#451a03" strokeWidth="3" />
        <line x1="286" y1="74" x2="290" y2="102" stroke="#451a03" strokeWidth="3" />
        <line x1="316" y1="68" x2="322" y2="96" stroke="#451a03" strokeWidth="3" />
        {/* Foam lines */}
        <path d="M36 96 Q58 90 80 96 M140 100 Q168 94 196 100 M250 104 Q280 98 310 104" stroke="#e0f2fe" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'event_lightning') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av blixtnedslag vid husvagn">
        <rect width="360" height="120" fill="#1e293b" />
        {/* Thunderclouds */}
        <ellipse cx="110" cy="24" rx="70" ry="22" fill="#475569" />
        <ellipse cx="210" cy="20" rx="80" ry="24" fill="#334155" />
        <ellipse cx="290" cy="28" rx="60" ry="18" fill="#475569" />
        {/* Ground */}
        <rect x="0" y="92" width="360" height="28" fill="#14532d" />
        {/* Bright lightning bolt */}
        <polygon points="184,18 162,56 178,56 156,94 198,48 180,48 202,18" fill="#fde047" stroke="#f59e0b" strokeWidth="1.5" />
        {/* RV / caravan safe to the right */}
        <rect x="218" y="58" width="90" height="34" rx="7" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
        <rect x="234" y="66" width="24" height="13" rx="2" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.5" />
        <rect x="268" y="66" width="24" height="13" rx="2" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="242" cy="94" r="7" fill="#0f172a" />
        <circle cx="284" cy="94" r="7" fill="#0f172a" />
        {/* Electric post sparking */}
        <rect x="132" y="68" width="12" height="26" rx="2" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
        <path d="M124 64 L138 72 L126 78 M152 64 L142 74 L154 80" stroke="#fde047" strokeWidth="2" fill="none" />
      </svg>
    );
  }

  if (kind === 'event_storm') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av storm och fallna träd">
        <rect width="360" height="120" fill="#cbd5e1" />
        <rect x="0" y="88" width="360" height="32" fill="#3f6212" />
        {/* Wind streaks */}
        <path d="M24 28 Q78 20 126 28 M180 22 Q240 16 296 24 M48 48 Q112 40 164 48" stroke="#f8fafc" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />
        {/* Bent & fallen pine tree */}
        <g transform="rotate(52 130 88)">
          <rect x="126" y="34" width="8" height="56" fill="#78350f" />
          <polygon points="104,64 130,22 156,64" fill="#14532d" />
          <polygon points="110,48 130,14 150,48" fill="#166534" />
        </g>
        {/* Damaged kiosk/cottage */}
        <rect x="218" y="48" width="88" height="42" rx="3" fill="#fef3c7" stroke="#292524" strokeWidth="2" />
        <polygon points="210,50 262,24 316,56" fill="#b45309" stroke="#292524" strokeWidth="2" />
        <rect x="242" y="62" width="36" height="20" fill="#bae6fd" stroke="#292524" strokeWidth="1.5" />
        <line x1="246" y1="64" x2="274" y2="80" stroke="#991b1b" strokeWidth="2" />
      </svg>
    );
  }

  if (kind === 'event_water_leak') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av vattenläcka vid byggnad">
        <rect width="360" height="120" fill="#e0f2fe" />
        <rect x="0" y="90" width="360" height="30" fill="#bbf7d0" />
        {/* Building */}
        <rect x="112" y="36" width="136" height="56" rx="3" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
        <polygon points="102,38 180,14 258,38" fill="#475569" stroke="#1e293b" strokeWidth="2" />
        <rect x="162" y="54" width="36" height="38" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.5" />
        {/* Spraying water pipe */}
        <path d="M98 88 Q82 44 54 56 M98 88 Q106 38 128 48 M98 88 Q90 46 86 24" stroke="#0284c7" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <ellipse cx="98" cy="98" rx="46" ry="8" fill="#38bdf8" opacity="0.75" />
        {/* Wrench / repair sign */}
        <circle cx="292" cy="64" r="18" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
        <text x="282" y="70" fontSize="18">🔧</text>
      </svg>
    );
  }

  if (kind === 'event_boar') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av vildsvin och uppbökad gräsmatta">
        <rect width="360" height="120" fill="#f3ead8" />
        <rect x="0" y="82" width="360" height="38" fill="#65a30d" />
        {/* Torn up dirt patches */}
        <ellipse cx="95" cy="100" rx="42" ry="9" fill="#78350f" />
        <ellipse cx="220" cy="104" rx="54" ry="10" fill="#78350f" />
        <ellipse cx="305" cy="96" rx="30" ry="7" fill="#78350f" />
        {/* Pine silhouette */}
        <polygon points="36,84 52,36 68,84" fill="#1b4332" />
        <polygon points="304,84 322,32 340,84" fill="#1b4332" />
        {/* Stylized wild boar silhouette */}
        <ellipse cx="182" cy="74" rx="34" ry="20" fill="#44403c" />
        <circle cx="214" cy="72" r="13" fill="#44403c" />
        <ellipse cx="228" cy="76" rx="6" ry="5" fill="#78716c" />
        <path d="M222 80 Q229 74 226 68" stroke="#fef3c7" strokeWidth="2.5" fill="none" />
        <line x1="162" y1="90" x2="158" y2="104" stroke="#292524" strokeWidth="4" />
        <line x1="176" y1="90" x2="176" y2="104" stroke="#292524" strokeWidth="4" />
        <line x1="196" y1="90" x2="196" y2="104" stroke="#292524" strokeWidth="4" />
        <line x1="208" y1="90" x2="212" y2="104" stroke="#292524" strokeWidth="4" />
      </svg>
    );
  }

  if (kind === 'event_heatwave') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av solig värmebölja vid stranden">
        <rect width="360" height="120" fill="#fef3c7" />
        <circle cx="294" cy="34" r="22" fill="#f59e0b" />
        <circle cx="294" cy="34" r="30" fill="#fbbf24" opacity="0.35" />
        {/* Beach & water */}
        <path d="M0 78 Q120 70 240 80 T360 76 L360 120 L0 120 Z" fill="#38bdf8" />
        <path d="M0 94 Q130 84 260 96 T360 92 L360 120 L0 120 Z" fill="#fcd34d" />
        {/* Beach umbrella */}
        <line x1="118" y1="54" x2="118" y2="102" stroke="#78350f" strokeWidth="3" />
        <path d="M84 58 Q118 28 152 58 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.5" />
        {/* Tent */}
        <polygon points="186,96 218,58 250,96" fill="#059669" stroke="#064e3b" strokeWidth="2" />
        <polygon points="212,96 218,74 224,96" fill="#064e3b" />
      </svg>
    );
  }

  if (kind === 'event_festival') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av sommarfestival och TV-besök">
        <rect width="360" height="120" fill="#ede9fe" />
        <rect x="0" y="88" width="360" height="32" fill="#86efac" />
        {/* Festive bunting flags */}
        <path d="M0 24 Q180 46 360 22" stroke="#4c1d95" strokeWidth="2" fill="none" />
        <polygon points="48,28 60,44 72,30" fill="#ef4444" />
        <polygon points="108,34 120,50 132,35" fill="#f59e0b" />
        <polygon points="168,36 180,52 192,36" fill="#10b981" />
        <polygon points="228,34 240,50 252,33" fill="#3b82f6" />
        <polygon points="288,28 300,44 312,27" fill="#ec4899" />
        {/* Stage / marquee */}
        <rect x="122" y="54" width="116" height="38" rx="4" fill="#ffffff" stroke="#4c1d95" strokeWidth="2" />
        <polygon points="114,56 180,36 246,56" fill="#7c3aed" stroke="#4c1d95" strokeWidth="2" />
        <text x="150" y="79" fontSize="14" fontWeight="bold" fill="#4c1d95">LIVE ✨</text>
        {/* Happy crowd */}
        <circle cx="72" cy="92" r="6" fill="#1e293b" />
        <circle cx="92" cy="94" r="6" fill="#1e293b" />
        <circle cx="268" cy="94" r="6" fill="#1e293b" />
        <circle cx="288" cy="92" r="6" fill="#1e293b" />
      </svg>
    );
  }

  if (kind === 'event_award') {
    return (
      <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Illustration av kommunens miljö- och turismpris">
        <rect width="360" height="120" fill="#ecfdf5" />
        <rect x="0" y="92" width="360" height="28" fill="#a7f3d0" />
        {/* Golden trophy / medal */}
        <circle cx="180" cy="52" r="28" fill="#fbbf24" stroke="#b45309" strokeWidth="3" />
        <circle cx="180" cy="52" r="20" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
        <text x="169" y="59" fontSize="22">🏅</text>
        <polygon points="164,78 154,106 174,98" fill="#059669" />
        <polygon points="196,78 206,106 186,98" fill="#059669" />
        {/* Sparkles */}
        <path d="M112 36 L115 44 L123 47 L115 50 L112 58 L109 50 L101 47 L109 44 Z" fill="#d97706" />
        <path d="M248 34 L251 42 L259 45 L251 48 L248 56 L245 48 L237 45 L245 42 Z" fill="#059669" />
      </svg>
    );
  }

  // Competitor / Rival broadsheet editorial illustration
  const accentColor =
    kind === 'rival_spa'
      ? '#0284c7'
      : kind === 'rival_shellfish'
      ? '#c2410c'
      : kind === 'rival_vip'
      ? '#b45309'
      : '#1b4332';

  return (
    <svg viewBox="0 0 360 120" className="w-full h-28 sm:h-32 block" role="img" aria-label="Redaktionell illustration om konkurrerande camping">
      <rect width="360" height="120" fill="#f3ead8" />
      {/* Sun / horizon */}
      <circle cx="295" cy="34" r="18" fill="#f59e0b" opacity="0.4" />
      <path d="M0 78 Q90 62 180 76 T360 72 L360 120 L0 120 Z" fill="#cbd5c0" />
      <path d="M0 94 Q110 86 220 96 T360 92 L360 120 L0 120 Z" fill="#7dd3fc" opacity="0.55" />
      {/* Stylized rival resort building */}
      <rect x="115" y="42" width="130" height="46" rx="3" fill="#fffdf7" stroke="#292524" strokeWidth="2" />
      <polygon points="106,44 180,18 254,44" fill={accentColor} stroke="#292524" strokeWidth="2" />
      <rect x="132" y="56" width="28" height="22" fill="#e0f2fe" stroke="#292524" strokeWidth="1.5" />
      <rect x="170" y="56" width="22" height="32" fill="#fef3c7" stroke="#292524" strokeWidth="1.5" />
      <rect x="202" y="56" width="28" height="22" fill="#e0f2fe" stroke="#292524" strokeWidth="1.5" />
      {/* Pine trees */}
      <polygon points="44,86 56,50 68,86" fill="#2d6a4f" />
      <polygon points="68,88 78,58 88,88" fill="#1b4332" />
      <polygon points="282,86 294,52 306,86" fill="#2d6a4f" />
      {/* Happy guests silhouette */}
      <circle cx="152" cy="100" r="5" fill="#292524" />
      <circle cx="172" cy="101" r="5" fill="#292524" />
      <circle cx="192" cy="100" r="5" fill="#292524" />
      <circle cx="212" cy="101" r="5" fill="#292524" />
    </svg>
  );
};

export const NewspaperModal: React.FC<NewspaperModalProps> = ({
  article,
  isPlusUnlocked,
  onClose,
  onOpenPlus,
}) => {
  const isScandal = article.kind === 'service_scandal';
  const isStagnation = article.kind === 'stagnation_complaint';
  const isApology = article.kind === 'service_apology';
  const isLuxuryPraise = article.kind === 'luxury_praise';
  const isRival = article.kind === 'competitor_plus';
  const isWorldEvent = article.kind === 'world_event';
  const isWorldNegative = isWorldEvent && article.impactTone === 'negative';
  const isWorldPositive = isWorldEvent && article.impactTone === 'positive';

  return (
    <div
      className="fixed inset-0 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-[60] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="newspaper-headline"
    >
      <div className="bg-[#faf6ee] text-stone-900 w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-xl shadow-2xl border-2 border-stone-800 relative">
        {/* Top Masthead */}
        <div className="px-5 sm:px-7 pt-5 pb-3 border-b-4 border-double border-stone-800 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Stäng tidningsartikel"
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-lg hover:bg-stone-200/80 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center justify-center gap-2 text-stone-800">
            <Newspaper className="w-5 h-5 shrink-0" />
            <span className="font-serif text-xl sm:text-2xl font-black tracking-[0.14em] uppercase">
              {article.paperName}
            </span>
          </div>

          <div className="mt-2 pt-1.5 border-t border-stone-400/70 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] font-medium text-stone-600 tabular-nums">
            <span>{article.sectionLabel}</span>
            <span>Dag {article.day} · Extraupplaga</span>
            <span>Pris: 15 kr</span>
          </div>
        </div>

        {/* Main Broadsheet Body */}
        <div className="px-5 sm:px-7 py-5 flex flex-col gap-4">
          {/* Headline & Deck */}
          <div className="flex flex-col gap-2">
            <h2
              id="newspaper-headline"
              className={`font-serif text-2xl sm:text-[28px] font-black leading-tight text-balance ${
                isScandal || isStagnation || isWorldNegative
                  ? 'text-red-950'
                  : isApology || isLuxuryPraise || isWorldPositive
                  ? 'text-[#1b4332]'
                  : 'text-stone-950'
              }`}
            >
              {article.headline}
            </h2>
            <p className="text-sm sm:text-[15px] font-semibold text-stone-700 leading-snug">
              {article.subheadline}
            </p>
            <div className="text-xs text-stone-500 font-medium">
              {article.byline}
              {article.rivalName ? ` · Tema: ${article.rivalName}` : ''}
            </div>
          </div>

          {/* Editorial Illustration Frame */}
          <div className="border border-stone-400/80 bg-[#f3ead8] overflow-hidden rounded-md">
            <EditorialIllustration kind={article.illustration} />
            <div className="px-3 py-1.5 border-t border-stone-400/60 text-[11px] italic text-stone-600">
              {article.illustrationCaption
                ? article.illustrationCaption
                : isScandal
                ? 'Arkivbild: Servicehuset väckte starka reaktioner bland veckans gäster.'
                : isStagnation
                ? 'Flera gäster har redan börjat packa husvagnen efter flera dagar utan utveckling.'
                : isApology
                ? 'Professionella städteam ryckte ut tidigt på morgonen.'
                : isLuxuryPraise
                ? 'Nya exklusiva Plus-anläggningar lockar nu extra många nyfikna gäster till campingen.'
                : `Konkurrenten ${article.rivalName || 'i grannkommunen'} drar fulla hus efter sin nya storsatsning.`}
            </div>
          </div>

          {/* Two-column editorial prose feel on sm+ */}
          <div className="text-sm text-stone-800 leading-relaxed flex flex-col gap-2.5 font-serif">
            <p className="font-semibold text-stone-900">{article.lead}</p>
            <p>{article.body}</p>
          </div>

          {/* Pull quote */}
          <blockquote className="py-3 px-4 bg-[#f2eadb] border border-stone-300 rounded-md flex flex-col gap-1">
            <p className="font-serif italic text-sm text-stone-900 leading-relaxed">
              ”{article.quote}”
            </p>
            <footer className="text-xs font-sans font-semibold text-stone-600">
              — {article.quoteAuthor}
            </footer>
          </blockquote>

          {/* Clear gameplay summary strip */}
          {article.impactBadge && (
            <div
              className={`px-3.5 py-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 ${
                article.impactTone === 'negative'
                  ? 'bg-red-50 border-red-300 text-red-900'
                  : article.impactTone === 'positive'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <span>{article.impactBadge}</span>
            </div>
          )}

          {/* Action Footer */}
          <div className="pt-2 border-t border-stone-300 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            {isRival && !isPlusUnlocked && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPlus();
                }}
                className="bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold px-4 py-2.5 rounded-lg text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Crown className="w-4 h-4 shrink-0" />
                <span>Upptäck Campingchefen Plus</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold px-5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {article.closeButtonLabel
                ? article.closeButtonLabel
                : isScandal
                ? 'Förstått – dags att städa'
                : isStagnation
                ? 'Förstått – dags att utveckla campingen'
                : isApology
                ? 'Skönt – tillbaka till campingen'
                : isLuxuryPraise
                ? 'Härligt – välkomna gästerna! ✨'
                : isPlusUnlocked
                ? 'Vi ska slå dem!'
                : 'Lägg undan tidningen'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
