import { useEffect, useState } from "react";

/**
 * A private copy of an image, for this mount only. Browsers keep the clock of an animated image they have
 * shown, so a later visit would join the animation mid-way; a copy of its own plays from the first frame.
 * Until the copy is ready, or where it cannot be made, the shared address is returned.
 */
export function useFreshImage(src: string): string {
  const [copy, setCopy] = useState<string | null>(null);

  useEffect(() => {
    let url: string | undefined;
    let current = true;
    fetch(src)
      .then((response) => response.blob())
      .then((blob) => {
        if (!current) return;
        url = URL.createObjectURL(blob);
        setCopy(url);
      })
      // The shared address still works: the animation may then start mid-way, nothing worse.
      .catch(() => {});
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [src]);

  return copy ?? src;
}
