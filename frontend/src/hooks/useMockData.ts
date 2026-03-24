import { DependencyList, useEffect, useState } from 'react';

export function useMockData<T>(fetcher: () => Promise<T>, dependencies: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;
    setIsLoading(true);
    setError(null);

    fetcher()
      .then((result) => {
        if (!isActive) {
          return;
        }
        setData(result);
      })
      .catch((requestError: unknown) => {
        if (!isActive) {
          return;
        }
        setError(requestError instanceof Error ? requestError.message : 'Unable to load data.');
      })
      .finally(() => {
        if (!isActive) {
          return;
        }
        setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, dependencies);

  return { data, isLoading, error };
}
