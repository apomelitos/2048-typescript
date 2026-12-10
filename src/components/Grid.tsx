import type { CSSProperties, FC } from 'react';
import { ANIMATION_DURATION } from '../configs/consts';
import type { TileMeta } from '../types';
import styles from './Grid.module.css';
import { Tile } from './Tile';

type GridProps = {
  size: number;
  tiles: TileMeta[];
};

export const Grid: FC<GridProps> = ({ size, tiles }) => {
  const style = {
    '--size': size,
    '--merge-duration': `${ANIMATION_DURATION}ms`,
  } as CSSProperties;

  return (
    <div className={styles.grid} style={style}>
      {tiles
        .toSorted((a, b) => a.id - b.id) // Required for CSS transitions
        .map(({ id, value, position, isMerged }) => (
          <Tile key={id} value={value} position={position} isMerged={isMerged} />
        ))}

      {Array.from({ length: size ** 2 }, (_, idx) => idx).map((key) => (
        <div key={key} className={styles.cell}>
          <div className={styles.cellInner} />
        </div>
      ))}
    </div>
  );
};
