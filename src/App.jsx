import { AppRoutes } from './routes/AppRoutes.jsx';

import { Component } from 'react';

class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Application render failed:', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main role="alert" className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <section className="w-full max-w-xl rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">This page could not be displayed</h1>
          <p className="mt-2 text-sm text-slate-600">A display error occurred. Reload the page to try again.</p>
          <pre className="mt-4 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-xs text-slate-700">{this.state.error?.message || 'Unknown render error'}</pre>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Reload page</button>
        </section>
      </main>
    );
  }
}

export default function App() {
  return <AppErrorBoundary><AppRoutes /></AppErrorBoundary>;
}
