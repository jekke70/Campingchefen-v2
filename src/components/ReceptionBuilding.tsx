import React, { useState } from 'react';
import {
  BarChart2,
  BookOpen,
  Clock,
  Megaphone,
  Sparkles,
  Star,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { GuestSceneProfile } from '../data/guestSceneGenerator';

export interface ReceptionGuestItem {
  id: string;
  name: string;
  type: 'tent' | 'rv' | 'family';
  nightsLeft: number;
  plotId: number;
  scene?: GuestSceneProfile;
}

export interface ReceptionLogItem {
  id: string;
  time: string;
  text: string;
  type: 'info' | 'success' | 'warning';
}

export interface ReceptionCampaignItem {
  id: string;
  title: string;
  cost: number;
  durationDays: number;
  daysRemaining: number;
  description: string;
  bonusGuests: number;
  requiresRating?: number;
}

export interface ReceptionReviewItem {
  id: string;
  guestName: string;
  rating: number;
  text: string;
  day: number;
}

export interface ReceptionStatsData {
  totalEarned: number;
  guestsHosted: number;
  plotsCleared: number;
  timesMowed: number;
  problemsSolved: number;
}

export interface ReceptionMilestonesData {
  m2: boolean;
  m3: boolean;
  m4: boolean;
  m5: boolean;
}

// Non-buildable entrance road / forest coordinates on each of the 10 campsites (16x10 grid).
// Carefully verified against each map's terrain array so ZERO grass/beach/water camping plots are covered.
export const RECEPTION_MAP_POSITIONS: Record<number, { col: number; row: number }> = {
  1: { col: 7.4, row: 0.45 },  // Dals Långed: forest/road entrance above main road
  2: { col: 3.1, row: 0.45 },  // Vätterns Strand: forest/road entrance at top-left road
  3: { col: 13.0, row: 0.45 }, // Norra Öland: forest/road entrance at top-right road
  4: { col: 2.8, row: 0.45 },  // Kosterhavet: road/forest entrance at top-left
  5: { col: 3.8, row: 0.45 },  // Bottenvikens Riviera: road/forest entrance at top
  6: { col: 12.6, row: 2.35 }, // Bohus & Västerhavet: forest entrance above right road
  7: { col: 11.4, row: 0.45 }, // Gotlands Kalkstensvik: pine forest/road entrance at top-right
  8: { col: 1.4, row: 0.45 },  // Höga Kusten & Skuleberget: mountain road entrance at top-left
  9: { col: 2.3, row: 0.45 },  // Siljans Stränder & Dalabygden: birch forest/road entrance at top-left
  10: { col: 1.6, row: 0.45 }, // Årefjällen & Lapplands Krona: alpine road entrance at top-left
};

interface MapReceptionOverlayProps {
  campsiteId: number;
  cols: number;
  rows: number;
  guestCount: number;
  isTerrainEditMode: boolean;
  onClick: () => void;
}

export const MapReceptionOverlay: React.FC<MapReceptionOverlayProps> = ({
  campsiteId,
  cols,
  rows,
  guestCount,
  isTerrainEditMode,
  onClick,
}) => {
  const pos = RECEPTION_MAP_POSITIONS[campsiteId] ?? { col: 7, row: 0.5 };
  const leftPct = (pos.col / cols) * 100;
  const topPct = (pos.row / rows) * 100;
  const widthPct = (2.35 / cols) * 100;
  const heightPct = (1.55 / rows) * 100;

  return (
    <button
      type="button"
      onMouseDown={e => e.stopPropagation()}
      onTouchStart={e => e.stopPropagation()}
      onClick={e => {
        e.stopPropagation();
        if (!isTerrainEditMode) onClick();
      }}
      style={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        width: `${widthPct}%`,
        height: `${heightPct}%`,
      }}
      className={`absolute z-30 min-w-[64px] min-h-[40px] flex flex-col items-center justify-center group transition-transform ${
        isTerrainEditMode
          ? 'pointer-events-none opacity-40'
          : 'cursor-pointer hover:scale-110 active:scale-95'
      }`}
      title="Reception – klicka för incheckade gäster, marknadsföring, ekonomi & gästbok"
      aria-label="Öppna Receptionen"
    >
      <div className="relative w-full h-full flex flex-col items-center justify-center drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]">
        {/* Drawn Swedish Timber Reception Cottage */}
        <svg viewBox="0 0 110 74" className="w-full h-full overflow-visible">
          {/* Ground Shadow & Gravel Pad */}
          <ellipse cx="52" cy="66" rx="44" ry="7" fill="#000000" opacity="0.28" />
          <ellipse cx="52" cy="64" rx="38" ry="5.5" fill="#e7e5e4" opacity="0.7" />

          {/* Flagpole with fluttering Swedish Flag */}
          <line x1="94" y1="8" x2="94" y2="62" stroke="#f8fafc" strokeWidth="2.2" />
          <circle cx="94" cy="7" r="2.2" fill="#facc15" />
          <g className="animate-flag-flutter" transform="translate(94, 10)">
            <rect x="0" y="0" width="15" height="10" rx="1" fill="#006aa7" stroke="#004b78" strokeWidth="0.5" />
            <rect x="4" y="0" width="2.4" height="10" fill="#fecc02" />
            <rect x="0" y="3.8" width="15" height="2.4" fill="#fecc02" />
          </g>

          {/* Cottage Falu-Red Walls */}
          <rect x="16" y="29" width="68" height="33" rx="2.5" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.6" />
          {/* White Swedish Corner Trim */}
          <rect x="16" y="29" width="4.5" height="33" fill="#ffffff" />
          <rect x="79.5" y="29" width="4.5" height="33" fill="#ffffff" />

          {/* Pitched Roof & Chimney */}
          <rect x="65" y="10" width="8" height="16" fill="#475569" stroke="#1e293b" strokeWidth="1" />
          <polygon points="10,31 50,8 90,31" fill="#1e293b" stroke="#0f172a" strokeWidth="1.6" />
          <polyline points="10,31 50,8 90,31" fill="none" stroke="#ffffff" strokeWidth="1.6" />

          {/* Warm Glowing Windows & Door */}
          <rect x="24" y="38" width="16" height="14" rx="2" fill="#fef08a" stroke="#ffffff" strokeWidth="1.8" />
          <line x1="32" y1="38" x2="32" y2="52" stroke="#ffffff" strokeWidth="1.2" />
          <line x1="24" y1="45" x2="40" y2="45" stroke="#ffffff" strokeWidth="1.2" />

          <rect x="44" y="38" width="13" height="24" rx="1.5" fill="#1b4332" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx="54" cy="51" r="1.2" fill="#fde047" />

          <rect x="61" y="38" width="15" height="14" rx="2" fill="#fef08a" stroke="#ffffff" strokeWidth="1.8" />
          <line x1="68.5" y1="38" x2="68.5" y2="52" stroke="#ffffff" strokeWidth="1.2" />

          {/* Crisp RECEPTION Sign Board */}
          <rect x="18" y="21" width="64" height="12.5" rx="3" fill="#1b4332" stroke="#fde68a" strokeWidth="1.4" />
          <text
            x="50"
            y="29.8"
            textAnchor="middle"
            fontSize="7.4"
            fontWeight="900"
            letterSpacing="0.5"
            fill="#ffffff"
          >
            RECEPTION
          </text>
        </svg>

        {/* Live Checked-in Guests Badge */}
        {guestCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-[#bc6c25] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full shadow border border-white leading-none">
            {guestCount}
          </span>
        )}
      </div>
    </button>
  );
};

