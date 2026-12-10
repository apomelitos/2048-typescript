import { type FC, useState, useRef } from 'react';
import type { TileMeta, Direction } from '../types';
import { useHandleButtons } from '../hooks/useHandleButtons';
import { useHandleTouches } from '../hooks/useHandleTouches';
import {
  moveState,
  hasPossibleMoves,
  mergeState,
  generateRandomTile,
  getScoreFromMergePairs,
  generateInitialTiles,
} from '../utils/gameUtils';
import { ConfirmDialog } from './ConfirmDialog';
import { Grid } from './Grid';
import { Header } from './Header';
import { VideoControl } from './VideoControl';
import { ANIMATION_DURATION } from '../configs/consts';
import button from './Button.module.css';
import styles from './Game.module.css';

const DEFAULT_SIZE = 4;

type GameState = {
  tiles: TileMeta[];
  score: number;
  size: number;
};

export const Game: FC = () => {
  const [size, setSize] = useState(DEFAULT_SIZE);

  const [tiles, setTiles] = useState<TileMeta[]>(generateInitialTiles(size));
  const [prevState, setPrevState] = useState<GameState | null>(null);

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(parseInt(window.localStorage.getItem('2048_best') || '0'));

  const [isGameOver, setIsGameOver] = useState(false);
  const [isGameWon, setIsGameWon] = useState(false);
  const [shouldShowWinOverlay, setShouldShowWinOverlay] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState<boolean>(false);
  // Board size of the new game waiting for confirmation; null when no confirmation is open.
  const [pendingNewGameSize, setPendingNewGameSize] = useState<number | null>(null);

  const isMovingRef = useRef(false);

  const updateState = (direction: Direction) => {
    if (isMovingRef.current || isGameOver || (isGameWon && shouldShowWinOverlay) || pendingNewGameSize !== null) return;

    isMovingRef.current = true;

    const [movedState, mergePairs, changesCount] = moveState(size, tiles, direction);
    setTiles(movedState);

    if (changesCount === 0) {
      isMovingRef.current = false;
      return;
    }

    setPrevState({ tiles, score, size });

    setTimeout(() => {
      const currentState = mergeState(movedState, mergePairs);
      const newScore = score + getScoreFromMergePairs(mergePairs);

      currentState.push(generateRandomTile(size, currentState));

      const hasMoves = hasPossibleMoves(size, currentState);

      if (currentState.some((tile) => tile.value === 2048)) {
        setIsGameWon(true);
      }

      if (newScore > bestScore) {
        window.localStorage.setItem('2048_best', newScore.toString());
        setBestScore(newScore);
      }

      setTiles(currentState);
      setScore(newScore);
      setIsGameOver(!hasMoves);

      isMovingRef.current = false;
    }, ANIMATION_DURATION); // Should be the same as in CSS
  };

  useHandleButtons(updateState);
  const [onTouchStart, onTouchEnd] = useHandleTouches(updateState);

  const revertStateBackHandler = () => {
    if (isGameOver) setIsGameOver(false);

    if (prevState !== null) {
      setTiles(prevState.tiles);
      setScore(prevState.score);
      setSize(prevState.size);
      setPrevState(null);
    }
  };

  // Undo can bring back the game this replaces, so a mistaken tap on New game or a size costs nothing.
  const startNewGameHandler = (newSize: number) => {
    setPrevState({ tiles, score, size });
    setScore(0);
    setTiles(generateInitialTiles(newSize));
    setIsGameOver(false);
    setIsGameWon(false);
    setShouldShowWinOverlay(true);
    setSize(newSize);
  };

  const requestNewGameHandler = (newSize: number) => {
    if (score > 0) setPendingNewGameSize(newSize);
    else startNewGameHandler(newSize);
  };

  const confirmNewGameHandler = (confirmed: boolean) => {
    if (confirmed && pendingNewGameSize !== null) startNewGameHandler(pendingNewGameSize);
    setPendingNewGameSize(null);
  };

  const overlay =
    isGameWon && shouldShowWinOverlay ? (
      <div role='dialog' aria-labelledby='overlay-title' className={`${styles.overlay} ${styles.won}`}>
        <h2 id='overlay-title' className={styles.overlayTitle}>
          You made 2048!
        </h2>
        <p className={styles.overlayText}>Keep going for a higher score?</p>
        <div className={styles.overlayActions}>
          <button type='button' className={button.button} onClick={() => startNewGameHandler(size)}>
            New game
          </button>
          <button
            type='button'
            className={`${button.button} ${button.primary}`}
            onClick={() => setShouldShowWinOverlay(false)}
            autoFocus
          >
            Keep going
          </button>
        </div>
      </div>
    ) : (
      isGameOver && (
        <div role='dialog' aria-labelledby='overlay-title' className={styles.overlay}>
          <h2 id='overlay-title' className={styles.overlayTitle}>
            Game over
          </h2>
          <p className={styles.overlayText}>No moves left. You scored {score}.</p>
          <div className={styles.overlayActions}>
            <button
              type='button'
              className={button.button}
              disabled={prevState === null}
              onClick={revertStateBackHandler}
            >
              Undo
            </button>
            <button
              type='button'
              className={`${button.button} ${button.primary}`}
              onClick={() => startNewGameHandler(size)}
              autoFocus
            >
              Try again
            </button>
          </div>
        </div>
      )
    );

  return (
    <main className={styles.game}>
      <Header
        score={score}
        bestScore={bestScore}
        boardSize={size}
        canUndo={prevState !== null}
        onNewGame={requestNewGameHandler}
        onUndo={revertStateBackHandler}
      />
      <div className={styles.board} onTouchEnd={onTouchEnd} onTouchStart={onTouchStart}>
        <Grid size={size} tiles={tiles} />
        {overlay}
      </div>
      <footer className={styles.footer}>
        <p className={styles.hint}>
          <span className={styles.hintKeys}>Use the arrow keys to move the tiles</span>
          <span className={styles.hintTouch}>Swipe the board to move the tiles</span>
        </p>
        <label className={styles.switch}>
          <input
            type='checkbox'
            role='switch'
            checked={isVideoEnabled}
            onChange={(e) => setIsVideoEnabled(e.target.checked)}
          />
          Hand gestures
        </label>
      </footer>
      <div className={styles.camera}>
        <VideoControl isVideoEnabled={isVideoEnabled} WIDTH={320} HEIGHT={240} onDirectionChange={updateState} />
      </div>
      <ConfirmDialog
        open={pendingNewGameSize !== null}
        title='Start a new game?'
        message={`This ends your current game with a score of ${score}.`}
        cancelLabel='Keep playing'
        confirmLabel={
          pendingNewGameSize === null || pendingNewGameSize === size
            ? 'New game'
            : `Play ${pendingNewGameSize}×${pendingNewGameSize}`
        }
        onClose={confirmNewGameHandler}
      />
    </main>
  );
};
