---
title: "qino on workerd"
tagline: "Every page here reads a content snapshot, in a runtime without a filesystem."
---

This site is built with TanStack Start and served by a Worker. It never reads a file: `qino build` copies the content folder into a module the Worker imports.
