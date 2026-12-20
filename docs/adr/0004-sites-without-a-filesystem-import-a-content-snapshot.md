# Sites without a filesystem import a content snapshot

qino reads the content folder on every getter call, so it can't run where no filesystem holds that folder, such as a Cloudflare Worker, an edge runtime or a browser. A site that runs there sets `contentSnapshot` on `initQino` to a loader, `() => import("./_generated/content-snapshot.js")`. A second option, `cli.build.contentSnapshot: true`, makes `qino build` write that module: the raw text of every file the primitives read, the folder listings and the image manifest, each with a content hash as its version. `qino lint` fails when the loader is set without it, and warns the other way round. Once the loader is set, the runtime reads only the snapshot, in dev, when prerendering and on request. The CLI never calls the loader and always reads files. `qino build --watch` rewrites the snapshot while a dev server runs. Sites that set neither keep reading files, with no build step for content. Nothing in the design is specific to one runtime, and the snapshot path of `@qino/cms` imports no `node:` built-ins.

## Consequences

- A site that sets the option has a build step for content: it runs `qino build` before type checking, bundling and dev.
- The snapshot counts toward the site's bundle, and qino doesn't cap its size.
- Renderers that evaluate code, such as `next-mdx-remote`, still can't run where generating code from strings is forbidden. That is the site's choice of renderer, not something the snapshot changes.

## Considered Options

- **Detecting whether the runtime has a filesystem.** Rejected: with `nodejs_compat`, workerd provides a `node:fs` that doesn't hold the content, so detection would have to ask whether the content folder can be read. A mistyped `contentFolder` on Node would then serve stale snapshot data instead of failing.
- **A boolean `contentSnapshot: true` on `initQino`, with qino importing the file itself.** Rejected: bundlers only include modules that the site's code imports by a path they can resolve. Writing the snapshot into `node_modules/@qino/cms` would overwrite the copy that pnpm hard-links into every project, and a bundler plugin would tie qino to one bundler.
- **The loader's presence alone making `qino build` write the snapshot.** Rejected: a reader can't tell that the option which imports the file is also the one that creates it. Each line says what it does, and lint catches a loader whose file nothing writes.
- **A static import of the snapshot.** Rejected: the CLI loads the config to build, so the first `qino build` would need the file it is about to write.
- **Parsed entries, as Velite writes them.** Rejected: it freezes the schemas' output, loses values JSON can't hold, and gives entries a second code path. With raw files, parsing, validation, views and relations behave the same on both sources.
- **Fetching the snapshot at runtime** from static assets, KV or a URL. Rejected: every runtime would need its own binding.
