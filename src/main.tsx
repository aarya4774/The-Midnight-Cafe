import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';

class CafeErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen w-full bg-[#090d1c] text-[#f5e8da] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border-2 border-[#754a36] bg-[#1e130e] p-6 text-center space-y-4">
            <p className="text-2xl">☕</p>
            <h1 className="font-bold text-base text-[#f2a65a]">The Midnight Café paused unexpectedly</h1>
            <p className="text-xs text-[#d9b99b] break-words">{this.state.error.message}</p>
            <button
              type="button"
              onClick={() => {
                sessionStorage.clear();
                window.location.href = '/';
              }}
              className="px-4 py-2 rounded-xl bg-[#c86d3b] text-[#1a100c] font-bold text-xs cursor-pointer"
            >
              Reconnect to Café
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CafeErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </CafeErrorBoundary>
  </StrictMode>
);
