import { useState } from 'react';
import { Eye, FileSpreadsheet, FileText, Loader2, ShieldCheck } from 'lucide-react';
import { BLANK_PDF_PATH } from '../types';

interface LoginViewProps {
  onSignIn: () => Promise<void>;
  errorMessage: string | null;
}

export function LoginView({ onSignIn, errorMessage }: LoginViewProps) {
  const [signingIn, setSigningIn] = useState(false);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left editorial documentary panel */}
      <div className="relative lg:w-[48%] xl:w-[50%] min-h-[260px] lg:min-h-screen bg-teal-950 overflow-hidden shrink-0">
        <img
          src="/src/assets/images/login_eye_camp_banner_1798632217447.jpg"
          alt="ग्रामीण सामुदायिक नेत्र जांच शिविर"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[center_20%]"
        />
        {/* Measured scrim masking lower table foreground and guaranteeing high text contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-teal-950/20" />
        <div className="relative z-10 h-full flex flex-col justify-between p-8 lg:p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/20">
              <Eye className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight whitespace-nowrap">Netra AI District Portal</span>
          </div>

          <div className="max-w-lg pt-16 lg:pt-0">
            <p className="text-sm font-medium text-teal-200 mb-3">प्रारूप - 3 · जिला-स्तरीय डेटा संकलन प्रणाली</p>
            <h1 className="text-3xl lg:text-4xl font-semibold leading-tight tracking-tight text-white [text-wrap:balance] mb-4">
              पूरे जिले के आंगनवाड़ी आई कैम्प का डेटा एक सुरक्षित स्थान पर
            </h1>
            <p className="text-sm lg:text-base text-slate-200 leading-relaxed">
              सभी ब्लॉक, ग्राम पंचायतों और ग्राम संगठनों के प्रतिभागियों का रिकॉर्ड एक ही क्लाउड डेटाबेस में सेव करें, सामान्य व असामान्य मामलों को ट्रैक करें और एक क्लिक में Excel रिपोर्ट डाउनलोड करें।
            </p>
          </div>
        </div>
      </div>

      {/* Right authentication panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="bg-white border border-slate-200 rounded-xl p-7 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-slate-900 tracking-tight mb-2">
                पोर्टल में साइन इन करें
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                प्रारूप - 3 (Netra AI) आई कैम्प डेटा एंट्री शुरू करने के लिए अपने Google खाते से लॉगिन करें।
              </p>
            </div>

            {errorMessage && (
              <div className="mb-5 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              onClick={handleLogin}
              disabled={signingIn}
              className="w-full h-12 px-5 inline-flex items-center justify-center gap-3 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-medium text-sm transition-colors cursor-pointer"
            >
              {signingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  साइन इन हो रहा है...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#FFFFFF"
                      d="M21.8 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.46Z"
                    />
                    <path
                      fill="#E2E8F0"
                      d="M12 22c2.76 0 5.08-.91 6.77-2.47l-3.3-2.56c-.92.62-2.1.99-3.47.99-2.66 0-4.92-1.8-5.73-4.22H2.87v2.64A10 10 0 0 0 12 22Z"
                    />
                    <path
                      fill="#CCFBF1"
                      d="M6.27 13.74a6 6 0 0 1 0-3.48V7.62H2.87a10 10 0 0 0 0 8.76l3.4-2.64Z"
                    />
                    <path
                      fill="#FFFFFF"
                      d="M12 6.04c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 2.98 14.76 2 12 2A10 10 0 0 0 2.87 7.62l3.4 2.64c.81-2.42 3.07-4.22 5.73-4.22Z"
                    />
                  </svg>
                  Google से साइन इन करें
                </>
              )}
            </button>

            <div className="mt-6 pt-6 border-t border-slate-100 space-y-3 text-sm text-slate-600">
              <div className="flex items-start gap-3">
                <FileSpreadsheet className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
                <span>एक बार में 10, 25 या 50 प्रतिभागियों की तेज़ शीट एंट्री और Excel (.xlsx) एक्सपोर्ट</span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
                <span>प्रतिभागियों के मोबाइल नंबर सुरक्षित रूप से केवल ऑपरेटर और जिला एडमिन को ही दिखते हैं</span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between text-xs text-slate-500 px-1">
            <span>प्रारूप - 3 · क्र.सं., ग्राम पंचायत, संगठन, स्थान, नाम, मोबाइल, रिपोर्ट</span>
            <a
              href={BLANK_PDF_PATH}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-800 font-medium whitespace-nowrap shrink-0 ml-3"
            >
              <FileText className="w-3.5 h-3.5" />
              खाली PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
