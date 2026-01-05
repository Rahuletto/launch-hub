export type CategoryDisplayResult = {
  isKnown: boolean;

  displayName: string;

  tooltip?: string;

  filterValue: string;
};

export const getCategoryDisplay = (
  genre: string | undefined | null,
  officialCategories: string[]
): CategoryDisplayResult | null => {
  if (!genre) return null;

  const isKnown = officialCategories.some((c) => c.toLowerCase() === genre.toLowerCase());

  if (isKnown) {
    return {
      isKnown: true,
      displayName: genre,
      filterValue: genre,
    };
  }

  return {
    isKnown: false,
    displayName: `Others (${genre})`,
    tooltip: `Others (${genre})`,
    filterValue: 'Others',
  };
};

export const isKnownCategory = (
  genre: string | undefined | null,
  officialCategories: string[]
): boolean => {
  if (!genre) return false;
  return officialCategories.some((c) => c.toLowerCase() === genre.toLowerCase());
};

/**
 * Checks if a category is the protected "General" category.
 * General is a special category that cannot be deleted from suggestions.
 */
export const isGeneralCategory = (category: string): boolean => {
  return category.toLowerCase() === 'general';
};
