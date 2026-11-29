import { isSupabaseConfigured } from '../supabaseClient';
import { LocalBackend } from './localBackend';
import { SupabaseBackend } from './supabaseBackend';
import type { CafeBackend } from './types';

export const backend: CafeBackend = isSupabaseConfigured ? new SupabaseBackend() : new LocalBackend();

export type { CafeBackend, RoomChannelHandle, RoomSnapshot, RoomSubscriptionHandlers, ConnectionState } from './types';
