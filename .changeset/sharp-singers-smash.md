---
"@qino/cms": minor
---

Adds `contentSnapshot` to `initQino`, for sites that run where no filesystem holds the content folder, such as a Cloudflare Worker. Set it to a loader that imports the content snapshot, and set `cli.build.contentSnapshot` so `qino build` writes that module, with the text of every file the collections, trees and items read:

```ts
export default initQino({
  contentFolder: "src/content",
  mediaFolder: "public",
  contentSnapshot: () => import("./_generated/content-snapshot.js"),
  cli: { build: { contentSnapshot: true } },
});
```

`qino lint` and `qino build` fail when the loader is set without `cli.build.contentSnapshot`, and warn the other way round. With both set, getters read only the snapshot, never files, and the CLI keeps reading files. Image fields read the image manifest from the snapshot, without `sharp` or the media folder. `@qino/cms` exports the loader's type, `ContentSnapshotLoader`.

See [Without a filesystem](https://www.qino.works/docs/guide/without-a-filesystem) for the setup, dev and Markdown rendering.
