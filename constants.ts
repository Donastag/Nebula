import { Contact, EmailTemplate, ActivityLog } from './types';

export const MOCK_CONTACTS: Contact[] = [
  { id: '1', name: 'Alice Chen', email: 'alice@corp.io', role: 'Design Lead', avatar: 'https://picsum.photos/100/100?random=1', status: 'active', birthday: '1990-10-24' },
  { id: '2', name: 'Marcus Neo', email: 'marcus@matrix.net', role: 'DevOps', avatar: 'https://picsum.photos/100/100?random=2', status: 'active' },
  { id: '3', name: 'Sarah Connor', email: 'sarah@skynet.com', role: 'Security', avatar: 'https://picsum.photos/100/100?random=3', status: 'inactive' },
  { id: '4', name: 'Hiro Protagonist', email: 'hiro@meta.verse', role: 'Hacker', avatar: 'https://picsum.photos/100/100?random=4', status: 'active' },
];

export const MOCK_TEMPLATES: EmailTemplate[] = [
  { id: '1', name: 'Executive Birthday', subject: 'Happy Birthday, {{name}}', body: 'Wishing you a fantastic year ahead...', tags: ['Automation', 'Birthday'], previewImage: 'https://picsum.photos/400/200?random=10' },
  { id: '2', name: 'Quarterly Review', subject: 'Q3 Performance Review', body: 'Please find attached the report...', tags: ['Business', 'Formal'], previewImage: 'https://picsum.photos/400/200?random=11' },
  { id: '3', name: 'Welcome Aboard', subject: 'Welcome to the team!', body: 'We are thrilled to have you...', tags: ['Onboarding'], previewImage: 'https://picsum.photos/400/200?random=12' },
];

export const MOCK_LOGS: ActivityLog[] = [
  { id: '1', type: 'sent', message: 'Birthday email sent to Alice Chen', timestamp: '10:42 AM', status: 'success' },
  { id: '2', type: 'system', message: 'Daily backup completed', timestamp: '09:00 AM', status: 'info' },
  { id: '3', type: 'failed', message: 'Failed to connect to SMTP server', timestamp: '08:30 AM', status: 'error' },
  { id: '4', type: 'created', message: 'New template "Neon Promo" created', timestamp: 'Yesterday', status: 'success' },
];