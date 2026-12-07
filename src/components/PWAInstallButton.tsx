import React, { useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, MoreVertical, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'sidebar' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'primary',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [guideTab, setGuideTab] = useState<'android' | 'iphone'>(isIOS ? 'iphone' : 'android');

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setGuideTab(isIOS ? 'iphone' : 'android');
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'sidebar'
      ? 'w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'compact'
      ? 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  const buttonLabel = isIOS
    ? 'Install on iPhone'
    : isAndroid
    ? 'Install App'
    : variant === 'compact'
    ? 'Install'
    : 'Install Phone App';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClasses}>
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{buttonLabel}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 text-slate-950">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="bg-white border border-slate-200 rounded-lg p-1.5 shrink-0">
                  <img
                    src="/assets/aistudio/images_52baf72e.png"
                    alt="Linda Mwananchi"
                    className="h-8 w-auto object-contain"
                  />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-950">
                    Install on Your Phone
                  </h3>
                  <p className="text-xs text-slate-500">
                    Works offline with home-screen launch
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 text-slate-500 hover:text-slate-950 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInstallable && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between gap-3">
                <div className="text-xs text-blue-950">
                  <p className="font-semibold">Instant Install Ready</p>
                  <p className="text-blue-800 mt-0.5">Tap below to add directly to your device.</p>
                </div>
                <button
                  type="button"
                  onClick={() => void install()}
                  className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Install Now
                </button>
              </div>
            )}

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setGuideTab('android')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  guideTab === 'android'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Android Phone
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('iphone')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  guideTab === 'iphone'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                iPhone / iPad
              </button>
            </div>

            {guideTab === 'android' ? (
              <ol className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-md bg-[#070B14] text-white font-mono text-xs flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Open this portal in <strong>Google Chrome</strong> on your Android phone.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-md bg-[#070B14] text-white font-mono text-xs flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Tap the <MoreVertical className="w-3.5 h-3.5 inline mx-0.5 text-slate-900" /> menu in the top-right corner of Chrome.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-md bg-blue-700 text-white font-mono text-xs flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Tap <strong>Add to Home screen</strong> or <strong>Install app</strong> to place <strong>Sifuna Mashinani</strong> on your home screen.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-md bg-[#070B14] text-white font-mono text-xs flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Open this portal in <strong>Safari</strong> on your iPhone or iPad.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-md bg-[#070B14] text-white font-mono text-xs flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Tap the <Share className="w-3.5 h-3.5 inline mx-0.5 text-blue-700" /> <strong>Share</strong> button in the Safari toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-md bg-blue-700 text-white font-mono text-xs flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Scroll down and tap <PlusSquare className="w-3.5 h-3.5 inline mx-0.5 text-slate-900" /> <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                  </span>
                </li>
              </ol>
            )}

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Smartphone className="w-3.5 h-3.5" />
                Supports offline entry once installed
              </span>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#070B14] hover:bg-slate-900 rounded-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
