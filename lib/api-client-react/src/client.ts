import { useMutation, useQuery } from "@tanstack/react-query";
import type {
  QueryKey,
  UseMutationOptions,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult,
} from "@tanstack/react-query";
import type {
  Bookmark,
  BookmarkListResponse,
  ErrorResponse,
  GetBookmarksParams,
  Profile,
  SessionResponse,
  Stats,
  SyncStatus,
  UpdateBookmarkBody,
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
    headers: { "Content-Type": "application/json", ...options?.headers },
    body: JSON.stringify(body ?? {}),
  };
}

function makeQueryKey(path: string, params?: unknown): QueryKey {
  return params === undefined ? [path] : [path, params];
}

async function fetchJson<T>(url: string, options?: RequestOptions): Promise<T> {
  return customFetch<T>(url, { ...options, responseType: "json" });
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
export const getGetBookmarksQueryKey = (params?: GetBookmarksParams) =>
  ["/api/bookmarks", params ?? {}] as const;
export const getGetStatsQueryKey = () => makeQueryKey("/api/stats");
export const getSyncStatusQueryKey = () => makeQueryKey("/api/sync/status");

export function useStartSession(
  options?: MutationOptions<SessionResponse, void>,
): UseMutationResult<SessionResponse, ErrorType<ErrorResponse>, void> {
  return useMutation({
    mutationKey: ["startSession"],
    mutationFn: () =>
      fetchJson<SessionResponse>("/api/auth/session", jsonRequest({}, { method: "POST" })),
    ...options?.mutation,
  });
}

export function useGetProfiles<TData = Profile[]>(
  options?: QueryOptions<Profile[], TData>,
): UseQueryResult<TData, ErrorType<unknown>> & { queryKey: QueryKey } {
  const queryKey = options?.query?.queryKey ?? getGetProfilesQueryKey();
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      fetchJson<Profile[]>("/api/profiles", { signal, ...options?.request }),
    ...options?.query,
  }) as UseQueryResult<TData, ErrorType<unknown>>;
  return { ...query, queryKey };
}

export function useGetBookmarks<TData = BookmarkListResponse>(
  params?: GetBookmarksParams,
  options?: QueryOptions<BookmarkListResponse, TData>,
): UseQueryResult<TData, ErrorType<unknown>> & { queryKey: QueryKey } {
  const queryKey = options?.query?.queryKey ?? getGetBookmarksQueryKey(params);
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      fetchJson<BookmarkListResponse>(`/api/bookmarks${makeSearchParams(params)}`, {
        signal,
        ...options?.request,
      }),
    ...options?.query,
  }) as UseQueryResult<TData, ErrorType<unknown>>;
  return { ...query, queryKey };
}

export function useGetStats<TData = Stats>(
  options?: QueryOptions<Stats, TData>,
): UseQueryResult<TData, ErrorType<unknown>> & { queryKey: QueryKey } {
  const queryKey = options?.query?.queryKey ?? getGetStatsQueryKey();
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      fetchJson<Stats>("/api/stats", { signal, ...options?.request }),
    ...options?.query,
  }) as UseQueryResult<TData, ErrorType<unknown>>;
  return { ...query, queryKey };
}

export function useGetSyncStatus<TData = SyncStatus>(
  options?: QueryOptions<SyncStatus, TData>,
): UseQueryResult<TData, ErrorType<unknown>> & { queryKey: QueryKey } {
  const queryKey = options?.query?.queryKey ?? getSyncStatusQueryKey();
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      fetchJson<SyncStatus>("/api/sync/status", { signal, ...options?.request }),
    ...options?.query,
  }) as UseQueryResult<TData, ErrorType<unknown>>;
  return { ...query, queryKey };
}

export function useUpdateBookmark(
  options?: MutationOptions<Bookmark, { tweetId: string; data: BodyType<UpdateBookmarkBody> }>,
): UseMutationResult<
  Bookmark,
  ErrorType<ErrorResponse>,
  { tweetId: string; data: BodyType<UpdateBookmarkBody> }
> {
  return useMutation({
    mutationKey: ["updateBookmark"],
    mutationFn: ({ tweetId, data }) =>
      fetchJson<Bookmark>(
        `/api/bookmarks/${encodeURIComponent(tweetId)}`,
        jsonRequest(data, { method: "PATCH", ...options?.request }),
      ),
    ...options?.mutation,
  });
}
