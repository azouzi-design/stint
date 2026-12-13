import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/ui/Button'

type Props = { readonly children: ReactNode; readonly onClose: () => void }
type State = { readonly failed: boolean }

/** Catches a panel body that fails to load (a lost network chunk) and offers Close, so the keyboard never gets stuck. A class, because React has no hook for this. */
export class PanelBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Sentry takes over in feature 34.
    console.warn('A panel could not load.', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex flex-col items-start gap-8 p-16 text-13">
        <p>This panel could not load.</p>
        <Button onClick={this.props.onClose}>Close</Button>
      </div>
    )
  }
}
