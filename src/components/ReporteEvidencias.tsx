import React from 'react';
import { UserITAReport } from './UserITAReport';
import { UserProfile, ItaEvidence } from '../types';

export { UserITAReport };

interface ReporteEvidenciasProps {
  userProfile: UserProfile;
  appId: string;
  evidences: ItaEvidence[];
  onSubmitEvidence: (numeral: string, url: string, description: string) => Promise<void>;
  onDeleteEvidence: (id: string) => Promise<void>;
  triggerNotification?: (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error') => void;
  usingFirebase?: boolean;
  areas?: string[];
  numerals?: { code: string; label: string }[];
  actividades?: string[];
}

export const ReporteEvidencias: React.FC<ReporteEvidenciasProps> = (props) => {
  return (
    <UserITAReport
      userProfile={props.userProfile}
      appId={props.appId}
      usingFirebase={props.usingFirebase ?? false}
      evidences={props.evidences}
      onSubmitEvidence={props.onSubmitEvidence}
      onDeleteEvidence={props.onDeleteEvidence}
      triggerNotification={props.triggerNotification}
    />
  );
};
