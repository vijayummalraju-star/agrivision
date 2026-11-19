import { CaptureView } from '@/src/components/scan/CaptureView';
import { Screen } from '@/src/components/ui/Screen';

export default function ScanTab() {
  return (
    <Screen scroll>
      <CaptureView />
    </Screen>
  );
}
