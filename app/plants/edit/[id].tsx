import { useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { PlantForm, type PlantFormHandle } from '@/src/components/plants/PlantForm';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { Loading } from '@/src/components/ui/Loading';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { usePlant, useUpdatePlant } from '@/src/hooks/usePlants';
import type { PlantInput } from '@/src/schemas/plant';
import { errorMessageKey } from '@/src/utils/errors';
import { cropKeyFromValue } from '@/src/utils/format';

export default function EditPlantScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const plant = usePlant(id);
  const update = useUpdatePlant();
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const formRef = useRef<PlantFormHandle>(null);

  if (plant.isLoading) return <Loading />;
  if (plant.isError) {
    return (
      <Screen>
        <ErrorState
          message={t(errorMessageKey(plant.error, 'errors.loadFailed'))}
          onRetry={() => void plant.refetch()}
          retrying={plant.isFetching}
        />
      </Screen>
    );
  }
  const row = plant.data;
  if (!row) {
    return (
      <Screen>
        <EmptyState title={t('errors.plantNotFound')} />
      </Screen>
    );
  }

  const onSubmit = async (values: PlantInput) => {
    setErrorKey(null);
    try {
      await update.mutateAsync({ id: row.id, input: values });
      if (router.canGoBack()) router.back();
      else router.replace(`/plants/${row.id}`);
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
        defaultValues={{
          name: row.name,
          species: row.species ?? '',
          cropType: cropKeyFromValue(row.crop_type) ?? '',
          plantingDate: row.planting_date ?? '',
          notes: row.notes ?? '',
        }}
        onSubmit={onSubmit}
        submitError={errorKey ? t(errorKey) : null}
      />
    </Screen>
  );
}
