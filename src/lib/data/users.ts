export interface User {
  id: string;
  phone: string;
  fullName: string;
  role: string;
  email?: string;
  created_at: string;
}

export const mockUsers: User[] = [
  {
    id: '1',
    phone: '+221771234567',
    fullName: 'Jean Dupont',
    role: 'client',
    email: 'jean.dupont@example.com',
    created_at: '2024-01-15T10:00:00Z'
  },
  {
    id: '2',
    phone: '+221782345678',
    fullName: 'Marie Martin',
    role: 'client',
    email: 'marie.martin@example.com',
    created_at: '2024-02-20T14:30:00Z'
  },
  {
    id: '3',
    phone: '+221793456789',
    fullName: 'Admin IKIGAÏ',
    role: 'admin',
    email: 'admin@ikigaimarket.com',
    created_at: '2024-01-01T09:00:00Z'
  }
];

export const currentUser: User = mockUsers[0];