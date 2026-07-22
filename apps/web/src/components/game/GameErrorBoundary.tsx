'use client';
import { Component, ReactNode } from 'react';
import { motion } from 'framer-motion';

interface Props { children: ReactNode; fallback?: ReactNode; }
interface State { hasError: boolean; error?: Error; }

export class GameErrorBoundary extends Component<Props, State> {
  constructor(props: Props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError(error: Error) { return { hasError: true, error }; }
  componentDidCatch(error: Error, info: any) { console.error('[GameError]', error, info); }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center">
          <motion.div animate={{ rotate: [0, -10, 10, -10, 0] }} transition={{ duration: 0.5 }}
            className="text-6xl mb-4">⚔️</motion.div>
          <h2 className="text-2xl font-bold text-red-400 mb-2">Game Error</h2>
          <p className="text-gray-400 mb-6 max-w-md">Something went wrong. Try reloading the page.</p>
          <div className="flex gap-4">
            <button onClick={() => window.location.reload()}
              className="px-6 py-2 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-lg font-bold hover:scale-105 transition-transform">
              Reload
            </button>
            <button onClick={() => window.location.href = '/'}
              className="px-6 py-2 bg-gray-800 border border-gray-700 rounded-lg font-bold hover:bg-gray-700 transition-colors">
              Back to Hub
            </button>
          </div>
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <pre className="mt-6 p-4 bg-gray-900 rounded-lg text-xs text-red-300 max-w-full overflow-auto">
              {this.state.error.message}
            </pre>
          )}
        </motion.div>
      );
    }
    return this.props.children;
  }
}
