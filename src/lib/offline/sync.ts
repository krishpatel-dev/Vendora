import { offlineDb } from './db';
import { PendingOperation } from '@/types/database';

/**
 * Vendora Offline Sync Engine
 * Handles saving operations offline with unique idempotency keys,
 * tracking network status, and gracefully synchronizing with Supabase when online.
 */

export class SyncEngine {
  private isSyncing = false;
  private listeners: Array<(isOnline: boolean, pendingCount: number) => void> = [];

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleNetworkChange(true));
      window.addEventListener('offline', () => this.handleNetworkChange(false));
    }
  }

  public subscribe(callback: (isOnline: boolean, pendingCount: number) => void) {
    this.listeners.push(callback);
    // Initial notification
    this.notify();
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  private async notify() {
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const pendingCount = await this.getPendingCount();
    this.listeners.forEach(cb => cb(isOnline, pendingCount));
  }

  private async handleNetworkChange(isOnline: boolean) {
    await this.notify();
    if (isOnline) {
      await this.syncPendingOperations();
    }
  }

  public async getPendingCount(): Promise<number> {
    if (typeof window === 'undefined' || !offlineDb.pending_operations) return 0;
    try {
      return await offlineDb.pending_operations.where('status').equals('pending').count();
    } catch {
      return 0;
    }
  }

  public async getPendingOperations(): Promise<PendingOperation[]> {
    if (typeof window === 'undefined' || !offlineDb.pending_operations) return [];
    try {
      return await offlineDb.pending_operations.where('status').equals('pending').toArray();
    } catch {
      return [];
    }
  }

  /**
   * Queue an operation locally when offline or for guaranteed local-first persistence
   */
  public async queueOperation(
    businessId: string,
    operationType: string,
    payload: Record<string, unknown>,
    customIdempotencyKey?: string
  ): Promise<PendingOperation> {
    const idempotencyKey =
      customIdempotencyKey || `op_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const pendingOp: PendingOperation = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      business_id: businessId,
      idempotency_key: idempotencyKey,
      operation_type: operationType,
      payload,
      status: 'pending',
      created_at: new Date().toISOString()
    };

    if (typeof window !== 'undefined' && offlineDb.pending_operations) {
      const existing = await offlineDb.pending_operations
        .where('idempotency_key')
        .equals(idempotencyKey)
        .first()
        .catch(() => null);
      if (existing) {
        return existing;
      }
      await offlineDb.pending_operations.add(pendingOp);
      await this.notify();
    }

    // If online, trigger sync attempt
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      this.syncPendingOperations();
    }

    return pendingOp;
  }

  /**
   * Synchronize pending operations with server
   */
  public async syncPendingOperations(): Promise<{ synced: number; failed: number }> {
    if (this.isSyncing || typeof window === 'undefined' || !offlineDb.pending_operations) {
      return { synced: 0, failed: 0 };
    }

    this.isSyncing = true;
    let synced = 0;
    let failed = 0;

    try {
      const pendingOps = await offlineDb.pending_operations.where('status').equals('pending').toArray();

      for (const op of pendingOps) {
        try {
          const res = await fetch('/api/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ operation: op })
          });

          if (res.ok) {
            await offlineDb.pending_operations.update(op.id, {
              status: 'synced',
              synced_at: new Date().toISOString()
            });
            synced++;
          } else {
            const errData = await res.json().catch(() => ({}));
            await offlineDb.pending_operations.update(op.id, {
              status: 'failed',
              error_message: errData.error || 'Sync request failed'
            });
            failed++;
          }
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Network error during sync';
          await offlineDb.pending_operations.update(op.id, {
            status: 'failed',
            error_message: message
          });
          failed++;
        }
      }
    } finally {
      this.isSyncing = false;
      await this.notify();
    }

    return { synced, failed };
  }
}

export const syncEngine = new SyncEngine();
