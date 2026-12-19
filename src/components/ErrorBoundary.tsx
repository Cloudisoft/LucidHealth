import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onError?: (e: unknown) => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) {
    console.warn('[lucid] 3D experience disabled:', e)
    this.props.onError?.(e)
  }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}
