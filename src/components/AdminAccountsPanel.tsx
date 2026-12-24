import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  KeyRound,
  Plus,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../api';
import { RunsaCrestSpinner, RunsaLoadingOverlay } from './RunsaLoader';
import type { AdminAccount } from '../types';

const inputCls =
  'w-full px-3.5 py-2.5 bg-[var(--surface-subtle)] focus:bg-[var(--surface-card-strong)] border border-[var(--hairline)] rounded-xl text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors';
const selectCls =
  'w-full px-3.5 py-2.5 bg-[var(--surface-select)] border border-[var(--hairline)] rounded-xl text-[13px] text-[var(--text-primary)] outline-none transition-colors';
const labelCls = 'block text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]';

interface QueuedAdmin {
  queueId: string;
  full_name: string;
  email: string;
  password: string;
  role: 'admin' | 'super_admin';
}

interface AdminAccountsPanelProps {
  onBack?: () => void;
}

function formatDate(raw: string): string {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return raw;
  return dt.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function AdminAccountsPanel({ onBack }: AdminAccountsPanelProps) {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Create form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'super_admin'>('admin');
  const [queuedAdmins, setQueuedAdmins] = useState<QueuedAdmin[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Per-row password reset & action state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  // Ref lock prevents ultra-fast double clicks before React re-renders disabled state
  const actionLockRef = useRef(false);
  const [overlayState, setOverlayState] = useState<{
    visible: boolean;
    label: string;
    detail: string;
    progress: { current: number; total: number } | null;
  }>({
    visible: false,
    label: 'Saving...',
    detail: 'Please wait while your changes are applied.',
    progress: null,
  });

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getAdmins();
      setAdmins(res.admins);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load administrator accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const validateDraft = (): string | null => {
    const cleanEmail = email.trim();
    if (!cleanEmail) return 'Please enter an email address.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return 'Please enter a valid email address.';
    }
    if (password && password.length < 8) {
      return 'Initial password must be at least 8 characters long.';
    }
    const lower = cleanEmail.toLowerCase();
    if (queuedAdmins.some((item) => item.email.toLowerCase() === lower)) {
      return `${cleanEmail} is already in your queue.`;
    }
    return null;
  };

  const handleQueueAdmin = () => {
    setError('');
    setFeedback('');
    const errMsg = validateDraft();
    if (errMsg) {
      setError(errMsg);
      return;
    }
    setQueuedAdmins((prev) => [
      ...prev,
      {
        queueId: `adm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
      },
    ]);
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('admin');
  };

  const removeQueuedAdmin = (queueId: string) => {
    setQueuedAdmins((prev) => prev.filter((item) => item.queueId !== queueId));
  };

  const handleCreateAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (actionLockRef.current || submitting || busyId !== null) return;
    setError('');
    setFeedback('');

    const batch: QueuedAdmin[] = [...queuedAdmins];
    const hasDraft = Boolean(email.trim());
    if (hasDraft) {
      const errMsg = validateDraft();
      if (errMsg) {
        setError(errMsg);
        return;
      }
      batch.push({
        queueId: 'draft',
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
    }

    if (batch.length === 0) {
      setError('Enter an administrator email or add accounts to the queue first.');
      return;
    }

    actionLockRef.current = true;
    setSubmitting(true);
    setOverlayState({
      visible: true,
      label: batch.length === 1 ? 'Saving administrator account...' : `Saving ${batch.length} administrator accounts...`,
      detail: 'Please wait — do not click again until saving completes.',
      progress: batch.length > 1 ? { current: 1, total: batch.length } : null,
    });

    const succeededQueueIds = new Set<string>();
    const failures: string[] = [];
    let invitedCount = 0;
    let addedCount = 0;

    try {
      for (let i = 0; i < batch.length; i++) {
        const item = batch[i];
        setOverlayState((prev) => ({
          ...prev,
          label:
            batch.length === 1
              ? `Saving ${item.email}...`
              : `Saving administrator ${i + 1} of ${batch.length}...`,
          detail: item.full_name ? `${item.full_name} (${item.email})` : item.email,
          progress: batch.length > 1 ? { current: i + 1, total: batch.length } : null,
        }));
        try {
          const res = await api.createAdmin({
            email: item.email,
            full_name: item.full_name,
            password: item.password || undefined,
            role: item.role,
          });
          succeededQueueIds.add(item.queueId);
          if (res.invited) invitedCount += 1;
          else addedCount += 1;
        } catch (err) {
          failures.push(`${item.email}: ${err instanceof Error ? err.message : 'Unable to save.'}`);
        }
      }

      if (hasDraft && succeededQueueIds.has('draft')) {
        setFullName('');
        setEmail('');
        setPassword('');
        setRole('admin');
      }
      setQueuedAdmins((prev) => prev.filter((item) => !succeededQueueIds.has(item.queueId)));

      if (addedCount > 0 || invitedCount > 0) {
        const parts: string[] = [];
        if (addedCount > 0) parts.push(`added ${addedCount} admin${addedCount === 1 ? '' : 's'}`);
        if (invitedCount > 0) parts.push(`sent ${invitedCount} invitation${invitedCount === 1 ? '' : 's'}`);
        setFeedback(`Successfully ${parts.join(' and ')}.`);
        await loadAdmins();
      }
      if (failures.length > 0) {
        setError(`Could not save: ${failures.join(' · ')}`);
      }
    } finally {
      actionLockRef.current = false;
      setSubmitting(false);
      setOverlayState((prev) => ({ ...prev, visible: false, progress: null }));
    }
  };

  const handleToggleRole = async (admin: AdminAccount) => {
    if (actionLockRef.current || submitting || busyId !== null) return;
    actionLockRef.current = true;
    setBusyId(admin.id);
    setError('');
    setFeedback('');
    const nextRole = admin.role === 'super_admin' ? 'admin' : 'super_admin';
    setOverlayState({
      visible: true,
      label: 'Updating administrator role...',
      detail: `${admin.email} → ${nextRole === 'super_admin' ? 'Main Admin' : 'Admin'}`,
      progress: null,
    });
    try {
      await api.updateAdmin(admin.id, { role: nextRole });
      setFeedback(
        `Updated ${admin.email} to ${nextRole === 'super_admin' ? 'Main Admin' : 'Admin'}.`
      );
      await loadAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update role.');
    } finally {
      actionLockRef.current = false;
      setBusyId(null);
      setOverlayState((prev) => ({ ...prev, visible: false }));
    }
  };

  const handleResetPassword = async (admin: AdminAccount) => {
    if (actionLockRef.current || submitting || busyId !== null) return;
    if (resetPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    actionLockRef.current = true;
    setBusyId(admin.id);
    setError('');
    setFeedback('');
    setOverlayState({
      visible: true,
      label: 'Updating password...',
      detail: `Saving new password for ${admin.email}`,
      progress: null,
    });
    try {
      await api.updateAdmin(admin.id, { password: resetPassword });
      setResetTargetId(null);
      setResetPassword('');
      setFeedback(`Password updated for ${admin.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      actionLockRef.current = false;
      setBusyId(null);
      setOverlayState((prev) => ({ ...prev, visible: false }));
    }
  };

  const handleDeleteAdmin = async (admin: AdminAccount) => {
    if (actionLockRef.current || submitting || busyId !== null) return;
    actionLockRef.current = true;
    setBusyId(admin.id);
    setError('');
    setFeedback('');
    setOverlayState({
      visible: true,
      label: 'Removing administrator...',
      detail: `Revoking portal access for ${admin.email}`,
      progress: null,
    });
    try {
      await api.deleteAdmin(admin.id);
      setFeedback(`Removed admin access for ${admin.email}.`);
      await loadAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove administrator.');
    } finally {
      actionLockRef.current = false;
      setBusyId(null);
      setOverlayState((prev) => ({ ...prev, visible: false }));
    }
  };

  const totalPendingSave = queuedAdmins.length + (email.trim() ? 1 : 0);

  return (
    <div className="space-y-6">
      <RunsaLoadingOverlay
        visible={overlayState.visible}
        label={overlayState.label}
        detail={overlayState.detail}
        progress={overlayState.progress}
      />

      <div className="space-y-3 pb-2">
        {onBack && (
          <button
            type="button"
            disabled={submitting || busyId !== null}
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-3.5 py-2 text-[10.5px] uppercase tracking-[0.18em] text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to overview
          </button>
        )}
        <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
          Main Admin · Access Control
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-[var(--text-primary)]">
          Manage admins
        </h1>
        <p className="text-[15px] text-[var(--text-muted)] font-light max-w-2xl">
          Add or remove portal administrators, assign main admin privileges, and reset administrator passwords. Queue multiple accounts before saving.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[13px]">
          {error}
        </div>
      )}

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-[13px]">
          {feedback}
        </div>
      )}

      <form
        onSubmit={handleCreateAdmin}
        className="obsidian-surface rounded-2xl p-6 sm:p-7 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[var(--hairline)]">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-[var(--accent)]" />
            <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[var(--text-primary)]">
              Add administrators
            </h2>
          </div>
          {queuedAdmins.length > 0 && (
            <span className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--gold)] font-medium">
              {queuedAdmins.length} queued
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className={labelCls}>Full name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Welfare Director"
              className={inputCls}
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelCls}>Email address {queuedAdmins.length === 0 ? '*' : ''}</label>
            <input
              type="email"
              required={queuedAdmins.length === 0}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@run.edu.ng"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className={labelCls}>Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'admin' | 'super_admin')}
              className={selectCls}
            >
              <option value="admin">Admin (content &amp; portal management)</option>
              <option value="super_admin">Main Admin (can manage admins)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className={labelCls}>Initial password (8+ chars)</label>
            <input
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave blank to email invite link"
              className={inputCls}
            />
          </div>
        </div>

        {queuedAdmins.length > 0 && (
          <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline-strong)] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              <span>Ready to save ({queuedAdmins.length})</span>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setQueuedAdmins([])}
                className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
              >
                Clear queue
              </button>
            </div>
            <div className="space-y-1.5">
              {queuedAdmins.map((item) => (
                <div
                  key={item.queueId}
                  className="px-3 py-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] flex items-center justify-between gap-2 text-[12.5px]"
                >
                  <div className="min-w-0">
                    <div className="text-[var(--text-primary)] truncate font-medium">
                      {item.full_name || item.email}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {item.email} · {item.role === 'super_admin' ? 'Main Admin' : 'Admin'} ·{' '}
                      {item.password ? 'Password set' : 'Invite email'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => removeQueuedAdmin(item.queueId)}
                    title="Remove from queue"
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer transition-colors disabled:opacity-50 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={submitting || busyId !== null}
            onClick={handleQueueAdmin}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline-strong)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-5 py-3 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" /> Add to queue
          </button>
          <button
            type="submit"
            disabled={submitting || busyId !== null}
            aria-busy={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
          >
            {submitting && <RunsaCrestSpinner size={16} />}
            <span>
              {submitting
                ? 'Saving...'
                : queuedAdmins.length > 0
                  ? `Save all admins (${totalPendingSave}) →`
                  : password
                    ? 'Create admin account →'
                    : 'Send admin invite →'}
            </span>
          </button>
        </div>
      </form>

      {/* Registered Admins List */}
      <div className="obsidian-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[var(--hairline)]">
          <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[var(--text-primary)]">
            Registered administrators ({admins.length})
          </h2>
        </div>

        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2.5 text-[13.5px] text-[var(--text-muted)]">
            <RunsaCrestSpinner size={28} />
            <span>Loading administrator accounts...</span>
          </div>
        ) : admins.length === 0 ? (
          <div className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
            No administrator accounts found.
          </div>
        ) : (
          <div className="space-y-3">
            {admins.map((admin) => {
              const isBusy = busyId === admin.id;
              const isAnyBusy = busyId !== null || submitting;
              const isProtected = admin.is_primary || admin.is_current;
              const isResetting = resetTargetId === admin.id;
              return (
                <div
                  key={admin.id}
                  className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14.5px] font-medium text-[var(--text-primary)] truncate">
                          {admin.full_name || admin.email}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] uppercase tracking-[0.14em] font-medium ${
                            admin.role === 'super_admin'
                              ? 'bg-[var(--gold-soft)] text-[var(--gold)]'
                              : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          }`}
                        >
                          {admin.role === 'super_admin' ? (
                            <ShieldCheck className="w-3 h-3" />
                          ) : (
                            <Shield className="w-3 h-3" />
                          )}
                          <span>{admin.role === 'super_admin' ? 'Main Admin' : 'Admin'}</span>
                        </span>
                        {admin.is_primary && (
                          <span className="px-2 py-0.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                            Primary
                          </span>
                        )}
                        {admin.is_current && (
                          <span className="px-2 py-0.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] text-[var(--text-muted)] font-light truncate">
                        {admin.email}
                        {admin.created_at ? ` · Added ${formatDate(admin.created_at)}` : ''}
                        {admin.last_sign_in_at ? ` · Last sign-in ${formatDate(admin.last_sign_in_at)}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {!isProtected && (
                        <button
                          type="button"
                          disabled={isAnyBusy}
                          onClick={() => handleToggleRole(admin)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] hover:border-[var(--accent)] text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-primary)] cursor-pointer transition-colors disabled:opacity-50"
                        >
                          {isBusy && <RunsaCrestSpinner size={12} />}
                          {admin.role === 'super_admin' ? 'Make Admin' : 'Make Main'}
                        </button>
                      )}

                      {admin.id !== 'primary' && (
                        <button
                          type="button"
                          disabled={isAnyBusy}
                          onClick={() => {
                            setResetTargetId(isResetting ? null : admin.id);
                            setResetPassword('');
                          }}
                          title="Reset password"
                          className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] hover:border-[var(--accent)] text-[var(--text-primary)] cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {!isProtected && (
                        <button
                          type="button"
                          disabled={isAnyBusy}
                          onClick={() => handleDeleteAdmin(admin)}
                          title="Remove admin"
                          className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isResetting && (
                    <div className="pt-2 border-t border-[var(--hairline)] flex flex-wrap items-center gap-2">
                      <input
                        type="password"
                        value={resetPassword}
                        onChange={(e) => setResetPassword(e.target.value)}
                        placeholder="New password (8+ characters)"
                        className={`${inputCls} max-w-xs`}
                      />
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={() => handleResetPassword(admin)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[10.5px] uppercase tracking-[0.14em] px-4 py-2.5 cursor-pointer disabled:opacity-60"
                      >
                        {isBusy && <RunsaCrestSpinner size={14} />}
                        Save password
                      </button>
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={() => {
                          setResetTargetId(null);
                          setResetPassword('');
                        }}
                        className="rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[10.5px] uppercase tracking-[0.14em] px-3.5 py-2.5 text-[var(--text-secondary)] cursor-pointer disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
