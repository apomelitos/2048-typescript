import type { FC } from 'react';
import styles from './Tile.module.css';

type TileProps = {
  value: number;
  position: [number, number];
  boardSize: number;
  isMerged?: boolean;
};

export const Tile: FC<TileProps> = ({ value, position: [row, col], isMerged, boardSize }) => {
  return (
    <div
      className={`${styles.wrapper} ${isMerged ? styles.merged : styles.new}`}
      style={{
        top: `${(row * 100) / boardSize}%`,
        left: `${(col * 100) / boardSize}%`,
      }}
    >
      <div className={styles.tile} data-value={value}>
        {value}
      </div>
    </div>
  );
};
