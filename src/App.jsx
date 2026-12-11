import { useEffect, useRef, useState } from "react";

// ── Design tokens (Aurum Studio) ───────────────────────────────────────────
const DS = {
  bg: "#F5F5F5",
  black: "#1D1A1B",
  white: "#FFFFFF",
  accent: "#96FF58",
  accentInk: "#377512",
  text: "#474244",
  textMuted: "#5C5658",
  stroke: "#E8E8E8",
  secondary: "#F0FAE8",
  gridLine: "#EEEEEE",
  amber: "#C98A1F",
  scoreBad: "#C62828",
  surfaceDark: "#1D1A1B",
  fontDisplay: "'Libre Caslon Condensed', Georgia, serif",
  fontSans: "'Neue Montreal', 'Inter', sans-serif",
};

const SEVERITY = {
  critical: { label: "Critical", bg: "#FDEBEF", fg: "#D64060" },
  high: { label: "High", bg: "#FDEEE0", fg: "#C8701B" },
  medium: { label: "Medium", bg: "#FDF6DC", fg: "#9E7C15" },
  low: { label: "Low", bg: "#E8F1FD", fg: "#3C74B8" },
};
const STATUS_PILL = {
  good: { label: "Good", bg: "#EAFBE0", fg: "#3C7A2A" },
  warning: { label: "Warning", bg: "#E8F1FD", fg: "#2D6CB8" },
  bad: { label: "Bad", bg: "#FDEBEF", fg: "#C43A5A" },
};

const RATE_LIMIT_MAX = 3;
const RATE_LIMIT_WINDOW_MS = 6 * 60 * 60 * 1000;
const AUDIT_LOG_KEY = "aurum_audit_log";
const QUICKWINS_KEY_PREFIX = "aurum_quickwins:";

// ── Inline icon set — ported 1:1 from the design source (lucide paths) ────
function Icon({ name, size = 16, color = "currentColor", strokeWidth = 2, style }) {
  const paths = {
    check: <path d="M20 6 9 17l-5-5" />,
    "triangle-alert": (
      <>
        <path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    monitor: (
      <>
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </>
    ),
    zap: <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />,
    "wifi-off": (
      <>
        <line x1="2" y1="2" x2="22" y2="22" />
        <path d="M8.5 16.5a5 5 0 0 1 7 0" />
        <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
        <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
        <path d="M16.85 11.25a10 10 0 0 1 2.14 1.5" />
        <path d="M5 12.85a10 10 0 0 1 3-1.5" />
        <line x1="12" y1="20" x2="12.01" y2="20" />
      </>
    ),
    shield: <path d="M12 3 4 6v6c0 5 3.5 7.5 8 9 4.5-1.5 8-4 8-9V6Z" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 3" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </>
    ),
    pencil: <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />,
  };
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      style={{ flexShrink: 0, display: "block", ...style }}
    >
      {paths[name] || paths.check}
    </svg>
  );
}

