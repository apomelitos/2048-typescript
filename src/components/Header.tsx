import type { FC } from 'react';
import styles from './Header.module.css';

const GRID_SIZES: number[] = [4, 5, 6];

type HeaderProps = {
  score: number;
  bestScore: number;
  boardSize: number;
  prevStateIsNull: boolean;
  onStartNewGame: (size: number) => void;
  onRevertStateBack: () => void;
  onEnableWebCamGestures: React.Dispatch<boolean>;
  onResizeBoard: React.Dispatch<number>;
};

export const Header: FC<HeaderProps> = ({
  score,
  bestScore,
  boardSize,
  prevStateIsNull,
  onStartNewGame,
  onRevertStateBack,
  onEnableWebCamGestures,
  onResizeBoard,
}) => {
  return (
    <div>
      <label htmlFor='webCamGestures'>
        <input
          type='checkbox'
          className={styles.checkbox}
          name='webCamGestures'
          id='webCamGestures'
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => onEnableWebCamGestures(e.target.checked)}
        />
        WebCam gestures
      </label>
      <select
        name='size'
        id='size'
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
          onResizeBoard(parseInt(e.target.value));
        }}
      >
        {GRID_SIZES.map((size) => (
          <option key={size} defaultChecked={boardSize === size} value={size}>
            {size}
          </option>
        ))}
      </select>
      <header className={styles.header}>
        <h1 className={styles.title}>2048</h1>
        <div className={styles.controls}>
          <div className={styles.score}>
            <h4 className={styles.scoreTitle}>Score</h4>
            {score}
          </div>
          <div className={styles.score}>
            <h4 className={styles.scoreTitle}>Best</h4>
            {bestScore}
          </div>
        </div>
        <div className={styles.controls}>
          <button className={styles.gameButton} onClick={() => onStartNewGame(boardSize)}>
            New game
          </button>
          <button disabled={prevStateIsNull} className={styles.gameButton} onClick={onRevertStateBack}>
            One move back
          </button>
        </div>
      </header>
    </div>
  );
};
