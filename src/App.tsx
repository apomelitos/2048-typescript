import type { FC } from 'react';
import { Game } from './components/Game';
import styles from './App.module.css';

export const App: FC = () => {
  return (
    <div className={styles.app}>
      <Game />
    </div>
  );
};

export default App;
