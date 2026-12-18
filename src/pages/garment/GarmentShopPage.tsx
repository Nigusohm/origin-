import React from 'react';
import { GarmentShop } from '@/views/garment/GarmentShop';
import { Product } from '@/types';
import { initialProducts } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

export default function GarmentShopPage() {
  const { data: products } = useApiData<Product[]>(
    '/api/products',
    initialProducts,
    (raw) => (Array.isArray(raw) ? (raw as Product[]) : initialProducts)
  );
  return <GarmentShop products={products} />;
}
