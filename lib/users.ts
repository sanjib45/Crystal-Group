export type UserRole = 'manager' | 'employee';

export interface AppUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  department: string;
}

interface HardcodedUser extends AppUser {
  password: string;
}

// Server-only credential store matching supabase/seed.sql IDs.
// Never import this file from a client component.
const USERS: HardcodedUser[] = [
  { id: 'mgr-01', name: 'Priya Nair', username: 'priya.nair', role: 'manager', department: 'Operations Leadership', password: 'password123' },
  { id: 'emp-01', name: 'Aarav Mehta', username: 'aarav.mehta', role: 'employee', department: 'Cold Chain Ops', password: 'password123' },
  { id: 'emp-02', name: 'Rohan Kulkarni', username: 'rohan.kulkarni', role: 'employee', department: 'Logistics', password: 'password123' },
  { id: 'emp-03', name: 'Sneha Iyer', username: 'sneha.iyer', role: 'employee', department: 'Quality Assurance', password: 'password123' },
  { id: 'emp-04', name: 'Vikram Joshi', username: 'vikram.joshi', role: 'employee', department: 'Engineering', password: 'password123' },
  { id: 'emp-05', name: 'Ananya Verma', username: 'ananya.verma', role: 'employee', department: 'Cold Chain Ops', password: 'password123' },
  { id: 'emp-06', name: 'Kabir Sharma', username: 'kabir.sharma', role: 'employee', department: 'Fleet & Maintenance', password: 'password123' },
  { id: 'emp-07', name: 'Meera Pillai', username: 'meera.pillai', role: 'employee', department: 'Quality Assurance', password: 'password123' },
  { id: 'emp-08', name: 'Arjun Reddy', username: 'arjun.reddy', role: 'employee', department: 'Logistics', password: 'password123' },
  { id: 'emp-09', name: 'Divya Menon', username: 'divya.menon', role: 'employee', department: 'Engineering', password: 'password123' },
  { id: 'emp-10', name: 'Siddharth Rao', username: 'siddharth.rao', role: 'employee', department: 'Fleet & Maintenance', password: 'password123' },
  { id: 'emp-11', name: 'Neha Kapoor', username: 'neha.kapoor', role: 'employee', department: 'Cold Chain Ops', password: 'password123' },
  { id: 'emp-12', name: 'Karan Malhotra', username: 'karan.malhotra', role: 'employee', department: 'Logistics', password: 'password123' },
  { id: 'emp-13', name: 'Pooja Deshmukh', username: 'pooja.deshmukh', role: 'employee', department: 'Quality Assurance', password: 'password123' },
  { id: 'emp-14', name: 'Aditya Bansal', username: 'aditya.bansal', role: 'employee', department: 'Engineering', password: 'password123' },
  { id: 'emp-15', name: 'Ishita Chatterjee', username: 'ishita.chatterjee', role: 'employee', department: 'Cold Chain Ops', password: 'password123' },
  { id: 'emp-16', name: 'Nikhil Tiwari', username: 'nikhil.tiwari', role: 'employee', department: 'Fleet & Maintenance', password: 'password123' },
  { id: 'emp-17', name: 'Ritu Saxena', username: 'ritu.saxena', role: 'employee', department: 'Quality Assurance', password: 'password123' },
  { id: 'emp-18', name: 'Varun Khanna', username: 'varun.khanna', role: 'employee', department: 'Logistics', password: 'password123' },
  { id: 'emp-19', name: 'Tanvi Gokhale', username: 'tanvi.gokhale', role: 'employee', department: 'Engineering', password: 'password123' },
  { id: 'emp-20', name: 'Harsh Vardhan', username: 'harsh.vardhan', role: 'employee', department: 'Cold Chain Ops', password: 'password123' },
];

function toPublicUser(user: HardcodedUser): AppUser {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    department: user.department,
  };
}

export function findUserByCredentials(username: string, password: string): AppUser | null {
  const normalized = username.trim().toLowerCase();
  const match = USERS.find((u) => u.username.toLowerCase() === normalized && u.password === password);
  return match ? toPublicUser(match) : null;
}

export function getUserById(id: string): AppUser | null {
  const match = USERS.find((u) => u.id === id);
  return match ? toPublicUser(match) : null;
}
