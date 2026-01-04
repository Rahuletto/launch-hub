/**
 * Shared category display utilities.
 * Use these functions to ensure consistent category display across all components.
 */

export type CategoryDisplayResult = {
  /** Whether this is an official/known category */
  isKnown: boolean;
  /** The display name to show to users - always uses "Others (XYZ)" format for unknown categories */
  displayName: string;
  /** Optional tooltip text */
  tooltip?: string;
  /** The filter value to use for navigation (either category name or 'Others') */
  filterValue: string;
};

/**
 * Get consistent category display information.
 * Unknown categories are displayed as "Others (CategoryName)".
 *
 * @param genre - The product's genre/category
 * @param officialCategories - List of official category names
 * @returns CategoryDisplayResult or null if genre is falsy
 */
export const getCategoryDisplay = (
  genre: string | undefined | null,
  officialCategories: string[]
): CategoryDisplayResult | null => {
  if (!genre) return null;

  const isKnown = officialCategories.some(
    (c) => c.toLowerCase() === genre.toLowerCase()
  );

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

/**
 * Check if a genre is a known/official category.
 */
export const isKnownCategory = (
  genre: string | undefined | null,
  officialCategories: string[]
): boolean => {
  if (!genre) return false;
  return officialCategories.some(
    (c) => c.toLowerCase() === genre.toLowerCase()
  );
};
