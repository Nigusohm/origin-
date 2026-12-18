import React from 'react';
import { DigitalHome } from '@/views/digital/DigitalHome';
import { CaseStudy } from '@/types';
import { initialCaseStudies } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

export default function DigitalHomePage() {
  const { data: caseStudies } = useApiData<CaseStudy[]>(
    '/api/case-studies',
    initialCaseStudies,
    (raw) => (Array.isArray(raw) && raw.length > 0 ? (raw as CaseStudy[]) : initialCaseStudies)
  );
  return <DigitalHome caseStudies={caseStudies} />;
}
