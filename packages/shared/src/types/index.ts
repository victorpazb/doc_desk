export interface JwtPayload {
  sub: string;       // user id
  org: string;       // organization id
  role: 'ADMIN' | 'DOCTOR' | 'ASSISTANT';
  iat?: number;
  exp?: number;
}

export interface ApiError {
  type: string;
  title: string;
  status: number;
  detail?: string;
  errors?: Record<string, string[]>;
}
