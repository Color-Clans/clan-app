import { Component } from 'react'
import type { ReactNode } from 'react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './styles.css'

class SafetyNet extends Component<{ children: ReactNode }, { problem: string | null }> {
  state = { problem: null as string | null }
  static getDerivedStateFromError(err: unknown) {
    return { problem: err instanceof Error ? err.message : String(err) }
  }
  render() {
    if (this.state.problem) {
      return (
        <div style={{ padding: 24, fontFamily: 'monospace', maxWidth: 700, margin: '40px auto' }}>
          <h2 style={{ color: '#8a6d00' }}>Heads up — something hiccuped on this page.</h2>
          <p>The rest of the site still works. Here's what happened (copy this and send it to the assistant):</p>
          <pre style={{ whiteSpace: 'pre-wrap', background: '#f5f0e0', padding: 12, borderRadius: 8 }}>
            {this.state.problem}
          </pre>
          <a href="/clan-app/" style={{ color: '#8a6d00' }}>← Back to the homepage</a>
        </div>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SafetyNet>
      <BrowserRouter basename="/clan-app">
        <App />
      </BrowserRouter>
    </SafetyNet>
  </StrictMode>,
)
