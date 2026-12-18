import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import Link from './Link';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application error boundary caught an error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-[70vh] flex items-center justify-center px-4 py-20 bg-[#080A0F] text-[#F4F1EC] font-jakarta">
          <div className="max-w-md w-full bg-[#111318] border border-white/10 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#C84B1A]/20 text-[#C84B1A] mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-cormorant font-bold">Something went wrong</h1>
              <p className="text-xs text-[#8A9AAF] leading-relaxed">
                {this.state.message}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8961E] text-[#080A0F] rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-[#C8961E]/90"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reload Page
              </button>
              <Link
                href="/"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-5 py-2.5 border border-white/20 rounded-xl text-xs font-bold uppercase tracking-wider hover:border-white/40"
              >
                Go Home
              </Link>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
