import React from 'react';
import { useParams } from 'react-router-dom';
import { DigitalCaseStudyDetail } from '@/views/digital/DigitalCaseStudyDetail';
import { CaseStudy } from '@/types';
import { initialCaseStudies } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

export default function DigitalCaseStudyDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { data: caseStudies } = useApiData<CaseStudy[]>(
    '/api/case-studies',
    initialCaseStudies,
    (raw) => (Array.isArray(raw) ? (raw as CaseStudy[]) : initialCaseStudies)
  );
  return <DigitalCaseStudyDetail slug={slug} caseStudies={caseStudies} />;
}
