import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Heading } from './Heading';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0d0d0d] text-[#f5f0e8] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-[#151412] border border-[#d4a24c]/30 p-6 sm:p-8 text-center space-y-4">
            <Heading
              as="h1"
              className="font-serif text-2xl sm:text-3xl font-semibold text-[#f5f0e8]"
            >
              Something Went Wrong
            </Heading>
            <p className="text-sm text-[#a89f91] leading-relaxed">
              We hit an unexpected issue loading this view. Reload the page to restore the menu and ordering screen.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-6 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
