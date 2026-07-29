export type AppStatus = 'active' | 'maintenance' | 'coming-soon';

export interface Application {
  id: string;
  name: string;
  description: string;
  icon: string;
  route: string;
  color: string;
  requiredRoles: string[];
  status: AppStatus;
  moduleKey?: string; // Matches user_modules[].name from the API
}
