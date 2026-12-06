@AGENTS.md

## Project notes
- Money is integer pesewas everywhere; format with `formatGHS` from `src/lib/utils.ts`.
- Demo data lives in `src/lib/demo-content.ts`; never present illustrations or demo data as real photos, reviews or business facts.
- Brand tokens are in `src/app/globals.css`; don't introduce colours outside the palette.
- Cache Components is on: wrap request-time data (cookies, searchParams, uncached DB reads) in `<Suspense>`.
