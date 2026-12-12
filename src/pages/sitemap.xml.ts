import { routes } from "../routes";
import type { APIRoute } from "astro";
export const GET: APIRoute = ({ site }) =>
  new Response(
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      routes
        .map(
          ({ params }) =>
            "<url><loc>" +
            new URL(
              import.meta.env.BASE_URL + (params.slug ? params.slug + "/" : ""),
              site,
            ) +
            "</loc></url>",
        )
        .join("") +
      "</urlset>",
    { headers: { "Content-Type": "application/xml" } },
  );
