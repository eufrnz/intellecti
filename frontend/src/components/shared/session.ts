import { useEffect, useState } from 'react';
import { LOCAL_STORAGE_KEYS } from '../../constants/auth';

const IDENTITY_EVENT = 'intellecti:identity';

export function getCurrentUserIdentity() {
  const storedUsername = localStorage.getItem(LOCAL_STORAGE_KEYS.USERNAME)?.trim();
  const storedDisplayName = localStorage.getItem(LOCAL_STORAGE_KEYS.DISPLAY_NAME)?.trim();
  const rawRole = localStorage.getItem(LOCAL_STORAGE_KEYS.ROLE)?.toUpperCase() || '';

  const isTeacher = rawRole.includes('TEACHER');

  const displayName = storedDisplayName || storedUsername || (isTeacher ? 'Professor' : 'Aluno');

  const initials = displayName
    .split(/[\s_.-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'U';

  const roleLabel = isTeacher ? 'Professor de inglês' : 'Aluno de inglês';

  return { displayName, initials, roleLabel, username: storedUsername ?? '' };
}

/**
 * Atualiza o nome mostrado no menu/cabeçalho (e, se mudou, o usuário e o token)
 * e avisa os componentes abertos para redesenhar.
 */
export function setSessionIdentity({ username, displayName, token }: { username?: string; displayName?: string | null; token?: string }) {
  if (token) localStorage.setItem(LOCAL_STORAGE_KEYS.TOKEN, token);
  if (username) localStorage.setItem(LOCAL_STORAGE_KEYS.USERNAME, username);
  if (displayName !== undefined) {
    if (displayName && displayName.trim()) localStorage.setItem(LOCAL_STORAGE_KEYS.DISPLAY_NAME, displayName.trim());
    else localStorage.removeItem(LOCAL_STORAGE_KEYS.DISPLAY_NAME);
  }
  window.dispatchEvent(new Event(IDENTITY_EVENT));
}

/** Identidade do usuário logado, sempre atualizada após mudanças na tela "Minha conta". */
export function useUserIdentity() {
  const [identity, setIdentity] = useState(getCurrentUserIdentity);
  useEffect(() => {
    const update = () => setIdentity(getCurrentUserIdentity());
    window.addEventListener(IDENTITY_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(IDENTITY_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, []);
  return identity;
}

/** "Ana Silva" a partir de nome e sobrenome (vazio se não houver). */
export function fullName(firstName?: string | null, lastName?: string | null) {
  return [firstName, lastName].filter((p) => p && p.trim()).join(' ').trim();
}

/** Encerra a sessão: limpa todas as chaves de autenticação de uma vez. */
export function clearSession() {
  Object.values(LOCAL_STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  // Chaves antigas que versões anteriores gravavam.
  ['jwt', 'accessToken'].forEach((key) => localStorage.removeItem(key));
}
