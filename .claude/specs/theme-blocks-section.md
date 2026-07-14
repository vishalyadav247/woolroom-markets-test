Background & Problem

Our current theme gives merchants a fixed set of pre-built sections. Each section has a defined layout and a limited list of blocks that can go inside it. This works for standard pages but becomes a bottleneck when the team wants to build something bespoke — a promotional landing page, a campaign section, or anything that doesn't fit the existing templates.

Every time we need a layout that doesn't match what exists, it requires a developer to build a new custom section. This is slow, expensive, and creates a growing library of one-off sections that are hard to maintain.

What We Want to Build

A new section — name "Theme Blocks Section" Section — that works like a blank canvas. Merchants can:

1.	Add a grid container and configure how many columns it has
2.	Add individual cells (Grid Items) into that grid
3.	Drop any content block they need inside each cell — text, images, buttons, etc.
4.	Reorder and rearrange everything directly in the theme editor

This replaces the current approach of building a new section every time a new layout is needed. Instead, the content team assembles what they need from a set of reusable building blocks.

Blocks to Build

The following blocks need to be created. Where a similar block already exists in the theme, the developer should assess whether it can be adapted and made reusable, or whether a clean build is more practical.

Block	What it does	

Grid	Layout container. Controls number of columns, gap between cells, and how items stack on mobile.	
Grid Item	A single cell within the grid. Controls column span, background colour, padding, and border radius. All content blocks live inside this.	
Text	Single line or short copy. Configurable heading level, size, colour, and alignment.	
Rich Text	Full rich text editor — paragraphs, bold, italic, lists, links.	
Image	Responsive image with optional link. Supports aspect ratio and focal point settings.	
Button	CTA button. Primary, secondary, and outline styles. Configurable label, URL, and size.	
Divider	Horizontal rule or invisible spacer. Configurable height, colour, and style.	
Product Card	Displays a single product — image, title, price, and optional add-to-cart. Uses existing product card snippet if available.	
Countdown Timer	Counts down to a set date and time. Can hide itself or show a message when it expires.	
Tag / Pill	A small decorative label. Useful for promotional badges, category tags, sale callouts.	
Scroll To Section	An anchor target that lets buttons or links elsewhere on the page jump to this point.	
Timed Visibility	A wrapper block that shows or hides its contents between two scheduled datetimes. Useful for flash sales or seasonal content.	
Icon	A single icon from the theme's icon set, with configurable size and colour.	
Video	Embedded video from YouTube, Vimeo, or Shopify-hosted. Aspect ratio and autoplay controls.	

Grid & layout
1.	The grid should support 1–6 columns on desktop
2.	On mobile, columns should stack — default to a single column unless the merchant has set a mobile column count
3.	Each Grid Item should be able to span multiple columns
4.	Grid Items should support a hide on mobile and hide on desktop toggle

Content blocks
1.	All content blocks must work inside a Grid Item
2.	Merchants should be able to add, remove, and reorder blocks inside a Grid Item freely
3.	Blocks should not be tied to any specific section — they should be reusable across the whole theme

Countdown & visibility
1.	The countdown block should allow a target date, timezone, and a choice of what happens on expiry (hide the block, or show a fallback message)
2.	The timed visibility wrapper should have a show from and hide after datetime — both optional
3.	In the theme editor, timed content should always be visible so merchants can edit it regardless of the schedule

Mobile
1.	All blocks must be tested and functional at 375px, 768px, and 1280px viewports
2.	No block should cause horizontal scrolling at any breakpoint
3.	Images must use responsive srcset — no fixed-width image output

Out of Scope

The following are not part of this build and should not be factored into estimates:

1.	Animation or transition effects beyond basic CSS hover states
2.	A/B testing or personalisation logic
3.	App block integration (can be added later by enabling it in the schema)
4.	Custom icon uploads — icon block uses the existing theme icon set only
5.	Recurring schedules on the timed visibility block — fixed datetimes only
