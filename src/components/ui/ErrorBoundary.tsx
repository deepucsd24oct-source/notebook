import React from 'react';
import { BrandMark } from './BrandMark';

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
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('NOTEBOOK ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen nb-canvas flex items-center justify-center p-6">
          <div className="nb-surface rounded-2xl p-8 max-w-md w-full text-center space-y-5">
            <BrandMark size={48} className="mx-auto" />
            <div className="space-y-2">
              <h1 className="text-xl font-bold tracking-tight">Something interrupted your workspace</h1>
              <p className="text-sm opacity-70 break-words">
                {this.state.message.slice(0, 220)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="nb-btn-primary w-full min-h-[44px] rounded-xl font-semibold text-sm cursor-pointer"
            >
              Reload NOTEBOOK
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
