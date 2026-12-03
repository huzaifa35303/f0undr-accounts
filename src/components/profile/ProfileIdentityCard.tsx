'use client';

import { useState } from 'react';
import { Camera, Check, Trash2, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface ProfileIdentityCardProps {
  userId: string;
  email: string;
  emailVerified: boolean;
  initialDisplayName: string;
  initialAvatarUrl: string | null;
}

export function ProfileIdentityCard({
  userId,
  email,
  emailVerified,
  initialDisplayName,
  initialAvatarUrl,
}: ProfileIdentityCardProps) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function clearPreviousAvatars(keepFileName?: string) {
    const supabase = createClient();
    const { data: existing } = await supabase.storage.from('avatars').list(userId);
    if (!existing || existing.length === 0) return;
    const toRemove = existing
      .filter((f) => f.name !== keepFileName)
      .map((f) => `${userId}/${f.name}`);
    if (toRemove.length > 0) {
      await supabase.storage.from('avatars').remove(toRemove);
    }
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase
        .from('profiles')
        .update({ display_name: trimmed })
        .eq('id', userId);

      if (updateErr) {
        setError(updateErr.message);
      } else {
        setStatus('Name updated.');
      }
    } catch {
      setError('Could not update your name.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatus(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Photo must be 2 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const fileName = `avatar-${Date.now()}.${ext}`;
      const path = `${userId}/${fileName}`;

      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, contentType: file.type });

      if (uploadErr) {
        setError(uploadErr.message);
        setUploading(false);
        return;
      }

      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
      const nextUrl = urlData.publicUrl;

      const { error: profileErr } = await supabase
        .from('profiles')
        .update({ avatar_url: nextUrl })
        .eq('id', userId);

      if (profileErr) {
        setError(profileErr.message);
      } else {
        await clearPreviousAvatars(fileName);
        setAvatarUrl(nextUrl);
        setStatus('Profile photo updated.');
      }
    } catch {
      setError('Failed to upload photo.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleRemoveAvatar() {
    setError(null);
    setStatus(null);
    setUploading(true);
    try {
      const supabase = createClient();
      const { error: profileErr } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', userId);

      if (profileErr) {
        setError(profileErr.message);
      } else {
        await clearPreviousAvatars();
        setAvatarUrl(null);
        setStatus('Profile photo removed.');
      }
    } catch {
      setError('Failed to remove photo.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="glass-surface rounded-2xl p-6 space-y-6" aria-labelledby="profile-identity-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="profile-identity-heading" className="text-lg font-semibold text-text-primary">
            Personal info
          </h2>
          <p className="text-sm text-text-secondary">
            Only your name, email, and photo are stored across f0undr apps.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            emailVerified
              ? 'bg-success-subtle text-success border border-success/30'
              : 'bg-warning-subtle text-warning border border-warning/30'
          }`}
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          {emailVerified ? 'Email verified' : 'Verification pending'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <div className="relative h-20 w-20 overflow-hidden rounded-2xl border border-border-strong bg-bg-subtle flex items-center justify-center">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={`${displayName || 'User'} avatar`}
              className="h-full w-full object-cover"
            />
          ) : (
            <User className="h-8 w-8 text-text-muted" aria-hidden="true" />
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2 text-xs font-medium text-text-primary hover:bg-bg-hover transition-standard">
              <Camera className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Change photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploading}
                className="sr-only"
              />
            </label>

            {avatarUrl && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle px-3 py-2 text-xs text-text-secondary hover:text-danger hover:border-danger/40 transition-standard"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}
          </div>
          <p className="text-xs text-text-muted">JPG, PNG, or WebP up to 2 MB.</p>
        </div>
      </div>

      <form onSubmit={handleSaveName} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="profile-name" className="block text-sm font-medium text-text-primary">
            Display name
          </label>
          <input
            id="profile-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary focus:border-accent"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-email" className="block text-sm font-medium text-text-primary">
            Account email
          </label>
          <input
            id="profile-email"
            type="email"
            value={email}
            disabled
            className="w-full rounded-xl border border-border-subtle bg-bg/60 px-3.5 py-2.5 text-sm text-text-muted cursor-not-allowed"
          />
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
          <div>
            {status && <p className="text-xs text-success">{status}</p>}
            {error && (
              <p className="text-xs text-danger" role="alert">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50 transition-standard"
          >
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>
    </section>
  );
}
