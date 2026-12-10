import type { FC, ReactNode } from 'react';
import type { TileMeta } from '../types';
import styles from './Grid.module.css';
import { Tile } from './Tile';
import { ANIMATION_DURATION } from '../configs/consts';

type GridProps = {
  size: number;
  tiles: TileMeta[];
  children?: ReactNode;
};

export const Grid: FC<GridProps> = ({ size, tiles, children }) => {
  const style = {
    '--cell-size': `${100 / size}%`,
    '--merge-duration': `${ANIMATION_DURATION}ms`,
  } as React.CSSProperties;

  return (
    <div className={styles.grid} style={style}>
      {children}
      {tiles
        .sort((a, b) => a.id - b.id) // Required for CSS transitions
        .map(({ id, value, position, isMerged }) => (
          <Tile key={id} value={value} position={position} isMerged={isMerged} boardSize={size} />
        ))}

      {Array.from({ length: size ** 2 }, (_, idx) => idx).map((key) => (
        <div key={key} className={styles.cell}>
          <div className={styles.cellInner} />
        </div>
      ))}
    </div>
  );
};
