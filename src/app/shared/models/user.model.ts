export interface UserModel {
  id: number | string;
  name: string;
  email: string;
  password: string;
  token?: string;
}

export interface AuthSession {
  id: number;
  name: string;
  email: string;
  token: string;
}
