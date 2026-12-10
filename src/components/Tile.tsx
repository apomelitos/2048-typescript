import type { CSSProperties, FC } from 'react';
import styles from './Tile.module.css';

const WINNING_VALUE = 2048;
const LAST_DARK_INK_VALUE = 32;

type TileProps = {
  value: number;
  position: [number, number];
  isMerged?: boolean;
};

export const Tile: FC<TileProps> = ({ value, position: [row, col], isMerged }) => {
  const tone = value >= WINNING_VALUE ? styles.top : value <= LAST_DARK_INK_VALUE ? styles.darkInk : '';

  return (
    <div
      className={`${styles.wrapper} ${isMerged ? styles.merged : styles.new}`}
      style={{ '--row': row, '--col': col } as CSSProperties}
    >
      <div
        className={`${styles.tile} ${tone}`}
        style={{ '--step': Math.log2(value), '--digits': String(value).length } as CSSProperties}
      >
        {value}
      </div>
    </div>
  );
};
