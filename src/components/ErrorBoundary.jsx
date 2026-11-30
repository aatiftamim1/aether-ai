import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('AETHER AI render error:', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main style={{
        minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24,
        boxSizing: 'border-box', background: '#090812', color: '#f5f1ff',
        fontFamily: 'system-ui, sans-serif',
      }}>
        <section style={{ width: 'min(100%, 520px)', padding: 24, border: '1px solid #51436d', borderRadius: 20, background: '#171226' }}>
          <h1 style={{ marginTop: 0 }}>AETHER AI could not load</h1>
          <p style={{ color: '#c8bddf' }}>A screen-rendering error occurred after sign-in. Your account and saved cloud data have not been deleted.</p>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: '#ffb7c5', fontSize: 12 }}>{String(this.state.error?.message || this.state.error || 'Unknown error')}</pre>
          <button onClick={() => window.location.reload()} style={{ padding: '11px 18px', border: 0, borderRadius: 10, background: '#8b6be8', color: 'white', fontWeight: 700 }}>Reload app</button>
        </section>
      </main>
    );
  }
}
