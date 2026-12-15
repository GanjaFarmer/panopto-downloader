// site-adapter.js
// Generated media-provider site adapter for Panopto.
// Profiles: panopto-v1. Contract: docs/reference/media-provider-profile-contract.md
(function () {
  const Runtime = globalThis.SerpProviderRuntime;
  if (!Runtime) return;
  const SiteAdapter = Runtime.createSiteAdapter({ profiles: ["panopto-v1"] });
  try {
    globalThis.SerpSiteAdapter = SiteAdapter;
  } catch {}
})();
