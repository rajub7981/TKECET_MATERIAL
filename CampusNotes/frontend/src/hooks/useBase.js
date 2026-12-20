import { HOME, useAuth } from '../context/AuthContext';

/** Route prefix for the signed-in role: /student, /lecturer or /admin. */
export default function useBase() {
  const { user } = useAuth();
  return HOME[user.role];
}