export type ReceptionHubTab = 'reception' | 'marketing' | 'stats' | 'reviews';

interface ReceptionHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  campsiteName: string;
  campsiteLocation: string;
  season: number;
  day: number;
  money: number;
  rating: number;
  costFactor: number;
  guests: ReceptionGuestItem[];
  eventLog: ReceptionLogItem[];
  campaigns: ReceptionCampaignItem[];
  reviewsList: ReceptionReviewItem[];
  stats: ReceptionStatsData;
  milestones: ReceptionMilestonesData;
  onBuyCampaign: (type: 'sign' | 'local' | 'magazine' | 'app') => void;
  onInspectGuestPlot: (plotId: number) => void;
  onOpenFullTab: (tab: ReceptionHubTab) => void;
}

export const ReceptionHubModal: React.FC<ReceptionHubModalProps> = ({
  isOpen,
  onClose,
  campsiteName,
  campsiteLocation,
  season,
  day,
  money,
  rating,
  costFactor,
  guests,
  eventLog,
  campaigns,
  reviewsList,
  stats,
  milestones,
  onBuyCampaign,
  onInspectGuestPlot,
  onOpenFullTab,
}) => {
  const [hubTab, setHubTab] = useState<ReceptionHubTab>('reception');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 z-50 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Campingens Reception"
        onClick={e => e.stopPropagation()}
        className="bg-[#f9f7f2] rounded-3xl max-w-3xl w-full max-h-[90dvh] shadow-2xl border-2 border-[#1b4332]/25 flex flex-col overflow-hidden"
      >
        {/* Cozy Reception Header */}
        <div className="bg-gradient-to-r from-[#1b4332] via-[#2d6a4f] to-[#1b4332] text-white px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-2xl shrink-0">
              🛎️
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                  Receptionen – {campsiteName}
                </h2>
                <span className="text-[10px] font-bold bg-amber-400 text-stone-950 px-2 py-0.5 rounded-full">
                  Dag {day} · Säsong {season}
                </span>
              </div>
              <p className="text-xs text-emerald-100/90 truncate">
                {campsiteLocation} · 💰 {money.toLocaleString()} kr · ⭐ {rating.toFixed(1)} · {guests.length} incheckade gäster
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="Stäng receptionen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs inside Reception: Reception, Marknad, Ekonomi, Gästbok */}
        <div className="bg-white border-b border-stone-200 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHubTab('reception')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                hubTab === 'reception'
                  ? 'bg-[#1b4332] text-white shadow-xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Reception ({guests.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('marketing')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                hubTab === 'marketing'
                  ? 'bg-[#1b4332] text-white shadow-xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Marknadsföring</span>
              {campaigns.length > 0 && (
                <span className="bg-emerald-500 text-white text-[10px] px-1.5 rounded-full">
                  {campaigns.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setHubTab('stats')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                hubTab === 'stats'
                  ? 'bg-[#1b4332] text-white shadow-xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Ekonomi</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('reviews')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                hubTab === 'reviews'
                  ? 'bg-[#1b4332] text-white shadow-xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Gästbok ({reviewsList.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullTab(hubTab);
            }}
            className="text-[11px] font-bold text-[#2d6a4f] hover:text-[#1b4332] hover:underline cursor-pointer"
          >
            Öppna i helskärm ↗
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-3 sm:p-5 overflow-y-auto flex-1">
          {hubTab === 'reception' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {/* Checked-in Guests */}
              <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col gap-3 shadow-2xs">
                <h3 className="text-sm font-bold text-[#1b4332] border-b border-stone-100 pb-2 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#d4a373]" />
                  <span>Incheckade Gäster ({guests.length} st)</span>
                </h3>

                {guests.length > 0 ? (
                  <div className="flex flex-col gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                    {guests.map(g => (
                      <div
                        key={g.id}
                        className="bg-stone-50 p-3 rounded-xl border border-stone-200 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-[#d8f3dc] text-[#1b4332] flex items-center justify-center text-lg shrink-0">
                            {g.type === 'tent' ? '⛺' : g.type === 'rv' ? '🚐' : '👨‍👩‍👧‍👦'}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs sm:text-sm text-[#1b4332] truncate">{g.name}</h4>
                            <div className="text-[11px] text-stone-500 truncate">
                              {g.scene?.members && g.scene.members.length > 0
                                ? g.scene.members.map(m => m.name).join(', ')
                                : g.type === 'tent'
                                  ? 'Tältare'
                                  : g.type === 'rv'
                                    ? 'Husbilsgäst'
                                    : 'Barnfamilj'}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-1 text-[11px] font-semibold bg-white px-2 py-0.5 rounded-lg border border-stone-200">
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>{g.nightsLeft} {g.nightsLeft === 1 ? 'natt' : 'nätter'}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onInspectGuestPlot(g.plotId);
                            }}
                            className="text-[10px] font-bold text-[#2d6a4f] hover:underline cursor-pointer"
                          >
                            Besök ruta #{g.plotId + 1} →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 text-center text-stone-400 gap-2">
                    <Users className="w-8 h-8 stroke-1" />
                    <p className="text-xs">Inga gäster incheckade ännu. Bygg platser och tryck på &quot;Nästa dag&quot;!</p>
                  </div>
                )}
              </div>

              {/* Event Log */}
              <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col gap-3 shadow-2xs">
                <h3 className="text-sm font-bold text-[#1b4332] border-b border-stone-100 pb-2 flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-[#d4a373]" />
                  <span>Receptionens Händelselogg</span>
                </h3>
                <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1 font-mono text-[11px]">
                  {eventLog.map(log => (
                    <div
                      key={log.id}
                      className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                        log.type === 'success'
                          ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                          : log.type === 'warning'
                            ? 'bg-amber-50/50 border-amber-200 text-amber-900'
                            : 'bg-stone-50 border-stone-200 text-stone-700'
                      }`}
                    >
                      <span className="text-stone-400 shrink-0 font-bold">[{log.time}]</span>
                      <span className="flex-1">{log.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {hubTab === 'marketing' && (
            <div className="flex flex-col gap-4">
              {campaigns.length > 0 && (
                <div className="bg-[#faedcd]/60 rounded-2xl p-3.5 border border-[#d4a373]/40 flex flex-col gap-2.5">
                  <h3 className="font-bold text-xs sm:text-sm text-[#1b4332] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#bc6c25]" /> Aktiva kampanjer just nu:
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {campaigns.map(c => (
                      <div key={c.id} className="bg-white p-2.5 rounded-xl border border-stone-200 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-[#1b4332]">{c.title}</div>
                          <div className="text-stone-500">Ger +{c.bonusGuests} gäster/dag</div>
                        </div>
                        <span className="bg-[#d8f3dc] text-[#1b4332] font-semibold px-2 py-0.5 rounded-lg">
                          {c.daysRemaining} {c.daysRemaining === 1 ? 'dag' : 'dagar'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    key: 'sign' as const,
                    title: 'Träskylt vid riksvägen',
                    cost: Math.round(300 * costFactor),
                    desc: 'Skylt vid stora vägen. Varar i 3 dagar.',
                    effect: '✨ Effekt: +2 spontangäster per dag',
                    btn: 'Köp skylt',
                  },
                  {
                    key: 'local' as const,
                    title: 'Annons i Lokalbladet',
                    cost: Math.round(600 * costFactor),
                    desc: 'Notis i lokalbladet. Varar i 3 dagar.',
                    effect: '✨ Effekt: +3 gäster/dag',
                    btn: 'Köp tidningsannons',
                  },
                  {
                    key: 'magazine' as const,
                    title: "Helsidesannons i 'Husbil & Camping'",
                    cost: Math.round(1400 * costFactor),
                    desc: 'Kräver minst 2.5 ⭐. Varar i 3 dagar.',
                    effect: '✨ Effekt: +5 husbilsgäster/dag',
                    btn: 'Köp helsidesannons',
                  },
                  {
                    key: 'app' as const,
                    title: "Appen 'Campsite Swe'",
                    cost: Math.round(2000 * costFactor),
                    desc: 'Topplacering i campingapp. Varar i 5 dagar.',
                    effect: '✨ Effekt: Full beläggning',
                    btn: 'Starta app-samarbete',
                  },
                ].map(item => (
                  <div
                    key={item.key}
                    className="bg-white p-4 rounded-2xl border border-stone-200 flex flex-col justify-between gap-3 shadow-2xs"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="font-bold text-sm text-[#1b4332]">{item.title}</h4>
                        <span className="font-mono font-bold bg-stone-50 px-2 py-0.5 rounded-lg text-xs border shrink-0">
                          {item.cost} kr
                        </span>
                      </div>
                      <p className="text-xs text-stone-600">{item.desc}</p>
                      <div className="text-xs font-semibold text-emerald-700">{item.effect}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onBuyCampaign(item.key)}
                      className="w-full bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-semibold py-2 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      {item.btn} ({item.cost} kr)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hubTab === 'stats' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                <div className="bg-white p-3.5 rounded-xl border border-stone-200 flex flex-col gap-0.5">
                  <span className="text-[11px] text-stone-500 font-medium">Totala intäkter</span>
                  <span className="text-lg font-bold text-[#1b4332] tabular-nums">{stats.totalEarned.toLocaleString()} kr</span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-stone-200 flex flex-col gap-0.5">
                  <span className="text-[11px] text-stone-500 font-medium">Gäster välkomnade</span>
                  <span className="text-lg font-bold text-[#1b4332] tabular-nums">{stats.guestsHosted} st</span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-stone-200 flex flex-col gap-0.5">
                  <span className="text-[11px] text-stone-500 font-medium">Tomter röjda</span>
                  <span className="text-lg font-bold text-[#1b4332] tabular-nums">{stats.plotsCleared} st</span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-stone-200 flex flex-col gap-0.5">
                  <span className="text-[11px] text-stone-500 font-medium">Gräsklippningar</span>
                  <span className="text-lg font-bold text-[#1b4332] tabular-nums">{stats.timesMowed} st</span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-stone-200 flex flex-col gap-0.5 col-span-2 sm:col-span-1">
                  <span className="text-[11px] text-stone-500 font-medium">Problem lösta</span>
                  <span className="text-lg font-bold text-[#1b4332] tabular-nums">{stats.problemsSolved} st</span>
                </div>
              </div>

              <div className="bg-[#faedcd]/50 p-4 rounded-2xl border border-[#d4a373]/30 flex flex-col gap-2.5">
                <h4 className="font-semibold text-sm text-[#1b4332] flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#bc6c25]" /> Stjärnstatus & Milstolpar
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className={`p-3 rounded-xl border flex items-center justify-between ${milestones.m2 ? 'bg-[#d8f3dc]/60 border-[#588157]' : 'bg-white opacity-60'}`}>
                    <span>2.0 ⭐ Bygdens Hemliga Pärla (+500 kr)</span>
                    <span>{milestones.m2 ? '✅ Klar' : '🔒 Låst'}</span>
                  </div>
                  <div className={`p-3 rounded-xl border flex items-center justify-between ${milestones.m3 ? 'bg-[#d8f3dc]/60 border-[#588157]' : 'bg-white opacity-60'}`}>
                    <span>3.0 ⭐ Populär Sommarfavorit (+20% pris)</span>
                    <span>{milestones.m3 ? '✅ Klar' : '🔒 Låst'}</span>
                  </div>
                  <div className={`p-3 rounded-xl border flex items-center justify-between ${milestones.m4 ? 'bg-[#d8f3dc]/60 border-[#588157]' : 'bg-white opacity-60'}`}>
                    <span>4.0 ⭐ Sveriges Mysigaste (+2 000 kr)</span>
                    <span>{milestones.m4 ? '✅ Klar' : '🔒 Låst'}</span>
                  </div>
                  <div className={`p-3 rounded-xl border flex items-center justify-between ${milestones.m5 ? 'bg-[#d8f3dc]/60 border-[#588157]' : 'bg-white opacity-60'}`}>
                    <span>Alla 10 banor + 5.0 ⭐ (Säsongsklarering)</span>
                    <span>{milestones.m5 ? '✅ Klar' : '🔒 Låst'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {hubTab === 'reviews' && (
            <div className="flex flex-col gap-3">
              {reviewsList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                  {reviewsList.map(rev => (
                    <div key={rev.id} className="bg-white p-3.5 rounded-2xl border border-stone-200 flex flex-col gap-1.5 shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#1b4332]">{rev.guestName}</span>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                          ))}
                          <span className="text-xs font-bold text-stone-600 ml-1">({rev.rating}/5)</span>
                        </div>
                      </div>
                      <p className="text-xs italic text-stone-700">&quot;{rev.text}&quot;</p>
                      <span className="text-[10px] text-stone-400 self-end">Utcheckad Dag {rev.day}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center text-stone-400 gap-2 bg-white rounded-2xl border border-stone-200">
                  <BookOpen className="w-9 h-9 stroke-1" />
                  <p className="text-sm">Inga gäster har checkat ut ännu.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
