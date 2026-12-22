'use client';

import { useParams } from 'next/navigation';
import DestinoDetailView from '@/components/DestinoDetailView';

export default function ZoneDetailPage() {
  const params = useParams();
  return (
    <DestinoDetailView
      idOrSlug={params.id as string}
      backHref="/zones"
      backLabel="Volver a Destinos"
      accent="green"
    />
  );
}
