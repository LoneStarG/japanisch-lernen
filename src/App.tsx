import { useEffect, useState } from 'react'
import Today from './screens/Today'
import Review from './screens/Review'
import Words from './screens/Words'
import KanjiScreen from './screens/Kanji'
import Tips from './screens/Tips'
import Talk from './screens/Talk'
import Settings from './screens/Settings'
import KanaHome, { type KanaScreen } from './kana/KanaHome'
import Table from './kana/Table'
import Cards from './kana/Cards'
import Rain from './kana/Rain'
import Listen from './kana/Listen'
import Memory from './kana/Memory'
import { importSeed } from './lib/store'
import { BILD } from './bilder'

export type Tab = 'today' | 'words' | 'kanji' | 'tips' | 'talk'
export type Screen = Tab | 'review' | 'settings' | 'kana' | KanaScreen

const TITLES: Record<Screen, string> = {
  today: 'Japanisch lernen',
  review: 'Wiederholen',
  words: 'Mein Wortschatz',
  kanji: 'Kanji',
  tips: 'Empfehlungen',
  talk: 'Sprechen mit KI',
  settings: 'Einstellungen',
  kana: 'Kana-Ecke',
  table: 'Kana-Tabelle',
  cards: 'Kana-Karteikarten',
  rain: 'Kana-Regen',
  listen: 'Hör-Quiz',
  memory: 'Memory',
}

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'today', icon: '🏠', label: 'Heute' },
  { id: 'words', icon: '📒', label: 'Wörter' },
  { id: 'kanji', icon: '漢', label: 'Kanji' },
  { id: 'tips', icon: '💡', label: 'Tipps' },
  { id: 'talk', icon: '💬', label: 'Reden' },
]

const KANA_SCREENS: Screen[] = ['table', 'cards', 'rain', 'listen', 'memory']

export default function App() {
  const [screen, setScreen] = useState<Screen>('today')
  useEffect(() => {
    importSeed()
  }, [])
  const isTab = TABS.some((t) => t.id === screen)
  const back = () => setScreen(KANA_SCREENS.includes(screen) ? 'kana' : screen === 'kana' ? 'settings' : 'today')

  return (
    <div className="app">
      <header className="topbar">
        {!isTab && (
          <button className="back" onClick={back} aria-label="Zurück">
            ←
          </button>
        )}
        {screen === 'today' && <img className="logo" src={BILD.logo} alt="" />}
        <h1>{TITLES[screen]}</h1>
        {isTab && (
          <button className="back gear" onClick={() => setScreen('settings')} aria-label="Einstellungen">
            ⚙️
          </button>
        )}
      </header>
      <main>
        {screen === 'today' && <Today go={setScreen} />}
        {screen === 'review' && <Review onDone={() => setScreen('today')} />}
        {screen === 'words' && <Words />}
        {screen === 'kanji' && <KanjiScreen />}
        {screen === 'tips' && <Tips />}
        {screen === 'talk' && <Talk go={setScreen} />}
        {screen === 'settings' && <Settings go={setScreen} />}
        {screen === 'kana' && <KanaHome go={setScreen} />}
        {screen === 'table' && <Table />}
        {screen === 'cards' && <Cards onDone={() => setScreen('kana')} />}
        {screen === 'rain' && <Rain />}
        {screen === 'listen' && <Listen />}
        {screen === 'memory' && <Memory />}
      </main>
      {isTab && (
        <nav className="tabbar">
          {TABS.map((t) => (
            <button key={t.id} className={screen === t.id ? 'on' : ''} onClick={() => setScreen(t.id)}>
              <span>{t.icon}</span>
              <small>{t.label}</small>
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}
