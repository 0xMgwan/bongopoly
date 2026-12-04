import { Component, ReactNode, useEffect } from 'react'
import { THEMES, useGame } from './store'
import { Home } from './screens/Home'
import { Setup } from './screens/Setup'
import { GameScreen } from './screens/Game'
import { Rules } from './screens/Rules'
import { Lobby, OnlineScreen } from './screens/Online'

export default function App() {
  const screen = useGame(s => s.screen)
  const hasGame = useGame(s => !!s.g)
  const theme = useGame(s => s.settings.theme)
  const t = THEMES[theme]
  useEffect(() => { document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'usiku' ? '#111110' : '#fdbe5f') }, [theme])
  const style = { '--bg': t.bg, '--paper': t.paper, '--ink': t.ink, '--soft': t.soft, '--board': t.board, '--board-ink': t.boardInk } as React.CSSProperties
  return (
    <div className={`stage theme-${theme}`} style={style}>
      <Boundary key={screen}>{screen === 'game' && hasGame ? <GameScreen /> : screen === 'setup' ? <Setup /> : screen === 'rules' ? <Rules /> : screen === 'online' ? <OnlineScreen /> : screen === 'lobby' ? <Lobby /> : <Home />}</Boundary>
    </div>
  )
}

class Boundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null }
  static getDerivedStateFromError(err: Error) { return { err } }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <div className="app"><div className="screen" style={{ display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <div className="card"><h3 className="decide-h">Samahani!</h3><p className="hint">Kuna hitilafu imetokea. Mchezo wako umehifadhiwa.</p>
          <button className="btn gold block" onClick={() => { this.setState({ err: null }); useGame.getState().go('home') }}>Rudi nyumbani</button></div>
      </div></div>
    )
  }
}
