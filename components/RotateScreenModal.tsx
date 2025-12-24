import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";

function RotateScreenModal() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Check if modal has been shown before
    const hasBeenShown = sessionStorage.getItem("rotate_modal_shown");
    if (!hasBeenShown) {
      setShow(true);
    }
  }, []);

  const handleDismiss = () => {
    sessionStorage.setItem("rotate_modal_shown", "true");
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/95 z-[9999] flex items-center justify-center p-6 max-[500px]:flex min-[501px]:hidden">
      <div className="text-center max-w-sm">
        {/* Animated Phone Icon */}
        <div className="mb-6 flex justify-center">
          <div className="relative">
            {/* Phone outline */}
            <div className="w-32 h-48 border-4 border-white rounded-2xl flex items-center justify-center animate-[wiggle_1s_ease-in-out_infinite]">
              <RotateCw
                className="w-12 h-12 text-white animate-spin"
                style={{ animationDuration: "2s" }}
              />
            </div>
          </div>
        </div>

        {/* Text content */}
        <h2 className="text-2xl font-bold text-white mb-3">
          Rotate Your Device
        </h2>
        <p className="text-white/80 text-sm leading-relaxed mb-6">
          For the best interview experience, please rotate your device to
          landscape mode. The interview flow works better in horizontal
          orientation.
        </p>

        {/* Dismiss button */}
        <button
          onClick={handleDismiss}
          className="px-6 py-2.5 bg-white text-black rounded-lg font-medium hover:bg-white/90 transition-colors"
        >
          Continue Anyway
        </button>
      </div>

      <style jsx>{`
        @keyframes wiggle {
          0%,
          100% {
            transform: rotate(-5deg);
          }
          50% {
            transform: rotate(5deg);
          }
        }
      `}</style>
    </div>
  );
}

export default RotateScreenModal;
