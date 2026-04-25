import { X, Download, Monitor, CheckCircle } from "lucide-react";

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DownloadModal({ isOpen, onClose }: DownloadModalProps) {
  if (!isOpen) return null;

  const handleDownload = (platform: string) => {
    // In a real app, this would trigger the actual download
    alert(`Downloading Meethub for ${platform}...`);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-10 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl my-8">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-6 hover:bg-neutral-100 rounded-full transition-colors z-10 bg-white shadow-sm"
        >
          <X className="h-8 w-8 text-neutral-600" />
        </button>

        <div className="p-10 pt-26">
          <div className="text-center mb-8">
            <div className="inline-flex h-16 w-16 items-center justify-center bg-gradient-to-br from-primary-600 to-accent-600 rounded-2xl mb-4">
              <Download className="h-8 w-8 text-white" />
            </div>
            <h3 className="mb-2 text-neutral-900">Download Meethub</h3>
            <p className="text-neutral-600 text-base">
              Self-hosted meeting platform with AI-powered transcription
            </p>
          </div>

          <div className="mb-8">
            <button
              onClick={() => handleDownload("Windows")}
              className="group w-full p-6 border-2 border-neutral-200 rounded-2xl hover:border-primary-500 hover:shadow-xl transition-all duration-300 text-left"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 bg-neutral-100 rounded-xl group-hover:bg-primary-100 transition-colors">
                  <Monitor className="h-6 w-6 text-neutral-600 group-hover:text-primary-600" />
                </div>
                <span className="text-xs bg-primary-100 text-primary-700 px-3 py-1 rounded-full">
                  v1.0.0
                </span>
              </div>
              <h4 className="mb-2 text-neutral-900">Windows</h4>
              <p className="text-neutral-600 text-sm mb-4">
                For Windows 10 and later • Requires RTX GPU
              </p>
              <div className="flex items-center gap-2 text-primary-600">
                <Download className="h-4 w-4" />
                <span className="text-sm">Download Setup</span>
              </div>
            </button>
          </div>

          <div className="bg-gradient-to-br from-primary-50 to-accent-50 rounded-2xl p-6 mb-6">
            <h4 className="mb-4 text-neutral-900">What's included:</h4>
            <div className="grid md:grid-cols-2 gap-3">
              {[
                "Real-time transcription",
                "AI-powered summaries",
                "Multi-language support",
                "Host controls",
                "Export to PDF/Word/TXT",
                "100% offline & private",
                "GPU-accelerated",
                "WebSocket communication"
              ].map((feature, index) => (
                <div key={index} className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-primary-600 flex-shrink-0" />
                  <span className="text-neutral-700 text-sm">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-accent-50 border border-accent-200 rounded-xl p-4 mb-6">
            <p className="text-sm text-neutral-700">
              <strong>System Requirements:</strong> Windows 10/11, NVIDIA RTX GPU (3050 or better), 4GB+ VRAM
            </p>
          </div>

          <div className="text-center">
            <p className="text-xs text-neutral-500">
              Self-hosted on localhost:8000 • SSL/HTTPS enabled for network access
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}