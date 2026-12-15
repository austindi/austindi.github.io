<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import { siteMeta, siteUrl } from "@/data/siteContent";

const route = useRoute();
const defaultTitle = "Dave Austin | Software Engineer for Reliable Systems";

// Every page declares its title and description with definePageMeta. This turns them into the tab title,
// search description, share-card text and canonical URL, so pages do not repeat that block themselves.
const pageTitle = computed(() => (route.meta.title as string | undefined) ?? defaultTitle);
const pageDescription = computed(() => (route.meta.description as string | undefined) ?? siteMeta.description);
const pageUrl = computed(() => `${siteUrl}${route.path === "/" ? "/" : route.path.replace(/\/$/, "")}`);

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogUrl: pageUrl,
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
});

useHead({
  htmlAttrs: { lang: "en" },
  link: [{ rel: "canonical", href: pageUrl }],
  script: [
    {
      id: "person-structured-data",
      type: "application/ld+json",
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Person",
            "@id": `${siteUrl}/#person`,
            name: siteMeta.fullName,
            url: siteUrl,
            email: `mailto:${siteMeta.email}`,
            jobTitle: "Software Engineer",
            address: {
              "@type": "PostalAddress",
              addressLocality: "Charleston",
              addressRegion: "SC",
              addressCountry: "US",
            },
            alumniOf: [
              {
                "@type": "CollegeOrUniversity",
                name: "University of Central Florida",
              },
              {
                "@type": "CollegeOrUniversity",
                name: "College of Charleston",
              },
            ],
            sameAs: [siteMeta.github, siteMeta.linkedin],
            knowsAbout: [
              "software engineering",
              "distributed systems",
              "data platforms",
              "workflow orchestration",
              "AI infrastructure",
              "scientific computing",
            ],
          },
          {
            "@type": "WebSite",
            "@id": `${siteUrl}/#website`,
            url: siteUrl,
            name: siteMeta.name,
            description: siteMeta.description,
            publisher: { "@id": `${siteUrl}/#person` },
          },
        ],
      }),
    },
  ],
});
</script>
