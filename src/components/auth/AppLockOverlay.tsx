import { useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';
import { useNotebook } from '../../context/NotebookContext';
import { hashPin } from '../../lib/utils';

export function AppLockOverlay() {
  const { prefs, unlockApp } = useNotebook();
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  const handleDigit = async (d: string) => {
    if (digits.length >= 4) return;
    setError('');
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      const hashed = await hashPin(next);
      if (hashed === prefs.pinHash) {
        setDigits('');
        unlockApp();
      } else {
        setError('Incorrect PIN. Try again.');
        window.setTimeout(() => setDigits(''), 250);
      }
    }
  };

  const handleBiometric = async () => {
    if (typeof window !== 'undefined' && 'PublicKeyCredential' in window && prefs.biometricEnabled) {
      setError('Use your 4-digit PIN on this browser to unlock.');
    } else {
      setError('Biometric unlock is unavailable in this browser. Enter your PIN.');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] nb-canvas flex items-center justify-center p-6">
      <div className="nb-surface rounded-3xl p-8 w-full max-w-xs text-center space-y-6">
        <div className="w-12 h-12 mx-auto rounded-2xl nb-icon-badge flex items-center justify-center">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold">NOTEBOOK Locked</h1>
          <p className="text-xs opacity-75 mt-1">Enter your 4-digit PIN to continue</p>
        </div>

        <div className="flex items-center justify-center gap-3 py-1">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-3.5 h-3.5 rounded-full border border-[#4CA771] transition-all ${
                idx < digits.length ? 'bg-[#4CA771] scale-110' : 'bg-transparent'
              }`}
            />
          ))}
        </div>

        {error && <p className="text-xs opacity-85 min-h-[16px]">{error}</p>}

        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleDigit(n)}
              className="nb-btn-secondary min-h-[52px] rounded-2xl font-mono-num text-lg font-semibold cursor-pointer"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBiometric}
            aria-label="Biometric unlock"
            className="nb-btn-secondary min-h-[52px] rounded-2xl flex items-center justify-center cursor-pointer"
          >
            <Fingerprint className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="nb-btn-secondary min-h-[52px] rounded-2xl font-mono-num text-lg font-semibold cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setDigits((s) => s.slice(0, -1))}
            aria-label="Backspace"
            className="nb-btn-secondary min-h-[52px] rounded-2xl flex items-center justify-center cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
