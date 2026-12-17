import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Persists the active portal tab in the `?tab=` URL query parameter so
 * browser refresh and Back/Forward navigation preserve the active subsection.
 */
export function usePortalTab<T extends string>(defaultTab: T): [T, (tab: T) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get("tab") as T | null) ?? defaultTab;

  const setActiveTab = useCallback(
    (tab: T) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (tab === defaultTab) {
            next.delete("tab");
          } else {
            next.set("tab", tab);
          }
          return next;
        },
        { replace: false }
      );
    },
    [defaultTab, setSearchParams]
  );

  return [activeTab, setActiveTab];
}
