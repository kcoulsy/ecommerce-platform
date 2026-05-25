import { useMutation } from "@tanstack/react-query";
import { apiPost } from "@/modules/shared/api";

export function useNewsletterSubscribeMutation() {
  return useMutation({
    mutationFn: async (email: string) => {
      return apiPost<{ data: { ok: boolean } }>("/v1/newsletter/subscribe", { email });
    },
  });
}
