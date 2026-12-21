import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  KeyRound,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { api } from '../api';
import type { AdminAccount } from '../types';

const inputCls =
  'w-full px-3.5 py-2.5 bg-[var(--surface-subtle)] focus:bg-[var(--surface-card-strong)] border border-[var(--hairline)] rounded-xl text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors';
const selectCls =
  'w-full px-3.5 py-2.5 bg-[var(--surface-select)] border border-[var(--hairline)] rounded-xl text-[13px] text-[var(--text-primary)] outline-none transition-colors';
const labelCls = 'block text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]';

function formatDate(raw: string): string {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return raw;
  return dt.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function AdminAccountsPanel() {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Create form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'super_admin'>('admin');
  const [submitting, setSubmitting] = useState(false);

  // Per-row password reset & action state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');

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

  const handleCreateAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);
    try {
      const res = await api.createAdmin({
        email: email.trim(),
        full_name: fullName.trim(),
        password: password || undefined,
        role,
      });
      setFullName('');
      setEmail('');
      setPassword('');
      setRole('admin');
      setFeedback(
        res.invited
          ? `Invitation email sent to ${res.admin.email}. They will appear with full access once accepted.`
          : `Added ${res.admin.email} as ${res.admin.role === 'super_admin' ? 'a Main Admin' : 'an Admin'}.`
      );
      await loadAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add administrator.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRole = async (admin: AdminAccount) => {
    setBusyId(admin.id);
    setError('');
    setFeedback('');
    const nextRole = admin.role === 'super_admin' ? 'admin' : 'super_admin';
    try {
      await api.updateAdmin(admin.id, { role: nextRole });
      setFeedback(
        `Updated ${admin.email} to ${nextRole === 'super_admin' ? 'Main Admin' : 'Admin'}.`
      );
      await loadAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetPassword = async (admin: AdminAccount) => {
    if (resetPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    setBusyId(admin.id);
    setError('');
    setFeedback('');
    try {
      await api.updateAdmin(admin.id, { password: resetPassword });
      setResetTargetId(null);
      setResetPassword('');
      setFeedback(`Password updated for ${admin.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAdmin = async (admin: AdminAccount) => {
    setBusyId(admin.id);
    setError('');
    setFeedback('');
    try {
      await api.deleteAdmin(admin.id);
      setFeedback(`Removed admin access for ${admin.email}.`);
      await loadAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove administrator.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3 pb-2">
        <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
          Main Admin · Access Control
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-[var(--text-primary)]">
          Manage admins
        </h1>
        <p className="text-[15px] text-[var(--text-muted)] font-light max-w-2xl">
          Add or remove portal administrators, assign main admin privileges, and reset administrator passwords.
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
        <div className="flex items-center gap-2.5 pb-1 border-b border-[var(--hairline)]">
          <UserPlus className="w-5 h-5 text-[var(--accent)]" />
          <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[var(--text-primary)]">
            Add administrator
          </h2>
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
            <label className={labelCls}>Email address *</label>
            <input
              type="email"
              required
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

        <div className="pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-60 text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
          >
            {submitting ? 'Saving...' : password ? 'Create admin account →' : 'Send admin invite →'}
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
          <div className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
            Loading administrator accounts...
          </div>
        ) : admins.length === 0 ? (
          <div className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
            No administrator accounts found.
          </div>
        ) : (
          <div className="space-y-3">
            {admins.map((admin) => {
              const isBusy = busyId === admin.id;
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
                          disabled={isBusy}
                          onClick={() => handleToggleRole(admin)}
                          className="px-3 py-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] hover:border-[var(--accent)] text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-primary)] cursor-pointer transition-colors disabled:opacity-50"
                        >
                          {admin.role === 'super_admin' ? 'Make Admin' : 'Make Main'}
                        </button>
                      )}

                      {admin.id !== 'primary' && (
                        <button
                          type="button"
                          disabled={isBusy}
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
                          disabled={isBusy}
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
                        disabled={isBusy}
                        onClick={() => handleResetPassword(admin)}
                        className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[10.5px] uppercase tracking-[0.14em] px-4 py-2.5 cursor-pointer disabled:opacity-60"
                      >
                        Save password
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetTargetId(null);
                          setResetPassword('');
                        }}
                        className="rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[10.5px] uppercase tracking-[0.14em] px-3.5 py-2.5 text-[var(--text-secondary)] cursor-pointer"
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
