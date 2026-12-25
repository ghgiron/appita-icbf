export type UserRole = 'area_misional' | 'drc_auditor';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  name: string;
  department?: string;
  createdAt: string; // ISO8601 format
}

export type EvidenceStatus = 'Pendiente Revisión' | 'Aprobado' | 'Rechazado';

export interface ItaEvidence {
  id: string; // Document ID (auto-generated)
  numeral: string; // e.g., '1.1', '2.1'
  url: string; // Evidence URL (Portal or SharePoint)
  description: string; // Observations from the user
  userId: string; // UID of the creator
  userName: string; // Name of the creator
  timestamp: string; // ISO8601 creation timestamp
  status: EvidenceStatus;
  rejectReason: string | null; // Optional, null by default
  auditDate: string | null; // Optional, audit timestamp (ISO8601)
  auditorRole: 'Dirección de Relación con el Ciudadano' | null; // Optional
  isValidated?: boolean; // Indicates if sender validated the link
  correctionNote?: string | null; // Optional note provided when correcting a rejected link
}

export interface ItaPeriod {
  id: string; // e.g., "VIGENCIA_2026"
  year: number; // e.g., 2026
  title: string; // e.g., "Matriz ITA 2026 - Res. 1519 de 2020"
  isCurrent: boolean;
  createdDate: string; // ISO8601 format
}

export interface ItaNumeral {
  id: string; // Auto-generated ID
  periodId: string; // e.g., "VIGENCIA_2026"
  year: number; // e.g., 2026
  categoryLevel1: string; // e.g., "1. Información de la Entidad"
  code: string; // e.g., "1.1"
  title: string; // e.g., "Misión, Visión, Funciones y Deberes"
  description: string; // Detailed explanation of requirement
  legalBasis: string; // e.g., "Ley 1712 Art. 9 Lit. A"
  scheduleMonths: string[]; // e.g., ["Enero", "Marzo", "Junio", "Septiembre"]
  assignedUserId: string; // UID of assigned functionary
  assignedUserName: string; // Full name of assigned functionary
  assignedDepartment: string; // e.g., "Secretaría General"
  validationKeywords: string[]; // Forbidden keywords for Python bot e.g. ["No se encontraron resultados", "404"]
  isActive: boolean;
}


