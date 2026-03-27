import { createContext, useContext, type ReactNode } from "react";
import { useDemoEmailCapture, type CaptureContext } from "@/hooks/useDemoEmailCapture";
import DemoEmailCapture from "@/components/DemoEmailCapture";

interface DemoEmailCaptureContextValue {
  triggerCapture: (context: CaptureContext) => void;
  trackDemoAction: (action: string) => void;
  capturedEmail: string | null;
}

const DemoEmailCaptureCtx = createContext<DemoEmailCaptureContextValue>({
  triggerCapture: () => {},
  trackDemoAction: () => {},
  capturedEmail: null,
});

export const useDemoCapture = () => useContext(DemoEmailCaptureCtx);

export const DemoEmailCaptureProvider = ({ children }: { children: ReactNode }) => {
  const {
    showCapture,
    captureContext,
    capturedEmail,
    triggerCapture,
    submitEmail,
    dismiss,
    trackDemoAction,
  } = useDemoEmailCapture();

  return (
    <DemoEmailCaptureCtx.Provider value={{ triggerCapture, trackDemoAction, capturedEmail }}>
      {children}
      <DemoEmailCapture
        open={showCapture}
        context={captureContext}
        onSubmit={submitEmail}
        onDismiss={dismiss}
      />
    </DemoEmailCaptureCtx.Provider>
  );
};
