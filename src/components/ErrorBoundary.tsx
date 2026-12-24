import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-dvh w-full items-center justify-center bg-[#F4F3EF] px-6 text-[#14171F]">
          <div className="max-w-sm border border-[#081228]/16 bg-white p-6 text-center shadow-[0_14px_34px_-14px_rgba(8,18,40,0.25)]">
            <p className="font-mono text-[10px] tracking-[0.22em] text-[#126BFF] uppercase">
              XBOT Magazine · 2026
            </p>
            <h1 className="mt-2 font-display text-xl font-black italic text-[#081228]">
              Đã xảy ra sự cố kết nối.
            </h1>
            <p className="mt-2 text-[12.5px] leading-relaxed text-[#43536E]">
              Vui lòng tải lại trang để tiếp tục đăng ký và xem Thẻ Icon của bạn.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex h-10 items-center justify-center bg-[#126BFF] px-5 font-display text-xs font-extrabold italic tracking-[0.1em] text-white uppercase hover:bg-[#0D59DB] cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
