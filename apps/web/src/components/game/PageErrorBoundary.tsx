'use client';
import { Component, ReactNode } from 'react';

interface Props { children: ReactNode; }
interface State { hasError: boolean; }

export class PageErrorBoundary extends Component<Props, State> {
  constructor(props: Props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: Error) { console.error('[PageError]', error); }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
          <div className="text-6xl mb-4">🔮</div>
          <h2 className="text-2xl font-bold text-cyan-400 mb-2">Page Error</h2>
          <p className="text-gray-400 mb-6">Something unexpected happened.</p>
          <div className="flex gap-4">
            <button onClick={() => window.location.reload()}
              className="px-6 py-2 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-lg font-bold hover:scale-105 transition-transform">
              Try Again
            </button>
            <button onClick={() => window.location.href = '/'}
              className="px-6 py-2 bg-gray-800 border border-gray-700 rounded-lg font-bold hover:bg-gray-700 transition-colors">
              Go Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
