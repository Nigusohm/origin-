import React from 'react';
import { useParams } from 'react-router-dom';
import { GarmentProductDetail } from '@/views/garment/GarmentProductDetail';
import { Product } from '@/types';
import { initialProducts } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

export default function GarmentProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { data: products } = useApiData<Product[]>(
    '/api/products',
    initialProducts,
    (raw) => (Array.isArray(raw) ? (raw as Product[]) : initialProducts)
  );
  return <GarmentProductDetail slug={slug} products={products} />;
}
