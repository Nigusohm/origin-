import React from 'react';
import { MediaLibraryPage } from '@/views/MediaLibraryPage';
import { MediaAsset } from '@/types';
import { useApiData } from '@/lib/useApiData';

const EMPTY_ASSETS: MediaAsset[] = [];

export default function MediaPage() {
  const { data: assets } = useApiData<MediaAsset[]>(
    '/api/media-assets',
    EMPTY_ASSETS,
    (raw) => (Array.isArray(raw) ? (raw as MediaAsset[]) : EMPTY_ASSETS)
  );
  return <MediaLibraryPage assets={assets} />;
}
