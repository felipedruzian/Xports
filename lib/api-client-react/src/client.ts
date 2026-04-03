import { useMutation, useQuery } from "@tanstack/react-query";
import type {
  QueryKey,
  UseMutationOptions,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult,
} from "@tanstack/react-query";
import type {
  AiOptionsResponse,
  Bookmark,
  BookmarkListResponse,
  CategorizeBody,
  CategorizeResult,
  Category,
  CreateBookmarksBody,
  CreateCategoryBody,
  CreateProfileBody,
  ErrorResponse,
  GetBookmarksParams,
  ImportResult,
  Profile,
  Stats,
  UpdateBookmarkBody,
  UpdateCategoryBody,
} from "@workspace/shared";
import { customFetch, type ErrorType, type BodyType } from "./custom-fetch";

type RequestOptions = RequestInit;

type MutationOptions<TResult, TVariables> = {
  mutation?: UseMutationOptions<TResult, ErrorType<ErrorResponse>, TVariables>;
  request?: RequestOptions;
};

type QueryOptions<TResult, TData = TResult> = {
  query?: Omit<
    UseQueryOptions<TResult, ErrorType<unknown>, TData>,
    "queryKey" | "queryFn"
  > & { queryKey?: QueryKey };
  request?: RequestOptions;
};

function jsonRequest(body: unknown, options?: RequestInit): RequestInit {
  return {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    body: JSON.stringify(body),
  };
}

function makeQueryKey(path: string, params?: unknown): QueryKey {
  return params === undefined ? [path] : [path, params];
}

async function fetchJson<T>(url: string, options?: RequestOptions): Promise<T> {
  return customFetch<T>(url, {
    ...options,
    responseType: "json",
  });
}

function makeSearchParams(params?: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  });
  const stringified = searchParams.toString();
  return stringified ? `?${stringified}` : "";
}

export const getGetProfilesQueryKey = () => makeQueryKey("/api/profiles");

export const getGetBookmarksQueryKey = (
  profileId?: number | null,
  params?: GetBookmarksParams,
) => ["/api/bookmarks", profileId ?? null, params ?? {}] as const;

export const getGetCategoriesQueryKey = (profileId?: number | null) =>
  ["/api/categories", profileId ?? null] as const;

export const getGetStatsQueryKey = (profileId?: number | null) =>
  ["/api/stats", profileId ?? null] as const;

export const getAiOptionsQueryKey = () => makeQueryKey("/api/ai/options");

export function useGetProfiles<TData = Profile[]>(
  options?: QueryOptions<Profile[], TData>,
): UseQueryResult<TData, ErrorType<unknown>> & { queryKey: QueryKey } {
  const queryKey = options?.query?.queryKey ?? getGetProfilesQueryKey();
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      fetchJson<Profile[]>("/api/profiles", {
        signal,
        ...options?.request,
      }),
    ...options?.query,
  }) as UseQueryResult<TData, ErrorType<unknown>>;

  return { ...query, queryKey };
}

export function useCreateProfile(
  options?: MutationOptions<Profile, { data: BodyType<CreateProfileBody> }>,
): UseMutationResult<
  Profile,
  ErrorType<ErrorResponse>,
  { data: BodyType<CreateProfileBody> }
> {
  return useMutation({
    mutationKey: ["createProfile"],
    mutationFn: ({ data }) =>
      fetchJson<Profile>(
        "/api/profiles",
        jsonRequest(data, {
          method: "POST",
          ...options?.request,
        }),
      ),
    ...options?.mutation,
  });
}

export function useGetAiOptions<TData = AiOptionsResponse>(
  options?: QueryOptions<AiOptionsResponse, TData>,
): UseQueryResult<TData, ErrorType<unknown>> & { queryKey: QueryKey } {
  const queryKey = options?.query?.queryKey ?? getAiOptionsQueryKey();
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      fetchJson<AiOptionsResponse>("/api/ai/options", {
        signal,
        ...options?.request,
      }),
    ...options?.query,
  }) as UseQueryResult<TData, ErrorType<unknown>>;

  return { ...query, queryKey };
}

export function useGetBookmarks<TData = BookmarkListResponse>(
  profileId: number | null | undefined,
  params?: GetBookmarksParams,
  options?: QueryOptions<BookmarkListResponse, TData>,
): UseQueryResult<TData, ErrorType<unknown>> & { queryKey: QueryKey } {
  const queryKey =
    options?.query?.queryKey ?? getGetBookmarksQueryKey(profileId, params);
  const query = useQuery({
    queryKey,
    enabled: (options?.query?.enabled ?? true) && Boolean(profileId),
    queryFn: ({ signal }) =>
      fetchJson<BookmarkListResponse>(`/api/bookmarks${makeSearchParams(params)}`, {
        signal,
        ...options?.request,
      }),
    ...options?.query,
  }) as UseQueryResult<TData, ErrorType<unknown>>;

  return { ...query, queryKey };
}

