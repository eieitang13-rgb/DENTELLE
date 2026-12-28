import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message;
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed && parsed.error) {
        readable = `ข้อผิดพลาดสิทธิ์ฐานข้อมูล (${parsed.path || 'unknown'}): ${parsed.error}`;
      }
    } catch {
      // Keep original error message
    }
    return { hasError: true, errorMessage: readable };
  }

  componentDidCatch(error: Error): void {
    console.error('Uncaught error in DENTELLE:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F6F4] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-white border border-[#E0DFDC] p-8 text-center">
            <h1 className="font-display text-2xl tracking-tight text-[#141416] mb-3">
              เกิดข้อผิดพลาดชั่วคราว
            </h1>
            <p className="text-sm text-[#5C5C62] leading-relaxed mb-6">
              {this.state.errorMessage || 'กรุณารีโหลดหน้าเว็บไซต์ใหม่อีกครั้ง'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#141416] text-white text-sm font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
            >
              รีโหลดหน้าเว็บ
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
