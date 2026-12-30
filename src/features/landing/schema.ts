import { PUBLIC_PAGES, type PublicPage } from "./seo";
import { site, SOCIAL } from "./site";

const ORG_ID = `${site.url}/#organization`;
const PERSON_ID = `${site.url}/#piotr`;
const profiles = () => SOCIAL.map((network) => network.href as string).filter(Boolean);

/** Brand with a logo: Google takes the logo for results and the knowledge panel from here. */
export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: "Angielski z Piotrem",
    url: site.url,
    logo: { "@type": "ImageObject", url: `${site.url}/icons/icon-512.png`, width: 512, height: 512 },
    founder: { "@id": PERSON_ID },
    ...(profiles().length ? { sameAs: profiles() } : {}),
  };
}

export function personSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": PERSON_ID,
    name: site.teacherName,
    jobTitle: "Nauczyciel języka angielskiego",
    url: site.url,
    image: `${site.url}/images/piotr-romanczuk.jpg`,
    sameAs: [site.homepage, ...profiles()],
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Angielski z Piotrem",
    url: site.url,
    inLanguage: "pl",
    publisher: { "@id": ORG_ID },
  };
}

/** Home → page, for the breadcrumbs report in Search Console. */
export function breadcrumbSchema(page: PublicPage) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [PUBLIC_PAGES.home, page].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.crumb,
      item: item.path === "/" ? site.url : `${site.url}${item.path}`,
    })),
  };
}
