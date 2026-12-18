import React from 'react';
import { DigitalPortfolio } from '@/views/digital/DigitalPortfolio';
import { CaseStudy } from '@/types';
import { initialCaseStudies } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

export default function DigitalPortfolioPage() {
  const { data: caseStudies } = useApiData<CaseStudy[]>(
    '/api/case-studies',
    initialCaseStudies,
    (raw) => (Array.isArray(raw) ? (raw as CaseStudy[]) : initialCaseStudies)
  );
  return <DigitalPortfolio caseStudies={caseStudies} />;
}
