import { ProductData } from '../../../../shared/types/api';
import type React from 'react';
export type TabType =
  | 'rules'
  | 'categories'
  | 'tags'
  | 'admins'
  | 'reviews'
  | 'launch-queue'
  | 'manage-listings';

export type TabProps = {
  setSuccess: (msg: string | null) => void;
  setError: (msg: string | null) => void;
};

export type CategoriesTabProps = TabProps & {
  onViewListings: (category: string) => void;
  onSettingsChange: () => void;
};

export type TagsTabProps = TabProps & {
  onViewListings: (tag: string) => void;
  onSettingsChange: () => void;
};

export type ReviewsTabProps = TabProps & {
  reviewProducts: ProductData[];
  loading: boolean;
  onRefresh: () => void;
  onApprove: (product: ProductData) => void;
  onReject: (product: ProductData) => void;
  onRequestChanges: (product: ProductData) => void;
  reportsCollapsed: Record<string, boolean>;
  setReportsCollapsed: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  requestsCollapsed: Record<string, boolean>;
  setRequestsCollapsed: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
};

export type LaunchQueueTabProps = TabProps & {
  products: ProductData[];
  loading: boolean;
  onRefresh: () => void;
  onReschedule: (product: ProductData, newDate: string) => void;
  onCancel: (product: ProductData) => void;
};

export type ManageListingsTabProps = TabProps & {
  products: ProductData[];
  loading: boolean;
  onRefresh: () => void;
  onDelete: (productId: string) => void;
  listingFilter: string;
  setListingFilter: (filter: string) => void;
  listingCategoryFilter: string;
  setListingCategoryFilter: (filter: string) => void;
  listingTagFilter: string;
  setListingTagFilter: (filter: string) => void;
  listingSort: 'newest' | 'upvotes';
  setListingSort: (sort: 'newest' | 'upvotes') => void;
  categories: string[];
  tags: string[];
};

export type AdminsTabProps = TabProps & {
  admins: string[];
  onAdd: (username: string) => void;
  onRemove: (username: string) => void;
  loading: boolean;
};