// ── Translations ────────────────────────────────────────────────────────────
const T = {
  es: {
    aiPowered: "Potenciado con IA",
    heroTitle: "Descubrí Qué Frena El Crecimiento De Tu Sitio Web",
    heroSubtitle: "Un informe con los problemas priorizados, las oportunidades de mejora y qué hacer con cada una. Sin instalar nada, sin registro.",
    urlLabel: "URL del sitio web",
    placeholder: "https://www.tusitio.com/",
    runAudit: "Ejecutar Auditoría",
    framing: [
      { icon: "target", label: "SEO técnico" },
      { icon: "grid", label: "Estructura de página" },
      { icon: "monitor", label: "Diseño y UX" },
      { icon: "zap", label: "Performance" },
    ],
    homeFooter: "Desarrollado por AurumStudio",
    urlError: "Falta el dominio completo. Probá con https://tusitio.com",
    auditing: "Auditando",
    phases: ["Descargando la página", "Leyendo robots y sitemap", "Buscando páginas internas", "Analizando SEO y contenido", "Redactando recomendaciones"],
    errors: {
      down: { title: "El sitio no responde", text: "Esperamos unos segundos y no hubo respuesta. Puede estar caído o bloqueando peticiones automáticas.", primary: "Reintentar" },
      "blocked-robots": { title: "El sitio bloquea el rastreo", text: "El robots.txt no permite analizar estas páginas. Se puede auditar solo la home, o pedir al equipo del sitio que habilite el rastreo.", primary: "Auditar solo la home" },
      "rate-limit": { title: "Alcanzaste el límite de auditorías", text: (mins) => `Podés hacer ${RATE_LIMIT_MAX} auditorías cada 6 horas. El contador se reinicia en ${formatMins(mins, "es")}, o escribinos para acceso sin límite.`, primary: "Hablar con Aurum" },
      analysis: { title: "No se pudo completar el análisis", text: "No mostramos un informe de ejemplo para sustituir datos reales. Revisá la URL e intentá de nuevo más tarde.", primary: "Volver al inicio" },
      notHtml: { title: "La URL no devuelve una página HTML", text: "Ingresá la dirección de una página web pública. No se pueden auditar archivos o recursos que no sean páginas HTML.", primary: "Volver al inicio" },
      missingKey: { title: "Falta configurar la clave de Claude", text: "No existe ANTHROPIC_API_KEY en el entorno del servidor. En desarrollo, configura .env.local y reinicia el servidor.", primary: "Volver al inicio" },
      invalidKey: { title: "La clave de Claude no es válida", text: "Anthropic rechazó la clave configurada (HTTP 401). Comprueba que sea una API key activa y que no tenga espacios al copiarla.", primary: "Volver al inicio" },
      apiPermission: { title: "La clave no tiene acceso a este modelo", text: "Anthropic rechazó los permisos de la solicitud (HTTP 403). Comprueba el workspace, el acceso al modelo y la facturación.", primary: "Volver al inicio" },
      modelUnavailable: { title: "El modelo de Claude no está disponible", text: "Anthropic no reconoce o no habilita el modelo configurado para esta cuenta.", primary: "Volver al inicio" },
      apiRateLimit: { title: "Anthropic rechazó la solicitud por límite o cuota", text: "Espera un momento y comprueba los límites y el saldo de la organización de Anthropic.", primary: "Volver al inicio" },
      providerUnavailable: { title: "Anthropic no está disponible ahora", text: "La solicitud no llegó a completarse. Espera un momento y vuelve a intentarlo.", primary: "Volver al inicio" },
      providerRequestError: { title: "Anthropic rechazó el formato de la solicitud", text: "Comprueba los parámetros de la petición y la disponibilidad del modelo configurado.", primary: "Volver al inicio" },
      providerResponse: { title: "Claude devolvió una respuesta que no se pudo interpretar", text: "El servidor recibió una respuesta vacía o distinta del JSON requerido. Revisa los registros del servidor.", primary: "Volver al inicio" },
      responseTruncated: { title: "La respuesta de Claude superó el límite de salida", text: "La generación se quedó sin tokens antes de completar el informe. Reduce el tamaño del rastreo o aumenta el límite de salida.", primary: "Volver al inicio" },
      providerTimeout: { title: "La solicitud a Claude agotó el tiempo", text: "La generación tardó más que el tiempo disponible para esta función. Inténtalo de nuevo.", primary: "Volver al inicio" },
      localApiError: { title: "La API local no pudo procesar la solicitud", text: "Comprueba la configuración de .env.local y los mensajes de error de la terminal donde se ejecuta Vite.", primary: "Volver al inicio" },
    },
    backToHome: "Volver al inicio",
    partialTitle: "Análisis parcial",
    partialText: "El rastreo encontró una sola página accesible. El informe cubre esa URL y marca como no verificables las secciones que requieren más páginas del sitio.",
    report: { pages: "Páginas rastreadas", onPage: "SEO on-page por página", technical: "SEO técnico", performance: "Diagnóstico de front-end", content: "Contenido y arquitectura", keywords: "Oportunidades de búsqueda", competitive: "Comparativa competitiva", plan: "Plan de acción", unavailable: "No verificable con el rastreo disponible", approximate: "Estimación basada en el HTML descargado", noSearch: "No se consultó una SERP de Google: estas ideas son hipótesis para validar, no keywords comprobadas.", noCompetitors: "No se identificaron competidores ni se inventaron puntuaciones. Esta versión no dispone de una fuente de SERP/competencia.", noVitals: "No se midieron LCP, INP, CLS ni tiempos de carga.", designNote: "Evaluación estructural a partir del HTML. Sin captura visual ni CSS calculado, contraste y composición no se presentan como verificados.", quick: "Victorias rápidas · 0–4 semanas", mid: "Medio plazo · 1–3 meses", long: "Largo plazo · 3–9 meses", title: "Title", description: "Meta description", canonical: "Canonical", robots: "Meta robots", h1: "H1", headings: "Jerarquía de encabezados", words: "Palabras visibles aprox.", images: "Imágenes", alt: "Sin alt", links: "Enlaces internos", scripts: "Scripts externos", impact: "Impacto", effort: "Esfuerzo", evidence: "Evidencia", sources: "URL observada" },
    auditComplete: "Auditoría completa",
    platform: "Plataforma",
    seoScore: "Puntuación",
    seoScoreLine2: "SEO",
    secSEO: "Problemas y Oportunidades SEO",
    secDesign: "Mejoras de Diseño",
    convBadge: "Enfoque comercial",
    convTitle: "Oportunidades con mayor retorno",
    secStruct: "Estructura de Página",
    secWins: "Victorias Rápidas",
    benchmarkTitle: "Comparativa competitiva",
    benchmarkSubtitle: "Solo se muestra cuando existen datos observados y comparables",
    benchmarkFootnote: "No se infieren posiciones ni puntuaciones de otras webs.",
    ctaTitle: "¿Querés corregir esto?",
    ctaSubtitle: "Aurum Studio implementa las correcciones de este informe. Te enviamos un presupuesto con prioridades y plazos.",
    ctaPrimary: "Solicitar presupuesto",
    ctaExport: "Exportar PDF",
    ctaShare: "Compartir",
    ctaSchedule: "Agendar llamada",
    ctaEmailLabel: "Te enviamos el informe en PDF",
    ctaEmailPlaceholder: "nombre@empresa.com",
    ctaEmailSubmit: "Enviar el informe",
    ctaEmailNote: "Un solo paso entre el click y la descarga.",
    ctaSending: "Preparando tu PDF…",
    ctaDone: "Listo — revisá tu correo.",
    methodology: "Metodología: HTML rastreado + análisis asistido por IA. Sin datos de CrUX ni Core Web Vitals.",
  },
  en: {
    aiPowered: "Powered by AI",
    heroTitle: "Discover What's Holding Your Website Back",
    heroSubtitle: "A report with prioritized issues, improvement opportunities, and what to do about each one. Nothing to install, no sign-up.",
    urlLabel: "Website URL",
    placeholder: "https://www.yourwebsite.com/",
    runAudit: "Run Audit",
    framing: [
      { icon: "target", label: "Technical SEO" },
      { icon: "grid", label: "Page structure" },
      { icon: "monitor", label: "Design & UX" },
      { icon: "zap", label: "Performance" },
    ],
    homeFooter: "Built by AurumStudio",
    urlError: "The domain looks incomplete. Try https://yoursite.com",
    auditing: "Auditing",
    phases: ["Downloading the page", "Reading robots and sitemap", "Finding internal pages", "Analyzing SEO and content", "Writing recommendations"],
    errors: {
      down: { title: "The site isn't responding", text: "We waited a few seconds and got no response. It might be down or blocking automated requests.", primary: "Retry" },
      "blocked-robots": { title: "The site blocks crawling", text: "robots.txt doesn't allow analyzing these pages. You can audit just the homepage, or ask the site's team to allow crawling.", primary: "Audit homepage only" },
      "rate-limit": { title: "You've reached the audit limit", text: (mins) => `You can run ${RATE_LIMIT_MAX} audits every 6 hours. The counter resets in ${formatMins(mins, "en")}, or reach out for unlimited access.`, primary: "Talk to Aurum" },
      analysis: { title: "The audit could not be completed", text: "We do not replace missing evidence with a sample report. Check the URL and try again later.", primary: "Back to home" },
      notHtml: { title: "This URL does not return an HTML page", text: "Enter a public webpage URL. Files and non-HTML resources cannot be audited.", primary: "Back to home" },
      missingKey: { title: "Claude API key is not configured", text: "ANTHROPIC_API_KEY is missing from the server environment. In development, add it to .env.local and restart the server.", primary: "Back to home" },
      invalidKey: { title: "Claude API key was rejected", text: "Anthropic rejected the configured key (HTTP 401). Check that it is an active API key and was copied without spaces.", primary: "Back to home" },
      apiPermission: { title: "The key cannot access this model", text: "Anthropic rejected the request permissions (HTTP 403). Check workspace, model access, and billing.", primary: "Back to home" },
      modelUnavailable: { title: "The Claude model is unavailable", text: "Anthropic did not recognize or enable the configured model for this account.", primary: "Back to home" },
      apiRateLimit: { title: "Anthropic rejected the request due to rate limit or quota", text: "Wait and check the organization’s Anthropic limits and balance.", primary: "Back to home" },
      providerUnavailable: { title: "Anthropic is temporarily unavailable", text: "The request could not be completed. Wait a moment and retry.", primary: "Back to home" },
      providerRequestError: { title: "Anthropic rejected the request format", text: "Check request parameters and the configured model availability.", primary: "Back to home" },
      providerResponse: { title: "Claude returned an unreadable response", text: "The server received an empty response or content other than the required JSON. Check server logs.", primary: "Back to home" },
      responseTruncated: { title: "Claude's response exceeded the output limit", text: "Generation ran out of tokens before completing the report. Reduce the crawl or increase the output limit.", primary: "Back to home" },
      providerTimeout: { title: "The Claude request timed out", text: "Generation took longer than this function allows. Try again.", primary: "Back to home" },
      localApiError: { title: "The local API could not process the request", text: "Check .env.local and the terminal running Vite for server errors.", primary: "Back to home" },
    },
    backToHome: "Back to home",
    partialTitle: "Partial analysis",
    partialText: "The crawl found only one accessible page. This report covers that URL and marks sections requiring more pages as unavailable.",
    report: { pages: "Pages crawled", onPage: "On-page SEO by page", technical: "Technical SEO", performance: "Front-end diagnosis", content: "Content and architecture", keywords: "Search opportunities", competitive: "Competitive comparison", plan: "Action plan", unavailable: "Not verifiable with the available crawl", approximate: "Estimate based on downloaded HTML", noSearch: "No Google SERP was queried: these ideas are hypotheses to validate, not verified keywords.", noCompetitors: "Competitors and scores were not invented. This version has no SERP/competitor data source.", noVitals: "LCP, INP, CLS and load times were not measured.", designNote: "Structural review from HTML only. Without a visual capture or computed CSS, contrast and composition cannot be verified.", quick: "Quick wins · 0–4 weeks", mid: "Mid term · 1–3 months", long: "Long term · 3–9 months", title: "Title", description: "Meta description", canonical: "Canonical", robots: "Meta robots", h1: "H1", headings: "Heading hierarchy", words: "Approx. visible words", images: "Images", alt: "Without alt", links: "Internal links", scripts: "External scripts", impact: "Impact", effort: "Effort", evidence: "Evidence", sources: "Observed URL" },
    auditComplete: "Audit complete",
    platform: "Platform",
    seoScore: "SEO",
    seoScoreLine2: "Score",
    secSEO: "SEO Issues & Opportunities",
    secDesign: "Design Improvements",
    convBadge: "Business focus",
    convTitle: "Highest-return opportunities",
    secStruct: "Page Structure",
    secWins: "Quick Wins",
    benchmarkTitle: "Competitive comparison",
    benchmarkSubtitle: "Shown only when observed, comparable data is available",
    benchmarkFootnote: "Rankings and scores for other sites are not inferred.",
    ctaTitle: "Want to fix this?",
    ctaSubtitle: "Aurum Studio implements the fixes in this report. We'll send you a quote with priorities and timelines.",
    ctaPrimary: "Request a quote",
    ctaExport: "Export PDF",
    ctaShare: "Share",
    ctaSchedule: "Schedule a call",
    ctaEmailLabel: "We'll send you the PDF report",
    ctaEmailPlaceholder: "name@company.com",
    ctaEmailSubmit: "Send report",
    ctaEmailNote: "One step between the click and the download.",
    ctaSending: "Preparing your PDF…",
    ctaDone: "Done — check your email.",
    methodology: "Methodology: crawled HTML + AI-assisted analysis. No CrUX or Core Web Vitals data.",
  },
};

function formatMins(mins, lang) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (lang === "es") return h > 0 ? `${h}h ${m}m` : `${m}m`;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function validateUrl(url) {
  if (!url?.trim()) return "invalid";
  try {
    const value = url.trim();
    const parsed = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname.includes(".") || parsed.username || parsed.password) return "invalid";
    return null;
  } catch { return "invalid"; }
}

function scoreColorFor(score) {
  if (score < 50) return DS.scoreBad;
  if (score < 70) return DS.amber;
  return DS.accent;
}

function readRateLimitState() {
  try {
    const raw = JSON.parse(localStorage.getItem(AUDIT_LOG_KEY) || "[]");
    const cutoff = Date.now() - RATE_LIMIT_WINDOW_MS;
    return raw.filter(ts => ts > cutoff);
  } catch {
    return [];
  }
}
function logAuditRun() {
  const log = readRateLimitState();
  log.push(Date.now());
  try { localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(log)); } catch { /* ignore quota errors */ }
}
function minutesUntilReset(log) {
  if (!log.length) return 0;
  const oldest = Math.min(...log);
  const resetAt = oldest + RATE_LIMIT_WINDOW_MS;
  return Math.max(1, Math.ceil((resetAt - Date.now()) / 60000));
}

function loadQuickWins(hostname) {
  try { return JSON.parse(localStorage.getItem(QUICKWINS_KEY_PREFIX + hostname) || "{}"); } catch { return {}; }
}
function saveQuickWins(hostname, state) {
  try { localStorage.setItem(QUICKWINS_KEY_PREFIX + hostname, JSON.stringify(state)); } catch { /* ignore quota errors */ }
}

