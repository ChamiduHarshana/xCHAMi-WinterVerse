import { DEMO_SURPRISES } from '../data/demoSurprises';
import type { CreateSurpriseInput, SurpriseRecord } from '../types/surprise';

const LOCAL_STORAGE_KEY = 'christmas_ar_demo_surprises_v1';
const memorySurprisesFallback: Record<string, SurpriseRecord> = {};

function generateSurpriseId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function readLocalSurprises(): Record<string, SurpriseRecord> {
  if (typeof window === 'undefined') return { ...memorySurprisesFallback };
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { ...memorySurprisesFallback };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...memorySurprisesFallback };
    }
    const cleanMap: Record<string, SurpriseRecord> = { ...memorySurprisesFallback };
    Object.entries(parsed as Record<string, unknown>).forEach(([key, value]) => {
      if (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        typeof (value as Partial<SurpriseRecord>).id === 'string' &&
        typeof (value as Partial<SurpriseRecord>).creatorUid === 'string'
      ) {
        cleanMap[key] = value as SurpriseRecord;
      }
    });
    return cleanMap;
  } catch {
    return { ...memorySurprisesFallback };
  }
}

function writeLocalSurprises(map: Record<string, SurpriseRecord>): void {
  Object.keys(memorySurprisesFallback).forEach((key) => {
    if (!map[key]) delete memorySurprisesFallback[key];
  });
  Object.assign(memorySurprisesFallback, map);
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota or private-mode errors and rely on in-memory store
  }
}

export async function getSurpriseById(id: string): Promise<SurpriseRecord | null> {
  if (DEMO_SURPRISES[id]) {
    return DEMO_SURPRISES[id];
  }

  const localMap = readLocalSurprises();
  return localMap[id] ?? null;
}

export async function listMySurprises(uid: string, _isDemoUser?: boolean): Promise<SurpriseRecord[]> {
  const localMap = readLocalSurprises();
  return Object.values(localMap)
    .filter((item) => item.creatorUid === uid)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function createSurprise(
  uid: string,
  input: CreateSurpriseInput,
  _isDemoUser?: boolean,
): Promise<SurpriseRecord> {
  const id = generateSurpriseId();
  const senderName = input.senderName.trim().slice(0, 80);
  const recipientName = input.recipientName.trim().slice(0, 80);
  const wishMessage = input.wishMessage.trim().slice(0, 1500);
  const secretNote = input.secretNote?.trim().slice(0, 500) || '';
  const now = Date.now();

  const record: SurpriseRecord = {
    id,
    creatorUid: uid,
    senderName,
    recipientName,
    sceneType: input.sceneType,
    wishMessage,
    secretNote: secretNote || undefined,
    photoUrl: input.photoUrl,
    audioUrl: input.audioUrl,
    createdAt: now,
    updatedAt: now,
    isDemo: true,
  };

  const localMap = readLocalSurprises();
  localMap[id] = record;
  writeLocalSurprises(localMap);
  return record;
}

export async function deleteSurpriseById(
  id: string,
  _isDemoUser?: boolean,
): Promise<void> {
  const localMap = readLocalSurprises();
  if (localMap[id]) {
    delete localMap[id];
    writeLocalSurprises(localMap);
  }
}
