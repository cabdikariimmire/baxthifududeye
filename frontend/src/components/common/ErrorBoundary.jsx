import React from 'react';
import { AlertOctagon, RotateCcw, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#19110B] text-white flex items-center justify-center p-6 font-sans">
          <div className="max-w-lg w-full bg-[#24160E] border border-orange-900/50 rounded-3xl p-8 shadow-2xl space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
                <AlertOctagon className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white">Cilad baa ka dhacday Bogga</h2>
                <p className="text-xs text-stone-400">An unexpected rendering error occurred.</p>
              </div>
            </div>

            <div className="bg-[#140D08] border border-stone-800 rounded-2xl p-4 font-mono text-xs text-rose-300 overflow-x-auto max-h-48">
              {this.state.error?.toString() || 'Unknown error'}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={this.handleReload}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-all cursor-pointer shadow-lg shadow-orange-600/30"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Dib u cusboonaysii (Reload)</span>
              </button>

              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold text-xs transition-all"
              >
                <Home className="w-4 h-4" />
                <span>Bogga Hore</span>
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

