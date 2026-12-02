export interface CmsBanner {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  imageUrl: string;
  targetUrl: string;
  active: boolean;
}

export interface CmsPage {
  slug: string;
  title: string;
  content: string;
  lastUpdated: string;
  published: boolean;
}

export interface CmsData {
  banners: CmsBanner[];
  pages: CmsPage[];
  seoTitle: string;
  seoDescription: string;
  updatedAt?: string;
}

export const DEFAULT_CMS_DATA: CmsData = {
  banners: [],
  pages: [
    {
      slug: "about",
      title: "About Our Marketplace",
      content:
        "Welcome to our multi-vendor marketplace. Independent sellers across Sri Lanka list verified electronics, accessories, and everyday products under secure escrow protection.",
      lastUpdated: new Date().toISOString().slice(0, 10),
      published: true,
    },
    {
      slug: "terms",
      title: "Terms of Service",
      content:
        "All orders placed on the platform are fulfilled by verified sellers. Payments are held in escrow and released to sellers upon confirmed delivery.",
      lastUpdated: new Date().toISOString().slice(0, 10),
      published: true,
    },
    {
      slug: "privacy",
      title: "Privacy Policy",
      content:
        "We collect only the information required to process orders, coordinate courier delivery, and verify merchant accounts. We never sell customer data to third parties.",
      lastUpdated: new Date().toISOString().slice(0, 10),
      published: true,
    },
    {
      slug: "return-policy",
      title: "Return & Refund Policy",
      content:
        "Customers may report damaged, incorrect, or undelivered items from the Your Orders page within 7 days of delivery for dispute mediation and refund review.",
      lastUpdated: new Date().toISOString().slice(0, 10),
      published: true,
    },
    {
      slug: "faq",
      title: "Frequently Asked Questions",
      content:
        "Q: How do I track my order?\nA: Visit Your Orders after signing in to view live courier tracking.\n\nQ: How can I sell on the marketplace?\nA: Click Open a Store / Sell on Marketplace and submit your store application.",
      lastUpdated: new Date().toISOString().slice(0, 10),
      published: true,
    },
  ],
  seoTitle: "Multi-Vendor Marketplace — Electronics & Independent Stores",
  seoDescription:
    "Shop verified products from independent sellers across Sri Lanka with secure escrow checkout and tracked courier delivery.",
};
