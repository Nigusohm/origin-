import React from 'react';
import { useParams } from 'react-router-dom';
import { ConsultingResourceDetail } from '@/views/consulting/ConsultingResourceDetail';
import { Resource } from '@/types';
import { initialResources } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

export default function ConsultingResourceDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { data: resources } = useApiData<Resource[]>(
    '/api/resources',
    initialResources,
    (raw) => (Array.isArray(raw) ? (raw as Resource[]) : initialResources)
  );
  return <ConsultingResourceDetail slug={slug} resources={resources} />;
}
