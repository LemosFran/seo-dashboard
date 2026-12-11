const UA = "Mozilla/5.0 (compatible; AurumStudioAuditBot/2.0; +https://aurumstudio.com/bot)";
const BOT_BLOCK_STATUSES = [401, 403, 406, 429, 999];
const FETCH_TIMEOUT_MS = 7000;
const MAX_HTML_BYTES = 250000;
const MAX_PAGES = 5;

async function fetchText(url, ms = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,application/xml,text/plain,*/*;q=0.8" },
    });
    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      text: text.slice(0, MAX_HTML_BYTES),
      url: response.url || url,
      headers: Object.fromEntries(response.headers.entries()),
      contentType: response.headers.get("content-type") || "",
    };
  } finally {
    clearTimeout(timer);
  }
}

function safePublicUrl(value) {
  let parsed;
  try { parsed = new URL(value); } catch { return null; }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const isPrivateIp = /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.|::1$|fc|fd|fe80)/i.test(host);
  if (!["http:", "https:"].includes(parsed.protocol) || isPrivateIp || host === "localhost" || host.endsWith(".local")) return null;
  return parsed;
}

function decodeEntities(value = "") {
  return value
    .replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}

function cleanText(markup = "") {
  return decodeEntities(markup.replace(/<!--[\s\S]*?-->/g, " ").replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/[\t\r\n ]+/g, " ").trim();
}

function estimateKeywordTerms(text) {
  const stopWords = new Set("para como este esta estos estas desde sobre entre donde cuando antes después porque hacia hasta todo toda todos todas hay sin con por una uno unos unas del las los que cual quien quienes esto eso muy más menos cada puede pueden nuestro nuestra nuestros nuestras ser hacer tener sus web sido fuera eran fueron están".toLowerCase().split(/\s+/));
  const words = text.toLocaleLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || [];
  const total = words.length || 1;
  const counts = new Map();
  words.forEach(word => { if (!stopWords.has(word)) counts.set(word, (counts.get(word) || 0) + 1); });
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
    .map(([term, count]) => ({ term, count, approximateDensityPercent: Math.round((count / total) * 1000) / 10 }));
}

function attr(tag, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = tag.match(new RegExp(`\\b${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return match ? decodeEntities(match[1] ?? match[2] ?? match[3] ?? "").trim() : "";
}

function tagByName(html, name) {
  return (html.match(new RegExp(`<${name}\\b[^>]*>`, "i")) || [""])[0];
}

function metaContent(html, name) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const tag = tags.find(item => attr(item, "name").toLowerCase() === name.toLowerCase());
  return tag ? attr(tag, "content") : "";
}

function stripUrl(value, base) {
  try { return new URL(value, base); } catch { return null; }
}

function extractPage(url, response) {
  const html = response.text || "";
  const title = cleanText((html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i) || [])[1] || "");
  const description = metaContent(html, "description");
  const canonicalTag = (html.match(/<link\b[^>]*>/gi) || []).find(tag => attr(tag, "rel").toLowerCase().split(/\s+/).includes("canonical"));
  const headings = [];
  for (const match of html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi)) {
    const text = cleanText(match[2]);
    if (text) headings.push({ level: Number(match[1]), text: text.slice(0, 240) });
  }
  const imageTags = html.match(/<img\b[^>]*>/gi) || [];
  const images = { total: imageTags.length, missingAlt: 0, emptyAlt: 0, descriptiveAlt: 0 };
  for (const tag of imageTags) {
    if (!/\balt\s*=/i.test(tag)) images.missingAlt++;
    else if (!attr(tag, "alt")) images.emptyAlt++;
    else images.descriptiveAlt++;
  }
  const parsed = new URL(url);
  const links = [];
  for (const match of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a\s*>/gi)) {
    const tag = match[0].slice(0, match[0].indexOf(">") + 1);
    const href = attr(tag, "href");
    const linkUrl = stripUrl(href, url);
    if (!linkUrl || !["http:", "https:"].includes(linkUrl.protocol)) continue;
    links.push({ url: linkUrl.href.split("#")[0], text: cleanText(match[1]).slice(0, 100), internal: linkUrl.hostname === parsed.hostname });
  }
  const scripts = (html.match(/<script\b[^>]*>/gi) || []).map(tag => attr(tag, "src")).filter(Boolean);
  const scriptDomains = [...new Set(scripts.map(src => stripUrl(src, url)?.hostname).filter(Boolean))];
  const headMarkup = (html.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i) || [])[1] || "";
  const headResources = (headMarkup.match(/<(?:link|script)\b[^>]*>/gi) || []).map(tag => ({
    rel: attr(tag, "rel").toLowerCase(),
    src: attr(tag, "src") || attr(tag, "href"),
    isScript: /^<script\b/i.test(tag),
  }));
  const textForWords = cleanText(html.replace(/<(nav|header|footer)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " "));
  const words = textForWords ? textForWords.split(/\s+/).filter(Boolean).length : 0;
  const keywordTerms = estimateKeywordTerms(textForWords);
  const jsonLdBlocks = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m => {
    try {
      const parsedJson = JSON.parse(m[1]);
      const values = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
      return values.flatMap(item => Array.isArray(item?.["@graph"]) ? item["@graph"] : [item]).map(item => item?.["@type"]).flat().filter(Boolean);
    } catch { return []; }
  }).flat();
  const frameworkSignals = [];
  if (/wp-content|wp-includes/i.test(html)) frameworkSignals.push("WordPress assets referenced");
  if (/cdn\.shopify\.com/i.test(html)) frameworkSignals.push("Shopify assets referenced");
  if (/__NEXT_DATA__|_next\/static/i.test(html)) frameworkSignals.push("Next.js markers");
  if (/__NUXT__|_nuxt\//i.test(html)) frameworkSignals.push("Nuxt markers");
  if (/jquery(?:\.min)?\.js/i.test(html)) frameworkSignals.push("jQuery reference");
  if (/bootstrap(?:\.min)?\.(?:css|js)/i.test(html)) frameworkSignals.push("Bootstrap reference");
  const scriptsText = scripts.join(" ").toLowerCase();
  const serviceSignals = {
    tagManagers: (scriptsText.match(/googletagmanager|gtm\.js/g) || []).length,
    consent: /onetrust|cookiebot|usercentrics|didomi|consentmanager/i.test(html),
    recaptcha: /recaptcha/i.test(html),
    chat: /intercom|drift|crisp|tawk|zendesk|livechat/i.test(html),
    accessibilityWidget: /accessibe|userway|equalweb|audioeye/i.test(html),
  };
  const ctaText = links.map(l => l.text).concat([...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button\s*>/gi)].map(m => cleanText(m[1])))
    .filter(text => /contact|presupuesto|cotiz|compr|contrat|reserv|solicit|quote|book|buy|sign up/i.test(text));
  const hasViewport = !!metaContent(html, "viewport");
  const hasCanonical = !!canonicalTag && !!attr(canonicalTag, "href");
  const hasSchema = jsonLdBlocks.length > 0 || /itemtype\s*=\s*["']https?:\/\/schema\.org/i.test(html);
  const hasH1 = headings.some(h => h.level === 1);
  const h1Count = headings.filter(h => h.level === 1).length;
  const robots = metaContent(html, "robots");
  const noindex = /noindex/i.test(robots);
  const meta = {
    title,
    titleLength: title.length,
    description,
    descriptionLength: description.length,
    canonical: canonicalTag ? attr(canonicalTag, "href") || "" : "",
    canonicalPresent: hasCanonical,
    robots: robots || "not set in HTML",
    noindex,
    hasViewport,
    hasSchema,
    schemaTypes: [...new Set(jsonLdBlocks)],
    h1Count,
    headingCount: headings.length,
  };
  return {
    url,
    finalUrl: response.url || url,
    status: response.status,
    htmlBytesApprox: Buffer.byteLength(html, "utf8"),
    title: meta.title,
    titleLength: meta.titleLength,
    description: meta.description,
    descriptionLength: meta.descriptionLength,
    canonical: meta.canonical,
    canonicalPresent: meta.canonicalPresent,
    metaRobots: meta.robots,
    noindex: meta.noindex,
    hasViewport,
    hasSchema,
    schemaTypes: meta.schemaTypes,
    headings,
    h1Count,
    wordCountEstimate: words,
    keywordTerms,
    imageCount: images.total,
    imagesWithoutAlt: images.missingAlt,
    imagesWithEmptyAlt: images.emptyAlt,
    imagesWithTextAlt: images.descriptiveAlt,
    internalLinkCount: links.filter(x => x.internal).length,
    externalLinkCount: links.filter(x => !x.internal).length,
    internalLinks: links.filter(x => x.internal),
    scriptCount: scripts.length,
    scriptDomains,
    resourceCounts: {
      preload: headResources.filter(r => r.rel === "preload").length,
      stylesheets: headResources.filter(r => r.rel === "stylesheet").length,
      headScripts: headResources.filter(r => r.isScript && r.src).length,
      modernImageRefs: (html.match(/\.(?:webp|avif)(?:[?#"'\s])/gi) || []).length,
      legacyImageRefs: (html.match(/\.(?:jpe?g|png)(?:[?#"'\s])/gi) || []).length,
    },
    frameworkSignals,
    serviceSignals,
    ctaCount: ctaText.length,
    ctaExamples: [...new Set(ctaText)].slice(0, 8),
    formCount: (html.match(/<form\b/gi) || []).length,
    cacheControl: response.headers?.["cache-control"] || "not observed for HTML response",
    contentType: response.contentType,
    textExcerpt: textForWords.slice(0, 5200),
  };
}

function normalizeSitemapUrl(raw, origin) {
  const candidate = stripUrl(raw, origin);
  return candidate && candidate.hostname === new URL(origin).hostname && ["http:", "https:"].includes(candidate.protocol) ? candidate.href : null;
}

function sitemapLocations(xml, origin) {
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(m => normalizeSitemapUrl(decodeEntities(m[1]), origin)).filter(Boolean);
}

function robotDisallowsPath(robotsText, pathname) {
  let applies = false;
  const rules = [];
  for (const raw of robotsText.split(/\r?\n/)) {
    const line = raw.split("#")[0].trim();
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const name = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (name === "user-agent") {
      if (applies && rules.length) break;
      applies = value === "*" || /aurumstudioauditbot/i.test(value);
    } else if (applies && name === "disallow" && value) rules.push(value);
  }
  return rules.some(rule => pathname.startsWith(rule.replace(/\*.*$/, "")));
}

function chooseInternalPages(origin, primary, homeHtml, sitemapUrls) {
  const homeUrl = `${origin}/`;
  const found = [];
  for (const match of homeHtml.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a\s*>/gi)) {
    const tag = match[0].slice(0, match[0].indexOf(">") + 1);
    const link = stripUrl(attr(tag, "href"), homeUrl);
    if (!link || link.hostname !== new URL(origin).hostname || !/^https?:$/.test(link.protocol)) continue;
    const text = cleanText(match[1]).toLowerCase();
    const path = link.pathname.toLowerCase();
    if (/\.(?:pdf|jpg|jpeg|png|webp|svg|zip)$/i.test(path) || /logout|login|cart|checkout|account|privacy|cookie/.test(path)) continue;
    const intent = /service|product|solution|pricing|price|insurance|seguro|product|shop|about|contact|salud|vida|hogar|coche|car|home/.test(`${text} ${path}`) ? 2 : 0;
    found.push({ url: link.href.split("#")[0], intent });
  }
  for (const value of sitemapUrls) {
    const link = stripUrl(value, origin);
    if (!link || link.pathname === "/") continue;
    const path = link.pathname.toLowerCase();
    const intent = /service|product|pricing|price|insurance|seguro|salud|vida|hogar|coche|car|home|solution/.test(path) ? 1 : 0;
    found.push({ url: link.href, intent });
  }
  const unique = [...new Map(found.map(item => [item.url, item])).values()]
    .filter(item => item.url !== primary && item.url !== homeUrl)
    .sort((a, b) => b.intent - a.intent || a.url.length - b.url.length);
  const pages = [primary];
  if (primary !== homeUrl) pages.push(homeUrl);
  for (const item of unique) {
    if (pages.length >= MAX_PAGES) break;
    if (!pages.includes(item.url)) pages.push(item.url);
  }
  return pages.slice(0, MAX_PAGES);
}

function scoreAudit(pages, robots, sitemap, rootUrl) {
  const primary = pages.find(page => page.url === rootUrl) || pages[0];
  const pageCount = Math.max(pages.length, 1);
  const avg = key => pages.reduce((sum, page) => sum + (page[key] || 0), 0) / pageCount;
  const onPage = Math.round(Math.max(0, Math.min(100, 100 -
    (avg("titleLength") === 0 ? 18 : avg("titleLength") > 65 ? 6 : 0) -
    (avg("descriptionLength") === 0 ? 15 : avg("descriptionLength") < 70 ? 5 : avg("descriptionLength") > 170 ? 4 : 0) -
    (avg("h1Count") === 0 ? 18 : avg("h1Count") > 1 ? 8 : 0) -
    (avg("imagesWithoutAlt") > 0 ? Math.min(12, avg("imagesWithoutAlt") * 2) : 0) -
    (!avg("internalLinkCount") ? 10 : 0))));
  const technical = Math.round(Math.max(0, Math.min(100, 55 +
    (pages.every(page => page.canonicalPresent) ? 12 : -8) +
    (pages.every(page => !page.noindex) ? 5 : -15) +
    (robots.available ? 8 : 0) + (sitemap.available ? 10 : 0) +
    (pages.every(page => page.url.startsWith("https:")) ? 10 : -15))));
  const content = Math.round(Math.max(0, Math.min(100, 35 + Math.min(30, avg("wordCountEstimate") / 30) +
    Math.min(20, avg("headingCount") * 2) + (pages.some(page => page.blogLinks > 0) ? 8 : 0) + Math.min(7, avg("internalLinkCount") / 3))));
  const performance = Math.round(Math.max(0, Math.min(100, 72 - Math.min(25, avg("scriptCount") * 1.6) - Math.min(15, avg("htmlBytesApprox") / 16000) + Math.min(8, avg("resourceCounts.preload") * 2))));
  const mobile = pages.every(page => page.hasViewport) ? 85 : pages.some(page => page.hasViewport) ? 60 : 35;
  const authority = 50;
  const areas = [
    { key: "onpage", label: "SEO on-page", score: onPage, weight: 25, basis: "Título, meta description, H1, ALT y enlaces internos extraídos de las páginas rastreadas." },
    { key: "technical", label: "SEO técnico", score: technical, weight: 20, basis: "Canonical, meta robots, HTTPS y disponibilidad observada de robots.txt y sitemap." },
    { key: "content", label: "Contenido", score: content, weight: 20, basis: "Estimación del texto indexable extraído, encabezados y enlaces internos; no es una valoración editorial experta." },
    { key: "performance", label: "Arquitectura front-end", score: performance, weight: 15, basis: "Bytes HTML aproximados, scripts declarados y recursos preload del HTML. No mide Core Web Vitals." },
    { key: "mobile", label: "Preparación móvil", score: mobile, weight: 10, basis: "Presencia de meta viewport; no equivale a prueba visual o de interacción móvil." },
    { key: "authority", label: "Autoridad externa", score: authority, weight: 10, basis: "No se consultaron índices de enlaces; 50 es un valor neutral fijo y no una medición del dominio." },
  ];
  const score = Math.round(areas.reduce((sum, item) => sum + item.score * item.weight, 0) / 100);
  return { score, areas, scoreMethod: "Media ponderada determinista de señales rastreadas. Autoridad externa neutra por falta de proveedor de backlinks." };
}

function compactPage(page, includeText = false) {
  return {
    url: page.url, finalUrl: page.finalUrl, status: page.status,
    title: page.title, titleLength: page.titleLength,
    description: page.description, descriptionLength: page.descriptionLength,
    canonical: page.canonical || "not found", metaRobots: page.metaRobots,
    noindex: page.noindex, hasViewport: page.hasViewport,
    schema: page.hasSchema ? page.schemaTypes : "not detected in inspected HTML",
    headings: page.headings.slice(0, 32), wordCountEstimate: page.wordCountEstimate, keywordTerms: page.keywordTerms,
    imageCount: page.imageCount, imagesWithoutAlt: page.imagesWithoutAlt,
    imagesWithEmptyAlt: page.imagesWithEmptyAlt, internalLinkCount: page.internalLinkCount,
    internalLinks: page.internalLinks.slice(0, 40), blogLinks: page.blogLinks || 0,
    externalLinkCount: page.externalLinkCount, scriptCount: page.scriptCount,
    scriptDomains: page.scriptDomains, resourceCounts: page.resourceCounts,
    frameworkSignals: page.frameworkSignals, serviceSignals: page.serviceSignals,
    ctaCount: page.ctaCount, ctaExamples: page.ctaExamples, formCount: page.formCount,
    cacheControl: page.cacheControl, contentType: page.contentType,
    ...(includeText ? { textExcerpt: page.textExcerpt } : {}),
  };
}

function buildPrompt({ url, langName, pages, signals }) {
  return `Actúa como consultor SEO senior especializado en auditorías útiles para negocio. Analiza el sitio indicado usando SOLO el inventario de evidencia real adjunto. No inventes estados, textos, volúmenes, SERPs, competidores, precios, errores ni datos estructurados.

URL solicitada: ${url}
Idioma del informe: ${langName}

EVIDENCIA EXTRAÍDA DEL SITIO (las longitudes y conteos son mediciones del rastreador; wordCountEstimate es aproximado):
${JSON.stringify({ pages, robots: signals.robots, sitemap: signals.sitemap, discoveredBlogLinks: signals.discoveredBlogLinks, score: signals.score }, null, 2)}

REGLAS:
- Cada hallazgo debe citar una URL auditada dentro de evidenceUrl y apoyarse en un campo de evidencia concreto. Si no hay base, no lo incluyas.
- Separa hecho medido de interpretación. No afirmes CTR, posiciones, tráfico, conversión ni Core Web Vitals.
- Las oportunidades de keywords son hipótesis para investigar, NO SERPs validadas ni volúmenes: marca validatedInGoogle=false en todas.
- No nombres competidores directos ni asignes puntuaciones a webs ajenas: no se hizo consulta de SERP/proveedor competitivo. competitive.status debe ser "not_verified" y competitors debe ser [].
- Schema solo se declara detectado si aparece en los datos extraídos. "No detectado en HTML inspeccionado" no significa que Google lo ignore.
- Rendimiento es arquitectura visible en HTML, nunca LCP/INP/CLS ni milisegundos.
- Las recomendaciones de diseño describen únicamente elementos observables en el texto/HTML disponible. Si no se puede evaluar visualmente, dilo.
- Sé concreto y directo, prioriza impacto de negocio, no rellenes con recomendaciones universales.
- Para que el JSON se complete: descripciones de SEO/design máx. 30 palabras; evidence máx. 12 palabras; why de keywords máx. 24 palabras; descripción de cada acción máx. 22 palabras. Evita frases duplicadas.

Devuelve SOLO JSON válido con este esquema:
{
 "platform":"CMS detectado o no identificado",
 "seoProblems":[{"title":"","description":"","severity":"critical|high|medium|low","evidenceUrl":"","evidence":"campo y valor observado"}],
 "designImprovements":[{"title":"","description":"","impactNote":"","evidenceUrl":"","evidence":""}],
 "strategic":[{"order":1,"title":"","description":"","impact":"high|medium|low","effort":"high|medium|low","horizon":"quick|mid|long","evidenceUrl":"","evidence":""}],
 "pageStructureRecs":[{"tag":"H1|H2|IMG|LINK|CTA|META","problem":"","fix":"","evidenceUrl":"","evidence":""}],
 "quickWinsSrc":[{"title":"","description":"","impact":"high|medium|low","effort":"high|medium|low","evidenceUrl":"","evidence":""}],
 "contentReview":{"blog":"hechos observados o no verificable","thinContent":"hechos medidos o no verificable","internalLinks":"hechos observados","opportunities":[""]},
 "keywordOpportunities":[{"keyword":"","intent":"","difficulty":"high|medium|low|estimated","volume":"high|medium|low|estimated","why":"","contentType":"","validatedInGoogle":false}],
 "competitive":{"status":"not_verified","reason":"No se consultó una SERP o fuente comparativa verificable.","competitors":[]},
 "actionPlan":[{"horizon":"quick|mid|long","title":"","description":"","impact":"high|medium|low","effort":"high|medium|low","evidenceUrl":""}]
}
Devuelve como máximo 8 SEO problems, 6 design recommendations, 10 opportunities y 18 acciones. Si no puedes justificar 18 acciones distintas con evidencia, devuelve menos. No repitas la misma acción con otras palabras.`;
}

function buildStatusChips(page, lang) {
  const labels = lang === "en"
    ? { title: "Title Tag", meta: "Meta Desc.", canonical: "Canonical", mobile: "Mobile", https: "HTTPS", schema: "Schema", present: "Present", absent: "Missing", active: "Active", inactive: "Inactive" }
    : { title: "Title Tag", meta: "Meta Desc.", canonical: "Canonical", mobile: "Mobile", https: "HTTPS", schema: "Schema", present: "Presente", absent: "Ausente", active: "Activo", inactive: "Inactivo" };
  return [
    { key: "title", label: labels.title, value: page.title ? `${page.titleLength} caracteres` : labels.absent, status: page.title ? "good" : "bad" },
    { key: "meta", label: labels.meta, value: page.description ? `${page.descriptionLength} caracteres` : labels.absent, status: page.description ? "good" : "bad" },
    { key: "canonical", label: labels.canonical, value: page.canonicalPresent ? "Configured" : labels.absent, status: page.canonicalPresent ? "good" : "warning" },
    { key: "mobile", label: labels.mobile, value: page.hasViewport ? "Viewport detectado" : "Sin viewport", status: page.hasViewport ? "good" : "warning" },
    { key: "https", label: labels.https, value: page.url.startsWith("https:") ? labels.active : labels.inactive, status: page.url.startsWith("https:") ? "good" : "bad" },
    { key: "schema", label: labels.schema, value: page.hasSchema ? page.schemaTypes.join(", ") || labels.present : "No detectado", status: page.hasSchema ? "good" : "warning" },
  ];
}

function parseJsonResponse(raw) {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("Invalid model JSON");
  return JSON.parse(cleaned.slice(start, end + 1));
}

function keepPageGrounded(items, pages) {
  const knownUrls = new Set(pages.map(page => page.url));
  return (Array.isArray(items) ? items : []).filter(item =>
    item && knownUrls.has(item.evidenceUrl) && typeof item.evidence === "string" && item.evidence.trim().length > 0
  );
}

function detectedPlatform(pages) {
  const signals = pages.flatMap(page => page.frameworkSignals).join(" ").toLowerCase();
  if (signals.includes("wordpress")) return "WordPress (assets detectados)";
  if (signals.includes("shopify")) return "Shopify (assets detectados)";
  if (signals.includes("next.js")) return "Next.js (marcadores detectados)";
  if (signals.includes("nuxt")) return "Nuxt (marcadores detectados)";
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, reason: "method" });
  const { url, lang = "es", forceHomeOnly = false } = req.body || {};
  const requested = safePublicUrl(url || "");
  if (!requested) return res.status(400).json({ ok: false, reason: "bad-request" });
  const target = forceHomeOnly ? new URL("/", requested.origin) : requested;
  const origin = target.origin;
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ ok: false, reason: "config" });

  let firstResponse;
  try { firstResponse = await fetchText(target.href); }
  catch { return res.status(200).json({ ok: false, reason: "down" }); }
  if (!firstResponse.ok && BOT_BLOCK_STATUSES.includes(firstResponse.status) && !forceHomeOnly) {
    return res.status(200).json({ ok: false, reason: "blocked-robots" });
  }
  if (!firstResponse.ok && firstResponse.status >= 500) return res.status(200).json({ ok: false, reason: "down" });
  if (!/html|xhtml/i.test(firstResponse.contentType) && firstResponse.contentType) {
    return res.status(200).json({ ok: false, reason: "not-html" });
  }

  let robots = { available: false, status: "not available", text: "" };
  let sitemap = { available: false, status: "not available", url: "", urlCount: null, isIndex: false };
  try {
    const response = await fetchText(`${origin}/robots.txt`, 4000);
    if (response.ok) robots = { available: true, status: response.status, text: response.text.slice(0, 10000) };
  } catch { /* robots.txt is optional */ }
  if (robots.available && !forceHomeOnly && robotDisallowsPath(robots.text, target.pathname)) {
    return res.status(200).json({ ok: false, reason: "blocked-robots" });
  }

  let sitemapCandidates = [];
  const declared = robots.text.match(/^\s*sitemap\s*:\s*(\S+)/im);
  const sitemapUrl = declared?.[1] || `${origin}/sitemap.xml`;
  const parsedSitemapUrl = safePublicUrl(sitemapUrl);
  try {
    if (!parsedSitemapUrl || parsedSitemapUrl.origin !== origin) throw new Error("Sitemap URL is outside the audited origin");
    const mapResponse = await fetchText(parsedSitemapUrl.href, 4500);
    if (mapResponse.ok && /xml|text/i.test(mapResponse.contentType)) {
      sitemapCandidates = sitemapLocations(mapResponse.text, origin);
      if (/<sitemapindex\b/i.test(mapResponse.text)) {
        const childMaps = sitemapCandidates.slice(0, 3);
        const childResponses = await Promise.all(childMaps.map(child => fetchText(child, 4000).catch(() => null)));
        sitemapCandidates = childResponses.flatMap(child => child?.ok ? sitemapLocations(child.text, origin) : []);
      }
      sitemap = { available: true, status: mapResponse.status, url: mapResponse.url, urlCount: sitemapCandidates.length, isIndex: /<sitemapindex\b/i.test(mapResponse.text) };
    } else if (mapResponse.status) sitemap.status = mapResponse.status;
  } catch { /* sitemap could not be fetched */ }

  const primaryUrl = firstResponse.url || target.href;
  const homeUrl = `${origin}/`;
  let homeHtml = firstResponse.text;
  if (target.pathname !== "/" && target.pathname !== "" && !forceHomeOnly) {
    try { const home = await fetchText(homeUrl, 5000); if (home.ok) homeHtml = home.text; } catch { /* keep primary page */ }
  }
  const selectedUrls = forceHomeOnly ? [target.href] : chooseInternalPages(origin, primaryUrl, homeHtml, sitemapCandidates);
  const responses = await Promise.all(selectedUrls.map(async pageUrl => {
    if (pageUrl === primaryUrl) return { url: pageUrl, response: firstResponse };
    try { return { url: pageUrl, response: await fetchText(pageUrl, 5500) }; }
    catch { return { url: pageUrl, response: null }; }
  }));
  const pages = responses.filter(item => item.response?.ok).map(item => extractPage(item.url, item.response));
  if (!pages.length) return res.status(200).json({ ok: false, reason: "down" });
  const homePage = pages.find(page => new URL(page.url).pathname === "/");
  const primaryPage = pages.find(page => page.url === primaryUrl) || pages[0];
  const discoveredBlogLinks = pages.flatMap(page => page.internalLinks.filter(link => /blog|news|insight|resource|guide|art[ií]culo/i.test(`${link.url} ${link.text}`)).map(link => ({ pageUrl: page.url, ...link }))).slice(0, 20);
  pages.forEach(page => { page.blogLinks = discoveredBlogLinks.filter(link => link.pageUrl === page.url).length; });
  const score = scoreAudit(pages, robots, sitemap, primaryPage.url);
  const statusChips = buildStatusChips(primaryPage, lang);
  const signals = { robots, sitemap, discoveredBlogLinks, score };
  try {
    const aiResponse = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 12000,
        system: "Eres un analista de SEO y diseño. Sé riguroso: nunca afirmes como hecho algo que no aparezca en las señales proporcionadas. Devuelve exclusivamente JSON válido.",
        messages: [{ role: "user", content: buildPrompt({ url: target.href, langName: lang === "en" ? "English" : "Spanish", pages: pages.map(page => compactPage(page, true)), signals }) }],
      }),
    });
    let result;
    try { result = await aiResponse.json(); }
    catch { return res.status(200).json({ ok: false, reason: "provider-response" }); }
    if (!aiResponse.ok) {
      const providerType = result?.error?.type || "unknown";
      const reason = aiResponse.status === 401 ? "invalid-api-key"
        : aiResponse.status === 403 ? "api-permission"
          : aiResponse.status === 404 ? "model-unavailable"
            : aiResponse.status === 429 ? "api-rate-limit"
              : aiResponse.status >= 500 ? "provider-unavailable" : "provider-request-error";
      console.error(`[audit] Anthropic returned HTTP ${aiResponse.status} (${providerType})`);
      return res.status(200).json({ ok: false, reason, providerStatus: aiResponse.status });
    }
    if (result.stop_reason === "max_tokens") return res.status(200).json({ ok: false, reason: "response-truncated" });
    let generated;
    try {
      generated = parseJsonResponse((result.content || []).filter(block => block.type === "text").map(block => block.text).join(""));
    } catch {
      return res.status(200).json({ ok: false, reason: "provider-response" });
    }
    if (!Array.isArray(generated.seoProblems) || !Array.isArray(generated.actionPlan)) return res.status(200).json({ ok: false, reason: "provider-response" });

    const data = {
      site: target.hostname,
      platform: detectedPlatform(pages),
      score: score.score,
      scoreMethod: score.scoreMethod,
      auditAreas: score.areas,
      statusChips,
      seoProblems: keepPageGrounded(generated.seoProblems, pages),
      designImprovements: keepPageGrounded(generated.designImprovements, pages),
      strategic: keepPageGrounded(generated.strategic, pages),
      pageStructureRecs: keepPageGrounded(generated.pageStructureRecs, pages),
      quickWinsSrc: keepPageGrounded(generated.quickWinsSrc, pages).map((item, index) => ({ id: `qw${index}`, ...item })),
      benchmarkCompetitors: [],
      pages: pages.map(compactPage),
      technical: {
        robots: { available: robots.available, status: robots.status, disallowRules: robots.text.split(/\r?\n/).filter(line => /^\s*disallow\s*:/i.test(line)).length, disallowPaths: robots.text.split(/\r?\n/).map(line => line.split("#")[0].trim()).filter(line => /^disallow\s*:/i.test(line)).map(line => line.replace(/^disallow\s*:/i, "").trim()).filter(Boolean).slice(0, 30), declaresSitemap: /^\s*sitemap\s*:/im.test(robots.text) },
        sitemap,
        securityHeaders: { hsts: !!firstResponse.headers["strict-transport-security"], contentSecurityPolicy: !!firstResponse.headers["content-security-policy"], xContentTypeOptions: !!firstResponse.headers["x-content-type-options"], source: "headers of initial HTML response" },
        brokenLinks: "Not checked: no link crawl across response status codes.",
        duplicateContent: "Not checked: sampled internal pages only; no sitewide duplicate comparison.",
        competitors: "Not checked: this API has no Google SERP or competitor crawl provider.",
      },
      performance: {
        score: score.areas.find(area => area.key === "performance")?.score,
        scoreType: "Architectural heuristic from fetched HTML; not Core Web Vitals.",
        scriptDomains: [...new Set(pages.flatMap(page => page.scriptDomains))],
        totalScriptReferences: pages.reduce((sum, page) => sum + page.scriptCount, 0),
        frameworkSignals: [...new Set(pages.flatMap(page => page.frameworkSignals))],
        serviceSignals: pages.map(page => ({ url: page.url, ...page.serviceSignals })),
        renderBlocking: pages.map(page => ({ url: page.url, stylesheetsInHead: page.resourceCounts.stylesheets, scriptsInHead: page.resourceCounts.headScripts })),
        htmlBytesApprox: pages.map(page => ({ url: page.url, bytes: page.htmlBytesApprox })),
        cacheControl: pages.map(page => ({ url: page.url, value: page.cacheControl })),
        imageFormats: pages.map(page => ({ url: page.url, modernReferences: page.resourceCounts.modernImageRefs, legacyReferences: page.resourceCounts.legacyImageRefs })),
        vitalMetrics: "Not measured. No LCP, INP, CLS or timings are inferred.",
      },
      contentReview: generated.contentReview || {},
      keywordOpportunities: (Array.isArray(generated.keywordOpportunities) ? generated.keywordOpportunities : []).map(item => ({ ...item, validatedInGoogle: false })),
      competitive: { status: "not_verified", reason: "No SERP or competitor data provider is configured; competitor names and scores are intentionally omitted.", competitors: [] },
      actionPlan: (generated.actionPlan || []).filter(item => !item.evidenceUrl || pages.some(page => page.url === item.evidenceUrl)),
      crawl: { pageCount: pages.length, attemptedPageCount: selectedUrls.length, failedPages: responses.filter(item => !item.response?.ok).map(item => ({ url: item.url, status: item.response?.status || "unavailable" })), primaryUrl: primaryPage.url, homeFound: !!homePage },
    };
    return res.status(200).json({ ok: true, partial: pages.length < 2, missingSection: pages.length < 2 ? "site-crawl" : null, data });
  } catch (error) {
    console.error(`[audit] Anthropic request failed: ${error.name || "Error"}`);
    return res.status(200).json({ ok: false, reason: error.name === "AbortError" ? "provider-timeout" : "provider-unavailable" });
  }
}
