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

  const [tiles, setTiles] = useState<TileMeta[]>(() => generateInitialTiles(size));
  const [prevState, setPrevState] = useState<GameState | null>(null);

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => parseInt(window.localStorage.getItem('2048_best') || '0', 10));

  const [isGameOver, setIsGameOver] = useState(false);
  const [isGameWon, setIsGameWon] = useState(false);
  const [shouldShowWinOverlay, setShouldShowWinOverlay] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState<boolean>(false);
  // Board size of the new game waiting for confirmation; null when no confirmation is open.
  const [pendingNewGameSize, setPendingNewGameSize] = useState<number | null>(null);

  // Timer that finishes the move being animated; undefined when no move is in progress.
  const pendingMoveRef = useRef<number | undefined>(undefined);

  const updateState = (direction: Direction) => {
    if (
      pendingMoveRef.current !== undefined ||
      isGameOver ||
      (isGameWon && shouldShowWinOverlay) ||
      pendingNewGameSize !== null
    )
      return;

    const [movedState, mergePairs, changesCount] = moveState(size, tiles, direction);
    setTiles(movedState);

    if (changesCount === 0) return;

    setPrevState({ tiles, score, size });

    pendingMoveRef.current = window.setTimeout(() => {
      pendingMoveRef.current = undefined;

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
    }, ANIMATION_DURATION);
  };

  useHandleButtons(updateState);
  const [onTouchStart, onTouchEnd] = useHandleTouches(updateState);

  // Stops the move being animated, so its timer can't overwrite the board that Undo or a new game puts in its place.
  // Returns whether a move was stopped.
  const cancelPendingMove = () => {
    if (pendingMoveRef.current === undefined) return false;

    window.clearTimeout(pendingMoveRef.current);
    pendingMoveRef.current = undefined;
    return true;
  };

  // During a move, prevState already holds the board from before it.
  const revertStateBackHandler = () => {
    cancelPendingMove();

    if (isGameOver) setIsGameOver(false);

    if (prevState !== null) {
      setTiles(prevState.tiles);
      setScore(prevState.score);
      setSize(prevState.size);
      setPrevState(null);
    }
  };

  // Undo can bring back the game this replaces, so a mistaken tap on New game or a size costs nothing.
  // During a move the board is half moved (merging tiles overlap), so Undo keeps the board from before that move.
  const startNewGameHandler = (newSize: number) => {
    if (!cancelPendingMove()) setPrevState({ tiles, score, size });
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
            // biome-ignore lint/a11y/noAutofocus: the overlay appears after a move, so keyboard players need focus on it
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
              // biome-ignore lint/a11y/noAutofocus: the overlay appears after a move, so keyboard players need focus on it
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
            // biome-ignore lint/a11y/useAriaPropsForRole: a native checkbox exposes its checked state; ARIA in HTML says not to add aria-checked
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
