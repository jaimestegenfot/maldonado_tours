'use client';

import { useParams } from 'next/navigation';
import DestinoDetailView from '@/components/DestinoDetailView';

export default function ViajeDetailPage() {
  const params = useParams();
  return (
    <DestinoDetailView
      idOrSlug={params.id as string}
      backHref="/viajes"
      backLabel="Volver a Viajes"
      accent="green"
    />
  );
}
