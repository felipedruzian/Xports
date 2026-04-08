import { useQueryClient } from "@tanstack/react-query";
import { 
  useUpdateBookmark, 
  useDeleteBookmark,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  useCategorizeBookmarks,
  getGetBookmarksQueryKey,
  getGetCategoriesQueryKey,
  getGetProfilesQueryKey,
  getGetStatsQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useActiveProfile } from "@/hooks/use-active-profile";

export function useBookmarkActions() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { activeProfileId } = useActiveProfile();

  const invalidateBookmarks = () => {
    queryClient.invalidateQueries({ queryKey: getGetBookmarksQueryKey(activeProfileId) });
    queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey(activeProfileId) });
    queryClient.invalidateQueries({ queryKey: getGetProfilesQueryKey() });
  };

  const invalidateCategories = () => {
    queryClient.invalidateQueries({ queryKey: getGetCategoriesQueryKey(activeProfileId) });
    queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey(activeProfileId) });
  };

  const updateBookmark = useUpdateBookmark({
    mutation: {
      onSuccess: () => {
        toast({ title: "Bookmark updated", description: "Changes saved successfully." });
        invalidateBookmarks();
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to update bookmark.", variant: "destructive" });
      }
    }
  });

  const deleteBookmark = useDeleteBookmark({
    mutation: {
      onSuccess: () => {
        toast({ title: "Bookmark deleted" });
        invalidateBookmarks();
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to delete bookmark.", variant: "destructive" });
      }
    }
  });

  const createCategory = useCreateCategory({
    mutation: {
      onSuccess: () => {
        toast({ title: "Category created" });
        invalidateCategories();
      }
    }
  });

  const updateCategory = useUpdateCategory({
    mutation: {
      onSuccess: () => {
        toast({ title: "Category updated" });
        invalidateCategories();
        invalidateBookmarks();
      }
    }
  });

  const deleteCategory = useDeleteCategory({
    mutation: {
      onSuccess: () => {
        toast({ title: "Category deleted" });
        invalidateCategories();
        invalidateBookmarks();
      }
    }
  });

  const categorizeBookmarks = useCategorizeBookmarks({
    mutation: {
      onSuccess: (data) => {
        toast({ 
          title: "Auto-categorization complete", 
          description: `Successfully categorized ${data.updated} bookmarks.` 
        });
        invalidateBookmarks();
        invalidateCategories();
      },
      onError: () => {
        toast({ title: "Categorization failed", variant: "destructive" });
      }
    }
  });

  return {
    updateBookmark,
    deleteBookmark,
    createCategory,
    updateCategory,
    deleteCategory,
    categorizeBookmarks
  };
}
