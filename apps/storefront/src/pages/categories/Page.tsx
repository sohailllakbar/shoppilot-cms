import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Link, useLoaderData } from "react-router-dom";
import { PhotoLinks } from "@shoppilot/shared/react";
import { EmptyNote } from "../../components/EmptyNote";
import { PageBanner } from "../../components/PageBanner";
import { renderRouterLink } from "../../components/renderRouterLink";
import type { CategoriesLoaderData } from "./loader";

export default function CategoriesPage() {
  useDocumentMeta({ title: "Categories" });
  const { categories } = useLoaderData() as CategoriesLoaderData;

  return (
    <>
      <PageBanner title="Shop by category" current="Categories" />

      {categories.length ? (
        <div className="category-page">
          <PhotoLinks
            items={categories.map((category) => ({ id: category._id, name: category.name, image: category.featuredImage, href: `/categories/${category.slug}` }))}
            look={{ cardStyle: "boutique", desktopColumns: "4", aspectRatio: "3/4", borderRadius: "small", sectionWidth: "wide" }}
            buttonText=""
            renderLink={renderRouterLink}
          />
        </div>
      ) : (
        <EmptyNote icon="search" title="No categories yet" text="You can still look at everything we have.">
          <Link to="/products" className="btn btn-primary">See all products</Link>
        </EmptyNote>
      )}
    </>
  );
}