function buildObservedFindings(pages = []) {
  const findings = [];
  pages.forEach(page => {
    const add = (key, severity, title, description) => findings.push({
      id: `${page.url}-${key}`, severity, title, description, evidenceUrl: page.url,
    });
    if (!page.title) add("title-missing", "high", "La página no declara title", "No se encontró una etiqueta title en el HTML descargado.");
    else if (page.titleLength > 65) add("title-long", "medium", "El title supera 65 caracteres", `Se midieron ${page.titleLength} caracteres; Google puede truncar el título mostrado.`);
    if (!page.description) add("description-missing", "high", "No se encontró meta description", "El HTML descargado no contiene una meta description.");
    else if (page.descriptionLength < 70) add("description-short", "medium", "La meta description es corta", `Se midieron ${page.descriptionLength} caracteres. Conviene revisar si resume la intención y la propuesta de la página.`);
    if (!page.canonicalPresent) add("canonical-missing", "medium", "No se encontró canonical", "No apareció un enlace rel=canonical en el HTML descargado.");
    if (!page.h1Count) add("h1-missing", "high", "No se encontró un H1", "El HTML descargado no contiene un encabezado H1.");
    if (page.h1Count > 1) add("h1-multiple", "medium", "Hay varios H1", `Se detectaron ${page.h1Count} H1 en la página.`);
    if (page.imagesWithoutAlt) add("alt-missing", "medium", "Hay imágenes sin atributo alt", `El rastreador encontró ${page.imagesWithoutAlt} de ${page.imageCount} imágenes sin alt.`);
    if (!page.hasViewport) add("viewport-missing", "medium", "No se encontró meta viewport", "El HTML no declara una etiqueta viewport; esto puede perjudicar la adaptación móvil.");
    if (page.noindex) add("noindex", "high", "La página declara noindex", `La meta robots detectada es: ${page.metaRobots}. Verifica que esta exclusión sea intencional.`);
  });
  return findings;
}

function formatAuditValue(value, empty = "No verificable") {
  return value === null || value === undefined || value === "" ? empty : value;
}

const outlineBtn = { background: "transparent", color: "#1D1A1B", border: `1.5px solid ${DS.stroke}`, borderRadius: 999, padding: "12px 22px", fontSize: 14, fontWeight: 500, cursor: "pointer" };
const accentBtn = { background: DS.accent, color: "#1D1A1B", border: "none", borderRadius: 999, padding: "12px 22px", fontSize: 14, fontWeight: 600, cursor: "pointer" };

