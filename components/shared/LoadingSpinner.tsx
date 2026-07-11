// components/shared/LoadingSpinner.tsx

'use client';

interface LoadingSpinnerProps {
  size?: number;
  color?: string;
  fullScreen?: boolean;
  text?: string;
}

export default function LoadingSpinner({
  size = 40,
  color = 'pink-500',
  fullScreen = false,
  text = 'Loading...'
}: LoadingSpinnerProps) {
  const spinner = (
    <div className="flex flex-col items-center justify-center gap-4">
      <div 
        className={`animate-spin rounded-full border-t-2 border-b-2 border-${color}`}
        style={{ width: size, height: size }}
      />
      {text && <p className="text-sm text-slate-400">{text}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
}