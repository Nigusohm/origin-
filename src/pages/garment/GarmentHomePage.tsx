import React from 'react';
import { GarmentHome } from '@/views/garment/GarmentHome';
import { Product } from '@/types';
import { initialProducts } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

export default function GarmentHomePage() {
  const { data: products } = useApiData<Product[]>(
    '/api/products',
    initialProducts,
    (raw) => (Array.isArray(raw) ? (raw as Product[]) : initialProducts)
  );
  return <GarmentHome products={products} />;
}
