import React from 'react';
import { ConsultingBook } from '@/views/consulting/ConsultingBook';
import { ConsultingSlot } from '@/types';
import { initialConsultingSlots } from '@/data/mockData';
import { useApiData } from '@/lib/useApiData';

interface ApiSlot {
  id: string;
  slot_date: string;
  slot_time: string;
  session_type: ConsultingSlot['session_type'];
  duration_minutes: number;
  is_booked: boolean;
}

export default function ConsultingBookPage() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = String(now.getFullYear());

  const { data: slots } = useApiData<ConsultingSlot[]>(
    `/api/book?month=${month}&year=${year}`,
    initialConsultingSlots,
    (raw) => {
      const list = (raw as { slots?: ApiSlot[] })?.slots ?? [];
      const mapped: ConsultingSlot[] = list.map((s) => ({
        id: s.id,
        date: s.slot_date,
        time: s.slot_time,
        session_type: s.session_type,
        duration_min: s.duration_minutes,
        is_booked: s.is_booked,
      }));
      return mapped.length > 0 ? mapped : initialConsultingSlots;
    }
  );

  return <ConsultingBook slots={slots} />;
}
