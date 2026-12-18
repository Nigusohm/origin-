import React from 'react';
import { ConsultingResources } from '@/views/consulting/ConsultingResources';
import { Resource } from '@/types';
import { initialResources } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

export default function ConsultingResourcesPage() {
  const { data: resources } = useApiData<Resource[]>(
    '/api/resources',
    initialResources,
    (raw) => (Array.isArray(raw) ? (raw as Resource[]) : initialResources)
  );
  return <ConsultingResources resources={resources} />;
}
