import { useState, useEffect, useCallback } from 'react';
import { loadCatalogue } from '@/lib/catalogueApi';

export function useCatalogue({ includeDrafts = false } = {}) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    loadCatalogue({ includeDrafts })
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products);
        setCategories(data.categories);
      })
      .catch(() => {
        if (cancelled) return;
        setProducts([]);
        setCategories([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [includeDrafts]);

  useEffect(() => {
    const cancel = reload();
    return cancel;
  }, [reload]);

  return { products, categories, loading, reload };
}
