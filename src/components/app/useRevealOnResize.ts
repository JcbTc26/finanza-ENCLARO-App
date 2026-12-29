import { useEffect } from 'react';

/*
 * Android does not scroll a field that the keyboard leaves inside the page but
 * behind the bottom bar. `scroll-padding-bottom` marks the clear area.
 */
export function useRevealOnResize() {
  useEffect(() => {
    const reveal = () => {
      const field = document.activeElement;
      if (field instanceof HTMLInputElement) {
        field.scrollIntoView({ block: 'nearest' });
      }
    };
    window.addEventListener('resize', reveal);
    return () => window.removeEventListener('resize', reveal);
  }, []);
}
