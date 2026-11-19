import { useLocalSearchParams } from 'expo-router';
import { CaptureView } from '@/src/components/scan/CaptureView';
import { Screen } from '@/src/components/ui/Screen';
import { usePlant } from '@/src/hooks/usePlants';
import { cropKeyFromValue } from '@/src/utils/format';

/** Capture screen. `plantId` is passed by "Scan this plant" on a plant page. */
export default function CaptureScreen() {
  const params = useLocalSearchParams<{ plantId?: string }>();
  const plantId = typeof params.plantId === 'string' && params.plantId ? params.plantId : undefined;
  const plant = usePlant(plantId);

  return (
    <Screen scroll>
      <CaptureView
        plantId={plantId}
        plantName={plant.data?.name}
        cropType={cropKeyFromValue(plant.data?.crop_type)}
      />
    </Screen>
  );
}
