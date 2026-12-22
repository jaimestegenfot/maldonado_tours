'use client';

import { useParams } from 'next/navigation';
import DestinoDetailView from '@/components/DestinoDetailView';

export default function RestauranteDetailPage() {
  const params = useParams();
  return (
    <DestinoDetailView
      idOrSlug={params.id as string}
      backHref="/restaurantes"
      backLabel="Volver a Restaurantes"
      accent="orange"
    />
  );
}
