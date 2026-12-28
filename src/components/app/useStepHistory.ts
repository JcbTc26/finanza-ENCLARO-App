import { useEffect, useRef, useState } from 'react';

/**
 * Step navigation that follows the phone's back gesture. Only the step number
 * goes into history; answers stay in memory.
 */
export function useStepHistory() {
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    window.history.replaceState({ step: 0 }, '');
    const onPop = (event: PopStateEvent) => {
      moved.current = true;
      setIndex((event.state as { step?: number } | null)?.step ?? 0);
    };
    window.addEventListener('popstate', onPop);
    setReady(true);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  function next() {
    moved.current = true;
    window.history.pushState({ step: index + 1 }, '');
    setIndex(index + 1);
  }

  return { ready, index, heading, next, back: () => window.history.back() };
}
