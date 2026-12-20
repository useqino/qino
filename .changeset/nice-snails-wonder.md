---
"@qino/cms": patch
---

Changes `_meta.filePath` to join `contentFolder` and the file's path with `/` on every OS. On Windows it used `\` before.
