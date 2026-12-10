import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('BangBin ErrorBoundary:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.href = import.meta.env.BASE_URL || '/';
  };

  render() {
    if (this.state.hasError) {
      let friendlyMsg = 'Terjadi kendala teknis saat memuat halaman. Silakan muat ulang aplikasi.';
      if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendlyMsg =
          'Akses data tidak diizinkan untuk akun atau peran Anda saat ini. Silakan masuk kembali atau hubungi administrator BangBin.';
      }

      return (
        <div className="min-h-screen bg-bangbin-gray flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-bangbin-orange-light flex items-center justify-center text-bangbin-orange mb-5">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-extrabold text-bangbin-ink mb-2">
              Maaf, Ada Kendala Sistem
            </h1>
            <p className="text-sm text-bangbin-muted mb-6 leading-relaxed">{friendlyMsg}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-bangbin-green text-white font-bold text-sm hover:bg-bangbin-green-dark transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Kembali ke Beranda
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
