'use client';

import { Preferences } from './Preferences';
import { Overview } from './Overview';
import { Appearance } from '../Appearance';
import { useState } from 'react';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ChangePasswordCard } from './ChangePasswordCard';
import { TwoStepMfaCard, type MfaFactorSummary } from './TwoStepMfaCard';
import { DevicesCard, type DeviceSession } from './DevicesCard';
import { ConnectedAppsCard } from './ConnectedAppsCard';
import { DeleteAccountCard } from './DeleteAccountCard';

interface ProfileWorkspaceProps {
  backup: string;
  subscribed: boolean;
  created: string;
  userId: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  avatarUrl: string | null;
  initialFactors: MfaFactorSummary[];
  initialAal: string;
  initialSessions: DeviceSession[];
  currentSessionId: string | null;
}

export function ProfileWorkspace({
  backup, subscribed,
  created,
  userId,
  email,
  emailVerified,
  displayName,
  avatarUrl,
  initialFactors,
  initialAal,
  initialSessions,
  currentSessionId,
}: ProfileWorkspaceProps) {
  const [sessions, setSessions] = useState(initialSessions);
  const [savedName, setSavedName] = useState(displayName);
  const [hasVerifiedMfa, setHasVerifiedMfa] = useState(
    initialFactors.some((f) => f.status === 'verified')
  );

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[210px_minmax(0,1fr)]">
      <nav aria-label="Settings sections" className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-text-secondary lg:sticky lg:top-24 lg:flex-col">
        {Object.entries({ overview: 'Overview', profile: 'Profile', password: 'Password', verification: 'Two-step verification', devices: 'Devices', preferences: 'Contact and updates', apps: 'Connected apps', delete: 'Delete account' }).map(([id, title]) => (
          <a key={id} href={'#' + id} className="hover:text-accent">{title}</a>
        ))}
        <Appearance/>
      </nav>
      <div className="settings-sections min-w-0 space-y-6">
        <Overview name={savedName} email={email} created={created} verified={emailVerified} secure={hasVerifiedMfa} sessions={sessions}/>
        <div id="profile">
          <ProfileIdentityCard
            userId={userId}
            email={email}
            emailVerified={emailVerified}
            initialDisplayName={displayName}
            onNameSaved={setSavedName}
            initialAvatarUrl={avatarUrl}
          />
        </div>

        <div id="password">
          <ChangePasswordCard hasVerifiedMfa={hasVerifiedMfa} initialAal={initialAal} />
        </div>

        <div id="verification">
          <TwoStepMfaCard
            initialFactors={initialFactors}
            onFactorsChanged={setHasVerifiedMfa}
          />
        </div>

        <div id="devices">
          <DevicesCard
            sessions={sessions}
            setSessions={setSessions}
            currentSessionId={currentSessionId}
          />
        </div>

        <Preferences contact={backup} subscribed={subscribed}/>
        <div id="apps">
          <ConnectedAppsCard />
        </div>

        <div id="delete">
          <DeleteAccountCard hasVerifiedMfa={hasVerifiedMfa} />
        </div>
      </div>
    </div>
  );
}
