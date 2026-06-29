import { AppRole } from '../../../services/auth.service';

/** Base path for store marketplace / orders (student vs teacher). */
export function storePortalPrefix(role: AppRole | null): '/student' | '/prof' {
  return role === 'TEACHER' ? '/prof' : '/student';
}
