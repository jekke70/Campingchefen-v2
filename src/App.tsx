/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  type User as FirebaseAuthUser
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  syncUserInDefaultDb,
  checkUserFirestorePlus,
  subscribeUserFirestorePlus,
  checkUserPlusGrant,
  subscribeOwnPlusGrant,
  subscribePlusGrants,
  grantPlusToEmail,
  togglePlusGrantActive,
  revokePlusGrant,
  isValidGrantEmail,
  normalizeGrantEmail,
  PLUS_GRANT_EMAIL_MAX_LENGTH,
  PLUS_GRANT_NOTE_MAX_LENGTH,
  type PlusGrantRecord
} from './firebase';
import {
  Language,
  LANGUAGES,
  getTranslation,
  CRAZY_CAMPER_APPS_10,
  CAMPSITE_TRANSLATIONS,
  PROBLEM_TRANSLATIONS,
  BUILDING_TRANSLATIONS
} from './translations';
import { GuestSceneProfile, generateRichGuest, resolveGuestSceneProfile } from './data/guestSceneGenerator';
import { CampsiteSceneViewer } from './components/CampsiteSceneViewer';
import { MapReceptionOverlay, ReceptionHubModal } from './components/ReceptionBuilding';
import { NewspaperModal } from './components/NewspaperModal';
import { ServiceHouseRequiredModal } from './components/ServiceHouseRequiredModal';
import { LawnCompanyModal } from './components/LawnCompanyModal';
import {
  NewspaperArticle,
  createServiceScandalArticle,
  createServiceApologyArticle,
  createStagnationComplaintArticle,
  createLuxuryCampsiteArticle,
  pickCompetitorPlusArticle
} from './data/newspaperArticles';
import { rollDirectWorldEvent } from './data/worldEvents';
import mapGotlandImg from './assets/images/map_gotland_kalkstensvik_1796421941061.jpg';
import mapHogaKustenImg from './assets/images/map_hoga_kusten_1796421941078.jpg';
import mapSiljanImg from './assets/images/map_siljan_dalarna_1796421943726.jpg';
import mapArefjallenImg from './assets/images/map_arefjallen_fjallresort_1796421941610.jpg';
import { 
  Scissors, 
  Star, 
  Users, 
  Volume2, 
  VolumeX, 
  RotateCcw, 
  Award, 
  BarChart2, 
  CheckCircle2,
  TreePine,
  ChevronRight,
  Info,
  Clock,
  Megaphone,
  BookOpen,
  Trophy,
  Sparkles,
  Compass,
  Crown,
  Lock,
  Check,
  Gift,
  Menu,
  X,
  ChevronDown
} from 'lucide-react';

// Types
type TerrainType = 'grass' | 'beach' | 'water' | 'road' | 'forest';

type PlotType = 'overgrown' | 'cleared' | 'tent' | 'rv' | 'service' | 'kiosk' | 'sauna' | 'golf' | 'restaurant' | 'pub' | 'vip' | 'shellfish' | 'spa' | 'pier' | 'canoe' | 'beachvolley';

interface Plot {
  id: number;
  type: PlotType;
  grassLevel: number; // 0 to 100
  builtDay?: number;
  condition?: 'ok' | 'damaged' | 'destroyed';
  damageNote?: string;
  repairCost?: number;
  clearDebrisCost?: number;
}

type GuestType = 'tent' | 'rv' | 'family';

interface ActiveGuest {
  id: string;
  name: string;
  type: GuestType;
  nightsLeft: number;
  plotId: number;
  scene?: GuestSceneProfile;
}

interface GuestReviewItem {
  id: string;
  guestName: string;
  rating: number;
  text: string;
  day: number;
}

interface MarketingCampaign {
  id: string;
  title: string;
  cost: number;
  durationDays: number;
  daysRemaining: number;
  description: string;
  bonusGuests: number;
  requiresRating?: number;
}

interface CampsiteLevel {
  id: number;
  name: string;
  location: string;
  cols: number;
  rows: number;
  backgroundImage?: string;
  backgroundFallbackImage?: string;
  defaultTerrain: TerrainType[];
  clearCost: number;
  unlockMoney: number;
  unlockRating: number;
  finalGoalMoney?: number;
  finalGoalRating?: number;
  description: string;
  imageEmoji: string;
  isPlus: boolean;
  mapUrl: string;
}

const DEFAULT_DALS_LANGED_TERRAIN: TerrainType[] = [
  'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'road',
  'forest', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'road', 'road', 'forest', 'forest', 'forest', 'forest', 'road', 'forest',
  'water', 'forest', 'road', 'road', 'road', 'road', 'road', 'road', 'road', 'road', 'road', 'road', 'road', 'forest', 'forest', 'water',
  'water', 'water', 'water', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'road', 'forest', 'beach', 'beach', 'forest', 'water', 'water',
  'water', 'water', 'water', 'water', 'forest', 'grass', 'grass', 'grass', 'road', 'forest', 'beach', 'beach', 'water', 'water', 'water', 'water',
  'water', 'water', 'water', 'water', 'forest', 'grass', 'grass', 'grass', 'road', 'forest', 'beach', 'water', 'water', 'water', 'water', 'water',
  'water', 'water', 'water', 'water', 'grass', 'grass', 'grass', 'grass', 'grass', 'road', 'water', 'water', 'water', 'water', 'water', 'water',
  'water', 'water', 'water', 'water', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'water', 'water', 'water', 'water', 'water', 'water',
  'water', 'water', 'water', 'water', 'grass', 'grass', 'grass', 'forest', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water',
  'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water'
];

const DEFAULT_VATTERN_TERRAIN: TerrainType[] = [
  'forest', 'forest', 'forest', 'forest', 'forest', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'forest', 'forest', 'forest', 'forest', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'forest', 'forest', 'road', 'road', 'road', 'road', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest', 'forest', 'beach',
  'forest', 'road', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach',
  'forest', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach', 'water',
  'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water',
  'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water',
  'grass', 'grass', 'beach', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water'
];

const DEFAULT_NORRA_OLAND_TERRAIN: TerrainType[] = [
  'water', 'water', 'water', 'water', 'water', 'water', 'beach', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'water', 'beach', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'road',
  'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest', 'road', 'road', 'forest',
  'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'road', 'road', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'beach', 'beach', 'grass', 'grass', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'beach', 'beach', 'forest', 'forest', 'forest'
];

const DEFAULT_KOSTERHAVET_TERRAIN: TerrainType[] = [
  'forest', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'road', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'water', 'water', 'water', 'water',
  'forest', 'road', 'road', 'road', 'road', 'forest', 'forest', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'forest', 'road', 'road', 'road', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest', 'water', 'water',
  'forest', 'forest', 'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'water', 'water',
  'forest', 'forest', 'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'water', 'water', 'water',
  'water', 'forest', 'forest', 'forest', 'forest', 'forest', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water',
  'water', 'water', 'water', 'forest', 'forest', 'forest', 'forest', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water',
  'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water',
  'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water'
];

const DEFAULT_BOTTENVIKEN_TERRAIN: TerrainType[] = [
  'forest', 'forest', 'forest', 'forest', 'forest', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'forest', 'forest', 'forest', 'road', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'forest', 'road', 'road', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'forest', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach',
  'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach', 'water',
  'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water',
  'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'grass', 'grass', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water',
  'forest', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water'
];

const DEFAULT_BOHUS_TERRAIN: TerrainType[] = [
  'water', 'water', 'water', 'water', 'water', 'water', 'water', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'water', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'road',
  'water', 'water', 'water', 'water', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'road', 'road', 'road', 'road', 'forest',
  'water', 'water', 'water', 'water', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'forest', 'forest', 'beach', 'beach', 'forest', 'forest', 'forest', 'water', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water'
];

const DEFAULT_GOTLAND_TERRAIN: TerrainType[] = [
  'water', 'water', 'beach', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'road', 'road', 'forest',
  'water', 'water', 'beach', 'beach', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'road', 'road', 'forest', 'forest',
  'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'road', 'road', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'road', 'road', 'forest',
  'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'road', 'road',
  'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'beach', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest', 'forest',
  'water', 'water', 'water', 'water', 'water', 'water', 'water', 'beach', 'beach', 'beach', 'grass', 'forest', 'forest', 'forest', 'forest', 'forest'
];

const DEFAULT_HOGA_KUSTEN_TERRAIN: TerrainType[] = [
  'forest', 'forest', 'road', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'water', 'water', 'water', 'water',
  'forest', 'road', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'road', 'road', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'water', 'water',
  'forest', 'forest', 'forest', 'road', 'road', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'water',
  'forest', 'forest', 'forest', 'road', 'road', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'water',
  'forest', 'forest', 'forest', 'forest', 'forest', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'water', 'water',
  'forest', 'forest', 'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'forest', 'beach', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'forest', 'forest', 'grass', 'grass', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'forest', 'forest', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'forest', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water'
];

const DEFAULT_SILJAN_TERRAIN: TerrainType[] = [
  'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'forest', 'forest', 'forest', 'road', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'road', 'road', 'forest', 'grass', 'grass', 'grass', 'grass', 'forest', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'road', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'water', 'water', 'water', 'water',
  'forest', 'road', 'road', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water'
];

const DEFAULT_AREFJALLEN_TERRAIN: TerrainType[] = [
  'road', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'forest', 'road', 'road', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'forest', 'forest', 'road', 'road', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
  'forest', 'forest', 'road', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest', 'forest',
  'forest', 'forest', 'forest', 'road', 'road', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'forest', 'forest',
  'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'forest',
  'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'grass', 'grass', 'grass', 'beach', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water',
  'forest', 'forest', 'forest', 'forest', 'forest', 'beach', 'beach', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water', 'water'
];

const TERRAIN_META: Record<TerrainType, { label: string; emoji: string; brushBg: string; overlayTint: string; description: string }> = {
  grass: {
    label: 'Gräs',
    emoji: '🟩',
    brushBg: 'bg-emerald-100 text-emerald-900 border-emerald-400',
    overlayTint: 'bg-emerald-500/40',
    description: 'Gräsyta – här får du bygga campingtomter, stugor, servicehus, reception, restaurang och aktiviteter.'
  },
  water: {
    label: 'Vatten',
    emoji: '🌊',
    brushBg: 'bg-sky-100 text-sky-900 border-sky-400',
    overlayTint: 'bg-sky-500/45',
    description: 'Vatten – här får du endast bygga vattenobjekt som brygga, kanotuthyrning och bastuflotte.'
  },
  beach: {
    label: 'Strand',
    emoji: '🏖️',
    brushBg: 'bg-amber-100 text-amber-900 border-amber-400',
    overlayTint: 'bg-amber-300/50',
    description: 'Sandstrand – ger naturlig +trevnad och tillåter endast strandaktiviteter som beachvolley, minigolf och kiosk.'
  },
  road: {
    label: 'Väg',
    emoji: '🛣️',
    brushBg: 'bg-stone-200 text-stone-900 border-stone-400',
    overlayTint: 'bg-stone-700/50',
    description: 'Infartsväg och vändplan – går ej att bygga på, fungerar som campingens väg.'
  },
  forest: {
    label: 'Skog',
    emoji: '🌲',
    brushBg: 'bg-green-100 text-green-950 border-green-500',
    overlayTint: 'bg-green-900/50',
    description: 'Skog och naturmark – går ej att bygga på, men ger naturlig charm och trevnad.'
  }
};

const resolveCampsiteGrid = (
  site: Pick<CampsiteLevel, 'cols' | 'rows' | 'defaultTerrain'>,
  customTerrain?: TerrainType[]
): { cols: number; rows: number; total: number; terrain: TerrainType[] } => {
  const source = customTerrain && customTerrain.length > 0 ? customTerrain : site.defaultTerrain;
  const cols = site.cols;
  // Auto-reconcile 144-cell custom terrain on a 16-col grid to 16×9
  const rows = cols === 16 && source.length === 144 ? 9 : site.rows;
  const total = cols * rows;
  const terrain: TerrainType[] = Array.from({ length: total }, (_, idx) => source[idx] ?? 'grass');
  return { cols, rows, total, terrain };
};

const createInitialPlotsForCampsite = (cols: number, rows: number, terrainMap: TerrainType[]): Plot[] => {
  const totalPlots = cols * rows;
  const initial: Plot[] = [];
  for (let i = 0; i < totalPlots; i++) {
    const terrain = terrainMap[i] ?? 'grass';
    const isNonGrass = terrain !== 'grass';
    initial.push({
      id: i,
      type: isNonGrass ? 'cleared' : 'overgrown',
      grassLevel: isNonGrass ? 0 : Math.floor(Math.random() * 30) + 40
    });
  }
  return initial;
};

const CAMPSITES: CampsiteLevel[] = [
  { 
    id: 1, 
    name: 'Råvarpen & Dalslands Kanal', 
    location: 'Dals Långed', 
    cols: 16, 
    rows: 10, 
    backgroundImage: '/maps/hogsbyn.jpg',
    backgroundFallbackImage: '/maps/hogsbyn.png',
    defaultTerrain: DEFAULT_DALS_LANGED_TERRAIN,
    clearCost: 300, 
    unlockMoney: 0, 
    unlockRating: 1.0, 
    description: 'Lugn insjöcamping vid Dalslands kanal med skog, kanoter och mysiga tält- och husbilsplatser.', 
    imageEmoji: '🌲', 
    isPlus: false,
    mapUrl: 'https://crazycamper.org'
  },
  { 
    id: 2, 
    name: 'Vätterns Strand', 
    location: 'Gränna', 
    cols: 16, 
    rows: 10, 
    backgroundImage: '/maps/vatten_strand.jpg',
    defaultTerrain: DEFAULT_VATTERN_TERRAIN,
    clearCost: 300, 
    unlockMoney: 15000, 
    unlockRating: 3.0, 
    description: 'Klassisk sommarcamping vid Vättern med utsikt mot Visingsö, polkagrisar och många barnfamiljer.', 
    imageEmoji: '☀️', 
    isPlus: false,
    mapUrl: 'https://crazycamper.org'
  },
  { 
    id: 3, 
    name: 'Norra Ölands Sandstrand', 
    location: 'Böda', 
    cols: 16, 
    rows: 10, 
    backgroundImage: '/maps/norra_oland.jpg',
    defaultTerrain: DEFAULT_NORRA_OLAND_TERRAIN,
    clearCost: 500, 
    unlockMoney: 35000, 
    unlockRating: 3.5, 
    description: 'Milslång sandstrand, tallskog och högt tryck på glasskiosk, elplatser och servicehus under högsommaren.', 
    imageEmoji: '🏖️', 
    isPlus: false,
    mapUrl: 'https://crazycamper.org'
  },
  { 
    id: 4, 
    name: 'Kosterhavet & Granitklipporna', 
    location: 'Strömstad', 
    cols: 16, 
    rows: 10, 
    backgroundImage: '/maps/kosterhavet.jpg',
    defaultTerrain: DEFAULT_KOSTERHAVET_TERRAIN,
    clearCost: 650, 
    unlockMoney: 65000, 
    unlockRating: 4.0, 
    description: 'Exklusiv västkustresort vid Kosterhavet med dyra markarbeten på granit, kräsna husbilsgäster och krav på Skaldjursrestaurang & VIP-platser.', 
    imageEmoji: '⚓', 
    isPlus: true,
    mapUrl: 'https://crazycamper.org'
  },
  { 
    id: 5, 
    name: 'Bottenvikens Riviera', 
    location: 'Piteå', 
    cols: 16, 
    rows: 10, 
    backgroundImage: '/maps/bottenviken.jpg',
    defaultTerrain: DEFAULT_BOTTENVIKEN_TERRAIN,
    clearCost: 800, 
    unlockMoney: 110000, 
    unlockRating: 4.3, 
    description: 'Sveriges nordligaste femstjärniga sommarresort med midnattssol, äventyrsgolf, Spa & utomhuspool och enorma gästflöden.', 
    imageEmoji: '☀️', 
    isPlus: true,
    mapUrl: 'https://crazycamper.org'
  },
  { 
    id: 6, 
    name: 'Bohus & Västerhavet', 
    location: 'Bohuslän', 
    cols: 16, 
    rows: 10, 
    backgroundImage: '/maps/bohus.jpg',
    defaultTerrain: DEFAULT_BOHUS_TERRAIN,
    clearCost: 900, 
    unlockMoney: 145000, 
    unlockRating: 4.5, 
    description: 'Solsäkra granitklippor, skärgårdsöar och exklusiva havsnära tomter mitt i Bohusläns vackraste kustband.', 
    imageEmoji: '🦞', 
    isPlus: true,
    mapUrl: 'https://crazycamper.org'
  },
  {
    id: 7,
    name: 'Gotlands Kalkstensvik',
    location: 'Tofta / Visby',
    cols: 16,
    rows: 10,
    backgroundImage: mapGotlandImg,
    defaultTerrain: DEFAULT_GOTLAND_TERRAIN,
    clearCost: 1000,
    unlockMoney: 185000,
    unlockRating: 4.6,
    description: 'Solsäker ö-camping vid Gotlands gyllene sandstrand och dramatiska kalkstensraukar med semesterfirare som älskar restaurang, glass och havsbad.',
    imageEmoji: '🐑',
    isPlus: true,
    mapUrl: 'https://crazycamper.org'
  },
  {
    id: 8,
    name: 'Höga Kusten & Skuleberget',
    location: 'Höga Kusten',
    cols: 16,
    rows: 10,
    backgroundImage: mapHogaKustenImg,
    defaultTerrain: DEFAULT_HOGA_KUSTEN_TERRAIN,
    clearCost: 1150,
    unlockMoney: 230000,
    unlockRating: 4.7,
    description: 'Dramatiska världsarvsberg som stupar rakt ner i havet – vandrare och husbilar söker bastuflotte, pubkvällar och utsikt över skärgårdsfjärden.',
    imageEmoji: '⛰️',
    isPlus: true,
    mapUrl: 'https://crazycamper.org'
  },
  {
    id: 9,
    name: 'Siljans Stränder & Dalabygden',
    location: 'Rättvik, Dalarna',
    cols: 16,
    rows: 10,
    backgroundImage: mapSiljanImg,
    defaultTerrain: DEFAULT_SILJAN_TERRAIN,
    clearCost: 1300,
    unlockMoney: 280000,
    unlockRating: 4.8,
    description: 'Svensk midsommaridyll vid sjön Siljan med björkdungar, lång brygga, folkmusik och hög efterfrågan på stugor, minigolf och VIP-platser.',
    imageEmoji: '🐴',
    isPlus: true,
    mapUrl: 'https://crazycamper.org'
  },
  {
    id: 10,
    name: 'Årefjällen & Lapplands Krona',
    location: 'Åre / Svenska Fjällen',
    cols: 16,
    rows: 10,
    backgroundImage: mapArefjallenImg,
    defaultTerrain: DEFAULT_AREFJALLEN_TERRAIN,
    clearCost: 1500,
    unlockMoney: 340000,
    unlockRating: 4.9,
    finalGoalMoney: 420000,
    finalGoalRating: 5.0,
    description: 'Finalbanan i svenska fjällvärlden med glittrande fjällsjö, snöklädda toppar och stenhårda krav på Spa, restaurang, pub och femstjärnig service.',
    imageEmoji: '🏔️',
    isPlus: true,
    mapUrl: 'https://crazycamper.org'
  },
];

// Dynamic starting capital adapted to target campsite & season prices:
// (3 × clear plot) + (2 × tent plot) + (1 × electric RV plot) + 1 500 kr buffer, rounded to nearest 100 kr
const calculateNextLevelStartingCapital = (
  site: CampsiteLevel,
  targetSeason: number,
  plusActive = false
): number => {
  const factor = Math.min(1.8, Math.pow(1.10, targetSeason - 1));
  const baseClear = site.id === 3 ? 500 : site.clearCost;
  const clearCostScaled = Math.round(baseClear * factor);
  const tentCostScaled = Math.round(400 * factor);
  const rvCostScaled = Math.round(900 * factor);
  const rawBase = 3 * clearCostScaled + 2 * tentCostScaled + 1 * rvCostScaled + 1500;
  const withPlus = plusActive ? rawBase * 1.15 : rawBase;
  return Math.round(withPlus / 100) * 100;
};

// Reserved bottom-right corner of the game map for the fixed "Klipp gräs" button (non-editable)
const MOW_BUTTON_ZONE_COLS = 4;
const MOW_BUTTON_ZONE_ROWS = 1;
const isMowButtonZoneCell = (plotId: number, cols: number, rows: number): boolean => {
  const row = Math.floor(plotId / cols);
  const col = plotId % cols;
  return row >= rows - MOW_BUTTON_ZONE_ROWS && col >= cols - MOW_BUTTON_ZONE_COLS;
};

const isCurrentCrazyCamperApp = (appId: string): boolean => {
  if (typeof window === 'undefined') return appId === 'campingchefen';
  const hostname = window.location.hostname.toLowerCase();

  const isCampsiteHost = hostname.startsWith('app.') || hostname.includes('campsite');
  const isHelgHost = hostname.startsWith('slumpa.') || hostname.includes('slumpa') || hostname.includes('helg');
  const isQuizHost = hostname.startsWith('quiz.') || hostname.includes('quiz');
  const isPackaHost = hostname.startsWith('packnsurvive.') || hostname.includes('packnsurvive') || hostname.includes('packa');
  const isCampingCheckHost = hostname.startsWith('campingcheck.') || hostname.includes('campingcheck');
  const isLastviktHost = hostname.startsWith('lastvikt.') || hostname.includes('lastvikt');
  const isKoketHost = hostname.startsWith('koket.') || hostname.includes('koket');
  const isDagbokHost = hostname.startsWith('dagbok.') || hostname.includes('dagbok');
  const isBatteriHost = hostname.startsWith('batteri.') || hostname.includes('batteri');
  const isHundHost = hostname.startsWith('hund.') || hostname.includes('hund');

  if (appId === 'campsite-swe') return isCampsiteHost;
  if (appId === 'helgresan') return isHelgHost;
  if (appId === 'quiz') return isQuizHost;
  if (appId === 'packa') return isPackaHost;
  if (appId === 'campingcheck') return isCampingCheckHost;
  if (appId === 'lastvikt') return isLastviktHost;
  if (appId === 'campingkoket') return isKoketHost;
  if (appId === 'resedagboken') return isDagbokHost;
  if (appId === 'batterikalkylator') return isBatteriHost;
  if (appId === 'hund') return isHundHost;
  if (appId === 'campingchefen') {
    return (
      hostname.startsWith('campingchefen.') ||
      hostname.includes('campingchefen') ||
      (!isCampsiteHost &&
        !isHelgHost &&
        !isQuizHost &&
        !isPackaHost &&
        !isCampingCheckHost &&
        !isLastviktHost &&
        !isKoketHost &&
        !isDagbokHost &&
        !isBatteriHost &&
        !isHundHost)
    );
  }
  return false;
};

type ProblemSceneKey =
  | 'power'
  | 'mud'
  | 'toilet'
  | 'mosquito'
  | 'dog'
  | 'flood'
  | 'wifi'
  | 'sewage'
  | 'grill'
  | 'pub_brawl'
  | 'moose'
  | 'wasp_nest'
  | 'food_critic'
  | 'karaoke_noise'
  | 'lost_drone'
  | 'water_pressure'
  | 'ice_cream_freezer'
  | 'berry_festival'
  | 'seagull_raid'
  | 'solar_storm';

interface GuestProblem {
  id: string;
  sceneKey: ProblemSceneKey;
  icon: string;
  title: string;
  description: string;
  isEveningEvent?: boolean;
  options: {
    text: string;
    cost: number;
    effectDescription: string;
    resolve: () => void;
  }[];
}

// Service house cleaning staircase per service house:
// 1 servicehus: Dag 1 = 50 kr, Dag 2 = 100 kr, Dag 3 = 200 kr, Dag 4 = 400 kr...
// 2 servicehus (×2): Dag 1 = 100 kr, Dag 2 = 200 kr, Dag 3 = 400 kr, Dag 4 = 800 kr...
const getServiceCleanCost = (dirtDays: number, serviceHouseCount = 1): number => {
  if (dirtDays <= 0 || serviceHouseCount <= 0) return 0;
  return 50 * Math.pow(2, Math.min(dirtDays - 1, 10)) * serviceHouseCount;
};

const getServiceDirtMeta = (dirtDays: number) => {
  if (dirtDays <= 0) {
    return {
      label: 'Skinande rent',
      emoji: '✨',
      barColor: 'bg-emerald-400',
      textClass: 'text-emerald-700',
      badgeBg: 'bg-purple-50/95 text-purple-900 border-purple-400',
      barPct: 0,
    };
  }
  if (dirtDays === 1) {
    return {
      label: 'Lite stökigt (Dag 1)',
      emoji: '🧹',
      barColor: 'bg-sky-400',
      textClass: 'text-sky-700',
      badgeBg: 'bg-purple-50/95 text-purple-900 border-purple-400',
      barPct: 30,
    };
  }
  if (dirtDays === 2) {
    return {
      label: 'Smutsigt (Dag 2)',
      emoji: '🪣',
      barColor: 'bg-amber-400',
      textClass: 'text-amber-700',
      badgeBg: 'bg-amber-100/95 text-amber-950 border-amber-500',
      barPct: 58,
    };
  }
  if (dirtDays === 3) {
    return {
      label: 'Riktigt ostädat (Dag 3)',
      emoji: '🪰',
      barColor: 'bg-orange-500',
      textClass: 'text-orange-700',
      badgeBg: 'bg-orange-100/95 text-orange-950 border-orange-500',
      barPct: 82,
    };
  }
  return {
    label: `Sanitär kris (Dag ${dirtDays})`,
    emoji: '🚨',
    barColor: 'bg-red-600',
    textClass: 'text-red-700',
    badgeBg: 'bg-red-100/95 text-red-950 border-red-600',
    barPct: 100,
  };
};

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

// Sound effects using Web Audio API
class SoundFX {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playCash() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.08);
    osc.frequency.setValueAtTime(783.99, now + 0.16);
    osc.frequency.setValueAtTime(1046.50, now + 0.24);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.5);
  }

  playBuild() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.2);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  playMow() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(300, now);
    filter.Q.setValueAtTime(3, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.4);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(now);
  }

  playAlert() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(554.37, now + 0.1);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.3);
  }
}

const soundFX = new SoundFX();

type CardinalDir = 'top' | 'bottom' | 'left' | 'right';

interface WaterBridgeSegment {
  from: CardinalDir;
  to: CardinalDir;
}

interface TerrainAutoTileCellMeta {
  shoreBridgeDir: CardinalDir | null;
  waterBridgeSegments: WaterBridgeSegment[];
  waterPierFromDir: CardinalDir | null;
  isIslandLand: boolean;
}

const computeTerrainAutoTileMeta = (
  terrainArr: TerrainType[],
  cols: number,
  rows: number
): TerrainAutoTileCellMeta[] => {
  const total = cols * rows;
  const result: TerrainAutoTileCellMeta[] = Array.from({ length: total }, () => ({
    shoreBridgeDir: null,
    waterBridgeSegments: [],
    waterPierFromDir: null,
    isIslandLand: false
  }));

  const isLand = (t: TerrainType | undefined) => t !== undefined && t !== 'water';
  const compIds = new Int32Array(total).fill(-1);
  const compCells: number[][] = [];

  for (let i = 0; i < total; i++) {
    if (!isLand(terrainArr[i]) || compIds[i] !== -1) continue;
    const compId = compCells.length;
    const cells: number[] = [];
    const queue: number[] = [i];
    compIds[i] = compId;

    for (let q = 0; q < queue.length; q++) {
      const cur = queue[q];
      cells.push(cur);
      const r = Math.floor(cur / cols);
      const c = cur % cols;
      const neighbors: number[] = [];
      if (r > 0) neighbors.push(cur - cols);
      if (r < rows - 1) neighbors.push(cur + cols);
      if (c > 0) neighbors.push(cur - 1);
      if (c < cols - 1) neighbors.push(cur + 1);
      for (const nb of neighbors) {
        if (isLand(terrainArr[nb]) && compIds[nb] === -1) {
          compIds[nb] = compId;
          queue.push(nb);
        }
      }
    }
    compCells.push(cells);
  }

  if (compCells.length <= 1) {
    return result;
  }

  let mainCompId = 0;
  for (let i = 1; i < compCells.length; i++) {
    if (compCells[i].length > compCells[mainCompId].length) {
      mainCompId = i;
    }
  }

  const dirBetween = (fromIdx: number, toIdx: number): CardinalDir => {
    const diff = toIdx - fromIdx;
    if (diff === -cols) return 'top';
    if (diff === cols) return 'bottom';
    if (diff === -1) return 'left';
    return 'right';
  };

  for (let cId = 0; cId < compCells.length; cId++) {
    if (cId === mainCompId) continue;
    const islandCells = compCells[cId];
    const hasGrassOrBeach = islandCells.some(
      idx => terrainArr[idx] === 'grass' || terrainArr[idx] === 'beach'
    );
    if (!hasGrassOrBeach) continue;

    for (const idx of islandCells) {
      result[idx].isIslandLand = true;
    }

    // BFS across water tiles from island shore to nearest non-island land tile
    const dist = new Int32Array(total).fill(-1);
    const parent = new Int32Array(total).fill(-1);
    const bfsQueue: number[] = [];

    for (const idx of islandCells) {
      dist[idx] = 0;
      bfsQueue.push(idx);
    }

    let hitLandIdx = -1;
    let lastWaterIdx = -1;

    for (let q = 0; q < bfsQueue.length; q++) {
      const cur = bfsQueue[q];
      if (dist[cur] >= 6) continue;
      const r = Math.floor(cur / cols);
      const c = cur % cols;
      const neighbors: number[] = [];
      if (r > 0) neighbors.push(cur - cols);
      if (r < rows - 1) neighbors.push(cur + cols);
      if (c > 0) neighbors.push(cur - 1);
      if (c < cols - 1) neighbors.push(cur + 1);

      for (const nb of neighbors) {
        if (terrainArr[nb] === 'water') {
          if (dist[nb] === -1) {
            dist[nb] = dist[cur] + 1;
            parent[nb] = cur;
            bfsQueue.push(nb);
          }
        } else if (compIds[nb] !== cId && dist[cur] >= 1) {
          hitLandIdx = nb;
          lastWaterIdx = cur;
          break;
        }
      }
      if (hitLandIdx !== -1) break;
    }

    if (hitLandIdx !== -1 && lastWaterIdx !== -1) {
      const path: number[] = [hitLandIdx];
      let walk = lastWaterIdx;
      while (walk !== -1) {
        path.push(walk);
        walk = parent[walk];
      }
      path.reverse(); // [islandShore, w1, ..., wK, hitLandIdx]

      if (path.length >= 3) {
        const islandShore = path[0];
        const firstWater = path[1];
        const lastWater = path[path.length - 2];
        const mainlandShore = path[path.length - 1];

        result[islandShore].shoreBridgeDir = dirBetween(islandShore, firstWater);
        result[mainlandShore].shoreBridgeDir = dirBetween(mainlandShore, lastWater);

        for (let p = 1; p < path.length - 1; p++) {
          const wIdx = path[p];
          const fromDir = dirBetween(wIdx, path[p - 1]);
          const toDir = dirBetween(wIdx, path[p + 1]);
          result[wIdx].waterBridgeSegments.push({ from: fromDir, to: toDir });
        }
      }
    } else {
      // Far offshore island: add a cozy wooden pier pointing toward the mainland center
      const mainCells = compCells[mainCompId];
      let mainSumR = 0;
      let mainSumC = 0;
      for (const mIdx of mainCells) {
        mainSumR += Math.floor(mIdx / cols);
        mainSumC += mIdx % cols;
      }
      const targetR = mainSumR / Math.max(1, mainCells.length);
      const targetC = mainSumC / Math.max(1, mainCells.length);

      let bestShore = -1;
      let bestWater = -1;
      let bestScore = Infinity;

      for (const idx of islandCells) {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const candidates: number[] = [];
        if (r > 0) candidates.push(idx - cols);
        if (r < rows - 1) candidates.push(idx + cols);
        if (c > 0) candidates.push(idx - 1);
        if (c < cols - 1) candidates.push(idx + 1);
        for (const w of candidates) {
          if (terrainArr[w] !== 'water') continue;
          const wr = Math.floor(w / cols);
          const wc = w % cols;
          const score = (wr - targetR) * (wr - targetR) + (wc - targetC) * (wc - targetC);
          if (score < bestScore) {
            bestScore = score;
            bestShore = idx;
            bestWater = w;
          }
        }
      }

      if (bestShore !== -1 && bestWater !== -1) {
        result[bestShore].shoreBridgeDir = dirBetween(bestShore, bestWater);
        result[bestWater].waterPierFromDir = dirBetween(bestWater, bestShore);
      }
    }
  }

  return result;
};

const BridgePlanksOverlay: React.FC<{
  shoreBridgeDir: CardinalDir | null;
  waterBridgeSegments: WaterBridgeSegment[];
  waterPierFromDir: CardinalDir | null;
}> = ({ shoreBridgeDir, waterBridgeSegments, waterPierFromDir }) => {
  if (!shoreBridgeDir && waterBridgeSegments.length === 0 && !waterPierFromDir) {
    return null;
  }

  const renderArm = (dir: CardinalDir, key: string, lengthPct = 56) => {
    const isVert = dir === 'top' || dir === 'bottom';
    const x = isVert ? 36 : dir === 'left' ? 0 : 100 - lengthPct;
    const y = !isVert ? 36 : dir === 'top' ? 0 : 100 - lengthPct;
    const w = isVert ? 28 : lengthPct;
    const h = isVert ? lengthPct : 28;
    const plankCount = Math.max(3, Math.round(lengthPct / 13));

    return (
      <g key={key}>
        {/* Shadow on water */}
        <rect x={x + 2} y={y + 3} width={w} height={h} rx={2} fill="rgba(15, 23, 42, 0.28)" />
        {/* Main weathered timber deck */}
        <rect x={x} y={y} width={w} height={h} rx={1.5} fill="#b57c4a" stroke="#5c3a21" strokeWidth="1.8" />
        {/* Side wooden rails */}
        {isVert ? (
          <>
            <line x1={x + 2.5} y1={y} x2={x + 2.5} y2={y + h} stroke="#7c4d2b" strokeWidth="2.2" />
            <line x1={x + w - 2.5} y1={y} x2={x + w - 2.5} y2={y + h} stroke="#7c4d2b" strokeWidth="2.2" />
          </>
        ) : (
          <>
            <line x1={x} y1={y + 2.5} x2={x + w} y2={y + 2.5} stroke="#7c4d2b" strokeWidth="2.2" />
            <line x1={x} y1={y + h - 2.5} x2={x + w} y2={y + h - 2.5} stroke="#7c4d2b" strokeWidth="2.2" />
          </>
        )}
        {/* Cross plank slats */}
        {Array.from({ length: plankCount }).map((_, idx) => {
          const offset = ((idx + 1) / (plankCount + 1)) * lengthPct;
          return isVert ? (
            <line
              key={idx}
              x1={x + 2}
              y1={y + offset}
              x2={x + w - 2}
              y2={y + offset}
              stroke="#6b4226"
              strokeWidth="1.4"
            />
          ) : (
            <line
              key={idx}
              x1={x + offset}
              y1={y + 2}
              x2={x + offset}
              y2={y + h - 2}
              stroke="#6b4226"
              strokeWidth="1.4"
            />
          );
        })}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none z-[2]"
      aria-hidden="true"
    >
      {shoreBridgeDir && renderArm(shoreBridgeDir, `shore-${shoreBridgeDir}`, 36)}
      {waterPierFromDir && (
        <>
          {renderArm(waterPierFromDir, `pier-${waterPierFromDir}`, 64)}
          {waterPierFromDir === 'left' && (
            <circle cx="64" cy="36" r="3.8" fill="#4a2c18" stroke="#d4a373" strokeWidth="1" />
          )}
          {waterPierFromDir === 'right' && (
            <circle cx="36" cy="36" r="3.8" fill="#4a2c18" stroke="#d4a373" strokeWidth="1" />
          )}
          {waterPierFromDir === 'top' && (
            <circle cx="36" cy="64" r="3.8" fill="#4a2c18" stroke="#d4a373" strokeWidth="1" />
          )}
          {waterPierFromDir === 'bottom' && (
            <circle cx="36" cy="36" r="3.8" fill="#4a2c18" stroke="#d4a373" strokeWidth="1" />
          )}
        </>
      )}
      {waterBridgeSegments.map((seg, idx) => (
        <g key={`seg-${idx}`}>
          {renderArm(seg.from, `from-${idx}`, 64)}
          {renderArm(seg.to, `to-${idx}`, 64)}
          {/* Center junction posts */}
          <circle cx="36" cy="36" r="3" fill="#4a2c18" />
          <circle cx="64" cy="64" r="3" fill="#4a2c18" />
        </g>
      ))}
    </svg>
  );
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const SUPPORTED_LANGUAGES: readonly Language[] = ['sv', 'en', 'de', 'nl', 'fr', 'it', 'es'];
const LANGUAGE_STORAGE_KEY = 'campingchefen_language';

function matchSupportedLanguage(raw?: string | null): Language | null {
  if (!raw) return null;
  const twoLetter = raw.trim().toLowerCase().slice(0, 2);
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(twoLetter) ? (twoLetter as Language) : null;
}

function extractUrlLanguageParam(): Language | null {
  if (typeof window === 'undefined') return null;

  const checkParams = (query: string): Language | null => {
    if (!query) return null;
    try {
      const params = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
      return (
        matchSupportedLanguage(params.get('lang')) ||
        matchSupportedLanguage(params.get('language'))
      );
    } catch {
      return null;
    }
  };

  // 1) Check window.location.search
  const fromSearch = checkParams(window.location.search);
  if (fromSearch) return fromSearch;

  // 2) Check window.location.hash (both #/path?lang=... and #lang=...)
  const rawHash = window.location.hash || '';
  if (rawHash) {
    const qIdx = rawHash.indexOf('?');
    if (qIdx !== -1) {
      const fromHashQuery = checkParams(rawHash.slice(qIdx));
      if (fromHashQuery) return fromHashQuery;
    }
    const fromHashDirect = checkParams(rawHash.startsWith('#') ? rawHash.slice(1) : rawHash);
    if (fromHashDirect) return fromHashDirect;
  }

  // 3) Check full window.location.href
  const rawHref = window.location.href || '';
  if (rawHref) {
    try {
      const parsed = new URL(rawHref);
      const fromHrefSearch =
        matchSupportedLanguage(parsed.searchParams.get('lang')) ||
        matchSupportedLanguage(parsed.searchParams.get('language'));
      if (fromHrefSearch) return fromHrefSearch;
    } catch {}
    const regexMatch = rawHref.match(/[?&#](?:lang|language)=([^&#]+)/i);
    if (regexMatch?.[1]) {
      const decoded = (() => {
        try {
          return decodeURIComponent(regexMatch[1]);
        } catch {
          return regexMatch[1];
        }
      })();
      const fromRegex = matchSupportedLanguage(decoded);
      if (fromRegex) return fromRegex;
    }
  }

  return null;
}

export function resolveInitialLanguage(): Language {
  // a) URL parameter ?lang= / ?language= (search, hash, href) ALWAYS wins and saves immediately
  const urlLang = extractUrlLanguageParam();
  if (urlLang) {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, urlLang);
    } catch {}
    return urlLang;
  }

  // b) Saved language in localStorage
  try {
    const saved = matchSupportedLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY));
    if (saved) return saved;
  } catch {}

  // c) User browser language (navigator.languages / navigator.language) matched against 7 supported languages
  if (typeof navigator !== 'undefined') {
    const candidates: string[] = [];
    if (Array.isArray(navigator.languages)) {
      candidates.push(...navigator.languages);
    }
    if (navigator.language) {
      candidates.push(navigator.language);
    }
    for (const candidate of candidates) {
      const matched = matchSupportedLanguage(candidate);
      if (matched) return matched;
    }
  }

  // d) English fallback for all other languages
  return 'en';
}

function withLangParam(rawUrl: string, lang: Language): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.set('lang', lang);
    return parsed.toString();
  } catch {
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}lang=${encodeURIComponent(lang)}`;
  }
}

export default function App() {
  // Synchronous language initialization directly in useState so ?lang= wins immediately on first render
  const [language, setLanguage] = useState<Language>(() => resolveInitialLanguage());
  const handleSelectLanguage = (code: Language) => {
    setLanguage(code);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
    } catch {}
  };
  const [isLangMenuOpen, setIsLangMenuOpen] = useState<boolean>(false);
  const t = useMemo(() => getTranslation(language), [language]);
  const currentLangOption = LANGUAGES.find(l => l.code === language) || LANGUAGES[0];
  const getTerrainLabel = (tt: TerrainType): string => {
    if (tt === 'grass') return t.grassLabel;
    if (tt === 'beach') return t.beachLabel;
    if (tt === 'water') return t.waterLabel;
    if (tt === 'road') return t.roadLabel;
    return t.forestLabel;
  };
  useEffect(() => {
    try {
      document.documentElement.lang = language;
    } catch {}
  }, [language]);

  // Game state
  const [day, setDay] = useState<number>(1);
  const [season, setSeason] = useState<number>(1);
  const [isPlusUnlocked, setIsPlusUnlocked] = useState<boolean>(false);
  const [plusCodeInput, setPlusCodeInput] = useState<string>('');
  const [plusCodeError, setPlusCodeError] = useState<string | null>(null);
  const [showPlusModal, setShowPlusModal] = useState<boolean>(false);
  const [showThankYouModal, setShowThankYouModal] = useState<boolean>(false);
  const [showEcosystemModal, setShowEcosystemModal] = useState<boolean>(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState<boolean>(false);
  const [showTermsModal, setShowTermsModal] = useState<boolean>(false);
  const ADMIN_EMAIL = 'jerker70@gmail.com';
  const [user, setUser] = useState<FirebaseAuthUser | null>(null);
  const [authInProgress, setAuthInProgress] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginInfo, setLoginInfo] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const isAdmin = Boolean(user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL);
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [plusUnlockedByGoogleGrant, setPlusUnlockedByGoogleGrant] = useState<boolean>(false);
  const [plusGrantCheckStatus, setPlusGrantCheckStatus] = useState<{ checking: boolean; error: string | null }>({ checking: false, error: null });
  const isPlusUnlockedRef = useRef<boolean>(false);
  isPlusUnlockedRef.current = isPlusUnlocked;
  const [plusGrants, setPlusGrants] = useState<PlusGrantRecord[]>([]);
  const [plusGrantsLoading, setPlusGrantsLoading] = useState<boolean>(false);
  const [adminGrantEmailInput, setAdminGrantEmailInput] = useState<string>('');
  const [adminGrantNoteInput, setAdminGrantNoteInput] = useState<string>('');
  const [adminGrantSaving, setAdminGrantSaving] = useState<boolean>(false);
  const [adminGrantFeedback, setAdminGrantFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [terrainEditorWarning, setTerrainEditorWarning] = useState<string | null>(null);
  const [hoveredTerrainPlotId, setHoveredTerrainPlotId] = useState<number | null>(null);
  const [isMowingAnimation, setIsMowingAnimation] = useState<boolean>(false);
  const [activeMowPlotId, setActiveMowPlotId] = useState<number | null>(null);
  const [animatingPlotId, setAnimatingPlotId] = useState<number | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);
  const [insufficientFundsWarning, setInsufficientFundsWarning] = useState<string | null>(null);
  const [problemWarning, setProblemWarning] = useState<string | null>(null);
  const [softLockDismissed, setSoftLockDismissed] = useState<boolean>(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [showInstallGuideModal, setShowInstallGuideModal] = useState<boolean>(false);

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  const isIOSDevice =
    /iphone|ipad|ipod/.test(ua) ||
    (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroidDevice = /android/.test(ua);
  const [isAndroidTwaSession] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const fromAndroidApp = typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
      if (fromAndroidApp) {
        sessionStorage.setItem('campingchefen_android_twa', 'true');
        return true;
      }
      return sessionStorage.getItem('campingchefen_android_twa') === 'true';
    } catch {
      return typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
    }
  });
  const isAndroidInstalledOrTwa =
    isAndroidTwaSession ||
    (isAndroidDevice &&
      (isAppInstalled ||
        (typeof window !== 'undefined' &&
          (window.matchMedia('(display-mode: fullscreen)').matches ||
            window.matchMedia('(display-mode: minimal-ui)').matches))));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const syncStandalone = () => {
      const standalone =
        mediaQuery.matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      setIsAppInstalled(standalone);
    };
    syncStandalone();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setDeferredInstallPrompt(null);
      setShowInstallGuideModal(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery.addEventListener?.('change', syncStandalone);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener?.('change', syncStandalone);
    };
  }, []);

  const handleInstallAppClick = async () => {
    setIsMobileMenuOpen(false);
    if (deferredInstallPrompt) {
      try {
        await deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === 'accepted') {
          setIsAppInstalled(true);
        }
      } catch {
        setShowInstallGuideModal(true);
      } finally {
        setDeferredInstallPrompt(null);
      }
      return;
    }
    setShowInstallGuideModal(true);
  };
  const mapGridRef = useRef<HTMLDivElement | null>(null);
  const [popoverRect, setPopoverRect] = useState<{
    left: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
    boardLeft: number;
    boardTop: number;
    boardRight: number;
    boardBottom: number;
    boardWidth: number;
    boardHeight: number;
  } | null>(null);
  const getSiteGridStorageKey = (siteId: number) => `campingchefen_grid_${siteId}`;
  const [terrainBySite, setTerrainBySite] = useState<Record<number, TerrainType[]>>(() => {
    const initial: Record<number, TerrainType[]> = {};
    try {
      // Remove legacy shared global terrain key so edits can never leak across campsites
      localStorage.removeItem('campingchefen_terrain_by_site_v1');
      localStorage.removeItem('campingchefen_dals_langed_terrain_v1');
    } catch (e) {}
    CAMPSITES.forEach(site => {
      initial[site.id] = resolveCampsiteGrid(site).terrain;
      try {
        const savedSiteGrid = localStorage.getItem(getSiteGridStorageKey(site.id));
        if (savedSiteGrid) {
          const parsed = JSON.parse(savedSiteGrid);
          if (Array.isArray(parsed) && (parsed.length === site.cols * site.rows || (site.cols === 16 && parsed.length === 144))) {
            initial[site.id] = resolveCampsiteGrid(site, parsed).terrain;
          }
        }
      } catch (e) {}
    });
    return initial;
  });
  const [isTerrainEditMode, setIsTerrainEditMode] = useState<boolean>(false);
  const [activeTerrainBrush, setActiveTerrainBrush] = useState<TerrainType>('grass');
  const [isPaintingTerrain, setIsPaintingTerrain] = useState<boolean>(false);
  const [terrainCopied, setTerrainCopied] = useState<boolean>(false);

  // Starting capital with +15% Plus bonus if unlocked
  const baseStartingCapital = 5000;
  const initialCapital = isPlusUnlocked ? Math.round(baseStartingCapital * 1.15) : baseStartingCapital;

  const [money, setMoney] = useState<number>(initialCapital);
  const [rating, setRating] = useState<number>(1.5);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [currentCampsiteId, setCurrentCampsiteId] = useState<number>(1);
  
  const currentCampsite = CAMPSITES.find(c => c.id === currentCampsiteId) || CAMPSITES[0];
  const activeGrid = resolveCampsiteGrid(currentCampsite, terrainBySite[currentCampsite.id]);
  const activeTerrain = activeGrid.terrain;
  const activeHasWater = activeTerrain.includes('water');
  const terrainAutoTileMeta = useMemo(
    () => computeTerrainAutoTileMeta(activeTerrain, activeGrid.cols, activeGrid.rows),
    [activeTerrain, activeGrid.cols, activeGrid.rows]
  );

  // Difficulty scaling factors
  const revenueFactor = Math.max(0.55, Math.pow(0.92, season - 1));
  const costFactor = Math.min(1.8, Math.pow(1.10, season - 1));
  const unlockRequirementMultiplier = 1 + (season - 1) * 0.25;

  // Plots based on current campsite dimensions
  const [plots, setPlots] = useState<Plot[]>(() =>
    createInitialPlotsForCampsite(activeGrid.cols, activeGrid.rows, activeTerrain)
  );

  const [guests, setGuests] = useState<ActiveGuest[]>([]);
  const [reviewsList, setReviewsList] = useState<GuestReviewItem[]>([]);
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  
  const [selectedPlotId, setSelectedPlotId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'camping' | 'reception' | 'map' | 'marketing' | 'reviews' | 'stats' | 'achievements' | 'help'>('camping');
  const [isReceptionHubOpen, setIsReceptionHubOpen] = useState<boolean>(false);
  
  // Modals & daily chores
  const [serviceDirtDays, setServiceDirtDays] = useState<number>(0);
  const [serviceLostRating, setServiceLostRating] = useState<number>(0);
  const [serviceScandalPublished, setServiceScandalPublished] = useState<boolean>(false);
  const [daysWithoutDevelopment, setDaysWithoutDevelopment] = useState<number>(0);
  const [developedToday, setDevelopedToday] = useState<boolean>(false);
  const [stagnationArticlePublished, setStagnationArticlePublished] = useState<boolean>(false);
  const [daysWithoutMowing, setDaysWithoutMowing] = useState<number>(0);
  const [mowedToday, setMowedToday] = useState<boolean>(false);
  const [lawnCompanyRequired, setLawnCompanyRequired] = useState<boolean>(false);
  const [unpaidLawnInvoice, setUnpaidLawnInvoice] = useState<number>(0);
  const [consecutiveEmptyDays, setConsecutiveEmptyDays] = useState<number>(1);
  const [lastCompetitorArticleDay, setLastCompetitorArticleDay] = useState<number>(0);
  const [seenCompetitorArticleIds, setSeenCompetitorArticleIds] = useState<string[]>([]);
  const [lastWorldEventDay, setLastWorldEventDay] = useState<number>(0);
  const [seenWorldEventIds, setSeenWorldEventIds] = useState<string[]>([]);
  const [praisedPlusTypesOnSite, setPraisedPlusTypesOnSite] = useState<string[]>([]);
  const [activeNewspaper, setActiveNewspaper] = useState<NewspaperArticle | null>(null);
  const [showServiceRequiredSign, setShowServiceRequiredSign] = useState<boolean>(false);
  const [isCleaningAnimation, setIsCleaningAnimation] = useState<boolean>(false);

  const LAWN_COMPANY_COST = 1000;
  const LAWN_INVOICE_TRIGGER_BALANCE = 1500;
  const lawnInvoiceDueThreshold = Math.max(LAWN_INVOICE_TRIGGER_BALANCE, unpaidLawnInvoice);
  const isLawnInvoiceDueNow = unpaidLawnInvoice > 0 && money >= lawnInvoiceDueThreshold;
  const [pendingNextDayAfterEvening, setPendingNextDayAfterEvening] = useState<{ pubClosedForEvening: boolean } | null>(null);
  const [currentProblem, setCurrentProblem] = useState<GuestProblem | null>(null);
  const lastProblemSceneRef = useRef<ProblemSceneKey | null>(null);
  const recentProblemScenesRef = useRef<ProblemSceneKey[]>([]);
  const [problemResultMsg, setProblemResultMsg] = useState<string | null>(null);
  const [overnightSummary, setOvernightSummary] = useState<{
    income: number;
    kioskBonus: number;
    newGuestsCount: number;
    departedCount: number;
    reviews: string[];
    morningEventTitle: string;
    morningEventDesc: string;
  } | null>(null);

  // Milestones & Victory
  const [milestones, setMilestones] = useState({
    m2: false,
    m3: false,
    m4: false,
    m5: false
  });
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);
  const [completedCampsiteIds, setCompletedCampsiteIds] = useState<number[]>([]);
  const [pendingNextCampsite, setPendingNextCampsite] = useState<CampsiteLevel | null>(null);
  const [goalPopupDismissedSiteId, setGoalPopupDismissedSiteId] = useState<number | null>(null);
  const [hasRestoredSave, setHasRestoredSave] = useState<boolean>(false);
  const [lastProblemDay, setLastProblemDay] = useState<number>(-99);

  // Event log feed
  const [eventLog, setEventLog] = useState<{ id: string; text: string; time: string; type: 'info' | 'success' | 'warning' }[]>([
    { id: '1', text: `Välkommen till Campingchefen (Säsong ${season})! Du driver nu ${currentCampsite.name}.`, time: 'Dag 1', type: 'info' }
  ]);

  const [achievements, setAchievements] = useState<Achievement[]>([
    { id: 'first_clear', title: 'Första spadtaget', description: 'Röj din första igenvuxna ruta.', icon: '🌱', unlocked: false },
    { id: 'first_build', title: 'Campare välkommen', description: 'Bygg din första tält- eller ställplats.', icon: '⛺', unlocked: false },
    { id: 'service_ready', title: 'Modern bekvämlighet', description: 'Bygg ett servicehus för gästernas trevnad.', icon: '🚿', unlocked: false },
    { id: 'rating_3', title: 'Populärt ställe', description: 'Uppnå 3.0 ⭐ i campingbetyg.', icon: '⭐', unlocked: false },
    { id: 'rating_5', title: 'Sveriges Pärla', description: 'Uppnå maximala 5.0 ⭐ i campingbetyg.', icon: '🏆', unlocked: false },
    { id: 'rich_chef', title: 'Campingmiljonär', description: 'Samla ihop 1 000 000 kr i kassan.', icon: '💰', unlocked: false },
    { id: 'season_master', title: 'Säsongsstjärna', description: 'Nå Säsong 2 eller högre i Prestige-läget.', icon: '🔄', unlocked: false },
    { id: 'expansion', title: 'Ny Horizont', description: 'Flytta till en ny större campingplats i Sverige.', icon: '🗺️', unlocked: false }
  ]);

  const [stats, setStats] = useState({
    totalEarned: 0,
    guestsHosted: 0,
    plotsCleared: 0,
    timesMowed: 0,
    problemsSolved: 0,
    campsitesUnlocked: 1
  });

  // Load from localStorage on mount & handle Stripe payment return (?pro=success)
  useEffect(() => {
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const isProSuccess = urlParams?.get('pro') === 'success';

    let initialPlus = localStorage.getItem('campingchefen_plus_unlocked') === 'true';

    const saved = localStorage.getItem('campingchefen_save_v6');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        setDay(data.day ?? 1);
        setMoney(Math.max(0, data.money ?? 5000));
        setRating(data.rating ?? 1.5);
        setSeason(data.season ?? 1);
        const loadedSiteId = data.currentCampsiteId ?? 1;
        setCurrentCampsiteId(loadedSiteId);
        if (data.isPlusUnlocked) initialPlus = true;
        if (data.plots) {
          const loadedSite = CAMPSITES.find(c => c.id === loadedSiteId) || CAMPSITES[0];
          const resolved = resolveCampsiteGrid(loadedSite, terrainBySite[loadedSite.id]);
          if (data.plots.length !== resolved.total) {
            setPlots(createInitialPlotsForCampsite(resolved.cols, resolved.rows, resolved.terrain));
          } else {
            setPlots(data.plots);
          }
        }
        if (data.guests) setGuests(data.guests);
        if (data.reviewsList) setReviewsList(data.reviewsList);
        if (data.campaigns) setCampaigns(data.campaigns);
        const validSiteIds = new Set(CAMPSITES.map(c => c.id));
        const restoredCompleted: number[] = Array.isArray(data.completedCampsiteIds)
          ? Array.from(
              new Set<number>(
                data.completedCampsiteIds.filter(
                  (id: unknown): id is number => typeof id === 'number' && validSiteIds.has(id)
                )
              )
            ).sort((a, b) => a - b)
          : Array.from({ length: Math.max(0, loadedSiteId - 1) }, (_, idx) => idx + 1);
        setCompletedCampsiteIds(restoredCompleted);
        const restoredAllDone = CAMPSITES.every(site => restoredCompleted.includes(site.id));
        if (data.milestones) {
          setMilestones({
            ...data.milestones,
            // Never allow season completion flag from earlier saves unless ALL 10 levels were completed
            m5: Boolean(data.milestones.m5) && restoredAllDone
          });
        }
        if (data.achievements) setAchievements(data.achievements);
        if (data.stats) setStats(data.stats);
        if (data.eventLog) setEventLog(data.eventLog);
        if (typeof data.lastProblemDay === 'number') setLastProblemDay(data.lastProblemDay);
        if (typeof data.serviceDirtDays === 'number') setServiceDirtDays(Math.max(0, data.serviceDirtDays));
        if (typeof data.serviceLostRating === 'number') setServiceLostRating(Math.max(0, data.serviceLostRating));
        if (typeof data.serviceScandalPublished === 'boolean') setServiceScandalPublished(data.serviceScandalPublished);
        if (typeof data.daysWithoutDevelopment === 'number') setDaysWithoutDevelopment(Math.max(0, data.daysWithoutDevelopment));
        if (typeof data.developedToday === 'boolean') setDevelopedToday(data.developedToday);
        if (typeof data.stagnationArticlePublished === 'boolean') setStagnationArticlePublished(data.stagnationArticlePublished);
        if (typeof data.daysWithoutMowing === 'number') setDaysWithoutMowing(Math.max(0, data.daysWithoutMowing));
        if (typeof data.mowedToday === 'boolean') setMowedToday(data.mowedToday);
        if (typeof data.lawnCompanyRequired === 'boolean') setLawnCompanyRequired(data.lawnCompanyRequired);
        if (typeof data.unpaidLawnInvoice === 'number') setUnpaidLawnInvoice(Math.max(0, data.unpaidLawnInvoice));
        if (Array.isArray(data.praisedPlusTypesOnSite)) {
          setPraisedPlusTypesOnSite(data.praisedPlusTypesOnSite.filter((x: unknown): x is string => typeof x === 'string'));
        }
        if (typeof data.consecutiveEmptyDays === 'number') {
          setConsecutiveEmptyDays(Math.max(0, data.consecutiveEmptyDays));
        } else if (Array.isArray(data.guests)) {
          setConsecutiveEmptyDays(data.guests.length > 0 ? 0 : 1);
        }
        if (typeof data.lastCompetitorArticleDay === 'number') {
          setLastCompetitorArticleDay(Math.max(0, data.lastCompetitorArticleDay));
        }
        if (Array.isArray(data.seenCompetitorArticleIds)) {
          setSeenCompetitorArticleIds(data.seenCompetitorArticleIds.filter((x: unknown): x is string => typeof x === 'string'));
        }
        if (typeof data.lastWorldEventDay === 'number') {
          setLastWorldEventDay(Math.max(0, data.lastWorldEventDay));
        }
        if (Array.isArray(data.seenWorldEventIds)) {
          setSeenWorldEventIds(data.seenWorldEventIds.filter((x: unknown): x is string => typeof x === 'string'));
        }
        if (Array.isArray(data.recentProblemScenes)) {
          recentProblemScenesRef.current = data.recentProblemScenes.filter((x: unknown): x is ProblemSceneKey => typeof x === 'string');
        }
        if (typeof data.goalPopupDismissedSiteId === 'number' || data.goalPopupDismissedSiteId === null) {
          setGoalPopupDismissedSiteId(data.goalPopupDismissedSiteId ?? null);
        }
      } catch (e) {
        console.error('Failed to load save', e);
      }
    }
    setHasRestoredSave(true);

    // Handle return from Stripe checkout (?pro=success)
    if (isProSuccess) {
      initialPlus = true;
      setIsPlusUnlocked(true);
      setShowThankYouModal(true);
      setShowPlusModal(false);
      localStorage.setItem('campingchefen_plus_unlocked', 'true');

      // Update save in localStorage immediately
      try {
        const existingSave = localStorage.getItem('campingchefen_save_v6');
        const parsed = existingSave ? JSON.parse(existingSave) : {};
        parsed.isPlusUnlocked = true;
        if ((parsed.day ?? 1) === 1 && (parsed.money ?? 5000) < 10000) {
          parsed.money = Math.round((parsed.money ?? 5000) * 1.15);
          setMoney(parsed.money);
        }
        localStorage.setItem('campingchefen_save_v6', JSON.stringify(parsed));
      } catch (e) {}

      addLog('👑 Campingchefen Plus har aktiverats! Tack för ditt köp på Stripe.', 'success');
      soundFX.playCash();

      // Clean ?pro=success from URL without page reload
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('pro');
        const cleanSearch = url.searchParams.toString();
        const cleanUrl = url.pathname + (cleanSearch ? `?${cleanSearch}` : '') + url.hash;
        window.history.replaceState({}, document.title, cleanUrl);
      } catch (e) {}
    } else {
      setIsPlusUnlocked(initialPlus);
    }
  }, []);

  // Listen to real Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser || !firebaseUser.emailVerified || firebaseUser.email?.toLowerCase() !== ADMIN_EMAIL) {
        setShowAdminModal(false);
      }
      if (!firebaseUser) {
        setPlusUnlockedByGoogleGrant(false);
        setPlusGrantCheckStatus({ checking: false, error: null });
      }
    });
    return () => unsubscribe();
  }, []);

  // Live real-time listeners on signed-in user's Firestore Plus access & default DB profile sync:
  // 1) Sync users/{uid} in (default) DB of campsite-swe (for both Google and Email/Password users)
  // 2) users/{uid}.isAllAccessPlus === true || users/{uid}.isPlus === true via onSnapshot
  // 3) plusGrants/{sha256(email)}.active === true (verified admin email grants)
  useEffect(() => {
    if (!user || !user.uid) {
      setPlusUnlockedByGoogleGrant(false);
      setPlusGrantCheckStatus({ checking: false, error: null });
      return;
    }

    const signedUid = user.uid;
    const signedEmail = user.email;
    let hasUserDocPlus = false;
    let hasEmailGrantPlus = false;

    syncUserInDefaultDb(user).catch(syncErr => {
      console.warn('Could not sync user profile in default DB:', syncErr);
    });

    const applyCombinedPlusState = () => {
      const hasAnyCloudPlus = hasUserDocPlus || hasEmailGrantPlus;
      setPlusGrantCheckStatus({ checking: false, error: null });
      if (hasAnyCloudPlus) {
        const wasUnlocked = isPlusUnlockedRef.current;
        setIsPlusUnlocked(true);
        setPlusUnlockedByGoogleGrant(true);
        localStorage.setItem('campingchefen_plus_unlocked', 'true');
        if (!wasUnlocked) {
          addLog(
            `👑 Campingchefen Plus aktiverades automatiskt via kontot (${signedEmail || signedUid})!`,
            'success'
          );
          soundFX.playCash();
        }
      } else {
        setPlusUnlockedByGoogleGrant(false);
      }
    };

    const handleListenerError = () => {
      if (!hasUserDocPlus && !hasEmailGrantPlus) {
        setPlusGrantCheckStatus({
          checking: false,
          error: t.checkPlusError
        });
      }
    };

    setPlusGrantCheckStatus({ checking: true, error: null });

    const unsubUserDoc = subscribeUserFirestorePlus(
      signedUid,
      (active) => {
        hasUserDocPlus = active;
        applyCombinedPlusState();
      },
      handleListenerError
    );

    const unsubEmailGrant =
      user.emailVerified && signedEmail
        ? subscribeOwnPlusGrant(
            signedEmail,
            (active) => {
              hasEmailGrantPlus = active;
              applyCombinedPlusState();
            },
            handleListenerError
          )
        : () => {};

    return () => {
      unsubUserDoc();
      unsubEmailGrant();
    };
  }, [user?.uid, user?.email, user?.emailVerified]);

  // Admin-only live subscription to manual Plus grants in Firestore when Admin modal is open
  useEffect(() => {
    if (!isAdmin || !showAdminModal) {
      return;
    }
    setPlusGrantsLoading(true);
    setAdminGrantFeedback(null);
    const unsubscribe = subscribePlusGrants(
      (grants) => {
        setPlusGrants(grants);
        setPlusGrantsLoading(false);
      },
      () => {
        setPlusGrantsLoading(false);
        setAdminGrantFeedback({
          type: 'error',
          text: 'Kunde inte läsa listan med Plus-användare från Firestore just nu.'
        });
      }
    );
    return () => unsubscribe();
  }, [isAdmin, showAdminModal]);

  // Save to localStorage on change
  useEffect(() => {
    const data = {
      day,
      money,
      rating,
      season,
      currentCampsiteId,
      completedCampsiteIds,
      isPlusUnlocked,
      plots,
      guests,
      reviewsList,
      campaigns,
      milestones,
      achievements,
      stats,
      eventLog,
      lastProblemDay,
      serviceDirtDays,
      serviceLostRating,
      serviceScandalPublished,
      daysWithoutDevelopment,
      developedToday,
      stagnationArticlePublished,
      daysWithoutMowing,
      mowedToday,
      lawnCompanyRequired,
      unpaidLawnInvoice,
      praisedPlusTypesOnSite,
      consecutiveEmptyDays,
      lastCompetitorArticleDay,
      seenCompetitorArticleIds,
      lastWorldEventDay,
      seenWorldEventIds,
      recentProblemScenes: recentProblemScenesRef.current,
      goalPopupDismissedSiteId
    };
    localStorage.setItem('campingchefen_save_v6', JSON.stringify(data));
    if (isPlusUnlocked) {
      localStorage.setItem('campingchefen_plus_unlocked', 'true');
    }
  }, [
    day,
    money,
    rating,
    season,
    currentCampsiteId,
    completedCampsiteIds,
    isPlusUnlocked,
    plots,
    guests,
    reviewsList,
    campaigns,
    milestones,
    achievements,
    stats,
    eventLog,
    lastProblemDay,
    serviceDirtDays,
    serviceLostRating,
    serviceScandalPublished,
    daysWithoutDevelopment,
    developedToday,
    stagnationArticlePublished,
    daysWithoutMowing,
    mowedToday,
    lawnCompanyRequired,
    unpaidLawnInvoice,
    praisedPlusTypesOnSite,
    consecutiveEmptyDays,
    lastCompetitorArticleDay,
    seenCompetitorArticleIds,
    lastWorldEventDay,
    seenWorldEventIds,
    goalPopupDismissedSiteId
  ]);

  // Keep refs synced for synchronous drag-painting checks
  const moneyRef = useRef<number>(money);
  moneyRef.current = money;
  const activeTerrainRef = useRef<TerrainType[]>(activeTerrain);
  activeTerrainRef.current = activeTerrain;
  const plotsRef = useRef<Plot[]>(plots);
  plotsRef.current = plots;

  const notifyInsufficientFunds = (
    requiredPrice: number,
    context: 'terrain' | 'problem' | 'general' = 'general'
  ) => {
    const msg = `💸 Du har inte råd med detta! Du behöver ${requiredPrice.toLocaleString()} kr i kassan.`;
    soundFX.playAlert();
    setInsufficientFundsWarning(msg);
    if (context === 'terrain') {
      setTerrainEditorWarning(msg);
    }
    if (context === 'problem') {
      setProblemWarning(msg);
    }
  };

  useEffect(() => {
    if (!insufficientFundsWarning) return;
    const timer = window.setTimeout(() => setInsufficientFundsWarning(null), 5000);
    return () => window.clearTimeout(timer);
  }, [insufficientFundsWarning]);

  useEffect(() => {
    const rentableCount = plots.filter(p => p.type === 'tent' || p.type === 'rv' || p.type === 'vip').length;
    if (money >= 500 || rentableCount > 0) {
      setSoftLockDismissed(false);
    }
  }, [money, plots]);

  // Stop dragging terrain brush on pointer up
  useEffect(() => {
    if (!isPaintingTerrain) return;
    const stopPainting = () => setIsPaintingTerrain(false);
    window.addEventListener('mouseup', stopPainting);
    window.addEventListener('touchend', stopPainting);
    return () => {
      window.removeEventListener('mouseup', stopPainting);
      window.removeEventListener('touchend', stopPainting);
    };
  }, [isPaintingTerrain]);

  const getTerrainChangeCost = (from: TerrainType, to: TerrainType): number => {
    if (from === to) return 0;
    if (to === 'forest') return 400; // Plantera / Återställ Skog: 400 kr
    if (from === 'road' && to === 'grass') return 800; // Väg -> Gräs: 800 kr
    if (from === 'grass' && to === 'road') return 600; // Gräs -> Väg: 600 kr
    if (from === 'water' && to === 'grass') return 2500; // Vatten -> Gräs (bygga ö): 2 500 kr
    if (from === 'grass' && to === 'water') return 1500; // Gräs -> Vatten / Damm: 1 500 kr
    if (from === 'water' && to === 'beach') return 2000;
    if (from === 'water' && to === 'road') return 2800;
    if (to === 'water') return 1500;
    if (to === 'road') return 600;
    if (from === 'forest' && to === 'grass') return 400;
    if (to === 'beach') return 700;
    return 500;
  };

  const paintTerrainCell = (plotId: number) => {
    if (isMowButtonZoneCell(plotId, activeGrid.cols, activeGrid.rows)) return;
    const siteId = currentCampsite.id;
    const currentArr = activeTerrainRef.current;
    const fromTerrain: TerrainType = currentArr[plotId] ?? 'grass';
    const toTerrain: TerrainType = activeTerrainBrush;

    if (fromTerrain === toTerrain) return;

    const targetPlot = plotsRef.current.find(p => p.id === plotId);
    if (targetPlot && targetPlot.type !== 'overgrown' && targetPlot.type !== 'cleared') {
      setIsPaintingTerrain(false);
      soundFX.playAlert();
      setTerrainEditorWarning('⚠️ Riv byggnaden på rutan innan du formar om terrängen.');
      return;
    }

    const cost = getTerrainChangeCost(fromTerrain, toTerrain);
    if (moneyRef.current < cost) {
      setIsPaintingTerrain(false);
      notifyInsufficientFunds(cost, 'terrain');
      return;
    }

    setTerrainEditorWarning(null);
    setInsufficientFundsWarning(null);
    moneyRef.current = Math.max(0, moneyRef.current - cost);
    setMoney(m => Math.max(0, m - cost));

    const nextTerrainArr = [...currentArr];
    nextTerrainArr[plotId] = toTerrain;
    activeTerrainRef.current = nextTerrainArr;

    setTerrainBySite(prev => ({
      ...prev,
      [siteId]: nextTerrainArr
    }));
    try {
      localStorage.setItem(getSiteGridStorageKey(siteId), JSON.stringify(nextTerrainArr));
    } catch (e) {}

    setPlots(prev =>
      prev.map(p => {
        if (p.id !== plotId) return p;
        return {
          ...p,
          type: 'cleared',
          grassLevel: toTerrain === 'grass' ? 15 : 0
        };
      })
    );

    soundFX.playBuild();
    const actionLabel =
      fromTerrain === 'water' && toTerrain === 'grass'
        ? 'Byggde grön ö i vattnet'
        : toTerrain === 'forest'
        ? 'Planterade skog'
        : `Ändrade ${TERRAIN_META[fromTerrain].label} → ${TERRAIN_META[toTerrain].label}`;
    addLog(`🎨 ${actionLabel} på ruta #${plotId + 1} (-${cost.toLocaleString()} kr).`, 'info');
  };

  const handleCopyTerrainArray = () => {
    if (!isAdmin) return;
    const { cols, rows, terrain } = activeGrid;
    const lines: string[] = [];
    for (let r = 0; r < rows; r++) {
      const slice = terrain.slice(r * cols, (r + 1) * cols).map(t => `'${t}'`).join(', ');
      lines.push(`  ${slice}`);
    }
    const constName = `DEFAULT_SITE_${currentCampsite.id}_TERRAIN`;
    const formatted = `const ${constName}: TerrainType[] = [\n${lines.join(',\n')}\n];`;
    navigator.clipboard?.writeText(formatted);
    setTerrainCopied(true);
    setTimeout(() => setTerrainCopied(false), 2500);
    addLog(`📋 Kopierade terräng-array för ${currentCampsite.location} (${cols}×${rows}).`, 'success');
  };

  // Activate Plus via code or purchase
  const handleActivatePlus = () => {
    const normalized = plusCodeInput.trim().toUpperCase();
    if (normalized === 'PACKAPRO1MAN' || normalized === 'CAMPINGPRO') {
      setIsPlusUnlocked(true);
      localStorage.setItem('campingchefen_plus_unlocked', 'true');
      if (day === 1 && money < 10000) {
        setMoney(m => Math.round(m * 1.15));
      }
      setPlusCodeError(null);
      setShowPlusModal(false);
      setShowThankYouModal(true);
      setPlusCodeInput('');
      addLog('👑 Campingchefen Plus har aktiverats med kampanjkod!', 'success');
      soundFX.playCash();
    } else {
      setPlusCodeError(t.plusCodeInvalidError);
      soundFX.playAlert();
    }
  };

  const handleSimulatePurchase = () => {
    if (!isAdmin) return;
    setIsPlusUnlocked(true);
    localStorage.setItem('campingchefen_plus_unlocked', 'true');
    if (day === 1 && money < 10000) {
      setMoney(m => Math.round(m * 1.15));
    }
    setShowPlusModal(false);
    setShowThankYouModal(true);
    addLog('👑 Tack för ditt köp av Campingchefen Plus! Alla förmåner är aktiverade.', 'success');
    soundFX.playCash();
  };

  const mapFirebaseAuthError = (err: unknown, isGoogleFlow = false): string => {
    const code = (err as { code?: string })?.code || '';
    switch (code) {
      case 'auth/invalid-email':
        return t.authErrInvalidEmail;
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return t.authErrWrongCreds;
      case 'auth/email-already-in-use':
        return t.authErrEmailInUse;
      case 'auth/weak-password':
        return t.authErrWeakPassword;
      case 'auth/too-many-requests':
        return t.authErrTooManyRequests;
      case 'auth/operation-not-allowed':
        return t.authErrEmailNotEnabled;
      case 'auth/popup-closed-by-user':
        return t.authErrPopupClosed;
      default:
        return isGoogleFlow ? t.authErrGoogleGeneric : t.authErrGeneric;
    }
  };

  const handlePostAuthSuccess = async (signedUser: FirebaseAuthUser) => {
    setShowLoginModal(false);
    setAuthPassword('');
    setLoginError(null);
    setLoginInfo(null);
    const signedEmail = signedUser.email;
    addLog(
      `✅ ${t.loggedInAs} ${signedUser.displayName || signedEmail || signedUser.uid}`,
      'success'
    );
    try {
      const syncedPlus = await syncUserInDefaultDb(signedUser).catch(() => false);
      const [hasUserDocPlus, hasEmailGrantPlus] = await Promise.all([
        syncedPlus ? Promise.resolve(true) : checkUserFirestorePlus(signedUser.uid).catch(() => false),
        signedEmail && signedUser.emailVerified
          ? checkUserPlusGrant(signedEmail).catch(() => false)
          : Promise.resolve(false)
      ]);
      if (hasUserDocPlus || hasEmailGrantPlus) {
        const wasUnlocked = isPlusUnlocked;
        setIsPlusUnlocked(true);
        setPlusUnlockedByGoogleGrant(true);
        localStorage.setItem('campingchefen_plus_unlocked', 'true');
        if (!wasUnlocked) {
          setShowThankYouModal(true);
          soundFX.playCash();
        }
        addLog(
          `👑 Campingchefen Plus aktiverades automatiskt (${signedEmail || signedUser.uid})!`,
          'success'
        );
      }
    } catch (grantErr) {
      console.error('Error checking Plus access after sign-in:', grantErr);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthInProgress(true);
    setLoginError(null);
    setLoginInfo(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await handlePostAuthSuccess(result.user);
    } catch (err: unknown) {
      console.error('Firebase Google Sign-In error:', err);
      setLoginError(mapFirebaseAuthError(err, true));
    } finally {
      setAuthInProgress(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginInfo(null);

    const trimmedEmail = authEmail.trim();
    if (!trimmedEmail) {
      setLoginError(t.authErrEnterEmail);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLoginError(t.authErrInvalidEmail);
      return;
    }
    if (!authPassword) {
      setLoginError(t.authErrEnterPassword);
      return;
    }
    if (authMode === 'signup' && authPassword.length < 6) {
      setLoginError(t.authErrWeakPassword);
      return;
    }

    setAuthInProgress(true);
    try {
      const result =
        authMode === 'signup'
          ? await createUserWithEmailAndPassword(auth, trimmedEmail, authPassword)
          : await signInWithEmailAndPassword(auth, trimmedEmail, authPassword);
      await handlePostAuthSuccess(result.user);
    } catch (err: unknown) {
      console.error('Firebase Email/Password Auth error:', err);
      setLoginError(mapFirebaseAuthError(err, false));
    } finally {
      setAuthInProgress(false);
    }
  };

  const handlePasswordReset = async () => {
    setLoginError(null);
    setLoginInfo(null);
    const trimmedEmail = authEmail.trim();
    if (!trimmedEmail) {
      setLoginError(t.authErrEnterEmail);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLoginError(t.authErrInvalidEmail);
      return;
    }

    setAuthInProgress(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setLoginInfo(t.passwordResetSent);
    } catch (err: unknown) {
      console.error('Firebase password reset error:', err);
      setLoginError(mapFirebaseAuthError(err, false));
    } finally {
      setAuthInProgress(false);
    }
  };

  const handleAdminGrantPlusEmail = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isAdmin) return;
    const normalized = normalizeGrantEmail(adminGrantEmailInput);
    if (!isValidGrantEmail(normalized)) {
      setAdminGrantFeedback({
        type: 'error',
        text: 'Ange en giltig e-postadress (t.ex. namn@gmail.com).'
      });
      soundFX.playAlert();
      return;
    }

    setAdminGrantSaving(true);
    setAdminGrantFeedback(null);
    try {
      const grantedEmail = await grantPlusToEmail(normalized, adminGrantNoteInput);
      setAdminGrantEmailInput('');
      setAdminGrantNoteInput('');
      setAdminGrantFeedback({
        type: 'success',
        text: `✅ ${grantedEmail} har nu full Plus-tillgång så fort personen loggar in med Google!`
      });
      addLog(`🛡️ [Admin] Lade till Plus-tillgång för ${grantedEmail}.`, 'success');
      soundFX.playCash();
    } catch (err: any) {
      setAdminGrantFeedback({
        type: 'error',
        text: err?.message?.startsWith('{')
          ? 'Behörighetsfel vid sparning till Firestore. Kontrollera att du är inloggad som admin.'
          : err?.message || 'Kunde inte spara användaren just nu.'
      });
      soundFX.playAlert();
    } finally {
      setAdminGrantSaving(false);
    }
  };

  const handleAdminTogglePlusGrant = async (grant: PlusGrantRecord) => {
    if (!isAdmin) return;
    setAdminGrantFeedback(null);
    try {
      await togglePlusGrantActive(grant.id, !grant.active);
      setAdminGrantFeedback({
        type: 'success',
        text: !grant.active
          ? `✅ Återaktiverade Plus-tillgång för ${grant.email}.`
          : `⏸️ Pausade Plus-tillgång för ${grant.email}.`
      });
      addLog(
        `🛡️ [Admin] ${!grant.active ? 'Aktiverade' : 'Pausade'} Plus-tillgång för ${grant.email}.`,
        'info'
      );
    } catch {
      setAdminGrantFeedback({
        type: 'error',
        text: `Kunde inte uppdatera status för ${grant.email}.`
      });
      soundFX.playAlert();
    }
  };

  const handleAdminRevokePlusGrant = async (grant: PlusGrantRecord) => {
    if (!isAdmin) return;
    if (!confirm(`Vill du ta bort Plus-tillgången för ${grant.email}?`)) return;
    setAdminGrantFeedback(null);
    try {
      await revokePlusGrant(grant.id);
      setAdminGrantFeedback({
        type: 'success',
        text: `🗑️ Tog bort Plus-tillgång för ${grant.email}.`
      });
      addLog(`🛡️ [Admin] Tog bort Plus-tillgång för ${grant.email}.`, 'warning');
    } catch {
      setAdminGrantFeedback({
        type: 'error',
        text: `Kunde inte ta bort ${grant.email}.`
      });
      soundFX.playAlert();
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setShowAdminModal(false);
      setPlusUnlockedByGoogleGrant(false);
      addLog('Du har loggat ut.', 'info');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // Restart current level cleanly (clean original terrain + starting capital)
  const handleRestartCurrentLevel = (skipConfirm = false) => {
    if (
      !skipConfirm &&
      !confirm(
        `Vill du starta om ${currentCampsite.name}? Banan återställs till sin rena originalkarta och ursprungliga startkassa.`
      )
    ) {
      return;
    }
    const cleanTerrain = resolveCampsiteGrid(currentCampsite).terrain;
    try {
      localStorage.removeItem(getSiteGridStorageKey(currentCampsite.id));
    } catch (e) {}

    activeTerrainRef.current = cleanTerrain;
    setTerrainBySite(prev => ({
      ...prev,
      [currentCampsite.id]: cleanTerrain
    }));
    setPlots(createInitialPlotsForCampsite(currentCampsite.cols, currentCampsite.rows, cleanTerrain));

    const resetCapital =
      currentCampsite.id === 1 && season === 1
        ? isPlusUnlocked
          ? Math.round(baseStartingCapital * 1.15)
          : baseStartingCapital
        : calculateNextLevelStartingCapital(currentCampsite, season, isPlusUnlocked);
    moneyRef.current = resetCapital;
    setMoney(resetCapital);
    setRating(1.5);
    if (currentCampsite.id === 1) {
      setDay(1);
    }
    setGuests([]);
    setCampaigns([]);
    setSelectedPlotId(null);
    setIsTerrainEditMode(false);
    setIsPaintingTerrain(false);
    setHoveredTerrainPlotId(null);
    setTerrainEditorWarning(null);
    setInsufficientFundsWarning(null);
    setProblemWarning(null);
    setCurrentProblem(null);
    setPendingNextDayAfterEvening(null);
    setServiceDirtDays(0);
    setServiceLostRating(0);
    setServiceScandalPublished(false);
    setDaysWithoutDevelopment(0);
    setDevelopedToday(false);
    setStagnationArticlePublished(false);
    setDaysWithoutMowing(0);
    setMowedToday(false);
    setLawnCompanyRequired(false);
    setUnpaidLawnInvoice(0);
    setPraisedPlusTypesOnSite([]);
    setLastWorldEventDay(0);
    setConsecutiveEmptyDays(1);
    setActiveNewspaper(null);
    setShowServiceRequiredSign(false);
    setLastProblemDay(-99);
    setSoftLockDismissed(false);
    setGoalPopupDismissedSiteId(null);
    setPendingNextCampsite(null);
    setActiveTab('camping');
    soundFX.playBuild();
    addLog(
      `🔄 Startade om ${currentCampsite.name} med ren karta och ${resetCapital.toLocaleString()} kr i startkassa.`,
      'info'
    );
  };

  // Restart career handler
  const handleRestartCareer = () => {
    if (confirm(t.restartCareerConfirm)) {
      try {
        localStorage.removeItem('campingchefen_save_v6');
        localStorage.removeItem('campingchefen_terrain_by_site_v1');
        localStorage.removeItem('campingchefen_dals_langed_terrain_v1');
        CAMPSITES.forEach(site => {
          localStorage.removeItem(getSiteGridStorageKey(site.id));
        });
      } catch (e) {}
      window.location.reload();
    }
  };

  const lastCampsite = CAMPSITES[CAMPSITES.length - 1];
  const finalLevelReqMoney = Math.round((lastCampsite.finalGoalMoney ?? 420000) * unlockRequirementMultiplier);
  const finalLevelReqRating = lastCampsite.finalGoalRating ?? 5.0;
  const isOnFinalCampsite = currentCampsiteId === lastCampsite.id;
  const meetsFinalLevelCriteria = isOnFinalCampsite && money >= finalLevelReqMoney && rating >= finalLevelReqRating;
  const allCampsitesCompletedInSeason = CAMPSITES.every(site => completedCampsiteIds.includes(site.id));
  const missingCampsitesInSeason = CAMPSITES.filter(site => !completedCampsiteIds.includes(site.id));

  // Start Next Season (strictly requires ALL levels played and every level's criteria fulfilled)
  const handleStartNextSeason = () => {
    if (!allCampsitesCompletedInSeason) {
      setInsufficientFundsWarning(
        `Du måste spela och klara alla ${CAMPSITES.length} campingbanor samt varje banas kriterier innan nästa säsong kan startas! (${completedCampsiteIds.length}/${CAMPSITES.length} klara)`
      );
      return;
    }

    const nextSeason = season + 1;
    const cleanTerrains: Record<number, TerrainType[]> = {};
    CAMPSITES.forEach(site => {
      cleanTerrains[site.id] = resolveCampsiteGrid(site).terrain;
      try {
        localStorage.removeItem(getSiteGridStorageKey(site.id));
      } catch (e) {}
    });

    const startingCampsite = CAMPSITES[0];
    const startTerrain = cleanTerrains[startingCampsite.id];
    activeTerrainRef.current = startTerrain;
    setTerrainBySite(cleanTerrains);
    setIsTerrainEditMode(false);
    setIsPaintingTerrain(false);
    setHoveredTerrainPlotId(null);
    setTerrainEditorWarning(null);

    setSeason(nextSeason);
    setDay(1);
    const startCap = calculateNextLevelStartingCapital(startingCampsite, nextSeason, isPlusUnlocked);
    moneyRef.current = startCap;
    setMoney(startCap);
    setRating(Math.min(5.0, parseFloat((1.5 + (nextSeason - 1) * 0.2).toFixed(1))));
    setCurrentCampsiteId(1);
    setCompletedCampsiteIds([]);
    setGuests([]);
    setCampaigns([]);
    setShowVictoryModal(false);
    setPendingNextDayAfterEvening(null);
    setServiceDirtDays(0);
    setServiceLostRating(0);
    setServiceScandalPublished(false);
    setDaysWithoutDevelopment(0);
    setDevelopedToday(false);
    setStagnationArticlePublished(false);
    setDaysWithoutMowing(0);
    setMowedToday(false);
    setLawnCompanyRequired(false);
    setUnpaidLawnInvoice(0);
    setPraisedPlusTypesOnSite([]);
    setConsecutiveEmptyDays(1);
    setLastCompetitorArticleDay(0);
    setSeenCompetitorArticleIds([]);
    setLastWorldEventDay(0);
    setSeenWorldEventIds([]);
    setActiveNewspaper(null);
    setShowServiceRequiredSign(false);
    setLastProblemDay(-99);
    setGoalPopupDismissedSiteId(null);
    setPendingNextCampsite(null);
    setMilestones({ m2: false, m3: false, m4: false, m5: false });

    setPlots(createInitialPlotsForCampsite(startingCampsite.cols, startingCampsite.rows, startTerrain));
    addLog(`🏆 Startade Säsong ${nextSeason} med ${startCap.toLocaleString()} kr i startkassa! Alla ${CAMPSITES.length} banor måste spelas och uppfyllas på nytt.`, 'success');
    soundFX.playCash();
  };

  // Check milestones, final-level completion, and achievements
  useEffect(() => {
    if (!milestones.m2 && rating >= 2.0) {
      setMilestones(m => ({ ...m, m2: true }));
      setMoney(mon => mon + 500);
      addLog('🏆 Milstolpe nådd: 2.0 ⭐ "Bygdens Hemliga Pärla"! +500 kr i kommunalt bidrag.', 'success');
      soundFX.playCash();
    }
    if (!milestones.m3 && rating >= 3.0) {
      setMilestones(m => ({ ...m, m3: true }));
      addLog('🏆 Milstolpe nådd: 3.0 ⭐ "Populär Sommarfavorit"! +20% prisökning på alla platser.', 'success');
      soundFX.playCash();
    }
    if (!milestones.m4 && rating >= 4.0) {
      setMilestones(m => ({ ...m, m4: true }));
      setMoney(mon => mon + 2000);
      addLog('🏆 Milstolpe nådd: 4.0 ⭐ "Sveriges Mysigaste Ställplats"! +2 000 kr i utmärkelsebonus.', 'success');
      soundFX.playCash();
    }

    // Mark final campsite (Bana 10) completed ONLY once its own criteria are strictly met
    if (meetsFinalLevelCriteria && !completedCampsiteIds.includes(lastCampsite.id)) {
      const updatedCompleted = [...completedCampsiteIds, lastCampsite.id].sort((a, b) => a - b);
      setCompletedCampsiteIds(updatedCompleted);
      const nowAllDone = CAMPSITES.every(site => updatedCompleted.includes(site.id));
      if (!nowAllDone) {
        const remainingCount = CAMPSITES.length - updatedCompleted.length;
        addLog(
          `✅ Finalbanan ${lastCampsite.name} uppfylld! Det återstår fortfarande ${remainingCount} bana(or) som måste spelas och klaras innan Säsong ${season} är helt avslutad.`,
          'info'
        );
      }
    }

    // Season completion triggers ONLY when ALL 10 levels have been played and fulfilled (never early!)
    if (!milestones.m5 && allCampsitesCompletedInSeason) {
      setMilestones(m => ({ ...m, m5: true }));
      setShowVictoryModal(true);
      addLog(`🏆 Alla ${CAMPSITES.length} campingbanor är avklarade och uppfyllda! Säsong ${season} är klar.`, 'success');
      soundFX.playCash();
    }

    setAchievements(prev => prev.map(ach => {
      if (ach.unlocked) return ach;
      let shouldUnlock = false;
      if (ach.id === 'first_clear' && stats.plotsCleared >= 1) shouldUnlock = true;
      if (ach.id === 'first_build' && plots.some(p => p.type !== 'overgrown' && p.type !== 'cleared')) shouldUnlock = true;
      if (ach.id === 'service_ready' && plots.some(p => p.type === 'service')) shouldUnlock = true;
      if (ach.id === 'rating_3' && rating >= 3.0) shouldUnlock = true;
      if (ach.id === 'rating_5' && rating >= 5.0) shouldUnlock = true;
      if (ach.id === 'rich_chef' && money >= 1000000) shouldUnlock = true;
      if (ach.id === 'season_master' && season >= 2) shouldUnlock = true;
      if (ach.id === 'expansion' && currentCampsiteId > 1) shouldUnlock = true;
      return shouldUnlock ? { ...ach, unlocked: true } : ach;
    }));
  }, [plots, rating, money, stats, milestones, currentCampsiteId, season, meetsFinalLevelCriteria, completedCampsiteIds, allCampsitesCompletedInSeason, lastCampsite.id, lastCampsite.name]);

  // Toggle sound
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundFX.enabled = next;
  };

  const addLog = (text: string, type: 'info' | 'success' | 'warning' = 'info') => {
    setEventLog(prev => [
      { id: Date.now().toString() + Math.random(), text, time: `Dag ${day}`, type },
      ...prev.slice(0, 25)
    ]);
  };

  const nextCampsite = CAMPSITES.find(c => c.id === currentCampsiteId + 1) ?? null;
  const nextCampsiteReqMoney = nextCampsite ? Math.round(nextCampsite.unlockMoney * unlockRequirementMultiplier) : 0;
  const canAdvanceToNextCampsite = Boolean(
    nextCampsite &&
    money >= nextCampsiteReqMoney &&
    rating >= nextCampsite.unlockRating &&
    !lawnCompanyRequired &&
    unpaidLawnInvoice === 0
  );

  // Automatically open centered celebration modal when current campsite's goal is reached
  useEffect(() => {
    if (
      hasRestoredSave &&
      nextCampsite &&
      canAdvanceToNextCampsite &&
      goalPopupDismissedSiteId !== currentCampsiteId &&
      !pendingNextCampsite &&
      !showVictoryModal
    ) {
      setPendingNextCampsite(nextCampsite);
      soundFX.playCash();
    }
  }, [
    hasRestoredSave,
    nextCampsite,
    canAdvanceToNextCampsite,
    goalPopupDismissedSiteId,
    currentCampsiteId,
    pendingNextCampsite,
    showVictoryModal
  ]);

  // Switch / Expand Campsite (Strict step-by-step progression: 1 -> 2 -> 3 -> ... -> 10)
  const handleSwitchCampsite = (targetId: number) => {
    const target = CAMPSITES.find(c => c.id === targetId);
    if (!target) return;

    const isMissingEarlierSite = target.id < currentCampsiteId && !completedCampsiteIds.includes(target.id);
    if (isMissingEarlierSite) {
      // Allow playing an earlier uncompleted level (e.g. after Admin jump) so all 10 levels can be fulfilled
      const freshGrid = resolveCampsiteGrid(target);
      try {
        localStorage.removeItem(getSiteGridStorageKey(target.id));
      } catch (e) {}
      activeTerrainRef.current = freshGrid.terrain;
      setTerrainBySite(prev => ({ ...prev, [target.id]: freshGrid.terrain }));
      const startCap = calculateNextLevelStartingCapital(target, season, isPlusUnlocked);
      moneyRef.current = startCap;
      setMoney(startCap);
      setRating(1.5);
      setCurrentCampsiteId(target.id);
      setGuests([]);
      setCampaigns([]);
      setPlots(createInitialPlotsForCampsite(freshGrid.cols, freshGrid.rows, freshGrid.terrain));
      setSelectedPlotId(null);
      setGoalPopupDismissedSiteId(null);
      setServiceDirtDays(0);
      setServiceLostRating(0);
      setServiceScandalPublished(false);
      setDaysWithoutDevelopment(0);
      setDevelopedToday(false);
      setStagnationArticlePublished(false);
      setDaysWithoutMowing(0);
      setMowedToday(false);
      setLawnCompanyRequired(false);
      setUnpaidLawnInvoice(0);
      setPraisedPlusTypesOnSite([]);
      setLastWorldEventDay(0);
      setConsecutiveEmptyDays(1);
      setActiveNewspaper(null);
      setShowServiceRequiredSign(false);
      setActiveTab('camping');
      addLog(`🗺️ Hoppade tillbaka till oavklarad bana ${target.id}: ${target.name}. Alla banors kriterier måste uppfyllas!`, 'info');
      return;
    }

    if (target.id !== currentCampsiteId + 1) {
      const prevSite = CAMPSITES.find(c => c.id === target.id - 1);
      setInsufficientFundsWarning(
        completedCampsiteIds.includes(target.id)
          ? 'Denna camping är redan avklarad under denna säsong!'
          : `🔒 Klara ${prevSite ? prevSite.name : 'föregående bana'} först för att låsa upp!`
      );
      return;
    }

    if (target.isPlus && !isPlusUnlocked) {
      setShowPlusModal(true);
      return;
    }

    if (lawnCompanyRequired || unpaidLawnInvoice > 0) {
      soundFX.playAlert();
      setInsufficientFundsWarning(
        lawnCompanyRequired
          ? 'Anlita först gräsklippningsfirman (1 000 kr) innan du går vidare till nästa camping!'
          : `Betala först din obetalda räkning på ${unpaidLawnInvoice.toLocaleString('sv-SE')} kr till gräsklippningsfirman!`
      );
      return;
    }

    const reqMoney = Math.round(target.unlockMoney * unlockRequirementMultiplier);
    if (money < reqMoney || rating < target.unlockRating) {
      setInsufficientFundsWarning(`Du uppfyller inte kraven för ${target.name}! Kräver ${reqMoney.toLocaleString()} kr och ${target.unlockRating} ⭐.`);
      return;
    }

    setPendingNextCampsite(target);
  };

  const confirmAdvanceToNextCampsite = () => {
    if (!pendingNextCampsite) return;
    const target = pendingNextCampsite;
    if (target.id !== currentCampsiteId + 1) return;
    if (target.isPlus && !isPlusUnlocked) {
      setPendingNextCampsite(null);
      setShowPlusModal(true);
      return;
    }

    if (lawnCompanyRequired || unpaidLawnInvoice > 0) {
      setPendingNextCampsite(null);
      soundFX.playAlert();
      setInsufficientFundsWarning(
        lawnCompanyRequired
          ? 'Anlita först gräsklippningsfirman (1 000 kr) innan du går vidare till nästa camping!'
          : `Betala först din obetalda räkning på ${unpaidLawnInvoice.toLocaleString('sv-SE')} kr till gräsklippningsfirman!`
      );
      return;
    }

    const reqMoney = Math.round(target.unlockMoney * unlockRequirementMultiplier);
    if (money < reqMoney || rating < target.unlockRating) {
      setPendingNextCampsite(null);
      setInsufficientFundsWarning(`Du uppfyller inte kraven för ${target.name}! Kräver ${reqMoney.toLocaleString()} kr och ${target.unlockRating} ⭐.`);
      return;
    }

    // Record the just-finished campsite as fulfilled in this season
    const finishedSiteId = currentCampsiteId;
    setCompletedCampsiteIds(prev => (prev.includes(finishedSiteId) ? prev : [...prev, finishedSiteId].sort((a, b) => a - b)));

    // Always initialize newly unlocked campsite from its own clean original map
    const freshGrid = resolveCampsiteGrid(target);
    try {
      localStorage.removeItem(getSiteGridStorageKey(target.id));
    } catch (e) {}

    activeTerrainRef.current = freshGrid.terrain;
    setTerrainBySite(prev => ({
      ...prev,
      [target.id]: freshGrid.terrain
    }));
    setIsTerrainEditMode(false);
    setIsPaintingTerrain(false);
    setHoveredTerrainPlotId(null);
    setTerrainEditorWarning(null);
    setOvernightSummary(null);
    setCurrentProblem(null);
    setPendingNextDayAfterEvening(null);
    setServiceDirtDays(0);
    setServiceLostRating(0);
    setServiceScandalPublished(false);
    setDaysWithoutDevelopment(0);
    setDevelopedToday(false);
    setStagnationArticlePublished(false);
    setDaysWithoutMowing(0);
    setMowedToday(false);
    setLawnCompanyRequired(false);
    setUnpaidLawnInvoice(0);
    setPraisedPlusTypesOnSite([]);
    setLastWorldEventDay(0);
    setConsecutiveEmptyDays(1);
    setActiveNewspaper(null);
    setShowServiceRequiredSign(false);
    setGoalPopupDismissedSiteId(null);

    const nextStartCap = calculateNextLevelStartingCapital(target, season, isPlusUnlocked);
    moneyRef.current = nextStartCap;
    setMoney(nextStartCap);
    setRating(1.5);
    setCurrentCampsiteId(target.id);
    setGuests([]);
    setCampaigns([]);
    setPlots(createInitialPlotsForCampsite(freshGrid.cols, freshGrid.rows, freshGrid.terrain));
    setSelectedPlotId(null);
    setStats(s => ({ ...s, campsitesUnlocked: Math.max(s.campsitesUnlocked, target.id) }));
    addLog(
      `🗺️ Klarade Bana ${finishedSiteId} och köpte ${target.name} (${target.location})! Ny start med ${nextStartCap.toLocaleString()} kr i startkassa och 1.5 ⭐.`,
      'success'
    );
    setPendingNextCampsite(null);
    setActiveTab('camping');
    soundFX.playCash();
  };

  const triggerPlotAnimation = (id: number) => {
    setAnimatingPlotId(id);
    setTimeout(() => {
      setAnimatingPlotId(null);
    }, 1200);
  };

  const markDevelopmentActivity = () => {
    setDevelopedToday(true);
    setDaysWithoutDevelopment(0);
    setStagnationArticlePublished(false);
  };

  const triggerLuxuryPressFeature = (facilityType: 'spa' | 'shellfish' | 'vip') => {
    if (praisedPlusTypesOnSite.includes(facilityType)) return;
    const bonusConfig =
      facilityType === 'spa'
        ? { bonusGuests: 5, bonusDays: 4, label: 'Lyxpress: Fjäll-Spa' }
        : facilityType === 'shellfish'
        ? { bonusGuests: 4, bonusDays: 3, label: 'Lyxpress: Skaldjursrestaurang' }
        : { bonusGuests: 3, bonusDays: 3, label: 'Lyxpress: VIP-satsning' };

    setPraisedPlusTypesOnSite(prev => (prev.includes(facilityType) ? prev : [...prev, facilityType]));
    setCampaigns(prev => [
      ...prev.filter(c => c.title !== bonusConfig.label),
      {
        id: `luxury_press_${facilityType}_${Date.now()}`,
        title: bonusConfig.label,
        cost: 0,
        durationDays: bonusConfig.bonusDays,
        daysRemaining: bonusConfig.bonusDays,
        description: `Tidningsartikel om ny lyxsatsning (+${bonusConfig.bonusGuests} extra gäster)`,
        bonusGuests: bonusConfig.bonusGuests
      }
    ]);

    const article = createLuxuryCampsiteArticle(
      currentCampsite.id,
      currentCampsite.name,
      day,
      facilityType,
      bonusConfig.bonusGuests,
      bonusConfig.bonusDays
    );
    setActiveNewspaper(article);
    soundFX.playCash();
    addLog(
      `📰 ${article.paperName}: "${article.headline}" (+${bonusConfig.bonusGuests} extra gäster under ${bonusConfig.bonusDays} dagar!)`,
      'success'
    );
  };

  const isBlockedByLawnObligation = (): boolean => {
    if (isLawnInvoiceDueNow) {
      soundFX.playAlert();
      setInsufficientFundsWarning(
        `Du har minst ${lawnInvoiceDueThreshold.toLocaleString('sv-SE')} kr på kontot — betala först räkningen på ${unpaidLawnInvoice.toLocaleString('sv-SE')} kr till gräsklippningsfirman!`
      );
      return true;
    }
    if (lawnCompanyRequired) {
      soundFX.playAlert();
      setInsufficientFundsWarning(
        `Gräset har vuxit igen — anlita gräsklippningsfirman (${LAWN_COMPANY_COST.toLocaleString('sv-SE')} kr) först!`
      );
      return true;
    }
    return false;
  };

  // Clear plot
  const handleClearPlot = (id: number) => {
    if (isBlockedByLawnObligation()) return;
    if (isMowButtonZoneCell(id, activeGrid.cols, activeGrid.rows)) return;
    const terrain = activeTerrain[id] ?? 'grass';
    if (terrain !== 'grass') {
      setInsufficientFundsWarning('Här finns ingen sly att röja — detta är inte gräsyta.');
      return;
    }
    // Level 3 Höga Kusten has slightly higher clearing cost (500 kr base)
    const baseClear = currentCampsite.id === 3 ? 500 : currentCampsite.clearCost;
    const cost = Math.round(baseClear * costFactor);
    if (money < cost) {
      notifyInsufficientFunds(cost);
      return;
    }
    setInsufficientFundsWarning(null);
    setMoney(m => Math.max(0, m - cost));
    triggerPlotAnimation(id);
    setPlots(plots.map(p => p.id === id ? { ...p, type: 'cleared', grassLevel: 20 } : p));
    setStats(s => ({ ...s, plotsCleared: s.plotsCleared + 1 }));
    markDevelopmentActivity();
    addLog(`Röjde sly och mark på ruta #${id + 1} (${currentCampsite.name}).`, 'success');
    soundFX.playBuild();
  };

  const BUILDING_LIMITS: Partial<Record<PlotType, number>> = {
    service: 2,
    kiosk: 2,
    restaurant: 1,
    pub: 1,
    golf: 1,
    sauna: 1,
    spa: 1,
    shellfish: 1,
    pier: 1,
    canoe: 1,
    beachvolley: 1
  };

  const getBuiltCount = (type: PlotType): number => plots.filter(p => p.type === type).length;
  const getOperationalServiceCount = (): number =>
    plots.filter(p => p.type === 'service' && (!p.condition || p.condition === 'ok')).length;
  const getCampingPlotCount = (): number =>
    plots.filter(p => p.type === 'tent' || p.type === 'rv' || p.type === 'vip').length;
  const getBuildingLimit = (type: PlotType): number | null => BUILDING_LIMITS[type] ?? null;

  // Build structure
  const handleBuild = (id: number, type: PlotType, baseCost: number) => {
    if (isBlockedByLawnObligation()) return;
    if (isMowButtonZoneCell(id, activeGrid.cols, activeGrid.rows)) return;
    const terrain = activeTerrain[id] ?? 'grass';
    const waterTypes: PlotType[] = ['pier', 'canoe', 'sauna'];
    const beachTypes: PlotType[] = ['beachvolley', 'golf', 'kiosk'];
    const grassTypes: PlotType[] = activeHasWater
      ? ['tent', 'rv', 'vip', 'service', 'kiosk', 'golf', 'restaurant', 'pub', 'shellfish', 'spa']
      : ['tent', 'rv', 'vip', 'service', 'kiosk', 'sauna', 'golf', 'restaurant', 'pub', 'shellfish', 'spa'];

    if (terrain === 'road' || terrain === 'forest') {
      soundFX.playAlert();
      setInsufficientFundsWarning('Går ej att bygga här — denna ruta är väg eller skogsmark.');
      return;
    }

    // Rule: Once 5 camping spots exist, a Service House MUST be built before building anything else
    if (getCampingPlotCount() >= 5 && getBuiltCount('service') === 0 && type !== 'service') {
      soundFX.playAlert();
      setSelectedPlotId(null);
      setShowServiceRequiredSign(true);
      return;
    }

    if (terrain === 'water' && !waterTypes.includes(type)) {
      soundFX.playAlert();
      setInsufficientFundsWarning('På vattenrutor får du endast bygga vattenobjekt (Brygga, Kanotuthyrning eller Bastuflotte).');
      return;
    }
    if (terrain === 'beach' && !beachTypes.includes(type)) {
      soundFX.playAlert();
      setInsufficientFundsWarning('På sandstranden får du endast bygga strandaktiviteter (Beachvolley, Äventyrsgolf eller Kiosk).');
      return;
    }
    if (terrain === 'grass' && !grassTypes.includes(type)) {
      soundFX.playAlert();
      setInsufficientFundsWarning('Denna byggnad kan inte placeras på gräsytan.');
      return;
    }

    const limit = getBuildingLimit(type);
    const currentCount = getBuiltCount(type);
    if (limit !== null && currentCount >= limit) {
      return;
    }

    // Check if Plus building
    const plusTypes: PlotType[] = ['shellfish', 'spa', 'vip'];
    if (plusTypes.includes(type) && !isPlusUnlocked) {
      setShowPlusModal(true);
      return;
    }

    const cost = Math.round(baseCost * costFactor);
    if (money < cost) {
      notifyInsufficientFunds(cost);
      return;
    }
    setInsufficientFundsWarning(null);
    setMoney(m => Math.max(0, m - cost));
    triggerPlotAnimation(id);
    setPlots(
      plots.map(p =>
        p.id === id
          ? {
              ...p,
              type,
              builtDay: day,
              condition: 'ok',
              damageNote: undefined,
              repairCost: undefined,
              clearDebrisCost: undefined
            }
          : p
      )
    );
    markDevelopmentActivity();
    soundFX.playBuild();
    setSelectedPlotId(null);

    const typeNames: Record<PlotType, string> = {
      overgrown: 'Igenvuxen',
      cleared: 'Röjd mark',
      tent: 'Enkel tältplats',
      rv: 'Ställplats med elstolpe',
      service: 'Servicehus / Toalett',
      kiosk: 'Glasskiosk',
      sauna: 'Vedeldad Bastuflotte',
      golf: 'Äventyrsgolfbana',
      restaurant: 'Campingrestaurang',
      pub: 'Campingpub (18+)',
      vip: 'VIP-ställplats',
      shellfish: 'Skaldjursrestaurang',
      spa: 'Fjäll-Spa',
      pier: 'Brygga',
      canoe: 'Kanotuthyrning',
      beachvolley: 'Beachvolleyplan'
    };

    addLog(`Byggde ${typeNames[type]} på ruta #${id + 1}.`, 'success');

    if (type === 'service') {
      setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
      if (currentCount === 0) {
        setServiceDirtDays(0);
        setServiceLostRating(0);
        setServiceScandalPublished(false);
      }
    }
    if (type === 'kiosk') setRating(r => Math.min(5.0, parseFloat((r + 0.15).toFixed(1))));
    if (type === 'sauna') setRating(r => Math.min(5.0, parseFloat((r + 0.4).toFixed(1))));
    if (type === 'golf') setRating(r => Math.min(5.0, parseFloat((r + 0.25).toFixed(1))));
    if (type === 'restaurant') setRating(r => Math.min(5.0, parseFloat((r + 0.5).toFixed(1))));
    if (type === 'pub') setRating(r => Math.min(5.0, parseFloat((r + 0.35).toFixed(1))));
    if (type === 'shellfish') setRating(r => Math.min(5.0, parseFloat((r + 0.5).toFixed(1))));
    if (type === 'spa') setRating(r => Math.min(5.0, parseFloat((r + 0.6).toFixed(1))));
    if (type === 'pier') setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
    if (type === 'canoe') setRating(r => Math.min(5.0, parseFloat((r + 0.25).toFixed(1))));
    if (type === 'beachvolley') setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
    if (type === 'spa' || type === 'shellfish' || type === 'vip') {
      triggerLuxuryPressFeature(type);
    }
  };

  // Demolish structure
  const handleDemolish = (id: number) => {
    if (!confirm('Vill du verkligen riva denna byggnad och återställa till röjd yta?')) return;
    const isNonGrass = (activeTerrain[id] ?? 'grass') !== 'grass';
    const nextPlots = plots.map(p =>
      p.id === id
        ? {
            ...p,
            type: 'cleared' as PlotType,
            grassLevel: isNonGrass ? 0 : 10,
            condition: 'ok' as const,
            damageNote: undefined,
            repairCost: undefined,
            clearDebrisCost: undefined
          }
        : p
    );
    setPlots(nextPlots);
    if (!nextPlots.some(p => p.type === 'service')) {
      setServiceDirtDays(0);
      setServiceLostRating(0);
      setServiceScandalPublished(false);
    }
    setGuests(prev => prev.filter(g => g.plotId !== id));
    soundFX.playBuild();
    setSelectedPlotId(null);
    addLog(`Rivit byggnad på ruta #${id + 1}.`, 'warning');
  };

  // Repair a damaged building/facility at a reasonable cost
  const handleRepairPlot = (id: number) => {
    if (isBlockedByLawnObligation()) return;
    const plot = plots.find(p => p.id === id);
    if (!plot || plot.condition !== 'damaged') return;

    const cost = plot.repairCost ?? Math.round(350 * costFactor);
    if (money < cost) {
      notifyInsufficientFunds(cost);
      return;
    }

    setInsufficientFundsWarning(null);
    moneyRef.current = Math.max(0, moneyRef.current - cost);
    setMoney(m => Math.max(0, m - cost));
    triggerPlotAnimation(id);
    setPlots(prev =>
      prev.map(p =>
        p.id === id
          ? {
              ...p,
              condition: 'ok',
              damageNote: undefined,
              repairCost: undefined,
              clearDebrisCost: undefined
            }
          : p
      )
    );
    markDevelopmentActivity();
    soundFX.playBuild();
    setSelectedPlotId(null);
    const label = BUILDING_TRANSLATIONS[plot.type]?.[language]?.name || BUILDING_TRANSLATIONS[plot.type].sv.name;
    addLog(`🔧 Lagade ${label.toLowerCase()} på plats #${id + 1} (${cost.toLocaleString('sv-SE')} kr) – nu i full drift igen!`, 'success');
  };

  // Clear a destroyed building/plot so the player can immediately build anything they want there
  const handleClearDestroyedPlot = (id: number) => {
    if (isBlockedByLawnObligation()) return;
    const plot = plots.find(p => p.id === id);
    if (!plot || plot.condition !== 'destroyed') return;

    const cost = plot.clearDebrisCost ?? Math.round(300 * costFactor);
    if (money < cost) {
      notifyInsufficientFunds(cost);
      return;
    }

    setInsufficientFundsWarning(null);
    moneyRef.current = Math.max(0, moneyRef.current - cost);
    setMoney(m => Math.max(0, m - cost));
    triggerPlotAnimation(id);
    const isNonGrass = (activeTerrain[id] ?? 'grass') !== 'grass';
    const nextPlots = plots.map(p =>
      p.id === id
        ? {
            ...p,
            type: 'cleared' as PlotType,
            grassLevel: isNonGrass ? 0 : 10,
            condition: 'ok' as const,
            damageNote: undefined,
            repairCost: undefined,
            clearDebrisCost: undefined
          }
        : p
    );
    setPlots(nextPlots);
    if (!nextPlots.some(p => p.type === 'service')) {
      setServiceDirtDays(0);
      setServiceLostRating(0);
      setServiceScandalPublished(false);
    }
    setGuests(prev => prev.filter(g => g.plotId !== id));
    markDevelopmentActivity();
    soundFX.playBuild();
    const label = BUILDING_TRANSLATIONS[plot.type]?.[language]?.name || BUILDING_TRANSLATIONS[plot.type].sv.name;
    addLog(`🧹 Rensade förstörd ${label.toLowerCase()} på plats #${id + 1} (${cost.toLocaleString('sv-SE')} kr). Du kan nu bygga valfritt på tomten!`, 'success');
  };

  // Upgrade existing plot/building
  const getUpgradeOption = (type: PlotType, terrain: TerrainType): { targetType: PlotType; label: string; baseCost: number; isPlus?: boolean } | null => {
    if (type === 'tent') return { targetType: 'rv', label: 'Ställplats med el', baseCost: 500 };
    if (type === 'rv') return { targetType: 'vip', label: 'VIP-plats (Plus)', baseCost: 2100, isPlus: true };
    if (type === 'pier') return { targetType: 'canoe', label: 'Kanotuthyrning', baseCost: 600 };
    if (type === 'canoe') return { targetType: 'sauna', label: 'Bastuflotte', baseCost: 2100 };
    if (type === 'kiosk' && terrain === 'grass') return { targetType: 'restaurant', label: 'Campingrestaurang', baseCost: 7300 };
    if (type === 'restaurant') return { targetType: 'shellfish', label: 'Skaldjursrestaurang (Plus)', baseCost: 3500, isPlus: true };
    return null;
  };

  const handleUpgradePlot = (id: number) => {
    if (isBlockedByLawnObligation()) return;
    const plot = plots.find(p => p.id === id);
    if (!plot || plot.condition === 'damaged' || plot.condition === 'destroyed') return;
    const terrain = activeTerrain[id] ?? 'grass';
    const upgrade = getUpgradeOption(plot.type, terrain);
    if (!upgrade) return;

    if (getCampingPlotCount() >= 5 && getBuiltCount('service') === 0) {
      soundFX.playAlert();
      setSelectedPlotId(null);
      setShowServiceRequiredSign(true);
      return;
    }

    const targetLimit = getBuildingLimit(upgrade.targetType);
    if (targetLimit !== null && getBuiltCount(upgrade.targetType) >= targetLimit) {
      return;
    }

    if (upgrade.isPlus && !isPlusUnlocked) {
      setShowPlusModal(true);
      return;
    }

    const cost = Math.round(upgrade.baseCost * costFactor);
    if (money < cost) {
      notifyInsufficientFunds(cost);
      return;
    }

    setInsufficientFundsWarning(null);
    setMoney(m => Math.max(0, m - cost));
    triggerPlotAnimation(id);
    setPlots(plots.map(p => p.id === id ? { ...p, type: upgrade.targetType, builtDay: day } : p));
    markDevelopmentActivity();
    soundFX.playBuild();
    setSelectedPlotId(null);
    addLog(`⬆️ Uppgraderade ruta #${id + 1} till ${upgrade.label}!`, 'success');
    if (upgrade.targetType === 'sauna') setRating(r => Math.min(5.0, parseFloat((r + 0.25).toFixed(1))));
    if (upgrade.targetType === 'restaurant') setRating(r => Math.min(5.0, parseFloat((r + 0.35).toFixed(1))));
    if (upgrade.targetType === 'shellfish') setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
    if (upgrade.targetType === 'canoe') setRating(r => Math.min(5.0, parseFloat((r + 0.15).toFixed(1))));
    if (upgrade.targetType === 'spa' || upgrade.targetType === 'shellfish' || upgrade.targetType === 'vip') {
      triggerLuxuryPressFeature(upgrade.targetType);
    }
  };

  const runMowAnimationAndClearGrass = () => {
    const mowTargetIds = plots
      .filter(
        p =>
          !isMowButtonZoneCell(p.id, activeGrid.cols, activeGrid.rows) &&
          (activeTerrain[p.id] ?? 'grass') === 'grass'
      )
      .map(p => p.id);

    setIsMowingAnimation(true);
    setActiveMowPlotId(mowTargetIds[0] ?? 0);

    let step = 0;
    const interval = setInterval(() => {
      step++;
      if (step < mowTargetIds.length) {
        setActiveMowPlotId(mowTargetIds[step]);
      } else {
        clearInterval(interval);
        setTimeout(() => {
          setIsMowingAnimation(false);
          setActiveMowPlotId(null);
        }, 300);
      }
    }, activeGrid.total > 80 ? 45 : 120);

    setPlots(plots.map(p => ({ ...p, grassLevel: 0 })));
    setDaysWithoutMowing(0);
    setMowedToday(true);
    setStats(s => ({ ...s, timesMowed: s.timesMowed + 1 }));
    soundFX.playMow();
  };

  // Mow grass (prevents spamming mow to farm 5 stars without developing the campsite)
  const handleMowGrass = () => {
    if (isBlockedByLawnObligation()) return;
    const grassPlots = plots.filter(p => (activeTerrain[p.id] ?? 'grass') === 'grass');
    const maxGrassBeforeMow = grassPlots.reduce((max, p) => Math.max(max, p.grassLevel), 0);
    const avgGrassBeforeMow =
      grassPlots.length > 0
        ? grassPlots.reduce((sum, p) => sum + p.grassLevel, 0) / grassPlots.length
        : 0;

    if (maxGrassBeforeMow < 15) {
      addLog('🌱 Gräset är redan nyklippt idag! Utveckla campingen med fler byggnader eller uppgraderingar för högre betyg.', 'info');
      return;
    }

    const cost = Math.round(50 * costFactor);
    if (money < cost) {
      notifyInsufficientFunds(cost);
      return;
    }
    setInsufficientFundsWarning(null);
    moneyRef.current = Math.max(0, moneyRef.current - cost);
    setMoney(m => Math.max(0, m - cost));
    const hasDirtyServiceHouse = getOperationalServiceCount() > 0 && serviceDirtDays > 0;
    const isStagnantWithGuests = daysWithoutDevelopment >= 3 && guests.length > 0;
    const shouldGrantMowRating =
      !mowedToday && avgGrassBeforeMow >= 20 && !isStagnantWithGuests && !hasDirtyServiceHouse;
    runMowAnimationAndClearGrass();
    if (shouldGrantMowRating) {
      setRating(r => Math.min(5.0, parseFloat((r + 0.1).toFixed(1))));
      addLog('🚜 Gräsklipparen körde över alla tomter och klippte gräset! Gästerna uppskattar den fina gräsmattan.', 'success');
    } else if (hasDirtyServiceHouse) {
      addLog('🚜 Gräset är klippt, men servicehuset behöver städas innan betyget kan höjas.', 'warning');
    } else if (isStagnantWithGuests) {
      addLog('🚜 Gräset är klippt, men gästerna saknar utveckling på campingen – bara gräsklippning höjer inte betyget längre.', 'warning');
    } else {
      addLog('🚜 Gräsklipparen körde över alla tomter och klippte gräset.', 'success');
    }
  };

  // Mandatory external lawn-mowing company when grass has not been mowed for several days (1000 kr or invoice payable at 1500 kr)
  const handleHireLawnCompany = () => {
    setInsufficientFundsWarning(null);
    if (money >= LAWN_COMPANY_COST) {
      moneyRef.current = Math.max(0, moneyRef.current - LAWN_COMPANY_COST);
      setMoney(m => Math.max(0, m - LAWN_COMPANY_COST));
      setLawnCompanyRequired(false);
      runMowAnimationAndClearGrass();
      addLog(
        `🚜 Gräsklippningsfirman anlitades och röjde det igenvuxna gräset (${LAWN_COMPANY_COST.toLocaleString('sv-SE')} kr drogs från kontot).`,
        'warning'
      );
    } else {
      setUnpaidLawnInvoice(prev => prev + LAWN_COMPANY_COST);
      setLawnCompanyRequired(false);
      runMowAnimationAndClearGrass();
      addLog(
        `🧾 Gräsklippningsfirman klippte gräset mot räkning (${LAWN_COMPANY_COST.toLocaleString('sv-SE')} kr). Räkningen måste betalas så fort du har ${LAWN_INVOICE_TRIGGER_BALANCE.toLocaleString('sv-SE')} kr på kontot!`,
        'warning'
      );
    }
  };

  const handlePayLawnInvoice = () => {
    if (unpaidLawnInvoice <= 0) return;
    if (money < unpaidLawnInvoice) {
      notifyInsufficientFunds(unpaidLawnInvoice);
      return;
    }
    const paidAmount = unpaidLawnInvoice;
    setInsufficientFundsWarning(null);
    moneyRef.current = Math.max(0, moneyRef.current - paidAmount);
    setMoney(m => Math.max(0, m - paidAmount));
    setUnpaidLawnInvoice(0);
    soundFX.playCash();
    addLog(
      `💳 Betalade räkningen till gräsklippningsfirman (${paidAmount.toLocaleString('sv-SE')} kr). Skulden är nu helt löst!`,
      'success'
    );
  };

  // Clean service house(s) (exact doubling staircase × number of operational service houses)
  const handleCleanServiceHouse = () => {
    const activeServiceCount = getOperationalServiceCount();
    if (activeServiceCount === 0) return;
    if (serviceDirtDays <= 0) {
      addLog(
        activeServiceCount > 1
          ? `✨ Alla ${activeServiceCount} servicehus är redan skinande rena idag!`
          : '✨ Servicehuset är redan skinande rent idag!',
        'info'
      );
      return;
    }
    const cost = getServiceCleanCost(serviceDirtDays, activeServiceCount);
    if (money < cost) {
      notifyInsufficientFunds(cost);
      return;
    }
    setInsufficientFundsWarning(null);
    moneyRef.current = Math.max(0, moneyRef.current - cost);
    setMoney(m => Math.max(0, m - cost));
    const wasDailyClean = serviceDirtDays === 1;
    const hadScandal = serviceScandalPublished;
    const lostRatingToRecover = serviceLostRating;

    setServiceDirtDays(0);
    setServiceLostRating(0);
    setServiceScandalPublished(false);
    setIsCleaningAnimation(true);
    setTimeout(() => setIsCleaningAnimation(false), 1100);

    if (hadScandal && lostRatingToRecover > 0) {
      const recovered = Math.max(0.1, parseFloat((lostRatingToRecover * 0.6).toFixed(1)));
      setRating(r => Math.min(5.0, parseFloat((r + recovered).toFixed(1))));
      setSelectedPlotId(null);
      setActiveNewspaper(
        createServiceApologyArticle(currentCampsite.id, currentCampsite.name, day, recovered, cost)
      );
      addLog(
        `📰 Proffsstädning anlitad (${cost.toLocaleString()} kr)! Campingchefen bad om ursäkt i lokalbladet — +${recovered.toFixed(1)} ⭐ (60% av förlorat betyg) tillbaka!`,
        'success'
      );
    } else {
      if (wasDailyClean) {
        setRating(r => Math.min(5.0, parseFloat((r + 0.1).toFixed(1))));
      }
      addLog(
        activeServiceCount > 1
          ? `🧹 Städade ${activeServiceCount} servicehus (${cost.toLocaleString()} kr) — nu skinande rent och fräscht!`
          : `🧹 Städade servicehuset (${cost.toLocaleString()} kr) — nu skinande rent och fräscht!`,
        'success'
      );
    }
    soundFX.playCash();
  };

  // Buy Marketing Campaign
  const buyCampaign = (campaignType: 'sign' | 'local' | 'magazine' | 'app') => {
    if (isBlockedByLawnObligation()) return;
    let title = '';
    let baseCost = 0;
    let duration = 3;
    let bonus = 2;
    let reqRating = 0;

    if (campaignType === 'sign') {
      title = 'Hemmagjord träskylt vid riksvägen';
      baseCost = 300;
      duration = 3;
      bonus = 2;
    } else if (campaignType === 'local') {
      title = 'Annons i Lokalbladet';
      baseCost = 600;
      duration = 3;
      bonus = 3;
    } else if (campaignType === 'magazine') {
      title = "Helsidesannons i 'Husbil & Camping'";
      baseCost = 1400;
      duration = 3;
      bonus = 5;
      reqRating = 2.5;
    } else if (campaignType === 'app') {
      title = "Samarbete med appen 'Campsite Swe'";
      baseCost = 2000;
      duration = 5;
      bonus = 8;
    }

    const cost = Math.round(baseCost * costFactor);

    if (rating < reqRating) {
      setInsufficientFundsWarning(`Kräver minst ${reqRating} ⭐ i betyg för att denna kampanj ska ge önskat resultat!`);
      soundFX.playAlert();
      return;
    }

    if (money < cost) {
      notifyInsufficientFunds(cost);
      return;
    }

    setInsufficientFundsWarning(null);
    setMoney(m => Math.max(0, m - cost));
    setCampaigns(prev => [
      ...prev.filter(c => c.title !== title),
      {
        id: Date.now().toString(),
        title,
        cost,
        durationDays: duration,
        daysRemaining: duration,
        description: title,
        bonusGuests: bonus
      }
    ]);
    markDevelopmentActivity();

    addLog(`📣 Startade marknadsföringskampanj: "${title}" (${cost} kr).`, 'success');
    soundFX.playBuild();
  };

  // Guest Problem Generator (localized across all 7 languages, 19 diverse regular events + 10-event anti-repetition)
  const generateRandomProblem = (): GuestProblem => {
    const getProb = (key: ProblemSceneKey) => PROBLEM_TRANSLATIONS[key]?.[language] || PROBLEM_TRANSLATIONS[key].sv;
    const pPower = getProb('power');
    const pMud = getProb('mud');
    const pToilet = getProb('toilet');
    const pMosquito = getProb('mosquito');
    const pDog = getProb('dog');
    const pFlood = getProb('flood');
    const pWifi = getProb('wifi');
    const pSewage = getProb('sewage');
    const pGrill = getProb('grill');
    const pMoose = getProb('moose');
    const pWasp = getProb('wasp_nest');
    const pCritic = getProb('food_critic');
    const pKaraoke = getProb('karaoke_noise');
    const pDrone = getProb('lost_drone');
    const pWater = getProb('water_pressure');
    const pIceCream = getProb('ice_cream_freezer');
    const pBus = getProb('berry_festival');
    const pSeagull = getProb('seagull_raid');
    const pSolar = getProb('solar_storm');

    const problemsList: Omit<GuestProblem, 'id'>[] = [
      {
        sceneKey: 'power',
        icon: '⚡',
        title: pPower.title,
        description: pPower.description,
        options: [
          {
            text: pPower.optAText,
            cost: 0,
            effectDescription: pPower.optAEffect,
            resolve: () => {
              const success = Math.random() > 0.5;
              if (success) {
                setRating(r => Math.min(5.0, parseFloat((r + 0.1).toFixed(1))));
                setProblemResultMsg(pPower.optASuccessMsg);
                addLog(pPower.optASuccessMsg, 'success');
              } else {
                setRating(r => Math.max(1.0, parseFloat((r - 0.1).toFixed(1))));
                setProblemResultMsg(pPower.optAFailMsg || pPower.optBResultMsg);
                addLog(pPower.optAFailMsg || pPower.optBResultMsg, 'warning');
              }
            }
          },
          {
            text: pPower.optBText,
            cost: 250,
            effectDescription: pPower.optBEffect,
            resolve: () => {
              setMoney(m => Math.max(0, m - 250));
              setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
              setProblemResultMsg(pPower.optBResultMsg);
              addLog(pPower.optBResultMsg, 'success');
            }
          }
        ]
      },
      {
        sceneKey: 'mud',
        icon: '🚐',
        title: pMud.title,
        description: pMud.description,
        options: [
          {
            text: pMud.optAText,
            cost: 50,
            effectDescription: pMud.optAEffect,
            resolve: () => {
              setMoney(m => m + 100);
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pMud.optASuccessMsg);
              addLog(pMud.optASuccessMsg, 'success');
            }
          },
          {
            text: pMud.optBText,
            cost: 0,
            effectDescription: pMud.optBEffect,
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.2).toFixed(1))));
              setProblemResultMsg(pMud.optBResultMsg);
              addLog(pMud.optBResultMsg, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'toilet',
        icon: '🧻',
        title: pToilet.title,
        description: pToilet.description,
        options: [
          {
            text: pToilet.optAText,
            cost: 0,
            effectDescription: pToilet.optAEffect,
            resolve: () => {
              setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
              setProblemResultMsg(pToilet.optASuccessMsg);
              addLog(pToilet.optASuccessMsg, 'success');
            }
          },
          {
            text: pToilet.optBText,
            cost: 0,
            effectDescription: pToilet.optBEffect,
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.3).toFixed(1))));
              setProblemResultMsg(pToilet.optBResultMsg);
              addLog(pToilet.optBResultMsg, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'mosquito',
        icon: '🦟',
        title: pMosquito.title,
        description: pMosquito.description,
        options: [
          {
            text: pMosquito.optAText,
            cost: 400,
            effectDescription: pMosquito.optAEffect,
            resolve: () => {
              setMoney(m => Math.max(0, m - 400));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pMosquito.optASuccessMsg);
              addLog(pMosquito.optASuccessMsg, 'success');
            }
          },
          {
            text: pMosquito.optBText,
            cost: 0,
            effectDescription: pMosquito.optBEffect,
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.2).toFixed(1))));
              setProblemResultMsg(pMosquito.optBResultMsg);
              addLog(pMosquito.optBResultMsg, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'dog',
        icon: '🐕',
        title: pDog.title,
        description: pDog.description,
        options: [
          {
            text: pDog.optAText,
            cost: 350,
            effectDescription: pDog.optAEffect,
            resolve: () => {
              setMoney(m => Math.max(0, m - 350));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pDog.optASuccessMsg);
              addLog(pDog.optASuccessMsg, 'success');
            }
          },
          {
            text: pDog.optBText,
            cost: 0,
            effectDescription: pDog.optBEffect,
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.2).toFixed(1))));
              setProblemResultMsg(pDog.optBResultMsg);
              addLog(pDog.optBResultMsg, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'flood',
        icon: '🌊',
        title: pFlood.title,
        description: pFlood.description,
        options: [
          {
            text: pFlood.optAText,
            cost: 800,
            effectDescription: pFlood.optAEffect,
            resolve: () => {
              setMoney(m => Math.max(0, m - 800));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pFlood.optASuccessMsg);
              addLog(pFlood.optASuccessMsg, 'success');
            }
          },
          {
            text: pFlood.optBText,
            cost: 0,
            effectDescription: pFlood.optBEffect,
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.3).toFixed(1))));
              setProblemResultMsg(pFlood.optBResultMsg);
              addLog(pFlood.optBResultMsg, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'wifi',
        icon: '📡',
        title: pWifi.title,
        description: pWifi.description,
        options: [
          {
            text: pWifi.optAText,
            cost: 500,
            effectDescription: pWifi.optAEffect,
            resolve: () => {
              setMoney(m => Math.max(0, m - 500));
              setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
              setProblemResultMsg(pWifi.optASuccessMsg);
              addLog(pWifi.optASuccessMsg, 'success');
            }
          },
          {
            text: pWifi.optBText,
            cost: 0,
            effectDescription: pWifi.optBEffect,
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.2).toFixed(1))));
              setProblemResultMsg(pWifi.optBResultMsg);
              addLog(pWifi.optBResultMsg, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'sewage',
        icon: '🚛',
        title: pSewage.title,
        description: pSewage.description,
        options: [
          {
            text: pSewage.optAText,
            cost: 1200,
            effectDescription: pSewage.optAEffect,
            resolve: () => {
              setMoney(m => Math.max(0, m - 1200));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pSewage.optASuccessMsg);
              addLog(pSewage.optASuccessMsg, 'success');
            }
          },
          {
            text: pSewage.optBText,
            cost: 0,
            effectDescription: pSewage.optBEffect,
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.4).toFixed(1))));
              setProblemResultMsg(pSewage.optBResultMsg);
              addLog(pSewage.optBResultMsg, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'grill',
        icon: '🔥',
        title: pGrill.title,
        description: pGrill.description,
        options: [
          {
            text: pGrill.optAText,
            cost: 250,
            effectDescription: pGrill.optAEffect,
            resolve: () => {
              setMoney(m => Math.max(0, m - 250));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pGrill.optASuccessMsg);
              addLog(pGrill.optASuccessMsg, 'success');
            }
          },
          {
            text: pGrill.optBText,
            cost: 0,
            effectDescription: pGrill.optBEffect,
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.2).toFixed(1))));
              setProblemResultMsg(pGrill.optBResultMsg);
              addLog(pGrill.optBResultMsg, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'moose',
        icon: '🫎',
        title: pMoose.title,
        description: pMoose.description,
        options: [
          {
            text: pMoose.optAText,
            cost: 300,
            effectDescription: pMoose.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 300);
              setMoney(m => Math.max(0, m - 300));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pMoose.optASuccessMsg);
              addLog(`🫎 ${pMoose.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pMoose.optBText,
            cost: 0,
            effectDescription: pMoose.optBEffect,
            resolve: () => {
              if (Math.random() < 0.55) {
                setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
                setProblemResultMsg(pMoose.optBResultMsg);
                addLog(`🫎 ${pMoose.optBResultMsg}`, 'success');
              } else {
                setRating(r => Math.max(1.0, parseFloat((r - 0.2).toFixed(1))));
                setProblemResultMsg(pMoose.optAFailMsg || pMoose.optBResultMsg);
                addLog(`⚠️ ${pMoose.optAFailMsg || pMoose.optBResultMsg}`, 'warning');
              }
            }
          }
        ]
      },
      {
        sceneKey: 'wasp_nest',
        icon: '🐝',
        title: pWasp.title,
        description: pWasp.description,
        options: [
          {
            text: pWasp.optAText,
            cost: 450,
            effectDescription: pWasp.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 450);
              setMoney(m => Math.max(0, m - 450));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pWasp.optASuccessMsg);
              addLog(`🐝 ${pWasp.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pWasp.optBText,
            cost: 0,
            effectDescription: pWasp.optBEffect,
            resolve: () => {
              if (Math.random() < 0.55) {
                setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
                setProblemResultMsg(pWasp.optBResultMsg);
                addLog(`🐝 ${pWasp.optBResultMsg}`, 'success');
              } else {
                setRating(r => Math.max(1.0, parseFloat((r - 0.25).toFixed(1))));
                setProblemResultMsg(pWasp.optAFailMsg || pWasp.optBResultMsg);
                addLog(`⚠️ ${pWasp.optAFailMsg || pWasp.optBResultMsg}`, 'warning');
              }
            }
          }
        ]
      },
      {
        sceneKey: 'food_critic',
        icon: '📝',
        title: pCritic.title,
        description: pCritic.description,
        options: [
          {
            text: pCritic.optAText,
            cost: 350,
            effectDescription: pCritic.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 350 + 400);
              setMoney(m => Math.max(0, m - 350 + 400));
              setRating(r => Math.min(5.0, parseFloat((r + 0.4).toFixed(1))));
              setProblemResultMsg(pCritic.optASuccessMsg);
              addLog(`📝 ${pCritic.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pCritic.optBText,
            cost: 0,
            effectDescription: pCritic.optBEffect,
            resolve: () => {
              if (rating >= 3.2) {
                setRating(r => Math.min(5.0, parseFloat((r + 0.25).toFixed(1))));
                setProblemResultMsg(pCritic.optBResultMsg);
                addLog(`📝 ${pCritic.optBResultMsg}`, 'success');
              } else {
                setRating(r => Math.max(1.0, parseFloat((r - 0.15).toFixed(1))));
                setProblemResultMsg(pCritic.optAFailMsg || pCritic.optBResultMsg);
                addLog(`⚠️ ${pCritic.optAFailMsg || pCritic.optBResultMsg}`, 'warning');
              }
            }
          }
        ]
      },
      {
        sceneKey: 'karaoke_noise',
        icon: '🪗',
        title: pKaraoke.title,
        description: pKaraoke.description,
        options: [
          {
            text: pKaraoke.optAText,
            cost: 150,
            effectDescription: pKaraoke.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 150);
              setMoney(m => Math.max(0, m - 150));
              setRating(r => Math.min(5.0, parseFloat((r + 0.25).toFixed(1))));
              setProblemResultMsg(pKaraoke.optASuccessMsg);
              addLog(`☕ ${pKaraoke.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pKaraoke.optBText,
            cost: 0,
            effectDescription: pKaraoke.optBEffect,
            resolve: () => {
              if (Math.random() < 0.6) {
                setRating(r => Math.min(5.0, parseFloat((r + 0.15).toFixed(1))));
                setProblemResultMsg(pKaraoke.optBResultMsg);
                addLog(`🌙 ${pKaraoke.optBResultMsg}`, 'success');
              } else {
                setRating(r => Math.max(1.0, parseFloat((r - 0.15).toFixed(1))));
                setProblemResultMsg(pKaraoke.optAFailMsg || pKaraoke.optBResultMsg);
                addLog(`⚠️ ${pKaraoke.optAFailMsg || pKaraoke.optBResultMsg}`, 'warning');
              }
            }
          }
        ]
      },
      {
        sceneKey: 'lost_drone',
        icon: '🛸',
        title: pDrone.title,
        description: pDrone.description,
        options: [
          {
            text: pDrone.optAText,
            cost: 300,
            effectDescription: pDrone.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 300 + 500);
              setMoney(m => Math.max(0, m - 300 + 500));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pDrone.optASuccessMsg);
              addLog(`🛸 ${pDrone.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pDrone.optBText,
            cost: 0,
            effectDescription: pDrone.optBEffect,
            resolve: () => {
              if (Math.random() < 0.5) {
                setRating(r => Math.min(5.0, parseFloat((r + 0.15).toFixed(1))));
                setProblemResultMsg(pDrone.optBResultMsg);
                addLog(`🛸 ${pDrone.optBResultMsg}`, 'success');
              } else {
                setRating(r => Math.max(1.0, parseFloat((r - 0.2).toFixed(1))));
                setProblemResultMsg(pDrone.optAFailMsg || pDrone.optBResultMsg);
                addLog(`⚠️ ${pDrone.optAFailMsg || pDrone.optBResultMsg}`, 'warning');
              }
            }
          }
        ]
      },
      {
        sceneKey: 'water_pressure',
        icon: '🚰',
        title: pWater.title,
        description: pWater.description,
        options: [
          {
            text: pWater.optAText,
            cost: 600,
            effectDescription: pWater.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 600);
              setMoney(m => Math.max(0, m - 600));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pWater.optASuccessMsg);
              addLog(`🚰 ${pWater.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pWater.optBText,
            cost: 0,
            effectDescription: pWater.optBEffect,
            resolve: () => {
              if (Math.random() < 0.45) {
                setRating(r => Math.min(5.0, parseFloat((r + 0.15).toFixed(1))));
                setProblemResultMsg(pWater.optBResultMsg);
                addLog(`🚰 ${pWater.optBResultMsg}`, 'success');
              } else {
                setRating(r => Math.max(1.0, parseFloat((r - 0.3).toFixed(1))));
                setProblemResultMsg(pWater.optAFailMsg || pWater.optBResultMsg);
                addLog(`⚠️ ${pWater.optAFailMsg || pWater.optBResultMsg}`, 'warning');
              }
            }
          }
        ]
      },
      {
        sceneKey: 'ice_cream_freezer',
        icon: '🍦',
        title: pIceCream.title,
        description: pIceCream.description,
        options: [
          {
            text: pIceCream.optAText,
            cost: 350,
            effectDescription: pIceCream.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 350 + 250);
              setMoney(m => Math.max(0, m - 350 + 250));
              setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
              setProblemResultMsg(pIceCream.optASuccessMsg);
              addLog(`🍦 ${pIceCream.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pIceCream.optBText,
            cost: 200,
            effectDescription: pIceCream.optBEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 200);
              setMoney(m => Math.max(0, m - 200));
              setRating(r => Math.min(5.0, parseFloat((r + 0.4).toFixed(1))));
              setProblemResultMsg(pIceCream.optBResultMsg);
              addLog(`🎉 ${pIceCream.optBResultMsg}`, 'success');
            }
          },
          {
            text: pIceCream.optCText || 'C: Stäng luckan (0 kr)',
            cost: 0,
            effectDescription: pIceCream.optCEffect || 'Inga utgifter men besvikna gäster (-0.2 betyg).',
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.2).toFixed(1))));
              setProblemResultMsg(pIceCream.optCResultMsg || pIceCream.optBResultMsg);
              addLog(`⚠️ ${pIceCream.optCResultMsg || pIceCream.optBResultMsg}`, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'berry_festival',
        icon: '🚌',
        title: pBus.title,
        description: pBus.description,
        options: [
          {
            text: pBus.optAText,
            cost: 250,
            effectDescription: pBus.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 250 + 900);
              setMoney(m => Math.max(0, m - 250 + 900));
              setRating(r => Math.min(5.0, parseFloat((r + 0.25).toFixed(1))));
              setProblemResultMsg(pBus.optASuccessMsg);
              addLog(`🚌 ${pBus.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pBus.optBText,
            cost: 0,
            effectDescription: pBus.optBEffect,
            resolve: () => {
              moneyRef.current = moneyRef.current + 150;
              setMoney(m => m + 150);
              setRating(r => Math.min(5.0, parseFloat((r + 0.1).toFixed(1))));
              setProblemResultMsg(pBus.optBResultMsg);
              addLog(`🚌 ${pBus.optBResultMsg}`, 'success');
            }
          }
        ]
      },
      {
        sceneKey: 'seagull_raid',
        icon: '🕊️',
        title: pSeagull.title,
        description: pSeagull.description,
        options: [
          {
            text: pSeagull.optAText,
            cost: 300,
            effectDescription: pSeagull.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 300);
              setMoney(m => Math.max(0, m - 300));
              setRating(r => Math.min(5.0, parseFloat((r + 0.3).toFixed(1))));
              setProblemResultMsg(pSeagull.optASuccessMsg);
              addLog(`🏖️ ${pSeagull.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pSeagull.optBText,
            cost: 100,
            effectDescription: pSeagull.optBEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 100);
              setMoney(m => Math.max(0, m - 100));
              setRating(r => Math.min(5.0, parseFloat((r + 0.15).toFixed(1))));
              setProblemResultMsg(pSeagull.optBResultMsg);
              addLog(`🥐 ${pSeagull.optBResultMsg}`, 'success');
            }
          },
          {
            text: pSeagull.optCText || 'C: Gör inget (0 kr)',
            cost: 0,
            effectDescription: pSeagull.optCEffect || 'Flera gäster blir av med maten (-0.25 betyg).',
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.25).toFixed(1))));
              setProblemResultMsg(pSeagull.optCResultMsg || pSeagull.optBResultMsg);
              addLog(`⚠️ ${pSeagull.optCResultMsg || pSeagull.optBResultMsg}`, 'warning');
            }
          }
        ]
      },
      {
        sceneKey: 'solar_storm',
        icon: '🌌',
        title: pSolar.title,
        description: pSolar.description,
        options: [
          {
            text: pSolar.optAText,
            cost: 200,
            effectDescription: pSolar.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 200);
              setMoney(m => Math.max(0, m - 200));
              setRating(r => Math.min(5.0, parseFloat((r + 0.4).toFixed(1))));
              setProblemResultMsg(pSolar.optASuccessMsg);
              addLog(`🌌 ${pSolar.optASuccessMsg}`, 'success');
            }
          },
          {
            text: pSolar.optBText,
            cost: 0,
            effectDescription: pSolar.optBEffect,
            resolve: () => {
              setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
              setProblemResultMsg(pSolar.optBResultMsg);
              addLog(`🌌 ${pSolar.optBResultMsg}`, 'success');
            }
          }
        ]
      }
    ];

    // When funds are tight, only allow guest problems that include at least one free (0 kr) option
    const isFinanciallyStrained = moneyRef.current < Math.round(1200 * costFactor) || unpaidLawnInvoice > 0;
    const eligibleProblems = isFinanciallyStrained
      ? problemsList.filter(p => p.options.some(o => o.cost === 0))
      : problemsList;
    const baseProblems = eligibleProblems.length > 0 ? eligibleProblems : problemsList;

    // Rolling anti-repetition memory across last 10 events so players never see quick repeats
    const recentSet = new Set(recentProblemScenesRef.current);
    const freshCandidates = baseProblems.filter(p => !recentSet.has(p.sceneKey));
    const fallbackCandidates = baseProblems.filter(p => p.sceneKey !== lastProblemSceneRef.current);
    const pool =
      freshCandidates.length > 0
        ? freshCandidates
        : fallbackCandidates.length > 0
        ? fallbackCandidates
        : baseProblems;
    const p = pool[Math.floor(Math.random() * pool.length)];
    lastProblemSceneRef.current = p.sceneKey;
    recentProblemScenesRef.current = [...recentProblemScenesRef.current.slice(-9), p.sceneKey];
    return {
      id: Date.now().toString(),
      sceneKey: p.sceneKey,
      icon: p.icon,
      title: p.title,
      description: p.description,
      options: p.options.map(opt => ({
        ...opt,
        resolve: () => {
          if (opt.cost > 0 && moneyRef.current < opt.cost) {
            notifyInsufficientFunds(opt.cost, 'problem');
            return;
          }
          setProblemWarning(null);
          setInsufficientFundsWarning(null);
          opt.resolve();
          setStats(s => ({ ...s, problemsSolved: s.problemsSolved + 1 }));
          setCurrentProblem(null);
          soundFX.playCash();
        }
      }))
    };
  };

  // Evening Pub Brawl Problem Generator (shown BEFORE morning transition as an evening event!)
  const createPubBrawlProblem = (): GuestProblem => {
    const pPub = PROBLEM_TRANSLATIONS.pub_brawl?.[language] || PROBLEM_TRANSLATIONS.pub_brawl.sv;

    const wrapEveningOption = (
      opt: { text: string; cost: number; effectDescription: string; resolve: () => void },
      pubClosedForEvening: boolean
    ) => ({
      ...opt,
      resolve: () => {
        if (opt.cost > 0 && moneyRef.current < opt.cost) {
          notifyInsufficientFunds(opt.cost, 'problem');
          return;
        }
        setProblemWarning(null);
        setInsufficientFundsWarning(null);
        opt.resolve();
        setStats(s => ({ ...s, problemsSolved: s.problemsSolved + 1 }));
        setCurrentProblem(null);
        setPendingNextDayAfterEvening({ pubClosedForEvening });
        soundFX.playCash();
      }
    });

    return {
      id: `pub_brawl_${Date.now()}`,
      sceneKey: 'pub_brawl',
      icon: '🍺',
      title: pPub.title,
      description: pPub.description,
      isEveningEvent: true,
      options: [
        wrapEveningOption(
          {
            text: pPub.optAText,
            cost: 400,
            effectDescription: pPub.optAEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 400);
              setMoney(m => Math.max(0, m - 400));
              setRating(r => Math.min(5.0, parseFloat((r + 0.25).toFixed(1))));
              setProblemResultMsg(pPub.optASuccessMsg);
              addLog(`🛡️ ${pPub.optASuccessMsg}`, 'success');
            }
          },
          false
        ),
        wrapEveningOption(
          {
            text: pPub.optBText,
            cost: 150,
            effectDescription: pPub.optBEffect,
            resolve: () => {
              moneyRef.current = Math.max(0, moneyRef.current - 150);
              setMoney(m => Math.max(0, m - 150));
              const success = Math.random() < 0.65;
              if (success) {
                setRating(r => Math.min(5.0, parseFloat((r + 0.2).toFixed(1))));
                setProblemResultMsg(pPub.optBResultMsg);
                addLog(`🌭 ${pPub.optBResultMsg}`, 'success');
              } else {
                setRating(r => Math.max(1.0, parseFloat((r - 0.15).toFixed(1))));
                setProblemResultMsg(pPub.optAFailMsg || pPub.optBResultMsg);
                addLog(`⚠️ ${pPub.optAFailMsg || pPub.optBResultMsg}`, 'warning');
              }
            }
          },
          false
        ),
        wrapEveningOption(
          {
            text: pPub.optCText || 'C: Stäng puben för kvällen (0 kr)',
            cost: 0,
            effectDescription: pPub.optCEffect || 'Stoppar bråket gratis, men kvällens pubintäkt uteblir (-0.1 betyg).',
            resolve: () => {
              setRating(r => Math.max(1.0, parseFloat((r - 0.1).toFixed(1))));
              setProblemResultMsg(pPub.optCResultMsg || pPub.optBResultMsg);
              addLog(`🚪 ${pPub.optCResultMsg || pPub.optBResultMsg}`, 'warning');
            }
          },
          true
        )
      ]
    };
  };

  // Count adult guests (18+) currently staying on the campsite (strictly excluding children & pets)
  const countAdultGuests18Plus = (guestList: ActiveGuest[]): number => {
    return guestList.reduce((sum, g) => {
      const plot = plots.find(p => p.id === g.plotId);
      const pType: 'tent' | 'rv' | 'vip' =
        plot?.type === 'tent' ? 'tent' : plot?.type === 'vip' ? 'vip' : 'rv';
      const profile = resolveGuestSceneProfile(g, pType);
      const adults = profile.members.filter(m => m.role === 'adult').length;
      return sum + adults;
    }, 0);
  };

  // Execute the overnight calculation and dawn of the next day
  const executeNextDayTransition = (opts?: {
    pubClosedForEvening?: boolean;
    skipProblemRoll?: boolean;
    forceRegularProblem?: boolean;
  }) => {
    const pubClosedForEvening = opts?.pubClosedForEvening ?? false;
    const skipProblemRoll = opts?.skipProblemRoll ?? false;
    const forceRegularProblem = opts?.forceRegularProblem ?? false;

    const remainingGuests: ActiveGuest[] = [];
    const newlyDeparted: ActiveGuest[] = [];

    guests.forEach(g => {
      if (g.nightsLeft > 1) {
        remainingGuests.push({ ...g, nightsLeft: g.nightsLeft - 1 });
      } else {
        newlyDeparted.push(g);
      }
    });

    let tentPlots = 0;
    let rvPlots = 0;
    let serviceCount = 0;
    let kioskCount = 0;
    let saunaCount = 0;
    let golfCount = 0;
    let restaurantCount = 0;
    let pubCount = 0;
    let shellfishCount = 0;
    let spaCount = 0;
    let vipPlots = 0;
    let pierCount = 0;
    let canoeCount = 0;
    let beachvolleyCount = 0;
    let totalGrass = 0;
    let grassPlotCount = 0;

    plots.forEach(p => {
      const isOperational = !p.condition || p.condition === 'ok';
      if (isOperational) {
        if (p.type === 'tent') tentPlots++;
        if (p.type === 'rv') rvPlots++;
        if (p.type === 'service') serviceCount++;
        if (p.type === 'kiosk') kioskCount++;
        if (p.type === 'sauna') saunaCount++;
        if (p.type === 'golf') golfCount++;
        if (p.type === 'restaurant') restaurantCount++;
        if (p.type === 'pub') pubCount++;
        if (p.type === 'shellfish') shellfishCount++;
        if (p.type === 'spa') spaCount++;
        if (p.type === 'vip') vipPlots++;
        if (p.type === 'pier') pierCount++;
        if (p.type === 'canoe') canoeCount++;
        if (p.type === 'beachvolley') beachvolleyCount++;
      }

      const isGrass = (activeTerrain[p.id] ?? 'grass') === 'grass';
      if (isGrass) {
        totalGrass += p.grassLevel;
        grassPlotCount++;
      }
    });

    const avgGrass = grassPlotCount > 0 ? totalGrass / grassPlotCount : 0;
    const hadGuestsOvernight = guests.length > 0;

    // Anti-stagnation rule: players cannot just build 3 plots, mow grass, and press Next Day to keep 5 stars
    // Exempt once more than 75% of buildable plots are built so developed campsites can save up peacefully,
    // and never triggered when there are no guests or no money coming in!
    const buildableGrassPlots = plots.filter(
      p => (activeTerrain[p.id] ?? 'grass') === 'grass' && !isMowButtonZoneCell(p.id, activeGrid.cols, activeGrid.rows)
    );
    const totalBuiltPlotsCount = plots.filter(p => p.type !== 'overgrown' && p.type !== 'cleared').length;
    const isCampsiteOver75PercentBuilt =
      buildableGrassPlots.length === 0 || totalBuiltPlotsCount / buildableGrassPlots.length > 0.75;
    const hasBuiltPlotsForRules = totalBuiltPlotsCount > 0;
    const hasRoomToDevelop =
      !isCampsiteOver75PercentBuilt &&
      (plots.some(p => (activeTerrain[p.id] ?? 'grass') === 'grass' && (p.type === 'overgrown' || p.type === 'cleared')) ||
        plots.some(p => Boolean(getUpgradeOption(p.type, activeTerrain[p.id] ?? 'grass'))));

    // Unmown grass tracker: if player doesn't mow grass at all, rating drops and after 4 days a firm (1 000 kr) MUST be hired
    const nextDaysWithoutMowing = grassPlotCount > 0 ? (mowedToday ? 0 : daysWithoutMowing + 1) : 0;
    setMowedToday(false);
    setDaysWithoutMowing(nextDaysWithoutMowing);
    const shouldRequireLawnCompany = grassPlotCount > 0 && nextDaysWithoutMowing >= 4;

    let unmownGrassPenalty = 0;
    let baseRatingMod = 0;
    if (nextDaysWithoutMowing >= 2) {
      unmownGrassPenalty = nextDaysWithoutMowing >= 4 ? 0.4 : nextDaysWithoutMowing === 3 ? 0.3 : 0.2;
      baseRatingMod -= unmownGrassPenalty;
    } else if (avgGrass > 60) {
      unmownGrassPenalty = 0.2;
      baseRatingMod -= 0.2;
    }

    // Service house cleanliness rating penalty staircase:
    // Clean (Dag 0): +0.15/service house | Uncleaned Dag 1: -0.1 | Dag 2: -0.2 | Dag 3: -0.4 | Dag 4+: -0.6
    // Never penalize for not cleaning when there were no guests on the campsite (no usage & no guest income)
    let serviceRatingPenalty = 0;
    if (serviceCount > 0) {
      if (serviceDirtDays === 0) {
        baseRatingMod += serviceCount * 0.15;
      } else if (hadGuestsOvernight) {
        if (serviceDirtDays === 1) {
          serviceRatingPenalty = 0.1;
          baseRatingMod -= 0.1;
        } else if (serviceDirtDays === 2) {
          serviceRatingPenalty = 0.2;
          baseRatingMod -= 0.2;
        } else if (serviceDirtDays === 3) {
          serviceRatingPenalty = 0.4;
          baseRatingMod -= 0.4;
        } else {
          serviceRatingPenalty = 0.6;
          baseRatingMod -= 0.6;
        }
      }
    }

    const nextServiceLostRating =
      serviceCount > 0 && serviceRatingPenalty > 0
        ? parseFloat((serviceLostRating + serviceRatingPenalty).toFixed(2))
        : serviceCount === 0
        ? 0
        : serviceLostRating;
    setServiceLostRating(nextServiceLostRating);

    const preStagnationRating = Math.max(1.0, Math.min(5.0, parseFloat((rating + baseRatingMod).toFixed(1))));

    const updatedCampaigns = campaigns
      .map(c => ({ ...c, daysRemaining: c.daysRemaining - 1 }))
      .filter(c => c.daysRemaining > 0);
    setCampaigns(updatedCampaigns);

    const totalBonusGuests = updatedCampaigns.reduce((sum, c) => sum + c.bonusGuests, 0);

    const newGuestsList: ActiveGuest[] = [];
    const availableTentPlots = plots.filter(p => p.type === 'tent' && (!p.condition || p.condition === 'ok'));
    // Höga Kusten (Level 3) & Plus guests pay more for views
    const viewMultiplier = currentCampsite.id === 3 ? 1.25 : 1.0;
    const availableRvPlots = plots.filter(
      p => (p.type === 'rv' || p.type === 'vip') && (!p.condition || p.condition === 'ok')
    );
    const stagnationArrivalFactor =
      hasBuiltPlotsForRules && hasRoomToDevelop && !developedToday && hadGuestsOvernight && daysWithoutDevelopment >= 3
        ? 0.6
        : 1.0;

    availableTentPlots.forEach((plot, idx) => {
      const occupied = remainingGuests.some(g => g.plotId === plot.id) || newGuestsList.some(g => g.plotId === plot.id);
      if (!occupied && (Math.random() < (preStagnationRating / 5) * stagnationArrivalFactor || newGuestsList.length < totalBonusGuests)) {
        const bundle = generateRichGuest('tent');
        newGuestsList.push({
          id: `tent_${day}_${idx}_${Math.random()}`,
          name: bundle.displayName,
          type: bundle.type,
          nightsLeft: Math.floor(Math.random() * 2) + 1,
          plotId: plot.id,
          scene: bundle.scene
        });
      }
    });

    availableRvPlots.forEach((plot, idx) => {
      const occupied = remainingGuests.some(g => g.plotId === plot.id) || newGuestsList.some(g => g.plotId === plot.id);
      if (!occupied && (Math.random() < (preStagnationRating / 4.5) * stagnationArrivalFactor || newGuestsList.length < totalBonusGuests)) {
        const bundle = generateRichGuest(plot.type === 'vip' ? 'vip' : 'rv');
        newGuestsList.push({
          id: `rv_${day}_${idx}_${Math.random()}`,
          name: bundle.displayName,
          type: bundle.type,
          nightsLeft: bundle.type === 'family' ? Math.floor(Math.random() * 2) + 2 : Math.floor(Math.random() * 2) + 1,
          plotId: plot.id,
          scene: bundle.scene
        });
      }
    });

    // Rule: Never allow more than 2 consecutive days without any guest on the campsite
    let guaranteedDropInArrived = false;
    if (remainingGuests.length + newGuestsList.length === 0) {
      const freeCampingPlots = [...availableRvPlots, ...availableTentPlots].filter(
        plot =>
          !remainingGuests.some(g => g.plotId === plot.id) &&
          !newGuestsList.some(g => g.plotId === plot.id)
      );
      if (consecutiveEmptyDays >= 2 && freeCampingPlots.length > 0) {
        const chosenPlot = freeCampingPlots[Math.floor(Math.random() * freeCampingPlots.length)];
        const plotKind: 'tent' | 'rv' | 'vip' =
          chosenPlot.type === 'tent' ? 'tent' : chosenPlot.type === 'vip' ? 'vip' : 'rv';
        const bundle = generateRichGuest(plotKind);
        newGuestsList.push({
          id: `dropin_${day}_${chosenPlot.id}_${Math.random()}`,
          name: bundle.displayName,
          type: bundle.type,
          nightsLeft: Math.floor(Math.random() * 2) + 2,
          plotId: chosenPlot.id,
          scene: bundle.scene
        });
        guaranteedDropInArrived = true;
        setConsecutiveEmptyDays(0);
      } else {
        setConsecutiveEmptyDays(Math.min(2, consecutiveEmptyDays + 1));
      }
    } else {
      setConsecutiveEmptyDays(0);
    }

    const allCurrentGuests = [...remainingGuests, ...newGuestsList];

    const priceMultiplier = (milestones.m3 ? 1.2 : 1.0) * viewMultiplier;

    let tentIncome = 0;
    let rvIncome = 0;
    let vipIncome = 0;
    allCurrentGuests.forEach(g => {
      if (g.type === 'tent') tentIncome += Math.round(120 * priceMultiplier);
      else if (g.type === 'rv') rvIncome += Math.round(250 * priceMultiplier);
      else if (g.type === 'family') rvIncome += Math.round(280 * priceMultiplier);
    });

    plots.forEach(p => {
      if (p.type === 'vip' && (!p.condition || p.condition === 'ok')) vipIncome += Math.round(600 * priceMultiplier);
    });

    // Pub (18+) earns strictly from adult guests (18+), capped slightly below Restaurant (1200 kr)
    const adultGuests18Plus = countAdultGuests18Plus(allCurrentGuests);
    const pubBonus =
      !pubClosedForEvening && pubCount > 0 && adultGuests18Plus > 0
        ? Math.min(950, 350 + adultGuests18Plus * 85) * pubCount
        : 0;

    const kioskBonus = kioskCount * allCurrentGuests.length * 45;
    const saunaBonus = saunaCount * 400;
    const golfBonus = golfCount * 600;
    const restaurantBonus = restaurantCount * 1200;
    const shellfishBonus = shellfishCount * 1400;
    const spaBonus = spaCount * 1800;
    const pierBonus = pierCount * 150;
    const canoeBonus = canoeCount * 300;
    const beachvolleyBonus = beachvolleyCount * 250;

    const rawTotalIncome = tentIncome + rvIncome + vipIncome + kioskBonus + saunaBonus + golfBonus + restaurantBonus + pubBonus + shellfishBonus + spaBonus + pierBonus + canoeBonus + beachvolleyBonus;
    const totalIncome = Math.round(rawTotalIncome * revenueFactor);

    // Scaled maintenance on campsite 3+: 0 kr while starting out (< 4 operational built plots),
    // then scales gradually per operational plot up to 300 × costFactor, and never exceeds 35% of daily gross income
    const operationalBuiltCount =
      tentPlots +
      rvPlots +
      vipPlots +
      serviceCount +
      kioskCount +
      saunaCount +
      golfCount +
      restaurantCount +
      pubCount +
      shellfishCount +
      spaCount +
      pierCount +
      canoeCount +
      beachvolleyCount;
    const rawMaintenanceCost =
      currentCampsite.id >= 3 && operationalBuiltCount >= 4
        ? Math.round(Math.min(300, operationalBuiltCount * 22) * costFactor)
        : 0;
    const maintenanceCost =
      totalIncome > 0 ? Math.min(rawMaintenanceCost, Math.floor(totalIncome * 0.35)) : 0;
    const netIncome = totalIncome - maintenanceCost;

    // Campers can only complain about lack of development when guests are actually staying AND positive money is coming in
    const hasGuestsToday = allCurrentGuests.length > 0;
    const hasGuestsAndIncomeForDevelopment = hadGuestsOvernight && hasGuestsToday && netIncome > 0;
    const nextStagnationDays =
      hasBuiltPlotsForRules && hasRoomToDevelop
        ? developedToday
          ? 0
          : hasGuestsAndIncomeForDevelopment
          ? daysWithoutDevelopment + 1
          : daysWithoutDevelopment
        : 0;
    setDevelopedToday(false);
    setDaysWithoutDevelopment(nextStagnationDays);

    const isStagnationWarningToday = hasGuestsAndIncomeForDevelopment && nextStagnationDays === 3;
    const isStagnationTriggeredToday = hasGuestsAndIncomeForDevelopment && nextStagnationDays >= 4;

    let stagnationRatingPenalty = 0;
    let earlyLeaverId: string | null = null;
    if (isStagnationTriggeredToday) {
      stagnationRatingPenalty = nextStagnationDays === 4 ? 0.3 : nextStagnationDays === 5 ? 0.4 : 0.5;
      // Campers start moving out early when the campsite hasn't developed for 4+ days
      if (remainingGuests.length > 0) {
        const earlyLeaver = remainingGuests.pop();
        if (earlyLeaver) {
          earlyLeaverId = earlyLeaver.id;
          newlyDeparted.push(earlyLeaver);
        }
      }
    }

    let ratingMod = baseRatingMod;
    if (
      nextDaysWithoutMowing < 2 &&
      avgGrass <= 60 &&
      avgGrass < 20 &&
      nextStagnationDays === 0 &&
      (serviceCount === 0 || serviceDirtDays === 0)
    ) {
      ratingMod += 0.1;
    }
    if (stagnationRatingPenalty > 0) {
      ratingMod = Math.min(-0.2, ratingMod - stagnationRatingPenalty);
    }

    const currentRating = Math.max(1.0, Math.min(5.0, parseFloat((rating + ratingMod).toFixed(1))));
    setRating(currentRating);

    const newCheckoutReviews: GuestReviewItem[] = newlyDeparted.map(g => {
      const stars = Math.min(
        5,
        Math.max(1, Math.round(currentRating + (Math.random() * 0.6 - 0.3)))
      );
      if (isStagnationTriggeredToday) {
        return {
          id: Date.now().toString() + Math.random(),
          guestName: g.name,
          rating: Math.min(stars, 2),
          text: 'Campingen utvecklas inte alls – det räcker inte att bara klippa gräset. Vi funderar på att flytta till en annan camping!',
          day
        };
      }
      if (nextDaysWithoutMowing >= 2) {
        return {
          id: Date.now().toString() + Math.random(),
          guestName: g.name,
          rating: Math.min(stars, 2),
          text: 'Gräset har inte klippts på flera dagar och når snart upp till knäna! Betyget får dras ner.',
          day
        };
      }
      const possibleTexts = [
        "Mysig stämning vid sjön! Hit kommer vi garanterat igen.",
        "Fint läge och trevlig personal. Rekommenderas starkt!",
        "Helt okej ställe, men gräset kunde ha varit lite kortare.",
        serviceCount > 0 && serviceDirtDays >= 2
          ? "Servicehuset behöver verkligen städas – duscharna var inte fräscha!"
          : "Fantastiskt servicehus och underbar morgonfika i kiosken!",
        pubCount > 0
          ? "Härlig kvällsstämning på 18+-puben med kall dryck och trevliga grannar!"
          : "Lugnt och skönt i tallarna. Fem stjärnor av fem möjliga!"
      ];
      return {
        id: Date.now().toString() + Math.random(),
        guestName: g.name,
        rating: stars,
        text: possibleTexts[Math.floor(Math.random() * possibleTexts.length)],
        day
      };
    });

    setReviewsList(prev => [...newCheckoutReviews, ...prev].slice(0, 50));

    moneyRef.current = Math.max(0, moneyRef.current + netIncome);
    setMoney(m => Math.max(0, m + netIncome));
    setStats(s => ({
      ...s,
      totalEarned: s.totalEarned + Math.max(0, netIncome),
      guestsHosted: s.guestsHosted + newGuestsList.length
    }));

    soundFX.playCash();

    const grassGrowthRate = currentCampsite.id >= 2 ? 25 : 20;
    let finalPlots: Plot[] = plots.map(p => {
      const isGrass = (activeTerrain[p.id] ?? 'grass') === 'grass';
      if (!isGrass) return { ...p, grassLevel: 0 };
      return {
        ...p,
        grassLevel: Math.min(100, p.grassLevel + Math.floor(Math.random() * 20) + grassGrowthRate)
      };
    });
    let finalGuests: ActiveGuest[] = earlyLeaverId
      ? allCurrentGuests.filter(g => g.id !== earlyLeaverId)
      : [...allCurrentGuests];
    let finalRating = currentRating;

    // Increment service house dirtiness only when guests actually visit/stay on the campsite
    const hadAnyGuestsForService = hadGuestsOvernight || hasGuestsToday;
    const hasAnyServicePlot = plots.some(p => p.type === 'service');
    const nextDirtDays =
      serviceCount > 0
        ? hadAnyGuestsForService
          ? serviceDirtDays + 1
          : serviceDirtDays
        : hasAnyServicePlot
        ? serviceDirtDays
        : 0;
    setServiceDirtDays(nextDirtDays);

    const nextServiceCleanCost = getServiceCleanCost(nextDirtDays, serviceCount);
    const serviceHouseLabel = serviceCount > 1 ? `${serviceCount} servicehus` : 'servicehus';

    const sampleReviews = newCheckoutReviews.length > 0
      ? newCheckoutReviews.map(r => r.text)
      : isStagnationTriggeredToday
      ? [`Campare klagar på att campingen inte utvecklats på ${nextStagnationDays} dagar och funderar på att flytta!`]
      : nextDaysWithoutMowing >= 2
      ? [`Gräset har inte klippts på ${nextDaysWithoutMowing} dagar – betyget sjunker!`]
      : serviceCount > 0 && hadAnyGuestsForService && nextDirtDays >= 2
      ? [
          `${
            serviceCount > 1 ? `Dina ${serviceCount} servicehus` : 'Servicehuset'
          } har inte städats på ${nextDirtDays} dagar (kostnad nu: ${nextServiceCleanCost} kr).`
        ]
      : ["Lugn och harmonisk natt."];

    const extraNotes: string[] = [];
    if (maintenanceCost > 0) extraNotes.push(`Underhåll: -${maintenanceCost} kr`);
    if (pubCount > 0) {
      if (pubClosedForEvening) extraNotes.push('Pub (18+): stängd ikväll (0 kr)');
      else extraNotes.push(`Pub (18+): +${pubBonus} kr (${adultGuests18Plus} vuxna)`);
    }
    if (serviceCount > 0 && hadAnyGuestsForService && nextDirtDays >= 1) {
      extraNotes.push(`🧹 Städning ${serviceHouseLabel} (Dag ${nextDirtDays}): ${nextServiceCleanCost} kr`);
    }
    if (unmownGrassPenalty > 0) {
      extraNotes.push(`🌿 Oklippt gräs (Dag ${nextDaysWithoutMowing}): -${unmownGrassPenalty.toFixed(1)} ⭐`);
    }
    if (stagnationRatingPenalty > 0) {
      extraNotes.push(`📉 Ingen utveckling på ${nextStagnationDays} dagar: -${stagnationRatingPenalty.toFixed(1)} ⭐`);
    }

    setOvernightSummary({
      income: netIncome,
      kioskBonus,
      newGuestsCount: newGuestsList.length,
      departedCount: newlyDeparted.length,
      reviews: sampleReviews.slice(0, 2),
      morningEventTitle: `Soluppgång på ${currentCampsite.name}`,
      morningEventDesc: `Fågelkvitter och frisk luft välkomnar dagen.${extraNotes.length > 0 ? ` (${extraNotes.join(' · ')})` : ''}`
    });

    const nextDay = day + 1;
    addLog(`Dag ${nextDay} gryr på ${currentCampsite.name}. Nettointäkt: ${netIncome} kr (Säsong ${season}).`, 'success');
    if (guaranteedDropInArrived) {
      addLog('🚐 Spontangäster svängde in från riksvägen och fyllde en ledig campingplats!', 'success');
    }
    if (serviceCount > 0 && serviceRatingPenalty > 0) {
      addLog(
        `🧹 Ostädat ${serviceCount > 1 ? `(${serviceCount} servicehus, ` : 'servicehus ('}Dag ${serviceDirtDays}): -${serviceRatingPenalty.toFixed(1)} ⭐ i betyg! Städpris nu: ${nextServiceCleanCost} kr.`,
        'warning'
      );
    }
    if (isStagnationWarningToday) {
      addLog(
        '💬 Gästerna undrar när campingen ska utvecklas – bygg, röj, uppgradera eller marknadsför annars sjunker betyget imorgon!',
        'warning'
      );
    }
    if (stagnationRatingPenalty > 0) {
      addLog(
        `📉 Ingen utveckling på ${nextStagnationDays} dagar: betyget sjönk med -${stagnationRatingPenalty.toFixed(1)} ⭐ och campare funderar på att flytta!`,
        'warning'
      );
    }
    if (unmownGrassPenalty > 0) {
      addLog(
        `🌿 Oklippt gräs (Dag ${nextDaysWithoutMowing}): betyget sjönk med -${unmownGrassPenalty.toFixed(1)} ⭐.`,
        'warning'
      );
    }
    if (shouldRequireLawnCompany) {
      setLawnCompanyRequired(true);
      soundFX.playAlert();
      addLog(
        `🚜 Gräset har inte klippts på ${nextDaysWithoutMowing} dagar och vuxit igen! Du måste anlita en gräsklippningsfirma (${LAWN_COMPANY_COST.toLocaleString('sv-SE')} kr).`,
        'warning'
      );
    }
    setDay(nextDay);

    // Newspaper Popup #1: After Day 4 without cleaning the Service House -> local press scandal (only when guests actually stayed!)
    let newspaperOpenedThisMorning = false;
    if (
      serviceCount > 0 &&
      hadGuestsOvernight &&
      serviceDirtDays >= 4 &&
      !serviceScandalPublished
    ) {
      setServiceScandalPublished(true);
      setActiveNewspaper(
        createServiceScandalArticle(currentCampsite.id, currentCampsite.name, nextDay, serviceDirtDays, nextServiceLostRating)
      );
      newspaperOpenedThisMorning = true;
      soundFX.playAlert();
      addLog(
        '📰 LOKALBLADET: Tidningsartikel publicerad om missnöjda gäster och ostädat servicehus! Städa servicehuset för att få tillbaka 60% av tappat betyg.',
        'warning'
      );
    }

    // Newspaper Popup #2: After 4 days without developing the campsite -> campers complain to the newspaper (only with guests & income!)
    const shouldRepeatStagnationPress = nextStagnationDays >= 7 && (nextStagnationDays - 4) % 3 === 0;
    if (
      !newspaperOpenedThisMorning &&
      isStagnationTriggeredToday &&
      (!stagnationArticlePublished || shouldRepeatStagnationPress)
    ) {
      setStagnationArticlePublished(true);
      setActiveNewspaper(
        createStagnationComplaintArticle(
          currentCampsite.id,
          currentCampsite.name,
          nextDay,
          nextStagnationDays,
          stagnationRatingPenalty
        )
      );
      newspaperOpenedThisMorning = true;
      soundFX.playAlert();
      addLog(
        '📰 LOKALBLADET: Campare klagar i tidningen på att campingen inte utvecklas och funderar på att flytta!',
        'warning'
      );
    }

    // Newspaper Popup #3: Direct-impact world events (flood/dam burst, lightning strike, storm, heatwave, wild boars, etc.)
    const hasBuiltPlots = finalPlots.some(p => p.type !== 'overgrown' && p.type !== 'cleared');
    const daysSinceLastWorldEvent = nextDay - lastWorldEventDay;
    const worldEventChance = lastWorldEventDay === 0 ? 0.45 : 0.36;
    if (
      !newspaperOpenedThisMorning &&
      !shouldRequireLawnCompany &&
      hasBuiltPlots &&
      nextDay >= 4 &&
      daysSinceLastWorldEvent >= 4 &&
      Math.random() < worldEventChance
    ) {
      const worldOutcome = rollDirectWorldEvent({
        day: nextDay,
        campsiteId: currentCampsite.id,
        campsiteName: currentCampsite.name,
        plots: finalPlots,
        terrain: activeTerrain,
        guests: finalGuests,
        rating: finalRating,
        serviceDirtDays: nextDirtDays,
        seenEventIds: seenWorldEventIds,
        costFactor,
        money: moneyRef.current,
        netIncome,
        unpaidLawnInvoice,
      });

      if (worldOutcome) {
        if (worldOutcome.plotMutations.length > 0) {
          const mutationById = new Map(worldOutcome.plotMutations.map(m => [m.plotId, m]));
          finalPlots = finalPlots.map(p => {
            const mut = mutationById.get(p.id);
            if (!mut) return p;
            return {
              ...p,
              condition: mut.condition,
              damageNote: mut.damageNote,
              repairCost: mut.repairCost,
              clearDebrisCost: mut.clearDebrisCost,
            };
          });
          const evictedPlotIds = new Set(
            worldOutcome.plotMutations.filter(m => m.evictGuest).map(m => m.plotId)
          );
          if (evictedPlotIds.size > 0) {
            finalGuests = finalGuests.filter(g => !evictedPlotIds.has(g.plotId));
          }
        }

        if (worldOutcome.grassBoost && worldOutcome.grassBoost > 0) {
          const boost = worldOutcome.grassBoost;
          finalPlots = finalPlots.map(p => {
            const isGrass = (activeTerrain[p.id] ?? 'grass') === 'grass';
            if (!isGrass) return p;
            return { ...p, grassLevel: Math.min(100, p.grassLevel + boost) };
          });
        }

        if (worldOutcome.evictOneGuest && finalGuests.length > 0) {
          finalGuests = finalGuests.slice(0, -1);
        }

        if (worldOutcome.moneyDelta !== 0) {
          moneyRef.current = Math.max(0, moneyRef.current + worldOutcome.moneyDelta);
          setMoney(m => Math.max(0, m + worldOutcome.moneyDelta));
        }

        if (worldOutcome.ratingDelta !== 0) {
          finalRating = Math.max(
            1.0,
            Math.min(5.0, parseFloat((finalRating + worldOutcome.ratingDelta).toFixed(1)))
          );
          setRating(finalRating);
        }

        if (worldOutcome.bonusCampaign) {
          const grant = worldOutcome.bonusCampaign;
          setCampaigns(prev => [
            ...prev.filter(c => c.title !== grant.title),
            {
              id: `world_event_camp_${worldOutcome.eventId}_${Date.now()}`,
              title: grant.title,
              cost: 0,
              durationDays: grant.durationDays,
              daysRemaining: grant.durationDays,
              description: grant.description,
              bonusGuests: grant.bonusGuests,
            },
          ]);
        }

        setLastWorldEventDay(nextDay);
        setSeenWorldEventIds(prev => [...prev.slice(-9), worldOutcome.eventId]);
        setActiveNewspaper(worldOutcome.article);
        newspaperOpenedThisMorning = true;
        if (worldOutcome.article.impactTone === 'positive') {
          soundFX.playCash();
        } else {
          soundFX.playAlert();
        }
        addLog(worldOutcome.logText, worldOutcome.logTone);
      }
    }

    // Commit final plots & guests (including any world event mutations/evictions)
    setPlots(finalPlots);
    setGuests(finalGuests);

    // Newspaper Popup #4: After Day 15 -> occasional competitor campsite articles showcasing Plus features
    if (!newspaperOpenedThisMorning && nextDay >= 15) {
      const daysSinceLastRival = nextDay - lastCompetitorArticleDay;
      const rivalChance = lastCompetitorArticleDay === 0 ? 0.55 : 0.35;
      if (daysSinceLastRival >= 5 && Math.random() < rivalChance) {
        const rivalArticle = pickCompetitorPlusArticle(
          nextDay,
          currentCampsite.id,
          currentCampsite.name,
          seenCompetitorArticleIds
        );
        const [storyKey, rivalKey] = rivalArticle.id.split('|');
        setLastCompetitorArticleDay(nextDay);
        setSeenCompetitorArticleIds(prev => {
          const nextStories = [...prev.filter(k => k.startsWith('story:')), storyKey].slice(-6);
          const nextRivals = [...prev.filter(k => k.startsWith('rival:')), rivalKey].slice(-3);
          return [...nextStories, ...nextRivals];
        });
        setActiveNewspaper(rivalArticle);
        newspaperOpenedThisMorning = true;
        addLog(`📰 Branschnytt i ${rivalArticle.paperName}: "${rivalArticle.headline}"`, 'info');
      }
    }

    // Single ~22% daily roll for regular problems (skipped if evening pub brawl already rolled/fired)
    const daysSinceLastProblem = nextDay - lastProblemDay;
    const isEligibleDayForProblem = day > 1 && nextDay > 2 && daysSinceLastProblem >= 3;
    if (
      forceRegularProblem ||
      (!skipProblemRoll && !newspaperOpenedThisMorning && !shouldRequireLawnCompany && hasBuiltPlots && finalGuests.length > 0 && isEligibleDayForProblem && Math.random() < 0.22)
    ) {
      setLastProblemDay(nextDay);
      setTimeout(() => {
        setProblemWarning(null);
        setCurrentProblem(generateRandomProblem());
        soundFX.playAlert();
        addLog('⚠️ Ett gästproblem har uppstått på campingen!', 'warning');
      }, 1500);
    }
  };

  // Next day button handler: intercepts FIRST with Evening Pub Brawl if pub exists & event rolls!
  const handleNextDay = () => {
    if (
      currentProblem ||
      pendingNextDayAfterEvening ||
      activeNewspaper ||
      showServiceRequiredSign ||
      lawnCompanyRequired ||
      isLawnInvoiceDueNow
    ) {
      return;
    }

    const hasPub = plots.some(p => p.type === 'pub');
    const hasBuiltPlots = plots.some(p => p.type !== 'overgrown' && p.type !== 'cleared');
    const nextDay = day + 1;
    const daysSinceLastProblem = nextDay - lastProblemDay;
    const isEligibleDayForProblem = day > 1 && nextDay > 2 && daysSinceLastProblem >= 3;

    if (hasPub && hasBuiltPlots && isEligibleDayForProblem) {
      // Exact same 22% daily event frequency as other random events
      if (Math.random() < 0.22) {
        // Trigger Evening Pub Brawl BEFORE anything else (same cadence, never back-to-back)
        const triggerPubBrawl = lastProblemSceneRef.current !== 'pub_brawl' && Math.random() < 0.35;
        if (triggerPubBrawl) {
          setLastProblemDay(nextDay);
          lastProblemSceneRef.current = 'pub_brawl';
          setSelectedPlotId(null);
          setOvernightSummary(null);
          setProblemWarning(null);
          setCurrentProblem(createPubBrawlProblem());
          soundFX.playAlert();
          addLog('🌙 Kvällshändelse: Bråk har brutit ut på campingpuben (18+)!', 'warning');
          return;
        }
        executeNextDayTransition({ pubClosedForEvening: false, forceRegularProblem: true });
        return;
      }
      executeNextDayTransition({ pubClosedForEvening: false, skipProblemRoll: true });
      return;
    }

    executeNextDayTransition({ pubClosedForEvening: false });
  };

  const selectedPlot = plots.find(p => p.id === selectedPlotId);

  // Keep floating speech-bubble anchor synced to the clicked cell & dismiss on Escape
  useEffect(() => {
    if (selectedPlotId === null || isTerrainEditMode || activeTab !== 'camping') {
      setPopoverRect(null);
      return;
    }
    const updateAnchor = () => {
      const boardEl = mapGridRef.current;
      const cellEl = boardEl?.querySelector(`[data-plot-id="${selectedPlotId}"]`) as HTMLElement | null;
      if (!boardEl || !cellEl) {
        setPopoverRect(null);
        return;
      }
      const rect = cellEl.getBoundingClientRect();
      const boardRect = boardEl.getBoundingClientRect();
      setPopoverRect({
        left: rect.left,
        top: rect.top,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
        boardLeft: boardRect.left,
        boardTop: boardRect.top,
        boardRight: boardRect.right,
        boardBottom: boardRect.bottom,
        boardWidth: boardRect.width,
        boardHeight: boardRect.height
      });
    };
    updateAnchor();
    const resizeObserver = typeof ResizeObserver !== 'undefined' && mapGridRef.current
      ? new ResizeObserver(updateAnchor)
      : null;
    if (resizeObserver && mapGridRef.current) {
      resizeObserver.observe(mapGridRef.current);
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPlotId(null);
    };
    window.addEventListener('resize', updateAnchor);
    window.addEventListener('scroll', updateAnchor, true);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateAnchor);
      window.removeEventListener('scroll', updateAnchor, true);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedPlotId, isTerrainEditMode, activeTab, currentCampsiteId]);

  const navigateTab = (tab: 'camping' | 'reception' | 'map' | 'marketing' | 'reviews' | 'stats' | 'achievements' | 'help') => {
    setActiveTab(tab);
    setSelectedPlotId(null);
    setIsMobileMenuOpen(false);
    setIsMoreMenuOpen(false);
  };

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] overflow-x-hidden lg:overflow-hidden bg-[#f4f1ea] text-[#2b3a32] flex flex-col font-sans selection:bg-[#a3b18a] selection:text-white">
      {/* Lawn Mower Driving Animation Overlay */}
      {isMowingAnimation && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center overflow-hidden">
          <div className="absolute text-5xl animate-drive flex items-center gap-2">
            <span>🚜</span>
            <span className="text-xl">🌱🌿🌾✨</span>
          </div>
        </div>
      )}

      {/* Service House Cleaning Animation Overlay */}
      {isCleaningAnimation && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="bg-white/95 border-2 border-purple-400 rounded-2xl px-5 py-3 shadow-2xl flex items-center gap-2.5 animate-bounce">
            <span className="text-3xl">🧹</span>
            <span className="text-sm font-extrabold text-[#1b4332]">Skinande rent servicehus! ✨🫧</span>
          </div>
        </div>
      )}

      {/* Top Header: Responsive Two-Row Mobile Header / Single-Row Desktop Navigation */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-40 px-2.5 sm:px-4 py-1.5 shadow-xs shrink-0">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          {/* Brand */}
          <button
            type="button"
            onClick={() => navigateTab('camping')}
            className="order-1 flex items-center gap-1.5 text-left cursor-pointer min-w-0 group"
            title={`${currentCampsite.name} (${currentCampsite.location})`}
          >
            <span className="w-7 h-7 rounded-lg bg-[#1b4332] text-white flex items-center justify-center text-sm shadow-xs shrink-0 group-hover:scale-105 transition-transform">
              {currentCampsite.imageEmoji}
            </span>
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-[#1b4332] truncate">
              Campingchefen
            </span>
            <span className="inline-flex text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full border bg-amber-100 text-amber-900 border-amber-300 shrink-0 whitespace-nowrap">
              {t.priceBadgeAddons}
            </span>
            {isPlusUnlocked && (
              <span className="bg-yellow-400 text-stone-950 text-[9px] font-black px-1.5 py-0.5 rounded-full inline-flex items-center gap-0.5 shrink-0">
                <Crown className="w-2.5 h-2.5 fill-stone-950" /> PLUS
              </span>
            )}
          </button>

          {/* Desktop Single-Row Navigation */}
          <nav className="hidden lg:flex lg:order-2 items-center gap-0.5 xl:gap-1 min-w-0">
            <button
              onClick={() => navigateTab('camping')}
              className={`px-2 py-1 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'camping' ? 'bg-[#1b4332] text-white shadow-xs' : 'text-[#2b3a32] hover:bg-stone-100'
              }`}
            >
              <TreePine className="w-3.5 h-3.5" />
              <span>{t.tabPlots}</span>
            </button>

            <button
              onClick={() => navigateTab('map')}
              className={`px-2 py-1 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'map' ? 'bg-[#1b4332] text-white shadow-xs' : 'text-[#2b3a32] hover:bg-stone-100'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-[#bc6c25]" />
              <span>{t.tabSwitchCampsite}</span>
            </button>

            <button
              onClick={() => navigateTab('reception')}
              className={`px-2 py-1 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap relative ${
                activeTab === 'reception' ? 'bg-[#1b4332] text-white shadow-xs' : 'text-[#2b3a32] hover:bg-stone-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t.tabReception}</span>
              {guests.length > 0 && (
                <span className="bg-[#bc6c25] text-white text-[9px] font-bold px-1.5 rounded-full leading-tight">
                  {guests.length}
                </span>
              )}
            </button>

            <button
              onClick={() => navigateTab('marketing')}
              className={`px-2 py-1 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'marketing' ? 'bg-[#1b4332] text-white shadow-xs' : 'text-[#2b3a32] hover:bg-stone-100'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>{t.tabMarketing}</span>
              {campaigns.length > 0 && (
                <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 rounded-full leading-tight">
                  {campaigns.length}
                </span>
              )}
            </button>

            <button
              onClick={() => navigateTab('stats')}
              className={`px-2 py-1 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'stats' ? 'bg-[#1b4332] text-white shadow-xs' : 'text-[#2b3a32] hover:bg-stone-100'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>{t.tabStats}</span>
            </button>

            <button
              onClick={() => navigateTab('reviews')}
              className={`px-2 py-1 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'reviews' ? 'bg-[#1b4332] text-white shadow-xs' : 'text-[#2b3a32] hover:bg-stone-100'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t.tabReviews} ({reviewsList.length})</span>
            </button>

            {/* Desktop "Mer" Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen(v => !v)}
                className={`px-2 py-1 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'achievements' || activeTab === 'help' || isMoreMenuOpen
                    ? 'bg-stone-200 text-[#1b4332]'
                    : 'text-[#2b3a32] hover:bg-stone-100'
                }`}
              >
                <span>{t.tabMore}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {isMoreMenuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setIsMoreMenuOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-stone-200 py-1.5 z-40 text-xs flex flex-col">
                    <button
                      onClick={() => navigateTab('achievements')}
                      className="px-3 py-2 text-left hover:bg-stone-50 flex items-center gap-2 font-semibold text-stone-700 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5 text-amber-600" />
                      <span>{t.tabAchievements}</span>
                    </button>
                    <button
                      onClick={() => navigateTab('help')}
                      className="px-3 py-2 text-left hover:bg-stone-50 flex items-center gap-2 font-semibold text-stone-700 cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{t.tabHelp}</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('camping');
                        setSelectedPlotId(null);
                        setTerrainEditorWarning(null);
                        setIsTerrainEditMode(v => !v);
                        setIsMoreMenuOpen(false);
                      }}
                      className="px-3 py-2 text-left hover:bg-emerald-50 flex items-center gap-2 font-semibold text-[#1b4332] cursor-pointer"
                    >
                      <span>{t.terrainEditorBtn}</span>
                    </button>
                    <button
                      onClick={() => {
                        toggleSound();
                        setIsMoreMenuOpen(false);
                      }}
                      className="px-3 py-2 text-left hover:bg-stone-50 flex items-center gap-2 font-semibold text-stone-700 cursor-pointer"
                    >
                      {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-700" /> : <VolumeX className="w-3.5 h-3.5 text-stone-400" />}
                      <span>{soundEnabled ? t.soundOn : t.soundOff}</span>
                    </button>
                    <div className="my-1 border-t border-stone-100" />
                    {user ? (
                      <div className="px-3 py-2 bg-stone-50 rounded-lg mx-1.5 flex flex-col gap-1 border border-stone-200">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase font-bold text-stone-500">{t.loggedInAs}</span>
                          <button
                            onClick={() => {
                              handleSignOut();
                              setIsMoreMenuOpen(false);
                            }}
                            className="text-red-600 hover:underline text-[11px] font-bold cursor-pointer shrink-0"
                          >
                            {t.logout}
                          </button>
                        </div>
                        <span className="font-bold text-stone-800 truncate text-xs">{user.displayName || user.email}</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setLoginError(null);
                          setLoginInfo(null);
                          setShowLoginModal(true);
                          setIsMoreMenuOpen(false);
                        }}
                        className="px-3 py-2 text-left hover:bg-stone-50 flex items-center gap-2 font-bold text-[#1b4332] cursor-pointer"
                      >
                        <span>🔐 {t.loginModalTitle}</span>
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => {
                          setShowAdminModal(true);
                          setIsMoreMenuOpen(false);
                        }}
                        className="px-3 py-2 text-left hover:bg-amber-50 flex items-center gap-2 font-bold text-amber-800 cursor-pointer"
                      >
                        <span>🛡️ {t.adminPanel}</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        handleRestartCurrentLevel();
                      }}
                      className="px-3 py-2 text-left hover:bg-amber-50 flex items-center gap-2 font-semibold text-amber-800 cursor-pointer"
                    >
                      <span>{t.restartCurrentBana}</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        handleRestartCareer();
                      }}
                      className="px-3 py-2 text-left hover:bg-red-50 flex items-center gap-2 font-semibold text-red-700 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.restartCareer}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Row 1 Right on mobile (< 640px), Right end on sm+: Language Flag Switcher + Mobile Hamburger */}
          <div className="order-2 sm:order-3 lg:order-4 flex items-center gap-1.5 shrink-0">
            {/* Google Login / Account Status in Header */}
            {user ? (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="bg-[#e9f5ec] hover:bg-[#d8f3dc] border border-[#52b788]/60 text-[#1b4332] font-bold px-2 sm:px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors max-w-[125px] sm:max-w-[180px] shrink-0"
                title={`${t.loggedInAs}: ${user.email}`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate text-[11px] sm:text-xs">{user.displayName || user.email?.split('@')[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLoginError(null);
                  setLoginInfo(null);
                  setShowLoginModal(true);
                }}
                className="bg-white hover:bg-stone-50 border border-stone-300 text-[#1b4332] font-bold px-2 sm:px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 cursor-pointer shadow-2xs transition-colors shrink-0"
                title={t.loginModalTitle}
              >
                <span>🔐</span>
                <span>{t.loginShort}</span>
              </button>
            )}

            {/* Flag Language Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsLangMenuOpen(v => !v)}
                className="bg-stone-50 hover:bg-stone-100 border border-stone-200 text-[#1b4332] font-bold px-2 py-1 rounded-lg text-xs flex items-center gap-1 cursor-pointer shadow-2xs transition-colors"
                title={`Language: ${currentLangOption.nativeName}`}
                aria-label={`Language: ${currentLangOption.nativeName}`}
              >
                <span className="text-sm leading-none">{currentLangOption.flag}</span>
                <span className="hidden xl:inline uppercase text-[11px]">{currentLangOption.code}</span>
                <ChevronDown className="w-3 h-3 text-stone-500" />
              </button>

              {isLangMenuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setIsLangMenuOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-44 bg-white rounded-xl shadow-xl border border-stone-200 py-1.5 z-40 text-xs flex flex-col">
                    {LANGUAGES.map(langOpt => (
                      <button
                        key={langOpt.code}
                        type="button"
                        onClick={() => {
                          handleSelectLanguage(langOpt.code);
                          setIsLangMenuOpen(false);
                        }}
                        className={`px-3 py-1.5 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          language === langOpt.code
                            ? 'bg-[#e9f5ec] text-[#1b4332] font-extrabold'
                            : 'text-stone-700 hover:bg-stone-50 font-semibold'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-base leading-none">{langOpt.flag}</span>
                          <span>{langOpt.nativeName}</span>
                        </span>
                        {language === langOpt.code && <Check className="w-3.5 h-3.5 text-emerald-700" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(v => !v)}
              className="lg:hidden px-2 py-1 rounded-lg border border-stone-300 bg-stone-50 hover:bg-stone-100 text-[#1b4332] font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
              aria-label={t.mobileMenu}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>{t.mobileMenu}</span>
            </button>
          </div>

          {/* Row 2 on mobile (< 640px), Inline Quick Actions on sm+: Install, More Apps, Plus, Next Campsite & Next Day */}
          <div className="order-3 sm:order-2 lg:order-3 w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-1.5 pt-1.5 sm:pt-0 border-t border-stone-100 sm:border-t-0">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              {!isAppInstalled && (
                <button
                  type="button"
                  onClick={handleInstallAppClick}
                  className="inline-flex bg-[#e9f5ec] hover:bg-[#d8f3dc] text-[#1b4332] border border-[#52b788]/60 font-bold px-2 sm:px-2.5 py-1 rounded-lg shadow-2xs transition-colors items-center gap-1 text-[11px] sm:text-xs cursor-pointer whitespace-nowrap"
                  title={t.installApp}
                >
                  <span>📲</span>
                  <span className="hidden sm:inline">{t.installApp}</span>
                  <span className="sm:hidden">{t.installAppShort}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setShowEcosystemModal(true);
                }}
                className="inline-flex bg-[#f4f1ea] hover:bg-[#faedcd] text-[#1b4332] border border-[#d4a373]/60 font-bold px-2 sm:px-2.5 py-1 rounded-lg transition-colors items-center gap-1 text-[11px] sm:text-xs cursor-pointer whitespace-nowrap"
                title={t.ecoModalTitle}
              >
                <span>🎪</span>
                <span className="hidden xl:inline">{t.moreApps}</span>
                <span className="xl:hidden">{t.moreAppsShort}</span>
              </button>

              {!isPlusUnlocked && (
                <button
                  type="button"
                  onClick={() => setShowPlusModal(true)}
                  className="hidden sm:inline-flex bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-stone-950 font-bold px-2.5 py-1 rounded-lg shadow-xs items-center gap-1 text-xs cursor-pointer whitespace-nowrap"
                  title={t.plusModalTitle}
                >
                  <Crown className="w-3.5 h-3.5 fill-stone-950" />
                  <span>{t.plusButton}</span>
                </button>
              )}

              {nextCampsite && canAdvanceToNextCampsite && (
                <button
                  type="button"
                  onClick={() => handleSwitchCampsite(nextCampsite.id)}
                  className="bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-500 hover:from-amber-500 hover:to-emerald-600 text-stone-950 font-extrabold px-2 sm:px-3 py-1 rounded-lg shadow-md border border-amber-300 transition-all flex items-center gap-1 text-[11px] sm:text-xs cursor-pointer whitespace-nowrap animate-pulse"
                  title={`${t.nextCampsite} (${nextCampsite.name})`}
                >
                  <span>🚀</span>
                  <span className="hidden md:inline">{t.nextCampsite}</span>
                  <span className="md:hidden">{t.nextCampsiteShort}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleNextDay}
              className="ml-auto sm:ml-0 bg-[#d4a373] hover:bg-[#bc6c25] text-white font-bold px-2.5 sm:px-3 py-1 rounded-lg shadow-xs transition-all flex items-center gap-1 active:scale-95 text-xs cursor-pointer whitespace-nowrap shrink-0"
              title={t.nextDay}
            >
              <span>{t.nextDay}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Collapsible Menu Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden mt-2 pt-2 border-t border-stone-200 max-w-7xl mx-auto flex flex-col gap-2 pb-1 animate-fade-in">
            {/* Mobile Flag Language Switcher */}
            <div className="flex items-center gap-1 flex-wrap bg-stone-50 p-1.5 rounded-xl border border-stone-200">
              {LANGUAGES.map(langOpt => (
                <button
                  key={langOpt.code}
                  type="button"
                  onClick={() => handleSelectLanguage(langOpt.code)}
                  className={`px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                    language === langOpt.code
                      ? 'bg-[#1b4332] text-white shadow-xs'
                      : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <span>{langOpt.flag}</span>
                  <span>{langOpt.nativeName}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
              <button
                onClick={() => navigateTab('camping')}
                className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'camping' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
                }`}
              >
                <TreePine className="w-3.5 h-3.5" />
                <span>{t.tabPlots}</span>
              </button>
              <button
                onClick={() => navigateTab('map')}
                className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'map' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-[#d4a373]" />
                <span>{t.tabSwitchCampsite}</span>
              </button>
              <button
                onClick={() => navigateTab('reception')}
                className={`px-2.5 py-2 rounded-xl font-semibold flex items-center justify-between cursor-pointer ${
                  activeTab === 'reception' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
                }`}
              >
                <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5" />{t.tabReception}</span>
                {guests.length > 0 && <span className="bg-[#bc6c25] text-white text-[10px] px-1.5 rounded-full">{guests.length}</span>}
              </button>
              <button
                onClick={() => navigateTab('marketing')}
                className={`px-2.5 py-2 rounded-xl font-semibold flex items-center justify-between cursor-pointer ${
                  activeTab === 'marketing' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
                }`}
              >
                <span className="flex items-center gap-1.5"><Megaphone className="w-3.5 h-3.5" />{t.tabMarketing}</span>
                {campaigns.length > 0 && <span className="bg-emerald-600 text-white text-[10px] px-1.5 rounded-full">{campaigns.length}</span>}
              </button>
              <button
                onClick={() => navigateTab('stats')}
                className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'stats' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>{t.tabStats}</span>
              </button>
              <button
                onClick={() => navigateTab('reviews')}
                className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'reviews' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{t.tabReviews} ({reviewsList.length})</span>
              </button>
              <button
                onClick={() => navigateTab('achievements')}
                className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'achievements' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>{t.tabAchievements}</span>
              </button>
              <button
                onClick={() => navigateTab('help')}
                className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'help' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
                }`}
              >
                <Info className="w-3.5 h-3.5" />
                <span>{t.tabHelp}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-stone-100 text-xs">

              {!isAppInstalled && (
                <button
                  type="button"
                  onClick={handleInstallAppClick}
                  className="bg-[#e9f5ec] hover:bg-[#d8f3dc] text-[#1b4332] border border-[#52b788]/70 font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <span>📲 {t.installApp}</span>
                </button>
              )}

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setShowEcosystemModal(true);
                }}
                className="bg-[#faedcd] text-[#1b4332] border border-[#d4a373]/60 font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <span>🎪 {t.ecoModalTitle}</span>
              </button>

              {!isPlusUnlocked && (
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setShowPlusModal(true);
                  }}
                  className="bg-amber-400 text-stone-950 font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
                >
                  <Crown className="w-3.5 h-3.5 fill-stone-950" />
                  <span>{t.plusButton} (29 {t.moneyLabel})</span>
                </button>
              )}

              <button
                onClick={toggleSound}
                className="bg-stone-100 text-stone-700 font-semibold px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{soundEnabled ? t.soundOn : t.soundOff}</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('camping');
                  setSelectedPlotId(null);
                  setTerrainEditorWarning(null);
                  setIsTerrainEditMode(v => !v);
                  setIsMobileMenuOpen(false);
                }}
                className="bg-emerald-50 text-[#1b4332] border border-emerald-200 font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <span>{t.terrainEditorBtn}</span>
              </button>

              {user ? (
                <div className="w-full bg-stone-100 border border-stone-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <span className="text-stone-700 font-bold truncate text-xs">{user.displayName || user.email}</span>
                  </div>
                  <button
                    onClick={() => {
                      handleSignOut();
                      setIsMobileMenuOpen(false);
                    }}
                    className="text-red-600 hover:underline text-xs font-bold cursor-pointer shrink-0"
                  >
                    {t.logout}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setLoginError(null);
                    setLoginInfo(null);
                    setShowLoginModal(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors text-xs"
                >
                  <span>🔐</span>
                  <span>{t.loginModalTitle}</span>
                </button>
              )}

              {isAdmin && (
                <button
                  onClick={() => {
                    setShowAdminModal(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="bg-amber-100 text-amber-900 font-bold px-2.5 py-1.5 rounded-xl cursor-pointer"
                >
                  🛡️ {t.adminPanel}
                </button>
              )}

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleRestartCurrentLevel();
                }}
                className="bg-amber-50 text-amber-900 border border-amber-300 font-semibold px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <span>{t.restartCurrentBana}</span>
              </button>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleRestartCareer();
                }}
                className="bg-red-50 text-red-700 border border-red-200 font-semibold px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.restartCareer}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Slimmed Green Status Bar: Responsive Wrap Safe (Dag/Säsong, Kassa, Betyg) */}
      <div className="bg-[#1b4332] text-white px-3 py-1.5 shadow-sm shrink-0">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between sm:justify-center gap-x-3 gap-y-0.5 sm:gap-8 text-xs sm:text-sm font-bold tabular-nums">
          <span className="whitespace-nowrap">📅 {t.dayLabel} {day} · {t.seasonLabel} {season}</span>
          <span className="whitespace-nowrap">🗺️ Bana {currentCampsite.id}/{CAMPSITES.length}</span>
          <span className="whitespace-nowrap">💰 {money.toLocaleString()} {t.moneyLabel}</span>
          <span className="whitespace-nowrap">⭐ {rating.toFixed(1)}</span>
        </div>
      </div>

      {/* Low Cash Warning Banner (< 2 000 kr) */}
      {(() => {
        const rentablePlotsCount = plots.filter(
          p => p.type === 'tent' || p.type === 'rv' || p.type === 'vip'
        ).length;
        const isLowCash = money < 2000;
        const isSoftLocked = money < 500 && rentablePlotsCount === 0;

        return (
          <>
            {isLowCash && (
              <div className="bg-amber-100 border-b border-amber-300 text-amber-950 px-3 py-1.5 text-xs font-bold shrink-0">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2 text-center">
                  <span>{t.lowCashWarning}</span>
                  {isSoftLocked && (
                    <button
                      type="button"
                      onClick={() => handleRestartCurrentLevel(true)}
                      className="bg-[#1b4332] hover:bg-[#2d6a4f] text-white px-2.5 py-0.5 rounded-lg text-[11px] font-bold shadow-xs cursor-pointer whitespace-nowrap"
                    >
                      {t.restartCurrentBana}
                    </button>
                  )}
                </div>
              </div>
            )}

            {unpaidLawnInvoice > 0 && (
              <div className="bg-red-50 border-b border-red-300 text-red-950 px-3 py-1.5 text-xs font-bold shrink-0">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2 text-center">
                  <span>
                    🧾 Obetald räkning (Gräsklippningsfirma): {unpaidLawnInvoice.toLocaleString('sv-SE')} kr · Måste betalas så fort du har {lawnInvoiceDueThreshold.toLocaleString('sv-SE')} kr på kontot.
                  </span>
                  {money >= unpaidLawnInvoice && (
                    <button
                      type="button"
                      onClick={handlePayLawnInvoice}
                      className="bg-red-700 hover:bg-red-800 text-white px-2.5 py-0.5 rounded-lg text-[11px] font-bold shadow-xs cursor-pointer whitespace-nowrap"
                    >
                      💳 Betala nu ({unpaidLawnInvoice.toLocaleString('sv-SE')} kr)
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Insufficient Funds Toast Warning */}
            {insufficientFundsWarning && (
              <div className="fixed top-24 sm:top-14 left-1/2 -translate-x-1/2 z-[60] max-w-md w-[calc(100%-1.5rem)] bg-red-600 text-white px-3.5 py-2 rounded-xl shadow-xl border border-red-400 text-xs font-bold flex items-center justify-between gap-2 animate-fade-in">
                <span>{insufficientFundsWarning}</span>
                <button
                  type="button"
                  onClick={() => setInsufficientFundsWarning(null)}
                  className="text-white/85 hover:text-white font-black px-1 cursor-pointer"
                  aria-label="Stäng varning"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Automatic Soft-Lock / Bankruptcy Helper Box (< 500 kr & 0 rentable camping plots) */}
            {isSoftLocked && !softLockDismissed && (
              <div className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
                <div className="bg-[#fefae0] rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-4 border-amber-500 flex flex-col gap-4 relative">
                  <button
                    type="button"
                    onClick={() => setSoftLockDismissed(true)}
                    className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-stone-500 hover:text-stone-800 font-bold flex items-center justify-center shadow-xs border border-stone-200 cursor-pointer"
                    aria-label="Stäng"
                  >
                    ✕
                  </button>

                  <div className="flex items-center gap-3 pr-8">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-2xl shrink-0">
                      💸
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-[#1b4332]">Pengarna har tagit slut!</h3>
                      <p className="text-xs text-stone-600">
                        Kassa: <strong>{money.toLocaleString()} kr</strong> · Uthyrbara campingtomter: <strong>0</strong>
                      </p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-stone-700 bg-white p-3.5 rounded-2xl border border-amber-200 leading-relaxed">
                    Du har under <strong>500 kr</strong> kvar i kassan och inga uthyrbara tält- eller ställplatser byggda ännu. Starta om nuvarande bana för att börja fräscht med ren originalkarta och full startkassa!
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => handleRestartCurrentLevel(true)}
                      className="flex-1 bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-2.5 px-4 rounded-xl shadow-sm transition-colors text-xs sm:text-sm cursor-pointer"
                    >
                      🔄 Starta om nuvarande bana
                    </button>
                    <button
                      type="button"
                      onClick={() => setSoftLockDismissed(true)}
                      className="bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 font-semibold py-2.5 px-4 rounded-xl text-xs sm:text-sm cursor-pointer"
                    >
                      Stanna kvar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto w-full p-2 sm:p-3 pb-6 lg:pb-3 flex-1 min-h-0 flex flex-col gap-2.5 lg:overflow-y-auto">
        {/* Quick Mobile/Tablet Navigation Tabs on Non-Map Screens */}
        {activeTab !== 'camping' && (
          <nav
            aria-label="Mobilnavigering"
            className="lg:hidden bg-white rounded-2xl shadow-xs border border-stone-200 p-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs"
          >
            <button
              type="button"
              onClick={() => navigateTab('camping')}
              className="px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer bg-stone-100 text-[#2b3a32] hover:bg-stone-200"
            >
              <TreePine className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.tabPlots}</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTab('map')}
              className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'map' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-[#d4a373] shrink-0" />
              <span className="truncate">{t.tabSwitchCampsite}</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTab('reception')}
              className={`px-2.5 py-2 rounded-xl font-semibold flex items-center justify-between gap-1 cursor-pointer ${
                activeTab === 'reception' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.tabReception}</span>
              </span>
              {guests.length > 0 && <span className="bg-[#bc6c25] text-white text-[10px] px-1.5 rounded-full shrink-0">{guests.length}</span>}
            </button>
            <button
              type="button"
              onClick={() => navigateTab('marketing')}
              className={`px-2.5 py-2 rounded-xl font-semibold flex items-center justify-between gap-1 cursor-pointer ${
                activeTab === 'marketing' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Megaphone className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.tabMarketing}</span>
              </span>
              {campaigns.length > 0 && <span className="bg-emerald-600 text-white text-[10px] px-1.5 rounded-full shrink-0">{campaigns.length}</span>}
            </button>
            <button
              type="button"
              onClick={() => navigateTab('stats')}
              className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'stats' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.tabStats}</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTab('reviews')}
              className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'reviews' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.tabReviews} ({reviewsList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTab('achievements')}
              className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'achievements' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
              }`}
            >
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.tabAchievements}</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTab('help')}
              className={`px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'help' ? 'bg-[#1b4332] text-white' : 'bg-stone-100 text-[#2b3a32]'
              }`}
            >
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.tabHelp}</span>
            </button>
          </nav>
        )}

        {activeTab === 'camping' && (
          <div className="w-full flex flex-col gap-2.5">
            {/* Full-Screen Dynamic Camping Map */}
            <div className="w-full bg-white rounded-2xl shadow-sm border border-stone-200 p-2 sm:p-3 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-1.5">
                <div className="min-w-0 flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-[#1b4332] truncate">
                    {currentCampsite.name} ({currentCampsite.location})
                  </h2>
                  <span className="hidden md:inline text-[11px] text-stone-400">
                    {t.clickToBuildHint}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {nextCampsite && canAdvanceToNextCampsite && (
                    <button
                      onClick={() => handleSwitchCampsite(nextCampsite.id)}
                      className="bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-500 hover:from-amber-500 hover:to-emerald-600 text-stone-950 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border border-amber-300 shadow-sm cursor-pointer flex items-center gap-1 animate-pulse"
                    >
                      <span>🚀 {t.nextCampsite}</span>
                    </button>
                  )}
                  {isOnFinalCampsite && !allCampsitesCompletedInSeason && (
                    <span className="text-[11px] font-bold text-[#1b4332] bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-lg tabular-nums">
                      🎯 Finalmål: {finalLevelReqMoney.toLocaleString()} {t.moneyLabel} · {finalLevelReqRating.toFixed(1)} ⭐
                      {missingCampsitesInSeason.length > 1 ? ` (${completedCampsiteIds.length}/${CAMPSITES.length} banor klara)` : ''}
                    </span>
                  )}
                  {allCampsitesCompletedInSeason && (
                    <button
                      type="button"
                      onClick={() => setShowVictoryModal(true)}
                      className="bg-gradient-to-r from-amber-400 to-emerald-500 hover:from-amber-500 hover:to-emerald-600 text-stone-950 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border border-amber-300 shadow-sm cursor-pointer flex items-center gap-1"
                    >
                      <span>🏆 Starta Säsong {season + 1}</span>
                    </button>
                  )}
                  <div className="hidden xl:flex items-center gap-2 text-[11px] text-stone-600">
                    <span>🟩 {t.grassLabel}</span>
                    <span>🏖️ {t.beachLabel}</span>
                    <span>🌊 {t.waterLabel}</span>
                    <span>🛣️ {t.roadLabel}</span>
                    <span>🌲 {t.forestLabel}</span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedPlotId(null);
                      setTerrainEditorWarning(null);
                      setIsTerrainEditMode(v => !v);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer shadow-xs ${
                      isTerrainEditMode
                        ? 'bg-amber-500 text-stone-950 border-amber-600'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-[#1b4332] border-emerald-300'
                    }`}
                  >
                    {isTerrainEditMode ? t.exitTerrainEditorBtn : t.terrainEditorBtn}
                  </button>
                </div>
              </div>

              {/* Public Terrain Editor Toolbar (Available to ALL players with clear landscaping costs) */}
              {isTerrainEditMode && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 flex flex-col gap-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(
                        [
                          { key: 'grass' as TerrainType, priceHint: `800 / 2 500 ${t.moneyLabel}` },
                          { key: 'road' as TerrainType, priceHint: `600 ${t.moneyLabel}` },
                          { key: 'water' as TerrainType, priceHint: `1 500 ${t.moneyLabel}` },
                          { key: 'forest' as TerrainType, priceHint: `400 ${t.moneyLabel}` },
                          { key: 'beach' as TerrainType, priceHint: `700 ${t.moneyLabel}` }
                        ]
                      ).map(({ key: tKey, priceHint }) => {
                        const meta = TERRAIN_META[tKey];
                        const active = activeTerrainBrush === tKey;
                        return (
                          <button
                            key={tKey}
                            onClick={() => {
                              setActiveTerrainBrush(tKey);
                              setTerrainEditorWarning(null);
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] cursor-pointer transition-all flex items-center gap-1.5 ${
                              active
                                ? `${meta.brushBg} ring-2 ring-[#1b4332] shadow-xs`
                                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                            }`}
                          >
                            <span>{meta.emoji}</span>
                            <span>{getTerrainLabel(tKey)}</span>
                            <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${active ? 'bg-black/15' : 'bg-stone-100 text-stone-600'}`}>
                              {priceHint}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isAdmin && (
                        <>
                          <button
                            onClick={handleCopyTerrainArray}
                            className="bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold px-2.5 py-1 rounded-lg text-[11px] cursor-pointer shadow-xs transition-colors"
                          >
                            {terrainCopied ? '✓ Kopierad!' : '📋 Kopiera terräng-array'}
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Återställa ${currentCampsite.location}s terräng till standardkartan?`)) {
                                const resetTerrain = resolveCampsiteGrid(currentCampsite).terrain;
                                activeTerrainRef.current = resetTerrain;
                                try {
                                  localStorage.removeItem(getSiteGridStorageKey(currentCampsite.id));
                                } catch (e) {}
                                setTerrainBySite(prev => ({
                                  ...prev,
                                  [currentCampsite.id]: resetTerrain
                                }));
                                setPlots(createInitialPlotsForCampsite(currentCampsite.cols, currentCampsite.rows, resetTerrain));
                              }
                            }}
                            className="bg-white hover:bg-stone-100 text-stone-600 border border-stone-300 font-semibold px-2 py-1 rounded-lg text-[11px] cursor-pointer"
                            title="Återställ standardterräng (Admin)"
                          >
                            ↺
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => {
                          setIsTerrainEditMode(false);
                          setTerrainEditorWarning(null);
                        }}
                        className="bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold px-2.5 py-1 rounded-lg text-[11px] cursor-pointer"
                      >
                        {t.exitTerrainEditorBtn}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-950/85 border-t border-amber-200/80 pt-1.5">
                    <span>
                      <strong>Prislista:</strong> Väg→Gräs <strong>800 kr</strong> · Gräs→Väg <strong>600 kr</strong> · Vatten→Gräs (bygga ö) <strong>2 500 kr</strong> · Gräs→Vatten/Damm <strong>1 500 kr</strong> · Skog <strong>400 kr</strong>
                    </span>
                    {hoveredTerrainPlotId !== null && (() => {
                      const fromT = activeTerrain[hoveredTerrainPlotId] ?? 'grass';
                      const hoverCost = getTerrainChangeCost(fromT, activeTerrainBrush);
                      return fromT !== activeTerrainBrush ? (
                        <span className="font-bold text-[#1b4332] bg-white px-2 py-0.5 rounded-md border border-amber-300 shrink-0">
                          {TERRAIN_META[fromT].label} → {TERRAIN_META[activeTerrainBrush].label}: {hoverCost.toLocaleString()} kr
                        </span>
                      ) : null;
                    })()}
                  </div>

                  {terrainEditorWarning && (
                    <div className="bg-red-50 border border-red-300 text-red-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold flex items-center justify-between gap-2">
                      <span>{terrainEditorWarning}</span>
                      <button
                        type="button"
                        onClick={() => setTerrainEditorWarning(null)}
                        className="text-red-600 hover:text-red-900 font-bold cursor-pointer px-1"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Unified Map & Grid Area (Single Source of Truth in both Editor & Play Mode) */}
              <div
                key={`map-grid-${currentCampsite.id}`}
                ref={mapGridRef}
                className={`relative w-full mx-auto rounded-xl overflow-hidden select-none ${
                  currentCampsite.backgroundImage
                    ? 'shadow-md border border-stone-300 bg-[#1f4959]'
                    : 'shadow-sm border border-stone-200 bg-gradient-to-br from-emerald-950/90 via-[#1b4332] to-emerald-900'
                }`}
                style={{
                  aspectRatio: `${activeGrid.cols} / ${activeGrid.rows}`,
                  maxWidth: `calc(max(220px, 100dvh - ${isTerrainEditMode ? 245 : 145}px) * ${activeGrid.cols / activeGrid.rows})`
                }}
              >
                {currentCampsite.backgroundImage && (
                  <img
                    src={currentCampsite.backgroundImage}
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fallback && currentCampsite.backgroundFallbackImage) {
                        target.dataset.fallback = '1';
                        target.src = currentCampsite.backgroundFallbackImage;
                      }
                    }}
                    alt={`Topografisk karta över ${currentCampsite.name}, ${currentCampsite.location}`}
                    className="w-full h-full object-cover pointer-events-none select-none"
                    draggable={false}
                  />
                )}

                <div
                  className="absolute inset-0 grid"
                  style={{
                    gridTemplateColumns: `repeat(${activeGrid.cols}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${activeGrid.rows}, minmax(0, 1fr))`
                  }}
                >
                  {(() => {
                    const originalTerrainArr = resolveCampsiteGrid(currentCampsite).terrain;
                    return plots.slice(0, activeGrid.total).map(plot => {
                    const terrain = activeTerrain[plot.id] ?? 'grass';
                    const origTerrain = originalTerrainArr[plot.id] ?? 'grass';
                    const isTerrainModified = terrain !== origTerrain;
                    const terrainMeta = TERRAIN_META[terrain];
                    const isMowZone = isMowButtonZoneCell(plot.id, activeGrid.cols, activeGrid.rows);
                    const isBlockedTerrain = terrain === 'road' || terrain === 'forest';
                    const isSelected = !isMowZone && selectedPlotId === plot.id;
                    const occupant = guests.find(g => g.plotId === plot.id);
                    const rowNum = Math.floor(plot.id / activeGrid.cols) + 1;
                    const colNum = (plot.id % activeGrid.cols) + 1;
                    const coordLabel = `R${rowNum}:K${colNum}`;
                    const hasBgImage = Boolean(currentCampsite.backgroundImage);

                    const topNeighbor = rowNum > 1 ? activeTerrain[plot.id - activeGrid.cols] : null;
                    const bottomNeighbor = rowNum < activeGrid.rows ? activeTerrain[plot.id + activeGrid.cols] : null;
                    const leftNeighbor = colNum > 1 ? activeTerrain[plot.id - 1] : null;
                    const rightNeighbor = colNum < activeGrid.cols ? activeTerrain[plot.id + 1] : null;

                    const topLeftNeighbor = rowNum > 1 && colNum > 1 ? activeTerrain[plot.id - activeGrid.cols - 1] : null;
                    const topRightNeighbor = rowNum > 1 && colNum < activeGrid.cols ? activeTerrain[plot.id - activeGrid.cols + 1] : null;
                    const bottomLeftNeighbor = rowNum < activeGrid.rows && colNum > 1 ? activeTerrain[plot.id + activeGrid.cols - 1] : null;
                    const bottomRightNeighbor = rowNum < activeGrid.rows && colNum < activeGrid.cols ? activeTerrain[plot.id + activeGrid.cols + 1] : null;

                    const topWater = topNeighbor === 'water';
                    const bottomWater = bottomNeighbor === 'water';
                    const leftWater = leftNeighbor === 'water';
                    const rightWater = rightNeighbor === 'water';

                    // Land borders around water (map boundary null is treated as continuing water)
                    const waterLandTop = topNeighbor !== null && !topWater;
                    const waterLandBottom = bottomNeighbor !== null && !bottomWater;
                    const waterLandLeft = leftNeighbor !== null && !leftWater;
                    const waterLandRight = rightNeighbor !== null && !rightWater;
                    const isIsolatedPond = terrain === 'water' && !topWater && !bottomWater && !leftWater && !rightWater;

                    // Water borders around grass/islands
                    const shoreTop = terrain === 'grass' && topWater;
                    const shoreBottom = terrain === 'grass' && bottomWater;
                    const shoreLeft = terrain === 'grass' && leftWater;
                    const shoreRight = terrain === 'grass' && rightWater;
                    const isIslandCell = shoreTop || shoreBottom || shoreLeft || shoreRight;
                    const isSingleIsolatedIsland = shoreTop && shoreBottom && shoreLeft && shoreRight;

                    // Road auto-tiling neighbors
                    const roadTop = topNeighbor === 'road';
                    const roadBottom = bottomNeighbor === 'road';
                    const roadLeft = leftNeighbor === 'road';
                    const roadRight = rightNeighbor === 'road';

                    const autoTileMeta = terrainAutoTileMeta[plot.id];
                    const surroundGrassStyle =
                      origTerrain === 'beach'
                        ? 'linear-gradient(145deg, #f3d999 0%, #e7c677 100%)'
                        : 'linear-gradient(145deg, #569d3b 0%, #3f7e29 55%, #4d9133 100%)';

                    let builtEmoji: string | null = null;
                    let builtTitle = terrainMeta.label;
                    let builtBadgeBg = 'bg-white/90 text-[#1b4332] border-stone-300';

                    if (plot.type === 'tent') {
                      builtEmoji = '⛺';
                      builtTitle = 'Enkel tältplats';
                      builtBadgeBg = 'bg-[#d8f3dc]/95 text-[#1b4332] border-[#588157]';
                    } else if (plot.type === 'rv') {
                      builtEmoji = '🚐';
                      builtTitle = 'Ställplats med elstolpe';
                      builtBadgeBg = 'bg-blue-50/95 text-blue-900 border-blue-400';
                    } else if (plot.type === 'vip') {
                      builtEmoji = '👑';
                      builtTitle = 'VIP-ställplats';
                      builtBadgeBg = 'bg-cyan-50/95 text-cyan-900 border-yellow-400';
                    } else if (plot.type === 'service') {
                      const dirtMeta = getServiceDirtMeta(serviceDirtDays);
                      builtEmoji = '🚿';
                      builtTitle = `Servicehus & toalett · ${dirtMeta.label}`;
                      builtBadgeBg = dirtMeta.badgeBg;
                    } else if (plot.type === 'kiosk') {
                      builtEmoji = '🍦';
                      builtTitle = 'Glasskiosk';
                      builtBadgeBg = 'bg-pink-50/95 text-pink-900 border-pink-400';
                    } else if (plot.type === 'sauna') {
                      builtEmoji = '🔥';
                      builtTitle = 'Vedeldad Bastuflotte';
                      builtBadgeBg = 'bg-orange-50/95 text-orange-900 border-orange-400';
                    } else if (plot.type === 'golf') {
                      builtEmoji = '⛳';
                      builtTitle = 'Äventyrsgolfbana';
                      builtBadgeBg = 'bg-green-50/95 text-green-900 border-green-400';
                    } else if (plot.type === 'restaurant') {
                      builtEmoji = '🍽️';
                      builtTitle = 'Campingrestaurang';
                      builtBadgeBg = 'bg-red-50/95 text-red-900 border-red-400';
                    } else if (plot.type === 'pub') {
                      builtEmoji = '🍺';
                      builtTitle = 'Campingpub (18+)';
                      builtBadgeBg = 'bg-amber-100/95 text-amber-950 border-amber-500';
                    } else if (plot.type === 'shellfish') {
                      builtEmoji = '🦞';
                      builtTitle = 'Skaldjursrestaurang (Plus)';
                      builtBadgeBg = 'bg-amber-100/95 text-amber-950 border-yellow-400';
                    } else if (plot.type === 'spa') {
                      builtEmoji = '♨️';
                      builtTitle = 'Fjäll-Spa (Plus)';
                      builtBadgeBg = 'bg-teal-50/95 text-teal-950 border-yellow-400';
                    } else if (plot.type === 'pier') {
                      builtEmoji = '🪵';
                      builtTitle = 'Brygga';
                      builtBadgeBg = 'bg-amber-50/95 text-amber-900 border-amber-500';
                    } else if (plot.type === 'canoe') {
                      builtEmoji = '🛶';
                      builtTitle = 'Kanotuthyrning';
                      builtBadgeBg = 'bg-sky-50/95 text-sky-900 border-sky-400';
                    } else if (plot.type === 'beachvolley') {
                      builtEmoji = '🏐';
                      builtTitle = 'Beachvolleyplan';
                      builtBadgeBg = 'bg-amber-50/95 text-amber-900 border-amber-400';
                    }

                    const isBuildableMode = selectedPlotId !== null;
                    const nonImageBaseTint =
                      terrain === 'water'
                        ? 'bg-sky-600/75'
                        : terrain === 'beach'
                        ? 'bg-amber-200/85'
                        : terrain === 'road'
                        ? 'bg-stone-600/85'
                        : terrain === 'forest'
                        ? 'bg-green-950/75'
                        : 'bg-emerald-700/45';

                    const cellStateClasses = isMowZone
                      ? `${hasBgImage ? 'border border-transparent' : nonImageBaseTint} cursor-default pointer-events-none`
                      : isTerrainEditMode
                      ? `${isTerrainModified ? '' : terrainMeta.overlayTint} border border-dashed border-white/75 hover:brightness-110`
                      : isBlockedTerrain
                      ? `${hasBgImage ? 'border border-transparent' : nonImageBaseTint} hover:bg-red-500/45 hover:border-2 hover:border-dashed hover:border-red-400 cursor-not-allowed`
                      : isSelected
                      ? `${hasBgImage ? 'bg-white/20' : nonImageBaseTint} border-2 border-yellow-300 ring-2 ring-[#d4a373] z-20`
                      : isBuildableMode
                      ? `${hasBgImage ? 'border border-dashed border-white/25 hover:border-white/90 hover:bg-white/15' : `${nonImageBaseTint} hover:border-white/90 hover:bg-white/15`}`
                      : `${hasBgImage ? 'border border-transparent hover:border hover:border-dashed hover:border-white/85 hover:bg-white/15' : `${nonImageBaseTint} hover:border-white/80 hover:brightness-110`}`;

                    return (
                      <button
                        key={plot.id}
                        data-plot-id={plot.id}
                        type="button"
                        disabled={isMowZone}
                        tabIndex={isMowZone ? -1 : 0}
                        aria-hidden={isMowZone ? true : undefined}
                        onMouseDown={() => {
                          if (isMowZone) return;
                          if (isTerrainEditMode) {
                            setIsPaintingTerrain(true);
                            paintTerrainCell(plot.id);
                          }
                        }}
                        onMouseEnter={() => {
                          if (isMowZone) {
                            if (hoveredTerrainPlotId !== null) setHoveredTerrainPlotId(null);
                            return;
                          }
                          if (isTerrainEditMode) {
                            setHoveredTerrainPlotId(plot.id);
                            if (isPaintingTerrain) {
                              paintTerrainCell(plot.id);
                            }
                          }
                        }}
                        onMouseLeave={() => {
                          if (isTerrainEditMode && hoveredTerrainPlotId === plot.id) {
                            setHoveredTerrainPlotId(null);
                          }
                        }}
                        onClick={() => {
                          if (isMowZone) return;
                          if (!isTerrainEditMode) {
                            setSelectedPlotId(prev => (prev === plot.id ? null : plot.id));
                          }
                        }}
                        className={`group relative w-full h-full flex items-center justify-center transition-all ${isMowZone ? '' : 'cursor-pointer'} ${cellStateClasses}`}
                        title={
                          isMowZone
                            ? undefined
                            : isBlockedTerrain && !isTerrainEditMode
                            ? `Ruta #${plot.id + 1} (${coordLabel} · ${terrainMeta.label}): Går ej att bygga här`
                            : `Ruta #${plot.id + 1} (${coordLabel} · ${terrainMeta.label}): ${builtTitle}`
                        }
                      >
                        {/* Real-Time Auto-Tiled Terrain Override Layer (completely covers old background graphic when edited) */}
                        {(isTerrainModified || !hasBgImage) && (
                          <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                            {/* GRASS (including organic rounded islands in water with sandy shoreline) */}
                            {terrain === 'grass' && (
                              <div
                                className="absolute"
                                style={{
                                  top: shoreTop ? '2px' : '0px',
                                  bottom: shoreBottom ? '2px' : '0px',
                                  left: shoreLeft ? '2px' : '0px',
                                  right: shoreRight ? '2px' : '0px',
                                  borderRadius: isSingleIsolatedIsland
                                    ? '42% 58% 48% 52% / 48% 44% 56% 50%'
                                    : undefined,
                                  borderTopLeftRadius: !isSingleIsolatedIsland && shoreTop && shoreLeft ? '18px' : undefined,
                                  borderTopRightRadius: !isSingleIsolatedIsland && shoreTop && shoreRight ? '18px' : undefined,
                                  borderBottomLeftRadius: !isSingleIsolatedIsland && shoreBottom && shoreLeft ? '18px' : undefined,
                                  borderBottomRightRadius: !isSingleIsolatedIsland && shoreBottom && shoreRight ? '18px' : undefined,
                                  background: 'linear-gradient(145deg, #5da741 0%, #41842b 58%, #4e9635 100%)',
                                  borderTop: shoreTop ? '3.5px solid #edd296' : undefined,
                                  borderBottom: shoreBottom ? '3.5px solid #edd296' : undefined,
                                  borderLeft: shoreLeft ? '3.5px solid #edd296' : undefined,
                                  borderRight: shoreRight ? '3.5px solid #edd296' : undefined,
                                  boxShadow: isIslandCell
                                    ? 'inset 0 0 0 1.5px rgba(245, 226, 174, 0.35), 0 0 0 1.5px rgba(186, 230, 253, 0.45)'
                                    : undefined
                                }}
                              >
                                {/* Concave inner corner sandy beach rounding on multi-tile L-shaped islands */}
                                {!shoreTop && !shoreLeft && topLeftNeighbor === 'water' && (
                                  <div
                                    className="absolute top-0 left-0 w-2.5 h-2.5"
                                    style={{
                                      background: '#0284c7',
                                      borderBottomRightRadius: '10px',
                                      borderRight: '2.5px solid #edd296',
                                      borderBottom: '2.5px solid #edd296'
                                    }}
                                  />
                                )}
                                {!shoreTop && !shoreRight && topRightNeighbor === 'water' && (
                                  <div
                                    className="absolute top-0 right-0 w-2.5 h-2.5"
                                    style={{
                                      background: '#0284c7',
                                      borderBottomLeftRadius: '10px',
                                      borderLeft: '2.5px solid #edd296',
                                      borderBottom: '2.5px solid #edd296'
                                    }}
                                  />
                                )}
                                {!shoreBottom && !shoreLeft && bottomLeftNeighbor === 'water' && (
                                  <div
                                    className="absolute bottom-0 left-0 w-2.5 h-2.5"
                                    style={{
                                      background: '#0284c7',
                                      borderTopRightRadius: '10px',
                                      borderRight: '2.5px solid #edd296',
                                      borderTop: '2.5px solid #edd296'
                                    }}
                                  />
                                )}
                                {!shoreBottom && !shoreRight && bottomRightNeighbor === 'water' && (
                                  <div
                                    className="absolute bottom-0 right-0 w-2.5 h-2.5"
                                    style={{
                                      background: '#0284c7',
                                      borderTopLeftRadius: '10px',
                                      borderLeft: '2.5px solid #edd296',
                                      borderTop: '2.5px solid #edd296'
                                    }}
                                  />
                                )}

                                {/* Subtle organic grass tufts & meadow wildflowers */}
                                <svg viewBox="0 0 100 100" className="w-full h-full opacity-55">
                                  <path
                                    d="M22 68 Q20 56 17 50 M22 68 Q24 55 27 52"
                                    stroke="#86efac"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    fill="none"
                                  />
                                  <path
                                    d="M72 34 Q70 24 67 19 M72 34 Q75 23 78 20"
                                    stroke="#a3e635"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    fill="none"
                                  />
                                  {plot.id % 3 === 0 && (
                                    <circle cx="38" cy="28" r="2.4" fill="#fef08a" opacity="0.85" />
                                  )}
                                  {plot.id % 4 === 1 && (
                                    <circle cx="74" cy="72" r="2.1" fill="#ffffff" opacity="0.75" />
                                  )}
                                </svg>
                              </div>
                            )}

                            {/* WATER (isolated organic forest pond OR seamless connected lake with natural shore) */}
                            {terrain === 'water' && (
                              <>
                                {/* Surrounding meadow/sand base so rounded outer corners reveal natural ground */}
                                {(isIsolatedPond || waterLandTop || waterLandBottom || waterLandLeft || waterLandRight) && (
                                  <div
                                    className="absolute inset-0"
                                    style={{ background: surroundGrassStyle }}
                                  />
                                )}

                                {isIsolatedPond ? (
                                  <div
                                    className="absolute inset-[3.5px]"
                                    style={{
                                      borderRadius: '44% 56% 50% 48% / 52% 44% 56% 48%',
                                      background: 'radial-gradient(circle at 38% 35%, #38bdf8 0%, #0284c7 60%, #0369a1 100%)',
                                      border: '2.5px solid #e3c78d',
                                      boxShadow: 'inset 0 0 0 2px rgba(186, 230, 253, 0.45), 0 1px 2px rgba(0, 0, 0, 0.25)'
                                    }}
                                  >
                                    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
                                      {/* River pebbles on upper-left bank */}
                                      <ellipse cx="18" cy="20" rx="5.5" ry="3.5" fill="#9ca3af" stroke="#6b7280" strokeWidth="1" />
                                      <ellipse cx="27" cy="14" rx="4" ry="2.6" fill="#d6d3d1" stroke="#78716c" strokeWidth="0.9" />
                                      {/* Animated pond shimmer waves */}
                                      <path
                                        d="M32 45 Q46 39 60 45"
                                        stroke="#e0f2fe"
                                        strokeWidth="2.8"
                                        strokeLinecap="round"
                                        fill="none"
                                        className="animate-water-shimmer"
                                      />
                                      <path
                                        d="M40 62 Q52 57 65 62"
                                        stroke="#bae6fd"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        fill="none"
                                        className="animate-water-shimmer"
                                        style={{ animationDelay: '1.1s' }}
                                      />
                                      {/* Swaying lakeside reeds */}
                                      <g className="animate-reed-sway">
                                        <path d="M78 86 Q74 70 72 58" stroke="#365314" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                                        <path d="M83 88 Q84 71 88 60" stroke="#4d7c0f" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                                        <rect x="70.5" y="55" width="3.2" height="8" rx="1.6" fill="#713f12" />
                                      </g>
                                    </svg>
                                  </div>
                                ) : (
                                  <div
                                    className="absolute"
                                    style={{
                                      top: waterLandTop ? '3px' : '0px',
                                      bottom: waterLandBottom ? '3px' : '0px',
                                      left: waterLandLeft ? '3px' : '0px',
                                      right: waterLandRight ? '3px' : '0px',
                                      borderTopLeftRadius: waterLandTop && waterLandLeft ? '16px' : '0px',
                                      borderTopRightRadius: waterLandTop && waterLandRight ? '16px' : '0px',
                                      borderBottomLeftRadius: waterLandBottom && waterLandLeft ? '16px' : '0px',
                                      borderBottomRightRadius: waterLandBottom && waterLandRight ? '16px' : '0px',
                                      background: 'linear-gradient(145deg, #0ea5e9 0%, #0284c7 55%, #0369a1 100%)',
                                      borderTop: waterLandTop ? '2.5px solid #e3c78d' : undefined,
                                      borderBottom: waterLandBottom ? '2.5px solid #e3c78d' : undefined,
                                      borderLeft: waterLandLeft ? '2.5px solid #e3c78d' : undefined,
                                      borderRight: waterLandRight ? '2.5px solid #e3c78d' : undefined
                                    }}
                                  >
                                    {/* Concave inner shoreline curves where lake bends around a land corner */}
                                    {topWater && leftWater && topLeftNeighbor !== null && topLeftNeighbor !== 'water' && (
                                      <div
                                        className="absolute top-0 left-0 w-2.5 h-2.5"
                                        style={{
                                          background: '#488c31',
                                          borderBottomRightRadius: '10px',
                                          borderRight: '2.5px solid #e3c78d',
                                          borderBottom: '2.5px solid #e3c78d'
                                        }}
                                      />
                                    )}
                                    {topWater && rightWater && topRightNeighbor !== null && topRightNeighbor !== 'water' && (
                                      <div
                                        className="absolute top-0 right-0 w-2.5 h-2.5"
                                        style={{
                                          background: '#488c31',
                                          borderBottomLeftRadius: '10px',
                                          borderLeft: '2.5px solid #e3c78d',
                                          borderBottom: '2.5px solid #e3c78d'
                                        }}
                                      />
                                    )}
                                    {bottomWater && leftWater && bottomLeftNeighbor !== null && bottomLeftNeighbor !== 'water' && (
                                      <div
                                        className="absolute bottom-0 left-0 w-2.5 h-2.5"
                                        style={{
                                          background: '#488c31',
                                          borderTopRightRadius: '10px',
                                          borderRight: '2.5px solid #e3c78d',
                                          borderTop: '2.5px solid #e3c78d'
                                        }}
                                      />
                                    )}
                                    {bottomWater && rightWater && bottomRightNeighbor !== null && bottomRightNeighbor !== 'water' && (
                                      <div
                                        className="absolute bottom-0 right-0 w-2.5 h-2.5"
                                        style={{
                                          background: '#488c31',
                                          borderTopLeftRadius: '10px',
                                          borderLeft: '2.5px solid #e3c78d',
                                          borderTop: '2.5px solid #e3c78d'
                                        }}
                                      />
                                    )}

                                    <svg viewBox="0 0 100 100" className="w-full h-full">
                                      <path
                                        d="M28 50 Q48 44 68 50"
                                        stroke="#bae6fd"
                                        strokeWidth="2.4"
                                        strokeLinecap="round"
                                        fill="none"
                                        className="animate-water-shimmer"
                                        style={{ animationDelay: `${(plot.id % 4) * 0.55}s` }}
                                      />
                                      {waterLandTop && plot.id % 2 === 0 && (
                                        <g className="animate-reed-sway">
                                          <path d="M22 14 Q20 6 18 2" stroke="#365314" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                                          <path d="M27 15 Q28 7 31 3" stroke="#4d7c0f" strokeWidth="2" strokeLinecap="round" fill="none" />
                                        </g>
                                      )}
                                      {waterLandBottom && plot.id % 3 === 1 && (
                                        <>
                                          <ellipse cx="70" cy="90" rx="5" ry="3" fill="#9ca3af" />
                                          <ellipse cx="79" cy="92" rx="3.5" ry="2.2" fill="#d6d3d1" />
                                        </>
                                      )}
                                    </svg>
                                  </div>
                                )}
                              </>
                            )}

                            {/* ROAD (seamless auto-tiled gravel connectors) */}
                            {terrain === 'road' && (
                              <div
                                className="absolute inset-0"
                                style={{
                                  background: 'linear-gradient(145deg, #c2b6a6 0%, #a59888 55%, #b2a696 100%)',
                                  borderTop: !roadTop ? '1.5px solid rgba(107, 94, 78, 0.45)' : undefined,
                                  borderBottom: !roadBottom ? '1.5px solid rgba(107, 94, 78, 0.45)' : undefined,
                                  borderLeft: !roadLeft ? '1.5px solid rgba(107, 94, 78, 0.45)' : undefined,
                                  borderRight: !roadRight ? '1.5px solid rgba(107, 94, 78, 0.45)' : undefined
                                }}
                              >
                                <div className="w-full h-full flex items-center justify-center opacity-40 text-[9px] text-stone-700">
                                  · · ·
                                </div>
                              </div>
                            )}

                            {/* FOREST */}
                            {terrain === 'forest' && (
                              <div
                                className="absolute inset-0 flex items-center justify-center"
                                style={{
                                  background: 'linear-gradient(145deg, #1b4332 0%, #143326 60%, #24523b 100%)'
                                }}
                              >
                                <span className="text-sm sm:text-lg drop-shadow">🌲</span>
                              </div>
                            )}

                            {/* BEACH (auto-tiled shoreline foam when bordering water) */}
                            {terrain === 'beach' && (
                              <div
                                className="absolute inset-0"
                                style={{
                                  background: 'linear-gradient(145deg, #f3d999 0%, #e9c46a 60%, #dfc075 100%)',
                                  borderTop: topWater ? '3px solid rgba(186, 230, 253, 0.7)' : undefined,
                                  borderBottom: bottomWater ? '3px solid rgba(186, 230, 253, 0.7)' : undefined,
                                  borderLeft: leftWater ? '3px solid rgba(186, 230, 253, 0.7)' : undefined,
                                  borderRight: rightWater ? '3px solid rgba(186, 230, 253, 0.7)' : undefined
                                }}
                              />
                            )}
                          </div>
                        )}

                        {/* Wooden footbridge / spång connecting islands to mainland or dock */}
                        {autoTileMeta && (
                          <BridgePlanksOverlay
                            shoreBridgeDir={autoTileMeta.shoreBridgeDir}
                            waterBridgeSegments={autoTileMeta.waterBridgeSegments}
                            waterPierFromDir={autoTileMeta.waterPierFromDir}
                          />
                        )}

                        {isTerrainEditMode && !isMowZone && (
                          <span className="absolute top-0.5 left-0.5 z-10 text-[7px] sm:text-[8px] font-mono leading-none text-white/90 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] pointer-events-none">
                            {coordLabel}
                          </span>
                        )}

                        {animatingPlotId === plot.id && (
                          <div className="absolute inset-0 bg-black/35 backdrop-blur-xs flex items-center justify-center z-30 animate-pop">
                            <span className="text-lg sm:text-2xl animate-hammer">🔨</span>
                          </div>
                        )}

                        {isMowingAnimation && activeMowPlotId === plot.id && (
                          <div className="absolute inset-0 bg-emerald-400/90 flex items-center justify-center z-40 border border-white animate-bounce rounded-sm">
                            <span className="text-sm sm:text-lg">🚜</span>
                          </div>
                        )}

                        {!isTerrainEditMode && !isMowZone && isBlockedTerrain && (
                          <>
                            {!hasBgImage && !isTerrainModified && (
                              <span className="text-xs sm:text-base opacity-70 group-hover:opacity-0 transition-opacity pointer-events-none z-10">
                                {terrainMeta.emoji}
                              </span>
                            )}
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex flex-col items-center justify-center z-20 px-0.5">
                              <span className="text-[10px] sm:text-xs leading-none">🚫</span>
                              <span className="bg-red-700/95 text-white text-[7px] sm:text-[8px] font-bold px-1 py-0.5 rounded shadow leading-tight text-center whitespace-nowrap">
                                Går ej att bygga här
                              </span>
                            </span>
                          </>
                        )}

                        {!isTerrainEditMode && !isMowZone && !isBlockedTerrain && !hasBgImage && !builtEmoji && (
                          <span className="text-xs sm:text-base opacity-80 pointer-events-none">
                            {plot.type === 'overgrown' && terrain === 'grass'
                              ? '🌿'
                              : terrain === 'water'
                              ? '🌊'
                              : terrain === 'beach'
                              ? '🏖️'
                              : '🟩'}
                          </span>
                        )}

                        {!isTerrainEditMode && !isMowZone && hasBgImage && terrain === 'grass' && plot.type === 'overgrown' && (
                          <span
                            className="text-[10px] sm:text-xs opacity-75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] pointer-events-none"
                            title="Igenvuxen gräsyta – klicka för att röja"
                          >
                            🌿
                          </span>
                        )}

                        {!isTerrainEditMode && builtEmoji && (
                          <div
                            className={`relative z-10 px-1 py-0.5 rounded-md border shadow-sm flex items-center justify-center text-xs sm:text-sm leading-none ${
                              plot.condition === 'destroyed'
                                ? 'bg-red-900/90 border-red-300 text-white opacity-90'
                                : plot.condition === 'damaged'
                                ? 'bg-amber-100/95 border-amber-500 ring-1 ring-amber-400'
                                : builtBadgeBg
                            }`}
                          >
                            <span className={plot.condition === 'destroyed' ? 'grayscale opacity-75' : ''}>
                              {builtEmoji}
                            </span>
                          </div>
                        )}

                        {!isTerrainEditMode && plot.condition === 'damaged' && (
                          <span
                            className="absolute -top-0.5 -left-0.5 z-20 bg-amber-600 text-white text-[8px] px-1 rounded-full font-bold shadow leading-tight animate-pulse"
                            title="Skadad – klicka för att laga"
                          >
                            🔧
                          </span>
                        )}

                        {!isTerrainEditMode && plot.condition === 'destroyed' && (
                          <span
                            className="absolute -top-0.5 -left-0.5 z-20 bg-red-600 text-white text-[8px] px-1 rounded-full font-bold shadow leading-tight animate-pulse"
                            title="Förstörd – klicka för att rensa"
                          >
                            💥
                          </span>
                        )}

                        {!isTerrainEditMode && !isBlockedTerrain && terrain === 'grass' && plot.type !== 'overgrown' && plot.type !== 'service' && plot.grassLevel > 25 && (
                          <div
                            className="absolute bottom-0.5 left-1 right-1 z-10 h-1 rounded-full overflow-hidden bg-black/30 pointer-events-none"
                            title={`Gräsnivå: ${plot.grassLevel}%`}
                          >
                            <div
                              className={`h-full ${plot.grassLevel > 60 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                              style={{ width: `${plot.grassLevel}%` }}
                            />
                          </div>
                        )}

                        {!isTerrainEditMode && plot.type === 'service' && (!plot.condition || plot.condition === 'ok') && serviceDirtDays > 0 && (() => {
                          const dirtMeta = getServiceDirtMeta(serviceDirtDays);
                          const activeServiceCount = Math.max(1, getOperationalServiceCount());
                          return (
                            <>
                              <span
                                className={`absolute -top-0.5 -right-0.5 z-20 text-[8px] px-1 rounded-full font-bold shadow leading-tight ${
                                  serviceDirtDays >= 3 ? 'bg-red-600 text-white animate-pulse' : 'bg-amber-500 text-white'
                                }`}
                                title={`${activeServiceCount > 1 ? `${activeServiceCount} servicehus (×${activeServiceCount})` : 'Servicehus'}: ${dirtMeta.label} (${getServiceCleanCost(serviceDirtDays, activeServiceCount)} kr)`}
                              >
                                {dirtMeta.emoji}
                              </span>
                              <div
                                className="absolute bottom-0.5 left-1 right-1 z-10 h-1 rounded-full overflow-hidden bg-black/35 pointer-events-none"
                                title={`Smutsnivå: ${dirtMeta.label}`}
                              >
                                <div
                                  className={`h-full ${dirtMeta.barColor}`}
                                  style={{ width: `${dirtMeta.barPct}%` }}
                                />
                              </div>
                            </>
                          );
                        })()}

                        {!isTerrainEditMode && occupant && (
                          <span
                            className="absolute -top-0.5 -right-0.5 z-20 bg-amber-500 text-white text-[8px] px-1 rounded-full font-bold shadow leading-tight"
                            title={`Gäst: ${occupant.name}`}
                          >
                            {occupant.type === 'tent' ? '⛺' : occupant.type === 'rv' ? '🚐' : '👨‍👩'}
                          </span>
                        )}
                      </button>
                    );
                  });
                  })()}
                </div>

                {/* Illustrated Swedish Reception Cottage on every map (placed on road/forest entrance, takes up ZERO camping plots) */}
                <MapReceptionOverlay
                  campsiteId={currentCampsite.id}
                  cols={activeGrid.cols}
                  rows={activeGrid.rows}
                  guestCount={guests.length}
                  isTerrainEditMode={isTerrainEditMode}
                  onClick={() => {
                    setSelectedPlotId(null);
                    setIsReceptionHubOpen(true);
                  }}
                />

                {/* Fixed "Städa servicehus" button docked at bottom-left on sm+ whenever an operational Servicehus is built */}
                {getOperationalServiceCount() > 0 && (() => {
                  const activeServiceCount = getOperationalServiceCount();
                  const cleanCost = getServiceCleanCost(serviceDirtDays, activeServiceCount);
                  const dirtMeta = getServiceDirtMeta(serviceDirtDays);
                  const d1 = 50 * activeServiceCount;
                  const d2 = 100 * activeServiceCount;
                  const d3 = 200 * activeServiceCount;
                  const d4 = 400 * activeServiceCount;
                  return (
                    <div
                      onMouseDown={(e) => e.stopPropagation()}
                      onMouseEnter={(e) => {
                        e.stopPropagation();
                        setHoveredTerrainPlotId(null);
                      }}
                      onTouchStart={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="hidden sm:flex absolute bottom-1 left-1.5 z-30 items-end justify-start"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCleanServiceHouse();
                        }}
                        disabled={isCleaningAnimation || serviceDirtDays === 0}
                        className={`font-bold px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl shadow-lg border-2 backdrop-blur-xs flex items-center justify-center gap-1.5 text-[11px] sm:text-xs leading-none transition-all whitespace-nowrap ${
                          serviceDirtDays === 0
                            ? 'bg-emerald-700/85 text-emerald-50 border-emerald-200/80 cursor-default'
                            : serviceDirtDays >= 3
                            ? 'bg-red-700/95 hover:bg-red-800 text-white border-amber-300 animate-pulse cursor-pointer active:scale-[0.98]'
                            : 'bg-purple-800/95 hover:bg-purple-900 text-white border-purple-200/90 cursor-pointer active:scale-[0.98]'
                        }`}
                        title={`${activeServiceCount > 1 ? `${activeServiceCount} servicehus (×${activeServiceCount})` : 'Servicehus'}: ${dirtMeta.label} · Dag 1: ${d1} kr → Dag 2: ${d2} kr → Dag 3: ${d3} kr → Dag 4: ${d4} kr`}
                      >
                        <span>{dirtMeta.emoji}</span>
                        <span>
                          {serviceDirtDays === 0
                            ? activeServiceCount > 1
                              ? `${activeServiceCount} servicehus rena`
                              : 'Servicehus rent'
                            : `Städa ${activeServiceCount > 1 ? `${activeServiceCount} servicehus` : 'servicehus'} (${cleanCost} ${t.moneyLabel})`}
                        </span>
                      </button>
                    </div>
                  );
                })()}

                {/* Fixed "Klipp gräs" button docked inside the bottom-right corner of the game map on sm+ (mobile has full action button directly below the map) */}
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  onMouseEnter={(e) => {
                    e.stopPropagation();
                    setHoveredTerrainPlotId(null);
                  }}
                  onTouchStart={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: `${(MOW_BUTTON_ZONE_COLS / activeGrid.cols) * 100}%`,
                    height: `${(MOW_BUTTON_ZONE_ROWS / activeGrid.rows) * 100}%`
                  }}
                  className="hidden sm:flex absolute bottom-0 right-0 z-30 min-w-[132px] min-h-[34px] p-1 sm:p-1.5 items-end justify-end"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMowGrass();
                    }}
                    disabled={isMowingAnimation}
                    className={`w-full h-full active:scale-[0.98] disabled:opacity-70 text-white font-bold px-2 sm:px-3 py-1 rounded-lg sm:rounded-xl shadow-lg border-2 backdrop-blur-xs flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs md:text-sm leading-none transition-all cursor-pointer whitespace-nowrap ${
                      lawnCompanyRequired || daysWithoutMowing >= 3
                        ? 'bg-red-700/95 hover:bg-red-800 border-red-200 animate-pulse'
                        : daysWithoutMowing >= 2
                        ? 'bg-amber-700/95 hover:bg-amber-800 border-amber-200'
                        : 'bg-[#3a5a40]/95 hover:bg-[#1b4332] border-[#d8f3dc]/85'
                    }`}
                    title={
                      lawnCompanyRequired
                        ? `Gräsklippningsfirma krävs (${LAWN_COMPANY_COST} kr)`
                        : `${t.mowGrassButton} (${Math.round(50 * costFactor)} ${t.moneyLabel})`
                    }
                  >
                    <Scissors className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>
                      {lawnCompanyRequired
                        ? `🚜 Anlita firma (${LAWN_COMPANY_COST} ${t.moneyLabel})`
                        : daysWithoutMowing >= 2
                        ? `🚜 ${t.mowGrassButton} · Dag ${daysWithoutMowing} (${Math.round(50 * costFactor)} ${t.moneyLabel})`
                        : `🚜 ${t.mowGrassButton} (${Math.round(50 * costFactor)} ${t.moneyLabel})`}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Plot Build Menu: Full Inline Panel directly below map on Mobile (< 640px) + Floating Speech-Bubble on sm+ */}
            {(() => {
              const bInfo = (type: PlotType) => BUILDING_TRANSLATIONS[type]?.[language] || BUILDING_TRANSLATIONS[type].sv;
              const builtStatusLabels: Record<PlotType, { title: string; emoji: string; isRental: boolean; incomeDesc: string }> = {
                overgrown: { title: bInfo('overgrown').name, emoji: '🌿', isRental: false, incomeDesc: '' },
                cleared: { title: bInfo('cleared').name, emoji: '🟩', isRental: false, incomeDesc: '' },
                tent: { title: bInfo('tent').name, emoji: '⛺', isRental: true, incomeDesc: bInfo('tent').incomeDesc },
                rv: { title: bInfo('rv').name, emoji: '🔌', isRental: true, incomeDesc: bInfo('rv').incomeDesc },
                vip: { title: bInfo('vip').name, emoji: '✨', isRental: true, incomeDesc: bInfo('vip').incomeDesc },
                service: { title: bInfo('service').name, emoji: '🚿', isRental: false, incomeDesc: bInfo('service').incomeDesc },
                kiosk: { title: bInfo('kiosk').name, emoji: '🍦', isRental: false, incomeDesc: bInfo('kiosk').incomeDesc },
                sauna: { title: bInfo('sauna').name, emoji: '🔥', isRental: false, incomeDesc: bInfo('sauna').incomeDesc },
                golf: { title: bInfo('golf').name, emoji: '⛳', isRental: false, incomeDesc: bInfo('golf').incomeDesc },
                restaurant: { title: bInfo('restaurant').name, emoji: '🍽️', isRental: false, incomeDesc: bInfo('restaurant').incomeDesc },
                pub: { title: bInfo('pub').name, emoji: '🍺', isRental: false, incomeDesc: bInfo('pub').incomeDesc },
                shellfish: { title: bInfo('shellfish').name, emoji: '🦞', isRental: false, incomeDesc: bInfo('shellfish').incomeDesc },
                spa: { title: bInfo('spa').name, emoji: '♨️', isRental: false, incomeDesc: bInfo('spa').incomeDesc },
                pier: { title: bInfo('pier').name, emoji: '🪵', isRental: false, incomeDesc: bInfo('pier').incomeDesc },
                canoe: { title: bInfo('canoe').name, emoji: '🛶', isRental: false, incomeDesc: bInfo('canoe').incomeDesc },
                beachvolley: { title: bInfo('beachvolley').name, emoji: '🏐', isRental: false, incomeDesc: bInfo('beachvolley').incomeDesc }
              };

              const renderSelectedPlotContent = () => {
                if (!selectedPlot || isTerrainEditMode) return null;
                const selectedTerrain: TerrainType = activeTerrain[selectedPlot.id] ?? 'grass';
                const isBuilt = selectedPlot.type !== 'overgrown' && selectedPlot.type !== 'cleared';
                const canBuildOnMap =
                  selectedTerrain === 'water' ||
                  selectedTerrain === 'beach' ||
                  (selectedTerrain === 'grass' && selectedPlot.type === 'cleared');
                const occupant = guests.find(g => g.plotId === selectedPlot.id);
                const upgradeInfo = isBuilt ? getUpgradeOption(selectedPlot.type, selectedTerrain) : null;
                const clearCost = Math.round((currentCampsite.id === 3 ? 500 : currentCampsite.clearCost) * costFactor);
                const currentInfo = builtStatusLabels[selectedPlot.type];

                return (
                  <>
                    {insufficientFundsWarning && (
                      <div className="bg-red-50 border border-red-300 text-red-800 rounded-xl px-2.5 py-1.5 text-[11px] font-bold">
                        {insufficientFundsWarning}
                      </div>
                    )}
                    {/* Blocked Road / Forest */}
                    {(selectedTerrain === 'road' || selectedTerrain === 'forest') && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 text-xs text-red-800 font-medium">
                        🚫 {t.cannotBuildHere}
                      </div>
                    )}

                    {/* Step 1: Overgrown Grass -> Clear first, then immediately stay open for Step 2 */}
                    {selectedPlot.type === 'overgrown' && selectedTerrain === 'grass' && (
                      <div className="flex flex-col gap-2">
                        <div className="bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-amber-900">
                          🌿 {t.overgrownTitle}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleClearPlot(selectedPlot.id)}
                          className="w-full bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-bold py-2.5 px-3 rounded-xl shadow-sm transition-colors flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                        >
                          <span>{t.clearPlotBtn} ({clearCost.toLocaleString()} {t.moneyLabel})</span>
                        </button>
                      </div>
                    )}

                    {/* Step 2: Cleared / Buildable -> Compact list of buildings with per-site caps */}
                    {!isBuilt && canBuildOnMap && (() => {
                      const renderBuildButton = (cfg: {
                        type: PlotType;
                        emoji: string;
                        label: string;
                        desc: string;
                        baseCost: number;
                        activeStyle: string;
                        isPlus?: boolean;
                      }) => {
                        const limit = getBuildingLimit(cfg.type);
                        const count = getBuiltCount(cfg.type);
                        const isMaxed = limit !== null && count >= limit;
                        const isLockedPlus = Boolean(cfg.isPlus && !isPlusUnlocked);
                        const price = Math.round(cfg.baseCost * costFactor);
                        const countLabel =
                          limit !== null
                            ? `(${count}/${limit} ${limit === 1 ? 'byggd' : 'byggda'})`
                            : `(Obegränsat · ${count} st)`;

                        return (
                          <button
                            key={cfg.type}
                            type="button"
                            disabled={isMaxed}
                            onClick={() => handleBuild(selectedPlot.id, cfg.type, cfg.baseCost)}
                            className={`w-full border font-semibold py-2 px-2.5 rounded-xl flex items-center justify-between gap-2 text-xs transition-colors ${
                              isMaxed
                                ? 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed opacity-85'
                                : isLockedPlus
                                ? 'bg-stone-100 text-stone-500 border-stone-300 cursor-pointer'
                                : `${cfg.activeStyle} cursor-pointer`
                            }`}
                          >
                            <span className="flex items-center gap-1.5 text-left min-w-0">
                              <span className={isMaxed ? 'grayscale opacity-70' : ''}>{cfg.emoji}</span>
                              <span className="min-w-0">
                                <span className="font-bold flex items-center gap-1 leading-tight flex-wrap">
                                  <span>{cfg.label}</span>
                                  {isLockedPlus && !isMaxed && <Lock className="w-3 h-3 shrink-0" />}
                                  <span className={`text-[10px] font-semibold ${isMaxed ? 'text-stone-400' : 'text-stone-500'}`}>
                                    {countLabel}
                                  </span>
                                </span>
                                <span className={`text-[10px] block ${isMaxed ? 'text-stone-400' : 'text-stone-600'}`}>
                                  {cfg.desc}
                                </span>
                              </span>
                            </span>
                            {isMaxed ? (
                              <span className="font-bold bg-stone-200 text-stone-600 px-2 py-0.5 rounded-lg text-[10px] shrink-0 whitespace-nowrap">
                                Max antal byggt ({count}/{limit})
                              </span>
                            ) : (
                              <span className="font-mono font-bold bg-white px-2 py-0.5 rounded-lg text-[11px] shrink-0">
                                {price} kr
                              </span>
                            )}
                          </button>
                        );
                      };

                      return (
                        <div className="flex flex-col gap-1.5">
                          <div className="text-[11px] font-semibold text-stone-500">
                            {t.buildTitle}
                          </div>

                          {getCampingPlotCount() >= 5 && getBuiltCount('service') === 0 && (
                            <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl px-2.5 py-2 text-[11px] font-semibold leading-snug">
                              🚿 Du har {getCampingPlotCount()} campingplatser utan servicehus — bygg ett servicehus först!
                            </div>
                          )}

                          {selectedTerrain === 'grass' && (
                            <>
                              {renderBuildButton({
                                type: 'tent',
                                emoji: '⛺',
                                label: bInfo('tent').name,
                                desc: bInfo('tent').desc,
                                baseCost: 400,
                                activeStyle: 'bg-[#d8f3dc] hover:bg-[#b7e4c7] text-[#1b4332] border-[#588157]'
                              })}
                              {renderBuildButton({
                                type: 'rv',
                                emoji: '🔌',
                                label: bInfo('rv').name,
                                desc: bInfo('rv').desc,
                                baseCost: 900,
                                activeStyle: 'bg-blue-50 hover:bg-blue-100 text-blue-900 border-blue-300'
                              })}
                              {renderBuildButton({
                                type: 'vip',
                                emoji: '✨',
                                label: bInfo('vip').name,
                                desc: bInfo('vip').desc,
                                baseCost: 3000,
                                activeStyle: 'bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border-yellow-400',
                                isPlus: true
                              })}
                              {renderBuildButton({
                                type: 'service',
                                emoji: '🚿',
                                label: bInfo('service').name,
                                desc: bInfo('service').desc,
                                baseCost: 1500,
                                activeStyle: 'bg-purple-50 hover:bg-purple-100 text-purple-900 border-purple-300'
                              })}
                            </>
                          )}

                          {(selectedTerrain === 'grass' || selectedTerrain === 'beach') &&
                            renderBuildButton({
                              type: 'kiosk',
                              emoji: '🍦',
                              label: bInfo('kiosk').name,
                              desc: bInfo('kiosk').desc,
                              baseCost: 1200,
                              activeStyle: 'bg-pink-50 hover:bg-pink-100 text-pink-900 border-pink-300'
                            })}

                          {selectedTerrain === 'beach' &&
                            renderBuildButton({
                              type: 'beachvolley',
                              emoji: '🏐',
                              label: bInfo('beachvolley').name,
                              desc: bInfo('beachvolley').desc,
                              baseCost: 1800,
                              activeStyle: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                            })}

                          {selectedTerrain === 'water' && (
                            <>
                              {renderBuildButton({
                                type: 'pier',
                                emoji: '🪵',
                                label: bInfo('pier').name,
                                desc: bInfo('pier').desc,
                                baseCost: 800,
                                activeStyle: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                              })}
                              {renderBuildButton({
                                type: 'canoe',
                                emoji: '🛶',
                                label: bInfo('canoe').name,
                                desc: bInfo('canoe').desc,
                                baseCost: 1400,
                                activeStyle: 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-300'
                              })}
                            </>
                          )}

                          {(selectedTerrain === 'water' || (!activeHasWater && selectedTerrain === 'grass')) &&
                            renderBuildButton({
                              type: 'sauna',
                              emoji: '🔥',
                              label: bInfo('sauna').name,
                              desc: bInfo('sauna').desc,
                              baseCost: 3500,
                              activeStyle: 'bg-orange-50 hover:bg-orange-100 text-orange-900 border-orange-300'
                            })}

                          {(selectedTerrain === 'grass' || selectedTerrain === 'beach') &&
                            renderBuildButton({
                              type: 'golf',
                              emoji: '⛳',
                              label: bInfo('golf').name,
                              desc: bInfo('golf').desc,
                              baseCost: 5000,
                              activeStyle: 'bg-green-50 hover:bg-green-100 text-green-900 border-green-300'
                            })}

                          {selectedTerrain === 'grass' && (
                            <>
                              {renderBuildButton({
                                type: 'pub',
                                emoji: '🍺',
                                label: bInfo('pub').name,
                                desc: bInfo('pub').desc,
                                baseCost: 6800,
                                activeStyle: 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-400'
                              })}
                              {renderBuildButton({
                                type: 'restaurant',
                                emoji: '🍽️',
                                label: bInfo('restaurant').name,
                                desc: bInfo('restaurant').desc,
                                baseCost: 8500,
                                activeStyle: 'bg-red-50 hover:bg-red-100 text-red-900 border-red-300'
                              })}
                              {renderBuildButton({
                                type: 'shellfish',
                                emoji: '🦞',
                                label: bInfo('shellfish').name,
                                desc: bInfo('shellfish').desc,
                                baseCost: 9500,
                                activeStyle: 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-yellow-400',
                                isPlus: true
                              })}
                              {renderBuildButton({
                                type: 'spa',
                                emoji: '♨️',
                                label: bInfo('spa').name,
                                desc: bInfo('spa').desc,
                                baseCost: 12000,
                                activeStyle: 'bg-teal-50 hover:bg-teal-100 text-teal-950 border-yellow-400',
                                isPlus: true
                              })}
                            </>
                          )}
                        </div>
                      );
                    })()}

                    {/* Step 3: Already Built -> Animated GIF-like Scene, Status, Repair/Clear, Upgrade & Demolish */}
                    {isBuilt && (() => {
                      const upgradeLimit = upgradeInfo ? getBuildingLimit(upgradeInfo.targetType) : null;
                      const upgradeCount = upgradeInfo ? getBuiltCount(upgradeInfo.targetType) : 0;
                      const isUpgradeMaxed = upgradeLimit !== null && upgradeCount >= upgradeLimit;
                      const activeServiceCount = Math.max(1, getOperationalServiceCount());
                      const serviceMeta = getServiceDirtMeta(serviceDirtDays);
                      const serviceCleanCost = getServiceCleanCost(serviceDirtDays, activeServiceCount);
                      const isDamaged = selectedPlot.condition === 'damaged';
                      const isDestroyed = selectedPlot.condition === 'destroyed';
                      const repairCost = selectedPlot.repairCost ?? Math.round(350 * costFactor);
                      const clearDebrisCost = selectedPlot.clearDebrisCost ?? Math.round(300 * costFactor);

                      return (
                        <div className="flex flex-col gap-2">
                          <CampsiteSceneViewer
                            plotId={selectedPlot.id}
                            plotType={selectedPlot.type as Exclude<PlotType, 'overgrown' | 'cleared'>}
                            occupant={occupant}
                            serviceDirtDays={selectedPlot.type === 'service' ? serviceDirtDays : 0}
                          />

                          {isDestroyed && (
                            <div className="bg-red-50 border border-red-300 rounded-xl p-2.5 text-xs flex flex-col gap-2">
                              <div className="font-bold text-red-900 flex items-center justify-between gap-2">
                                <span>💥 {currentInfo.title} förstörd!</span>
                                <span className="text-[10px] font-bold bg-red-200/80 text-red-900 px-1.5 py-0.5 rounded">
                                  0 kr/dag
                                </span>
                              </div>
                              <p className="text-[11px] text-red-800 leading-snug">
                                {selectedPlot.damageNote ||
                                  `Denna ${currentInfo.title.toLowerCase()} totalförstördes och behöver rensas. Efter rensning kan du bygga valfritt på tomten!`}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleClearDestroyedPlot(selectedPlot.id)}
                                className="w-full bg-red-700 hover:bg-red-800 active:scale-[0.98] text-white font-bold py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                              >
                                <span>
                                  🧹 Rensa {currentInfo.title.toLowerCase()} ({clearDebrisCost.toLocaleString('sv-SE')} {t.moneyLabel})
                                </span>
                              </button>
                            </div>
                          )}

                          {isDamaged && (
                            <div className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 text-xs flex flex-col gap-2">
                              <div className="font-bold text-amber-950 flex items-center justify-between gap-2">
                                <span>🔧 {currentInfo.title} skadad</span>
                                <span className="text-[10px] font-bold bg-amber-200 text-amber-950 px-1.5 py-0.5 rounded">
                                  Stängd (0 kr/dag)
                                </span>
                              </div>
                              <p className="text-[11px] text-amber-900 leading-snug">
                                {selectedPlot.damageNote ||
                                  `Denna ${currentInfo.title.toLowerCase()} skadades och behöver lagas innan den kan användas igen.`}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleRepairPlot(selectedPlot.id)}
                                className="w-full bg-amber-600 hover:bg-amber-700 active:scale-[0.98] text-white font-bold py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                              >
                                <span>
                                  🔧 Laga {currentInfo.title.toLowerCase()} ({repairCost.toLocaleString('sv-SE')} {t.moneyLabel})
                                </span>
                              </button>
                            </div>
                          )}

                          <div className="bg-stone-50 border border-stone-200 rounded-xl p-2.5 text-xs flex flex-col gap-1.5">
                            <div className="flex items-center justify-between font-bold text-[#1b4332]">
                              <span>{currentInfo.emoji} {currentInfo.title}</span>
                              <span
                                className={`text-[11px] font-semibold ${
                                  isDestroyed
                                    ? 'text-red-700 line-through'
                                    : isDamaged
                                    ? 'text-amber-700 line-through'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {currentInfo.incomeDesc}
                              </span>
                            </div>

                            {selectedPlot.type === 'pub' && !isDamaged && !isDestroyed && (
                              <div className="flex items-center justify-between text-[11px] bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                                <span className="font-bold text-amber-950">🔞 Endast vuxna (18+)</span>
                                <span className="font-semibold text-amber-800">
                                  {countAdultGuests18Plus(guests)} vuxna på campingen
                                </span>
                              </div>
                            )}

                            {selectedPlot.type === 'service' && !isDamaged && !isDestroyed && (
                              <div className="flex flex-col gap-1.5 bg-purple-50/70 border border-purple-200 rounded-lg p-2">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-stone-600 font-semibold">Städstatus:</span>
                                  <span className={`font-bold ${serviceMeta.textClass}`}>
                                    {serviceMeta.emoji} {serviceMeta.label}
                                  </span>
                                </div>
                                <div className="text-[10px] text-stone-500">
                                  Pristrappa{activeServiceCount > 1 ? ` (${activeServiceCount} servicehus ×${activeServiceCount})` : ''}: Dag 1: {50 * activeServiceCount} kr → Dag 2: {100 * activeServiceCount} kr → Dag 3: {200 * activeServiceCount} kr → Dag 4: {400 * activeServiceCount} kr
                                </div>
                                {serviceDirtDays > 0 ? (
                                  <button
                                    type="button"
                                    onClick={handleCleanServiceHouse}
                                    disabled={isCleaningAnimation}
                                    className="w-full bg-purple-700 hover:bg-purple-800 active:scale-[0.98] text-white font-bold py-1.5 px-2.5 rounded-lg text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1"
                                  >
                                    <span>
                                      🧹 Städa {activeServiceCount > 1 ? `${activeServiceCount} servicehus` : 'servicehus'} nu ({serviceCleanCost} {t.moneyLabel})
                                    </span>
                                  </button>
                                ) : (
                                  <div className="text-[10px] font-bold text-emerald-700">
                                    ✨ Nystädat idag — gästerna älskar fräscha duschar!
                                  </div>
                                )}
                              </div>
                            )}

                            {currentInfo.isRental && !isDamaged && !isDestroyed && (
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-stone-500">Status:</span>
                                {occupant ? (
                                  <span className="font-bold text-amber-700">
                                    Uthyrd · {occupant.name} ({occupant.nightsLeft} nätter)
                                  </span>
                                ) : (
                                  <span className="font-semibold text-emerald-700">Ledig</span>
                                )}
                              </div>
                            )}

                            {selectedTerrain === 'grass' && (
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-stone-500">Skick (gräs):</span>
                                <span className={`font-semibold ${selectedPlot.grassLevel > 60 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                  {selectedPlot.grassLevel > 60
                                    ? `Behöver klippas (${selectedPlot.grassLevel}%)`
                                    : `Fint (${100 - selectedPlot.grassLevel}%)`}
                                </span>
                              </div>
                            )}
                          </div>

                          {!isDestroyed && (
                            <div className="flex items-center gap-1.5">
                              {upgradeInfo && !isDamaged && (
                                <button
                                  type="button"
                                  disabled={isUpgradeMaxed}
                                  onClick={() => handleUpgradePlot(selectedPlot.id)}
                                  className={`flex-1 font-bold py-2 px-2.5 rounded-xl text-[11px] transition-colors flex items-center justify-center gap-1 ${
                                    isUpgradeMaxed
                                      ? 'bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed'
                                      : 'bg-[#2d6a4f] hover:bg-[#1b4332] text-white shadow-xs cursor-pointer'
                                  }`}
                                >
                                  {isUpgradeMaxed ? (
                                    <span>Max ({upgradeCount}/{upgradeLimit})</span>
                                  ) : (
                                    <span>⬆️ {t.upgradeTitle} ({Math.round(upgradeInfo.baseCost * costFactor)} {t.moneyLabel})</span>
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDemolish(selectedPlot.id)}
                                className={`${upgradeInfo && !isDamaged ? 'px-3' : 'w-full'} bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold py-2 rounded-xl text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer`}
                              >
                                <span>🗑 {t.demolishBtn}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </>
                );
              };

              const selectedTerrain: TerrainType | null = selectedPlot ? (activeTerrain[selectedPlot.id] ?? 'grass') : null;
              const terrainInfo = selectedTerrain ? TERRAIN_META[selectedTerrain] : null;
              const isBuiltSelected = Boolean(
                selectedPlot && selectedPlot.type !== 'overgrown' && selectedPlot.type !== 'cleared'
              );

              const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
              const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
              const boardPad = 8;
              const safeLeft = popoverRect ? Math.max(boardPad, popoverRect.boardLeft + boardPad) : boardPad;
              const safeRight = popoverRect ? Math.min(vw - boardPad, popoverRect.boardRight - boardPad) : vw - boardPad;
              const safeTop = popoverRect ? Math.max(boardPad, popoverRect.boardTop + boardPad) : boardPad;
              const safeBottom = popoverRect ? Math.min(vh - boardPad, popoverRect.boardBottom - boardPad) : vh - boardPad;
              const safeWidth = Math.max(200, safeRight - safeLeft);
              const safeHeight = Math.max(140, safeBottom - safeTop);

              // Strictly cap popup width & height so it is NEVER larger than the game board
              const popW = Math.min(isBuiltSelected ? 356 : 312, safeWidth);
              const cellCenterX = popoverRect ? popoverRect.left + popoverRect.width / 2 : (safeLeft + safeRight) / 2;
              const bubbleLeft = Math.max(safeLeft, Math.min(safeRight - popW, cellCenterX - popW / 2));
              const arrowOffsetX = Math.max(18, Math.min(popW - 18, cellCenterX - bubbleLeft));
              const spaceAbove = popoverRect ? Math.max(0, popoverRect.top - 8 - safeTop) : 0;
              const spaceBelow = popoverRect ? Math.max(0, safeBottom - (popoverRect.bottom + 8)) : 0;
              const minVertSpace = isBuiltSelected
                ? Math.min(340, safeHeight * 0.72)
                : Math.min(240, safeHeight * 0.65);
              const canOpenAboveOrBelow = spaceAbove >= minVertSpace || spaceBelow >= minVertSpace;
              const openAbove = spaceAbove >= spaceBelow;
              const needsCenteredVert = !canOpenAboveOrBelow;

              let besideLeft = bubbleLeft;
              if (popoverRect && needsCenteredVert) {
                const rightCandidate = popoverRect.left + popoverRect.width + 10;
                const leftCandidate = popoverRect.left - 10 - popW;
                if (rightCandidate + popW <= safeRight) {
                  besideLeft = rightCandidate;
                } else if (leftCandidate >= safeLeft) {
                  besideLeft = leftCandidate;
                }
              }

              const bubbleStyle: React.CSSProperties | undefined = popoverRect
                ? needsCenteredVert
                  ? {
                      left: `${besideLeft}px`,
                      width: `${popW}px`,
                      maxWidth: `${safeWidth}px`,
                      top: `${safeTop + safeHeight / 2}px`,
                      transform: 'translateY(-50%)',
                      maxHeight: `${safeHeight}px`
                    }
                  : openAbove
                  ? {
                      left: `${bubbleLeft}px`,
                      width: `${popW}px`,
                      maxWidth: `${safeWidth}px`,
                      bottom: `${Math.max(boardPad, vh - (popoverRect.top - 8))}px`,
                      maxHeight: `${Math.min(safeHeight, spaceAbove)}px`
                    }
                  : {
                      left: `${bubbleLeft}px`,
                      width: `${popW}px`,
                      maxWidth: `${safeWidth}px`,
                      top: `${popoverRect.bottom + 8}px`,
                      maxHeight: `${Math.min(safeHeight, spaceBelow)}px`
                    }
                : undefined;

              return (
                <>
                  {/* Mobile (< 640px) Inline Build Menu, Action Buttons & Navigation Tabs directly below the map */}
                  <div className="sm:hidden flex flex-col gap-2.5">
                    {/* Inline Build Menu Card */}
                    {selectedPlot && !isTerrainEditMode && selectedTerrain && terrainInfo ? (
                      <section
                        aria-label={`${t.plotNumber} #${selectedPlot.id + 1}`}
                        className="bg-white rounded-2xl shadow-sm border-2 border-[#1b4332]/30 p-3 flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-base">{terrainInfo.emoji}</span>
                            <span className="font-extrabold text-xs text-[#1b4332] truncate">
                              {t.plotNumber} #{selectedPlot.id + 1} · {getTerrainLabel(selectedTerrain)}
                            </span>
                            <span className="text-[10px] font-mono text-stone-400 shrink-0">
                              R{Math.floor(selectedPlot.id / activeGrid.cols) + 1}:K{(selectedPlot.id % activeGrid.cols) + 1}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedPlotId(null)}
                            className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center text-xs font-bold cursor-pointer shrink-0"
                            aria-label={t.closeBtn}
                          >
                            ✕
                          </button>
                        </div>
                        <div className="flex flex-col gap-2">
                          {renderSelectedPlotContent()}
                        </div>
                      </section>
                    ) : !isTerrainEditMode ? (
                      <section className="bg-white rounded-2xl shadow-xs border border-stone-200 p-3 flex flex-col gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#1b4332]">
                          <span>👆</span>
                          <span>{t.clickToBuildHint}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-600">
                          <span>🟩 {t.grassLabel}</span>
                          <span>🏖️ {t.beachLabel}</span>
                          <span>🌊 {t.waterLabel}</span>
                          <span>🛣️ {t.roadLabel}</span>
                          <span>🌲 {t.forestLabel}</span>
                        </div>
                      </section>
                    ) : null}

                    {/* Mobile Quick Action Buttons directly under map & build menu */}
                    <div className="bg-white rounded-2xl shadow-xs border border-stone-200 p-2.5 flex flex-col gap-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleMowGrass}
                          disabled={isMowingAnimation}
                          className={`active:scale-[0.98] disabled:opacity-70 text-white font-bold px-3 py-2.5 rounded-xl shadow-xs flex items-center justify-center gap-1.5 text-xs cursor-pointer ${
                            lawnCompanyRequired || daysWithoutMowing >= 3
                              ? 'bg-red-700 hover:bg-red-800 animate-pulse'
                              : daysWithoutMowing >= 2
                              ? 'bg-amber-700 hover:bg-amber-800'
                              : 'bg-[#3a5a40] hover:bg-[#1b4332]'
                          }`}
                        >
                          <Scissors className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {lawnCompanyRequired
                              ? `🚜 Anlita firma (${LAWN_COMPANY_COST} ${t.moneyLabel})`
                              : daysWithoutMowing >= 2
                              ? `🚜 ${t.mowGrassButton} · Dag ${daysWithoutMowing}`
                              : `🚜 ${t.mowGrassButton} (${Math.round(50 * costFactor)} ${t.moneyLabel})`}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={handleNextDay}
                          className="bg-[#d4a373] hover:bg-[#bc6c25] active:scale-[0.98] text-white font-bold px-3 py-2.5 rounded-xl shadow-xs flex items-center justify-center gap-1 text-xs cursor-pointer"
                        >
                          <span>{t.nextDay}</span>
                          <ChevronRight className="w-4 h-4 shrink-0" />
                        </button>
                      </div>

                      {getOperationalServiceCount() > 0 && (() => {
                        const activeServiceCount = getOperationalServiceCount();
                        const cleanCost = getServiceCleanCost(serviceDirtDays, activeServiceCount);
                        const dirtMeta = getServiceDirtMeta(serviceDirtDays);
                        return (
                          <button
                            type="button"
                            onClick={handleCleanServiceHouse}
                            disabled={isCleaningAnimation || serviceDirtDays === 0}
                            className={`w-full font-bold px-3 py-2.5 rounded-xl shadow-xs flex items-center justify-center gap-1.5 text-xs transition-all ${
                              serviceDirtDays === 0
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                                : serviceDirtDays >= 3
                                ? 'bg-red-700 hover:bg-red-800 text-white animate-pulse cursor-pointer active:scale-[0.98]'
                                : 'bg-purple-700 hover:bg-purple-800 text-white cursor-pointer active:scale-[0.98]'
                            }`}
                          >
                            <span>{dirtMeta.emoji}</span>
                            <span>
                              {serviceDirtDays === 0
                                ? activeServiceCount > 1
                                  ? `Alla ${activeServiceCount} servicehus är skinande rena idag`
                                  : 'Servicehuset är skinande rent idag'
                                : `Städa ${activeServiceCount > 1 ? `${activeServiceCount} servicehus` : 'servicehus'} · Dag ${serviceDirtDays} (${cleanCost} ${t.moneyLabel})`}
                            </span>
                          </button>
                        );
                      })()}

                      {nextCampsite && canAdvanceToNextCampsite && (
                        <button
                          type="button"
                          onClick={() => handleSwitchCampsite(nextCampsite.id)}
                          className="w-full bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-500 hover:from-amber-500 hover:to-emerald-600 text-stone-950 font-extrabold px-3 py-2.5 rounded-xl shadow-sm border border-amber-300 flex items-center justify-center gap-1.5 text-xs cursor-pointer animate-pulse"
                        >
                          <span>🚀 {t.nextCampsite} ({nextCampsite.name})</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mobile & Tablet Navigation Tabs directly below map & build controls (< lg) */}
                  <nav
                    aria-label="Campingflikar"
                    className="lg:hidden bg-white rounded-2xl shadow-xs border border-stone-200 p-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => navigateTab('camping')}
                      className="px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer bg-[#1b4332] text-white"
                    >
                      <TreePine className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.tabPlots}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('map')}
                      className="px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer bg-stone-100 text-[#2b3a32] hover:bg-stone-200"
                    >
                      <Compass className="w-3.5 h-3.5 text-[#bc6c25] shrink-0" />
                      <span className="truncate">{t.tabSwitchCampsite}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('reception')}
                      className="px-2.5 py-2 rounded-xl font-semibold flex items-center justify-between gap-1 cursor-pointer bg-stone-100 text-[#2b3a32] hover:bg-stone-200"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t.tabReception}</span>
                      </span>
                      {guests.length > 0 && <span className="bg-[#bc6c25] text-white text-[10px] px-1.5 rounded-full shrink-0">{guests.length}</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('marketing')}
                      className="px-2.5 py-2 rounded-xl font-semibold flex items-center justify-between gap-1 cursor-pointer bg-stone-100 text-[#2b3a32] hover:bg-stone-200"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Megaphone className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t.tabMarketing}</span>
                      </span>
                      {campaigns.length > 0 && <span className="bg-emerald-600 text-white text-[10px] px-1.5 rounded-full shrink-0">{campaigns.length}</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('stats')}
                      className="px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer bg-stone-100 text-[#2b3a32] hover:bg-stone-200"
                    >
                      <BarChart2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.tabStats}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('reviews')}
                      className="px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer bg-stone-100 text-[#2b3a32] hover:bg-stone-200"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.tabReviews} ({reviewsList.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('achievements')}
                      className="px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer bg-stone-100 text-[#2b3a32] hover:bg-stone-200"
                    >
                      <Award className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.tabAchievements}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('help')}
                      className="px-2.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer bg-stone-100 text-[#2b3a32] hover:bg-stone-200"
                    >
                      <Info className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.tabHelp}</span>
                    </button>
                  </nav>

                  {/* Tablet / Desktop (sm+) Floating Contextual Speech-Bubble Popover directly beside clicked cell */}
                  {selectedPlot && !isTerrainEditMode && popoverRect && selectedTerrain && terrainInfo && bubbleStyle && (
                    <>
                      <div
                        className="hidden sm:block fixed inset-0 z-40"
                        onClick={() => setSelectedPlotId(null)}
                        aria-hidden="true"
                      />
                      <div
                        role="dialog"
                        aria-label={`${t.plotNumber} #${selectedPlot.id + 1}`}
                        onClick={(e) => e.stopPropagation()}
                        style={bubbleStyle}
                        className="hidden sm:flex fixed z-50 bg-white rounded-2xl shadow-2xl border-2 border-[#1b4332]/30 p-3 flex-col gap-2 animate-fade-in"
                      >
                        {/* Pointing Arrow */}
                        {!needsCenteredVert && (
                          <span
                            style={{ left: `${arrowOffsetX}px`, transform: 'translateX(-50%) rotate(45deg)' }}
                            className={`absolute w-3.5 h-3.5 bg-white pointer-events-none ${
                              openAbove
                                ? '-bottom-[8px] border-r-2 border-b-2 border-[#1b4332]/30'
                                : '-top-[8px] border-l-2 border-t-2 border-[#1b4332]/30'
                            }`}
                          />
                        )}

                        {/* Bubble Header */}
                        <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-1.5 shrink-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-sm">{terrainInfo.emoji}</span>
                            <span className="font-extrabold text-xs text-[#1b4332] truncate">
                              {t.plotNumber} #{selectedPlot.id + 1} · {getTerrainLabel(selectedTerrain)}
                            </span>
                            <span className="text-[10px] font-mono text-stone-400">
                              R{Math.floor(selectedPlot.id / activeGrid.cols) + 1}:K{(selectedPlot.id % activeGrid.cols) + 1}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedPlotId(null)}
                            className="w-6 h-6 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center text-xs font-bold cursor-pointer shrink-0"
                            aria-label={t.closeBtn}
                          >
                            ✕
                          </button>
                        </div>

                        {/* Bubble Content Body (scrollable cleanly inside the board-bounded height) */}
                        <div className="overflow-y-auto min-h-0 flex-1 pr-0.5 flex flex-col gap-2">
                          {renderSelectedPlotContent()}
                        </div>
                      </div>
                    </>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {activeTab === 'map' && (
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#d8f3dc] text-[#1b4332] flex items-center justify-center text-xl">
                  🗺️
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#1b4332]">Sverigekarta: Alla {CAMPSITES.length} Campingbanor (Säsong {season})</h2>
                  <p className="text-xs text-stone-500">
                    Avklarade denna säsong: <strong className="text-[#1b4332] tabular-nums">{completedCampsiteIds.length}/{CAMPSITES.length}</strong> · Alla banor och varje banas kriterier måste uppfyllas innan nästa säsong
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {allCampsitesCompletedInSeason && (
                  <button
                    type="button"
                    onClick={() => setShowVictoryModal(true)}
                    className="bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold px-4 py-2 rounded-xl text-xs shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-yellow-300" />
                    <span>Starta Säsong {season + 1}</span>
                  </button>
                )}
                {!isPlusUnlocked && (
                  <button
                    onClick={() => setShowPlusModal(true)}
                    className="bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold px-4 py-2 rounded-xl text-xs shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crown className="w-4 h-4 fill-stone-950" />
                    <span>Lås upp Bana 4–{CAMPSITES.length} (Plus)</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {CAMPSITES.map(campsite => {
                const isCurrent = campsite.id === currentCampsiteId;
                const isCompleted = completedCampsiteIds.includes(campsite.id);
                const isNextInSequence = campsite.id === currentCampsiteId + 1;
                const isMissingEarlierSite = campsite.id < currentCampsiteId && !isCompleted;
                const isLockedBySequence = campsite.id > currentCampsiteId + 1;
                const prevCampsite = CAMPSITES.find(c => c.id === campsite.id - 1);
                const reqMoney = Math.round(campsite.unlockMoney * unlockRequirementMultiplier);
                const meetsGoal = money >= reqMoney && rating >= campsite.unlockRating;
                const needsPlus = campsite.isPlus && !isPlusUnlocked;
                const canAdvanceHere = isNextInSequence && meetsGoal && !needsPlus;
                const isFinalSite = campsite.id === lastCampsite.id;
                const isLockedCard = !isCurrent && !isCompleted && !canAdvanceHere && !isMissingEarlierSite;

                return (
                  <div
                    key={campsite.id}
                    className={`p-5 rounded-2xl border-2 flex flex-col justify-between gap-4 transition-all ${
                      isCurrent
                        ? 'bg-[#d8f3dc]/40 border-[#588157] shadow-sm'
                        : isCompleted
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : canAdvanceHere
                            ? 'bg-amber-50/40 border-emerald-400 shadow-sm'
                            : isMissingEarlierSite
                              ? 'bg-amber-50/60 border-amber-300 shadow-xs'
                              : 'bg-stone-100/75 border-stone-200 opacity-85'
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{campsite.imageEmoji}</span>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-base text-[#1b4332]">
                                Bana {campsite.id}: {campsite.name}
                              </h3>
                              {campsite.isPlus && (
                                <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <Crown className="w-3 h-3 text-amber-600" /> PLUS
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-stone-500 font-medium">📍 {campsite.location} ({campsite.cols}×{campsite.rows} rutor)</span>
                          </div>
                        </div>
                        {isCurrent && (
                          <span className="bg-[#1b4332] text-white text-xs font-bold px-3 py-1 rounded-full shrink-0">
                            {t.activeCampsiteBadge}
                          </span>
                        )}
                        {isCompleted && !isCurrent && (
                          <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold px-3 py-1 rounded-full shrink-0">
                            {t.completedCampsiteBadge}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-stone-600 mt-1">
                        {CAMPSITE_TRANSLATIONS[campsite.id]?.[language]?.description || campsite.description}
                      </p>

                      {isLockedCard && (
                        <div className="mt-1 flex flex-col gap-1 bg-stone-200/70 border border-stone-300 rounded-xl p-2.5 text-xs">
                          <span className="font-bold text-stone-700">
                            {t.lockedSiteNotice.replace('{prev}', prevCampsite ? prevCampsite.name : `#${campsite.id - 1}`)}
                          </span>
                          {needsPlus && (
                            <span className="font-bold text-amber-800 flex items-center gap-1">
                              {t.requiresPlusNotice}
                            </span>
                          )}
                        </div>
                      )}

                      {isMissingEarlierSite && (
                        <div className="mt-1 bg-amber-100/80 border border-amber-300 rounded-xl p-2.5 text-xs font-semibold text-amber-950">
                          ⚠️ Oavklarad bana – måste spelas och uppfyllas för att klara Säsong {season}.
                        </div>
                      )}

                      <a
                        href={withLangParam(campsite.mapUrl, language)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#2d6a4f] hover:text-[#1b4332] bg-[#d8f3dc]/60 hover:bg-[#d8f3dc] px-3 py-1.5 rounded-xl transition-colors self-start shadow-xs"
                      >
                        <span>{t.viewRealCampsiteLink}</span>
                      </a>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-200 text-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-stone-500">
                          {isFinalSite && isCurrent ? 'Finalbanans slutmål' : t.unlockRequirements}
                        </span>
                        <span className="font-bold text-[#1b4332] tabular-nums">
                          {isFinalSite && isCurrent
                            ? `${finalLevelReqMoney.toLocaleString()} ${t.moneyLabel} & ${finalLevelReqRating.toFixed(1)} ⭐`
                            : campsite.unlockMoney === 0
                              ? t.startCampsiteBadge
                              : `${reqMoney.toLocaleString()} ${t.moneyLabel} & ${campsite.unlockRating} ⭐`}
                        </span>
                        {isFinalSite && !isCurrent && (
                          <span className="text-[11px] text-amber-800 font-semibold tabular-nums">
                            Slutmål på banan: {finalLevelReqMoney.toLocaleString()} {t.moneyLabel} & {finalLevelReqRating.toFixed(1)} ⭐
                          </span>
                        )}
                      </div>

                      {!isCurrent && !isCompleted && (
                        canAdvanceHere ? (
                          <button
                            onClick={() => handleSwitchCampsite(campsite.id)}
                            className="bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-bold py-2 px-4 rounded-xl text-xs transition-colors shadow-xs cursor-pointer shrink-0"
                          >
                            🚀 {t.nextCampsite}
                          </button>
                        ) : isMissingEarlierSite ? (
                          <button
                            onClick={() => handleSwitchCampsite(campsite.id)}
                            className="bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold py-2 px-4 rounded-xl text-xs transition-colors shadow-xs cursor-pointer shrink-0"
                          >
                            ▶️ Spela bana
                          </button>
                        ) : isNextInSequence && needsPlus ? (
                          <button
                            onClick={() => setShowPlusModal(true)}
                            className="bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold py-2 px-4 rounded-xl text-xs transition-colors shadow-xs cursor-pointer flex items-center gap-1 shrink-0"
                          >
                            <Crown className="w-3.5 h-3.5" />
                            <span>{t.plusButton}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled
                            title={isLockedBySequence && prevCampsite ? t.lockedSiteNotice.replace('{prev}', prevCampsite.name) : undefined}
                            className="bg-stone-200 text-stone-500 font-semibold py-2 px-4 rounded-xl text-xs cursor-not-allowed shrink-0"
                          >
                            🔒
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'reception' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 flex flex-col gap-4">
              <h2 className="text-lg font-bold text-[#1b4332] border-b border-stone-100 pb-3 flex items-center gap-2">
                <Users className="w-5 h-5 text-[#d4a373]" />
                <span>Incheckade Gäster ({guests.length} st)</span>
              </h2>

              {guests.length > 0 ? (
                <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto pr-1">
                  {guests.map(g => (
                    <div key={g.id} className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#d8f3dc] text-[#1b4332] flex items-center justify-center text-xl shadow-inner shrink-0">
                          {g.type === 'tent' ? '⛺' : g.type === 'rv' ? '🚐' : '👨‍👩‍👧‍👦'}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-[#1b4332] truncate">{g.name}</h4>
                          <span className="text-xs text-stone-500 block truncate">
                            {g.scene?.members && g.scene.members.length > 0
                              ? g.scene.members.map(m => m.name).join(', ')
                              : g.type === 'tent'
                                ? 'Tältare'
                                : g.type === 'rv'
                                  ? 'Husbilsgäst'
                                  : 'Barnfamilj'}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold bg-white px-2.5 py-1 rounded-lg border border-stone-200">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>{g.nightsLeft} {g.nightsLeft === 1 ? 'natt kvar' : 'nätter kvar'}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('camping');
                            setIsTerrainEditMode(false);
                            setSelectedPlotId(g.plotId);
                          }}
                          className="text-[11px] font-bold text-[#2d6a4f] hover:underline cursor-pointer"
                        >
                          Besök ruta #{g.plotId + 1} →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center text-stone-400 gap-2">
                  <Users className="w-10 h-10 stroke-1" />
                  <p className="text-sm">Inga gäster incheckade. Bygg platser och tryck på "Nästa dag"!</p>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 flex flex-col gap-4">
              <h2 className="text-lg font-bold text-[#1b4332] border-b border-stone-100 pb-3 flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-[#d4a373]" />
                <span>Receptionens Händelselogg</span>
              </h2>

              <div className="flex flex-col gap-2.5 max-h-[400px] overflow-y-auto pr-1 font-mono text-xs">
                {eventLog.map(log => (
                  <div 
                    key={log.id} 
                    className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                      log.type === 'success' ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900' :
                      log.type === 'warning' ? 'bg-amber-50/50 border-amber-200 text-amber-900' :
                      'bg-stone-50 border-stone-200 text-stone-700'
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

        {activeTab === 'marketing' && (
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#d8f3dc] text-[#1b4332] flex items-center justify-center text-xl">
                  📣
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#1b4332]">Marknadsföringsbyrån</h2>
                  <p className="text-xs text-stone-500">Köp tidningsannonser och skyltar för att locka fler turister</p>
                </div>
              </div>
            </div>

            {campaigns.length > 0 && (
              <div className="bg-[#faedcd]/60 rounded-xl p-4 border border-[#d4a373]/40 flex flex-col gap-3">
                <h3 className="font-bold text-sm text-[#1b4332] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#bc6c25]" /> Aktiva kampanjer just nu:
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {campaigns.map(c => (
                    <div key={c.id} className="bg-white p-3 rounded-xl border border-stone-200 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-[#1b4332]">{c.title}</div>
                        <div className="text-stone-500">Ger +{c.bonusGuests} gäster per dag</div>
                      </div>
                      <div className="bg-[#d8f3dc] text-[#1b4332] font-semibold px-2.5 py-1 rounded-lg">
                        {c.daysRemaining} {c.daysRemaining === 1 ? 'dag kvar' : 'dagar kvar'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-stone-50 p-5 rounded-xl border border-stone-200 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-base text-[#1b4332]">Träskylt vid riksvägen</h4>
                    <span className="font-mono font-bold bg-white px-2.5 py-1 rounded-lg text-sm border">{Math.round(300 * costFactor)} kr</span>
                  </div>
                  <p className="text-xs text-stone-600">Skylt vid stora vägen. Varar i 3 dagar.</p>
                  <div className="text-xs font-semibold text-emerald-700 mt-1">✨ Effekt: +2 spontangäster per dag</div>
                </div>
                <button
                  onClick={() => buyCampaign('sign')}
                  className="w-full bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
                >
                  Köp skylt ({Math.round(300 * costFactor)} kr)
                </button>
              </div>

              <div className="bg-stone-50 p-5 rounded-xl border border-stone-200 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-base text-[#1b4332]">Annons i Lokalbladet</h4>
                    <span className="font-mono font-bold bg-white px-2.5 py-1 rounded-lg text-sm border">{Math.round(600 * costFactor)} kr</span>
                  </div>
                  <p className="text-xs text-stone-600">Notis i lokalbladet. Varar i 3 dagar.</p>
                  <div className="text-xs font-semibold text-emerald-700 mt-1">✨ Effekt: +3 gäster/dag</div>
                </div>
                <button
                  onClick={() => buyCampaign('local')}
                  className="w-full bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
                >
                  Köp tidningsannons ({Math.round(600 * costFactor)} kr)
                </button>
              </div>

              <div className="bg-stone-50 p-5 rounded-xl border border-stone-200 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-base text-[#1b4332]">Helsidesannons i 'Husbil & Camping'</h4>
                    <span className="font-mono font-bold bg-white px-2.5 py-1 rounded-lg text-sm border">{Math.round(1400 * costFactor)} kr</span>
                  </div>
                  <p className="text-xs text-stone-600">Kräver minst 2.5 ⭐. Varar i 3 dagar.</p>
                  <div className="text-xs font-semibold text-emerald-700 mt-1">✨ Effekt: +5 husbilsgäster/dag</div>
                </div>
                <button
                  onClick={() => buyCampaign('magazine')}
                  className="w-full bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
                >
                  Köp helsidesannons ({Math.round(1400 * costFactor)} kr)
                </button>
              </div>

              <div className="bg-stone-50 p-5 rounded-xl border border-stone-200 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-base text-[#1b4332]">Appen 'Campsite Swe'</h4>
                    <span className="font-mono font-bold bg-white px-2.5 py-1 rounded-lg text-sm border">{Math.round(2000 * costFactor)} kr</span>
                  </div>
                  <p className="text-xs text-stone-600">Topplacering i campingapp. Varar i 5 dagar.</p>
                  <div className="text-xs font-semibold text-emerald-700 mt-1">✨ Effekt: Full beläggning</div>
                </div>
                <button
                  onClick={() => buyCampaign('app')}
                  className="w-full bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
                >
                  Starta app-samarbete ({Math.round(2000 * costFactor)} kr)
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#d8f3dc] text-[#1b4332] flex items-center justify-center text-xl">
                  📖
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#1b4332]">Gästbok & Recensioner</h2>
                  <p className="text-xs text-stone-500">Vad gästerna tyckte om sin vistelse</p>
                </div>
              </div>
            </div>

            {reviewsList.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1">
                {reviewsList.map(rev => (
                  <div key={rev.id} className="bg-stone-50 p-4 rounded-xl border border-stone-200 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#1b4332]">{rev.guestName}</span>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                        ))}
                        <span className="text-xs font-bold text-stone-600 ml-1">({rev.rating}/5)</span>
                      </div>
                    </div>
                    <p className="text-xs italic text-stone-700">"{rev.text}"</p>
                    <span className="text-[10px] text-stone-400 self-end">Utcheckad Dag {rev.day}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center text-stone-400 gap-2">
                <BookOpen className="w-10 h-10 stroke-1" />
                <p className="text-sm">Inga gäster har checkat ut ännu.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 flex flex-col gap-6">
            <h2 className="text-lg font-bold text-[#1b4332] border-b border-stone-100 pb-3 flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-[#d4a373]" />
              <span>Statistik & Företagsbokslut (Säsong {season})</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 flex flex-col gap-1">
                <span className="text-xs text-stone-500 font-medium">Totala intäkter</span>
                <span className="text-xl font-bold text-[#1b4332] tabular-nums">{stats.totalEarned.toLocaleString()} kr</span>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 flex flex-col gap-1">
                <span className="text-xs text-stone-500 font-medium">Gäster välkomnade</span>
                <span className="text-xl font-bold text-[#1b4332] tabular-nums">{stats.guestsHosted} st</span>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 flex flex-col gap-1">
                <span className="text-xs text-stone-500 font-medium">Tomter röjda</span>
                <span className="text-xl font-bold text-[#1b4332] tabular-nums">{stats.plotsCleared} st</span>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 flex flex-col gap-1">
                <span className="text-xs text-stone-500 font-medium">Gräsklippningar</span>
                <span className="text-xl font-bold text-[#1b4332] tabular-nums">{stats.timesMowed} st</span>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 flex flex-col gap-1">
                <span className="text-xs text-stone-500 font-medium">Problem lösta</span>
                <span className="text-xl font-bold text-[#1b4332] tabular-nums">{stats.problemsSolved} st</span>
              </div>
            </div>

            <div className="bg-[#faedcd]/40 p-5 rounded-xl border border-[#d4a373]/30 flex flex-col gap-3">
              <h4 className="font-semibold text-sm text-[#1b4332] flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#bc6c25]" /> Stjärnstatus & Milstolpar
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className={`p-3 rounded-xl border flex items-center justify-between ${milestones.m2 ? 'bg-[#d8f3dc]/60 border-[#588157]' : 'bg-white opacity-60'}`}>
                  <span>2.0 ⭐ Bygdens Hemliga Pärla (+500 kr bidrag)</span>
                  <span>{milestones.m2 ? '✅ Klar' : '🔒 Låst'}</span>
                </div>
                <div className={`p-3 rounded-xl border flex items-center justify-between ${milestones.m3 ? 'bg-[#d8f3dc]/60 border-[#588157]' : 'bg-white opacity-60'}`}>
                  <span>3.0 ⭐ Populär Sommarfavorit (+20% pris)</span>
                  <span>{milestones.m3 ? '✅ Klar' : '🔒 Låst'}</span>
                </div>
                <div className={`p-3 rounded-xl border flex items-center justify-between ${milestones.m4 ? 'bg-[#d8f3dc]/60 border-[#588157]' : 'bg-white opacity-60'}`}>
                  <span>4.0 ⭐ Sveriges Mysigaste Ställplats (+2 000 kr bonus)</span>
                  <span>{milestones.m4 ? '✅ Klar' : '🔒 Låst'}</span>
                </div>
                <div className={`p-3 rounded-xl border flex items-center justify-between ${milestones.m5 ? 'bg-[#d8f3dc]/60 border-[#588157]' : 'bg-white opacity-60'}`}>
                  <span>Alla {CAMPSITES.length} banor + 5.0 ⭐ på Finalbanan (Säsongsklarering)</span>
                  <span>{milestones.m5 ? '✅ Klar' : '🔒 Låst'}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 flex flex-col gap-6">
            <h2 className="text-lg font-bold text-[#1b4332] border-b border-stone-100 pb-3 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#d4a373]" />
              <span>Utmärkelser & Priser</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {achievements.map(ach => (
                <div 
                  key={ach.id} 
                  className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${
                    ach.unlocked 
                      ? 'bg-[#d8f3dc]/40 border-[#588157]/50 shadow-sm' 
                      : 'bg-stone-50 border-stone-200 opacity-60'
                  }`}
                >
                  <div className="text-3xl p-2 rounded-lg bg-white shadow-inner flex items-center justify-center shrink-0">
                    {ach.icon}
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-[#1b4332]">{ach.title}</h4>
                      {ach.unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    </div>
                    <p className="text-xs text-stone-600">{ach.description}</p>
                    <span className="text-[10px] font-semibold mt-1">
                      {ach.unlocked ? '✅ Uppnådd' : '🔒 Låst'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'help' && (
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-5 sm:p-6 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <h2 className="text-lg sm:text-xl font-bold text-[#1b4332] flex items-center gap-2">
                <Info className="w-5 h-5 text-[#d4a373]" />
                <span>{t.helpTitle}</span>
              </h2>
              <span className="text-xs font-semibold text-stone-500 bg-stone-100 px-2.5 py-1 rounded-full">
                {t.helpSub}
              </span>
            </div>

            {/* Quick Start 4 Steps */}
            <div className="bg-[#f4f1ea]/80 border border-[#d4a373]/40 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-stone-700">
                <div className="bg-white rounded-xl p-3.5 border border-stone-200 flex flex-col gap-1.5">
                  <span className="font-extrabold text-[#1b4332] text-sm">{t.helpStep1Title}</span>
                  <p className="leading-relaxed">{t.helpStep1Desc}</p>
                </div>
                <div className="bg-white rounded-xl p-3.5 border border-stone-200 flex flex-col gap-1.5">
                  <span className="font-extrabold text-[#1b4332] text-sm">{t.helpStep2Title}</span>
                  <p className="leading-relaxed">{t.helpStep2Desc}</p>
                </div>
                <div className="bg-white rounded-xl p-3.5 border border-stone-200 flex flex-col gap-1.5">
                  <span className="font-extrabold text-[#1b4332] text-sm">{t.helpStep3Title}</span>
                  <p className="leading-relaxed">{t.helpStep3Desc}</p>
                </div>
                <div className="bg-white rounded-xl p-3.5 border border-stone-200 flex flex-col gap-1.5">
                  <span className="font-extrabold text-[#1b4332] text-sm">{t.helpStep4Title}</span>
                  <p className="leading-relaxed">{t.helpStep4Desc}</p>
                </div>
              </div>
            </div>

            {/* Guide Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 text-xs sm:text-sm text-stone-700">
              <div className="bg-stone-50/70 border border-stone-200 rounded-2xl p-4 flex flex-col gap-2.5">
                <h3 className="font-bold text-[#1b4332] flex items-center gap-2 text-sm">
                  <span>🗺️</span> {t.helpBuildRulesTitle}
                </h3>
                <ul className="flex flex-col gap-1.5 text-xs leading-relaxed">
                  <li>{t.helpBuildRulesGrass}</li>
                  <li>{t.helpBuildRulesBeach}</li>
                  <li>{t.helpBuildRulesWater}</li>
                  <li>{t.helpBuildRulesRoadForest}</li>
                </ul>
              </div>

              <div className="bg-stone-50/70 border border-stone-200 rounded-2xl p-4 flex flex-col gap-2.5">
                <h3 className="font-bold text-[#1b4332] flex items-center gap-2 text-sm">
                  <span>🎨</span> {t.helpTerrainTitle}
                </h3>
                <p className="text-xs leading-relaxed">{t.helpTerrainDesc}</p>
              </div>

              <div className="bg-stone-50/70 border border-stone-200 rounded-2xl p-4 flex flex-col gap-2.5">
                <h3 className="font-bold text-[#1b4332] flex items-center gap-2 text-sm">
                  <span>💰</span> {t.helpEconomyTitle}
                </h3>
                <p className="text-xs leading-relaxed">{t.helpEconomyDesc}</p>
              </div>

              <div className="bg-stone-50/70 border border-stone-200 rounded-2xl p-4 flex flex-col gap-2.5">
                <h3 className="font-bold text-[#1b4332] flex items-center gap-2 text-sm">
                  <span>👑</span> {t.helpPlusTitle}
                </h3>
                <p className="text-xs leading-relaxed">{t.helpPlusDesc}</p>
                <p className="text-xs text-stone-600 leading-relaxed">{t.helpPwaNotice}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 text-xs text-stone-500">
              <span>{t.legalTermsLink}</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(true)}
                  className="text-[#1b4332] hover:underline font-semibold cursor-pointer"
                >
                  {t.privacyLink}
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setShowTermsModal(true)}
                  className="text-[#1b4332] hover:underline font-semibold cursor-pointer"
                >
                  {t.termsLink}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Guest Problem Modal */}
      {currentProblem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-stone-200 flex flex-col gap-4 sm:gap-5">
            {/* Header + Custom Animated Mini-Scene */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className={`text-2xl sm:text-3xl w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 shadow-xs ${
                  currentProblem.isEveningEvent
                    ? 'bg-indigo-950 border-amber-400 text-amber-300'
                    : 'bg-amber-50 border-amber-200'
                }`}>
                  {currentProblem.icon}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className={`text-[10px] uppercase font-bold tracking-wider ${
                    currentProblem.isEveningEvent ? 'text-indigo-700' : 'text-amber-700'
                  }`}>
                    {currentProblem.isEveningEvent ? '🌙 Kvällshändelse · Campingpuben (18+)' : t.problemModalHeader}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-[#1b4332] leading-snug">{currentProblem.title}</h3>
                </div>
              </div>

              {/* Animated Mini-Scene Stage */}
              {currentProblem.sceneKey === 'mosquito' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-indigo-950/30 bg-gradient-to-b from-[#1e1b4b] via-[#4338ca]/85 to-[#b45309] shadow-inner select-none">
                  {/* Twilight sun glow & pine silhouettes */}
                  <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-28 h-14 rounded-t-full bg-amber-400/25 blur-md" />
                  <div className="absolute bottom-4 left-3 text-3xl opacity-45">🌲🌲</div>
                  <div className="absolute bottom-4 right-3 text-3xl opacity-45">🌲</div>
                  {/* Grass ground */}
                  <div className="absolute inset-x-0 bottom-0 h-5 bg-emerald-950 border-t border-emerald-800/60" />
                  {/* Smoking charcoal grill */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="relative w-12 h-8">
                      <span className="animate-smoke absolute left-2 bottom-0 text-sm text-stone-200/80">💨</span>
                      <span className="animate-smoke absolute left-5 bottom-1 text-base text-stone-100/75" style={{ animationDelay: '0.8s' }}>☁️</span>
                    </div>
                    <div className="w-12 h-6 rounded-b-full bg-stone-900 border-t-2 border-orange-500 shadow-md flex items-center justify-center relative">
                      <div className="w-8 h-1 bg-orange-400/80 rounded-full animate-pulse" />
                    </div>
                    <div className="flex gap-3">
                      <div className="w-1 h-3 bg-stone-400" />
                      <div className="w-1 h-3 bg-stone-400" />
                    </div>
                  </div>
                  {/* Buzzing mosquitoes */}
                  <span className="animate-mosquito-a absolute top-6 left-[34%] text-lg drop-shadow">🦟</span>
                  <span className="animate-mosquito-b absolute top-9 right-[32%] text-base drop-shadow" style={{ animationDelay: '0.4s' }}>🦟</span>
                  <span className="animate-mosquito-a absolute top-14 left-[26%] text-sm drop-shadow" style={{ animationDelay: '0.9s' }}>🦟</span>
                  <span className="animate-mosquito-b absolute top-5 left-[54%] text-base drop-shadow" style={{ animationDelay: '0.2s' }}>🦟</span>
                </div>
              )}

              {currentProblem.sceneKey === 'dog' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-emerald-200 bg-gradient-to-b from-sky-300 via-sky-100 to-emerald-200 shadow-inner select-none">
                  {/* Sun & clouds */}
                  <div className="absolute top-2.5 right-5 w-7 h-7 rounded-full bg-amber-300 shadow-[0_0_16px_rgba(252,211,77,0.9)]" />
                  <div className="absolute top-3 left-6 text-lg opacity-80">☁️</div>
                  {/* Grass lawn */}
                  <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-emerald-600 to-emerald-500 border-t border-emerald-700/30" />
                  {/* Pitched tent & surprised camper */}
                  <div className="absolute bottom-3 left-4 flex items-end gap-1.5">
                    <span className="text-4xl drop-shadow">⛺</span>
                    <span className="text-xl mb-1 animate-bounce">😱</span>
                  </div>
                  {/* Running golden retriever carrying sausages */}
                  <div className="animate-dog-dash absolute bottom-3 left-16 flex items-center gap-0.5">
                    <span className="text-xs text-stone-600/80 font-bold tracking-tighter mr-0.5">💨</span>
                    <span className="text-3xl drop-shadow scale-x-[-1] inline-block">🐕</span>
                    <span className="text-lg -ml-2 -mt-2 drop-shadow">🌭</span>
                  </div>
                </div>
              )}

              {currentProblem.sceneKey === 'flood' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-slate-700 bg-gradient-to-b from-slate-800 via-slate-700 to-slate-600 shadow-inner select-none">
                  {/* Lightning flash overlay */}
                  <div className="animate-lightning absolute inset-0 bg-amber-100/35 pointer-events-none" />
                  {/* Storm clouds & bolt */}
                  <div className="absolute top-1.5 left-4 text-2xl opacity-90">⛈️</div>
                  <div className="absolute top-1.5 right-6 text-2xl opacity-90">🌧️</div>
                  <span className="animate-lightning absolute top-5 left-1/2 -translate-x-1/2 text-2xl text-yellow-300">⚡</span>
                  {/* Rain streaks */}
                  {[12, 24, 36, 48, 60, 72, 84].map((pct, i) => (
                    <div
                      key={pct}
                      className="animate-rain absolute top-2 w-0.5 h-4 bg-sky-200/75 rounded-full"
                      style={{ left: `${pct}%`, animationDelay: `${(i % 4) * 0.22}s` }}
                    />
                  ))}
                  {/* Caravan on rising water */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center z-10">
                    <div className="flex items-end gap-1">
                      <span className="text-4xl drop-shadow-md">🚐</span>
                    </div>
                  </div>
                  {/* Rising wavy puddles around tires */}
                  <div className="animate-water-rise absolute -bottom-1 -left-4 -right-4 h-7 bg-gradient-to-t from-sky-600 to-sky-400/85 border-t-2 border-sky-200/80 rounded-t-[40%] flex items-center justify-around text-xs text-sky-100/80">
                    <span>〰️</span><span>〰️</span><span>〰️</span><span>〰️</span>
                  </div>
                </div>
              )}

              {currentProblem.sceneKey === 'wifi' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-slate-800 bg-gradient-to-b from-[#0f172a] via-[#1e293b] to-[#1e3a2f] shadow-inner select-none">
                  {/* Evening stars */}
                  <div className="absolute top-2.5 left-6 text-xs text-amber-200/75">✦</div>
                  <div className="absolute top-4 right-10 text-xs text-amber-200/60">✦</div>
                  {/* Ground */}
                  <div className="absolute inset-x-0 bottom-0 h-6 bg-emerald-950 border-t border-emerald-800/50" />
                  {/* Campervan with cozy warm window glow */}
                  <div className="absolute bottom-3 left-8 flex items-end gap-2">
                    <span className="text-4xl drop-shadow">🚐</span>
                    <span className="text-base mb-1 animate-spin text-amber-300" style={{ animationDuration: '2.5s' }}>⏳</span>
                  </div>
                  {/* Red blinking WiFi router & icon */}
                  <div className="absolute bottom-3 right-10 flex flex-col items-center">
                    <div className="animate-beacon flex flex-col items-center mb-1">
                      <span className="text-2xl text-red-500">📡</span>
                      <span className="text-[10px] font-extrabold text-red-400 bg-red-950/90 border border-red-500/60 px-1.5 py-0.2 rounded-md uppercase tracking-wider">
                        No WiFi!
                      </span>
                    </div>
                    <div className="w-12 h-3 bg-stone-800 border border-stone-600 rounded-sm flex items-center justify-end px-1.5 gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                    </div>
                  </div>
                </div>
              )}

              {currentProblem.sceneKey === 'sewage' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-stone-300 bg-gradient-to-b from-sky-100 via-stone-100 to-stone-300 shadow-inner select-none">
                  {/* Concrete pad */}
                  <div className="absolute inset-x-0 bottom-0 h-8 bg-stone-400 border-t-2 border-stone-500/50" />
                  {/* Queued campervans */}
                  <div className="absolute bottom-4 left-4 flex items-end gap-1">
                    <span className="text-3xl drop-shadow">🚐</span>
                    <span className="text-3xl drop-shadow opacity-90">🚐</span>
                  </div>
                  {/* Drain hatch & pulsing red warning beacon */}
                  <div className="absolute bottom-3 right-10 flex flex-col items-center">
                    <div className="animate-beacon mb-0.5 text-2xl">🚨</div>
                    <div className="px-2 py-0.5 rounded bg-red-600 text-white text-[9px] font-extrabold tracking-wider uppercase shadow">
                      FULL!
                    </div>
                    <div className="w-14 h-2.5 mt-1 rounded-full bg-stone-700 border border-stone-800 shadow-inner" />
                  </div>
                  <div className="absolute bottom-3 right-28 text-xl">🚧</div>
                </div>
              )}

              {currentProblem.sceneKey === 'grill' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-amber-300 bg-gradient-to-b from-amber-100 via-yellow-50 to-amber-200 shadow-inner select-none">
                  {/* Sun */}
                  <div className="absolute top-2 left-5 w-7 h-7 rounded-full bg-amber-400/80 shadow-[0_0_14px_rgba(251,191,36,0.85)]" />
                  {/* Dry yellow grass */}
                  <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-amber-500/90 to-yellow-400/85 border-t border-amber-600/40" />
                  {/* Small foil grill with smoke & flying sparks */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="relative w-16 h-12 flex items-end justify-center">
                      <span className="animate-smoke absolute left-5 bottom-3 text-base text-stone-500/80">💨</span>
                      <span className="animate-spark-r absolute left-8 bottom-2 w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_6px_#f97316]" />
                      <span className="animate-spark-l absolute left-6 bottom-2 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_#fbbf24]" style={{ animationDelay: '0.45s' }} />
                      <span className="animate-spark-r absolute left-7 bottom-3 w-1.5 h-1.5 rounded-full bg-red-500" style={{ animationDelay: '0.7s' }} />
                      <span className="text-xl animate-pulse">🔥</span>
                    </div>
                    <div className="w-12 h-3 bg-stone-300 border border-stone-500 rounded-b-md shadow" />
                    <div className="w-16 h-1.5 -mt-0.5 rounded-full bg-amber-900/45 blur-[1px]" />
                  </div>
                  <div className="absolute bottom-3 left-5 text-3xl opacity-85">⛺</div>
                  <div className="absolute bottom-3 right-6 text-xl animate-bounce">⚠️</div>
                </div>
              )}

              {currentProblem.sceneKey === 'power' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-slate-700 bg-gradient-to-b from-slate-800 via-slate-700 to-emerald-950 shadow-inner select-none">
                  <div className="absolute inset-x-0 bottom-0 h-6 bg-emerald-950 border-t border-emerald-800/50" />
                  <div className="absolute bottom-3 left-8 flex items-end gap-2">
                    <span className="text-4xl">🚐</span>
                    <span className="text-xl mb-2 opacity-75">☕❓</span>
                  </div>
                  <div className="absolute bottom-3 right-12 flex flex-col items-center">
                    <span className="animate-beacon text-2xl mb-1">⚡</span>
                    <div className="w-5 h-10 bg-stone-300 border border-stone-500 rounded-t-md flex items-start justify-center pt-1">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                    </div>
                  </div>
                </div>
              )}

              {currentProblem.sceneKey === 'mud' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-amber-900/30 bg-gradient-to-b from-sky-200 via-sky-100 to-amber-800/60 shadow-inner select-none">
                  <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-r from-amber-900 via-amber-800 to-sky-600" />
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-end gap-1">
                    <span className="text-sm animate-ping text-amber-950">💦</span>
                    <span className="text-4xl inline-block -rotate-6 drop-shadow">🚐</span>
                  </div>
                  <div className="absolute bottom-2 right-5 text-2xl opacity-80">🌊</div>
                </div>
              )}

              {currentProblem.sceneKey === 'toilet' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-indigo-900/40 bg-gradient-to-b from-[#0f172a] via-[#1e1b4b] to-[#1b4332] shadow-inner select-none">
                  <div className="absolute top-2.5 right-6 text-xl">🌙</div>
                  <div className="absolute top-3 left-6 text-xs font-mono font-bold text-amber-300 bg-black/40 px-2 py-0.5 rounded-md border border-amber-400/30">
                    🕒 02:00
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-6 bg-emerald-950 border-t border-emerald-800/50" />
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3">
                    <span className="text-3xl">🚿</span>
                    <span className="text-3xl animate-bounce">🧻</span>
                    <span className="text-xl text-red-400 font-bold">❗</span>
                  </div>
                </div>
              )}

              {currentProblem.sceneKey === 'pub_brawl' && (
                <div className="relative h-36 rounded-2xl overflow-hidden border-2 border-amber-500/40 bg-gradient-to-b from-[#0b1120] via-[#1e1b4b] to-[#451a03] shadow-inner select-none">
                  {/* Starry night sky + evening clock */}
                  <div className="absolute top-2.5 right-5 text-xl">🌙</div>
                  <div className="absolute top-3 left-4 text-[11px] font-mono font-bold text-amber-200 bg-black/50 px-2 py-0.5 rounded-md border border-amber-400/40">
                    🌙 Kväll · 22:45 · 18+
                  </div>
                  <div className="absolute top-6 left-1/3 text-[10px] text-amber-200/80 animate-pulse">✦</div>
                  <div className="absolute top-4 right-1/3 text-[10px] text-amber-200/60 animate-pulse">✦</div>

                  {/* Timber Pub Cabin silhouette with glowing windows */}
                  <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-52 h-20 bg-[#78350f] border-2 border-amber-900 rounded-t-xl shadow-lg flex flex-col items-center justify-between pt-1.5 pb-2">
                    <div className="bg-slate-900 text-amber-300 border border-amber-400/70 px-2.5 py-0.5 rounded text-[10px] font-extrabold tracking-wide shadow">
                      🍺 CAMPINGPUB · 18+
                    </div>
                    <div className="flex items-center justify-around w-full px-3">
                      <div className="w-10 h-8 bg-amber-300/90 border-2 border-amber-100 rounded flex items-center justify-center text-base animate-pulse">
                        😠
                      </div>
                      <div className="flex items-center gap-0.5 text-xl animate-bounce">
                        <span>💥</span>
                        <span>🍺</span>
                      </div>
                      <div className="w-10 h-8 bg-amber-300/90 border-2 border-amber-100 rounded flex items-center justify-center text-base animate-pulse">
                        🤬
                      </div>
                    </div>
                  </div>
                  {/* Floating argument bubbles & dartboard */}
                  <span className="absolute top-8 left-[22%] text-lg animate-bounce">🗯️</span>
                  <span className="absolute top-7 right-[22%] text-base animate-bounce" style={{ animationDelay: '0.35s' }}>🎯</span>
                  {/* Dark lawn */}
                  <div className="absolute inset-x-0 bottom-0 h-5 bg-emerald-950 border-t border-emerald-800/60" />
                </div>
              )}

              {currentProblem.sceneKey === 'moose' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-emerald-300 bg-gradient-to-b from-sky-100 via-emerald-50 to-emerald-200 shadow-inner select-none">
                  <div className="absolute inset-x-0 bottom-0 h-8 bg-emerald-600/85 border-t border-emerald-700/40" />
                  <div className="absolute bottom-6 left-4 text-3xl">🌲</div>
                  <div className="absolute bottom-6 right-5 text-3xl">🚐</div>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-end gap-2">
                    <span className="text-4xl animate-bounce">🫎</span>
                    <span className="text-xl mb-1">🍎</span>
                  </div>
                  <span className="absolute top-3 right-12 text-lg animate-pulse">📸</span>
                </div>
              )}

              {currentProblem.sceneKey === 'wasp_nest' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-amber-300 bg-gradient-to-b from-amber-50 via-yellow-50 to-stone-200 shadow-inner select-none">
                  <div className="absolute inset-x-0 bottom-0 h-7 bg-stone-400 border-t border-stone-500/40" />
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 w-40 h-4 bg-stone-700 rounded-b-lg" />
                  <div className="absolute top-5 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="w-10 h-11 rounded-full bg-amber-200 border-2 border-amber-700 shadow flex items-center justify-center text-lg">
                      🍯
                    </div>
                  </div>
                  <span className="absolute top-9 left-[30%] text-lg animate-bounce">🐝</span>
                  <span className="absolute top-7 right-[28%] text-lg animate-bounce" style={{ animationDelay: '0.3s' }}>🐝</span>
                  <span className="absolute bottom-3 left-8 text-2xl">🗑️</span>
                  <span className="absolute bottom-3 right-8 text-2xl">😱</span>
                </div>
              )}

              {currentProblem.sceneKey === 'food_critic' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-amber-300 bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-100 shadow-inner select-none">
                  <div className="absolute inset-x-0 bottom-0 h-7 bg-emerald-600/80 border-t border-emerald-700/40" />
                  <div className="absolute top-2.5 left-4 text-[11px] font-bold text-amber-950 bg-amber-200/90 px-2 py-0.5 rounded border border-amber-400">
                    ⭐ TOPPLISTAN · TEST
                  </div>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-end gap-3">
                    <span className="text-3xl">🕵️</span>
                    <span className="text-2xl animate-pulse">📝</span>
                    <span className="text-2xl">📸</span>
                  </div>
                  <span className="absolute bottom-5 right-6 text-2xl">⛺</span>
                </div>
              )}

              {currentProblem.sceneKey === 'karaoke_noise' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-indigo-900/50 bg-gradient-to-b from-[#0f172a] via-[#1e1b4b] to-[#1b4332] shadow-inner select-none">
                  <div className="absolute top-3 left-5 text-xs font-mono font-bold text-amber-300 bg-black/50 px-2 py-0.5 rounded border border-amber-400/30">
                    🕒 00:30
                  </div>
                  <div className="absolute top-2.5 right-6 text-xl">🌙</div>
                  <div className="absolute inset-x-0 bottom-0 h-6 bg-emerald-950 border-t border-emerald-800/50" />
                  <div className="absolute bottom-3 left-8 text-3xl">🚐</div>
                  <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2">
                    <span className="text-3xl animate-bounce">🪗</span>
                    <span className="text-xl text-amber-300 animate-pulse">🎵🎶</span>
                  </div>
                  <div className="absolute bottom-3 right-8 text-2xl">😴💢</div>
                </div>
              )}

              {currentProblem.sceneKey === 'lost_drone' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-sky-300 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-200 shadow-inner select-none">
                  <div className="absolute inset-x-0 bottom-0 h-6 bg-emerald-700/80" />
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <span className="text-2xl animate-bounce -mb-2 z-10">🛸</span>
                    <span className="text-5xl leading-none">🌲</span>
                  </div>
                  <span className="absolute bottom-3 left-10 text-2xl">😟</span>
                  <span className="absolute bottom-4 right-10 text-2xl">🎮</span>
                </div>
              )}

              {currentProblem.sceneKey === 'water_pressure' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-sky-300 bg-gradient-to-b from-slate-100 via-sky-50 to-slate-200 shadow-inner select-none">
                  <div className="absolute inset-x-0 bottom-0 h-6 bg-slate-300 border-t border-slate-400/50" />
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4">
                    <span className="text-3xl">🚿</span>
                    <span className="text-xl animate-pulse">💧...</span>
                    <span className="text-3xl">🔧</span>
                  </div>
                  <div className="absolute top-3 right-5 text-[11px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded border border-red-300">
                    LÅGT TRYCK!
                  </div>
                </div>
              )}

              {currentProblem.sceneKey === 'ice_cream_freezer' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-orange-300 bg-gradient-to-b from-amber-200 via-orange-100 to-amber-100 shadow-inner select-none">
                  <div className="absolute top-2.5 left-4 text-xs font-extrabold text-red-800 bg-white/85 px-2 py-0.5 rounded border border-red-300">
                    🌡️ 29°C
                  </div>
                  <div className="absolute top-2 right-5 text-2xl">☀️</div>
                  <div className="absolute inset-x-0 bottom-0 h-6 bg-amber-300/70" />
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-end gap-2">
                    <span className="text-3xl animate-bounce">🍦</span>
                    <span className="text-2xl">🫠</span>
                    <span className="text-3xl animate-bounce" style={{ animationDelay: '0.25s' }}>🍨</span>
                  </div>
                </div>
              )}

              {currentProblem.sceneKey === 'berry_festival' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-emerald-300 bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-100 shadow-inner select-none">
                  <div className="absolute inset-x-0 bottom-0 h-7 bg-stone-500/80 border-t border-stone-600/40" />
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-end gap-3">
                    <span className="text-4xl">🚌</span>
                    <span className="text-2xl animate-bounce">☕🍰</span>
                  </div>
                  <span className="absolute top-3 left-5 text-lg">🍓</span>
                  <span className="absolute top-3 right-6 text-lg">☀️</span>
                </div>
              )}

              {currentProblem.sceneKey === 'seagull_raid' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-sky-300 bg-gradient-to-b from-sky-200 via-sky-100 to-amber-100 shadow-inner select-none">
                  <div className="absolute inset-x-0 bottom-0 h-7 bg-amber-200 border-t border-amber-300" />
                  <span className="absolute top-3 left-[25%] text-2xl animate-bounce">🕊️</span>
                  <span className="absolute top-5 right-[25%] text-2xl animate-bounce" style={{ animationDelay: '0.3s' }}>🕊️</span>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
                    <span className="text-2xl">🥐</span>
                    <span className="text-2xl">🥪</span>
                    <span className="text-2xl">😲</span>
                  </div>
                </div>
              )}

              {currentProblem.sceneKey === 'solar_storm' && (
                <div className="relative h-32 rounded-2xl overflow-hidden border border-emerald-500/40 bg-gradient-to-b from-[#020617] via-[#064e3b] to-[#1e1b4b] shadow-inner select-none">
                  <div className="absolute inset-x-0 top-2 h-14 bg-gradient-to-r from-emerald-400/20 via-teal-300/40 to-indigo-400/25 blur-md animate-pulse" />
                  <span className="absolute top-3 left-8 text-sm text-amber-200 animate-pulse">✦</span>
                  <span className="absolute top-4 right-10 text-base text-emerald-200 animate-bounce">🌠</span>
                  <span className="absolute top-7 left-1/2 text-xs text-sky-200 animate-pulse">✦</span>
                  <div className="absolute inset-x-0 bottom-0 h-6 bg-emerald-950 border-t border-emerald-800/60" />
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-end gap-4">
                    <span className="text-2xl">⛺</span>
                    <span className="text-2xl">☕</span>
                    <span className="text-2xl">🚐</span>
                  </div>
                </div>
              )}
            </div>

            <p className="text-sm text-stone-700 bg-stone-50 p-3.5 rounded-xl border border-stone-200 leading-relaxed">
              "{currentProblem.description}"
            </p>

            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Välj hur du vill lösa situationen:</span>
              {problemWarning && (
                <div className="bg-red-50 border border-red-300 text-red-800 rounded-xl px-3 py-2 text-xs font-bold">
                  {problemWarning}
                </div>
              )}
              {currentProblem.options.map((opt, idx) => {
                const cannotAfford = opt.cost > 0 && money < opt.cost;
                return (
                  <button
                    key={idx}
                    onClick={opt.resolve}
                    className={`w-full text-left border-2 p-3.5 rounded-xl transition-all flex flex-col gap-1 cursor-pointer shadow-xs ${
                      cannotAfford
                        ? 'bg-stone-50 border-stone-200 opacity-75 hover:border-red-300'
                        : 'bg-white hover:bg-[#d8f3dc]/35 border-stone-200 hover:border-[#2d6a4f]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#1b4332]">{opt.text}</span>
                      {cannotAfford && (
                        <span className="text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md shrink-0">
                          För lite pengar
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-stone-600 font-medium">{opt.effectDescription}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Problem Result Toast / Modal */}
      {problemResultMsg && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 flex flex-col gap-4 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl mx-auto">
              {pendingNextDayAfterEvening ? '🌙' : '✨'}
            </div>
            <h3 className="text-lg font-bold text-[#1b4332]">
              {pendingNextDayAfterEvening ? 'Kvällens utfall på puben' : 'Beslut & Utfall'}
            </h3>
            <p className="text-sm text-stone-700">{problemResultMsg}</p>
            <button
              onClick={() => {
                const pending = pendingNextDayAfterEvening;
                setProblemResultMsg(null);
                if (pending) {
                  setPendingNextDayAfterEvening(null);
                  executeNextDayTransition({
                    pubClosedForEvening: pending.pubClosedForEvening,
                    skipProblemRoll: true
                  });
                }
              }}
              className="bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-2.5 rounded-xl transition-colors text-sm cursor-pointer"
            >
              {pendingNextDayAfterEvening ? 'Fortsätt till nästa morgon ☀️' : 'Förstått! 👍'}
            </button>
          </div>
        </div>
      )}

      {/* Newspaper Article Modal (Service House Scandal, Apology/Recovery, Competitor Plus Press) */}
      {activeNewspaper && (
        <NewspaperModal
          article={activeNewspaper}
          isPlusUnlocked={isPlusUnlocked}
          onClose={() => setActiveNewspaper(null)}
          onOpenPlus={() => setShowPlusModal(true)}
        />
      )}

      {/* Mandatory Service House Signpost Modal (at 5+ camping spots without Service House) */}
      {showServiceRequiredSign && (
        <ServiceHouseRequiredModal
          campingPlotCount={getCampingPlotCount()}
          serviceCost={Math.round(1500 * costFactor)}
          onClose={() => setShowServiceRequiredSign(false)}
        />
      )}

      {/* Mandatory Lawn-Mowing Company / Unpaid Invoice Modal */}
      {(isLawnInvoiceDueNow || lawnCompanyRequired) && !activeNewspaper && !currentProblem && (
        <LawnCompanyModal
          mode={isLawnInvoiceDueNow ? 'pay_invoice' : 'hire'}
          daysWithoutMowing={daysWithoutMowing}
          money={money}
          serviceCost={LAWN_COMPANY_COST}
          unpaidInvoice={unpaidLawnInvoice}
          invoiceTriggerBalance={lawnInvoiceDueThreshold}
          onHireCompany={handleHireLawnCompany}
          onPayInvoice={handlePayLawnInvoice}
        />
      )}

      {/* Campingchefen Plus Modal */}
      {showPlusModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-[70] animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border-4 border-yellow-400 flex flex-col gap-6 text-left relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setShowPlusModal(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 font-bold text-xl p-1 cursor-pointer"
              aria-label={t.closeBtn}
            >
              ✕
            </button>

            <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center text-2xl shadow-inner shrink-0">
                <Crown className="w-7 h-7 fill-stone-950" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#1b4332]">{t.plusModalTitle}</h3>
                {!isPlusUnlocked && (
                  <p className="text-xs text-stone-500">{t.plusModalSubtitle}</p>
                )}
              </div>
            </div>

            {isPlusUnlocked ? (
              <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-5 flex flex-col gap-3 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Check className="w-5 h-5 stroke-[3]" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h4 className="text-sm font-bold text-emerald-950">{t.plusActiveStatusTitle}</h4>
                    <p className="text-xs text-emerald-800 leading-relaxed">{t.plusActiveStatusDesc}</p>
                  </div>
                </div>
                {user && (
                  <div className="pt-2.5 border-t border-emerald-200 flex items-center justify-between gap-2 text-xs">
                    <span className="text-emerald-900 truncate">
                      {t.loggedInAs} <strong>{user.displayName || user.email}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSignOut()}
                      className="text-emerald-800 hover:text-red-700 font-semibold underline cursor-pointer shrink-0"
                    >
                      {t.logout}
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowPlusModal(false)}
                  className="mt-1 w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer transition-colors"
                >
                  {t.closeBtn}
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2.5 text-xs text-stone-700">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{t.plusPerkLevels}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{t.plusPerkBuildings}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{t.plusPerkCapital}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{t.plusPerkPrestige}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#faedcd] p-2.5 rounded-xl border border-[#d4a373]">
                    <Gift className="w-4 h-4 text-[#bc6c25] shrink-0" />
                    <span className="font-medium">{t.plusPerkVoucherNotice}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-2">
                  <a
                    href="https://buy.stripe.com/9B65kFggNci0bfJ3JVasg02"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-stone-950 font-bold py-3.5 rounded-xl shadow-md transition-all text-sm flex items-center justify-center gap-2 text-center"
                  >
                    <Crown className="w-4 h-4 fill-stone-950" />
                    <span>{t.plusBuyBtn}</span>
                  </a>

                  <div className="flex items-center justify-center gap-3 text-[11px] text-stone-500">
                    <a
                      href="https://buy.stripe.com/9B65kFggNci0bfJ3JVasg02"
                      className="underline hover:text-stone-800"
                    >
                      {t.plusSameTabLink}
                    </a>
                    <span>·</span>
                    <span>{t.plusSecurePayment}</span>
                  </div>

                  <div className="flex flex-col gap-1.5 mt-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder={t.plusCodePlaceholder}
                        value={plusCodeInput}
                        onChange={e => {
                          setPlusCodeInput(e.target.value);
                          if (plusCodeError) setPlusCodeError(null);
                        }}
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleActivatePlus();
                        }}
                        className="flex-1 bg-stone-100 border border-stone-300 rounded-xl px-3 py-2 text-xs uppercase font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleActivatePlus}
                        className="bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer"
                      >
                        {t.plusActivateCodeBtn}
                      </button>
                    </div>
                    {plusCodeError && (
                      <p className="text-[11px] font-semibold text-red-600 px-1">{plusCodeError}</p>
                    )}
                  </div>

                  {!isAndroidInstalledOrTwa && (
                    <div className="w-full bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 flex flex-col gap-2.5 text-center">
                      <p className="text-[11px] leading-snug text-[#1b4332] font-medium">
                        {t.plusAllAccessBanner}
                      </p>
                      <a
                        href={withLangParam('https://crazycamper.org', language)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-2.5 px-3 rounded-lg text-xs transition-colors shadow-xs flex items-center justify-center gap-1"
                      >
                        <span>{t.plusAllAccessBtn}</span>
                      </a>
                    </div>
                  )}

                  {!user ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLoginError(null);
                        setLoginInfo(null);
                        setShowPlusModal(false);
                        setShowLoginModal(true);
                      }}
                      className="w-full bg-white hover:bg-stone-50 text-[#1b4332] border-2 border-[#1b4332]/25 hover:border-[#1b4332]/50 font-bold py-2.5 px-3 rounded-xl text-xs cursor-pointer transition-all flex items-center justify-center gap-2 shadow-xs"
                    >
                      <span className="text-sm">🔐</span>
                      <span>{t.alreadyHavePlusLogin}</span>
                    </button>
                  ) : (
                    <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex flex-col gap-2 text-xs">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <span className="text-stone-600 truncate">
                            {t.loggedInAs} <strong className="text-[#1b4332]">{user.displayName || user.email}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-auto">
                          <button
                            type="button"
                            disabled={plusGrantCheckStatus.checking}
                            onClick={async () => {
                              setPlusGrantCheckStatus({ checking: true, error: null });
                              try {
                                const [hasUserDocPlus, hasEmailGrantPlus] = await Promise.all([
                                  checkUserFirestorePlus(user.uid).catch(() => false),
                                  user.email && user.emailVerified ? checkUserPlusGrant(user.email).catch(() => false) : Promise.resolve(false)
                                ]);
                                if (hasUserDocPlus || hasEmailGrantPlus) {
                                  setIsPlusUnlocked(true);
                                  setPlusUnlockedByGoogleGrant(true);
                                  localStorage.setItem('campingchefen_plus_unlocked', 'true');
                                  soundFX.playCash();
                                  addLog(
                                    `👑 Campingchefen Plus aktiverades via kontot (${user.email || user.uid})!`,
                                    'success'
                                  );
                                  setPlusGrantCheckStatus({ checking: false, error: null });
                                } else {
                                  setPlusGrantCheckStatus({
                                    checking: false,
                                    error: `${t.noActivePlusFound} (${user.email || user.uid}).`
                                  });
                                }
                              } catch {
                                setPlusGrantCheckStatus({
                                  checking: false,
                                  error: t.checkPlusError
                                });
                              }
                            }}
                            className="bg-white hover:bg-stone-100 disabled:opacity-60 border border-stone-300 text-[#1b4332] font-bold px-2.5 py-1 rounded-lg text-[11px] cursor-pointer shrink-0"
                          >
                            {plusGrantCheckStatus.checking ? '...' : `🔄 ${t.checkPlusBtn}`}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSignOut()}
                            className="text-stone-500 hover:text-red-600 text-[11px] font-semibold underline cursor-pointer"
                          >
                            {t.logout}
                          </button>
                        </div>
                      </div>
                      {plusGrantCheckStatus.error && (
                        <p className="text-[11px] font-semibold text-red-600">{plusGrantCheckStatus.error}</p>
                      )}
                    </div>
                  )}

                  {isAdmin && (
                    <button
                      onClick={handleSimulatePurchase}
                      className="text-[11px] text-amber-700 hover:underline text-center pt-0.5 cursor-pointer"
                    >
                      🛠️ Testa köpflöde direkt som Admin (Simulera Stripe)
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Campingchefen Plus Thank You Modal (Stripe return ?pro=success) */}
      {showThankYouModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border-4 border-yellow-400 flex flex-col gap-5 text-center relative overflow-hidden">
            {/* Background decorative glow */}
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-yellow-200/50 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-emerald-200/50 rounded-full blur-2xl pointer-events-none" />

            <button
              onClick={() => setShowThankYouModal(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 font-bold text-xl p-1 cursor-pointer z-10"
              aria-label={t.closeBtn}
            >
              ✕
            </button>

            {/* Hero Badge */}
            <div className="relative mx-auto">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-200 text-stone-950 flex items-center justify-center text-4xl shadow-lg ring-4 ring-yellow-100 animate-bounce">
                👑
              </div>
              <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-full text-xs shadow">
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <h2 className="text-2xl font-black text-[#1b4332]">
                {t.plusSuccessModalTitle}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                {t.plusSuccessModalDesc}
              </p>
            </div>

            {/* Bonus Box: Crazy Camper */}
            <div className="bg-gradient-to-br from-[#fefae0] to-[#faedcd] p-4 sm:p-5 rounded-2xl border-2 border-[#d4a373] text-left flex flex-col gap-3 shadow-xs">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#bc6c25] text-white flex items-center justify-center text-base shrink-0 shadow-xs">
                  🎁
                </div>
                <div>
                  <h4 className="font-black text-sm text-[#bc6c25]">{t.plusSuccessEcoTitle}</h4>
                  <p className="text-[11px] text-[#7f4f24]">{t.plusSuccessEcoSubtitle}</p>
                </div>
              </div>

              <p className="text-xs text-stone-700 leading-relaxed">
                {t.plusSuccessEcoDesc}
              </p>

              <a
                href={withLangParam('https://app.crazycamper.org', language)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#bc6c25] hover:bg-[#9c551b] text-white font-bold py-2.5 rounded-xl text-center text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <span>{t.plusSuccessOpenAppBtn}</span>
                <span>↗</span>
              </a>
            </div>

            <button
              onClick={() => {
                setShowThankYouModal(false);
                soundFX.playCash();
              }}
              className="w-full bg-gradient-to-r from-emerald-600 to-[#1b4332] hover:from-emerald-700 hover:to-[#143326] text-white font-bold py-3.5 rounded-xl shadow-md transition-all text-sm cursor-pointer"
            >
              {t.plusStartBuildingBtn}
            </button>
          </div>
        </div>
      )}

      {/* Next Campsite Goal-Reached Celebration & Transition Modal */}
      {pendingNextCampsite && (() => {
        const nextStartCapital = calculateNextLevelStartingCapital(pendingNextCampsite, season, isPlusUnlocked);
        const requiresPlusPurchase = pendingNextCampsite.isPlus && !isPlusUnlocked;
        const dismissPopupToStay = () => {
          setGoalPopupDismissedSiteId(currentCampsiteId);
          setPendingNextCampsite(null);
        };

        return (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-[70] animate-fade-in">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border-2 border-amber-400 ring-4 ring-emerald-500/20 flex flex-col gap-5 relative">
              <button
                type="button"
                onClick={dismissPopupToStay}
                className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 font-bold text-lg p-1 cursor-pointer"
                aria-label={t.closeBtn}
              >
                ✕
              </button>

              <div className="flex items-center gap-3.5 border-b border-stone-100 pb-4 pr-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-100 to-emerald-100 border border-amber-300 text-[#1b4332] flex items-center justify-center text-3xl shrink-0 shadow-xs">
                  🎉
                </div>
                <div className="min-w-0">
                  <span className="inline-block text-[10px] uppercase font-extrabold tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full mb-1">
                    🏆 {t.goalModalBadge.replace('{id}', String(currentCampsite.id))}
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#1b4332] leading-tight">
                    {t.goalModalTitle}
                  </h3>
                  <span className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                    <span>{pendingNextCampsite.imageEmoji}</span>
                    <span>
                      #{pendingNextCampsite.id}: <strong>{pendingNextCampsite.name}</strong> ({pendingNextCampsite.location})
                    </span>
                  </span>
                </div>
              </div>

              <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex flex-col gap-2 text-sm text-stone-700 leading-relaxed">
                <p>
                  {t.goalModalDesc
                    .replace('{money}', nextStartCapital.toLocaleString())
                    .replace('{name}', pendingNextCampsite.name)}
                </p>
                <p className="text-xs text-stone-600">
                  {t.goalModalFormulaHint}
                </p>
              </div>

              {requiresPlusPurchase && (
                <div className="bg-gradient-to-r from-amber-100 to-yellow-50 border border-amber-300 rounded-2xl p-3 text-xs font-semibold text-amber-950 flex items-center gap-2">
                  <span>👑</span>
                  <span>
                    {t.goalModalPlusNotice
                      .replace('{id}', String(pendingNextCampsite.id))
                      .replace('{name}', pendingNextCampsite.name)}
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                {requiresPlusPurchase ? (
                  <button
                    type="button"
                    onClick={() => {
                      dismissPopupToStay();
                      setShowPlusModal(true);
                    }}
                    className="w-full bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-stone-950 font-extrabold py-3.5 px-4 rounded-xl shadow-md transition-all text-sm cursor-pointer"
                  >
                    {t.goalModalUnlockPlusBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={confirmAdvanceToNextCampsite}
                    className="w-full bg-gradient-to-r from-[#1b4332] to-emerald-700 hover:from-[#143326] hover:to-emerald-800 text-white font-bold py-3.5 px-4 rounded-xl shadow-md transition-all text-sm cursor-pointer"
                  >
                    {t.goalModalAdvanceBtn
                      .replace('{name}', pendingNextCampsite.name)
                      .replace('{money}', nextStartCapital.toLocaleString())}
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismissPopupToStay}
                  className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold py-2.5 px-4 rounded-xl transition-colors text-xs cursor-pointer"
                >
                  {t.goalModalStayBtn}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Victory Modal (only shown once ALL 10 levels have been played and fulfilled) */}
      {showVictoryModal && allCampsitesCompletedInSeason && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border-4 border-yellow-400 flex flex-col gap-6 text-center">
            <div className="w-20 h-20 rounded-full bg-yellow-100 text-yellow-600 flex items-center justify-center text-4xl mx-auto shadow-inner">
              🏆
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-bold text-[#1b4332]">Grattis! Du har byggt upp Sveriges främsta campingkedja!</h2>
              <p className="text-sm text-stone-600">
                Du har spelat och uppfyllt kriterierna på alla {CAMPSITES.length} svenska campingbanor inklusive {lastCampsite.name} under Säsong {season}.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <a
                href={withLangParam('https://crazycamper.org', language)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#d8f3dc] hover:bg-[#b7e4c7] text-[#1b4332] font-bold py-3 rounded-xl shadow-xs transition-colors text-xs flex items-center justify-center gap-2"
              >
                <span>📍 Se riktiga campingplatser här på Campsite Swe ↗</span>
              </a>
              <button
                onClick={handleStartNextSeason}
                className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-3.5 rounded-xl shadow transition-colors text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-yellow-300" />
                <span>Starta nästa säsong (Tuffare ekonomi & högre sparmål)</span>
              </button>
              <button
                onClick={() => setShowVictoryModal(false)}
                className="text-stone-500 hover:text-stone-700 text-xs font-semibold py-2 cursor-pointer"
              >
                Fortsätt spela i nuvarande säsong
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Overnight Summary Modal */}
      {overnightSummary && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#d8f3dc] flex items-center justify-center text-xl">
                  🌅
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#1b4332]">{t.morningReportTitle}</h3>
                  <p className="text-xs text-stone-500">
                    {t.morningReportSubtitle
                      .replace('{prev}', String(day - 1))
                      .replace('{curr}', String(day))}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOvernightSummary(null)}
                className="text-stone-400 hover:text-stone-700 text-lg font-bold p-1"
                aria-label={t.closeBtn}
              >
                ✕
              </button>
            </div>

            <div className="bg-[#faedcd]/60 rounded-xl p-4 border border-[#d4a373]/40 flex flex-col gap-1.5">
              <div className="font-bold text-sm text-[#1b4332] flex items-center gap-2">
                <span>☀️</span> {overnightSummary.morningEventTitle}
              </div>
              <p className="text-xs text-stone-700">{overnightSummary.morningEventDesc}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 flex flex-col gap-1">
                <span className="text-xs text-stone-500">{t.netIncomeLabel}</span>
                <span className="text-lg font-bold text-emerald-700 tabular-nums">+{overnightSummary.income.toLocaleString()} {t.moneyLabel}</span>
              </div>
              <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 flex flex-col gap-1">
                <span className="text-xs text-stone-500">{t.newGuestsDeparturesLabel}</span>
                <span className="text-lg font-bold text-[#1b4332] tabular-nums">+{overnightSummary.newGuestsCount} / -{overnightSummary.departedCount}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wider">{t.nightReviewsLabel}</h4>
              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1">
                {overnightSummary.reviews.map((review, idx) => (
                  <div key={idx} className="bg-stone-50 p-3 rounded-xl border border-stone-200 text-xs italic text-stone-700">
                    "{review}"
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setOvernightSummary(null)}
              className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-3 rounded-xl shadow transition-colors text-sm"
            >
              {t.startDayMorningBtn}
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white border-t border-stone-200 py-4 px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
        <div className="flex items-center gap-2 flex-wrap">
          <span>Crazy Camper: Campingchefen ({t.seasonLabel} {season}) 🌲</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-amber-100 text-amber-900 border-amber-300">
            {t.priceBadgeAddons}
          </span>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setShowPrivacyModal(true)}
            className="hover:text-stone-800 underline transition-colors cursor-pointer"
          >
            {t.privacyLink}
          </button>
          <span>·</span>
          <button
            onClick={() => setShowTermsModal(true)}
            className="hover:text-stone-800 underline transition-colors cursor-pointer"
          >
            {t.termsLink}
          </button>
          <span>·</span>
          <button
            onClick={() => setShowEcosystemModal(true)}
            className="text-[#1b4332] hover:text-[#2d6a4f] font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>🎪 {t.ecoModalTitle}</span>
          </button>
          <span>·</span>
          {!isPlusUnlocked && (
            <button
              onClick={() => setShowPlusModal(true)}
              className="text-amber-600 hover:text-amber-700 font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 fill-amber-600" />
              <span>Campingchefen Plus (29 kr)</span>
            </button>
          )}
          <button
            onClick={handleRestartCareer}
            className="text-red-600 hover:text-red-700 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>🔄 Starta om karriär</span>
          </button>
        </div>
      </footer>

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 flex flex-col gap-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#1b4332]">Integritetspolicy</h2>
                <p className="text-[11px] text-stone-400">Crazy Camper: Campingchefen · Uppdaterad 2026</p>
              </div>
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="text-stone-400 hover:text-stone-700 text-lg font-bold p-1 cursor-pointer"
                aria-label="Stäng"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-3.5 text-xs text-stone-700 leading-relaxed">
              <p>
                Vi på Crazy Camper värnar om din integritet. Denna policy förklarar på ett enkelt sätt vilken data som behandlas när du spelar <strong>Crazy Camper: Campingchefen</strong>.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">1. Lokal lagring av speldata</h3>
              <p>
                Dina framsteg i spelet — inklusive kassa, betyg, byggnader, terrängredigeringar per bana och upplåsta förmåner — sparas lokalt på din egen enhet via webbläsarens <code>localStorage</code>. Vi lagrar inte din spelprofil på externa servrar.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">2. Inloggning &amp; Betalningar</h3>
              <p>
                Eventuell frivillig inloggning med Google hanteras säkert via <strong>Firebase Authentication</strong> (Google) — vi får aldrig tillgång till ditt lösenord. Köp av <em>Campingchefen Plus</em> hanteras av <strong>Stripe</strong>; kort- och betalningsuppgifter behandlas uteslutande av Stripe och lagras aldrig i spelet.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">3. Kakor (Cookies) &amp; App-cache (PWA)</h3>
              <p>
                Spelet använder lokal lagring och PWA-cache (Service Worker) för snabb laddning och möjlighet att spara spelet på hemskärmen. Inga tredjepartscookies för annonsspårning eller beteendestyrd reklam används.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">4. Externa länkar</h3>
              <p>
                Spelet länkar till övriga tjänster inom Crazy Camper (<code>crazycamper.org</code> och <code>app.crazycamper.org</code>). Externa webbplatser har egna integritetspolicys.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">5. Radering av data &amp; Kontakt</h3>
              <p>
                Du kan när som helst radera all lokalt sparad speldata genom knappen <em>Starta om karriär</em> eller genom att rensa webbplatsdata i din webbläsare. Vid frågor är du välkommen att kontakta oss via{' '}
                <a href={withLangParam('https://crazycamper.org', language)} target="_blank" rel="noopener noreferrer" className="text-[#1b4332] font-semibold underline">
                  crazycamper.org
                </a>.
              </p>
            </div>
            <button
              onClick={() => setShowPrivacyModal(false)}
              className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-3 rounded-xl shadow transition-colors text-sm cursor-pointer"
            >
              Stäng
            </button>
          </div>
        </div>
      )}

      {/* Terms of Service Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 flex flex-col gap-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#1b4332]">Användarvillkor</h2>
                <p className="text-[11px] text-stone-400">Crazy Camper: Campingchefen · Uppdaterad 2026</p>
              </div>
              <button
                onClick={() => setShowTermsModal(false)}
                className="text-stone-400 hover:text-stone-700 text-lg font-bold p-1 cursor-pointer"
                aria-label="Stäng"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-3.5 text-xs text-stone-700 leading-relaxed">
              <p>
                Genom att spela <strong>Crazy Camper: Campingchefen</strong> godkänner du nedanstående användarvillkor.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">1. Om tjänsten</h3>
              <p>
                Campingchefen är ett fristående simuleringsspel som tillhandahålls i underhållningssyfte i befintligt skick. Alla valutor, intäkter, kostnader, betyg och gästhändelser i spelet är helt fiktiva.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">2. Speldata &amp; Ansvar</h3>
              <p>
                All speldata och dina egna terrängändringar lagras lokalt i din webbläsare (<code>localStorage</code>). Vi ansvarar inte för förlorade framsteg om webbläsardata rensas, vid privat surfning eller vid byte av enhet.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">3. Campingchefen Plus &amp; Kampanjkoder</h3>
              <p>
                Uppgradering till <em>Campingchefen Plus</em> kan ske via engångsbetalning hos Stripe eller genom giltig kampanjkod utdelad av Crazy Camper. Kampanjkoder gäller enligt villkoren för respektive kampanj, kan vara tidsbegränsade och kan ändras eller avslutas utan föregående meddelande. Digitalt innehåll som låses upp omedelbart tillhandahålls i befintligt skick.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">4. Ändringar i spelet</h3>
              <p>
                Vi förbehåller oss rätten att löpande uppdatera, förbättra eller ändra spelmekanik, banor, priser i spelet samt dessa användarvillkor.
              </p>
              <h3 className="font-bold text-sm text-[#1b4332] mt-1">5. Upphovsrätt</h3>
              <p>
                All grafik, kartor, text, ljud och kod i <em>Crazy Camper: Campingchefen</em> skyddas av upphovsrätt och tillhör Crazy Camper. Innehållet får inte kopieras, säljas eller återpubliceras utan skriftligt tillstånd.
              </p>
            </div>
            <button
              onClick={() => setShowTermsModal(false)}
              className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-3 rounded-xl shadow transition-colors text-sm cursor-pointer"
            >
              Stäng
            </button>
          </div>
        </div>
      )}

      {/* Google & Email Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-stone-200 flex flex-col gap-5 text-center max-h-[92vh] overflow-y-auto">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-2xl mx-auto shadow-inner">
              {user ? '👤' : '🔐'}
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className="text-xl font-bold text-[#1b4332]">
                {user ? t.loggedInAs : t.loginModalTitle}
              </h2>
              <p className="text-xs text-stone-500">
                {user
                  ? (user.displayName ? `${user.displayName} (${user.email})` : user.email)
                  : t.loginModalDesc}
              </p>
              {user && isPlusUnlocked && (
                <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-900 bg-emerald-100 border border-emerald-300 py-1 px-3 rounded-full mx-auto mt-1">
                  <span>✅</span>
                  <span>{t.plusActiveStatusTitle}</span>
                </div>
              )}
            </div>

            {loginError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs font-medium text-left">
                {loginError}
              </div>
            )}

            {loginInfo && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-medium text-left">
                {loginInfo}
              </div>
            )}

            {!user ? (
              <div className="flex flex-col gap-4">
                {/* Google Login button at the top */}
                <button
                  type="button"
                  disabled={authInProgress}
                  onClick={handleGoogleSignIn}
                  className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] disabled:opacity-60 text-white font-bold py-3 rounded-xl shadow transition-colors text-sm cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>🔐</span>
                  <span>{authInProgress ? '...' : t.loginGoogleContinue}</span>
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3 text-[11px] font-semibold text-stone-400 uppercase tracking-wide">
                  <div className="flex-1 h-px bg-stone-200" />
                  <span>{t.loginOrDivider}</span>
                  <div className="flex-1 h-px bg-stone-200" />
                </div>

                {/* Mode Switch: Sign in / Create account */}
                <div className="grid grid-cols-2 gap-1.5 bg-stone-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signin');
                      setLoginError(null);
                      setLoginInfo(null);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      authMode === 'signin'
                        ? 'bg-white text-[#1b4332] shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {t.loginTabSignIn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setLoginError(null);
                      setLoginInfo(null);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      authMode === 'signup'
                        ? 'bg-white text-[#1b4332] shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {t.loginTabSignUp}
                  </button>
                </div>

                {/* Email & Password Form */}
                <form onSubmit={handleEmailAuthSubmit} className="flex flex-col gap-3 text-left" noValidate>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="auth-email-input" className="text-xs font-semibold text-stone-700">
                      {t.emailLabel}
                    </label>
                    <input
                      id="auth-email-input"
                      type="email"
                      autoComplete="email"
                      value={authEmail}
                      onChange={e => setAuthEmail(e.target.value)}
                      placeholder={t.emailPlaceholder}
                      disabled={authInProgress}
                      className="w-full bg-stone-50 border border-stone-300 focus:border-[#1b4332] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm outline-none transition-colors"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="auth-password-input" className="text-xs font-semibold text-stone-700">
                        {t.passwordLabel}
                      </label>
                      <button
                        type="button"
                        disabled={authInProgress}
                        onClick={handlePasswordReset}
                        className="text-[11px] font-semibold text-[#1b4332] hover:underline cursor-pointer disabled:opacity-60"
                      >
                        {t.forgotPasswordLink}
                      </button>
                    </div>
                    <input
                      id="auth-password-input"
                      type="password"
                      autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                      value={authPassword}
                      onChange={e => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      disabled={authInProgress}
                      className="w-full bg-stone-50 border border-stone-300 focus:border-[#1b4332] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm outline-none transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authInProgress}
                    className="w-full bg-[#d4a373] hover:bg-[#bc6c25] disabled:opacity-60 text-white font-bold py-2.5 rounded-xl shadow-xs transition-colors text-sm cursor-pointer mt-1"
                  >
                    {authInProgress
                      ? '...'
                      : authMode === 'signup'
                        ? t.loginTabSignUp
                        : t.loginTabSignIn}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="text-stone-500 hover:text-stone-700 text-xs font-semibold py-1.5 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  disabled={plusGrantCheckStatus.checking}
                  onClick={async () => {
                    setPlusGrantCheckStatus({ checking: true, error: null });
                    try {
                      const [hasUserDocPlus, hasEmailGrantPlus] = await Promise.all([
                        checkUserFirestorePlus(user.uid).catch(() => false),
                        user.email && user.emailVerified ? checkUserPlusGrant(user.email).catch(() => false) : Promise.resolve(false)
                      ]);
                      if (hasUserDocPlus || hasEmailGrantPlus) {
                        setIsPlusUnlocked(true);
                        setPlusUnlockedByGoogleGrant(true);
                        localStorage.setItem('campingchefen_plus_unlocked', 'true');
                        setShowLoginModal(false);
                        setShowThankYouModal(true);
                        soundFX.playCash();
                        addLog(
                          `👑 Campingchefen Plus aktiverades via kontot (${user.email || user.uid})!`,
                          'success'
                        );
                        setPlusGrantCheckStatus({ checking: false, error: null });
                      } else {
                        setPlusGrantCheckStatus({
                          checking: false,
                          error: `${t.noActivePlusFound} (${user.email || user.uid}).`
                        });
                      }
                    } catch {
                      setPlusGrantCheckStatus({
                        checking: false,
                        error: t.checkPlusError
                      });
                    }
                  }}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl shadow text-xs cursor-pointer"
                >
                  {plusGrantCheckStatus.checking ? '...' : `🔄 ${t.checkPlusBtn}`}
                </button>
                {plusGrantCheckStatus.error && (
                  <p className="text-[11px] font-semibold text-red-600">{plusGrantCheckStatus.error}</p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    handleSignOut();
                    setShowLoginModal(false);
                  }}
                  className="w-full bg-stone-100 hover:bg-stone-200 text-red-700 font-bold py-2.5 rounded-xl text-xs cursor-pointer"
                >
                  {t.logout}
                </button>
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="text-stone-500 hover:text-stone-700 text-xs font-semibold py-2 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Admin & Testpanel Modal (Strictly gated behind verified Firebase Auth Admin) */}
      {isAdmin && showAdminModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border-4 border-amber-400 flex flex-col gap-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl shadow-inner">
                  🛡️
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#1b4332]">Admin & Testpanel</h2>
                  <p className="text-xs text-stone-500">Exklusiva utvecklar- och testverktyg för {user?.email}</p>
                </div>
              </div>
              <button
                onClick={() => setShowAdminModal(false)}
                className="text-stone-400 hover:text-stone-700 text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-6 text-xs text-stone-700">
              {/* Section 1: Quick Jump Campsites */}
              <div className="flex flex-col gap-2.5 bg-stone-50 p-4 rounded-2xl border border-stone-200">
                <h3 className="font-bold text-sm text-[#1b4332] flex items-center gap-1.5">
                  <span>🗺️</span> Hoppa till valfri camping (Nivå 1–{CAMPSITES.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CAMPSITES.map(c => {
                    const siteGrid = resolveCampsiteGrid(c, terrainBySite[c.id]);
                    return (
                      <button
                        key={c.id}
                        onClick={() => {
                          setCurrentCampsiteId(c.id);
                          setPlots(createInitialPlotsForCampsite(siteGrid.cols, siteGrid.rows, siteGrid.terrain));
                          setSelectedPlotId(null);
                          setDaysWithoutDevelopment(0);
                          setDevelopedToday(false);
                          setStagnationArticlePublished(false);
                          setDaysWithoutMowing(0);
                          setMowedToday(false);
                          setLawnCompanyRequired(false);
                          setUnpaidLawnInvoice(0);
                          setPraisedPlusTypesOnSite([]);
                          setLastWorldEventDay(0);
                          addLog(`🛡️ [Admin] Hoppade direkt till ${c.name} (${c.location})`, 'success');
                          setShowAdminModal(false);
                        }}
                        className={`p-2.5 rounded-xl border text-left font-semibold transition-all cursor-pointer flex items-center justify-between ${
                          currentCampsiteId === c.id ? 'bg-[#d8f3dc] border-[#588157] text-[#1b4332]' : 'bg-white border-stone-200 hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span>{c.imageEmoji}</span>
                          <div>
                            <div className="font-bold">{c.name}</div>
                            <div className="text-[10px] text-stone-500">Nivå {c.id} · {siteGrid.cols}×{siteGrid.rows} rutor</div>
                          </div>
                        </div>
                        {currentCampsiteId === c.id && <span className="text-[10px] font-bold text-emerald-700">Aktiv</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Season & Prestige Difficulty Scaling */}
              <div className="flex flex-col gap-3 bg-stone-50 p-4 rounded-2xl border border-stone-200">
                <h3 className="font-bold text-sm text-[#1b4332] flex items-center gap-1.5">
                  <span>📈</span> Säsong & Prestige-nivå (Testa svårighetsgrad)
                </h3>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">Välj säsong:</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[1, 2, 4, 6, 8, 10].map(s => (
                      <button
                        key={s}
                        onClick={() => setSeason(s)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
                          season === s ? 'bg-[#1b4332] text-white' : 'bg-white border border-stone-300 hover:bg-stone-100'
                        }`}
                      >
                        Säsong {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200 flex flex-col">
                    <span className="text-stone-400 text-[10px]">Intäktsfaktor</span>
                    <span className="font-mono font-bold text-emerald-700 text-sm">{(Math.max(0.55, Math.pow(0.92, season - 1))).toFixed(2)}x</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200 flex flex-col">
                    <span className="text-stone-400 text-[10px]">Kostnadsfaktor</span>
                    <span className="font-mono font-bold text-red-600 text-sm">{(Math.min(1.8, Math.pow(1.10, season - 1))).toFixed(2)}x</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200 flex flex-col">
                    <span className="text-stone-400 text-[10px]">Kapitalkrav</span>
                    <span className="font-mono font-bold text-amber-700 text-sm">{(1 + (season - 1) * 0.25).toFixed(2)}x</span>
                  </div>
                </div>
              </div>

              {/* Section 3: Plus & Test Cheats */}
              <div className="flex flex-col gap-3 bg-stone-50 p-4 rounded-2xl border border-stone-200">
                <h3 className="font-bold text-sm text-[#1b4332] flex items-center gap-1.5">
                  <span>⚡</span> Resurser & Plus-status
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => {
                      setIsPlusUnlocked(!isPlusUnlocked);
                      addLog(`🛡️ [Admin] Campingchefen Plus är nu ${!isPlusUnlocked ? 'AKTIVERAD' : 'AVAKTIVERAD'}`, 'success');
                    }}
                    className={`px-4 py-2 rounded-xl font-bold text-xs cursor-pointer transition-colors flex items-center gap-1.5 ${
                      isPlusUnlocked ? 'bg-amber-500 text-stone-950' : 'bg-white border border-stone-300 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <Crown className="w-4 h-4 fill-current" />
                    <span>Campingchefen Plus: {isPlusUnlocked ? 'PÅ (Test)' : 'AV'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setMoney(m => m + 10000);
                      addLog('🛡️ [Admin] Lade till +10 000 kr testkapital', 'success');
                      soundFX.playCash();
                    }}
                    className="bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold px-3.5 py-2 rounded-xl text-xs cursor-pointer shadow-xs"
                  >
                    +10 000 kr testkapital 💰
                  </button>

                  <button
                    onClick={() => {
                      setRating(r => Math.min(5.0, r + 0.5));
                      addLog('🛡️ [Admin] Höjde betyget med +0.5 ⭐', 'success');
                      soundFX.playCash();
                    }}
                    className="bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold px-3.5 py-2 rounded-xl text-xs cursor-pointer shadow-xs"
                  >
                    +0.5 ⭐ betyg ✨
                  </button>

                  <button
                    onClick={() => {
                      setShowAdminModal(false);
                      setShowThankYouModal(true);
                      soundFX.playCash();
                    }}
                    className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold px-3.5 py-2 rounded-xl text-xs cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <span>🎁 Visa Tackruta (Stripe-retur)</span>
                  </button>
                </div>
              </div>

              {/* Section 4: Manual Plus Access Management by Email (Firestore) */}
              <div className="flex flex-col gap-3 bg-amber-50/70 p-4 rounded-2xl border-2 border-amber-300">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-[#1b4332] flex items-center gap-1.5">
                    <span>👑</span> Ge Plus-funktion manuellt via e-post
                  </h3>
                  <span className="text-[10px] font-bold bg-white text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full">
                    {plusGrants.filter(g => g.active).length} aktiva
                  </span>
                </div>
                <p className="text-[11px] text-stone-600 leading-snug">
                  Lägg till en användares Google-e-post nedan. När personen loggar in med Google låses Campingchefen Plus upp automatiskt med full funktion.
                </p>

                <form onSubmit={handleAdminGrantPlusEmail} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    maxLength={PLUS_GRANT_EMAIL_MAX_LENGTH}
                    value={adminGrantEmailInput}
                    onChange={e => setAdminGrantEmailInput(e.target.value)}
                    placeholder="anvandare@gmail.com"
                    className="flex-1 bg-white border border-stone-300 focus:border-[#1b4332] focus:outline-none rounded-xl px-3 py-2 text-xs text-stone-800"
                  />
                  <input
                    type="text"
                    maxLength={PLUS_GRANT_NOTE_MAX_LENGTH}
                    value={adminGrantNoteInput}
                    onChange={e => setAdminGrantNoteInput(e.target.value)}
                    placeholder="Anteckning (valfri)"
                    className="sm:w-40 bg-white border border-stone-300 focus:border-[#1b4332] focus:outline-none rounded-xl px-3 py-2 text-xs text-stone-800"
                  />
                  <button
                    type="submit"
                    disabled={adminGrantSaving}
                    className="bg-[#1b4332] hover:bg-[#2d6a4f] disabled:opacity-60 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer transition-colors whitespace-nowrap shadow-xs"
                  >
                    {adminGrantSaving ? 'Sparar...' : '➕ Ge Plus'}
                  </button>
                </form>

                {adminGrantFeedback && (
                  <div
                    className={`rounded-xl px-3 py-2 text-[11px] font-semibold border ${
                      adminGrantFeedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                        : 'bg-red-50 text-red-800 border-red-300'
                    }`}
                  >
                    {adminGrantFeedback.text}
                  </div>
                )}

                <div className="flex flex-col gap-1.5 max-h-52 overflow-y-auto pr-0.5">
                  {plusGrantsLoading ? (
                    <div className="text-[11px] text-stone-500 py-2 text-center">
                      Hämtar Plus-användare...
                    </div>
                  ) : plusGrants.length === 0 ? (
                    <div className="bg-white/80 border border-dashed border-amber-300 rounded-xl p-3 text-center text-[11px] text-stone-500">
                      Inga manuella Plus-användare tillagda ännu.
                    </div>
                  ) : (
                    plusGrants.map(grant => (
                      <div
                        key={grant.id}
                        className="bg-white border border-stone-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-xs text-[#1b4332] break-all">{grant.email}</span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                                grant.active
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-stone-200 text-stone-600'
                              }`}
                            >
                              {grant.active ? '✅ Aktiv Plus' : '⏸️ Pausad'}
                            </span>
                          </div>
                          {grant.note && (
                            <div className="text-[10px] text-stone-500 truncate">{grant.note}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleAdminTogglePlusGrant(grant)}
                            className="bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold px-2.5 py-1 rounded-lg text-[10px] cursor-pointer transition-colors"
                          >
                            {grant.active ? 'Pausa' : 'Aktivera'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdminRevokePlusGrant(grant)}
                            className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold px-2.5 py-1 rounded-lg text-[10px] cursor-pointer transition-colors"
                          >
                            Ta bort
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowAdminModal(false)}
              className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-3 rounded-xl shadow transition-colors text-sm cursor-pointer"
            >
              Klar & Stäng panel
            </button>
          </div>
        </div>
      )}

      {/* Crazy Camper Universe / Ecosystem Modal */}
      {showEcosystemModal && (
        <div
          onClick={() => setShowEcosystemModal(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#fefae0] rounded-3xl max-w-4xl w-full p-5 sm:p-8 shadow-2xl border-4 border-[#588157] flex flex-col gap-5 max-h-[90vh] overflow-y-auto relative"
          >
            <button
              onClick={() => setShowEcosystemModal(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/80 hover:bg-white text-stone-500 hover:text-stone-800 font-bold text-lg flex items-center justify-center shadow-xs border border-stone-200 cursor-pointer transition-colors"
              aria-label="Stäng"
            >
              ✕
            </button>

            <div className="flex flex-col gap-1.5 pr-10 border-b border-[#d4a373]/40 pb-4">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2d6a4f] bg-[#d8f3dc] px-3 py-1 rounded-full w-fit">
                <span>Crazy Camper</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#1b4332] leading-snug">
                🎪 {t.ecoModalTitle}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                {t.ecoModalSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CRAZY_CAMPER_APPS_10.map((appItem, idx) => {
                const isHere = isCurrentCrazyCamperApp(appItem.id);
                const isLastOdd = idx === CRAZY_CAMPER_APPS_10.length - 1 && CRAZY_CAMPER_APPS_10.length % 2 === 1;
                return (
                  <a
                    key={appItem.id}
                    href={withLangParam(appItem.url, language)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group bg-white rounded-2xl p-4 sm:p-5 border-2 transition-all duration-200 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 ${
                      isHere
                        ? 'border-emerald-500 ring-2 ring-emerald-200/70 bg-gradient-to-br from-white to-emerald-50/40'
                        : 'border-stone-200 hover:border-[#588157]'
                    } ${isLastOdd ? 'md:col-span-2' : ''}`}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-[#faedcd] border border-[#d4a373]/40 flex items-center justify-center text-2xl shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                            {appItem.emoji}
                          </div>
                          <div>
                            <h3 className="font-extrabold text-sm sm:text-base text-[#1b4332] group-hover:text-[#2d6a4f] transition-colors">
                              {appItem.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${appItem.badgeColor}`}>
                                {appItem.badge[language] || appItem.badge.sv}
                              </span>
                              {isHere && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white shadow-xs">
                                  ✓ {t.ecoCurrentAppBadge}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-stone-600 leading-relaxed">
                        {appItem.description[language] || appItem.description.sv}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                      <span className="text-[11px] font-medium text-stone-400">
                        {appItem.url.replace('https://', '')}
                      </span>
                      <span className="bg-[#1b4332] group-hover:bg-[#2d6a4f] text-white font-bold text-xs px-3.5 py-1.5 rounded-xl shadow-xs transition-colors inline-flex items-center gap-1">
                        <span>{t.ecoOpenBtn} ↗</span>
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <a
                href={withLangParam('https://crazycamper.org', language)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-[#2d6a4f] hover:underline"
              >
                {t.ecoModalExploreAll}
              </a>
              <button
                onClick={() => setShowEcosystemModal(false)}
                className="w-full sm:w-auto bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold px-6 py-2.5 rounded-xl shadow-xs transition-colors text-sm cursor-pointer"
              >
                {t.closeBtn}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* PWA Home Screen Install Mini-Guide Modal (iOS Safari & Android Chrome fallback) */}
      {showInstallGuideModal && (
        <div
          onClick={() => setShowInstallGuideModal(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#fefae0] rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-4 border-[#588157] flex flex-col gap-4 relative"
          >
            <button
              type="button"
              onClick={() => setShowInstallGuideModal(false)}
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-stone-500 hover:text-stone-800 font-bold flex items-center justify-center shadow-xs border border-stone-200 cursor-pointer"
              aria-label="Stäng"
            >
              ✕
            </button>

            <div className="pr-8">
              <h2 className="text-lg sm:text-xl font-black text-[#1b4332]">
                📲 Spara appen på din hemskärm
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-1">
                Lägg till Campingchefen på mobilen så öppnas spelet i helskärm precis som en vanlig app!
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {/* iPhone / iPad (Safari) */}
              <div
                className={`rounded-2xl p-3.5 border-2 transition-colors ${
                  isIOSDevice
                    ? 'bg-emerald-50/90 border-emerald-500 shadow-xs'
                    : 'bg-white border-stone-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-extrabold text-sm text-[#1b4332] flex items-center gap-1.5">
                    <span>🍎</span>
                    <span>iPhone / iPad (Safari)</span>
                  </span>
                  {isIOSDevice && (
                    <span className="text-[10px] font-bold text-emerald-800">Din enhet</span>
                  )}
                </div>
                <ol className="text-xs sm:text-sm text-stone-700 space-y-1.5">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#1b4332] shrink-0">1.</span>
                    <span>
                      Tryck på <strong>Dela-symbolen</strong> (fyrkant med pil uppåt ⬆️) längst ner i webbläsaren.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#1b4332] shrink-0">2.</span>
                    <span>
                      Scrolla ner och välj <strong>&apos;Lägg till på hemskärmen&apos;</strong> ➕.
                    </span>
                  </li>
                </ol>
              </div>

              {/* Android (Chrome) */}
              <div
                className={`rounded-2xl p-3.5 border-2 transition-colors ${
                  isAndroidDevice
                    ? 'bg-emerald-50/90 border-emerald-500 shadow-xs'
                    : 'bg-white border-stone-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-extrabold text-sm text-[#1b4332] flex items-center gap-1.5">
                    <span>🤖</span>
                    <span>Android (Chrome)</span>
                  </span>
                  {isAndroidDevice && (
                    <span className="text-[10px] font-bold text-emerald-800">Din enhet</span>
                  )}
                </div>
                <ol className="text-xs sm:text-sm text-stone-700 space-y-1.5">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#1b4332] shrink-0">1.</span>
                    <span>
                      Tryck på de <strong>tre prickarna (⋮)</strong> uppe till höger.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#1b4332] shrink-0">2.</span>
                    <span>
                      Välj <strong>&apos;Installera appen&apos;</strong> eller <strong>&apos;Lägg till på startskärmen&apos;</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowInstallGuideModal(false)}
              className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-2.5 rounded-xl shadow-xs transition-colors text-sm cursor-pointer"
            >
              Okej, jag förstår 👍
            </button>
          </div>
        </div>
      )}
      {/* Reception Hub Modal (opened by clicking the Reception building drawn on any map) */}
      <ReceptionHubModal
        isOpen={isReceptionHubOpen}
        onClose={() => setIsReceptionHubOpen(false)}
        campsiteName={currentCampsite.name}
        campsiteLocation={currentCampsite.location}
        season={season}
        day={day}
        money={money}
        rating={rating}
        costFactor={costFactor}
        guests={guests}
        eventLog={eventLog}
        campaigns={campaigns}
        reviewsList={reviewsList}
        stats={stats}
        milestones={milestones}
        onBuyCampaign={buyCampaign}
        onInspectGuestPlot={plotId => {
          setActiveTab('camping');
          setIsTerrainEditMode(false);
          setSelectedPlotId(plotId);
        }}
        onOpenFullTab={tab => navigateTab(tab)}
      />
    </div>
  );
}
