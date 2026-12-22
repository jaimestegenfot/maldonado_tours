'use client';

import { useParams } from 'next/navigation';
import DestinoDetailView from '@/components/DestinoDetailView';

export default function HospedajeDetailPage() {
  const params = useParams();
  return (
    <DestinoDetailView
      idOrSlug={params.id as string}
      backHref="/hospedajes"
      backLabel="Volver a Hospedajes"
      accent="blue"
    />
  );
}
