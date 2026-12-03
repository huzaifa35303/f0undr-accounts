'use client';

import { useState } from 'react';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ChangePasswordCard } from './ChangePasswordCard';
import { TwoStepMfaCard, type MfaFactorSummary } from './TwoStepMfaCard';
import { DevicesCard, type DeviceSession } from './DevicesCard';
import { ConnectedAppsCard } from './ConnectedAppsCard';
import { DeleteAccountCard } from './DeleteAccountCard';

interface ProfileWorkspaceProps {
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
  const [hasVerifiedMfa, setHasVerifiedMfa] = useState(
    initialFactors.some((f) => f.status === 'verified')
  );

  return (
    <div className="space-y-6">
      <ProfileIdentityCard
        userId={userId}
        email={email}
        emailVerified={emailVerified}
        initialDisplayName={displayName}
        initialAvatarUrl={avatarUrl}
      />

      <ChangePasswordCard hasVerifiedMfa={hasVerifiedMfa} initialAal={initialAal} />

      <TwoStepMfaCard
        initialFactors={initialFactors}
        onFactorsChanged={setHasVerifiedMfa}
      />

      <DevicesCard
        initialSessions={initialSessions}
        currentSessionId={currentSessionId}
      />

      <ConnectedAppsCard />

      <DeleteAccountCard hasVerifiedMfa={hasVerifiedMfa} />
    </div>
  );
}
