import type { FC } from 'react';
import button from './Button.module.css';
import styles from './Header.module.css';

const BOARD_SIZES = [4, 5, 6];

type HeaderProps = {
  score: number;
  bestScore: number;
  boardSize: number;
  canUndo: boolean;
  onNewGame: (size: number) => void;
  onUndo: () => void;
};

export const Header: FC<HeaderProps> = ({ score, bestScore, boardSize, canUndo, onNewGame, onUndo }) => {
  return (
    <header className={styles.header}>
      <div className={styles.top}>
        <h1 className={styles.title}>2048</h1>
        <dl className={styles.scores}>
          <div className={styles.score}>
            <dt>Score</dt>
            <dd>{score}</dd>
          </div>
          <div className={styles.score}>
            <dt>Best</dt>
            <dd>{bestScore}</dd>
          </div>
        </dl>
      </div>
      <div className={styles.toolbar}>
        <div role='group' aria-label='Board size' className={styles.sizes}>
          {BOARD_SIZES.map((size) => (
            <button
              key={size}
              type='button'
              className={styles.size}
              aria-pressed={boardSize === size}
              onClick={() => size !== boardSize && onNewGame(size)}
            >
              {size}×{size}
            </button>
          ))}
        </div>
        <div className={styles.actions}>
          <button type='button' className={button.button} disabled={!canUndo} onClick={onUndo}>
            <svg aria-hidden='true' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor'>
              <path d='M9 14 4 9l5-5' strokeWidth='2.25' strokeLinecap='round' strokeLinejoin='round' />
              <path d='M4 9h10.5a5.5 5.5 0 0 1 0 11H11' strokeWidth='2.25' strokeLinecap='round' />
            </svg>
            <span className={styles.undoLabel}>Undo</span>
          </button>
          <button type='button' className={`${button.button} ${button.primary}`} onClick={() => onNewGame(boardSize)}>
            New game
          </button>
        </div>
      </div>
    </header>
  );
};
