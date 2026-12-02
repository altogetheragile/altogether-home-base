import { useCallback, useState } from 'react';

/**
 * Whether a tool is still showing its example, untouched. A tool opens on its example so there is
 * something to learn from, but it looked like the visitor's own work (site review, 2 December
 * 2026). This knows the example object it showed: any edit makes a new object, and the banner goes.
 *
 *   const example = useExample(persona, startedOnExample);
 *   example.show(examplePersona(), setPersona)   // the Example button
 */
export function useExample<T>(value: T, startedOnExample: boolean) {
  const [shown, setShown] = useState<T | null>(() => (startedOnExample ? value : null));
  const show = useCallback((next: T, set: (v: T) => void) => { setShown(next); set(next); }, []);
  return { showing: shown !== null && shown === value, show };
}
