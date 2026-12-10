import type { FC } from 'react';
import { Game } from './components/Game';
import './App.scss';

export const App: FC = () => {
  return (
    <div className='App'>
      <Game />
    </div>
  );
};

export default App;
