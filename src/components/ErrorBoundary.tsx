import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(): State {
    return {
      hasError: true,
      message:
        'Ein unerwarteter Fehler ist aufgetreten. Bitte lade die Seite neu. / An unexpected error occurred. Please reload the page.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F4EF] dark:bg-[#0D1311] text-[#18201D] dark:text-[#F4F2EA]">
          <div className="w-full max-w-md rounded-2xl club-card p-6 space-y-4">
            <h1 className="text-lg font-bold tracking-tight">Rack8 — Unerwarteter Fehler</h1>
            <p className="text-sm text-[#57635E] dark:text-[#9EB0A8] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-sm transition-colors cursor-pointer"
            >
              Neu laden / Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
