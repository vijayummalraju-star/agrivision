import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { PlantForm, type PlantFormHandle } from '@/src/components/plants/PlantForm';
import { Button } from '@/src/components/ui/Button';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { useCreatePlant } from '@/src/hooks/usePlants';
import type { PlantInput } from '@/src/schemas/plant';
import { errorMessageKey } from '@/src/utils/errors';

export default function NewPlantScreen() {
  const { t } = useTranslation();
  const create = useCreatePlant();
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const formRef = useRef<PlantFormHandle>(null);

  const onSubmit = async (values: PlantInput) => {
    setErrorKey(null);
    try {
      const plant = await create.mutateAsync(values);
      router.replace(`/plants/${plant.id}`);
    } catch (error) {
      setErrorKey(errorMessageKey(error, 'errors.saveFailed'));
    }
  };

  return (
    <Screen
      scroll
      footer={
        <Button
          title={t('common.save')}
          onPress={() => formRef.current?.submit()}
          loading={formBusy}
          fullWidth
        />
      }
    >
      <OfflineBanner />
      <PlantForm
        ref={formRef}
        showSubmit={false}
        onBusyChange={setFormBusy}
        onSubmit={onSubmit}
        submitError={errorKey ? t(errorKey) : null}
      />
    </Screen>
  );
}
