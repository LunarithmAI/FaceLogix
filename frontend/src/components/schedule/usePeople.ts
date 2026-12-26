import { useQuery } from '@tanstack/react-query';
import { usersApi } from '@/services/users';
import type { User } from '@/types/user';

const PAGE_SIZE = 100;

/**
 * Everyone the signed-in operator may see, with today's unit and shift. The unit and shift
 * endpoints carry no headcounts, so these screens derive them from the user list.
 */
export function usePeople() {
  return useQuery({
    queryKey: ['users', 'everyone'],
    queryFn: async ({ signal }): Promise<User[]> => {
      const first = await usersApi.list({ page: 1, page_size: PAGE_SIZE }, signal);
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, first.pages - 1) }, (_, index) =>
          usersApi.list({ page: index + 2, page_size: PAGE_SIZE }, signal)
        )
      );
      return [first, ...rest].flatMap((page) => page.items);
    },
  });
}
