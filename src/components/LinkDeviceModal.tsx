import { X, Smartphone, Sparkles, Lock } from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
  user: User | null;
}

export function LinkDeviceModal({ isOpen, onClose, token, user }: Props) {
  if (!isOpen) return null;

  const qrData = JSON.stringify({
    type: 'cloudvault-link',
    token: token,
    user: user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null
  });

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrData)}`;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      {/* Frosted glass backdrop */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" />

      {/* Modal Card */}
      <div
        className="relative w-full max-w-md bg-surface-light rounded-2xl border border-white/[0.06] shadow-2xl overflow-hidden animate-slide-up p-6 flex flex-col items-center"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="w-full flex items-center justify-between border-b border-white/[0.04] pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-brand-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Link Mobile Device</h3>
              <p className="text-xs text-white/30">Connect phone to CloudVault</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white/20 hover:text-white/50 hover:bg-white/[0.04] rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* QR Code container */}
        <div className="w-64 h-64 bg-white rounded-2xl p-4 flex items-center justify-center shadow-inner mb-5 relative group overflow-hidden">
          {token ? (
            <img
              src={qrUrl}
              alt="Scan to Link Device"
              className="w-full h-full object-contain"
              loading="lazy"
            />
          ) : (
            <div className="text-center text-slate-800 text-sm font-semibold">
              Loading Session...
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="text-center space-y-2 mb-6">
          <p className="text-sm font-bold text-white flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4 text-brand-400" /> Scan QR Code to Sign In
          </p>
          <p className="text-xs text-text-secondary/60 leading-relaxed max-w-xs mx-auto">
            Open the <strong>CloudVault</strong> mobile app on your phone, tap <strong>Scan QR Code to Link</strong> on the login screen, and scan this code to import your credentials.
          </p>
        </div>

        {/* Security Warning */}
        <div className="w-full flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/15 mb-6 text-left">
          <Lock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-300">Keep it confidential</p>
            <p className="text-[10px] text-amber-300/60 mt-0.5 leading-relaxed">
              This QR code contains your temporary authentication keys. Do not share this screen or screenshot with others.
            </p>
          </div>
        </div>

        {/* Actions */}
        <button
          onClick={onClose}
          className="w-full py-2.5 text-sm font-semibold text-white bg-brand-600 rounded-xl hover:bg-brand-500 transition-colors shadow-lg shadow-brand-500/10"
        >
          Done
        </button>
      </div>
    </div>
  );
}