export function useGetCategories<TData = Category[]>(
  profileId: number | null | undefined,
  options?: QueryOptions<Category[], TData>,
): UseQueryResult<TData, ErrorType<unknown>> & { queryKey: QueryKey } {
  const queryKey =
    options?.query?.queryKey ?? getGetCategoriesQueryKey(profileId);
  const query = useQuery({
    queryKey,
    enabled: (options?.query?.enabled ?? true) && Boolean(profileId),
    queryFn: ({ signal }) =>
      fetchJson<Category[]>("/api/categories", {
        signal,
        ...options?.request,
      }),
    ...options?.query,
  }) as UseQueryResult<TData, ErrorType<unknown>>;

  return { ...query, queryKey };
}

export function useGetStats<TData = Stats>(
  profileId: number | null | undefined,
  options?: QueryOptions<Stats, TData>,
): UseQueryResult<TData, ErrorType<unknown>> & { queryKey: QueryKey } {
  const queryKey = options?.query?.queryKey ?? getGetStatsQueryKey(profileId);
  const query = useQuery({
    queryKey,
    enabled: (options?.query?.enabled ?? true) && Boolean(profileId),
    queryFn: ({ signal }) =>
      fetchJson<Stats>("/api/stats", {
        signal,
        ...options?.request,
      }),
    ...options?.query,
  }) as UseQueryResult<TData, ErrorType<unknown>>;

  return { ...query, queryKey };
}

export function useCreateBookmarks(
  options?: MutationOptions<ImportResult, { data: BodyType<CreateBookmarksBody> }>,
): UseMutationResult<
  ImportResult,
  ErrorType<ErrorResponse>,
  { data: BodyType<CreateBookmarksBody> }
> {
  return useMutation({
    mutationKey: ["createBookmarks"],
    mutationFn: ({ data }) =>
      fetchJson<ImportResult>(
        "/api/bookmarks",
        jsonRequest(data, {
          method: "POST",
          ...options?.request,
        }),
      ),
    ...options?.mutation,
  });
}

export function useUpdateBookmark(
  options?: MutationOptions<Bookmark, { id: number; data: BodyType<UpdateBookmarkBody> }>,
): UseMutationResult<
  Bookmark,
  ErrorType<ErrorResponse>,
  { id: number; data: BodyType<UpdateBookmarkBody> }
> {
  return useMutation({
    mutationKey: ["updateBookmark"],
    mutationFn: ({ id, data }) =>
      fetchJson<Bookmark>(
        `/api/bookmarks/${id}`,
        jsonRequest(data, {
          method: "PATCH",
          ...options?.request,
        }),
      ),
    ...options?.mutation,
  });
}

export function useDeleteBookmark(
  options?: MutationOptions<null, { id: number }>,
): UseMutationResult<null, ErrorType<ErrorResponse>, { id: number }> {
  return useMutation({
    mutationKey: ["deleteBookmark"],
    mutationFn: ({ id }) =>
      customFetch<null>(`/api/bookmarks/${id}`, {
        method: "DELETE",
        responseType: "auto",
        ...options?.request,
      }),
    ...options?.mutation,
  });
}

export function useCategorizeBookmarks(
  options?: MutationOptions<CategorizeResult, { data: BodyType<CategorizeBody> }>,
): UseMutationResult<
  CategorizeResult,
  ErrorType<ErrorResponse>,
  { data: BodyType<CategorizeBody> }
> {
  return useMutation({
    mutationKey: ["categorizeBookmarks"],
    mutationFn: ({ data }) =>
      fetchJson<CategorizeResult>(
        "/api/bookmarks/categorize",
        jsonRequest(data, {
          method: "POST",
          ...options?.request,
        }),
      ),
    ...options?.mutation,
  });
}

export function useCreateCategory(
  options?: MutationOptions<Category, { data: BodyType<CreateCategoryBody> }>,
): UseMutationResult<
  Category,
  ErrorType<ErrorResponse>,
  { data: BodyType<CreateCategoryBody> }
> {
  return useMutation({
    mutationKey: ["createCategory"],
    mutationFn: ({ data }) =>
      fetchJson<Category>(
        "/api/categories",
        jsonRequest(data, {
          method: "POST",
          ...options?.request,
        }),
      ),
    ...options?.mutation,
  });
}

export function useUpdateCategory(
  options?: MutationOptions<Category, { id: number; data: BodyType<UpdateCategoryBody> }>,
): UseMutationResult<
  Category,
  ErrorType<ErrorResponse>,
  { id: number; data: BodyType<UpdateCategoryBody> }
> {
  return useMutation({
    mutationKey: ["updateCategory"],
    mutationFn: ({ id, data }) =>
      fetchJson<Category>(
        `/api/categories/${id}`,
        jsonRequest(data, {
          method: "PATCH",
          ...options?.request,
        }),
      ),
    ...options?.mutation,
  });
}

export function useDeleteCategory(
  options?: MutationOptions<null, { id: number }>,
): UseMutationResult<null, ErrorType<ErrorResponse>, { id: number }> {
  return useMutation({
    mutationKey: ["deleteCategory"],
    mutationFn: ({ id }) =>
      customFetch<null>(`/api/categories/${id}`, {
        method: "DELETE",
        responseType: "auto",
        ...options?.request,
      }),
    ...options?.mutation,
  });
}
