import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('FoodLoop ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9EF] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#202A25]/10 rounded-2xl p-8 shadow-sm text-center">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#F4A340] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-[#202A25] mb-2">Something interrupted this view</h2>
            <p className="text-sm text-[#202A25]/70 mb-6 break-words">
              {this.state.errorMessage || 'An unexpected error occurred while loading data.'}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#176B45] text-white text-sm font-semibold hover:bg-[#125536] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Return to FoodLoop
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
