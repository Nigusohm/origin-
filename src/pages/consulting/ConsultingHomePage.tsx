import React from 'react';
import { ConsultingHome } from '@/views/consulting/ConsultingHome';
import { Resource } from '@/types';
import { initialResources } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

export default function ConsultingHomePage() {
  const { data: resources } = useApiData<Resource[]>(
    '/api/resources',
    initialResources,
    (raw) => (Array.isArray(raw) && raw.length > 0 ? (raw as Resource[]) : initialResources)
  );
  return <ConsultingHome resources={resources} />;
}
