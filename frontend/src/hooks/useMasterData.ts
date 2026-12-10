import { useQuery } from '@tanstack/react-query';
import { masterDataApi } from '../services/api.service';

export function useCategories(scope?: 'HOME' | 'PERSONAL') {
  return useQuery({
    queryKey: ['categories', scope ?? 'ALL'],
    queryFn: () => masterDataApi.listCategories({ scope }),
  });
}

export function usePaymentSources() {
  return useQuery({
    queryKey: ['payment-sources'],
    queryFn: () => masterDataApi.listPaymentSources(false),
  });
}
