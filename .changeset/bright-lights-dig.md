---
"@qino/cms": minor
---

Adds `qino build --watch`, which builds, then builds again whenever the content folder changes, so the files `qino build` writes stay current while a dev server runs. A failed build prints its error and waits for the next change. A change under `qino/` needs a restart.
