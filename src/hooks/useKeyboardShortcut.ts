import { useEffect } from 'react';

export function useKeyboardShortcut(
  key: string,
  callback: () => void,
  options: { metaOrCtrl?: boolean } = {},
) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (options.metaOrCtrl) {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === key.toLowerCase()) {
          event.preventDefault();
          callback();
        }
        return;
      }

      if (!isInput && event.key.toLowerCase() === key.toLowerCase()) {
        event.preventDefault();
        callback();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [key, callback, options.metaOrCtrl]);
}
