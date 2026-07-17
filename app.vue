<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import { siteMeta, siteUrl } from "@/data/siteContent";

useHead({
  htmlAttrs: { lang: "en" },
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
