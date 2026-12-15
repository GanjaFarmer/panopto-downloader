// provider profile: panopto-v1
// Contract: docs/reference/media-provider-profile-contract.md
// Panopto (*.hosted.panopto.com, *.cloud.panopto.eu, self-hosted /Panopto/ installs, LMS embeds).
// References come from /Panopto/Pages/Viewer.aspx?id=<deliveryId> and Embed.aspx?id=<deliveryId>.
// resolve() posts to /Panopto/Pages/Viewer/DeliveryInfo.aspx (the viewer's own call) with the
// viewer's cookies, so public sessions and sessions the viewer can watch both resolve. The podcast
// render (all streams composed into one MP4) comes first, then each stream's MP4 (camera/screen),
// then the primary stream's HLS. Panopto has no DRM; HLS inspection still refuses licence formats.
(function () {
  const root = typeof globalThis !== "undefined" ? globalThis : self;
  const R = root.SerpProviderRuntime;
  if (!R) return;

  const GUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
  const PAGE = new RegExp(`^https?:\\/\\/([^/]+)\\/Panopto\\/Pages\\/(Viewer|Embed)\\.aspx\\?(?:[^#]*&)?id=(${GUID})(?:[&#]|$)`, "i");
  const TAGS = { DV: "Camera", OBJECT: "Screen", SCREEN: "Screen", AUDIO: "Audio" };

  R.register({
    id: "panopto-v1",
    provider: "panopto",
    version: 1,
    expandHlsVariants: true,
    detect({ urls, pageUrl }) {
      const refs = [];
      for (const url of urls) {
        const match = url.match(PAGE);
        if (!match) continue;
        const mediaId = match[3].toLowerCase();
        if (refs.some((ref) => ref.mediaId === mediaId)) continue;
        refs.push({ mediaId, embedUrl: url, pageUrl, data: { host: match[1].toLowerCase(), embed: /^embed$/i.test(match[2]) } });
      }
      return refs;
    },
    async resolve(ref, helpers) {
      const host = ref.data && ref.data.host;
      if (!host) throw helpers.providerError(helpers.REASONS.malformed, "Panopto reference has no host");
      const form = new URLSearchParams({
        deliveryId: ref.mediaId,
        invocationId: "",
        isLiveNotes: "false",
        refreshAuthCookie: "true",
        isActiveBroadcast: "false",
        isEditing: "false",
        isKollectiveAgentInstalled: "false",
        isEmbed: ref.data.embed ? "true" : "false",
        responseType: "json",
      }).toString();
      const info = await helpers.fetchJson(`https://${host}/Panopto/Pages/Viewer/DeliveryInfo.aspx`, {
        method: "POST",
        body: form,
        credentials: "include",
        headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
      });
      if (info && info.ErrorCode) {
        const message = String(info.ErrorMessage || "");
        const reason = /not\s*found|deleted|does not exist/i.test(message) ? helpers.REASONS.notFound : helpers.REASONS.login;
        throw helpers.providerError(reason, `Panopto DeliveryInfo error ${info.ErrorCode}`);
      }
      const delivery = info && info.Delivery;
      if (!delivery) throw helpers.providerError(helpers.REASONS.malformed, "Panopto DeliveryInfo has no Delivery");
      if (delivery.IsBroadcast && !delivery.IsPurgedEncode && !(delivery.PodcastStreams || []).length) {
        throw helpers.providerError(helpers.REASONS.live, "Panopto live broadcast");
      }
      const title = String(delivery.SessionName || "");
      const durationSec = Number(delivery.Duration) || null;
      const assets = [];
      for (const podcast of delivery.PodcastStreams || []) {
        if (!podcast || !/^https:/i.test(String(podcast.StreamUrl || ""))) continue;
        assets.push({ url: podcast.StreamUrl, delivery: "progressive", quality: "Podcast (all streams)", title, durationSec, mediaId: ref.mediaId });
      }
      const streams = (delivery.Streams || []).filter((stream) => stream && (stream.StreamUrl || stream.StreamHttpUrl));
      streams.forEach((stream, index) => {
        const label = `Stream ${index + 1}${TAGS[String(stream.Tag || "").toUpperCase()] ? ` (${TAGS[String(stream.Tag).toUpperCase()]})` : ""}`;
        if (/^https:/i.test(String(stream.StreamHttpUrl || "")) && streams.length > 1) {
          assets.push({ url: stream.StreamHttpUrl, delivery: "progressive", quality: label, title: `${title} - ${label}`, durationSec, mediaId: ref.mediaId });
        }
      });
      const primary = streams.find((stream) => /\.m3u8(?:[?#]|$)/i.test(String(stream.StreamUrl || "")));
      if (primary) assets.push({ url: primary.StreamUrl, delivery: "hls", title, durationSec, mediaId: ref.mediaId });
      if (!assets.length && streams[0] && /^https:/i.test(String(streams[0].StreamHttpUrl || ""))) {
        assets.push({ url: streams[0].StreamHttpUrl, delivery: "progressive", title, durationSec, mediaId: ref.mediaId });
      }
      return assets;
    },
  });
})();
