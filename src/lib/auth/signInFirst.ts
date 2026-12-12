// ============= Sending someone to sign in without losing them =============
//
// The tools used to say "Please sign in to save to an initiative" in a toast and jump to /auth.
// The toast vanished with the page, the sign-in form said nothing about why they were there, and
// after signing in they landed on the home page, not back in the tool they had been using (site
// review, 12 December 2026). Two tools, Coaching Studio and the coached Business Model Canvas,
// kept no draft either, so their work was gone.
//
// Now every tool goes through here: the reason is shown on the sign-in page until they leave it,
// and a successful sign-in returns them to the page they came from. A tool with no draft of its
// own passes `stash` so its work comes back with them (see `takeStash`).

const RETURN_KEY = 'auth:returnTo';
const REASON_KEY = 'auth:reason';
const STASH_PREFIX = 'auth:stash:';

export const SAVE_REASON =
  'Sign in, or create a free account, to save your work to an Initiative. Your work is kept, and you come straight back here afterwards.';

export const AI_REASON =
  'Sign in, or create a free account, to use AI suggestions. Your work is kept, and you come straight back here afterwards.';

export const GAME_REASON =
  'Sign in, or create a free account, to save your game. Your game is kept, and you come straight back here afterwards.';

export const COACH_REASON =
  'Sign in, or create a free account, to talk to the coach. Your work is kept, and you come straight back here afterwards.';

type Navigate = (to: string) => void;

export function signInFirst(navigate: Navigate, reason: string = SAVE_REASON, stash?: { key: string; data: unknown }) {
  try {
    sessionStorage.setItem(RETURN_KEY, `${window.location.pathname}${window.location.search}`);
    sessionStorage.setItem(REASON_KEY, reason);
    if (stash) sessionStorage.setItem(STASH_PREFIX + stash.key, JSON.stringify(stash.data));
  } catch {
    // Private browsing can refuse storage. They still reach the sign-in page.
  }
  navigate('/auth');
}

/** The reason the person was sent to sign in, if a tool sent them. Read, not removed, so a
 *  re-render shows it again; the sign-in page clears it when it is left. */
export function readSignInReason(): string | null {
  try {
    return sessionStorage.getItem(REASON_KEY);
  } catch {
    return null;
  }
}

export function clearSignInReason() {
  try {
    sessionStorage.removeItem(REASON_KEY);
  } catch {
    /* nothing to clear */
  }
}

/** Work a tool put aside before sending the person to sign in. Given back whether or not they
 *  signed in: coming back without an account should not cost them the work either. Read in a state
 *  initialiser (React may call that twice, so it removes nothing); the tool calls `clearStash`
 *  from an effect once it has the work back. */
export function peekStash<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(STASH_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function clearStash(key: string) {
  try {
    sessionStorage.removeItem(STASH_PREFIX + key);
  } catch {
    /* nothing to clear */
  }
}
