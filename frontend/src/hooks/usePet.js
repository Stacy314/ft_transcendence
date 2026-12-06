import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from './useMe';
import {
  createPet,
  getPet,
  feedPet,
  playWithPet,
  cleanPet,
} from '../services/pets';

// Rails resolves /pet from the session cookie, so the frontend cache key includes the owner ID.
const petKey = (userId) => ['pet', userId];

export function usePet() {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: petKey(user?.id),
    queryFn: ({ signal }) => getPet(signal),
    enabled: Boolean(user),
  });
}

export function useCreatePet() {
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPet,
    onSuccess: async (pet) => {
      const queryKey = petKey(pet.owner_id);
      // An older read may still report that no Gotchi exists.
      await queryClient.cancelQueries({ queryKey, exact: true });
      // Both pet screens can read the created pet immediately from the shared cache.
      queryClient.setQueryData(queryKey, pet);
    },
    onError: (error) => {
      // Another tab may have completed selection in the meantime.
      if (error.response?.status === 409) {
        return queryClient.invalidateQueries({ queryKey: petKey(user?.id) });
      }
    },
  });
}

// Shared plumbing for the feed/play/clean buttons: replenish one stat, cache the returned pet.
function usePetAction(action, mutationFn) {
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Update the shared pet query so the dashboard shows the new stats and cooldowns.
    onSuccess: (pet) => queryClient.setQueryData(petKey(user?.id), pet),
    onError: (error) => {
      // A 429 means our countdown ran ahead: re-disable the button from retry_after.
      if (error.response?.status !== 429) return;
      const retryAfter = error.response.data?.retry_after;
      if (!retryAfter) return;

      queryClient.setQueryData(petKey(user?.id), (pet) =>
        pet
          ? {
              ...pet,
              ready_at: {
                ...pet.ready_at,
                [action]: Date.now() + retryAfter * 1000,
              },
            }
          : pet,
      );
    },
  });
}

export const useFeedPet = () => usePetAction('feed', feedPet);
export const usePlayWithPet = () => usePetAction('play', playWithPet);
export const useCleanPet = () => usePetAction('clean', cleanPet);
