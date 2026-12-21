import { createServerFn } from "@tanstack/react-start";

import { testimonialCollection } from "../../qino/testimonials";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";

export const getTestimonials = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(async () => {
    const testimonials = await testimonialCollection.getEntries();

    return testimonials.map(({ name, title, company, quote, image, url }) => ({
      name,
      title,
      company,
      quote,
      image,
      url,
    }));
  });
