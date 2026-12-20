# qino

qino is a flat-file Markdown CMS. It reads a content folder and hands typed entries to a consumer website, which owns rendering and routing.

## Site

**Site URL**:
The origin the consumer's website is served at in production. qino builds every absolute link on it, and the cloud UI shows it as the site's address.
_Avoid_: Base URL, domain, origin (alone), `metadataBase`

**Content snapshot**:
The copy of the content folder's files that `qino build` writes, for a site to read where there's no filesystem.
_Avoid_: Content bundle, content cache, manifest, generated content, content source

## Agent-ready content

**Entry page**:
The page of the consumer's website that displays one entry. qino doesn't render or route it.
_Avoid_: Entry URL, post page, route

**Index page**:
The page of the consumer's website that lists a collection's or a tree's entries. Items have none.
_Avoid_: Listing page, archive

**Page path**:
A page's path on the site, such as `/about`. An entry page's path holds `{slug}` where each entry's slug goes, such as `/blog/{slug}`.
_Avoid_: Address, page address, link pattern, route, `linkEntryAs`

**Page Markdown**:
The standalone Markdown document of an entry page or an index page, served to agents in place of the page.
_Avoid_: Agent Markdown, LLM Markdown, Markdown view, raw, markdown (the entry's body field), an entry page's page Markdown (an entry page's Markdown)

**Frontmatter block**:
The YAML block that page Markdown opens with: the page's title, description and canonical URL. qino writes it; the entry's own frontmatter never reaches agents.
_Avoid_: Agent frontmatter, metadata block, frontmatter (the entry's own)

**Markdown URL**:
The URL of a page's Markdown: the page's URL, without a trailing `/`, with `.md` appended, or `/index.md` for the homepage.
_Avoid_: Twin, .md route, raw URL

**llms.txt template**:
The hand-written Markdown that `llms.txt` is built from. qino inserts its link sections into it.
_Avoid_: Preamble, header, intro

**Section llms.txt**:
An `llms.txt` at an index page's path that lists only that collection's or tree's pages.
_Avoid_: Nested llms.txt, sub-llms.txt

## Media

**Image manifest**:
The record `qino build` keeps of each image an image field references: its size, dimensions and blur placeholder. A deployed server reads it in place of image files it doesn't have.
_Avoid_: Lock file, image cache, image metadata

## Markdown

**Custom id**:
The id a heading's Markdown gives it with `{#id}`, in place of the one slugged from its text.
_Avoid_: Anchor id (the slugged one), explicit id
