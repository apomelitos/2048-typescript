import { useEffect } from 'react';
import type { Direction } from '../types';

const KEY_DIRECTIONS: Record<string, Direction | undefined> = {
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
};

export const useHandleButtons = (updateState: (direction: Direction) => void) => {
  useEffect(() => {
    const handleKeyPressed = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;

      const direction = KEY_DIRECTIONS[e.key];
      if (!direction) return;

      e.preventDefault();
      updateState(direction);
    };

    window.addEventListener('keydown', handleKeyPressed);

    return () => window.removeEventListener('keydown', handleKeyPressed);
  }, [updateState]);
};
