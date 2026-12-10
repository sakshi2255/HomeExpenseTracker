import { AuthenticatedContext } from '../types/auth.types';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedContext;
    }
  }
}

export {};