// ── App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [lang, setLang] = useState("es");
  const [view, setView] = useState("home");
  const [apiErrorReason, setApiErrorReason] = useState(null);
  const [findingFilter, setFindingFilter] = useState("all");
  const [url, setUrl] = useState("");
  const [urlError, setUrlError] = useState(null);
  const [auditUrl, setAuditUrl] = useState("");
  const [data, setData] = useState(null);
  const [quickWinsState, setQuickWinsState] = useState({});
  const [ctaStep, setCtaStep] = useState("idle");
  const [ctaEmailValue, setCtaEmailValue] = useState("");
  const [loadingPhaseIndex, setLoadingPhaseIndex] = useState(0);
  const [rateLimitMins, setRateLimitMins] = useState(0);
  const phaseTimerRef = useRef(null);
  const printStateRef = useRef(null);
  const t = T[lang];

  useEffect(() => () => { if (phaseTimerRef.current) clearInterval(phaseTimerRef.current); }, []);

  useEffect(() => {
    const beforePrint = () => {
      const details = Array.from(document.querySelectorAll("details"));
      if (!printStateRef.current) printStateRef.current = { details: details.map(item => item.open), filter: findingFilter };
      details.forEach(item => { item.open = true; });
    };
    const afterPrint = () => {
      const saved = printStateRef.current;
      if (!saved) return;
      document.querySelectorAll("details").forEach((item, index) => { item.open = saved.details[index] ?? false; });
      setFindingFilter(saved.filter);
      printStateRef.current = null;
    };
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => { window.removeEventListener("beforeprint", beforePrint); window.removeEventListener("afterprint", afterPrint); };
  }, [findingFilter]);

  const hostname = data ? data.site.replace(/^www\./, "") : "";

  async function runAudit(targetUrl, { forceHomeOnly = false } = {}) {
    setView("loading");
    setAuditUrl(targetUrl);
    setLoadingPhaseIndex(0);
    setCtaStep("idle");
    setCtaEmailValue("");
    if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
    phaseTimerRef.current = setInterval(() => {
      setLoadingPhaseIndex(i => Math.min(i + 1, t.phases.length - 1));
    }, 1100);

    logAuditRun();

    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl, lang, forceHomeOnly }),
      });
      const json = await res.json();
      if (json.ok) {
        const site = json.data.site;
        setQuickWinsState(loadQuickWins(site.replace(/^www\./, "")));
        setData(json.data);
        setFindingFilter("all");
        setView(json.partial ? "partial" : "results");
      } else if (json.reason === "down") {
        setView("error-down");
      } else if (json.reason === "blocked-robots") {
        setView("blocked-robots");
      } else if (json.reason === "not-html") {
        setApiErrorReason("notHtml");
        setView("error-analysis");
      } else {
        const errorKeys = {
          config: "missingKey", "invalid-api-key": "invalidKey", "api-permission": "apiPermission",
          "model-unavailable": "modelUnavailable", "api-rate-limit": "apiRateLimit",
          "provider-unavailable": "providerUnavailable", "provider-request-error": "providerRequestError",
          "provider-response": "providerResponse", "response-truncated": "responseTruncated",
          "provider-timeout": "providerTimeout", "local-api-error": "localApiError",
        };
        setApiErrorReason(errorKeys[json.reason] || "analysis");
        setView("error-analysis");
      }
    } catch {
      setApiErrorReason("localApiError");
      setView("error-analysis");
    } finally {
      if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
    }
  }

  function onSubmit() {
    const err = validateUrl(url);
    if (err) { setUrlError(t.urlError); return; }
    setUrlError(null);
    let clean = url.trim();
    if (!/^https?:\/\//i.test(clean)) clean = "https://" + clean;

    const log = readRateLimitState();
    if (log.length >= RATE_LIMIT_MAX) {
      setRateLimitMins(minutesUntilReset(log));
      setView("rate-limit");
      return;
    }
    runAudit(clean);
  }

  function auditHomeOnly() { runAudit(auditUrl, { forceHomeOnly: true }); }
  function backToHome() { setView("home"); setUrl(""); setUrlError(null); }
  function retry() { runAudit(auditUrl); }

  function toggleQuickWin(id) {
    setQuickWinsState(prev => {
      const next = { ...prev, [id]: !prev[id] };
      if (hostname) saveQuickWins(hostname, next);
      return next;
    });
  }

  function startPdfFlow() { setCtaStep("email"); }
  function submitCtaEmail() {
    if (!ctaEmailValue || !/@/.test(ctaEmailValue)) return;
    setCtaStep("sending");
    setTimeout(() => setCtaStep("done"), 1200);
  }
  function printReport() {
    printStateRef.current = { details: Array.from(document.querySelectorAll("details")).map(item => item.open), filter: findingFilter };
    setFindingFilter("all");
    setTimeout(() => window.print(), 100);
  }

  const isResultsLike = view === "results" || view === "partial";
  const isErrorLike = view === "error-down" || view === "blocked-robots" || view === "rate-limit" || view === "error-analysis";

  const errorDefs = {
    down: { icon: "wifi-off", ...t.errors.down, action: retry },
    "blocked-robots": { icon: "shield", ...t.errors["blocked-robots"], action: auditHomeOnly },
    "rate-limit": { icon: "clock", title: t.errors["rate-limit"].title, text: t.errors["rate-limit"].text(rateLimitMins), primary: t.errors["rate-limit"].primary, action: backToHome },
    "error-analysis": { icon: "triangle-alert", ...t.errors[apiErrorReason || "analysis"], action: backToHome },
  };
  const errorKey = view === "error-down" ? "down" : view;
  const errorDef = errorDefs[errorKey];

  const scoreColor = data ? scoreColorFor(data.score) : DS.accent;
  const gaugePct = data ? Math.max(0, Math.min(1, data.score / 100)) : 0;
  const competitors = data?.benchmarkCompetitors || [];
  const hasBenchmark = competitors.length > 0;
  const maxScore = Math.max(...competitors.map(b => b.score), 1);
  const benchmarkRows = competitors.slice().sort((a, b) => b.score - a.score);
  const quickWinsDone = Object.values(quickWinsState).filter(Boolean).length;
  const quickWinsTotal = data?.quickWinsSrc?.length || 0;
  const auditPages = data?.pages || [];
  const observedFindings = buildObservedFindings(auditPages);
  const generatedFindings = data?.seoProblems || [];
  const allFindings = [...observedFindings, ...generatedFindings];
  const findingMatches = finding => findingFilter === "all" ||
    (findingFilter === "critical" && ["critical", "high"].includes(finding.severity)) ||
    (findingFilter === "medium" && finding.severity === "medium") ||
    (findingFilter === "low" && ["low", "good"].includes(finding.severity));
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const keyFindings = allFindings.filter(findingMatches).sort((a, b) => (priorityOrder[a.severity] ?? 4) - (priorityOrder[b.severity] ?? 4)).slice(0, 3);
  const countSeverity = values => allFindings.filter(finding => values.includes(finding.severity)).length;
  const actionPlan = data?.actionPlan || [];
  const report = t.report;

  return (
    <div style={{ fontFamily: DS.fontSans, color: DS.text, background: DS.bg, minHeight: "100vh" }}>
      <style>{`
        @import url('https://fonts.bunny.net/css?family=neue-montreal:400,500,600,700&display=swap');
        *{box-sizing:border-box;}
        body{margin:0;}
        a{color:${DS.accentInk};text-decoration:none;}
        a:hover{color:${DS.black};text-decoration:underline;}
        ::selection{background:${DS.accent};color:${DS.black};}
        input:focus-visible,button:focus-visible,a:focus-visible{outline:2px solid ${DS.accentInk};outline-offset:2px;}
        .aurum-framing{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:26px;}
        @media (max-width:640px){.aurum-framing{grid-template-columns:repeat(2,1fr);}}
        @media (max-width:420px){.aurum-framing{grid-template-columns:1fr;}}
        .aurum-benchmark-row{display:flex;align-items:center;gap:16px;}
        @media (max-width:560px){.aurum-benchmark-row{flex-direction:column;align-items:flex-start;gap:6px;}.aurum-benchmark-row .aurum-bm-name{width:auto !important;}.aurum-benchmark-row .aurum-bm-bar{width:100%;}}
        .aurum-cta-actions{display:flex;gap:11px;justify-content:center;flex-wrap:wrap;align-items:center;}
        @media (max-width:480px){.aurum-cta-actions{flex-direction:column;width:100%;}.aurum-cta-actions button{width:100%;}}
        .aurum-container{max-width:1200px;margin:0 auto;padding-left:48px;padding-right:48px;}
        @media (max-width:640px){.aurum-container{padding-left:20px;padding-right:20px;}}
        .aurum-grid-6{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;}
        @media (max-width:760px){.aurum-grid-6{grid-template-columns:repeat(3,1fr);}}
        @media (max-width:480px){.aurum-grid-6{grid-template-columns:repeat(2,1fr);}}
        .aurum-grid-2{display:grid;grid-template-columns:1fr 1fr;gap:20px;}
        @media (max-width:760px){.aurum-grid-2{grid-template-columns:1fr;}}
        .aurum-strategic-grid{display:grid;grid-template-columns:1fr 1fr;}
        .aurum-strategic-cell{border-right:1px solid #2B2829;border-bottom:1px solid #2B2829;}
        .aurum-strategic-cell:nth-child(2n){border-right:none;}
        .aurum-strategic-cell:nth-last-child(-n+2){border-bottom:none;}
        @media (max-width:640px){
          .aurum-strategic-grid{grid-template-columns:1fr;}
          .aurum-strategic-cell{border-right:none;}
          .aurum-strategic-cell:nth-last-child(-n+2){border-bottom:1px solid #2B2829;}
          .aurum-strategic-cell:last-child{border-bottom:none;}
        }
        .aurum-navbar-row{flex-wrap:wrap;row-gap:8px;}
        .aurum-navbar-attr{display:block;}
        @media (max-width:480px){.aurum-navbar-attr{display:none;}}
        .aurum-hero-title{font-size:44px;}
        @media (max-width:480px){.aurum-hero-title{font-size:30px;}}
        .aurum-input-card{padding:36px;}
        @media (max-width:480px){.aurum-input-card{padding:24px;}}
        .aurum-cta-card{padding:40px 30px;padding-top:64px;padding-bottom:64px;}
        @media (max-width:600px){.aurum-cta-card{padding-left:20px;padding-right:20px;padding-top:40px;padding-bottom:40px;}}
        .aurum-cta-cloud{display:block;}
        @media (max-width:700px){.aurum-cta-cloud{display:none;}}
        .aurum-audit-section{scroll-margin-top:24px;}
        .aurum-audit-heading{font-family:${DS.fontDisplay};font-style:italic;font-size:24px;color:${DS.black};margin:0 0 6px;}
        .aurum-audit-subtle{font-size:12px;line-height:1.55;color:${DS.textMuted};}
        .aurum-audit-card{background:#fff;border:1px solid ${DS.stroke};border-radius:12px;padding:20px 22px;}
        .aurum-audit-kv{display:grid;grid-template-columns:minmax(120px,190px) 1fr;gap:12px;padding:9px 0;border-bottom:1px solid #F0EFEC;font-size:12px;overflow-wrap:anywhere;}
        .aurum-audit-kv:last-child{border-bottom:0;}
        .aurum-audit-kv>span:first-child{color:#77716F;}
        .aurum-audit-heading-list{display:grid;gap:5px;margin:12px 0;font-size:12px;}
        .aurum-audit-filters{display:flex;flex-wrap:wrap;gap:7px;margin:16px 0;}
        .aurum-audit-filters button{border:1px solid ${DS.stroke};border-radius:999px;background:#fff;padding:7px 13px;color:${DS.text};font-size:11px;cursor:pointer;}
        .aurum-audit-filters button[aria-pressed="true"]{background:${DS.black};color:#fff;}
        .aurum-audit-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:18px 0;}
        .aurum-audit-stat{background:#fff;border:1px solid ${DS.stroke};border-radius:10px;padding:13px 15px;}
        .aurum-audit-stat b{display:block;font-family:${DS.fontDisplay};font-size:25px;color:${DS.black};}
        .aurum-audit-stat span{font-size:10px;color:${DS.textMuted};text-transform:uppercase;letter-spacing:.05em;}
        .aurum-audit-detail{background:#fff;border:1px solid ${DS.stroke};border-radius:12px;margin:10px 0;overflow:hidden;}
        .aurum-audit-detail summary{padding:15px 18px;cursor:pointer;font-weight:600;font-size:13px;}
        .aurum-audit-detail-body{padding:0 18px 16px;}
        .aurum-audit-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;}
        .aurum-audit-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
        .aurum-audit-bar{height:8px;background:#EEEDEA;border-radius:99px;overflow:hidden;margin:8px 0 14px;}
        .aurum-audit-bar>i{display:block;height:100%;background:${DS.accent};border-radius:inherit;}
        .aurum-audit-kanban{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
        .aurum-audit-lane{background:#F2F1EF;border-radius:12px;padding:12px;}
        .aurum-audit-task{background:white;border:1px solid ${DS.stroke};border-radius:9px;padding:13px;margin-top:9px;}
        .aurum-audit-task b{display:block;font-size:12px;margin-bottom:5px;}
        .aurum-audit-task p{font-size:11px;line-height:1.5;color:${DS.textMuted};margin:0 0 8px;}
        .aurum-audit-pill{display:inline-block;background:${DS.secondary};color:${DS.accentInk};padding:3px 8px;border-radius:999px;font-size:9px;font-weight:600;margin:2px 4px 2px 0;}
        .aurum-audit-warning{background:#F0FAE8;border:1px solid #D7EDC8;border-radius:9px;padding:13px 15px;font-size:12px;line-height:1.55;color:#3E5B32;}
        .aurum-audit-evidence{margin-top:9px;font-size:10px;color:#77716F;overflow-wrap:anywhere;}
        @media(max-width:760px){.aurum-audit-grid,.aurum-audit-grid3,.aurum-audit-kanban{grid-template-columns:1fr;}.aurum-audit-stats{grid-template-columns:repeat(2,minmax(0,1fr));}.aurum-audit-kv{grid-template-columns:1fr;gap:3px;}}
        @media print{@page{size:A4;margin:13mm;}body{background:#fff!important;color:#1D1A1B!important;-webkit-print-color-adjust:exact;print-color-adjust:exact;}.aurum-navbar,.aurum-screen-only,.aurum-cta-card,.aurum-framing{display:none!important;}.aurum-container{max-width:none!important;padding-left:0!important;padding-right:0!important;}.aurum-audit-card,.aurum-audit-detail,.aurum-audit-stat,.aurum-audit-task,.aurum-strategic-cell{break-inside:avoid;page-break-inside:avoid;box-shadow:none!important;}details>*{display:block!important;}details:not([open])>*{display:block!important;}.aurum-audit-filters{display:none!important;}button{display:none!important;}a{color:#377512!important;text-decoration:none!important;}}
      `}</style>

      {/* NAVBAR */}
      <div className="aurum-navbar" style={{ background: DS.black }}>
        <div className="aurum-container aurum-navbar-row" style={{ paddingTop: 18, paddingBottom: 18, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: DS.accent, flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#fff", letterSpacing: "-0.01em" }}>SEO &amp; Design Audit</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)" }}>AI-powered analysis</div>
            </div>
            <div className="aurum-navbar-attr" style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", borderLeft: "1px solid rgba(255,255,255,0.15)", paddingLeft: 12, marginLeft: 2 }}>By Aurum Studio</div>
          </div>
          <div style={{ display: "flex", gap: 2, background: "rgba(255,255,255,0.08)", borderRadius: 999, padding: 3 }}>
            <button onClick={() => setLang("es")} style={{ background: lang === "es" ? DS.accent : "transparent", color: lang === "es" ? "#1D1A1B" : "rgba(255,255,255,0.5)", border: "none", borderRadius: 999, padding: "5px 12px", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>ES</button>
            <button onClick={() => setLang("en")} style={{ background: lang === "en" ? DS.accent : "transparent", color: lang === "en" ? "#1D1A1B" : "rgba(255,255,255,0.5)", border: "none", borderRadius: 999, padding: "5px 12px", fontSize: 11, fontWeight: lang === "en" ? 600 : 400, cursor: "pointer" }}>EN</button>
          </div>
        </div>
      </div>

      {/* HOME */}
      {view === "home" && (
        <>
          <div style={{ position: "relative", minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "64px 20px", overflow: "hidden" }}>
            <div style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "space-between", padding: "0 8%", pointerEvents: "none" }}>
              <div style={{ width: 1, background: DS.gridLine }} />
              <div style={{ width: 1, background: DS.gridLine }} />
            </div>
            <div style={{ position: "relative", maxWidth: 600, width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ textAlign: "center", position: "relative" }}>
                <span style={{ display: "inline-block", background: DS.secondary, color: "#5C5658", fontSize: 13, fontWeight: 400, padding: "6px 16px", borderRadius: 999, marginBottom: 20 }}>{t.aiPowered}</span>
                <div className="aurum-hero-title" style={{ fontFamily: DS.fontDisplay, fontStyle: "italic", fontWeight: 400, lineHeight: 1.1, color: "#1D1A1B", letterSpacing: "-0.01em", marginBottom: 20 }}>{t.heroTitle}</div>
                <div style={{ fontSize: 16, lineHeight: 1.6, color: "#5C5658", maxWidth: 440, margin: "0 auto 36px" }}>{t.heroSubtitle}</div>
              </div>
              <div className="aurum-input-card" style={{ background: "#fff", border: `1px solid ${DS.stroke}`, borderRadius: 12, boxShadow: "0 1px 3px rgba(29,26,27,0.06), 0 4px 16px rgba(29,26,27,0.04)" }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "#5C5658", marginBottom: 10 }}>{t.urlLabel}</div>
                <input
                  type="text" placeholder={t.placeholder} value={url}
                  onChange={e => { setUrl(e.target.value); setUrlError(null); }}
                  onKeyDown={e => e.key === "Enter" && onSubmit()}
                  style={{ width: "100%", padding: "14px 16px", border: `1.5px solid ${urlError ? DS.scoreBad : DS.stroke}`, borderRadius: 8, fontSize: 15, fontFamily: DS.fontSans, color: "#1D1A1B", background: DS.bg, marginBottom: 8 }}
                />
                {urlError && <div style={{ fontSize: 12, color: "#C62828", marginBottom: 8 }}>{urlError}</div>}
                <button onClick={onSubmit} style={{ width: "100%", marginTop: 8, background: DS.accent, color: "#1D1A1B", border: "none", borderRadius: 4, padding: "14px 24px", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>{t.runAudit}</button>
              </div>
              <div className="aurum-framing">
                {t.framing.map(fi => (
                  <div key={fi.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center" }}>
                    <Icon name={fi.icon} size={20} color="#1D1A1B" />
                    <div style={{ fontSize: 13, color: "#474244" }}>{fi.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="aurum-container" style={{ paddingTop: 24, paddingBottom: 24, textAlign: "center", fontSize: 12, color: "#5C5658" }}>{t.homeFooter}</div>
        </>
      )}

      {/* LOADING */}
      {view === "loading" && (
        <div style={{ minHeight: "70vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 20px" }}>
          <div style={{ width: "100%", maxWidth: 460, display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ textAlign: "center", fontSize: 14, color: "#474244" }}>{t.auditing} <span style={{ fontWeight: 600, color: "#1D1A1B" }}>{auditUrl}</span></div>
            <div style={{ height: 6, borderRadius: 999, background: DS.stroke, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(Math.min(loadingPhaseIndex, t.phases.length - 1) / (t.phases.length - 1)) * 100}%`, background: DS.accent, transition: "width 0.4s ease" }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {t.phases.map((label, i) => {
                const done = i < loadingPhaseIndex;
                const current = i === loadingPhaseIndex;
                return (
                  <div key={label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 20, height: 20, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: done ? "rgba(150,255,88,0.20)" : "transparent", border: current ? `2px solid ${DS.accent}` : done ? "none" : `1.5px solid ${DS.stroke}` }}>
                      {done && <Icon name="check" size={14} color={DS.accentInk} />}
                    </div>
                    <div style={{ fontSize: 13, color: done || current ? "#1D1A1B" : "#5C5658", fontWeight: current ? 600 : 400 }}>{label}{current ? "…" : ""}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ERROR-LIKE */}
      {isErrorLike && errorDef && (
        <div style={{ minHeight: "70vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 20px" }}>
          <div style={{ maxWidth: 440, width: "100%", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#FDEDED", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name={errorDef.icon} size={24} color="#C62828" />
            </div>
            <div style={{ fontSize: 19, fontWeight: 600, color: "#1D1A1B" }}>{errorDef.title}</div>
            <div style={{ fontSize: 14, color: "#5C5658", lineHeight: 1.5 }}>{errorDef.text}</div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 6 }}>
              <button onClick={errorDef.action} style={view === "rate-limit" ? accentBtn : outlineBtn}>{errorDef.primary}</button>
            </div>
          </div>
        </div>
      )}

      {/* RESULTS / PARTIAL */}
      {isResultsLike && data && (
        <>
          {view === "partial" && (
            <div className="aurum-container" style={{ paddingTop: 24 }}>
              <div style={{ background: "#FDF3E7", border: "1px solid #E86A1C", borderRadius: 8, padding: "14px 18px", display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{ flexShrink: 0, marginTop: 1 }}><Icon name="triangle-alert" size={20} color="#E86A1C" /></div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#1D1A1B" }}>{t.partialTitle}</div>
                  <div style={{ fontSize: 13, color: "#474244", marginTop: 4, lineHeight: 1.5 }}>{t.partialText}</div>
                </div>
              </div>
            </div>
          )}

          <div className="aurum-container" style={{ paddingTop: 32 }}>
            <div style={{ background: "#fff", border: `1px solid ${DS.stroke}`, borderRadius: 12, boxShadow: "0 1px 3px rgba(29,26,27,0.06), 0 4px 16px rgba(29,26,27,0.04)", padding: "24px 28px", display: "flex", alignItems: "flex-end", gap: 16, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "#5C5658", marginBottom: 8 }}>{t.urlLabel}</div>
                <input
                  type="text" value={url} placeholder={data.site} onChange={e => setUrl(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && onSubmit()}
                  style={{ width: "100%", padding: "12px 16px", border: `1.5px solid ${DS.stroke}`, borderRadius: 8, fontSize: 14, fontFamily: DS.fontSans, color: "#1D1A1B", background: DS.bg }}
                />
              </div>
              <button onClick={onSubmit} style={{ background: DS.accent, color: "#1D1A1B", border: "none", borderRadius: 4, padding: "13px 22px", fontSize: 14, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>{t.runAudit}</button>
            </div>
          </div>

          <div className="aurum-container" style={{ paddingTop: 32 }}>
            <div style={{ background: DS.surfaceDark, borderRadius: 12, padding: "28px 30px", color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 28, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 9.5, letterSpacing: "0.11em", textTransform: "uppercase", color: "rgba(255,255,255,0.45)" }}>{t.auditComplete}</div>
                <div style={{ fontFamily: DS.fontDisplay, fontStyle: "italic", fontWeight: 400, fontSize: 27, color: "#fff", marginTop: 9, letterSpacing: "-0.01em", wordBreak: "break-word" }}>{data.site}</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginTop: 7 }}>{t.platform}: <span style={{ color: "#fff", fontWeight: 600 }}>{data.platform || "—"}</span></div>
                <button className="aurum-screen-only" onClick={printReport} style={{ marginTop: 14, background: DS.accent, color: DS.black, border: "none", borderRadius: 999, padding: "9px 16px", fontWeight: 600, cursor: "pointer" }}>{t.ctaExport}</button>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 18, flexShrink: 0, background: "#232021", border: `1px solid ${scoreColor}`, borderRadius: 11, padding: "13px 20px" }}>
                <div style={{ width: 88, height: 88, borderRadius: "50%", flexShrink: 0, background: `conic-gradient(${scoreColor} ${Math.round(gaugePct * 360)}deg, #332F30 0deg)`, display: "flex", alignItems: "center", justifyContent: "center", padding: 8 }} aria-hidden="true">
                  <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: "#232021", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
                    <div style={{ fontSize: 25, fontWeight: 700, color: scoreColor, lineHeight: 1, letterSpacing: "-0.02em" }}>
                      {data.score}
                      <span style={{ display: "block", fontSize: 8.5, color: "rgba(255,255,255,0.45)", fontWeight: 400, marginTop: 2 }}>/ 100</span>
                    </div>
                  </div>
                </div>
                <div style={{ width: 1, height: 38, background: "#3D3A3B" }} />
                <div style={{ fontSize: 11.5, fontWeight: 600, color: "#fff", lineHeight: 1.35 }}>{t.seoScore}<br />{t.seoScoreLine2}</div>
              </div>
            </div>
          </div>

          <div className="aurum-container aurum-grid-6" style={{ paddingTop: 32 }}>
            {data.statusChips.map(sc => {
              const pill = STATUS_PILL[sc.status] || STATUS_PILL.good;
              return (
                <div key={sc.key} style={{ background: "#fff", border: `1px solid ${DS.stroke}`, borderRadius: 11, padding: "14px 15px" }}>
                  <div style={{ fontSize: 10.5, color: "#8F8B87", marginBottom: 5 }}>{sc.label}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "#1D1A1B", marginBottom: 10 }}>{sc.value}</div>
                  <span style={{ display: "inline-block", fontSize: 10, fontWeight: 600, padding: "3px 9px", borderRadius: 20, background: pill.bg, color: pill.fg }}>{pill.label}</span>
                </div>
              );
            })}
          </div>

          <div className="aurum-container" style={{ paddingTop: 28 }}>
            <div className="aurum-audit-filters" role="group" aria-label="Filtrar hallazgos por gravedad">
              {[["all", "Todos"], ["critical", "Críticos"], ["medium", "Medios"], ["low", "Correctos"]].map(([value, label]) => (
                <button key={value} type="button" aria-pressed={findingFilter === value} onClick={() => setFindingFilter(value)}>{label}</button>
              ))}
            </div>
          </div>

          <div className="aurum-container aurum-audit-section" style={{ paddingTop: 20 }}>
            <div className="aurum-audit-grid3">
              {keyFindings.map((finding, index) => <article className="aurum-audit-card" key={`${finding.evidenceUrl || "report"}-${finding.title}-${index}`}><span className="aurum-audit-pill">Prioridad {finding.severity || "media"}</span><h3 style={{ fontSize: 15, margin: "8px 0 5px" }}>{finding.title}</h3><p className="aurum-audit-subtle" style={{ margin: 0 }}>{finding.description}</p>{finding.evidenceUrl && <div className="aurum-audit-evidence">Página: {finding.evidenceUrl}{finding.evidence ? ` · ${finding.evidence}` : ""}</div>}</article>)}
            </div>
            <div style={{ borderLeft: `3px solid ${DS.accentInk}`, padding: "12px 17px", marginTop: 17, fontFamily: DS.fontDisplay, fontStyle: "italic", fontSize: 19, lineHeight: 1.4, color: DS.black }}>
              El índice de {data.score}/100 resume señales del rastreo, no posiciones ni resultados de negocio. Se observaron {observedFindings.length} incidencias medibles; las recomendaciones de IA quedan vinculadas a las URLs y evidencias incluidas en el informe.
            </div>
          </div>

          <div className="aurum-container aurum-grid-2" style={{ paddingTop: 56 }}>
            <div style={{ background: "#fff", border: `1px solid ${DS.stroke}`, borderRadius: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "18px 24px", borderBottom: `1px solid ${DS.stroke}` }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: DS.secondary, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="info" size={13} color="#1D1A1B" /></div>
                <div style={{ fontFamily: DS.fontDisplay, fontStyle: "italic", fontSize: 16.5, color: "#1D1A1B" }}>{t.secSEO}</div>
              </div>
              {(data.seoProblems || []).filter(findingMatches).map((p, i) => {
                const sev = SEVERITY[p.severity] || SEVERITY.low;
                return (
                  <div key={i} style={{ padding: "17px 24px", borderBottom: "1px solid #F0EFEC", display: "flex", gap: 14 }}>
                    <div style={{ flexShrink: 0, width: 72 }}><span style={{ display: "inline-block", fontSize: 10, fontWeight: 600, padding: "3.5px 9px", borderRadius: 20, background: sev.bg, color: sev.fg }}>{sev.label}</span></div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#1D1A1B", marginBottom: 5, lineHeight: 1.4 }}>{p.title}</div>
                      <div style={{ fontSize: 12.5, color: "#5C5658", lineHeight: 1.55 }}>{p.description}</div>
                      {p.evidenceUrl && <div className="aurum-audit-evidence">Evidencia observada: <a href={p.evidenceUrl} target="_blank" rel="noreferrer">{p.evidenceUrl}</a>{p.evidence ? ` · ${p.evidence}` : ""}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ background: "#fff", border: `1px solid ${DS.stroke}`, borderRadius: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "18px 24px", borderBottom: `1px solid ${DS.stroke}` }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: DS.secondary, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="pencil" size={13} color="#1D1A1B" /></div>
                <div style={{ fontFamily: DS.fontDisplay, fontStyle: "italic", fontSize: 16.5, color: "#1D1A1B" }}>{t.secDesign}</div>
              </div>
              <div className="aurum-audit-subtle" style={{ padding: "12px 24px 0" }}>{report.designNote}</div>
              {(data.designImprovements || []).map((d, i) => (
                <div key={i} style={{ padding: "17px 24px", borderBottom: "1px solid #F0EFEC" }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "#1D1A1B", marginBottom: 5, lineHeight: 1.4 }}>{d.title}</div>
                  <div style={{ fontSize: 12.5, color: "#5C5658", lineHeight: 1.55 }}>{d.description}</div>
                  {d.impactNote && <span style={{ display: "inline-block", marginTop: 10, background: "#EAFBE0", color: "#2E6B1F", fontSize: 10.5, fontWeight: 600, padding: "4px 10px", borderRadius: 5 }}>↑ {d.impactNote}</span>}
                  {d.evidenceUrl && <div className="aurum-audit-evidence">Evidencia observada: <a href={d.evidenceUrl} target="_blank" rel="noreferrer">{d.evidenceUrl}</a>{d.evidence ? ` · ${d.evidence}` : ""}</div>}
                </div>
              ))}
            </div>
          </div>

          <div className="aurum-container" style={{ paddingTop: 56 }}>
            <div style={{ background: DS.black, borderRadius: 14, overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "22px 26px", borderBottom: "1px solid #2B2829" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: DS.accent, color: "#1D1A1B", fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", padding: "5px 10px", borderRadius: 999 }}><Icon name="zap" size={11} color="#1D1A1B" /> {t.convBadge}</span>
                <div style={{ fontFamily: DS.fontDisplay, fontStyle: "italic", fontSize: 18, color: "#fff" }}>{t.convTitle}</div>
              </div>
              <div className="aurum-strategic-grid">
                {data.strategic.map((sg, i) => (
                  <div key={i} className="aurum-strategic-cell" style={{ padding: "22px 26px", display: "flex", gap: 14 }}>
                    <div style={{ flexShrink: 0, width: 22, height: 22, borderRadius: 5, background: DS.accent, color: "#1D1A1B", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{sg.order || i + 1}</div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", marginBottom: 5, lineHeight: 1.4 }}>{sg.title}</div>
                      <div style={{ fontSize: 12.5, color: "#918D8B", lineHeight: 1.55 }}>{sg.description}</div>
                      {sg.evidenceUrl && <div className="aurum-audit-evidence" style={{ color: "#C4C0BE" }}>Evidencia: {sg.evidenceUrl}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="aurum-container aurum-grid-2" style={{ paddingTop: 56 }}>
            <div style={{ background: "#fff", border: `1px solid ${DS.stroke}`, borderRadius: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "18px 24px", borderBottom: `1px solid ${DS.stroke}` }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: DS.secondary, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="settings" size={13} color="#1D1A1B" /></div>
                <div style={{ fontFamily: DS.fontDisplay, fontStyle: "italic", fontSize: 16.5, color: "#1D1A1B" }}>{t.secStruct}</div>
              </div>
              {data.pageStructureRecs.map((r, i) => (
                <div key={i} style={{ padding: "17px 24px", borderBottom: "1px solid #F0EFEC" }}>
                  <div style={{ display: "flex", gap: 13, alignItems: "flex-start" }}>
                    <span style={{ flexShrink: 0, fontFamily: "monospace", fontSize: 10, fontWeight: 500, color: "#6E6A68", background: "#F0EFEC", borderRadius: 4, padding: "4px 7px", minWidth: 38, textAlign: "center" }}>{r.tag}</span>
                    <div style={{ fontSize: 13, color: "#1D1A1B", lineHeight: 1.5, fontWeight: 500 }}>{r.problem}</div>
                  </div>
                  <div style={{ marginTop: 9, paddingLeft: 51, display: "flex", gap: 8, fontSize: 12.5, lineHeight: 1.55, color: DS.accentInk, fontWeight: 500 }}>
                    <span>→</span><b style={{ fontWeight: 600 }}>{r.fix}</b>
                  </div>
                  {r.evidenceUrl && <div className="aurum-audit-evidence">Evidencia observada: {r.evidenceUrl}{r.evidence ? ` · ${r.evidence}` : ""}</div>}
                </div>
              ))}
            </div>
            <div style={{ background: "#fff", border: `1px solid ${DS.stroke}`, borderRadius: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "18px 24px", borderBottom: `1px solid ${DS.stroke}` }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: DS.secondary, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="zap" size={13} color="#1D1A1B" /></div>
                <div style={{ fontFamily: DS.fontDisplay, fontStyle: "italic", fontSize: 16.5, color: "#1D1A1B", flex: 1 }}>{t.secWins}</div>
                {quickWinsTotal > 0 && (
                  <span style={{ fontSize: 11, fontWeight: 600, color: "#3C7A2A", background: "#EAFBE0", padding: "3px 9px", borderRadius: 999 }}>{quickWinsDone}/{quickWinsTotal}</span>
                )}
              </div>
              {data.quickWinsSrc.map(qw => {
                const done = !!quickWinsState[qw.id];
                return (
                  <label key={qw.id} style={{ padding: "16px 24px", borderBottom: "1px solid #F0EFEC", display: "flex", gap: 13, cursor: "pointer" }}>
                    <input type="checkbox" checked={done} onChange={() => toggleQuickWin(qw.id)} style={{ position: "absolute", opacity: 0, width: 15, height: 15, marginTop: 2 }} />
                    <div style={{ flexShrink: 0, width: 15, height: 15, marginTop: 2, borderRadius: 4, border: done ? "none" : "1.5px solid #CFCDC9", background: done ? DS.accent : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: "#1D1A1B", marginBottom: 4, lineHeight: 1.45, textDecoration: done ? "line-through" : "none" }}>{qw.title}</div>
                      <div style={{ fontSize: 12, color: "#5C5658", lineHeight: 1.5 }}>{qw.description}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {hasBenchmark && (
            <div className="aurum-container" style={{ paddingTop: 56 }}>
              <div style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "#474244", fontWeight: 500, marginBottom: 6 }}>{t.benchmarkTitle}</div>
              <div style={{ fontSize: 12, color: "#5C5658", marginBottom: 24 }}>{t.benchmarkSubtitle}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {benchmarkRows.map((br, i) => (
                  <div key={i} className="aurum-benchmark-row">
                    <div className="aurum-bm-name" style={{ width: 170, fontSize: 13, fontWeight: br.isYou ? 600 : 400, color: "#1D1A1B", flexShrink: 0 }}>{br.name}</div>
                    <div className="aurum-bm-bar" style={{ flex: 1, height: 22, background: "#F1EFE8", borderRadius: 4, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${(br.score / maxScore) * 100}%`, background: br.isYou ? DS.accent : "#B4B2A9", borderRadius: 4 }} />
                    </div>
                    <div style={{ width: 32, fontFamily: "monospace", fontSize: 13, color: "#1D1A1B", textAlign: "right" }}>{br.score}</div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 11, color: "#5C5658", marginTop: 14 }}>{t.benchmarkFootnote}</div>
            </div>
          )}

          <div className="aurum-container aurum-audit-section" style={{ paddingTop: 64 }}>
            <section aria-labelledby="audit-overview-title">
              <h2 id="audit-overview-title" className="aurum-audit-heading">{report.pages}: {data.crawl?.pageCount || auditPages.length}</h2>
              <p className="aurum-audit-subtle">{data.scoreMethod} {report.approximate}</p>
              <div className="aurum-audit-stats">
                <div className="aurum-audit-stat"><b>{allFindings.length}</b><span>Hallazgos con evidencia</span></div>
                <div className="aurum-audit-stat"><b style={{ color: "#C43A5A" }}>{countSeverity(["critical", "high"])}</b><span>Prioridad alta</span></div>
                <div className="aurum-audit-stat"><b style={{ color: "#9E7C15" }}>{countSeverity(["medium"])}</b><span>Prioridad media</span></div>
                <div className="aurum-audit-stat"><b style={{ color: DS.accentInk }}>{countSeverity(["low", "good"])}</b><span>Prioridad baja</span></div>
              </div>
              <div className="aurum-audit-grid3">
                {(data.auditAreas || []).map(area => <div className="aurum-audit-card" key={area.key}><div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><b>{area.label}</b><b>{area.score}/100</b></div><div className="aurum-audit-bar"><i style={{ width: `${area.score}%` }} /></div><div className="aurum-audit-subtle">Peso {area.weight}% · {area.basis}</div></div>)}
              </div>
              <div className="aurum-audit-filters" role="group" aria-label="Filtrar hallazgos por gravedad">
                {[["all", "Todos"], ["critical", "Críticos"], ["medium", "Medios"], ["low", "Correctos"]].map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={findingFilter === value} onClick={() => setFindingFilter(value)}>{label}</button>
                ))}
              </div>
            </section>

            <section className="aurum-audit-section" style={{ paddingTop: 30 }} aria-labelledby="audit-pages-title">
              <h2 id="audit-pages-title" className="aurum-audit-heading">{report.onPage}</h2>
              <p className="aurum-audit-subtle">Se inspeccionaron las páginas internas accesibles encontradas desde la URL inicial y el sitemap. Las estimaciones de palabras se calculan sobre texto extraído, no sobre medición de indexación de Google.</p>
              {auditPages.map((page, index) => {
                const headings = page.headings || [];
                const filtered = observedFindings.filter(finding => finding.evidenceUrl === page.url && findingMatches(finding));
                return (
                  <details className="aurum-audit-detail" key={page.url} open={index === 0}>
                    <summary>{page.url} · HTTP {page.status}</summary>
                    <div className="aurum-audit-detail-body">
                      <div className="aurum-audit-kv"><span>{report.title} · {page.titleLength || 0} caracteres</span><b>{formatAuditValue(page.title, "No encontrado")}</b></div>
                      <div className="aurum-audit-kv"><span>{report.description} · {page.descriptionLength || 0} caracteres</span><b>{formatAuditValue(page.description, "No encontrada")}</b></div>
                      <div className="aurum-audit-kv"><span>{report.canonical}</span><b>{formatAuditValue(page.canonical, "No encontrado en HTML")}</b></div>
                      <div className="aurum-audit-kv"><span>{report.robots}</span><b>{formatAuditValue(page.metaRobots)}</b></div>
                      <div className="aurum-audit-kv"><span>Schema</span><b>{Array.isArray(page.schema) ? page.schema.join(", ") || "Detectado, pero no se extrajo @type" : page.schema}</b></div>
                      <div className="aurum-audit-grid3" style={{ marginTop: 12 }}>
                        <div className="aurum-audit-card"><span className="aurum-audit-subtle">{report.h1}</span><b style={{ display: "block", marginTop: 5 }}>{headings.filter(item => item.level === 1).map(item => item.text).join(" · ") || "No encontrado"}</b><div className="aurum-audit-subtle">{page.h1Count} H1 detectado(s)</div></div>
                        <div className="aurum-audit-card"><span className="aurum-audit-subtle">{report.words}</span><b style={{ display: "block", marginTop: 5 }}>{page.wordCountEstimate}</b></div>
                        <div className="aurum-audit-card"><span className="aurum-audit-subtle">{report.images}</span><b style={{ display: "block", marginTop: 5 }}>{page.imageCount}</b><div className="aurum-audit-subtle">{page.imagesWithoutAlt} {report.alt}</div></div>
                      </div>
                      <div className="aurum-audit-heading-list"><b>{report.headings}</b>{headings.map((item, i) => <div key={`${item.level}-${i}`} style={{ paddingLeft: Math.max(0, item.level - 1) * 14 }}>H{item.level} · {item.text}</div>)}</div>
                      {(page.keywordTerms || []).length > 0 && <details style={{ margin: "10px 0" }}><summary style={{ cursor: "pointer", fontSize: 11 }}>Términos recurrentes del texto · densidad mecánica aproximada</summary><div className="aurum-audit-subtle">Frecuencia automática del texto extraído; puede incluir contenido repetido de navegación. No representa una keyword objetivo ni mide oportunidad de posicionamiento.</div><div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 7 }}>{page.keywordTerms.map(item => <span className="aurum-audit-pill" key={item.term}>{item.term} · {item.count} · {item.approximateDensityPercent}%</span>)}</div></details>}
                      <div className="aurum-audit-subtle">{page.internalLinkCount} {report.links} · {page.externalLinkCount} enlaces externos · {page.scriptCount} referencias script · {page.htmlBytesApprox} bytes HTML aprox.</div>
                      {(page.internalLinks || []).length > 0 && <details style={{ marginTop: 10 }}><summary style={{ cursor: "pointer", fontSize: 11 }}>Muestras de enlaces internos y textos ancla</summary><ul style={{ fontSize: 10, overflowWrap: "anywhere" }}>{page.internalLinks.slice(0, 12).map((link, linkIndex) => <li key={`${link.url}-${linkIndex}`}><a href={link.url} target="_blank" rel="noreferrer">{link.text || "(sin texto ancla)"}</a> · {link.url}</li>)}</ul></details>}
                      {filtered.map(finding => <div className="aurum-audit-warning" key={finding.id} style={{ marginTop: 9 }}><b>{finding.title}</b> · {finding.description}<div className="aurum-audit-evidence">Evidencia: {finding.evidenceUrl}</div></div>)}
                    </div>
                  </details>
                );
              })}
            </section>

            <section className="aurum-audit-section" style={{ paddingTop: 34 }} aria-labelledby="audit-technical-title">
              <h2 id="audit-technical-title" className="aurum-audit-heading">{report.technical}</h2>
              <div className="aurum-audit-grid">
                <div className="aurum-audit-card">
                  <h3 style={{ marginTop: 0 }}>robots.txt y sitemap</h3>
                  <div className="aurum-audit-kv"><span>robots.txt</span><b>{data.technical?.robots?.available ? `HTTP ${data.technical.robots.status}` : report.unavailable}</b></div>
                  <div className="aurum-audit-kv"><span>Reglas Disallow</span><b>{data.technical?.robots?.disallowRules ?? "No verificable"}</b></div>
                  {data.technical?.robots?.disallowPaths?.length > 0 && <div className="aurum-audit-kv"><span>Rutas bloqueadas (muestra)</span><b>{data.technical.robots.disallowPaths.join(", ")}</b></div>}
                  <div className="aurum-audit-kv"><span>Sitemap declarado</span><b>{data.technical?.robots?.declaresSitemap ? "Sí" : data.technical?.robots?.available ? "No" : "No verificable"}</b></div>
                  <div className="aurum-audit-kv"><span>Sitemap accesible</span><b>{data.technical?.sitemap?.available ? `Sí · ${data.technical.sitemap.urlCount} ${data.technical.sitemap.isIndex ? "mapas/URL(s)" : "URL(s)"}` : formatAuditValue(data.technical?.sitemap?.status, "No verificable")}</b></div>
                </div>
                <div className="aurum-audit-card">
                  <h3 style={{ marginTop: 0 }}>Cabeceras y límites de rastreo</h3>
                  {Object.entries(data.technical?.securityHeaders || {}).filter(([key]) => key !== "source").map(([key, value]) => <div className="aurum-audit-kv" key={key}><span>{key}</span><b>{value ? "Detectada" : "No detectada en la respuesta consultada"}</b></div>)}
                  <p className="aurum-audit-subtle">{data.technical?.brokenLinks} {data.technical?.duplicateContent}</p>
                </div>
              </div>
            </section>

            <section className="aurum-audit-section" style={{ paddingTop: 34 }} aria-labelledby="audit-performance-title">
              <h2 id="audit-performance-title" className="aurum-audit-heading">{report.performance}</h2>
              <div className="aurum-audit-grid">
                <div className="aurum-audit-card"><h3 style={{ marginTop: 0 }}>Puntuación arquitectónica: {data.performance?.score ?? "—"}/100</h3><p className="aurum-audit-subtle">{data.performance?.scoreType} {report.noVitals}</p>
                  {(data.auditAreas || []).filter(area => area.key === "performance").map(area => <div key={area.key}><div className="aurum-audit-subtle">{area.basis}</div><div className="aurum-audit-bar"><i style={{ width: `${area.score}%` }} /></div></div>)}
                  <div className="aurum-audit-kv"><span>{report.scripts}</span><b>{data.performance?.totalScriptReferences ?? "—"}</b></div>
                  <div className="aurum-audit-kv"><span>Dominios de scripts</span><b>{data.performance?.scriptDomains?.join(", ") || "Ninguno detectado en HTML"}</b></div>
                  <div className="aurum-audit-kv"><span>Frameworks detectados por referencias</span><b>{data.performance?.frameworkSignals?.join(", ") || "No identificados por las señales inspeccionadas"}</b></div>
                </div>
                <div className="aurum-audit-card"><h3 style={{ marginTop: 0 }}>Consentimiento, scripts y recursos</h3>
                  {(data.performance?.serviceSignals || []).map(item => <div key={item.url} style={{ borderBottom: `1px solid ${DS.stroke}`, padding: "8px 0" }}><div className="aurum-audit-subtle">{item.url}</div><div>{Object.entries(item).filter(([key]) => key !== "url").map(([key, value]) => `${key}: ${value ? "detectado" : "no detectado"}`).join(" · ")}</div></div>)}
                  {(data.performance?.renderBlocking || []).map(item => <div className="aurum-audit-kv" key={`render-${item.url}`}><span>Head · {item.url}</span><b>{item.stylesheetsInHead} hojas de estilo · {item.scriptsInHead} scripts referenciados</b></div>)}
                  {(data.performance?.htmlBytesApprox || []).map(item => <div className="aurum-audit-kv" key={`bytes-${item.url}`}><span>HTML · {item.url}</span><b>{item.bytes} bytes aprox.</b></div>)}
                  {(data.performance?.cacheControl || []).map(item => <div className="aurum-audit-kv" key={`cache-${item.url}`}><span>Cache-Control HTML · {item.url}</span><b>{item.value}</b></div>)}
                  {(data.performance?.imageFormats || []).map(item => <div className="aurum-audit-kv" key={`images-${item.url}`}><span>Referencias de formatos · {item.url}</span><b>{item.modernReferences} modernas · {item.legacyReferences} JPEG/PNG</b></div>)}
                  <p className="aurum-audit-subtle">Las referencias no prueban ejecución, coste de renderizado ni carga anterior al LCP. Cache-Control del HTML no equivale al TTL de fuentes o imágenes.</p>
                </div>
              </div>
            </section>

            <section className="aurum-audit-section" style={{ paddingTop: 34 }} aria-labelledby="audit-content-title">
              <h2 id="audit-content-title" className="aurum-audit-heading">{report.content}</h2>
              <div className="aurum-audit-card"><div className="aurum-audit-grid3">
                <div><b>Blog / contenido</b><p className="aurum-audit-subtle">{data.contentReview?.blog || "No se ha confirmado la existencia y frecuencia editorial en este rastreo."}</p></div>
                <div><b>Thin content</b><p className="aurum-audit-subtle">{data.contentReview?.thinContent || "La cantidad aproximada de texto aparece por página; la calidad no se clasifica automáticamente."}</p></div>
                <div><b>Enlazado interno</b><p className="aurum-audit-subtle">{data.contentReview?.internalLinks || "Se cuentan enlaces internos del HTML, no su calidad temática."}</p></div>
              </div></div>
            </section>

            <section className="aurum-audit-section" style={{ paddingTop: 34 }} aria-labelledby="audit-keywords-title">
              <h2 id="audit-keywords-title" className="aurum-audit-heading">{report.keywords}</h2>
              <div className="aurum-audit-warning" style={{ marginBottom: 12 }}>{report.noSearch}</div>
              {(data.keywordOpportunities || []).length ? (data.keywordOpportunities || []).map((item, index) => <div className="aurum-audit-card" key={`${item.keyword}-${index}`} style={{ marginBottom: 9 }}><b>{item.keyword}</b><div className="aurum-audit-subtle">{item.intent} · dificultad: {item.difficulty} (estimada) · demanda: {item.volume} (estimada)</div><p className="aurum-audit-subtle">{item.why}</p><div className="aurum-audit-subtle">Contenido recomendado: {item.contentType} · SERP: no validada</div></div>) : <div className="aurum-audit-card">No se generaron oportunidades sin evidencia suficiente.</div>}
            </section>

            <section className="aurum-audit-section" style={{ paddingTop: 34 }} aria-labelledby="audit-competition-title">
              <h2 id="audit-competition-title" className="aurum-audit-heading">{report.competitive}</h2>
              <div className="aurum-audit-warning">{report.noCompetitors} {data.technical?.competitors}</div>
            </section>

            <section className="aurum-audit-section" style={{ paddingTop: 34 }} aria-labelledby="audit-plan-title">
              <h2 id="audit-plan-title" className="aurum-audit-heading">{report.plan}</h2>
              <div className="aurum-audit-kanban">
                {[["quick", report.quick], ["mid", report.mid], ["long", report.long]].map(([horizon, label]) => <div className="aurum-audit-lane" key={horizon}><b>{label}</b>{actionPlan.filter(item => item.horizon === horizon).map((item, index) => <article className="aurum-audit-task" key={`${horizon}-${index}`}><b>{item.title}</b><p>{item.description}</p><span className="aurum-audit-pill">{report.impact}: {item.impact}</span><span className="aurum-audit-pill">{report.effort}: {item.effort}</span>{item.evidenceUrl && <div className="aurum-audit-evidence">{report.sources}: {item.evidenceUrl}</div>}</article>)}</div>)}
              </div>
              {!actionPlan.length && <div className="aurum-audit-card">No se generó un plan porque no hay acciones justificables con las páginas rastreadas.</div>}
            </section>
          </div>

          <div className="aurum-container" style={{ paddingTop: 80 }}>
            <div className="aurum-cta-card" style={{ position: "relative", overflow: "hidden", borderRadius: 12, textAlign: "center", color: "#fff", backgroundColor: "#398EDFEB" }}>
              <img className="aurum-cta-cloud" src="/nube-izquierda.png" alt="" style={{ position: "absolute", left: -149, width: "42%", pointerEvents: "none", top: 2 }} />
              <img className="aurum-cta-cloud" src="/nube-derecha.png" alt="" style={{ position: "absolute", width: "42%", pointerEvents: "none", left: 633, top: 78 }} />
              <div style={{ fontFamily: DS.fontDisplay, fontStyle: "italic", fontWeight: 400, fontSize: 27, marginBottom: 9, lineHeight: 1.15, position: "relative" }}>{t.ctaTitle}</div>
              <div style={{ position: "relative" }}>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.9)", marginBottom: 24, lineHeight: 1.6, maxWidth: 440, marginLeft: "auto", marginRight: "auto" }}>{t.ctaSubtitle}</div>

                {ctaStep === "idle" && (
                  <div className="aurum-cta-actions">
                    <button onClick={startPdfFlow} style={{ background: DS.accent, color: "#1D1A1B", border: "none", borderRadius: 4, padding: "13px 26px", fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}>{t.ctaPrimary}</button>
                    <button onClick={printReport} style={{ background: "#1D1A1B", color: "#fff", border: "none", borderRadius: 999, padding: "12px 19px", fontSize: 12.5, fontWeight: 500, cursor: "pointer" }}>{t.ctaExport}</button>
                    <button style={{ background: "#1D1A1B", color: "#fff", border: "none", borderRadius: 999, padding: "12px 19px", fontSize: 12.5, fontWeight: 500, cursor: "pointer" }}>{t.ctaShare}</button>
                    <button style={{ background: "#1D1A1B", color: "#fff", border: "none", borderRadius: 999, padding: "12px 19px", fontSize: 12.5, fontWeight: 500, cursor: "pointer" }}>{t.ctaSchedule}</button>
                  </div>
                )}
                {ctaStep === "email" && (
                  <div style={{ maxWidth: 400, margin: "0 auto" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "rgba(255,255,255,0.8)", marginBottom: 10, textAlign: "left" }}>{t.ctaEmailLabel}</div>
                    <input
                      type="text" placeholder={t.ctaEmailPlaceholder} value={ctaEmailValue}
                      onChange={e => setCtaEmailValue(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && submitCtaEmail()}
                      style={{ width: "100%", padding: "13px 16px", border: "1.5px solid rgba(255,255,255,0.4)", borderRadius: 9, fontSize: 14, background: "rgba(255,255,255,0.15)", color: "#fff", marginBottom: 9 }}
                    />
                    <button onClick={submitCtaEmail} style={{ width: "100%", background: "#1D1A1B", color: "#fff", border: "none", borderRadius: 999, padding: "13px 22px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>{t.ctaEmailSubmit}</button>
                    <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.75)", marginTop: 9, lineHeight: 1.5 }}>{t.ctaEmailNote}</div>
                  </div>
                )}
                {ctaStep === "sending" && <div style={{ fontSize: 14, color: "rgba(255,255,255,0.85)" }}>{t.ctaSending}</div>}
                {ctaStep === "done" && <div style={{ fontSize: 14, color: "#1D1A1B", fontWeight: 700, background: DS.accent, display: "inline-block", padding: "6px 16px", borderRadius: 999 }}>{t.ctaDone}</div>}
              </div>
            </div>
          </div>

          <div className="aurum-container" style={{ paddingTop: 48, paddingBottom: 48, marginTop: 16, borderTop: `1px solid ${DS.stroke}`, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div style={{ fontSize: 12, color: "#5C5658" }}>{t.methodology}</div>
            <div style={{ fontSize: 12, color: "#5C5658" }}>v3.0</div>
          </div>
        </>
      )}
    </div>
  );
}
