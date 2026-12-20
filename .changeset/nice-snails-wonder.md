---
"@qino/cms": minor
---

Changes the paths qino builds from `contentFolder` to use `/` on every OS, `\` in `contentFolder` included. On Windows, `_meta.filePath`, `filePath` on `getTree`'s nodes, and the paths in error messages used `\` before. Code that compares them with Windows paths should compare with `/` instead.
