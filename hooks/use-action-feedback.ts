"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/types";

/** Exibe toast de sucesso/erro quando o estado de uma Server Action muda. */
export function useActionFeedback<T>(state: ActionResult<T> | null, onSuccess?: (state: Extract<ActionResult<T>, { ok: true }>) => void) {
  const last = useRef<ActionResult<T> | null>(null);
  useEffect(() => {
    if (!state || state === last.current) return;
    last.current = state;
    if (state.ok) {
      if (state.message) toast.success(state.message);
      onSuccess?.(state);
    } else {
      toast.error(state.error);
    }
  }, [state, onSuccess]);
}
