import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../api";
import type { ShelfBook } from "../types/reading";
import { useAuth } from "./useAuth";

export const isFinished = (book: ShelfBook) => book.progress >= 100;
export const isReading = (book: ShelfBook) => book.page > 0 && !isFinished(book);
export const isSaved = (book: ShelfBook) => book.page === 0 && !isFinished(book);

/** The signed-in reader's shelf. Visitors get an empty one. */
export function useShelf() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["shelf"],
    queryFn: () => apiClient.getShelf(),
    enabled: !!user,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["shelf"] });

  const place = useMutation({
    mutationFn: ({ bookId, page, progress }: { bookId: string; page: number; progress: number }) =>
      apiClient.savePlace(bookId, page, progress),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (bookId: string) => apiClient.removeFromShelf(bookId),
    onSuccess: refresh,
  });

  return {
    shelf: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    retry: query.refetch,
    savePlace: place.mutateAsync,
    remove: remove.mutateAsync,
    isBusy: place.isPending || remove.isPending,
  };
}

export const useAccess = (bookId: string) =>
  useQuery({
    queryKey: ["access", bookId],
    queryFn: () => apiClient.getAccess(bookId),
    staleTime: Infinity,
    retry: 1,
  });
