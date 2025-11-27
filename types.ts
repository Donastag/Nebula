export interface Contact {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  status: 'active' | 'inactive';
  birthday?: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  previewImage?: string;
  tags: string[];
}

export interface ActivityLog {
  id: string;
  type: 'sent' | 'failed' | 'created' | 'system';
  message: string;
  timestamp: string;
  status: 'success' | 'warning' | 'error' | 'info';
}

export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  CONTACTS = 'CONTACTS',
  TEMPLATES = 'TEMPLATES',
  LOGS = 'LOGS',
  SETTINGS = 'SETTINGS',
}