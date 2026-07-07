export type NavigationLocation = "header" | "footer" | "mobile";
export type NavigationLinkType = "dropdown" | "collection" | "category" | "product" | "page" | "custom";

export type NavigationItem = {
  _id: string;
  label: string;
  location: NavigationLocation;
  linkType: NavigationLinkType;
  linkValue: string;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  opensInNewTab: boolean;
  createdAt: string;
  updatedAt: string;
};

export type NavigationListResponse = {
  navigationItems: NavigationItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type NavigationDetailResponse = {
  navigationItem: NavigationItem;
};
