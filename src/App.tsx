import { useState } from 'react'
import Home from './screens/Home'
import Table from './screens/Table'
import Cards from './screens/Cards'
import Rain from './screens/Rain'
import Listen from './screens/Listen'
import Memory from './screens/Memory'

export type Screen = 'home' | 'table' | 'cards' | 'rain' | 'listen' | 'memory'

const TITLES: Record<Screen, string> = {
  home: 'Japanisch lernen',
  table: 'Kana-Tabelle',
  cards: 'Karteikarten',
  rain: 'Kana-Regen',
  listen: 'Hör-Quiz',
  memory: 'Memory',
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const back = () => setScreen('home')
  return (
    <div className="app">
      <header className="topbar">
        {screen !== 'home' && (
          <button className="back" onClick={back} aria-label="Zurück">
            ←
          </button>
        )}
        <h1>{TITLES[screen]}</h1>
      </header>
      <main>
        {screen === 'home' && <Home go={setScreen} />}
        {screen === 'table' && <Table />}
        {screen === 'cards' && <Cards onDone={back} />}
        {screen === 'rain' && <Rain />}
        {screen === 'listen' && <Listen />}
        {screen === 'memory' && <Memory />}
      </main>
    </div>
  )
}
