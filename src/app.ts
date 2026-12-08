'use strict';
declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
    claude?: {
      use: (service: string) => Promise<any>;
    };
  }
}

type Agent = {
  id: string;
  name: string;
  role: string;
  color: string;
  rot: number;
  intro: string;
  sugg: [string, string, string][];
};

type Artist = {
  slug: string;
  name: string;
  type: string;
  city: string;
  uf: string;
  styles: string[];
  fee: number;
  members: number;
  events: string[];
  bio: string;
  featured?: boolean;
  example?: boolean;
  publicAccount?: boolean;
  photo?: string;
  photos?: string[];
  instagram?: string;
  socials?: Partial<Record<SocialPlatform, string>>;
  videos?: ArtistVideo[];
  formation?: string;
  baseFee?: number;
  minFee?: number;
};
type SocialPlatform = 'instagram' | 'youtube' | 'tiktok' | 'facebook' | 'spotify' | 'website';
type ArtistVideo = { title: string; url: string };
type SpotifyArtistProfile = { id: string; name: string; url: string; image: string | null };
type ContactCategory = 'cliente' | 'local' | 'empresario' | 'equipe' | 'outro';
type ContactRecord = { id: string; category: ContactCategory; name: string; phone: string; email: string; instagram: string; notes: string };

type ShowRecord = {
  id: string;
  title: string;
  who: string;
  contact: string;
  venue: string;
  address?: string;
  city: string;
  kind: string;
  date: Date | null;
  time: string;
  dur: number;
  stage: 'lead' | 'proposal' | 'confirmed' | 'done';
  fee: number;
  travel: number;
  paid: boolean;
  public: boolean;
  waiting?: number;
  fromVitrine?: boolean;
  instagram?: string;
  details?: string;
  guests?: number;
  symplaEventId?: string;
  symplaEventName?: string;
};
type TicketSale = { id: string; quantity: number; unitPrice: number; when: Date; channel: string };
type SymplaEvent = { id: string; name: string; startDate: string | null; endDate: string | null; url: string | null };
type SymplaSalesSnapshot = { tickets: number; gross: number; net: number; syncedAt: string };

type SongRecord = { id: string; title: string; ref: string; dur: number; key: string; energy: number; tags: string[] };
type RepertoireTrack = { id: string; title: string; mime: string; size: number; duration: number };
type StoredTrackAudio = { id: string; blob: Blob };
type ChatMessage = { me?: boolean; text?: string; html?: string; raw?: string; pending?: boolean; pieces?: any[]; did?: string[]; agent?: string };
type Approval = { id: string; agent: string; who: string; title: string; text: string; created?: string; draft?: string; to?: string; poster?: string; apply?: () => void; needsRecreation?: boolean };
type Activity = { id: string; at: string; text: string; undo?: (() => void) | null; agent?: string };
type Material = { id: string; kind: string; title: string; body: string; agent: string; at: Date; url?: string };
type SearchAI = { mode: string; summary: string; why?: string[]; order?: string[] | null };
type SearchFilters = { uf: string; city: string; style: string; type: string; max: string | number; event: string; sort: string; text: string; ai: SearchAI | null };
type AppState = {
  artist: { name: string; genre: string; formation: string; city: string; uf: string; type: string; styles: string[]; events: string[]; members: number; instagram: string; socials?: Partial<Record<SocialPlatform, string>>; videos?: ArtistVideo[]; photos?: string[]; spotifyProfile?: SpotifyArtistProfile; baseFee: number; minFee: number; baseDur: number; bio: string };
  money: { reserve: number; other: number; variable: number; costPerShow: number; fixed: { t: string; v: number }[]; ledger: { t: string; v: number; when: Date; category?: string; showId?: string }[] };
  shows: ShowRecord[];
  contacts: ContactRecord[];
  ticketSales: Record<string, TicketSale[]>;
  songs: SongRecord[];
  repertoireTracks: RepertoireTrack[];
  setlists: Record<string, string[]>;
  rider: string;
  memory: { f: string; src: string }[];
  auto: { registros: boolean };
  listing: { on: boolean; leads: number };
  approvals: Approval[];
  log: Activity[];
  materials: Material[];
  crisis: boolean;
  tasks: Set<number>;
  checks: Set<number>;
  dismissed: Set<string>;
  chats: Record<string, ChatMessage[]>;
  recents: { agent: string; text: string }[];
  showTab: Record<string, string>;
  calendarMonth: Date;
  acervoTab: string;
  eventType: string;
  q: SearchFilters;
  finder: string;
  highlight: string | null;
};

/* ================= utilidades ================= */
const $ = (s: string, el: ParentNode = document): any => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON_PATHS: Record<string, string> = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  report: '<path d="M4 19V5m0 14h16"/><path d="m7 15 4-4 3 3 5-7"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M8 3v4m8-4v4M4 10h16"/>',
  contacts: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h3a4.5 4.5 0 0 1 4.5 4.5V20m.5-12a3.5 3.5 0 0 1 0 6.8M18 14a4 4 0 0 1 3 3.9V20"/>',
  money: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 9h.01M17 15h.01"/><circle cx="12" cy="12" r="3"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  materials: '<path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M14 3.5V8h4M8 13h8m-8 4h8"/>',
  settings: '<path d="M12 3.5v2m0 13v2m8.5-8.5h-2m-13 0h-2m15-6-1.4 1.4M7 17l-1.5 1.5m13 0L17 17M7 7 5.5 5.5"/><circle cx="12" cy="12" r="5"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  headphones: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="12" width="4" height="8" rx="2"/><rect x="17" y="12" width="4" height="8" rx="2"/>',
  waveform: '<path d="M3 10v4m4-8v12m4-15v18m4-13v8m4-10v12m4-8v4"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  paperclip: '<path d="m8 12.5 7.1-7.1a3.5 3.5 0 0 1 5 5L10 20.5a5 5 0 0 1-7.1-7.1l9.2-9.2"/>',
  microphone: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-4 0h8"/>',
  send: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  youtube: '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  tiktok: '<path d="M14 4v11.2a4 4 0 1 1-4-4"/><path d="M14 4c.5 3.2 2.4 5 5 5"/>',
  facebook: '<circle cx="12" cy="12" r="9"/><path d="M13.5 20v-7h2.2l.4-2.7h-2.6V8.6c0-.8.3-1.3 1.4-1.3h1.4V4.9a18 18 0 0 0-2.1-.1c-2.1 0-3.5 1.3-3.5 3.6v1.9H8.5V13h2.2v7"/>',
  spotify: '<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M6.5 9.5c4.2-1.3 8.8-.8 12 1.1M7.3 12.5c3.5-1 7.2-.6 10 .9m-9.2 2c2.8-.8 5.7-.5 8 .7" fill="none" stroke="#0d0e14" stroke-width="1.8"/>',
  website: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 1.7L7.7 9.5a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 1.7-.6l2.8.5a2 2 0 0 1 1.7 1.8Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  edit: '<path d="m12 20 9-9-4-4-9 9-1 5z"/><path d="m14 8 4 4"/>',
  trash: '<path d="M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/>',
  external: '<path d="M14 4h6v6m0-6-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15m6-12v15"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
};
const icon = (name: string, size = 18) => `<svg class="icon-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ICON_PATHS.link}</svg>`;
const SOCIALS: { id: SocialPlatform; label: string; hosts: string[] }[] = [
  { id: 'instagram', label: 'Instagram', hosts: ['instagram.com', 'www.instagram.com'] },
  { id: 'youtube', label: 'YouTube', hosts: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'] },
  { id: 'tiktok', label: 'TikTok', hosts: ['tiktok.com', 'www.tiktok.com'] },
  { id: 'facebook', label: 'Facebook', hosts: ['facebook.com', 'www.facebook.com', 'fb.watch'] },
  { id: 'spotify', label: 'Spotify', hosts: ['open.spotify.com', 'spotify.com', 'www.spotify.com'] },
  { id: 'website', label: 'Site', hosts: [] },
];
const CONTACT_CATEGORIES: [ContactCategory, string][] = [['cliente', 'Clientes'], ['local', 'Locais'], ['empresario', 'Empresários'], ['equipe', 'Equipe'], ['outro', 'Outros']];
const MATERIAL_KINDS = ['Texto', 'Vídeo', 'Foto', 'Música', 'Link', 'Documento', 'Áudio', 'Outro'];
const validHttpsUrl = (value: string): URL | null => {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === 'https:' && url.username === '' && url.password === '' ? url : null;
  } catch {
    return null;
  }
};
function normalizeSocialUrl(platform: SocialPlatform, value: string): string | null {
  const raw = value.trim();
  if (!raw) return '';
  const meta = SOCIALS.find(item => item.id === platform);
  const input = platform === 'instagram' && !raw.includes('/') && !raw.includes('.')
    ? `https://instagram.com/${raw.replace(/^@/, '')}`
    : raw;
  const url = validHttpsUrl(input);
  if (!url || (meta?.hosts.length && !meta.hosts.includes(url.hostname.toLowerCase()))) return null;
  return url.href;
}
function instagramHandle(value: string): string {
  const raw = value.trim().replace(/^@/, '');
  if (/^[A-Za-z0-9._]{1,30}$/.test(raw)) return raw;
  const url = validHttpsUrl(value);
  if (!url || !['instagram.com', 'www.instagram.com'].includes(url.hostname.toLowerCase())) return '';
  const parts = url.pathname.split('/').filter(Boolean);
  return parts.length === 1 && !['p', 'reel', 'reels', 'stories', 'explore'].includes(parts[0].toLowerCase())
    ? parts[0].replace(/^@/, '')
    : '';
}
function videoEmbedUrl(value: string): string | null {
  const url = validHttpsUrl(value.trim());
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'].includes(host)) {
    const pathId = /^\/(?:embed|shorts|live)\/([\w-]{6,})\/?$/.exec(url.pathname)?.[1];
    const id = host.includes('youtu.be') ? url.pathname.split('/').filter(Boolean)[0] : url.searchParams.get('v') || pathId;
    return id && /^[\w-]{6,}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
  }
  if (['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(host)) {
    const id = url.pathname.split('/').filter(Boolean).find(part => /^\d{5,}$/.test(part));
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  return null;
}
function isStoredPhoto(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 700_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value);
}
function isSpotifyArtistProfile(value: unknown): value is SpotifyArtistProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Partial<SpotifyArtistProfile>;
  if (typeof profile.id !== 'string' || !/^[A-Za-z0-9]{22}$/.test(profile.id) ||
      typeof profile.name !== 'string' || !profile.name.trim() || profile.name.length > 200 ||
      typeof profile.url !== 'string' || typeof profile.image !== 'string' && profile.image !== null) return false;
  const url = validHttpsUrl(profile.url);
  const image = profile.image ? validHttpsUrl(profile.image) : null;
  return !!url && url.hostname === 'open.spotify.com' && url.pathname === `/artist/${profile.id}` &&
    (profile.image === null || !!image);
}
const brl = (v: number) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v % 1 ? 2 : 0 });
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const DAY = 864e5, T0 = new Date(); T0.setHours(0, 0, 0, 0);
const d = n => new Date(T0.getTime() + n * DAY);
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], MO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WDL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const fdate = dt => dt ? `${WD[dt.getDay()]}, ${dt.getDate()} ${MO[dt.getMonth()]}` : 'Data a definir';
const hour = t => t ? t.replace(':', 'h').replace(/h00$/, 'h') : '';
const whenOf = s => s.date ? `${fdate(s.date)}${s.time ? ' às ' + hour(s.time) : ''}` : 'Data a definir';
const iso = dt => dt ? `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}` : null;
const fromIso = (value: string | null | undefined): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!match) return null;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
};
const daysFrom = dt => Math.round((dt.getTime() - T0.getTime()) / DAY);
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const now = () => new Date().toTimeString().slice(0, 5);
const fold = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

/* ================= o time: oito especialistas ================= */
const AGENTS: Agent[] = [
  { id: 'maestro', name: 'Maestro', role: 'Seu time inteiro em um só chat', color: '#e2b65a', rot: -40,
    intro: 'Eu coordeno todo o time em um só chat: shows, dinheiro, agenda, divulgação, música e direitos. Pode falar comigo sobre qualquer assunto.',
    sugg: [['O que faço primeiro hoje?', 'Prioridade do dia com os seus números', 'hoje'], ['O que está esperando por mim?', 'Mensagens e tarefas para aprovar', 'pendentes'], ['Relatório do mês', 'Dinheiro, shows e o que o time fez', 'relatorio'], ['Quem do time cuida do quê?', 'Conheça as áreas do Maestro', 'time']] },
  { id: 'empresario', name: 'Empresário', role: 'Shows, preço e contratantes', color: '#4a7fc1', rot: 10,
    intro: 'Cuido de vender o seu show: propostas, preço, negociação, retorno a contratantes e lugares novos para tocar.',
    sugg: [['Ver meu funil de shows', 'Da conversa ao cachê na conta', 'funil'], ['Onde posso tocar?', 'Lugares que combinam com voz e violão', 'lugares'], ['Quanto cobrar num casamento?', 'Faixa da região e sugestão de preço', 'preco'], ['Pedidos da vitrine', 'Contratantes que pediram orçamento', 'pedidos'], ['Proposta do Casamento Lima', 'Escrita com o seu histórico', 'proposta'], ['Responder um contratante', 'Cole a conversa e eu respondo', 'colar']] },
  { id: 'financeiro', name: 'Financeiro', role: 'Caixa, contas e crise', color: '#3c9a66', rot: 60,
    intro: 'Cuido do seu dinheiro: quanto entra, quanto sai, quem deve, quanto falta para fechar o mês e o plano quando aperta.',
    sugg: [['Como está meu mês?', 'Folga, a receber e contas', 'mes'], ['Estou no aperto', 'Plano de quatro semanas', 'crise'], ['Cobrar quem está atrasado', 'Mensagem pronta para aprovar', 'cobrar'], ['Quanto se cobra na região', 'Termômetro de cachês', 'termometro'], ['Lançar um gasto', 'Conte em uma frase', 'gasto'], ['MEI vale a pena para mim?', 'Orientação geral', 'mei']] },
  { id: 'palco', name: 'Palco', role: 'Agenda, setlist e rider', color: '#d0673a', rot: -70,
    intro: 'Cuido do show acontecer: agenda, setlist no tempo certo, rider técnico, checklist e logística.',
    sugg: [['Próximos shows', 'Agenda das próximas semanas', 'agenda'], ['Setlist da sexta', 'Montado pela energia do público', 'setlist'], ['Rider técnico', 'Para voz e violão', 'rider'], ['Checklist do show', 'O que levar e confirmar', 'checklist']] },
  { id: 'midia', name: 'Mídia', role: 'Divulgação, posts e cartazes', color: '#c0508a', rot: 35,
    intro: 'Cuido de você aparecer: plano de posts por show, legendas, cartazes com a sua foto, ideias de vídeo e bio.',
    sugg: [['Divulgar o show de sexta', 'Plano do anúncio ao pós-show', 'divulgar'], ['Cartaz do próximo show', 'Com a sua foto', 'cartaz'], ['Ideias de vídeo para a semana', 'Reels e stories', 'videos'], ['Melhorar minha bio', 'Para contratantes e fãs', 'bio']] },
  { id: 'estudio', name: 'Estúdio', role: 'Áudio, ensaio e ferramentas', color: '#c084fc', rot: -10,
    intro: 'Cuido do seu som: analiso e finalizo gravações aqui no navegador, e tenho metrônomo, transposição de cifra e capotraste.',
    sugg: [['Analisar uma gravação', 'Volume, picos, graves, tom e andamento', 'audio'], ['Usar um violão de exemplo', 'Para testar a análise', 'demo'], ['Metrônomo', 'Com bater o tempo', 'metro'], ['Transpor uma cifra', 'Todas as linhas de acordes', 'transpor'], ['Tom e capotraste', 'Para a sua voz', 'capo'], ['Como gravar em casa?', 'Com o celular', 'gravar']] },
  { id: 'produtor', name: 'Produtor', role: 'Repertório, arranjo e composição', color: '#2a9d8f', rot: 80,
    intro: 'Cuido da música em si: repertório por evento, arranjos para voz e violão, medleys, ensaio e composição.',
    sugg: [['Repertório para casamento', 'Cerimônia, jantar e festa', 'repertorio'], ['Medley de modão', 'Oito minutos sem trocar capotraste', 'medley'], ['Levada nova para Evidências', 'Para surpreender no refrão', 'levada'], ['Plano de ensaio da semana', 'Três sessões curtas', 'ensaio']] },
  { id: 'direitos', name: 'Direitos', role: 'Créditos, ECAD e lançamentos', color: '#9a7b52', rot: -55,
    intro: 'Cuido do que é seu no papel: créditos de composição e gravação, ISRC, ECAD, distribuição e lançamento de músicas autorais.',
    sugg: [['Registrar uma música autoral', 'O caminho em passos', 'registrar'], ['Como receber do ECAD?', 'Composição e gravação', 'ecad'], ['O que é ISRC?', 'O código da gravação', 'isrc'], ['Lançar nas plataformas', 'Plano de lançamento', 'lancar']] },
];
const agentBy = id => AGENTS.find(a => a.id === id) || AGENTS[0];
const viz = (n = 40) => `<div class="viz" aria-hidden="true">${[...Array(n)].map((_, k) => `<i style="--k:${(k * 7) % 13}"></i>`).join('')}</div>`;
const knob = (a, cls = '') => `<span class="knob ${cls}" style="--c:${a.color};--rot:${a.rot}deg" aria-hidden="true"></span>`;

/* ================= vitrine: artistas (o Hugo é real; os demais são exemplos) ================= */
const UFS = [['AC', 'Acre'], ['AL', 'Alagoas'], ['AP', 'Amapá'], ['AM', 'Amazonas'], ['BA', 'Bahia'], ['CE', 'Ceará'], ['DF', 'Distrito Federal'], ['ES', 'Espírito Santo'], ['GO', 'Goiás'], ['MA', 'Maranhão'], ['MT', 'Mato Grosso'], ['MS', 'Mato Grosso do Sul'], ['MG', 'Minas Gerais'], ['PA', 'Pará'], ['PB', 'Paraíba'], ['PR', 'Paraná'], ['PE', 'Pernambuco'], ['PI', 'Piauí'], ['RJ', 'Rio de Janeiro'], ['RN', 'Rio Grande do Norte'], ['RS', 'Rio Grande do Sul'], ['RO', 'Rondônia'], ['RR', 'Roraima'], ['SC', 'Santa Catarina'], ['SP', 'São Paulo'], ['SE', 'Sergipe'], ['TO', 'Tocantins']];
const STYLES = ['Sertanejo', 'MPB', 'Samba', 'Pagode', 'Forró', 'Pop', 'Rock', 'Pop Rock', 'Gospel', 'Instrumental', 'Jazz', 'Eletrônica', 'Funk', 'Black Music', 'Axé'];
const TYPES = ['Solo', 'Dupla', 'Banda', 'DJ'];
const EVENTS = ['Casamento', 'Aniversário', 'Bar', 'Corporativo', 'Festa'];
const A = (slug, name, type, city, uf, styles, fee, members, events, bio, featured = false) => ({ slug, name, type, city, uf, styles, fee, members, events, bio, featured, example: true });
const ARTISTS: Artist[] = [
  { slug: 'hugo-lins', name: 'Hugo Lins', type: 'Solo', city: 'Campinas', uf: 'SP', styles: ['Sertanejo'], fee: 600, members: 1, events: ['Bar', 'Casamento', 'Aniversário', 'Corporativo'], photo: 'hugo-lins.png', featured: true, bio: 'Hugo Lins apresenta um show de música sertaneja em formato voz e violão.', instagram: 'hugolinsoficial' },
  A('duo-cerrado', 'Duo Cerrado', 'Dupla', 'Ribeirão Preto', 'SP', ['Sertanejo'], 1800, 2, ['Casamento', 'Festa', 'Bar'], 'Dupla de sertanejo raiz e universitário, com violão e viola caipira.'),
  A('banda-farol', 'Banda Farol', 'Banda', 'São Paulo', 'SP', ['Pop Rock', 'Rock'], 3200, 5, ['Corporativo', 'Festa', 'Casamento'], 'Clássicos do pop rock nacional e internacional para pista cheia.', true),
  A('marina-vale', 'Marina Vale', 'Solo', 'Campinas', 'SP', ['MPB', 'Pop'], 900, 1, ['Casamento', 'Bar', 'Aniversário'], 'Voz e violão com MPB, bossa e pop acústico.'),
  A('samba-de-quintal', 'Samba de Quintal', 'Banda', 'São Paulo', 'SP', ['Samba', 'Pagode'], 2400, 6, ['Festa', 'Aniversário', 'Bar'], 'Roda de samba com pagode dos anos 90 e samba de raiz.'),
  A('dj-luan', 'DJ Luan Prado', 'DJ', 'Jundiaí', 'SP', ['Eletrônica', 'Funk', 'Pop'], 1200, 1, ['Festa', 'Casamento', 'Corporativo'], 'Pista de casamento e festa com set personalizado.'),
  A('pe-de-serra', 'Trio Pé de Serra', 'Banda', 'Campinas', 'SP', ['Forró'], 1500, 3, ['Festa', 'Bar', 'Aniversário'], 'Sanfona, zabumba e triângulo: forró pé de serra de verdade.'),
  A('clara-ramos', 'Clara Ramos', 'Solo', 'Belo Horizonte', 'MG', ['MPB', 'Jazz'], 1100, 1, ['Casamento', 'Corporativo', 'Bar'], 'Cantora de MPB e jazz para cerimônias e eventos.'),
  A('violeiros-do-vale', 'Violeiros do Vale', 'Dupla', 'Goiânia', 'GO', ['Sertanejo'], 2000, 2, ['Festa', 'Casamento', 'Bar'], 'Moda de viola e sertanejo universitário.'),
  A('banda-aurora', 'Banda Aurora', 'Banda', 'Rio de Janeiro', 'RJ', ['Pop', 'Black Music'], 4500, 7, ['Casamento', 'Corporativo', 'Festa'], 'Banda completa com metais para festas de casamento.', true),
  A('rafa-monteiro', 'Rafa Monteiro', 'Solo', 'Valinhos', 'SP', ['Sertanejo', 'Pop'], 700, 1, ['Bar', 'Aniversário'], 'Sertanejo e pop acústico para bares e aniversários.'),
  A('vozes-de-siao', 'Vozes de Sião', 'Banda', 'Curitiba', 'PR', ['Gospel'], 1600, 5, ['Casamento', 'Festa'], 'Louvor e música gospel para cerimônias e eventos.'),
  A('quarteto-lumiere', 'Quarteto Lumière', 'Banda', 'São Paulo', 'SP', ['Instrumental'], 2800, 4, ['Casamento', 'Corporativo'], 'Quarteto de cordas para cerimônias, com repertório clássico e pop.'),
  A('ana-e-bia', 'Ana e Bia', 'Dupla', 'Campinas', 'SP', ['Sertanejo', 'MPB'], 1300, 2, ['Casamento', 'Aniversário', 'Bar'], 'Dupla feminina com sertanejo e MPB em duas vozes.'),
];
const artistBy = slug => ARTISTS.find(a => a.slug === slug);
let publicDirectoryError = '';
async function loadPublishedArtists(): Promise<void> {
  try {
    const response = await fetch('/api/artists', { credentials: 'same-origin', cache: 'no-store' });
    const result = await responseJson(response);
    if (!Array.isArray(result.artists)) throw new Error('A lista de artistas retornada pelo servidor é inválida.');
    for (let index = ARTISTS.length - 1; index >= 0; index--) {
      if (ARTISTS[index].publicAccount) ARTISTS.splice(index, 1);
    }
    for (const artist of result.artists) {
      if (!artist || typeof artist.slug !== 'string' || typeof artist.name !== 'string' ||
          !Array.isArray(artist.styles) || !Array.isArray(artist.events) || artist.publicAccount !== true) continue;
      ARTISTS.push({
        slug: artist.slug,
        name: artist.name,
        type: TYPES.includes(artist.type) ? artist.type : 'Solo',
        city: typeof artist.city === 'string' ? artist.city : '',
        uf: typeof artist.uf === 'string' ? artist.uf : '',
        styles: artist.styles.filter((value: unknown) => typeof value === 'string'),
        fee: Number.isFinite(artist.fee) && artist.fee >= 0 ? artist.fee : 0,
        members: Number.isInteger(artist.members) && artist.members > 0 ? artist.members : 1,
        events: artist.events.filter((value: unknown) => typeof value === 'string'),
        bio: typeof artist.bio === 'string' ? artist.bio : '',
        publicAccount: true,
        photos: Array.isArray(artist.photos) ? artist.photos.filter((value: unknown) => typeof value === 'string') : [],
        socials: artist.socials && typeof artist.socials === 'object' ? artist.socials : {},
        videos: Array.isArray(artist.videos) ? artist.videos : [],
        formation: typeof artist.formation === 'string' ? artist.formation : '',
        baseFee: Number.isFinite(artist.baseFee) ? artist.baseFee : 0,
        minFee: Number.isFinite(artist.minFee) ? artist.minFee : 0,
      });
    }
    publicDirectoryError = '';
  } catch (error) {
    publicDirectoryError = error instanceof Error ? error.message : 'Os perfis cadastrados não puderam ser carregados.';
    console.error('Não foi possível carregar os perfis públicos.', error);
  }
  if (!isPanel(route())) render();
}
const initials = n => n.split(/\s+/).filter(w => w.length > 2 || /^[A-Z]/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const hue = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const picOf = (a, cls = 'pic', flag = '') => {
  const photo = a.publicAccount ? a.photos?.[0] : a.slug === 'hugo-lins' && isStoredPhoto(S.artist.photos?.[0]) ? S.artist.photos[0] : a.photo;
  return photo ? `<div class="${cls}">${flag}<img src="${esc(photo)}" alt="${esc(a.name)}"></div>` : `<div class="${cls}" style="background:linear-gradient(135deg, hsl(${hue(a.slug)} 60% 30%), hsl(${(hue(a.slug) + 70) % 360} 55% 16%))">${flag}<span class="ini" style="color:hsl(${hue(a.slug)} 90% 86%)">${initials(a.name)}</span></div>`;
};

/* ================= estado do Hugo (exemplos, menos o perfil) ================= */
const S: AppState = {
  artist: { name: 'Hugo Lins', genre: 'Sertanejo', formation: 'Voz e violão', city: 'Campinas', uf: 'SP', type: 'Solo', styles: ['Sertanejo'], events: ['Bar', 'Casamento', 'Aniversário', 'Corporativo'], members: 1, instagram: 'hugolinsoficial', socials: { instagram: 'https://www.instagram.com/hugolinsoficial/' }, videos: [], photos: [], baseFee: 1500, minFee: 600, baseDur: 90, bio: 'Hugo Lins apresenta um show de música sertaneja em formato voz e violão.' },
  money: { reserve: 1200, other: 0, variable: 300, costPerShow: 120,
    fixed: [{ t: 'Aluguel', v: 900 }, { t: 'Mercado', v: 700 }, { t: 'Contas da casa', v: 300 }, { t: 'Parcela do violão', v: 250 }],
    ledger: [{ t: 'Cachê do Restaurante Bela Vista', v: 600, when: d(-6) }, { t: 'Gasolina', v: -120, when: d(-4) }, { t: 'Cordas e cabos', v: -85, when: d(-11) }] },
  shows: [
    { id: 'alfa', title: 'Evento corporativo Alfa', who: 'Marina Costa', contact: 'marina@hotelalfa.com', venue: 'Hotel Alfa', city: 'Campinas', kind: 'Corporativo', date: d(-9), time: '20:00', dur: 90, stage: 'done', fee: 1500, travel: 0, paid: false, public: false },
    { id: 'vizinho', title: 'Sexta no Seu Vizinho', who: 'Carla Prado', contact: '(19) 97777-1111', venue: 'Bar Seu Vizinho', city: 'Campinas', kind: 'Bar', date: d(4), time: '21:30', dur: 150, stage: 'confirmed', fee: 600, travel: 0, paid: false, public: true },
    { id: 'souza', title: 'Aniversário Souza', who: 'Paulo Souza', contact: '(19) 96666-2222', venue: 'Chácara Souza', city: 'Valinhos', kind: 'Aniversário', date: d(12), time: '19:00', dur: 120, stage: 'confirmed', fee: 900, travel: 0, paid: false, public: false },
    { id: 'lima', title: 'Casamento Lima', who: 'Ana Lima', contact: '(11) 98888-3333', venue: 'Espaço Jardim', city: 'Jundiaí', kind: 'Casamento', date: d(40), time: '19:30', dur: 120, stage: 'proposal', fee: 2200, travel: 150, paid: false, public: false, waiting: 3 },
    { id: 'ze', title: 'Sextas fixas no Bar do Zé', who: 'Zé Carlos', contact: '(19) 95555-4444', venue: 'Bar do Zé', city: 'Campinas', kind: 'Bar', date: null, time: '', dur: 150, stage: 'lead', fee: 550, travel: 0, paid: false, public: true, waiting: 7 },
    { id: 'bela', title: 'Restaurante Bela Vista', who: 'Sérgio', contact: '', venue: 'Bela Vista', city: 'Campinas', kind: 'Bar', date: d(-6), time: '20:00', dur: 120, stage: 'done', fee: 600, travel: 0, paid: true, public: true },
  ],
  contacts: [],
  ticketSales: {},
  songs: ([
    ['Evidências', 'Chitãozinho & Xororó', 280, 'G', 5, 'Bar Casamento Aniversário Corporativo'], ['Fio de Cabelo', 'Chitãozinho & Xororó', 230, 'D', 3, 'Bar Aniversário'],
    ['Tocando em Frente', 'Almir Sater', 260, 'D', 1, 'Casamento Corporativo'], ['Romaria', 'Renato Teixeira', 270, 'C', 2, 'Casamento Bar'],
    ['Página de Amigos', 'Chitãozinho & Xororó', 240, 'E', 4, 'Bar Aniversário'], ['Saudade da Minha Terra', 'Belmonte & Amaraí', 200, 'A', 2, 'Bar Corporativo'],
    ['Sinônimos', 'Chitãozinho & Xororó', 250, 'C', 3, 'Casamento Bar'], ['Cuida Bem Dela', 'Henrique & Juliano', 220, 'G', 4, 'Casamento Bar'],
    ['É o Amor', 'Zezé Di Camargo & Luciano', 250, 'G', 3, 'Casamento Aniversário'], ['Telefone Mudo', 'Trio Parada Dura', 210, 'A', 4, 'Bar Aniversário'],
    ['Chalana', 'Almir Sater', 230, 'E', 2, 'Casamento Corporativo Bar'], ['Boate Azul', 'Bruno & Marrone', 240, 'E', 5, 'Bar Aniversário'],
  ] as [string, string, number, string, number, string][]).map(([title, ref, dur, key, energy, tags], i) => ({ id: 'm' + i, title, ref, dur, key, energy, tags: tags.split(' ') })),
  repertoireTracks: [],
  setlists: { vizinho: ['m11', 'm0', 'm4', 'm1', 'm6', 'm9', 'm7'] },
  rider: '1 · Voz (SM58 ou similar)\n2 · Violão (saída de linha ou DI)\nUm retorno de chão para voz e violão\nTomada 220 V perto do palco\nBanqueta sem braço',
  memory: [
    { f: 'Toca solo, voz e violão. Cachê-base de R$ 1.500 por 90 minutos; em bar, a partir de R$ 600.', src: 'perfil' },
    { f: 'Evidências e Boate Azul são as mais pedidas nos shows de bar.', src: 'exemplo' },
    { f: 'Hotel Alfa costuma pagar com atraso: pedir sinal na próxima vez.', src: 'exemplo' },
    { f: 'Casamentos fecham melhor quando a proposta já traz o repertório da cerimônia.', src: 'exemplo' },
  ],
  auto: { registros: true }, listing: { on: true, leads: 0 },
  approvals: [], log: [], materials: [], crisis: false, tasks: new Set(), checks: new Set(), dismissed: new Set(),
  chats: Object.fromEntries(AGENTS.map(a => [a.id, []])), recents: [], showTab: {}, calendarMonth: new Date(T0.getFullYear(), T0.getMonth(), 1), acervoTab: 'relatorio', eventType: 'Casamento',
  q: { uf: '', city: '', style: '', type: '', max: '', event: '', sort: 'relevancia', text: '', ai: null }, finder: 'filtros', highlight: null,
};
let symplaEvents: SymplaEvent[] = [];
const symplaSales: Record<string, SymplaSalesSnapshot> = {};
const symplaMessages: Record<string, string> = {};
const symplaLoading: Record<string, 'events' | 'sales' | undefined> = {};
const STORAGE_KEY = 'show-na-mao-plus:state:v1';
const AUDIO_DB_LEGACY_NAME = 'show-na-mao-plus:media:v1';
const AUDIO_DB_PREFIX = `${AUDIO_DB_LEGACY_NAME}:`;
let audioDbPromise: Promise<IDBDatabase> | null = null;
let audioDbName = '';
const repertoireAudioUrls = new Map<string, string>();
function openNamedAudioDatabase(name: string): Promise<IDBDatabase> {
  if (!('indexedDB' in window)) return Promise.reject(new Error('Este navegador não oferece armazenamento de áudio local.'));
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('tracks')) request.result.createObjectStore('tracks', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Não foi possível abrir o armazenamento de áudio.'));
    request.onblocked = () => reject(new Error('O armazenamento de áudio está ocupado em outra aba. Feche outras abas do app e tente novamente.'));
  });
}
function openAudioDatabase(): Promise<IDBDatabase> {
  const name = authenticatedUser ? `${AUDIO_DB_PREFIX}${authenticatedUser.id}` : AUDIO_DB_LEGACY_NAME;
  if (!audioDbPromise || audioDbName !== name) {
    if (audioDbPromise) void audioDbPromise.then(db => db.close()).catch(() => undefined);
    audioDbName = name;
    audioDbPromise = openNamedAudioDatabase(name).catch(error => {
      audioDbPromise = null;
      throw error;
    });
  }
  return audioDbPromise;
}
async function writeAudioRecords(records: StoredTrackAudio[], clear = false, syncRemote = true): Promise<void> {
  const db = await openAudioDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('tracks', 'readwrite'), store = transaction.objectStore('tracks');
    if (clear) store.clear();
    for (const record of records) store.put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Não foi possível salvar o áudio.'));
    transaction.onabort = () => reject(transaction.error || new Error('O salvamento do áudio foi cancelado.'));
  });
  if (syncRemote && authenticatedUser) {
    if (clear) {
      const response = await fetch('/api/account/media', { method: 'DELETE', credentials: 'same-origin' });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Não foi possível substituir os arquivos da conta.');
      }
    }
    for (const record of records) {
      const response = await fetch(`/api/account/media/${encodeURIComponent(record.id)}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'content-type': record.blob.type },
        body: record.blob,
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Não foi possível salvar o áudio no servidor.');
      }
    }
  }
}
async function readAudioRecords(): Promise<StoredTrackAudio[]> {
  const db = await openAudioDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction('tracks', 'readonly').objectStore('tracks').getAll();
    request.onsuccess = () => resolve(request.result as StoredTrackAudio[]);
    request.onerror = () => reject(request.error || new Error('Não foi possível carregar os áudios.'));
  });
}
async function readLegacyAudioRecords(): Promise<StoredTrackAudio[]> {
  const db = await openNamedAudioDatabase(AUDIO_DB_LEGACY_NAME);
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('tracks', 'readonly').objectStore('tracks').getAll();
      request.onsuccess = () => resolve(request.result as StoredTrackAudio[]);
      request.onerror = () => reject(request.error || new Error('Não foi possível ler os áudios locais antigos.'));
    });
  } finally {
    db.close();
  }
}
async function deleteAudioRecord(id: string): Promise<void> {
  const db = await openAudioDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('tracks', 'readwrite');
    transaction.objectStore('tracks').delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Não foi possível remover o áudio.'));
    transaction.onabort = () => reject(transaction.error || new Error('A remoção do áudio foi cancelada.'));
  });
  if (authenticatedUser) {
    const response = await fetch(`/api/account/media/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (!response.ok && response.status !== 404) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || 'Não foi possível remover o áudio do servidor.');
    }
  }
}
function revokeAudioUrl(id: string): void {
  const url = repertoireAudioUrls.get(id);
  if (url) URL.revokeObjectURL(url);
  repertoireAudioUrls.delete(id);
}
function revokeAllAudioUrls(): void {
  for (const id of repertoireAudioUrls.keys()) revokeAudioUrl(id);
}
async function hydrateRepertoireAudio(): Promise<void> {
  if (!S.repertoireTracks.length) return;
  const records = await readAudioRecords();
  const available = new Set((S.repertoireTracks || []).map(track => track.id));
  for (const id of repertoireAudioUrls.keys()) if (!available.has(id)) revokeAudioUrl(id);
  const localIds = new Set(records.map(record => record.id));
  for (const track of S.repertoireTracks) {
    if (localIds.has(track.id)) continue;
    const response = await fetch(`/api/account/media/${encodeURIComponent(track.id)}`, { credentials: 'same-origin', cache: 'no-store' });
    if (response.status === 404) continue;
    if (!response.ok) throw new Error('Não foi possível baixar um áudio do repertório.');
    const blob = await response.blob();
    if (blob.size !== track.size || blob.type !== track.mime) throw new Error('Um áudio salvo no servidor não corresponde às informações da faixa.');
    const record = { id: track.id, blob };
    await writeAudioRecords([record], false, false);
    records.push(record);
    localIds.add(track.id);
  }
  for (const record of records) {
    if (available.has(record.id) && !repertoireAudioUrls.has(record.id)) repertoireAudioUrls.set(record.id, URL.createObjectURL(record.blob));
  }
  if (S.repertoireTracks.some(track => !repertoireAudioUrls.has(track.id))) {
    console.error('Um ou mais áudios do repertório não estão disponíveis no armazenamento local.');
    toast('Alguns áudios não foram encontrados neste navegador. Reenvie os arquivos em Repertório.');
  }
  render();
}
async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Não foi possível preparar o áudio para o backup.'));
    reader.onerror = () => reject(new Error('Não foi possível ler um áudio para o backup.'));
    reader.readAsDataURL(blob);
  });
}
function audioFromDataUrl(value: unknown): Blob {
  if (typeof value !== 'string' || value.length > 30 * 1024 * 1024) throw new Error('O backup contém um áudio inválido ou grande demais.');
  const match = /^data:(audio\/(?:mpeg|wav|mp4));base64,([A-Za-z0-9+/]+=*)$/.exec(value);
  if (!match) throw new Error('O backup contém um formato de áudio não permitido.');
  const bytes = atob(match[2]), data = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) data[i] = bytes.charCodeAt(i);
  return new Blob([data], { type: match[1] });
}
function encodeState(value: any): any {
  if (value instanceof Date) return { __snmpType: 'date', value: value.toISOString() };
  if (value instanceof Set) return { __snmpType: 'set', values: [...value].map(encodeState) };
  if (Array.isArray(value)) return value.map(encodeState);
  if (value && typeof value === 'object') {
    const encoded: Record<string, any> = {};
    for (const [key, item] of Object.entries(value)) {
      if (typeof item === 'function') {
        if (key === 'apply') encoded.needsRecreation = true;
        continue;
      }
      encoded[key] = encodeState(item);
    }
    return encoded;
  }
  return value;
}
function decodeState(value: any): any {
  if (Array.isArray(value)) return value.map(decodeState);
  if (!value || typeof value !== 'object') return value;
  if (value.__snmpType === 'date') {
    const date = new Date(value.value);
    if (!Number.isFinite(date.getTime())) throw new Error('O backup contém uma data inválida.');
    return date;
  }
  if (value.__snmpType === 'set') {
    if (!Array.isArray(value.values)) throw new Error('O backup contém uma lista inválida.');
    return new Set(value.values.map(decodeState));
  }
  const decoded: Record<string, any> = {};
  for (const [key, item] of Object.entries(value)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    decoded[key] = decodeState(item);
  }
  return decoded;
}
function parseBackup(text: string, requireAudioMedia = true): any {
  const backup = JSON.parse(text);
  if (backup?.format !== 'show-na-mao-plus' || backup.version !== 1 || !backup.state || typeof backup.state !== 'object') {
    throw new Error('Este arquivo não é um backup válido do Show na Mão Plus.');
  }
  const state = decodeState(backup.state);
  if (!state.artist || typeof state.artist !== 'object' || Array.isArray(state.artist) ||
      !state.money || typeof state.money !== 'object' || Array.isArray(state.money) ||
      !state.chats || typeof state.chats !== 'object' || Array.isArray(state.chats) ||
      !Array.isArray(state.shows) || !Array.isArray(state.songs) ||
      !Array.isArray(state.money.fixed) || !Array.isArray(state.money.ledger) ||
      !Array.isArray(state.approvals) || !Array.isArray(state.log) || !Array.isArray(state.materials) ||
      !Array.isArray(state.memory) || !Array.isArray(state.recents) ||
      !AGENTS.every(agent => Array.isArray(state.chats[agent.id])) ||
      !(state.tasks instanceof Set) || !(state.checks instanceof Set) || !(state.dismissed instanceof Set)) {
    throw new Error('O backup está incompleto ou foi alterado.');
  }
  const media = requireAudioMedia ? (Array.isArray(backup.repertoireAudio) ? backup.repertoireAudio : []) : [];
  if (media.length > 5) throw new Error('O backup contém mais de 5 faixas de áudio.');
  const tracks = Array.isArray(state.repertoireTracks) ? state.repertoireTracks : [];
  const validMimes = ['audio/mpeg', 'audio/wav', 'audio/mp4'];
  if (tracks.length > 5 || tracks.some((track: RepertoireTrack) =>
    !track || typeof track.id !== 'string' || typeof track.title !== 'string' || !track.title.trim() ||
    !validMimes.includes(track.mime) || !Number.isInteger(track.size) || track.size <= 0 || track.size > 8 * 1024 * 1024 ||
    !Number.isFinite(track.duration) || track.duration <= 0 || track.duration > 90) ||
    new Set(tracks.map((track: RepertoireTrack) => track.id)).size !== tracks.length) {
    throw new Error('O backup contém informações de faixa inválidas.');
  }
  const audioById = new Map<string, Blob>();
  const metadataById = new Map<string, RepertoireTrack>(tracks.map((track: RepertoireTrack) => [track.id, track]));
  let totalAudioBytes = 0;
  for (const item of media) {
    if (!item || typeof item.id !== 'string' || audioById.has(item.id)) throw new Error('O backup contém uma referência de áudio inválida.');
    const blob = audioFromDataUrl(item.data);
    if (blob.size > 8 * 1024 * 1024) throw new Error('Uma faixa do backup excede o limite de 8 MB.');
    const metadata = metadataById.get(item.id);
    if (metadata && (metadata.size !== blob.size || metadata.mime !== blob.type)) throw new Error('Os dados do áudio no backup não correspondem às informações da faixa.');
    totalAudioBytes += blob.size;
    audioById.set(item.id, blob);
  }
  if (totalAudioBytes > 20 * 1024 * 1024) throw new Error('Os áudios do backup excedem o limite total de 20 MB.');
  if (requireAudioMedia && (tracks.some((track: RepertoireTrack) => !audioById.has(track.id)) || [...audioById.keys()].some(id => !tracks.some((track: RepertoireTrack) => track.id === id)))) {
    throw new Error('O backup não contém todos os arquivos de áudio do repertório.');
  }
  state.repertoireMedia = requireAudioMedia ? tracks.map((track: RepertoireTrack) => ({ id: track.id, blob: audioById.get(track.id)! })) : [];
  for (const messages of Object.values(state.chats) as any[][]) {
    for (const message of messages) {
      if (message.pending) {
        message.pending = false;
        message.html = '<p>Esta resposta foi interrompida antes de ser concluída. Envie a mensagem novamente.</p>';
      }
    }
  }
  return state;
}
function applyState(state: any): void {
  const nextState = { ...S };
  for (const key of Object.keys(nextState)) {
    if (Object.prototype.hasOwnProperty.call(state, key)) nextState[key] = state[key];
  }
  const unifiedChats: ChatMessage[] = [...nextState.chats.maestro];
  for (const agent of AGENTS.slice(1)) {
    const messages = nextState.chats[agent.id];
    if (messages.length) {
      unifiedChats.push({ html: `<p>Histórico anterior do chat ${esc(agent.name)}, migrado para esta conversa.</p>`, pieces: [] });
      unifiedChats.push(...messages.map(message => ({ ...message, agent: agent.id })));
    }
  }
  nextState.chats = Object.fromEntries(AGENTS.map(agent => [agent.id, agent.id === 'maestro' ? unifiedChats : []]));
  nextState.contacts = (Array.isArray(state.contacts) ? state.contacts : []).filter(contact =>
    contact && typeof contact === 'object' && typeof contact.id === 'string' &&
    CONTACT_CATEGORIES.some(([category]) => category === contact.category) &&
    ['name', 'phone', 'email', 'instagram', 'notes'].every(key => typeof contact[key] === 'string'));
  nextState.artist = { ...S.artist, ...(nextState.artist || {}) };
  const savedArtist = nextState.artist;
  savedArtist.uf = typeof savedArtist.uf === 'string' ? savedArtist.uf : '';
  savedArtist.type = TYPES.includes(savedArtist.type) ? savedArtist.type : 'Solo';
  savedArtist.styles = Array.isArray(savedArtist.styles) ? savedArtist.styles.filter((value: unknown) => typeof value === 'string').slice(0, 8) : [];
  if (!savedArtist.styles.length && typeof savedArtist.genre === 'string') {
    savedArtist.styles = savedArtist.genre.split(',').map(value => value.trim()).filter(Boolean).slice(0, 8);
  }
  savedArtist.events = Array.isArray(savedArtist.events) ? savedArtist.events.filter((value: unknown) => typeof value === 'string').slice(0, 10) : [];
  savedArtist.members = Number.isInteger(savedArtist.members) ? Math.min(50, Math.max(1, savedArtist.members)) : 1;
  const savedSocials = savedArtist.socials && typeof savedArtist.socials === 'object' ? savedArtist.socials : {};
  const socials: Partial<Record<SocialPlatform, string>> = {};
  for (const social of SOCIALS) {
    const raw = savedSocials[social.id] || (social.id === 'instagram' ? savedArtist.instagram : '');
    if (typeof raw === 'string') {
      const url = normalizeSocialUrl(social.id, raw);
      if (url) socials[social.id] = url;
    }
  }
  savedArtist.socials = socials;
  savedArtist.instagram = instagramHandle(typeof savedArtist.instagram === 'string' ? savedArtist.instagram : '') ||
    instagramHandle(socials.instagram || '');
  savedArtist.videos = (Array.isArray(savedArtist.videos) ? savedArtist.videos : []).filter(video =>
    video && typeof video.title === 'string' && typeof video.url === 'string' && videoEmbedUrl(video.url));
  savedArtist.photos = (Array.isArray(savedArtist.photos) ? savedArtist.photos : []).filter(isStoredPhoto).slice(0, 5);
  savedArtist.spotifyProfile = isSpotifyArtistProfile(savedArtist.spotifyProfile) ? savedArtist.spotifyProfile : undefined;
  if (nextState.listing?.on && (!savedArtist.name.trim() || !savedArtist.city.trim() ||
      !savedArtist.uf || !savedArtist.styles.length || !savedArtist.events.length || !savedArtist.bio.trim())) {
    nextState.listing = { ...nextState.listing, on: false };
  }
  const validMimes = ['audio/mpeg', 'audio/wav', 'audio/mp4'];
  nextState.repertoireTracks = (Array.isArray(nextState.repertoireTracks) ? nextState.repertoireTracks : []).filter(track =>
    track && typeof track.id === 'string' && track.id.startsWith('track-') && typeof track.title === 'string' &&
    track.title.trim().length > 0 && track.title.length <= 70 && validMimes.includes(track.mime) &&
    Number.isInteger(track.size) && track.size > 0 && track.size <= 8 * 1024 * 1024 &&
    Number.isFinite(track.duration) && track.duration > 0 && track.duration <= 90).slice(0, 5);
  nextState.materials = (Array.isArray(nextState.materials) ? nextState.materials : []).filter(material =>
    material && typeof material.id === 'string' && typeof material.title === 'string' &&
    typeof material.kind === 'string' && typeof material.body === 'string');
  const savedIds = [...nextState.log, ...nextState.materials].map(item => Number(/(?:l|mt)(\d+)$/.exec(item.id || '')?.[1]) || 0);
  Object.assign(S, nextState);
  seq = Math.max(seq, ...savedIds);
}
type AuthUser = { id: string; email: string | null; emailVerified: boolean; displayName: string; role: 'musician' | 'contractor' | 'admin' };
let authenticatedUser: AuthUser | null = null;
let remoteStateReady = false;
let remoteStateVersion = 1;
let remoteStateConflict = false;
let remoteSaveTimer: number | undefined;
let remoteSaveQueue: Promise<void> = Promise.resolve();
let remoteSaveWarningShown = false;
let remoteSaveFailure = '';

function blankAccountState(displayName: string): any {
  const state = decodeState(encodeState(S));
  state.artist = {
    name: displayName,
    genre: '',
    formation: '',
    city: '',
    uf: '',
    type: 'Solo',
    styles: [],
    events: [],
    members: 1,
    instagram: '',
    socials: {},
    videos: [],
    photos: [],
    baseFee: 0,
    minFee: 0,
    baseDur: 90,
    bio: '',
  };
  state.money = { reserve: 0, other: 0, variable: 0, costPerShow: 0, fixed: [], ledger: [] };
  state.shows = [];
  state.contacts = [];
  state.ticketSales = {};
  state.songs = [];
  state.repertoireTracks = [];
  state.setlists = {};
  state.rider = '';
  state.memory = [];
  state.auto = { registros: true };
  state.listing = { on: false, leads: 0 };
  state.approvals = [];
  state.log = [];
  state.materials = [];
  state.crisis = false;
  state.tasks = new Set<number>();
  state.checks = new Set<number>();
  state.dismissed = new Set<string>();
  state.chats = Object.fromEntries(AGENTS.map(agent => [agent.id, []]));
  state.recents = [];
  state.showTab = {};
  state.calendarMonth = new Date(T0.getFullYear(), T0.getMonth(), 1);
  state.acervoTab = 'relatorio';
  state.eventType = 'Casamento';
  state.q = { uf: '', city: '', style: '', type: '', max: '', event: '', sort: 'relevancia', text: '', ai: null };
  state.finder = 'filtros';
  state.highlight = null;
  return state;
}

function queueRemoteState(owner: string, snapshot: string): Promise<void> {
  remoteSaveQueue = remoteSaveQueue.then(async () => {
    if (!remoteStateReady || remoteStateConflict || !authenticatedUser || authenticatedUser.id !== owner ||
        !['musician', 'admin'].includes(authenticatedUser.role)) return;
    const response = await fetch('/api/account/state', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ state: JSON.parse(snapshot), stateVersion: remoteStateVersion }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      if (response.status === 409) remoteStateConflict = true;
      throw new Error(result.error || 'Não foi possível salvar seus dados no servidor.');
    }
    const result = await response.json();
    if (Number.isInteger(result.stateVersion)) remoteStateVersion = result.stateVersion;
    remoteSaveWarningShown = false;
    remoteSaveFailure = '';
  }).catch(error => {
    console.error('Não foi possível salvar os dados da conta.', error);
    remoteSaveFailure = error instanceof Error ? error.message : 'Não foi possível salvar seus dados no servidor.';
    if (!remoteSaveWarningShown) {
      remoteSaveWarningShown = true;
      toast(error instanceof Error ? error.message : 'Não foi possível salvar seus dados no servidor.');
    }
  });
  return remoteSaveQueue;
}

function saveState(): void {
  if (!remoteStateReady || !authenticatedUser || remoteStateConflict ||
      !['musician', 'admin'].includes(authenticatedUser.role)) return;
  let snapshot: string;
  try {
    snapshot = JSON.stringify(encodeState(S));
  } catch (error) {
    console.error('Não foi possível preparar os dados da conta.', error);
    toast('Não foi possível preparar seus dados para salvar.');
    return;
  }
  if (remoteSaveTimer !== undefined) window.clearTimeout(remoteSaveTimer);
  const owner = authenticatedUser.id;
  remoteSaveTimer = window.setTimeout(() => {
    remoteSaveTimer = undefined;
    void queueRemoteState(owner, snapshot);
  }, 450);
}

async function flushRemoteState(): Promise<void> {
  if (!authenticatedUser || !['musician', 'admin'].includes(authenticatedUser.role)) return;
  if (remoteSaveTimer !== undefined) {
    window.clearTimeout(remoteSaveTimer);
    remoteSaveTimer = undefined;
    if (authenticatedUser && remoteStateReady) {
      await queueRemoteState(authenticatedUser.id, JSON.stringify(encodeState(S)));
    }
  }
  await remoteSaveQueue;
  if (remoteSaveFailure) throw new Error(remoteSaveFailure);
}
const showById = id => S.shows.find(s => s.id === id);
const songById = id => S.songs.find(s => s.id === id);
const total = s => s.fee + (s.travel || 0);
const firstName = n => String(n).split(' ')[0];
const place = s => [s.venue, s.city].filter(Boolean).join(', ');

/* ================= números ================= */
function calc() {
  const fixed = sum(S.money.fixed.map(f => f.v)), cost = fixed + S.money.variable, burn = Math.max(0, cost - S.money.other);
  const runwayDays = burn ? Math.floor(S.money.reserve / burn * 30) : Infinity;
  const open = S.shows.filter(s => ['confirmed', 'done'].includes(s.stage) && !s.paid);
  const overdue = open.filter(s => s.date && s.date < T0), next30 = open.filter(s => !(s.date && s.date < T0) && (!s.date || daysFrom(s.date) <= 30));
  const expected = sum(next30.map(total)), overdueTotal = sum(overdue.map(total)), missing = Math.max(0, cost - S.money.other - expected);
  const net = Math.max(1, S.artist.baseFee * 0.6 - S.money.costPerShow), showsNeeded = missing ? Math.ceil(missing / net) : 0;
  return { fixed, cost, burn, runwayDays, overdue, overdueTotal, expected, receivable: expected + overdueTotal, missing, net, showsNeeded };
}
const runwayText = d => d === Infinity ? 'sem aperto' : d < 60 ? `${d} dias` : `${(d / 30).toFixed(1).replace('.', ',')} meses`;
const THERMO = [{ k: 'Bar', lo: 400, med: 600, hi: 1000 }, { k: 'Aniversário', lo: 700, med: 1000, hi: 1600 }, { k: 'Casamento', lo: 1500, med: 2200, hi: 3200 }, { k: 'Corporativo', lo: 1200, med: 1800, hi: 3000 }];
const PLACES = [
  { name: 'Espaço Jardim', what: 'casamentos em Jundiaí', fit: 92, why: 'contrata voz e violão para cerimônias' },
  { name: 'Bar Seu Vizinho', what: 'música ao vivo de quinta a sábado em Campinas', fit: 88, why: 'sua sexta lá já está confirmada e dá para propor datas fixas' },
  { name: 'Hotel Vitória', what: 'eventos de empresa em Campinas', fit: 81, why: 'tem o perfil do Hotel Alfa, onde você tocou' },
  { name: 'Empório da Viola', what: 'almoço com música em Holambra', fit: 77, why: 'procura voz e violão para os sábados' },
];
const STAGES: [ShowRecord['stage'], string][] = [['lead', 'Conversa'], ['proposal', 'Proposta'], ['confirmed', 'Confirmado'], ['done', 'Realizado']];

/* ================= textos do time ================= */
function proposalText(s) { return `Oi, ${firstName(s.who)}! Aqui é o Hugo Lins.\n\nObrigado pelo contato para ${s.title}. ${s.kind === 'Casamento' ? 'Penso o show em três momentos: cerimônia intimista só voz e violão, jantar com moda de viola e a festa com os sucessos para todo mundo cantar.' : 'Monto o repertório para o seu público: abertura animada, um bloco para cantar junto e o fechamento lá em cima.'}\n\n• Formato: voz e violão, ${s.dur} minutos\n• Data: ${whenOf(s)}, em ${place(s)}\n• Investimento: ${brl(total(s))}${s.travel ? ` (show de ${brl(s.fee)} e deslocamento de ${brl(s.travel)})` : ''}\n• Pagamento: 50% na reserva da data e 50% no dia\n\nSe fizer sentido, seguro a data por 5 dias. Posso te ligar amanhã para alinhar as músicas?`; }
const chargeText = s => `Oi, ${firstName(s.who)}, tudo bem? Foi um prazer tocar no ${s.title} no dia ${s.date.getDate()}/${s.date.getMonth() + 1}.\n\nPassando para lembrar do pagamento de ${brl(total(s))}, combinado para o dia seguinte ao evento. A chave Pix é a mesma do contrato.\n\nSe precisar de nota ou recibo, me avisa que envio hoje. Obrigado!`;
const followText = s => s.stage === 'proposal' ? `Oi, ${firstName(s.who)}! Tudo certo com os preparativos? Separei ${fdate(s.date)} para vocês até sexta. Se quiser, mando uma prévia das músicas da cerimônia no voz e violão.` : `Fala, ${firstName(s.who)}! Passando para retomar a conversa sobre as sextas no ${s.venue}. Posso fazer uma noite de teste no voz e violão nas próximas semanas. Bora marcar?`;
const postText = s => `Sexta é dia de modão no ${s.venue}! 🤠🎸\n\n${WDL[s.date.getDay()]}, ${s.date.getDate()} de ${MO[s.date.getMonth()]}, a partir das ${hour(s.time)}: voz e violão com aquele repertório para cantar junto do começo ao fim.\n\n📍 ${place(s)}\nMarca quem vai com você 👇\n\n#sertanejo #modao #vozeviolao #musicaaovivo`;
const promoPlan = s => [
  { at: -7, what: 'Anúncio da data', how: 'Cartaz com a sua foto e legenda no feed e nos stories', text: postText(s) },
  { at: -3, what: 'Vídeo do ensaio', how: '20 segundos de você tocando o refrão de Evidências', text: `Ensaiando para sexta no ${s.venue} 🎸 Qual música não pode faltar? Comenta aqui que eu toco.` },
  { at: -1, what: 'Lembrete', how: 'Stories com contagem regressiva e enquete de música', text: `É amanhã! ${hour(s.time)} no ${s.venue}. Ativa o lembrete 🔔` },
  { at: 0, what: 'Ao vivo', how: 'Stories durante o show, marcando o bar', text: `Começando agora no ${s.venue} 🎤🤠` },
  { at: 1, what: 'Cortes do show', how: 'Três trechos de 15 segundos do vídeo que você gravar', text: `Que noite, ${s.city}! Obrigado a todo mundo que cantou junto 🙌 Próxima data na bio.` },
];

/* ================= aprovações, atividade e acervo ================= */
let seq = 0;
function addLog(text, undo = null, agent = CUR) { const id = 'l' + (++seq); S.log.unshift({ id, at: now(), text, undo, agent }); return id; }
function addApproval(a) { if (S.approvals.some(x => x.id === a.id)) return; S.approvals.unshift({ agent: CUR, ...a, created: now() }); }
function saveMaterial(kind, title, body, agent = CUR) { S.materials.unshift({ id: 'mt' + (++seq), kind, title, body, agent, at: new Date() }); }
function seedApprovals() {
  const c = calc();
  for (const s of c.overdue) addApproval({ id: 'charge-' + s.id, agent: 'financeiro', who: 'Financeiro', title: `Cobrar ${brl(total(s))} do ${s.venue}`, text: `Venceu há ${-daysFrom(s.date) - 1} dias. A cobrança está escrita.`, draft: chargeText(s), to: s.who });
  for (const s of S.shows.filter(x => x.waiting)) addApproval({ id: 'follow-' + s.id, agent: 'empresario', who: 'Empresário', title: `Retomar a conversa com ${firstName(s.who)}`, text: `${s.title}, ${s.waiting} dias sem resposta.`, draft: followText(s), to: s.who });
  const pub = S.shows.find(s => s.public && s.stage === 'confirmed' && s.date && daysFrom(s.date) <= 7 && daysFrom(s.date) >= 0);
  if (pub) addApproval({ id: 'post-' + pub.id, agent: 'midia', who: 'Mídia', title: `Anunciar o show de ${WDL[pub.date.getDay()]}`, text: 'Cartaz com a sua foto e legenda prontos.', draft: postText(pub), poster: pub.id, to: 'Instagram' });
  S.approvals.reverse();
}

/* ================= navegação ================= */
let CUR = 'maestro';
const route = () => location.hash.slice(1) || 'inicio';
const isPanel = h => h.startsWith('ag-') || h.startsWith('acervo');
const VIT = [['buscar', 'Buscar artistas'], ['como', 'Como funciona'], ['artista-hugo-lins', 'Perfil do Hugo']];

/* ================= vitrine ================= */
function viewInicio() {
  return `<div class="page home-page"><section class="hero" aria-labelledby="h"><div class="hero-art" aria-hidden="true"><svg class="hero-guitar" viewBox="0 0 360 420" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="wood" x1="100" y1="170" x2="250" y2="360" gradientUnits="userSpaceOnUse"><stop stop-color="#f0c66c"/><stop offset=".52" stop-color="#bd7a38"/><stop offset="1" stop-color="#754329"/></linearGradient><linearGradient id="neck" x1="170" y1="45" x2="193" y2="250" gradientUnits="userSpaceOnUse"><stop stop-color="#75482d"/><stop offset="1" stop-color="#c88b4c"/></linearGradient></defs><g class="guitar-swing"><path class="guitar-neck" d="M167 52h26l16 188h-56L167 52Z" fill="url(#neck)"/><path d="M165 52h30v-13a15 15 0 0 0-30 0v13Z" fill="#6f452d"/><path d="M166 64h28" stroke="#eacb8b" stroke-width="3"/><path d="M174 48v248m5-248v256m5-256v251m5-251v245" stroke="#f8edcb" stroke-width="1.25" opacity=".8"/><path d="M181 191c-17-24-54-21-69 1-14 21-1 42 13 57 13 14 14 29 8 47-8 26-2 57 23 73 25 16 53 5 64-18 10-22 2-42-5-60-8-20-4-32 11-48 18-20 23-43 7-61-14-16-35-16-52 9Z" fill="url(#wood)" stroke="#f1cf8b" stroke-width="3"/><path d="M180 214c-13 0-24 11-24 25s11 25 24 25 24-11 24-25-11-25-24-25Z" fill="#3c2920" stroke="#e9c47d" stroke-width="4"/><circle cx="180" cy="239" r="13" stroke="#c28c4c" stroke-width="2"/><path d="M166 291h29l8 13h-45l8-13Z" fill="#593b28"/><path d="m177 292 2-238m3 238 2-238m3 238 2-238m3 238 2-238" stroke="#fff4d9" stroke-width="1" opacity=".72"/><path d="M151 346h58" stroke="#efc673" stroke-width="3" stroke-linecap="round"/></g><g class="sound-rings" stroke="currentColor" stroke-width="2"><path d="M253 204c18 20 18 49 0 69"/><path d="M269 189c27 29 27 70 0 99"/></g><circle class="guitar-glow" cx="181" cy="251" r="135" fill="url(#wood)" opacity=".08"/></svg><span class="hero-note note-one">♪</span><span class="hero-note note-two">♫</span></div><span class="home-kicker">Música ao vivo para o seu momento</span>${viz(36)}<h1 id="h">Quem vai tocar no seu evento?</h1>
    <p class="lede">Encontre músicos e bandas de todo o Brasil e fale direto com o artista, sem intermediação.</p>${finder()}
    <div class="styles">${['Sertanejo', 'MPB', 'Samba', 'Pagode', 'Forró', 'Pop Rock', 'Gospel', 'Instrumental'].map(s => `<button class="tag" data-act="style-go" data-arg="${s}">${s}</button>`).join('')}</div></section>
  <section class="section"><div class="head"><h2>Em destaque</h2><a class="btn text" href="#buscar">Ver todos</a></div><div class="cards">${ARTISTS.filter(a => a.featured).map(card).join('')}</div></section>
  ${howItWorks()}
  <section class="section narrow"><h2>Você é músico?</h2><p class="lede">Conheça a demonstração do espaço profissional: organize shows, contatos, financeiro, repertório e materiais, com o Maestro reunindo oito especialistas em um só chat.</p><div class="row"><a class="btn primary" href="#ag-maestro">Conhecer o time</a></div></section>${siteFooter()}</div>`;
}
const howItWorks = () => `<section class="section"><h2>Como funciona</h2><div class="steps"><div><h3>Busque ou descreva o evento</h3><p class="muted">Filtre por estado, cidade, estilo, tipo de artista e cachê, ou conte o evento e deixe a IA sugerir.</p></div><div><h3>Conheça o perfil</h3><p class="muted">Confira fotos, repertório, cachê inicial e informações de agenda.</p></div><div><h3>Combine os detalhes</h3><p class="muted">Em perfis publicados, envie uma solicitação com aceite do aviso de compartilhamento; em perfis de demonstração, os pedidos são simulados. O cachê é combinado e pago diretamente entre as partes.</p></div></div></section>`;
const siteFooter = () => `<footer class="site-footer"><div class="footer-grid">
  <section><h2>Plataforma</h2><a href="#inicio">Início</a><a href="#buscar">Encontrar músicos</a><a href="#como">Como funciona</a></section>
  <section><h2>Institucional</h2><a href="#termos">Termos de Uso</a><a href="#privacidade">Política de Privacidade</a><a href="#cookies">Política de Cookies</a></section>
  <section><h2>Segurança</h2><a href="#denuncias">Central de denúncias</a><a href="#golpes">Como evitar golpes</a><a href="#comunidade">Diretrizes da comunidade</a></section>
  <section><h2>Atendimento</h2><a href="#faq">Perguntas frequentes</a><a href="mailto:contato@shownamao.app">Fale conosco</a></section>
</div><p class="small muted">Show na Mão Plus conecta músicos e contratantes. Contratações e pagamentos são realizados diretamente pelas partes; a plataforma não cobra comissão sobre apresentações.</p></footer>`;

const institutionalPage = (page: string) => {
  const content: Record<string, [string, string]> = {
    termos: ['Termos de Uso', 'Os Termos de Uso completos devem ser revisados pela assessoria jurídica brasileira antes da publicação comercial. Nesta versão, a plataforma atua como ambiente de divulgação e conexão; negociações e pagamentos são feitos diretamente pelas partes.'],
    privacidade: ['Política de Privacidade', 'A Política de Privacidade completa deve ser revisada pela assessoria jurídica brasileira. A plataforma usa dados da conta para autenticação, perfis, pedidos de contato, moderação e segurança. Dados enviados em um pedido são compartilhados com o músico responsável, conforme o aceite registrado.'],
    cookies: ['Política de Cookies', 'Esta versão usa armazenamento local estritamente necessário para tema, preferências e dados antigos importados pela conta. Não são instalados cookies publicitários pela aplicação neste momento.'],
    denuncias: ['Central de denúncias', 'Perfis publicados podem ser denunciados por usuários autenticados. A denúncia recebe protocolo e é analisada pela moderação. Não divulgue dados sensíveis ou evidências desnecessárias.'],
    golpes: ['Como evitar golpes', 'Confirme identidade, data, local e valores diretamente com o artista. Não envie documentos pessoais ou pagamentos fora do acordo confirmado. Esta plataforma não processa cachês.'],
    comunidade: ['Diretrizes da comunidade', 'São proibidos perfis falsos, assédio, ameaças, fraude, divulgação enganosa e uso indevido de dados pessoais. Infrações podem ser analisadas e moderadas pela equipe.'],
    faq: ['Perguntas frequentes', 'Como encontrar artistas? Use os filtros ou descreva o evento. Como entrar em contato? Faça login como contratante, aceite os termos vigentes e envie o pedido. A plataforma cobra cachê? Não. Cachês e contratos são negociados diretamente.'],
  };
  const item = content[page] || ['Página institucional', 'Conteúdo institucional em preparação.'];
  return `<div class="page"><section class="section narrow"><h1>${esc(item[0])}</h1><p class="lede">${esc(item[1])}</p></section>${siteFooter()}</div>`;
};
function finder() {
  const q = S.q;
  return `<div class="finder"><div class="finder-modes" role="group" aria-label="Como buscar"><button aria-pressed="${S.finder === 'filtros'}" data-act="finder" data-arg="filtros">Filtrar</button><button aria-pressed="${S.finder === 'ia'}" data-act="finder" data-arg="ia">Descrever o evento</button></div>
    ${S.finder === 'ia' ? `<form class="bar ai-bar" id="aiFind"><label class="sr" for="aiText">Descreva o evento</label><input class="grow" id="aiText" value="${esc(q.text)}" placeholder="Casamento em Jundiaí dia 20, uns 100 convidados, sertanejo, até R$ 2.500"><button class="btn primary" type="submit">Encontrar</button></form><p class="small muted">A IA lê o pedido, aplica os filtros e explica por que sugeriu cada artista.</p>`
    : `<form class="bar" id="filterFind"><label class="sr" for="fUf">Estado</label><select id="fUf"><option value="">Todo o Brasil</option>${UFS.map(([u, n]) => `<option value="${u}" ${q.uf === u ? 'selected' : ''}>${n}</option>`).join('')}</select><span class="div"></span><label class="sr" for="fCity">Cidade</label><input class="grow" id="fCity" list="cities" value="${esc(q.city)}" placeholder="Cidade"><datalist id="cities">${[...new Set(ARTISTS.map(a => a.city))].map(c => `<option value="${c}">`).join('')}</datalist><span class="div"></span><label class="sr" for="fStyle">Estilo</label><select id="fStyle"><option value="">Todos os estilos</option>${STYLES.map(s => `<option ${q.style === s ? 'selected' : ''}>${s}</option>`).join('')}</select><button class="btn primary" type="submit">Buscar</button></form>`}</div>`;
}
const card = a => `<a class="acard" href="#artista-${a.slug}">${picOf(a, 'pic', a.featured ? '<span class="flag">Destaque</span>' : '')}<div class="meta"><span class="r-title">${esc(a.name)}</span><span class="price">a partir de <b>${brl(a.fee)}</b></span></div><span class="r-sub">${a.type === 'Solo' ? 'Solo' : a.type === 'DJ' ? 'DJ' : `${a.type}, ${a.members} integrantes`}. ${esc(a.city)}, ${a.uf}</span><div class="row" style="gap:6px">${a.styles.map(s => `<span class="tag">${s}</span>`).join('')}</div></a>`;
function searchResults() {
  const q = S.q, f = fold;
  let list = ARTISTS.filter(a => (!q.uf || a.uf === q.uf) && (!q.city || f(a.city).includes(f(q.city))) && (!q.style || a.styles.includes(q.style)) && (!q.type || a.type === q.type) && (!q.max || a.fee <= +q.max) && (!q.event || a.events.includes(q.event)));
  if (q.ai?.order) list = list.sort((a, b) => (q.ai.order.indexOf(a.slug) + 1 || 99) - (q.ai.order.indexOf(b.slug) + 1 || 99));
  else if (q.sort === 'menor') list.sort((a, b) => a.fee - b.fee); else if (q.sort === 'maior') list.sort((a, b) => b.fee - a.fee); else if (q.sort === 'nome') list.sort((a, b) => a.name.localeCompare(b.name)); else list.sort((a, b) => (+!!b.featured) - (+!!a.featured));
  return list;
}
function viewBuscar() {
  const q = S.q, list = searchResults();
  const sel = (id, label, opts, val) => `<div class="field"><label for="${id}">${label}</label><select id="${id}" data-filter="${id}">${opts.map(([v, l]) => `<option value="${v}" ${String(val) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
  return `<div class="page"><div class="intro"><h1>Buscar artistas</h1><p class="small muted">Os perfis cadastrados aparecem após publicação pelo músico. Perfis de demonstração são identificados no próprio perfil.</p></div>${publicDirectoryError ? `<p class="security-note" role="status">Não foi possível carregar perfis cadastrados agora: ${esc(publicDirectoryError)}</p>` : ''}${finder()}
  ${q.ai ? `<div class="ai-answer"><span class="from-ai">${q.ai.mode === 'real' ? 'Leitura da IA' : 'Leitura da IA (simulada)'}</span><p>${esc(q.ai.summary)}</p>${q.ai.why?.length ? `  <ul style="margin:0;padding-left:20px">${q.ai.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}<div class="row"><button class="btn text" data-act="clear-ai">Limpar a leitura</button></div></div>` : ''}
  <div class="filters">${sel('fType', 'Tipo de artista', [['', 'Todos os tipos'], ...TYPES.map(t => [t, t === 'Solo' ? 'Músico solo' : t])], q.type)}${sel('fEvent', 'Tipo de evento', [['', 'Qualquer evento'], ...EVENTS.map(e => [e, e])], q.event)}${sel('fMax', 'Cachê até', [['', 'Qualquer valor'], ['800', 'R$ 800'], ['1500', 'R$ 1.500'], ['2500', 'R$ 2.500'], ['4000', 'R$ 4.000']], q.max)}${sel('fSort', 'Ordenar por', [['relevancia', 'Relevância'], ['menor', 'Menor cachê'], ['maior', 'Maior cachê'], ['nome', 'Nome']], q.sort)}<button class="btn" data-act="clear-filters">Limpar</button></div>
  <span class="muted">${plural(list.length, 'artista encontrado', 'artistas encontrados')}</span>
  ${list.length ? `<div class="cards">${list.map(card).join('')}</div>` : `<div class="section narrow"><h2>Ninguém com esses filtros.</h2><p class="muted">Tente outro estilo, aumente o cachê máximo ou busque em todo o estado.</p><div class="row"><button class="btn" data-act="clear-filters">Limpar filtros</button></div></div>`}</div>`;
}
const hugoBusy = dt => S.shows.some(s => s.date && ['confirmed', 'proposal'].includes(s.stage) && iso(s.date) === iso(dt));
function artistProfileReady(artist = S.artist): boolean {
  return Boolean(artist.name?.trim() && artist.city?.trim() && artist.uf &&
    artist.styles?.length && artist.events?.length && artist.bio?.trim());
}
function profileForm() {
  const a = S.artist, socials = a.socials || { instagram: a.instagram };
  const videos = a.videos || [];
  const photos = a.photos || [];
  return `<section class="section"><h2>${icon('image')}Perfil público</h2><p class="small muted">Preencha as informações que contratantes verão. Para publicar, informe nome, cidade, estado, estilo, eventos atendidos e descrição. O cachê é combinado diretamente com o artista; a plataforma não processa pagamentos.</p>
    <form class="piece profile-edit-form" data-form="artist-profile" novalidate><div class="form">
      <div class="field"><label for="profile-name">Nome artístico</label><input id="profile-name" name="artistName" maxlength="120" value="${esc(a.name)}" required></div>
      <div class="field"><label for="profile-type">Formato</label><select id="profile-type" name="artistType">${TYPES.map(type => `<option value="${type}" ${a.type === type ? 'selected' : ''}>${type}</option>`).join('')}</select></div>
      <div class="field"><label for="profile-city">Cidade</label><input id="profile-city" name="artistCity" maxlength="120" value="${esc(a.city)}" autocomplete="address-level2"></div>
      <div class="field"><label for="profile-uf">Estado</label><select id="profile-uf" name="artistUf"><option value="">Selecione</option>${UFS.map(([uf, label]) => `<option value="${uf}" ${a.uf === uf ? 'selected' : ''}>${label} (${uf})</option>`).join('')}</select></div>
      <div class="field wide"><label for="profile-styles">Estilos musicais</label><input id="profile-styles" name="artistStyles" maxlength="320" value="${esc((a.styles || []).join(', ') || a.genre)}" placeholder="Ex.: MPB, samba, pop"></div>
      <div class="field wide"><label for="profile-events">Eventos atendidos</label><input id="profile-events" name="artistEvents" maxlength="400" value="${esc((a.events || []).join(', '))}" placeholder="Ex.: Casamento, aniversário, corporativo"></div>
      <div class="field"><label for="profile-members">Integrantes</label><input id="profile-members" name="artistMembers" type="number" min="1" max="50" value="${a.members || 1}"></div>
      <div class="field"><label for="profile-formation">Formação do show</label><input id="profile-formation" name="artistFormation" maxlength="120" value="${esc(a.formation)}" placeholder="Ex.: voz e violão"></div>
      <div class="field"><label for="profile-fee">Cachê inicial (R$)</label><input id="profile-fee" name="artistFee" type="number" min="0" max="1000000" step="1" value="${a.minFee || a.baseFee || 0}"></div>
      <div class="field wide"><label for="profile-bio">Apresentação</label><textarea id="profile-bio" name="artistBio" maxlength="4000" required>${esc(a.bio)}</textarea></div>
      <div class="field wide photo-upload-field"><label for="profile-photos">${icon('image', 16)}Fotos do anúncio</label><input id="profile-photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple><span class="small muted">JPG, PNG, WebP ou GIF; até 5 fotos no total. As imagens são reduzidas e salvas na sua conta.</span></div>
      ${photos.length ? `<div class="wide photo-manager" aria-label="Fotos adicionadas">${photos.map((photo, i) => `<div class="photo-manager-card"><img src="${esc(photo)}" alt="Foto ${i + 1} do anúncio"><div class="row">${i === 0 ? '<span class="photo-cover-label">Capa</span>' : `<button class="btn sm" type="button" data-act="photo-cover" data-arg="${i}">${icon('image', 16)}Usar na capa</button>`}<button class="btn sm text" type="button" data-act="photo-remove" data-arg="${i}">${icon('trash', 16)}Remover</button></div></div>`).join('')}</div>` : ''}
      ${SOCIALS.map(social => `<div class="field"><label for="profile-${social.id}">${icon(social.id, 16)}${social.label}</label><input id="profile-${social.id}" name="social-${social.id}" type="url" inputmode="url" placeholder="${social.id === 'instagram' ? '@seuusuario ou https://instagram.com/...' : `Link do ${social.label}`}" value="${esc(socials[social.id] || (social.id === 'instagram' ? a.instagram : ''))}"></div>`).join('')}
      <div class="wide profile-media-heading"><h3>${icon('video')}Vídeos de shows</h3><p class="small muted">Cole links públicos do YouTube ou Vimeo. Eles aparecem incorporados no anúncio e podem ser trocados quando quiser.</p></div>
      ${Array.from({ length: 3 }, (_, i) => `<div class="field"><label for="profile-video-title-${i}">${icon('video', 16)}Título do vídeo ${i + 1}</label><input id="profile-video-title-${i}" name="videoTitle${i}" maxlength="80" placeholder="Ex.: Show ao vivo em Campinas" value="${esc(videos[i]?.title || '')}"></div><div class="field"><label for="profile-video-url-${i}">${icon('link', 16)}Link do vídeo ${i + 1}</label><input id="profile-video-url-${i}" name="videoUrl${i}" type="url" inputmode="url" placeholder="https://youtu.be/..." value="${esc(videos[i]?.url || '')}"></div>`).join('')}
    </div><p class="small form-error" data-error aria-live="polite"></p><button class="btn primary" type="submit">${icon('image')}Salvar perfil, fotos e vídeos</button></form></section>`;
}
function repertoireAudioView() {
  const tracks = S.repertoireTracks || [];
  return `<section class="section repertoire-audio"><div class="head"><div><h2>${icon('headphones')}Áudios do repertório</h2><p class="small muted">Prévia no anúncio deste navegador. Para contratantes em outros dispositivos ouvirem, é preciso publicar os arquivos em um serviço de mídia.</p></div><span class="tag">${tracks.length}/5 faixas</span></div>
    <form class="piece audio-upload-form" data-form="repertoire-audio" novalidate><div class="form">
      <div class="field"><label for="repertoire-audio-title">${icon('music', 16)}Nome da faixa <span class="muted">(opcional)</span></label><input id="repertoire-audio-title" name="title" maxlength="70" placeholder="Se vazio, usamos o nome do arquivo"></div>
      <div class="field"><label for="repertoire-audio-file">${icon('upload', 16)}Arquivo de áudio</label><input id="repertoire-audio-file" name="audio" type="file" accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4" multiple required><span class="small muted">MP3, WAV ou M4A · até 90 segundos e 8 MB cada · limite total 20 MB</span></div>
    </div><p class="small muted">Envie apenas gravações suas ou que você tenha autorização para divulgar. Os arquivos são salvos na sua conta e ficam disponíveis nos seus dispositivos.</p><p class="small form-error" data-error aria-live="polite"></p><button class="btn primary" type="submit">${icon('upload')}Adicionar ao anúncio</button></form>
    ${tracks.length ? `<div class="repertoire-track-list">${tracks.map((track, index) => {
      const url = repertoireAudioUrls.get(track.id);
      return `<article class="repertoire-track"><span class="track-number">${String(index + 1).padStart(2, '0')}</span><div class="track-body"><div class="track-title">${icon('waveform', 16)}${esc(track.title)}</div>${url ? `<audio controls preload="none" src="${esc(url)}" aria-label="Ouvir ${esc(track.title)}"></audio>` : '<span class="small muted">Áudio indisponível neste navegador; reenvie o arquivo.</span>'}<span class="small muted">${mmss(track.duration)} · ${(track.size / (1024 * 1024)).toFixed(1)} MB</span></div><button class="btn sm text" type="button" data-act="repertoire-audio-delete" data-arg="${esc(track.id)}" aria-label="Remover ${esc(track.title)}">${icon('trash', 16)}</button></article>`;
    }).join('')}</div>` : '<p class="small muted">Nenhuma faixa adicionada ao anúncio ainda.</p>'}
  </section>`;
}
function spotifyArtistForm() {
  const profile = S.artist.spotifyProfile;
  return `<section class="section spotify-connection"><div class="head"><div><h2>${icon('spotify')}Perfil de artista no Spotify</h2><p class="small muted">Busque seu perfil público pelo link. A conexão usa apenas dados públicos do catálogo — não acessa sua conta, biblioteca ou reprodução pessoal.</p></div></div>
    <form class="piece spotify-profile-form" data-form="spotify-profile" novalidate><div class="field"><label for="spotify-artist-url">${icon('link', 16)}Link do perfil de artista</label><input id="spotify-artist-url" name="url" type="url" inputmode="url" placeholder="https://open.spotify.com/artist/..." value="${esc(profile?.url || '')}" required></div>
      <p class="small form-error" data-error aria-live="polite"></p><div class="row"><button class="btn primary" type="submit">${icon('search')}Buscar perfil no Spotify</button>${profile ? `<button class="btn sm text" type="button" data-act="spotify-profile-remove">${icon('trash', 16)}Remover do anúncio</button>` : ''}</div>
    </form>${profile ? `<div class="spotify-profile-preview">${profile.image ? `<img src="${esc(profile.image)}" alt="Imagem de ${esc(profile.name)} no Spotify" loading="lazy">` : `<span class="spotify-profile-placeholder">${icon('spotify', 32)}</span>`}<div class="spotify-profile-copy"><strong>${esc(profile.name)}</strong><span class="small muted">Perfil público conectado</span><a class="btn sm social-spotify" href="${esc(profile.url)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)}Abrir no Spotify</a></div></div>` : ''}
    <p class="small muted">Requer um app Spotify Developer configurado no servidor local. Em Development Mode, o Spotify exige uma conta Premium do proprietário do app. As credenciais ficam no arquivo .env e nunca são enviadas ao navegador.</p></section>`;
}
function socialButtons(socials: Partial<Record<SocialPlatform, string>>) {
  return SOCIALS.flatMap(social => {
    const url = socials[social.id] ? normalizeSocialUrl(social.id, socials[social.id]) : '';
    return url ? [`<a class="btn social-btn social-${social.id}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon(social.id)}${social.label}</a>`] : [];
  }).join('');
}
function contactForm(contact: Partial<ContactRecord> = {}) {
  return `<form class="piece contact-form" data-form="contact" data-contact-id="${esc(contact.id || '')}" novalidate><div class="form">
    <div class="field"><label for="contact-name">Nome ou empresa</label><input id="contact-name" name="name" maxlength="80" autocomplete="name" value="${esc(contact.name || '')}" required></div>
    <div class="field"><label for="contact-category">Grupo</label><select id="contact-category" name="category">${CONTACT_CATEGORIES.map(([id, label]) => `<option value="${id}" ${contact.category === id ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
    <div class="field"><label for="contact-phone">Telefone / WhatsApp</label><input id="contact-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(contact.phone || '')}" placeholder="(11) 90000-0000"></div>
    <div class="field"><label for="contact-email">E-mail</label><input id="contact-email" name="email" type="email" autocomplete="email" value="${esc(contact.email || '')}" placeholder="nome@exemplo.com"></div>
    <div class="field"><label for="contact-instagram">Instagram</label><input id="contact-instagram" name="instagram" value="${esc(contact.instagram || '')}" placeholder="@usuario"></div>
    <div class="field wide"><label for="contact-notes">Observações</label><textarea id="contact-notes" name="notes" maxlength="400" placeholder="Preferências, endereço, horários para contato…">${esc(contact.notes || '')}</textarea></div>
  </div><p class="small form-error" data-error aria-live="polite"></p><button class="btn primary" type="submit">${contact.id ? 'Salvar contato' : 'Adicionar contato'}</button>${contact.id ? '<button class="btn text" type="button" data-act="close-sheet">Cancelar</button>' : ''}</form>`;
}
function derivedContacts(): ContactRecord[] {
  const unique = new Map<string, ContactRecord>();
  for (const show of S.shows) {
    const clientKey = `cliente:${fold(show.who)}`;
    if (show.who && !unique.has(clientKey)) unique.set(clientKey, {
      id: `derived-${clientKey}`, category: 'cliente', name: show.who,
      phone: show.contact && !show.contact.includes('@') ? show.contact : '',
      email: show.contact.includes('@') ? show.contact : '',
      instagram: show.instagram || '', notes: `Shows: ${S.shows.filter(item => fold(item.who) === fold(show.who)).map(item => item.title).join(', ')}`,
    });
    const venueKey = `local:${fold(show.venue)}`;
    if (show.venue && !unique.has(venueKey)) unique.set(venueKey, {
      id: `derived-${venueKey}`, category: 'local', name: show.venue,
      phone: '', email: '', instagram: '', notes: `Cidade: ${show.city}. Shows: ${S.shows.filter(item => fold(item.venue) === fold(show.venue)).map(item => item.title).join(', ')}`,
    });
  }
  for (const contact of S.contacts) {
    const key = `${contact.category}:${fold(contact.name)}`;
    const existing = unique.get(key);
    if (existing) unique.set(key, { ...existing, ...contact, notes: [existing.notes, contact.notes].filter(Boolean).join(' · ') });
    else unique.set(key, contact);
  }
  return [...unique.values()];
}
function contactCard(contact: ContactRecord) {
  const phone = contact.phone.replace(/[^\d+]/g, '');
  const instagram = normalizeSocialUrl('instagram', contact.instagram);
  const showValue = contact.category === 'cliente' ? S.shows.filter(show => fold(show.who) === fold(contact.name)).map(show => total(show)).reduce((a, b) => a + b, 0) : 0;
  const categoryIcon = { cliente: 'contacts', local: 'map', empresario: 'report', equipe: 'music', outro: 'contacts' }[contact.category];
  return `<article class="contact-card"><div class="contact-card-head"><div class="icon-title"><span class="icon-badge">${icon(categoryIcon)}</span><div class="r-main"><div class="r-title">${esc(contact.name)}</div><div class="r-sub">${esc(contact.notes || 'Sem observações')}</div></div></div>${contact.id.startsWith('derived-') ? '<span class="small muted">Dos seus shows</span>' : `<div class="row"><button class="btn sm" data-act="edit-contact" data-arg="${esc(contact.id)}">${icon('edit', 16)}Editar</button><button class="btn sm text" data-act="delete-contact" data-arg="${esc(contact.id)}">${icon('trash', 16)}Excluir</button></div>`}</div>
    <div class="row contact-links">${phone ? `<a class="btn sm" href="tel:${esc(phone)}">${icon('phone', 16)}Ligar</a><a class="btn sm" href="https://wa.me/${esc(phone.replace(/\D/g, ''))}" target="_blank" rel="noopener noreferrer">${icon('contacts', 16)}WhatsApp</a>` : ''}${contact.email ? `<a class="btn sm" href="mailto:${esc(contact.email)}">${icon('mail', 16)}E-mail</a>` : ''}${instagram ? `<a class="btn sm social-instagram" href="${esc(instagram)}" target="_blank" rel="noopener noreferrer">${icon('instagram', 16)}Instagram</a>` : ''}${showValue ? `<span class="icon-title small muted">${icon('money', 16)}Cachês registrados: ${brl(showValue)}</span>` : ''}</div></article>`;
}
function contactsView() {
  const contacts = derivedContacts();
  return `<section class="section"><div class="head"><div><h1>Contatos organizados</h1><p class="lede">Clientes e locais ligados aos shows, além de empresários, equipe e outros contatos que você adicionar.</p></div></div></section>
    <section class="section"><h2>${icon('plus')}Novo contato</h2>${contactForm()}</section>
    ${CONTACT_CATEGORIES.map(([category, label]) => {
      const entries = contacts.filter(contact => contact.category === category);
      const categoryIcon = { cliente: 'contacts', local: 'map', empresario: 'report', equipe: 'music', outro: 'contacts' }[category];
      return `<section class="section contact-group"><div class="head"><div><h2>${icon(categoryIcon)}${label}</h2><p class="small muted">${entries.length ? plural(entries.length, 'contato', 'contatos') : 'Ainda não há contatos neste grupo.'}</p></div></div>${entries.length ? `<div class="contact-list">${entries.map(contactCard).join('')}</div>` : ''}</section>`;
    }).join('')}`;
}
function materialForm(material: Partial<Material> = {}) {
  const kinds = [...new Set([...MATERIAL_KINDS, ...S.materials.map(item => item.kind)])];
  return `<form class="piece material-form" data-form="material" data-material-id="${esc(material.id || '')}" novalidate><div class="form">
    <div class="field"><label for="material-title">Título</label><input id="material-title" name="title" maxlength="100" value="${esc(material.title || '')}" placeholder="Ex.: Vídeo do show no Bar Central" required></div>
    <div class="field"><label for="material-kind">Tipo</label><select id="material-kind" name="kind">${kinds.map(kind => `<option ${material.kind === kind ? 'selected' : ''}>${esc(kind)}</option>`).join('')}</select></div>
    <div class="field wide"><label for="material-url">${icon('link', 16)}Link do material <span class="muted">(opcional)</span></label><input id="material-url" name="url" type="url" inputmode="url" value="${esc(material.url || '')}" placeholder="https://…"></div>
    <div class="field wide"><label for="material-body">Descrição ou conteúdo</label><textarea id="material-body" name="body" maxlength="2000" placeholder="Anote detalhes para encontrar e reutilizar este material…">${esc(material.body || '')}</textarea></div>
  </div><p class="small form-error" data-error aria-live="polite"></p><button class="btn primary" type="submit">${material.id ? 'Salvar material' : 'Adicionar material'}</button>${material.id ? '<button class="btn text" type="button" data-act="close-sheet">Cancelar</button>' : ''}</form>`;
}
function materialCard(material: Material) {
  const url = typeof material.url === 'string' ? validHttpsUrl(material.url)?.href : '';
  const embed = material.kind === 'Vídeo' && url ? videoEmbedUrl(url) : null;
  const kindIcon = material.kind === 'Vídeo' ? 'video' : material.kind === 'Música' || material.kind === 'Áudio' ? 'music' : 'materials';
  return `<article class="material-card"><div class="material-card-head"><div class="icon-title"><span class="icon-badge">${icon(kindIcon)}</span><div class="r-main"><h3>${esc(material.title)}</h3><div class="r-sub">${esc(agentBy(material.agent)?.name || 'Você')} · ${fdate(material.at)}</div></div></div><div class="row"><button class="btn sm" data-act="edit-material" data-arg="${esc(material.id)}">${icon('edit', 16)}Editar</button><button class="btn sm text" data-act="delete-material" data-arg="${esc(material.id)}">${icon('trash', 16)}Excluir</button></div></div>${embed ? `<iframe class="artist-video" src="${esc(embed)}" title="${esc(material.title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>` : ''}${material.body ? `<p>${esc(material.body)}</p>` : ''}${url ? `<a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)}Abrir material</a>` : ''}</article>`;
}
function materialsView() {
  const groups = [...new Set(S.materials.map(material => material.kind))];
  return `<section class="section"><div class="head"><div><h1>Materiais</h1><p class="lede">Guarde vídeos, links, fotos, textos, documentos e referências úteis em um só lugar.</p></div></div></section>
    <section class="section"><h2>${icon('plus')}Adicionar ao acervo</h2>${materialForm()}</section>
    ${groups.length ? groups.map(kind => `<section class="section material-group"><div class="head"><h2>${esc(kind)}</h2><span class="small muted">${plural(S.materials.filter(item => item.kind === kind).length, 'item', 'itens')}</span></div><div class="material-list">${S.materials.filter(material => material.kind === kind).map(materialCard).join('')}</div></section>`) : '<section class="section"><p class="muted">Ainda não há materiais salvos. Adicione um link ou texto acima, ou salve uma peça preparada pelos especialistas.</p></section>'}`;
}
function viewArtistaPub(slug) {
  const a = artistBy(slug); if (!a) return `<div class="page"><h1>Artista não encontrado</h1><a class="btn" href="#buscar">Voltar para a busca</a></div>`;
  const isMarketplaceArtist = a.publicAccount === true;
  const isHugo = a.slug === 'hugo-lins' && (!authenticatedUser || S.artist.name.trim().toLowerCase() === 'hugo lins');
  const socials = isMarketplaceArtist ? a.socials || {} : isHugo ? { ...(S.artist.socials || {}), instagram: S.artist.socials?.instagram || S.artist.instagram } : { instagram: a.instagram };
  const videos = isMarketplaceArtist ? a.videos || [] : isHugo ? S.artist.videos || [] : [];
  const photos = isMarketplaceArtist ? (a.photos || []).filter(isStoredPhoto) : isHugo ? (S.artist.photos || []).filter(isStoredPhoto) : [];
  const photoGallery = photos.length > 1 ? `<section class="section"><h2>${icon('image')}Mais fotos</h2><div class="ad-photo-grid">${photos.slice(1).map((photo, i) => `<img src="${esc(photo)}" alt="Foto ${i + 2} de ${esc(a.name)}" loading="lazy">`).join('')}</div></section>` : '';
  const spotifyProfile = isHugo ? S.artist.spotifyProfile : undefined;
  const spotifyEmbed = spotifyProfile ? `<section class="section spotify-public"><div class="head"><div><h2>${icon('spotify')}Spotify de ${esc(spotifyProfile.name)}</h2><a class="btn sm social-spotify" href="${esc(spotifyProfile.url)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)}Abrir no Spotify</a></div></div><iframe class="spotify-embed" src="https://open.spotify.com/embed/artist/${encodeURIComponent(spotifyProfile.id)}?utm_source=generator&theme=0" title="Perfil de ${esc(spotifyProfile.name)} no Spotify" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe></section>` : '';
  const media = videos.length ? `<section class="section"><h2>${icon('video')}Vídeos de shows</h2><div class="video-grid">${videos.map(video => {
    const embed = videoEmbedUrl(video.url);
    return `<article class="video-card">${embed ? `<iframe class="artist-video" src="${esc(embed)}" title="${esc(video.title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>` : ''}<h3>${esc(video.title)}</h3><a class="btn sm" href="${esc(video.url)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)}Assistir vídeo</a></article>`;
  }).join('')}</div></section>` : '';
  if (!isMarketplaceArtist && isHugo && !S.listing.on) return `<div class="page narrow"><h1>Anúncio pausado</h1><p class="lede">O Hugo pausou o anúncio por enquanto.</p><a class="btn" href="#buscar">Ver outros artistas</a></div>`;
  const agenda = isHugo ? S.shows.filter(s => s.public && s.stage === 'confirmed' && s.date && s.date >= T0).sort((x, y) => x.date.getTime() - y.date.getTime()) : [];
  const similar = ARTISTS.filter(x => x.slug !== a.slug && x.styles.some(s => a.styles.includes(s))).slice(0, 3);
  return `<div class="page artist-profile-page"><a class="btn text artist-back" href="#buscar">Voltar para artistas</a><div class="artist-profile-grid"><div class="artist-main">
    <section class="artist-hero" aria-label="Perfil de ${esc(a.name)}"><div class="artist-cover">${picOf(a, 'artist-cover-image')}<div class="artist-cover-shade"></div><div class="artist-cover-copy"><span class="artist-eyebrow">${a.featured ? 'ARTISTA EM DESTAQUE' : 'MÚSICA AO VIVO'}</span><h1>${esc(a.name)}</h1><p>${a.styles.map(esc).join(' · ')}</p><span class="artist-location">${icon('map', 15)}${esc(a.city)}, ${a.uf}</span></div></div>
      <div class="artist-intro"><div><span class="artist-type">${a.type === 'Solo' ? 'Músico solo' : a.type === 'DJ' ? 'DJ' : `${a.type} · ${a.members} integrantes`}</span><p>${esc(a.bio)}</p></div><div class="artist-event-tags">${a.events.map(event => `<span>${esc(event)}</span>`).join('')}</div></div></section>
    ${a.example ? '<p class="small muted">Artista de exemplo.</p>' : ''}
    ${isHugo && !isMarketplaceArtist ? `<section class="section"><h2>${icon('calendar')}Agenda pública</h2><div class="rows">${agenda.length ? agenda.map(s => `<div class="r"><div class="when"><b>${s.date.getDate()}</b><span>${MO[s.date.getMonth()]}</span></div><div class="r-main"><div class="r-title">${esc(s.venue)}</div><div class="r-sub">${WDL[s.date.getDay()]} às ${hour(s.time)}, ${esc(s.city)}</div></div></div>`).join('') : '<p class="muted">Nenhum show público na agenda.</p>'}</div></section><section class="section"><h2>${icon('music')}Repertório</h2><p class="muted">${[...S.songs].sort((x, y) => y.energy - x.energy).slice(0, 8).map(x => esc(x.title)).join(', ')} e outras.</p></section><section class="section public-audio"><h2>${icon('headphones')}Ouça o repertório</h2>${(S.repertoireTracks || []).length ? `<div class="repertoire-track-list">${S.repertoireTracks.map((track, index) => {
      const url = repertoireAudioUrls.get(track.id);
      return `<article class="repertoire-track"><span class="track-number">${String(index + 1).padStart(2, '0')}</span><div class="track-body"><div class="track-title">${icon('waveform', 16)}${esc(track.title)}</div>${url ? `<audio controls preload="none" src="${esc(url)}" aria-label="Ouvir ${esc(track.title)}"></audio>` : '<span class="small muted">Áudio temporariamente indisponível.</span>'}</div></article>`;
    }).join('')}</div>` : '<p class="muted">O músico ainda não adicionou gravações ao anúncio.</p>'}</section><section class="section"><h2>${icon('music')}Formatos e eventos</h2><p>Voz e violão, a partir de ${S.artist.baseDur} minutos. Faz ${a.events.map(e => e.toLowerCase()).join(', ')}.</p></section>` : `<section class="section"><h2>Eventos</h2><p>${a.events.map(esc).join(', ')}.</p>${isMarketplaceArtist && a.formation ? `<p>Formato: ${esc(a.formation)}.</p>` : ''}</section>`}
    ${photos.length ? photoGallery : ''}
    ${isHugo ? spotifyEmbed : ''}
    ${media}
    <section class="section"><h2>Parecidos</h2><div class="cards">${similar.map(card).join('')}</div></section></div>
    <aside class="aside artist-booking" aria-label="Contratar"><span class="artist-booking-label">INVESTIMENTO</span><div><span class="small muted">Cachê a partir de</span><div class="fee">${brl(a.fee)}</div><span class="small muted">O valor final depende do evento e é combinado com o artista.</span></div>
      <div class="field"><label for="chkDate">Consulte uma data</label><input type="date" id="chkDate" class="plain" min="${iso(T0)}" aria-describedby="date-hint verdict"><span class="small muted" id="date-hint">Escolha uma data futura para verificar a agenda.</span></div><p class="verdict" id="verdict" role="status" aria-live="polite"></p>
      <button class="btn primary booking-cta" data-act="${isMarketplaceArtist ? 'contact-request' : 'quote'}" data-arg="${a.slug}">${isMarketplaceArtist ? 'Solicitar contato' : 'Consultar orçamento'} <span aria-hidden="true">→</span></button><div class="social-links">${socialButtons(socials)}</div>
      ${isMarketplaceArtist ? '<p class="small muted">Seu pedido ficará disponível apenas para este artista. O cachê é combinado diretamente entre vocês; a plataforma não recebe pagamentos.</p>' : '<p class="small muted">Demonstração: o pedido não é enviado. Para contato, use os canais exibidos acima.</p>'}
      ${isMarketplaceArtist ? `<button class="btn text" type="button" data-act="report-profile" data-arg="${esc(a.slug)}">Denunciar este perfil</button>` : ''}</aside></div></div>`;
}
function quoteSheet(slug) {
  const a = artistBy(slug);
  const selectedDate = $('#chkDate')?.value || '';
  openSheet(`<div class="row between"><h2 id="sheetTitle">Simular pedido de orçamento</h2><button class="btn text" data-act="close-sheet">Fechar</button></div><p class="small muted" id="quote-demo-note">Esta é uma demonstração: não informe dados reais. O pedido não será enviado ao artista. Se você estiver conectado como músico, os dados de teste poderão ser salvos na sua conta.</p><form class="form" id="quoteForm" data-slug="${slug}" aria-describedby="quote-demo-note" autocomplete="off" novalidate>
    <div class="field"><label for="q-name">Nome fictício</label><input id="q-name" maxlength="80" required></div><div class="field"><label for="q-phone">WhatsApp fictício</label><input id="q-phone" type="tel" inputmode="tel" maxlength="40" placeholder="(11) 90000-0000" required></div>
    <div class="field wide"><label for="q-instagram">Instagram de exemplo <span class="muted">(opcional)</span></label><input id="q-instagram" maxlength="40" placeholder="@seuusuario"></div>
    <div class="field"><label for="q-event">Tipo de evento</label><select id="q-event">${EVENTS.map(e => `<option>${e}</option>`).join('')}</select></div><div class="field"><label for="q-date">Data</label><input id="q-date" type="date" min="${iso(T0)}" value="${esc(selectedDate)}"></div>
    <div class="field"><label for="q-city">Cidade</label><input id="q-city" autocomplete="address-level2"></div><div class="field"><label for="q-venue">Nome do local <span class="muted">(opcional)</span></label><input id="q-venue" placeholder="Salão, bar, sítio…"></div>
    <div class="field wide"><label for="q-address">Endereço do show <span class="muted">(opcional)</span></label><input id="q-address" autocomplete="street-address" placeholder="Rua, número, bairro"></div>
    <div class="field"><label for="q-time">Horário previsto <span class="muted">(opcional)</span></label><input id="q-time" type="time"></div><div class="field"><label for="q-guests">Número de convidados <span class="muted">(opcional)</span></label><input id="q-guests" type="number" min="1" inputmode="numeric"></div>
    <div class="field wide"><label for="q-msg">Detalhes de exemplo do evento</label><textarea id="q-msg" maxlength="1000" placeholder="Horário, estilo desejado, estrutura do local e outros detalhes"></textarea></div><p class="small wide" id="q-err" style="color:var(--late)"></p><div class="wide row"><button class="btn primary" type="submit">Simular pedido</button></div></form>`);
}
async function openContactRequest(slug: string): Promise<void> {
  const artist = artistBy(slug);
  if (!artist?.publicAccount) return toast('Pedidos reais estão disponíveis apenas para perfis cadastrados.');
  if (!authenticatedUser) {
    pendingContactSlug = slug;
    showAuthGate('register');
    ($('#authRole') as HTMLSelectElement).value = 'contractor';
    return;
  }
  if (authenticatedUser.role !== 'contractor') {
    return toast('Acesse uma conta de contratante para solicitar contato com este artista.');
  }
  try {
    const consentResponse = await fetch('/api/account/consents', { credentials: 'same-origin', cache: 'no-store' });
    const consentResult = await responseJson(consentResponse);
    const required = consentResult.required || {};
    const consent = consentResult.consent;
    const termsCurrent = consent?.terms_version === required.terms?.version;
    const privacyCurrent = consent?.privacy_version === required.privacy?.version;
    if (!termsCurrent || !privacyCurrent) {
      openSheet(`<div class="row between"><h2 id="sheetTitle">Aceite obrigatório</h2><button class="btn text" data-act="close-sheet">Cancelar</button></div>
        <p class="small muted">Antes do primeiro contato, confirme as versões vigentes dos termos e da política de privacidade.</p>
        <form class="piece" id="termsConsentForm" data-terms="${esc(required.terms?.version || '')}" data-privacy="${esc(required.privacy?.version || '')}" novalidate>
          <section class="security-note"><h3>${esc(required.terms?.title || 'Termos de Uso')}</h3><p class="small">${esc(required.terms?.body || '')}</p></section>
          <section class="security-note"><h3>${esc(required.privacy?.title || 'Política de Privacidade')}</h3><p class="small">${esc(required.privacy?.body || '')}</p></section>
          <label class="row" for="terms-consent"><input id="terms-consent" type="checkbox" required><span>Li e concordo com os Termos de Uso e com a Política de Privacidade vigentes.</span></label>
          <p class="small form-error" data-error aria-live="polite"></p>
          <button class="btn primary" type="submit" disabled>Continuar</button>
        </form>`);
      const form = $('#termsConsentForm') as HTMLFormElement | null;
      const checkbox = $('#terms-consent') as HTMLInputElement | null;
      if (form && checkbox) {
        checkbox.onchange = () => {
          const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
          if (button) button.disabled = !checkbox.checked;
        };
        form.onsubmit = async event => {
          event.preventDefault();
          if (!checkbox.checked) return;
          const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
          if (button) button.disabled = true;
          try {
            const response = await fetch('/api/account/consents', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ accept: true, termsVersion: form.dataset.terms, privacyVersion: form.dataset.privacy }),
            });
            await responseJson(response);
            $('#sheet').close();
            await openContactRequest(slug);
          } catch (error) {
            const output = form.querySelector<HTMLElement>('[data-error]');
            if (output) output.textContent = error instanceof Error ? error.message : 'Não foi possível registrar o aceite.';
            if (button) button.disabled = false;
          }
        };
      }
      return;
    }
  } catch (error) {
    openSheet(`<div class="row between"><h2 id="sheetTitle">Não foi possível confirmar o aceite</h2><button class="btn text" data-act="close-sheet">Fechar</button></div><p class="form-error">${esc(error instanceof Error ? error.message : 'Tente novamente.')}</p>`);
    return;
  }
  openSheet('<h2 id="sheetTitle">Carregando aviso de compartilhamento…</h2><p class="muted">Aguarde enquanto confirmamos a versão vigente do aviso.</p>');
  try {
    const response = await fetch('/api/legal/contact-sharing', { credentials: 'same-origin', cache: 'no-store' });
    const result = await responseJson(response);
    const document = result.document;
    if (!document || typeof document.version !== 'string' || typeof document.body !== 'string') {
      throw new Error('O aviso de compartilhamento retornado pelo servidor é inválido.');
    }
    if (!$('#sheet').open) return;
    const selectedDate = ($('#chkDate') as HTMLInputElement | null)?.value || '';
    const availableEvents = artist.events.length ? artist.events : EVENTS;
    $('#sheetBody').innerHTML = `<div class="row between"><h2 id="sheetTitle">Solicitar contato com ${esc(artist.name)}</h2><button class="btn text" data-act="close-sheet">Fechar</button></div>
      <p class="small muted">O músico receberá este pedido na área de solicitações. O valor e o pagamento do cachê são combinados diretamente entre vocês; a plataforma não cobra nem processa esse pagamento.</p>
      ${document.acceptingRequests ? '' : '<p class="security-note" role="status"><strong>Solicitações temporariamente desativadas.</strong> O aviso de compartilhamento ainda precisa de revisão jurídica e publicação pela administração.</p>'}
      <form class="piece contact-request-form" id="contactRequestForm" data-slug="${esc(slug)}" data-version="${esc(document.version)}" novalidate>
        <div class="form">
          <div class="field"><label for="request-name">Seu nome</label><input id="request-name" name="name" maxlength="120" autocomplete="name" value="${esc(authenticatedUser.displayName)}" required></div>
          <div class="field"><label for="request-email">E-mail para resposta</label><input id="request-email" name="email" type="email" maxlength="254" autocomplete="email" value="${esc(authenticatedUser.email || '')}" required></div>
          <div class="field"><label for="request-phone">Telefone / WhatsApp <span class="muted">(opcional)</span></label><input id="request-phone" name="phone" type="tel" inputmode="tel" maxlength="40" autocomplete="tel"></div>
          <div class="field"><label for="request-event">Tipo de evento</label><select id="request-event" name="eventType">${availableEvents.map(event => `<option value="${esc(event)}">${esc(event)}</option>`).join('')}</select></div>
          <div class="field"><label for="request-date">Data <span class="muted">(opcional)</span></label><input id="request-date" name="eventDate" type="date" min="${iso(T0)}" value="${esc(selectedDate)}"></div>
          <div class="field"><label for="request-city">Cidade</label><input id="request-city" name="city" maxlength="120" autocomplete="address-level2" value="${esc(artist.city)}" required></div>
          <div class="field wide"><label for="request-message">Detalhes do evento</label><textarea id="request-message" name="message" maxlength="2000" required placeholder="Conte o que o artista precisa saber para responder ao seu pedido.">${''}</textarea></div>
          <div class="field wide security-note"><strong>${esc(document.title)} · ${esc(document.version)}</strong><p class="small muted">${esc(document.body)}</p>
            <label class="row" for="request-consent"><input id="request-consent" name="consent" type="checkbox" required ${document.acceptingRequests ? '' : 'disabled'}><span>Li e concordo com o compartilhamento dos dados preenchidos com este artista para responder a este pedido.</span></label>
          </div>
        </div>
        <p class="small form-error" data-error aria-live="polite"></p>
        <button class="btn primary" type="submit" ${document.acceptingRequests ? '' : 'disabled'}>Enviar pedido de contato</button>
      </form>`;
    bindSheet();
  } catch (error) {
    console.error('Não foi possível carregar o aviso de compartilhamento.', error);
    if ($('#sheet').open) {
      $('#sheetBody').innerHTML = `<div class="row between"><h2 id="sheetTitle">Não foi possível abrir o pedido</h2><button class="btn text" data-act="close-sheet">Fechar</button></div><p class="form-error">${esc(error instanceof Error ? error.message : 'Tente novamente mais tarde.')}</p>`;
    }
  }
}

function openReportProfile(slug: string): void {
  const artist = artistBy(slug);
  if (!artist?.publicAccount) return toast('Este perfil não aceita denúncias pela plataforma.');
  if (!authenticatedUser) {
    pendingReportSlug = slug;
    showAuthGate('register');
    return;
  }
  openSheet(`<div class="row between"><h2 id="sheetTitle">Denunciar ${esc(artist.name)}</h2><button class="btn text" data-act="close-sheet">Fechar</button></div>
    <p class="small muted">A denúncia será analisada pela equipe de moderação. Envie apenas informações necessárias para explicar o problema.</p>
    <form class="piece" id="profileReportForm" data-slug="${esc(slug)}" novalidate>
      <div class="field"><label for="report-reason">Motivo</label><select id="report-reason" name="reason"><option value="fake_profile">Perfil falso ou identidade enganosa</option><option value="inappropriate_content">Conteúdo inadequado</option><option value="fraud">Suspeita de fraude</option><option value="privacy">Privacidade ou uso indevido de dados</option><option value="other">Outro motivo</option></select></div>
      <div class="field"><label for="report-details">Detalhes <span class="muted">(opcional)</span></label><textarea id="report-details" name="details" maxlength="1000"></textarea></div>
      <p class="small form-error" data-error aria-live="polite"></p><button class="btn primary" type="submit">Enviar denúncia</button>
    </form>`);
}

function parseEvent(text) {
  const t = fold(text), out: Record<string, string> = {};
  const city = [...new Set(ARTISTS.map(a => a.city))].find(c => t.includes(fold(c))); if (city) out.city = city;
  const alias = /\brio\b/.test(t) ? 'RJ' : /\bbh\b/.test(t) ? 'MG' : /\bsampa\b/.test(t) ? 'SP' : '';
  const uf = UFS.find(([u, n]) => new RegExp(`(^|[^a-z])${fold(n)}([^a-z]|$)`).test(t) && fold(n) !== 'para' || new RegExp(`\\b${u}\\b`).test(text)); if (!city && (uf || alias)) out.uf = uf ? uf[0] : alias;
  const style = STYLES.find(s => t.includes(fold(s))); if (style) out.style = style; if (/raiz|modao|\bviola\b|caipira/.test(t) && !style) out.style = 'Sertanejo';
  const ev = /casament/.test(t) ? 'Casamento' : /aniver|15 anos/.test(t) ? 'Aniversário' : /empresa|corporat|confrat/.test(t) ? 'Corporativo' : /bar|restaurante/.test(t) ? 'Bar' : /festa/.test(t) ? 'Festa' : ''; if (ev) out.event = ev;
  const typ = /\bdj\b/.test(t) ? 'DJ' : /dupla/.test(t) ? 'Dupla' : /banda/.test(t) ? 'Banda' : /voz e violao|solo|acustic/.test(t) ? 'Solo' : ''; if (typ) out.type = typ;
  const m = /ate\s*(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(\s*mil)?/.exec(t); if (m) { let v = Number(m[1].replace(/\./g, '')); if (m[2]) v *= 1000; out.max = String(v); }
  return out;
}
async function aiFind(text) {
  S.q.text = text; let res = null;
  if (AI_MODE === 'real' && SAMPLE) {
    try { res = await SAMPLE.json(`Você ajuda um contratante a achar músicos para um evento. Leia o pedido e escolha filtros e até 4 artistas da lista.\nResponda só JSON: {"filtros":{"uf":"","cidade":"","estilo":"","tipo":"","evento":"","cache_max":0},"resumo":"uma frase em português","recomendados":[{"slug":"","motivo":"frase curta"}]}\nUse só valores destas listas. estilos: ${STYLES.join(', ')}. tipos: ${TYPES.join(', ')}. eventos: ${EVENTS.join(', ')}.\nPedido: ${text}\nArtistas: ${JSON.stringify(ARTISTS.map(a => ({ slug: a.slug, nome: a.name, tipo: a.type, cidade: a.city, uf: a.uf, estilos: a.styles, cache_a_partir: a.fee, eventos: a.events })))}`, { modelTier: 'quick' }); }
    catch (e) { if (['not_granted', 'sampling_disabled', 'capability_disabled', 'capability_removed', 'not_declared'].includes(e.code)) AI_MODE = 'sim'; res = null; }
  }
  if (res && res.filtros) {
    const f = res.filtros; Object.assign(S.q, { uf: UFS.some(u => u[0] === f.uf) ? f.uf : '', city: f.cidade || '', style: STYLES.includes(f.estilo) ? f.estilo : '', type: TYPES.includes(f.tipo) ? f.tipo : '', event: EVENTS.includes(f.evento) ? f.evento : '', max: f.cache_max > 0 ? String(f.cache_max) : '' });
    const rec = (res.recomendados || []).filter(r => artistBy(r.slug)); S.q.ai = { mode: 'real', summary: String(res.resumo || 'Apliquei os filtros do seu pedido.'), order: rec.map(r => r.slug), why: rec.map(r => `<b>${esc(artistBy(r.slug).name)}</b>: ${esc(r.motivo)}`) };
  } else {
    const f = parseEvent(text); Object.assign(S.q, { uf: f.uf || '', city: f.city || '', style: f.style || '', type: f.type || '', event: f.event || '', max: f.max || '' });
    let list = searchResults(), widened = '';
    if (!list.length && S.q.city) { widened = S.q.city; S.q.uf = ARTISTS.find(a => a.city === S.q.city)?.uf || 'SP'; S.q.city = ''; list = searchResults(); }
    const EVP = { Casamento: 'para casamento', Aniversário: 'para aniversário', Corporativo: 'para evento de empresa', Bar: 'para bar ou restaurante', Festa: 'para festa' };
    const NO = { RJ: 'no Rio de Janeiro', PR: 'no Paraná', PA: 'no Pará', CE: 'no Ceará', ES: 'no Espírito Santo', RS: 'no Rio Grande do Sul', DF: 'no Distrito Federal', BA: 'na Bahia' };
    const inUf = u => NO[u] || `em ${UFS.find(x => x[0] === u)?.[1]}`, who = { Solo: 'um artista solo', DJ: 'um DJ', Banda: 'uma banda', Dupla: 'uma dupla' }[f.type] || 'um artista';
    const parts = [f.event && EVP[f.event], S.q.style && `de ${S.q.style.toLowerCase()}`, f.city && `em ${f.city}`, !f.city && S.q.uf && inUf(S.q.uf), f.max && `com cachê até ${brl(+f.max)}`].filter(Boolean);
    S.q.ai = { mode: 'sim', summary: parts.length || f.type ? `Entendi que você procura ${who}${parts.length ? ' ' + parts.join(', ') : ''}.${widened ? ` Não há artista com esse perfil em ${widened} ainda, então mostrei artistas de todo o estado.` : ''}` : 'Não consegui tirar filtros do pedido. Diga a cidade, o estilo e o tipo de evento.', order: list.slice(0, 3).map(a => a.slug), why: list.slice(0, 3).map(a => `<b>${esc(a.name)}</b>: ${a.styles.join(' e ').toLowerCase()} em ${esc(a.city)}, a partir de ${brl(a.fee)}${f.event && a.events.includes(f.event) ? `, faz ${f.event.toLowerCase()}` : ''}.`) };
  }
  if (location.hash !== '#buscar') location.hash = 'buscar'; else render();
}

/* ================= peças que aparecem dentro da conversa ================= */
const status = s => s.stage === 'done' ? (s.paid ? '<span class="status ok">Recebido</span>' : s.date && s.date < T0 ? '<span class="status late">Pagamento atrasado</span>' : '<span class="status">Realizado</span>') : s.stage === 'confirmed' ? '<span class="status on">Confirmado</span>' : s.stage === 'proposal' ? '<span class="status wait">Proposta enviada</span>' : '<span class="status">Conversa inicial</span>';
const showRow = s => `<a class="r ${S.highlight === s.id ? 'new' : ''}" href="#acervo-show-${s.id}">${s.date ? `<div class="when"><b>${s.date.getDate()}</b><span>${MO[s.date.getMonth()]}</span></div>` : '<div class="when"><b>?</b><span>sem data</span></div>'}<div class="r-main"><div class="r-title">${esc(s.title)}</div><div class="r-sub">${s.date ? `${WDL[s.date.getDay()]}${s.time ? ' às ' + hour(s.time) : ''}, ` : ''}${esc(place(s))}</div></div><div style="text-align:right"><div class="amount">${brl(total(s))}</div>${status(s)}</div></a>`;
const poster = s => `<div class="poster" role="img" aria-label="Cartaz do show ${esc(s.title)}"><img src="hugo-lins.png" alt=""><div class="txt"><span class="where">${esc(place(s))}</span><div class="name">Hugo<br>Lins</div><div class="whn">${s.date ? `${WDL[s.date.getDay()]} ${s.date.getDate()}/${s.date.getMonth() + 1}${s.time ? ', ' + hour(s.time) : ''}` : ''}</div></div></div>`;
function vu(c) {
  const segs = 24, got = Math.min(c.cost, S.money.other + c.expected), late = Math.min(c.cost - got, c.overdueTotal), g = Math.round(got / c.cost * segs), r = Math.round(late / c.cost * segs);
  return `<div class="vu" role="img" aria-label="${Math.round(got / c.cost * 100)}% das contas garantidas">${[...Array(segs)].map((_, i) => `<i class="${i < g ? 'g' : i < g + r ? 'r' : ''}"></i>`).join('')}</div>
    <div class="legend"><span><i style="background:var(--ok)"></i>${brl(got)} garantidos</span>${late ? `<span><i style="background:var(--late)"></i>${brl(c.overdueTotal)} atrasados</span>` : ''}<span><i style="background:var(--line)"></i>contas de ${brl(c.cost)}</span></div>`;
}
const P = (title, body, actions = '') => `<div class="piece"><div class="piece-head"><h3>${title}</h3>${actions}</div>${body}</div>`;
const CRISIS = [
  { w: 'Semana 1', t: 'Cobrar o Hotel Alfa', v: 'Dinheiro que já é seu.' }, { w: 'Semana 1', t: 'Pedir 50% de sinal do Aniversário Souza', v: `${brl(450)} antecipados.` },
  { w: 'Semana 2', t: 'Mandar as abordagens para os lugares sugeridos', v: 'Meta: um show novo.' }, { w: 'Semana 2', t: 'Oferecer quatro aulas de violão por mês', v: `${brl(480)} por mês.` },
  { w: 'Semana 3', t: 'Renegociar a parcela do violão para depois de dezembro', v: `${brl(250)} a menos neste mês.` }, { w: 'Semana 4', t: 'Fechar as sextas fixas no Bar do Zé', v: `${brl(2200)} por mês com quatro sextas.` },
];
const CHECKLIST = ['Confirmar horário e passagem de som com o local', 'Violão, cordas reserva e afinador', 'Cabos, capotraste e palheta', 'Setlist impresso ou no celular', 'Combinar onde estacionar e comer', 'Contrato e chave Pix à mão'];
const RIGHTS = [['Créditos da composição', 'Quem fez letra e melodia e a divisão combinada entre os autores.'], ['Associação de gestão coletiva', 'Os autores se filiam a uma associação ligada ao ECAD para cadastrar a obra e receber pela execução pública.'], ['Cadastro da obra', 'A associação cadastra a composição com os créditos combinados.'], ['Gravação e ISRC', 'Cada gravação recebe um ISRC, normalmente pela distribuidora ou pela associação.'], ['Distribuição', 'Uma distribuidora digital leva a faixa para Spotify, YouTube Music e outras plataformas.'], ['Roteiro musical dos shows', 'Informar as músicas tocadas nos shows ajuda a direcionar o dinheiro da execução pública aos autores.']];
function renderPiece(p, i = 0, last = false) {
  const c = calc();
  switch (p.type) {
    case 'draft': { const id = 'dr' + p.key; return P(esc(p.title), `<div class="draft" id="${id}">${esc(p.text)}</div>`, `<div class="row">${p.approval && S.approvals.some(a => a.id === p.approval) ? `<button class="btn sm primary" data-act="review" data-arg="${p.approval}">Revisar e aprovar</button>` : ''}<button class="btn sm" data-act="copy" data-arg="${id}">Copiar</button><button class="btn sm text" data-act="save" data-arg="${p.key}">Salvar no Acervo</button></div>`); }
    case 'today': { const top = c.overdue[0]; return P('Prioridade de hoje', `<p class="today-big">${top ? `Receber do ${esc(top.venue)} resolve o mês` : c.showsNeeded ? `Faltam ${plural(c.showsNeeded, 'show', 'shows')} para fechar o mês` : 'Mês coberto'}</p><p>${top ? `${brl(total(top))} já são seus e estão parados há ${-daysFrom(top.date) - 1} dias. Show novo leva semanas para virar dinheiro; cobrança leva dias.` : 'Bom momento para prospectar e reforçar a reserva.'}</p>${vu(c)}`, top ? `<button class="btn sm primary" data-act="review" data-arg="charge-${top.id}">Revisar a cobrança</button>` : ''); }
    case 'pending': { const pend = S.approvals.filter(a => !S.dismissed.has(a.id)); return P('Esperando por você', pend.length ? `<div class="rows">${pend.map(a => `<div class="r"><span class="knob" style="--c:${agentBy(a.agent).color};--sz:22px"></span><div class="r-main"><div class="r-title">${esc(a.title)}</div><div class="r-sub">${esc(a.who)}. ${esc(a.text)}</div></div>${a.apply ? `<button class="btn sm primary" data-act="apply" data-arg="${a.id}">Aplicar</button>` : a.needsRecreation ? '<span class="small muted">Refaça com o especialista</span>' : `<button class="btn sm" data-act="review" data-arg="${a.id}">Revisar</button>`}</div>`).join('')}</div>` : '<p class="muted">Nada esperando. Tudo aprovado.</p>'); }
    case 'report': { const done = S.shows.filter(s => s.stage === 'done'), conf = S.shows.filter(s => s.stage === 'confirmed'), got = sum(S.money.ledger.filter(l => l.v > 0).map(l => l.v)), spent = -sum(S.money.ledger.filter(l => l.v < 0).map(l => l.v));
      return P(`Relatório de ${MO[T0.getMonth()]}`, `<div class="kpis"><div><span>Recebido</span><b>${brl(got)}</b></div><div><span>Gastos lançados</span><b>${brl(spent)}</b></div><div><span>A receber</span><b>${brl(c.receivable)}</b></div><div><span>Folga</span><b>${runwayText(c.runwayDays)}</b></div></div>
      <p>${plural(done.length, 'show realizado', 'shows realizados')} e ${plural(conf.length, 'confirmado', 'confirmados')}. ${S.shows.filter(s => s.waiting).length} contratantes sem resposta. ${S.listing.leads ? `${plural(S.listing.leads, 'pedido chegou', 'pedidos chegaram')} pela vitrine.` : 'Nenhum pedido pela vitrine nesta sessão.'}</p>
      <div class="rows">${S.log.slice(0, 6).map(l => `<div class="r"><span class="knob" style="--c:${agentBy(l.agent).color};--sz:18px"></span><span class="r-main small">${l.text}</span><span class="small muted">${l.at}</span></div>`).join('') || '<p class="muted small">O time ainda não registrou ações hoje.</p>'}</div>`, `<a class="btn sm" href="#acervo-relatorio">Abrir no Acervo</a>`); }
    case 'team': return P('Seu time em um só chat', `<p class="small muted">O Maestro reúne todas estas especialidades aqui. Escolha uma área abaixo ou escreva o que precisa.</p><div class="rows">${AGENTS.slice(1).map(a => `<div class="r">${knob(a)}<div class="r-main"><div class="r-title">${a.name}</div><div class="r-sub">${a.role}</div></div></div>`).join('')}</div>`);
    case 'funnel': return P('Funil de shows', `<div class="funnel">${STAGES.map(([k, l]) => { const it = S.shows.filter(s => s.stage === k); return `<div class="fcol"><h3><span>${l}</span><span>${it.length}</span></h3>${it.map(s => `<a href="#acervo-show-${s.id}"><span class="r-title">${esc(s.title)}</span><span class="r-sub">${s.date ? fdate(s.date) : 'Sem data'}, ${brl(total(s))}</span>${s.waiting ? `<span class="status wait">${s.waiting} dias sem resposta</span>` : ''}</a>`).join('') || '<p class="small muted" style="padding:8px 0">Nenhum</p>'}</div>`; }).join('')}</div>`);
    case 'places': return P('Onde tocar', `<div class="rows">${PLACES.map(pl => `<div class="r"><div class="r-main"><div class="r-title">${pl.name}</div><div class="r-sub">Faz ${pl.what} e ${pl.why}. ${pl.fit}% de combinação.</div></div><button class="btn sm" data-act="ask" data-arg="Escreve uma abordagem para o ${esc(pl.name)}">Escrever abordagem</button></div>`).join('')}</div><p class="small muted">Lugares de exemplo.</p>`);
    case 'thermo': { const MAX = 3500; return P('Quanto se cobra na região', `<div class="thermo">${THERMO.map(t => `<div class="trow"><span class="r-title">${t.k}</span><div class="tbar"><div class="range" style="left:${t.lo / MAX * 100}%;width:${(t.hi - t.lo) / MAX * 100}%"></div><div class="med" style="left:${t.med / MAX * 100}%"></div><div class="you" style="left:${S.artist.baseFee / MAX * 100}%"></div></div><span class="num small">${brl(t.lo)} a ${brl(t.hi)}</span></div>`).join('')}</div><p class="small muted">Voz e violão na região. O ponto é o seu cachê-base; o traço, a mediana. Faixas de exemplo; no produto, vêm de cachês anônimos da rede.</p>`); }
    case 'leads': { const leads = S.shows.filter(s => s.fromVitrine); return P('Pedidos da vitrine', leads.length ? `<div class="rows">${leads.map(showRow).join('')}</div>` : `<p class="muted">Nenhum pedido nesta sessão. Abra o <a href="#artista-hugo-lins">seu anúncio</a> e peça um orçamento como contratante para ver o pedido chegar aqui.</p>`); }
    case 'month': return P('Seu mês', `<p>Sua reserva paga <b>${runwayText(c.runwayDays)}</b> de contas. Há <b>${brl(c.receivable)}</b> para receber${c.overdue.length ? `, sendo <b>${brl(c.overdueTotal)}</b> atrasados` : ''}. ${c.showsNeeded ? `Para fechar os próximos 30 dias, falta${c.showsNeeded > 1 ? 'm' : ''} <b>${plural(c.showsNeeded, 'show', 'shows')}</b>.` : 'Os próximos 30 dias estão cobertos.'}</p>${vu(c)}<div class="rows">${S.shows.filter(s => ['confirmed', 'done'].includes(s.stage) && !s.paid).map(s => `<div class="r"><div class="r-main"><div class="r-title">${esc(s.title)}</div><div class="r-sub">${fdate(s.date)}</div>${status(s)}</div><span class="amount">${brl(total(s))}</span><button class="btn sm" data-act="paid" data-arg="${s.id}">Recebi</button></div>`).join('')}</div>`);
    case 'crisis': { const n = CRISIS.filter((_, k) => S.tasks.has(k)).length; return P('Plano de quatro semanas', `<p class="small muted">${n} de ${CRISIS.length} passos feitos. Orientação para organizar a crise, não aconselhamento financeiro.</p><div class="rows">${CRISIS.map((t, k) => `<label class="task ${S.tasks.has(k) ? 'done' : ''}"><input type="checkbox" ${S.tasks.has(k) ? 'checked' : ''} data-act="task" data-arg="${k}"><span><span class="small muted">${t.w}</span><br><span class="what r-title">${t.t}</span><br><span class="small muted">${t.v}</span></span></label>`).join('')}</div>`); }
    case 'agenda': return P('Próximos shows', `<div class="rows">${S.shows.filter(s => s.date && s.stage === 'confirmed' && daysFrom(s.date) >= 0).sort((a, b) => a.date.getTime() - b.date.getTime()).map(showRow).join('') || '<p class="muted">Nenhum show confirmado.</p>'}</div><a class="btn sm" href="#acervo-shows">Abrir calendário completo</a>`);
    case 'setlist': { const s = showById(p.show), songs = (S.setlists[p.show] || []).map(songById).filter(Boolean), time = sum(songs.map(x => x.dur)) + Math.max(0, songs.length - 1) * 15;
      return P(`Setlist: ${esc(s.title)}`, `<p class="small muted">${mmss(time)} de música em ${s.dur} minutos de show, com 15 segundos entre as faixas.</p><div class="paper">${songs.map((x, k) => `<div class="r"><span class="n">${k + 1}</span><div class="r-main"><span class="r-title">${esc(x.title)}</span> <span class="r-sub">tom de ${x.key}, energia ${x.energy}</span></div><span class="small muted num">${mmss(x.dur)}</span></div>`).join('')}</div>`, `<a class="btn sm" href="#acervo-show-${s.id}">Ver o show</a>`); }
    case 'checklist': return P('Checklist do show', `<div class="rows">${CHECKLIST.map((t, k) => `<label class="task ${S.checks.has(k) ? 'done' : ''}"><input type="checkbox" ${S.checks.has(k) ? 'checked' : ''} data-act="check" data-arg="${k}"><span class="what">${t}</span></label>`).join('')}</div>`);
    case 'promo': { const s = showById(p.show); return P(`Divulgação: ${esc(s.title)}`, `<div class="split" style="gap:24px"><div class="rows">${promoPlan(s).map((pp, k) => { const w = d(daysFrom(s.date) + pp.at); return `<div class="r"><div class="r-main"><div class="r-title">${pp.what}</div><div class="r-sub">${fdate(w)}. ${pp.how}.</div></div>${w < T0 ? '<span class="status ok">Feito</span>' : `<button class="btn sm" data-act="promo" data-arg="${s.id}:${k}">Texto</button>`}</div>`; }).join('')}</div>${poster(s)}</div>`); }
    case 'poster': return P('Cartaz', poster(showById(p.show)), '<span class="small muted">Feito com a sua foto</span>');
    case 'songs': return P(`Repertório para ${S.eventType.toLowerCase()}`, `<div class="choice" role="group" aria-label="Evento">${['Bar', 'Casamento', 'Aniversário', 'Corporativo'].map(k => `<button aria-pressed="${S.eventType === k}" data-act="event" data-arg="${k}">${k}</button>`).join('')}</div><div class="paper">${S.songs.filter(x => x.tags.includes(S.eventType)).sort((a, b) => b.energy - a.energy).map((x, k) => `<div class="r"><span class="n">${k + 1}</span><div class="r-main"><span class="r-title">${esc(x.title)}</span> <span class="r-sub">${esc(x.ref)}, tom de ${x.key}</span></div><span class="small muted">energia ${x.energy}</span></div>`).join('')}</div>`);
    case 'rights': return P('Caminho de uma música autoral', `<div class="rows">${RIGHTS.map(([t, x], k) => `<div class="r"><span class="n" style="font-family:var(--display);font-size:16px;font-weight:700;width:24px;color:var(--muted)">${k + 1}</span><div class="r-main"><div class="r-title">${t}</div><div class="r-sub">${x}</div></div></div>`).join('')}</div><p class="small muted">Orientação geral. Regras e prazos mudam; confirme com a sua associação e a sua distribuidora.</p>`);
    case 'audio': return last ? audioPiece() : P('Gravação analisada', `<p class="muted small">Versão anterior. A análise mais recente está mais abaixo.</p>`);
    case 'metro': return metroPiece();
    case 'transpose': return transposePiece();
    case 'capo': return capoPiece();
    default: return '';
  }
}

/* ================= estúdio (áudio processado no navegador) ================= */
const ST = { ctx: null, orig: null, master: null, name: '', a: null, m: null, preset: 'equilibrado', amount: 1, ab: 'A', playing: null, startAt: 0, offset: 0, match: true, busy: '', tshift: 0, metro: { bpm: 80, on: false, beats: 4, cur: -1, next: 0, count: 0, timer: null, taps: [] }, sheet: 'G          D\nVocê é meu caminho, minha estrada\nEm         C\nMeu farol na madrugada', shift: 0 };
const PRESETS = { equilibrado: { label: 'Equilibrado', hint: 'Mais definição sem mudar o caráter', low: -1, mid: 0, pres: 1.5, air: 1.5, ratio: 2.5 }, voz: { label: 'Voz em destaque', hint: 'Médios à frente', low: -2, mid: -1.5, pres: 3.5, air: 1, ratio: 3 }, corpo: { label: 'Mais corpo', hint: 'Violão encorpado', low: 2, mid: 0, pres: 0, air: -1.5, ratio: 2.5 }, brilho: { label: 'Mais brilho', hint: 'Cordas mais abertas', low: -1.5, mid: 0, pres: 2, air: 3.5, ratio: 2.5 } };
const audioCtx = () => ST.ctx || (ST.ctx = new (window.AudioContext || window.webkitAudioContext)());
function demoBuffer() {
  const sr = 44100, n = sr * 24, L = new Float32Array(n), R = new Float32Array(n), CH = { G: [43, 47, 50, 55, 59, 67], D: [50, 57, 62, 66], Em: [40, 47, 52, 55, 59, 64], C: [48, 52, 55, 60, 64] }, prog = ['G', 'G', 'D', 'D', 'Em', 'Em', 'C', 'C'], beat = 0.75, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  prog.forEach((ch, bar) => { for (let b = 0; b < 4; b++) { const t0 = (bar * 4 + b) * beat, down = b % 2 === 0, notes = down ? CH[ch] : [...CH[ch]].reverse().slice(0, 4);
    notes.forEach((m, k) => { const start = Math.floor((t0 + k * 0.012) * sr), len = Math.floor(sr / hz(m)), buf = new Float32Array(len); for (let i = 0; i < len; i++) buf[i] = rnd() * (down ? 0.5 : 0.32); const dur = Math.min(Math.floor(beat * 1.6 * sr), n - start), pan = 0.35 + (k / 6) * 0.3; for (let i = 0, q = 0; i < dur; i++) { const nx = (q + 1) % len, v = buf[q]; buf[q] = 0.4985 * (v + buf[nx]); q = nx; L[start + i] += v * (1 - pan); R[start + i] += v * pan; } });
    if (b === 0) { const f = hz(CH[ch][0]), st = Math.floor(t0 * sr); for (let i = 0; i < sr * 2.2 && st + i < n; i++) { const v = Math.sin(2 * Math.PI * f * i / sr) * Math.exp(-i / (sr * 0.8)) * 0.55; L[st + i] += v; R[st + i] += v; } } } });
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); const g = 0.995 / pk; for (let i = 0; i < n; i++) { L[i] = Math.tanh(L[i] * g * 1.6) * 0.99; R[i] = Math.tanh(R[i] * g * 1.6) * 0.99; }
  const ab = audioCtx().createBuffer(2, n, sr); ab.copyToChannel(L, 0); ab.copyToChannel(R, 1); return ab;
}
async function renderAudio(buffer, build) { const off = new OfflineAudioContext(buffer.numberOfChannels, buffer.length, buffer.sampleRate), src = off.createBufferSource(); src.buffer = buffer; build(off, src).connect(off.destination); src.start(); return off.startRendering(); }
const biquad = (ctx, type, f, gain = 0, Q = 0.707) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = gain; b.Q.value = Q; return b; };
const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[n.length - 1]; };
async function loudness(buffer) {
  const k = await renderAudio(buffer, (c, s) => chain(s, biquad(c, 'highshelf', 1681, 4), biquad(c, 'highpass', 38, 0, 0.5))), sr = k.sampleRate, blk = Math.floor(0.4 * sr), hop = Math.floor(0.1 * sr), chs = [...Array(k.numberOfChannels)].map((_, i) => k.getChannelData(i)), ms = [];
  for (let st = 0; st + blk <= k.length; st += hop) { let z = 0; for (const ch of chs) { let a = 0; for (let i = st; i < st + blk; i += 2) a += ch[i] * ch[i]; z += a / (blk / 2); } ms.push(z); }
  const L = z => -0.691 + 10 * Math.log10(z || 1e-12), abs = ms.filter(z => L(z) > -70); if (!abs.length) return -70; const rel = L(sum(abs) / abs.length) - 10, gated = abs.filter(z => L(z) > rel); return L(sum(gated) / gated.length);
}
function peakDb(b) { let p = 0; for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c); for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > p) p = v; } } return 20 * Math.log10(p || 1e-9); }
function mono(b, maxSec = 90) { const n = Math.min(b.length, Math.floor(maxSec * b.sampleRate)), out = new Float32Array(n); for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c); for (let i = 0; i < n; i++) out[i] += x[i] / b.numberOfChannels; } return out; }
async function bands(buffer) {
  const cut = audioCtx().createBuffer(1, Math.min(buffer.length, buffer.sampleRate * 90), buffer.sampleRate); cut.copyToChannel(mono(buffer), 0);
  const e = b => { const x = b.getChannelData(0); let a = 0; for (let i = 0; i < x.length; i += 4) a += x[i] * x[i]; return a; }, f = (c, t, hz) => biquad(c, t, hz, 0, 0);
  const [lo, md, hi] = await Promise.all([renderAudio(cut, (c, s) => chain(s, f(c, 'lowpass', 250), f(c, 'lowpass', 250))), renderAudio(cut, (c, s) => chain(s, f(c, 'highpass', 250), f(c, 'highpass', 250), f(c, 'lowpass', 4000), f(c, 'lowpass', 4000))), renderAudio(cut, (c, s) => chain(s, f(c, 'highpass', 4000), f(c, 'highpass', 4000)))]);
  const [l, m, h] = [e(lo), e(md), e(hi)], t = l + m + h || 1; return { low: Math.round(l / t * 100), mid: Math.round(m / t * 100), high: Math.round(h / t * 100) };
}
function bpmOf(x, sr) { const hop = Math.floor(sr / 100), env = []; for (let i = 0; i + hop < x.length; i += hop) { let a = 0; for (let j = i; j < i + hop; j++) a += x[j] * x[j]; env.push(Math.sqrt(a / hop)); } const flux = env.map((v, i) => Math.max(0, v - (env[i - 1] || 0))); let best = 0, lag = 0; for (let l = 33; l <= 100; l++) { let a = 0; for (let i = l; i < flux.length; i++) a += flux[i] * flux[i - l]; if (a > best) { best = a; lag = l; } } let bpm = 6000 / lag; while (bpm < 70) bpm *= 2; while (bpm > 160) bpm /= 2; return Math.round(bpm); }
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], NOTES_PT = ['Dó', 'Dó sustenido', 'Ré', 'Ré sustenido', 'Mi', 'Fá', 'Fá sustenido', 'Sol', 'Sol sustenido', 'Lá', 'Lá sustenido', 'Si'];
function keyOf(x, sr) {
  const chroma = new Array(12).fill(0), N = 4096, step = Math.floor(sr * 0.5);
  for (let st = 0; st + N < x.length; st += step) for (let m = 40; m < 88; m++) { const w = 2 * Math.PI * (440 * Math.pow(2, (m - 69) / 12)) / sr, cw = 2 * Math.cos(w); let s1 = 0, s2 = 0; for (let i = 0; i < N; i++) { const s0 = x[st + i] + cw * s1 - s2; s2 = s1; s1 = s0; } chroma[m % 12] += Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - cw * s1 * s2)); }
  const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  const corr = (p, r) => { const mA = sum(chroma) / 12, mP = sum(p) / 12; let n = 0, da = 0, dp = 0; for (let i = 0; i < 12; i++) { const x1 = chroma[(i + r) % 12] - mA, y1 = p[i] - mP; n += x1 * y1; da += x1 * x1; dp += y1 * y1; } return n / Math.sqrt(da * dp || 1); };
  let best: { s: number; r: number; minor: boolean } = { s: -2, r: 0, minor: false }; for (let r = 0; r < 12; r++) { const a = corr(MAJ, r), b = corr(MIN, r); if (a > best.s) best = { s: a, r, minor: false }; if (b > best.s) best = { s: b, r, minor: true }; }
  return { root: best.r, minor: best.minor, label: `${NOTES_PT[best.r]} ${best.minor ? 'menor' : 'maior'} (${NOTES[best.r]}${best.minor ? 'm' : ''})` };
}
function stereoCorr(b) { if (b.numberOfChannels < 2) return 1; const l = b.getChannelData(0), r = b.getChannelData(1); let n = 0, a = 0, c = 0; for (let i = 0; i < Math.min(l.length, b.sampleRate * 60); i += 3) { n += l[i] * r[i]; a += l[i] * l[i]; c += r[i] * r[i]; } return n / Math.sqrt(a * c || 1); }
async function analyze(buffer) { const x = mono(buffer, 60), [lufs, b] = await Promise.all([loudness(buffer), bands(buffer)]); return { lufs, peak: peakDb(buffer), bands: b, bpm: bpmOf(x, buffer.sampleRate), key: keyOf(x, buffer.sampleRate), dur: buffer.duration, corr: stereoCorr(buffer) }; }
async function masterIt() {
  const p = PRESETS[ST.preset], k = ST.amount; ST.busy = 'Finalizando…'; refreshStudio();
  const out = await renderAudio(ST.orig, (c, s) => { const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 8; comp.ratio.value = 1 + (p.ratio - 1) * k; comp.attack.value = 0.012; comp.release.value = 0.2; const lim = c.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.06; return chain(s, biquad(c, 'highpass', 40), biquad(c, 'lowshelf', 140, p.low * k), biquad(c, 'peaking', 380, (p.mid - 1) * k, 0.9), biquad(c, 'peaking', 3200, p.pres * k, 0.8), biquad(c, 'highshelf', 9000, p.air * k), comp, lim); });
  const gain = Math.pow(10, (-14 - await loudness(out)) / 20), res = audioCtx().createBuffer(out.numberOfChannels, out.length, out.sampleRate);
  for (let ch = 0; ch < out.numberOfChannels; ch++) { const src = out.getChannelData(ch), dst = new Float32Array(src.length); for (let i = 0; i < src.length; i++) { const v = src[i] * gain; dst[i] = Math.abs(v) > 0.85 ? Math.sign(v) * (0.85 + 0.12 * Math.tanh((Math.abs(v) - 0.85) / 0.12)) : v; } res.copyToChannel(dst, ch); }
  ST.master = res; ST.m = await analyze(res); ST.busy = ''; ST.ab = 'B'; addLog(`Finalizou “${esc(ST.name)}” no ajuste ${p.label}`, null, 'estudio'); saveMaterial('Áudio', `${ST.name} (finalizada)`, `${p.label}, ${ST.m.lufs.toFixed(1).replace('.', ',')} LUFS`, 'estudio'); refreshStudio(); toast('Versão finalizada. Compare com a original.');
}
async function loadAudio(buffer, name) {
  stopPlay(); Object.assign(ST, { orig: buffer, name, master: null, m: null, a: null, ab: 'A', offset: 0, busy: 'Analisando…' });
  pushBot('estudio', `<p>Recebi “${esc(name)}”. Estou medindo volume, picos, frequências, andamento e tom.</p>`, [{ type: 'audio' }]);
  try { ST.a = await analyze(buffer); ST.busy = ''; ST.metro.bpm = ST.a.bpm; addLog(`Analisou “${esc(name)}”`, null, 'estudio'); const last = S.chats.maestro.at(-1); last.html = `<p>${quickAdvice(ST.a)}</p>`; refreshStudio(); }
  catch { ST.busy = ''; ST.orig = null; refreshStudio(); toast('Não consegui analisar esse áudio. Tente WAV ou MP3.'); }
}
function stopPlay() { if (ST.playing) { try { ST.playing.stop(); } catch {} ST.offset += audioCtx().currentTime - ST.startAt; ST.playing = null; } }
function play() { const ctx = audioCtx(); ctx.resume(); stopPlay(); const buf = ST.ab === 'B' && ST.master ? ST.master : ST.orig; if (!buf) return; if (ST.offset >= buf.duration) ST.offset = 0; const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; g.gain.value = ST.ab === 'A' && ST.match && ST.a && ST.m ? Math.pow(10, (ST.m.lufs - ST.a.lufs) / 20) : 1; src.connect(g).connect(ctx.destination); src.start(0, ST.offset); ST.startAt = ctx.currentTime; ST.playing = src; src.onended = () => { if (ST.playing === src) { ST.playing = null; ST.offset = 0; refreshStudio(); } }; tickWave(); }
function tickWave() { drawWave(); if (ST.playing) requestAnimationFrame(tickWave); }
function drawWave() {
  const cv = $('#wave'); if (!cv || !ST.orig) return; const buf = ST.ab === 'B' && ST.master ? ST.master : ST.orig, dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement), col = ST.ab === 'B' ? css.getPropertyValue('--ink').trim() : '#c084fc', mut = css.getPropertyValue('--line').trim(), data = buf.getChannelData(0), step = Math.max(1, Math.floor(data.length / w)), pos = ST.playing ? ST.offset + audioCtx().currentTime - ST.startAt : ST.offset, px = pos / buf.duration * w;
  for (let x = 0; x < w; x++) { let mn = 1, mx = -1; for (let i = x * step; i < (x + 1) * step && i < data.length; i += 8) { const v = data[i]; if (v < mn) mn = v; if (v > mx) mx = v; } g.fillStyle = x < px ? col : mut; g.fillRect(x, (1 - mx) * h / 2, 1, Math.max(1, (mx - mn) * h / 2)); }
}
function wavBlob(b) { const ch = b.numberOfChannels, n = b.length, bytes = 44 + n * ch * 2, v = new DataView(new ArrayBuffer(bytes)), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, bytes - 8, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true); const chs = [...Array(ch)].map((_, i) => b.getChannelData(i)); let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const s = Math.max(-1, Math.min(1, chs[c][i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; } return new Uint8Array(v.buffer); }
function zipStore(name, data) { const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); let crc = 0xffffffff; for (let i = 0; i < data.length; i++) crc = crcT[(crc ^ data[i]) & 0xff] ^ (crc >>> 8); crc = (crc ^ 0xffffffff) >>> 0; const fn = new TextEncoder().encode(name), lh = new DataView(new ArrayBuffer(30)), cd = new DataView(new ArrayBuffer(46)), end = new DataView(new ArrayBuffer(22)); const hdr = (dv, central) => { const o = central ? 2 : 0; dv.setUint32(0, central ? 0x02014b50 : 0x04034b50, true); if (central) dv.setUint16(4, 20, true); dv.setUint16(4 + o, 20, true); dv.setUint32(14 + o, crc, true); dv.setUint32(18 + o, data.length, true); dv.setUint32(22 + o, data.length, true); dv.setUint16(26 + o, fn.length, true); }; hdr(lh, false); hdr(cd, true); end.setUint32(0, 0x06054b50, true); end.setUint16(8, 1, true); end.setUint16(10, 1, true); end.setUint32(12, 46 + fn.length, true); end.setUint32(16, 30 + fn.length + data.length, true); return new Blob([lh, fn, data, cd, fn, end], { type: 'application/zip' }); }
function transpose(text, n) { const flat = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' }, chordRe = /^[A-G](#|b)?(m|maj7|M7|7|m7|sus2|sus4|dim|aug|add9|9|6|4|5|°|\+)*(\/[A-G](#|b)?)?$/, mv = r => NOTES[(NOTES.indexOf(flat[r] || r) + n + 120) % 12]; return text.split('\n').map(line => { const toks = line.trim().split(/\s+/).filter(Boolean); if (!toks.length || !toks.every(t => chordRe.test(t))) return line; return line.replace(/[A-G](#|b)?[^\s/]*(\/[A-G](#|b)?)?/g, ch => ch.replace(/^[A-G](#|b)?/, mv).replace(/\/([A-G](#|b)?)/, (_, r) => '/' + mv(r))); }).join('\n'); }
const capoFor = (k: number) => ([['C', 0], ['A', 9], ['G', 7], ['E', 4], ['D', 2]] as [string, number][]).map(([shape, base]) => ({ shape, capo: (k - base + 12) % 12 })).filter(x => x.capo <= 7).sort((a, b) => a.capo - b.capo).slice(0, 3);
function metroToggle() {
  const m = ST.metro, ctx = audioCtx(); ctx.resume(); if (m.on) { m.on = false; clearInterval(m.timer); m.cur = -1; refreshStudio(); return; }
  m.on = true; m.next = ctx.currentTime + 0.08; m.count = 0;
  m.timer = setInterval(() => { while (m.next < ctx.currentTime + 0.12) { const first = m.count % m.beats === 0, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = first ? 1500 : 1000; g.gain.setValueAtTime(0.0001, m.next); g.gain.exponentialRampToValueAtTime(0.5, m.next + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, m.next + 0.05); o.connect(g).connect(ctx.destination); o.start(m.next); o.stop(m.next + 0.06); const beat = m.count % m.beats; setTimeout(() => { m.cur = beat; document.querySelectorAll('.beat').forEach((el, i) => el.classList.toggle('on', i === beat)); }, Math.max(0, (m.next - ctx.currentTime) * 1000)); m.next += 60 / m.bpm; m.count++; } }, 25);
  refreshStudio();
}
const okOr = bad => bad ? '<span class="status late">ajustar</span>' : '<span class="status ok">ok</span>';
function audioPiece() {
  if (!ST.orig) return P('Gravação', `<p class="muted">${ST.busy || 'Nenhum áudio carregado.'}</p>`);
  const a = ST.a, m = ST.m, db = v => v.toFixed(1).replace('.', ','), row = (label, va, vb, fmt, test = null) => `<div class="l"><span>${label}</span><span>${fmt(va)}${vb !== undefined ? ` <span class="muted">para</span> <b>${fmt(vb)}</b>` : ''} ${test ? okOr(test(vb ?? va)) : ''}</span></div>`;
  return P(esc(ST.name), `<p class="small muted">${a ? `${mmss(a.dur)}, ${a.bpm} batidas por minuto, ${a.key.label}` : ST.busy}</p>
    <canvas class="wave" id="wave" data-act="seek" aria-label="Forma de onda; clique para escolher o ponto"></canvas>
    <div class="row between"><div class="row"><button class="btn primary sm" data-act="play">${ST.playing ? 'Pausar' : 'Ouvir'}</button><div class="ab" role="group" aria-label="Comparar"><button aria-pressed="${ST.ab === 'A'}" data-act="ab" data-arg="A">Original</button><button aria-pressed="${ST.ab === 'B'}" data-act="ab" data-arg="B" ${ST.master ? '' : 'disabled'}>Finalizada</button></div></div>${ST.master ? `<label class="small row" style="gap:6px"><input type="checkbox" ${ST.match ? 'checked' : ''} data-act="match">Igualar volume</label>` : ''}</div>
    ${a ? `<div class="split" style="gap:24px"><div class="lines">${row('Volume (LUFS)', a.lufs, m?.lufs, db, v => v > -12 || v < -17)}${row('Pico (dBFS)', a.peak, m?.peak, db, v => v > -1)}${row('Graves', a.bands.low, m?.bands.low, v => v + '%', v => v > 62 || v < 20)}${row('Médios', a.bands.mid, m?.bands.mid, v => v + '%')}${row('Agudos', a.bands.high, m?.bands.high, v => v + '%', v => v < 4 || v > 25)}${row('Abertura estéreo', Math.round((1 - a.corr) * 100), m ? Math.round((1 - m.corr) * 100) : undefined, v => v + '%')}</div>
      <div class="section" style="gap:10px"><div class="presets">${Object.entries(PRESETS).map(([k, p]) => `<button class="preset" aria-pressed="${ST.preset === k}" data-act="preset" data-arg="${k}"><b>${p.label}</b><span class="small muted">${p.hint}</span></button>`).join('')}</div>
      <div class="field"><label for="amount">Intensidade ${ST.amount < 0.8 ? 'sutil' : ST.amount > 1.2 ? 'marcante' : 'moderada'}</label><input id="amount" type="range" min="0.5" max="1.5" step="0.5" value="${ST.amount}" data-act="amount"></div>
      <div class="row"><button class="btn primary sm" data-act="master" ${ST.busy ? 'disabled' : ''}>${ST.busy || 'Finalizar'}</button>${ST.master ? '<button class="btn sm" data-act="export">Baixar (.zip com WAV)</button>' : ''}</div></div></div>
    <p class="small muted">Referência para voz e violão: −14 LUFS e pico abaixo de −1 dBFS. O áudio não sai do seu navegador.</p>` : ''}`);
}
function quickAdvice(a) { const t = []; if (a.lufs > -11) t.push(`está alta demais (${a.lufs.toFixed(1).replace('.', ',')} LUFS) e as plataformas vão abaixar o volume`); else if (a.lufs < -18) t.push('está baixa e vai soar fraca perto de outras músicas'); if (a.peak > -1) t.push('os picos encostam no limite e podem distorcer no celular'); if (a.bands.low > 62) t.push('sobra grave, o que embola o violão'); if (a.bands.high < 4) t.push('faltam agudos e as cordas ficam abafadas'); return t.length ? `A gravação ${t.join('; ')}. O ajuste <b>${a.bands.low > 62 ? 'Equilibrado' : 'Mais brilho'}</b> resolve boa parte. Tom de ${a.key.label}, ${a.bpm} batidas por minuto.` : `Gravação equilibrada, em ${a.key.label} a ${a.bpm} batidas por minuto.`; }
const metroPiece = () => { const m = ST.metro; return P('Metrônomo', `<div class="row" style="gap:14px"><button class="btn sm" data-act="bpm" data-arg="-5" aria-label="Diminuir 5">−5</button><span class="big num">${m.bpm}</span><button class="btn sm" data-act="bpm" data-arg="5" aria-label="Aumentar 5">+5</button><span class="muted small">batidas por minuto</span></div><div class="beats">${[...Array(m.beats)].map((_, i) => `<span class="beat ${i === 0 ? 'first' : ''} ${m.cur === i ? 'on' : ''}"></span>`).join('')}</div><div class="row"><button class="btn primary sm" data-act="metro">${m.on ? 'Parar' : 'Tocar'}</button><button class="btn sm" data-act="tap">Bater o tempo</button><div class="choice" role="group" aria-label="Compasso">${[4, 3, 2].map(b => `<button aria-pressed="${m.beats === b}" data-act="beats" data-arg="${b}">${b}/4</button>`).join('')}</div></div>`); };
const transposePiece = () => P('Transpor cifra', `<div class="row"><button class="btn sm" data-act="tshift" data-arg="-1">Meio tom abaixo</button><span class="num r-title" style="min-width:32px;text-align:center">${ST.tshift > 0 ? '+' : ''}${ST.tshift}</span><button class="btn sm" data-act="tshift" data-arg="1">Meio tom acima</button></div><div class="split" style="gap:14px"><div class="field"><label for="cifra">Original</label><textarea id="cifra" class="chordsheet" style="min-height:140px;border:1px solid var(--line);border-radius:10px;padding:12px">${esc(ST.sheet)}</textarea></div><div class="field"><label>Transposta</label><div class="draft chordsheet" id="cifraOut" style="min-height:140px">${esc(transpose(ST.sheet, ST.tshift))}</div></div></div>`, `<button class="btn sm" data-act="copy" data-arg="cifraOut">Copiar</button>`);
const capoPiece = () => { const k = ((ST.a?.key.root ?? 7) + ST.shift + 12) % 12; return P('Tom e capotraste', `<div class="row" style="gap:14px"><button class="btn sm" data-act="shift" data-arg="-1">Meio tom abaixo</button><span class="big">${NOTES[k]}</span><button class="btn sm" data-act="shift" data-arg="1">Meio tom acima</button></div><div class="rows">${capoFor(k).map(c => `<div class="r"><div class="r-main"><div class="r-title">Formato de ${c.shape}</div><div class="r-sub">${c.capo ? `Capotraste na ${c.capo}ª casa` : 'Sem capotraste'}</div></div></div>`).join('')}</div>`); };
function refreshStudio() { if (CUR === 'maestro' && route() === 'ag-maestro') { renderThread(); requestAnimationFrame(drawWave); } }

/* ================= ferramentas que a IA usa para mexer no app ================= */
let SAMPLE = null, AI_MODE = 'checking', DL = null, busy = false, ctl = null, turnEffects = [], turnPieces = [];
const TOOLS = [
  { name: 'criar_show', description: 'Cria um show no funil quando o artista conta de um show novo ou pedido. Retorna o id.', inputSchema: { type: 'object', properties: { titulo: { type: 'string' }, contratante: { type: 'string' }, contato: { type: 'string' }, tipo: { type: 'string', enum: ['Bar', 'Casamento', 'Aniversário', 'Corporativo', 'Outro'] }, cidade: { type: 'string' }, local: { type: 'string' }, endereco: { type: 'string' }, data: { type: 'string', description: 'AAAA-MM-DD' }, horario: { type: 'string', description: 'HH:MM' }, cache: { type: 'number' }, etapa: { type: 'string', enum: ['conversa', 'proposta', 'confirmado'] } }, required: ['titulo', 'tipo', 'etapa'] }, execute: i => toolCreateShow(i) },
  { name: 'atualizar_show', description: 'Muda etapa, cachê ou data de um show existente (use o id dos dados).', inputSchema: { type: 'object', properties: { id: { type: 'string' }, etapa: { type: 'string', enum: ['conversa', 'proposta', 'confirmado', 'realizado'] }, cache: { type: 'number' }, data: { type: 'string' } }, required: ['id'] }, execute: i => toolUpdateShow(i) },
  { name: 'lancar_dinheiro', description: 'Registra dinheiro que entrou ou saiu e não é cachê de show cadastrado.', inputSchema: { type: 'object', properties: { tipo: { type: 'string', enum: ['entrada', 'saida'] }, descricao: { type: 'string' }, valor: { type: 'number' } }, required: ['tipo', 'descricao', 'valor'] }, execute: i => toolLedger(i) },
  { name: 'marcar_recebido', description: 'Marca o cachê de um show cadastrado como recebido.', inputSchema: { type: 'object', properties: { show_id: { type: 'string' } }, required: ['show_id'] }, execute: i => toolPaid(i) },
  { name: 'montar_setlist', description: 'Grava a ordem das músicas de um show, com ids do repertório.', inputSchema: { type: 'object', properties: { show_id: { type: 'string' }, musicas: { type: 'array', items: { type: 'string' } } }, required: ['show_id', 'musicas'] }, execute: i => toolSetlist(i) },
  { name: 'criar_rascunho', description: 'Prepara uma mensagem para alguém (contratante, fã, post). Nunca é enviada: vai para a aprovação do artista.', inputSchema: { type: 'object', properties: { para: { type: 'string' }, assunto: { type: 'string' }, texto: { type: 'string' } }, required: ['para', 'assunto', 'texto'] }, execute: i => toolDraft(i) },
  { name: 'lembrar', description: 'Guarda um fato útil sobre a carreira do artista na memória do Acervo.', inputSchema: { type: 'object', properties: { fato: { type: 'string' } }, required: ['fato'] }, execute: i => toolRemember(i) },
  { name: 'ativar_modo_crise', description: 'Liga o plano de crise de quatro semanas.', execute: () => toolCrisis() },
];
function guarded(label, fn, undoFn = null) {
  if (!S.auto.registros) { const id = 'apply-' + (++seq); addApproval({ id, who: agentBy(CUR).name, title: label, text: 'Preparado pelo time. Aplique se estiver certo.', apply: () => { fn(); addLog(label, undoFn); } }); turnEffects.push('Esperando você aplicar: ' + label); return 'Preparado e aguardando aprovação do artista.'; }
  const r = fn(); addLog(label, undoFn); turnEffects.push(label); return r || 'Feito.';
}
function toolCreateShow(i) {
  const id = 's' + Date.now().toString(36) + (++seq), etapa = ({ conversa: 'lead', proposta: 'proposal', confirmado: 'confirmed' } as Record<string, ShowRecord['stage']>)[i.etapa] || 'lead';
  const show = { id, title: String(i.titulo || 'Show novo').slice(0, 80), who: String(i.contratante || 'Contratante a definir'), contact: String(i.contato || ''), instagram: String(i.instagram || '').replace(/^@/, '').slice(0, 30), details: String(i.detalhes || '').slice(0, 1000), guests: Math.max(0, Number(i.convidados) || 0), venue: String(i.local || 'Local a definir'), address: String(i.endereco || '').slice(0, 180), city: String(i.cidade || S.artist.city), kind: ['Bar', 'Casamento', 'Aniversário', 'Corporativo'].includes(i.tipo) ? i.tipo : 'Bar', date: fromIso(i.data), time: /^\d{2}:\d{2}$/.test(i.horario || '') ? i.horario : '', dur: S.artist.baseDur, stage: etapa, fee: Math.max(0, Number(i.cache) || S.artist.baseFee), travel: 0, paid: false, public: false, fromVitrine: !!i.vitrine };
  const label = `Show criado: ${show.title}${show.date ? ', ' + fdate(show.date) : ''}, ${brl(show.fee)}`;
  const create = () => { S.shows.push(show); S.highlight = id; if (etapa === 'confirmed') S.setlists[id] = autoSet(show); };
  const r = i.vitrine ? (create(), addLog(label, () => { S.shows = S.shows.filter(x => x.id !== id); }, 'empresario'), turnEffects.push(label), 'Pedido recebido e adicionado ao funil.') : guarded(label, create, () => { S.shows = S.shows.filter(x => x.id !== id); });
  if (!turnPieces.some(p => p.type === 'funnel')) turnPieces.push({ type: 'funnel' }); return r + ` (id ${id})`;
}
function toolUpdateShow(i) { const s = showById(String(i.id)); if (!s) throw new Error('show não encontrado'); const before = { ...s }, etapa = ({ conversa: 'lead', proposta: 'proposal', confirmado: 'confirmed', realizado: 'done' } as Record<string, ShowRecord['stage']>)[i.etapa]; return guarded(`${s.title} atualizado${etapa ? ' para ' + STAGES.find(x => x[0] === etapa)[1].toLowerCase() : ''}${i.cache ? ', ' + brl(+i.cache) : ''}`, () => { if (etapa) { s.stage = etapa; delete s.waiting; } if (i.cache) s.fee = +i.cache; if (fromIso(i.data)) s.date = fromIso(i.data); }, () => Object.assign(s, before)); }
function toolLedger(i) { const v = Math.abs(Number(i.valor) || 0) * (i.tipo === 'saida' ? -1 : 1); if (!v) throw new Error('valor inválido'); const e = { t: String(i.descricao).slice(0, 80), v, when: T0 }; const r = guarded(`${v > 0 ? 'Entrada' : 'Saída'} lançada: ${e.t}, ${brl(Math.abs(v))}`, () => { S.money.ledger.unshift(e); S.money.reserve += v; }, () => { S.money.ledger = S.money.ledger.filter(x => x !== e); S.money.reserve -= v; }); turnPieces.push({ type: 'month' }); return r; }
function toolPaid(i) { const s = showById(String(i.show_id)); if (!s) throw new Error('show não encontrado'); if (s.paid) return 'Já estava recebido.'; const e = { t: 'Cachê do ' + s.title, v: total(s), when: T0 }; return guarded(`Recebido: ${s.title}, ${brl(total(s))}`, () => { s.paid = true; S.money.reserve += total(s); S.money.ledger.unshift(e); S.approvals = S.approvals.filter(a => a.id !== 'charge-' + s.id); }, () => { s.paid = false; S.money.reserve -= total(s); S.money.ledger = S.money.ledger.filter(x => x !== e); }); }
function toolSetlist(i) { const s = showById(String(i.show_id)); if (!s) throw new Error('show não encontrado'); const ids = (Array.isArray(i.musicas) ? i.musicas : []).map(String).filter(id => songById(id)); if (!ids.length) throw new Error('nenhuma música válida'); const prev = S.setlists[s.id]; const r = guarded(`Setlist do ${s.title} com ${ids.length} músicas`, () => { S.setlists[s.id] = ids; }, () => { S.setlists[s.id] = prev; }); turnPieces.push({ type: 'setlist', show: s.id }); return r; }
function toolDraft(i) { const id = 'd' + (++seq), key = 'k' + (++seq); addApproval({ id, who: agentBy(CUR).name, title: String(i.assunto || 'Mensagem').slice(0, 80), text: `Para ${i.para}. Escrita pelo time.`, draft: String(i.texto || ''), to: String(i.para || '') }); turnPieces.push({ type: 'draft', key, title: String(i.assunto || 'Mensagem'), text: String(i.texto || ''), approval: id }); turnEffects.push(`Rascunho para ${i.para} esperando sua aprovação`); addLog(`Rascunho preparado para ${esc(i.para)}`); return 'Rascunho na fila de aprovação. Não foi enviado.'; }
function toolRemember(i) { const f = { f: String(i.fato).slice(0, 160), src: 'conversa' }; S.memory.unshift(f); turnEffects.push('Guardado na memória do Acervo: ' + f.f); addLog(`Memória: ${esc(f.f)}`, () => { S.memory = S.memory.filter(x => x !== f); }); return 'Guardado.'; }
function toolCrisis() { S.crisis = true; turnEffects.push('Plano de crise ligado'); turnPieces.push({ type: 'crisis' }); addLog('Plano de crise ligado', () => { S.crisis = false; }); return 'Plano ligado.'; }
function autoSet(s) { const pool = S.songs.filter(x => x.tags.includes(s.kind)).sort((a, b) => b.energy - a.energy); if (pool.length < 3) return pool.map(x => x.id); const [o, c, ...r] = pool, dn = [], up = []; r.forEach((x, i) => (i % 2 ? up : dn).push(x)); return [o, ...dn, ...up.reverse(), c].map(x => x.id); }

/* ================= instruções de cada especialista para a IA real ================= */
function rulesTurn(agent) {
  const a = agentBy(agent), c = calc();
  const data = { hoje: iso(T0), artista: { nome: 'Hugo Lins', estilo: 'sertanejo', formato: 'solo voz e violão', cidade: S.artist.city, cache_base: S.artist.baseFee, cache_bar: S.artist.minFee, duracao_padrao_min: S.artist.baseDur }, memoria: S.memory.map(m => m.f),
    dinheiro: { reserva: S.money.reserve, contas_mes: c.cost, folga: runwayText(c.runwayDays), a_receber: c.receivable, atrasado: c.overdueTotal, faltam_para_30_dias: c.missing },
    shows: S.shows.map(s => ({ id: s.id, titulo: s.title, etapa: s.stage, data: iso(s.date), tipo: s.kind, cidade: s.city, contratante: s.who, cache: total(s), recebido: s.paid })),
    repertorio: S.songs.map(x => ({ id: x.id, t: x.title, tom: x.key, energia: x.energy, eventos: x.tags.join('/') })), termometro_regiao: THERMO, estudio: ST.a ? { faixa: ST.name, lufs: +ST.a.lufs.toFixed(1), pico: +ST.a.peak.toFixed(1), bandas: ST.a.bands, bpm: ST.a.bpm, tom: ST.a.key.label } : null };
  const teamGuidance = a.id === 'maestro'
    ? `Você reúne as especialidades de ${AGENTS.slice(1).map(x => `${x.name} (${x.role})`).join('; ')}. Escolha internamente a especialidade adequada e resolva o pedido nesta conversa, sem encaminhar o usuário para outro chat.`
    : `Os outros especialistas são: ${AGENTS.filter(x => x.id !== a.id).map(x => `${x.name} (${x.role})`).join('; ')}. Se o pedido for de outro, responda o essencial e diga com quem continuar.`;
  return `Você é o ${a.name}, especialista em "${a.role}" no time do Show na Mão Plus, trabalhando para Hugo Lins, cantor sertanejo solo de voz e violão. ${a.intro}
${teamGuidance}
Regras: português do Brasil, direto e prático, até 120 palavras salvo texto pronto. Use só os dados abaixo; não invente números, fatos da carreira nem contatos. Quando o artista contar algo que aconteceu ou pedir uma ação, use as ferramentas e diga o que fez. Mensagens para outras pessoas nunca são enviadas: use criar_rascunho. Sem aconselhamento de investimento; sobre impostos e direitos, dê orientação geral e sugira confirmar com contador ou associação. Pode usar **negrito** e listas com "- ".
Dados do Acervo (JSON): ${JSON.stringify(data)}`;
}
function md(t) { const lines = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n'); let out = '', inList = false; for (const l of lines) { if (/^\s*[-•]\s+/.test(l)) { if (!inList) { out += '<ul>'; inList = true; } out += `<li>${l.replace(/^\s*[-•]\s+/, '')}</li>`; } else { if (inList) { out += '</ul>'; inList = false; } if (l.trim()) out += `<p>${l}</p>`; } } return out + (inList ? '</ul>' : ''); }

/* ================= conversa ================= */
function pushBot(agent, html, pieces = []) { S.chats.maestro.push({ html, pieces, agent }); if (CUR === 'maestro' && isPanel(route())) renderThread(); }
async function send(text, agent = CUR) {
  text = String(text || '').trim(); if (!text || busy) return;
  busy = true; turnEffects = []; turnPieces = [];
  const thread = S.chats[agent]; thread.push({ me: true, text }); const bot: ChatMessage = { pending: true, html: '', pieces: [] }; thread.push(bot);
  noteRecent(agent, text); renderThread(); renderDesk();
  if (AI_MODE === 'real' && SAMPLE) {
    ctl = new AbortController();
    const turns = [{ role: 'user', content: rulesTurn(agent) }, ...thread.slice(0, -2).filter(m => m.raw || m.me).slice(-10).map(m => ({ role: m.me ? 'user' : 'assistant', content: m.me ? m.text : m.raw })), { role: 'user', content: text }];
    try { const { text: out } = await SAMPLE(turns, { modelTier: 'quick', signal: ctl.signal, tools: TOOLS, onText: ({ text: t }) => { bot.html = md(t); renderThread(); } }); Object.assign(bot, { html: md(out), raw: out, pending: false, did: turnEffects, pieces: turnPieces }); }
    catch (e) { if (['not_granted', 'sampling_disabled', 'tools_unavailable', 'capability_disabled', 'capability_removed', 'not_declared'].includes(e.code)) { AI_MODE = 'sim'; Object.assign(bot, simulate(text, agent), { pending: false }); bot.did = turnEffects; bot.pieces = [...(bot.pieces || []), ...turnPieces]; } else Object.assign(bot, { pending: false, html: e.text ? md(e.text) : `<p>${e.code === 'cancelled' ? 'Parei aqui.' : e.code === 'rate_limited' ? 'Muitas perguntas seguidas. Tente de novo em instantes.' : 'Não consegui responder agora. Tente de novo.'}</p>`, did: turnEffects, pieces: turnPieces }); }
  } else { await new Promise(r => setTimeout(r, 600 + Math.min(900, text.length * 8))); const r = simulate(text, agent); Object.assign(bot, r, { pending: false }); bot.did = turnEffects; bot.pieces = [...(r.pieces || []), ...turnPieces.filter(p => !(r.pieces || []).some(q => q.type === p.type))]; }
  busy = false; ctl = null; render(); setTimeout(() => { S.highlight = null; }, 2500);
}
function noteRecent(agent, text) { S.recents = [{ agent, text: text.slice(0, 60) }, ...S.recents.filter(r => !(r.agent === agent && r.text === text.slice(0, 60)))].slice(0, 6); }

/* sugestões: resposta local imediata, com peças; a IA real comenta por cima quando pedido em texto livre */
function suggest(agent, key, label) {
  const c = calc(), vz = showById('vizinho'), lima = showById('lima'), alfa = showById('alfa');
  const thread = S.chats.maestro; thread.push({ me: true, text: label }); noteRecent(agent, label);
  turnEffects = []; turnPieces = []; let html = '', pieces = [];
  const draftPiece = (title, text, approval = '') => ({ type: 'draft', key: 'k' + (++seq), title, text, approval });
  switch (key) {
    case 'hoje': html = c.overdue.length ? `<p>Comece pelo dinheiro que já é seu: o ${esc(c.overdue[0].venue)} está atrasado. Depois, responda os contratantes parados e anuncie o show de sexta.</p>` : '<p>Nada atrasado. Use o dia para prospectar e divulgar.</p>'; pieces = [{ type: 'today' }, { type: 'pending' }]; break;
    case 'pendentes': html = '<p>Estas são as coisas que o time preparou e só saem com o seu ok.</p>'; pieces = [{ type: 'pending' }]; break;
    case 'relatorio': html = '<p>Fechei o relatório com o que está no Acervo agora.</p>'; pieces = [{ type: 'report' }]; saveMaterial('Relatório', `Relatório de ${MO[T0.getMonth()]}`, 'Gerado pelo Maestro', 'maestro'); break;
    case 'time': html = '<p>Cada um cuida de uma parte da sua vida de músico. Toque em um para conversar.</p>'; pieces = [{ type: 'team' }]; break;
    case 'funil': html = `<p>${S.shows.filter(s => s.waiting).length} contratantes esperam retorno. A proposta do Casamento Lima está parada há 3 dias.</p>`; pieces = [{ type: 'funnel' }]; break;
    case 'lugares': html = '<p>Estes lugares contratam voz e violão perto de você. Peça e eu escrevo a abordagem de cada um.</p>'; pieces = [{ type: 'places' }]; break;
    case 'preco': html = `<p>Para casamento na região, voz e violão fecha entre <b>${brl(1500)}</b> e <b>${brl(3200)}</b>. Com seu cachê-base de ${brl(S.artist.baseFee)}, sugiro <b>${brl(2300)}</b> mais o deslocamento, e um adicional se tocar também na cerimônia.</p>`; pieces = [{ type: 'thermo' }]; break;
    case 'pedidos': html = '<p>Pedidos que chegaram pelo seu anúncio na vitrine:</p>'; pieces = [{ type: 'leads' }]; break;
    case 'proposta': { const id = 'prop-lima'; addApproval({ id, agent, who: 'Empresário', title: 'Proposta do Casamento Lima', text: 'Para Ana Lima.', draft: proposalText(lima), to: lima.who }); html = '<p>Escrevi a proposta já com o repertório da cerimônia, que é o que fecha casamento no seu histórico.</p>'; pieces = [draftPiece('Proposta do Casamento Lima', proposalText(lima), id)]; break; }
    case 'colar': $('#askInput').value = 'Oi Hugo, tudo bem? Vi seu anúncio. Vou fazer o aniversário de 15 anos da minha filha dia 28, aqui em Valinhos, umas 80 pessoas. Quanto fica voz e violão das 20h às 22h?'; html = '<p>Cole a conversa do contratante na caixa abaixo e envie. Deixei um exemplo pronto.</p>'; break;
    case 'mes': html = '<p>Este é o retrato do mês com o que está no Acervo.</p>'; pieces = [{ type: 'month' }]; break;
    case 'crise': S.crisis = true; addLog('Plano de crise ligado', () => { S.crisis = false; }, agent); html = `<p>Vamos com calma e com números. A reserva paga <b>${runwayText(c.runwayDays)}</b> de contas, mas o aperto deste mês é de recebimento: ${brl(c.overdueTotal)} já são seus. Montei o plano.</p>`; pieces = [{ type: 'crisis' }]; break;
    case 'cobrar': html = alfa && !alfa.paid ? `<p>O Hotel Alfa deve <b>${brl(total(alfa))}</b> há ${-daysFrom(alfa.date) - 1} dias. A cobrança está escrita, gentil e firme.</p>` : '<p>Ninguém está atrasado agora.</p>'; if (alfa && !alfa.paid) pieces = [draftPiece('Cobrança do Hotel Alfa', chargeText(alfa), 'charge-alfa')]; break;
    case 'termometro': html = '<p>Faixas de cachê para voz e violão na região:</p>'; pieces = [{ type: 'thermo' }]; break;
    case 'gasto': $('#askInput').value = 'Gastei 80 de cordas'; html = '<p>Conte em uma frase o que entrou ou saiu, como “gastei 80 de cordas” ou “recebi 600 do bar”, e eu lanço.</p>'; break;
    case 'mei': html = '<p>Orientação geral, para conversar com um contador:</p><ul><li>Formalizar ajuda a emitir nota para empresas e eventos corporativos, que costumam exigir.</li><li>Confirme com um contador se a sua atividade é permitida como MEI e qual o limite de faturamento atual.</li><li>Guarde todos os cachês recebidos aqui no Acervo: isso facilita a declaração anual.</li></ul>'; break;
    case 'agenda': html = '<p>Seus próximos palcos:</p>'; pieces = [{ type: 'agenda' }]; break;
    case 'setlist': S.setlists.vizinho = autoSet(vz); addLog(`Setlist do ${vz.title} remontado`, null, agent); html = '<p>Montei pela energia do público de bar: abre forte, respira no meio com as modas e fecha com as mais pedidas.</p>'; pieces = [{ type: 'setlist', show: 'vizinho' }]; break;
    case 'rider': html = '<p>Rider para voz e violão. Ajuste e envie ao técnico do local.</p>'; pieces = [draftPiece('Rider técnico', S.rider)]; break;
    case 'checklist': html = '<p>Marque conforme for resolvendo:</p>'; pieces = [{ type: 'checklist' }]; break;
    case 'divulgar': html = `<p>Plano para o show de ${WDL[vz.date.getDay()]} no ${esc(vz.venue)}, do anúncio aos cortes do dia seguinte.</p>`; pieces = [{ type: 'promo', show: 'vizinho' }]; break;
    case 'cartaz': html = '<p>Cartaz com a sua foto para o próximo show público:</p>'; pieces = [{ type: 'poster', show: 'vizinho' }]; saveMaterial('Cartaz', `Cartaz: ${vz.title}`, 'Com a foto do Hugo', 'midia'); break;
    case 'videos': html = '<ul><li><b>Segunda:</b> 15 segundos do refrão de Evidências no violão, sem cortes.</li><li><b>Quarta:</b> “Qual moda não pode faltar na sexta?”, enquete nos stories.</li><li><b>Sexta:</b> bastidor chegando no bar e afinando o violão.</li><li><b>Sábado:</b> três cortes do show com legenda.</li></ul>'; break;
    case 'bio': html = '<p>Versão para contratantes, sem inventar nada além do seu perfil:</p>'; pieces = [draftPiece('Bio para contratantes', 'Hugo Lins canta o sertanejo do jeito que o público gosta de ouvir: de perto, só voz e violão, com as modas que todo mundo sabe cantar. Show sob medida para bares, casamentos, aniversários e eventos de empresa.')]; break;
    case 'audio': $('#fileAudio').click(); S.chats.maestro.pop(); renderThread(); return;
    case 'demo': S.chats.maestro.pop(); renderThread(); ST.busy = 'Gerando o violão…'; setTimeout(() => loadAudio(demoBuffer(), 'Violão de exemplo em G, D, Em e C'), 30); return;
    case 'metro': html = '<p>Metrônomo pronto. Use “bater o tempo” para descobrir o andamento de uma música.</p>'; pieces = [{ type: 'metro' }]; break;
    case 'transpor': html = '<p>Cole a cifra no campo da esquerda. O tom muda em todas as linhas de acordes.</p>'; pieces = [{ type: 'transpose' }]; break;
    case 'capo': html = '<p>Escolha o tom bom para a sua voz e veja onde pôr o capotraste.</p>'; pieces = [{ type: 'capo' }]; break;
    case 'gravar': html = '<ul><li>Celular a 40 cm, apontado entre a boca do violão e o braço.</li><li>Cômodo com cortina, tapete e roupas, para ter menos eco.</li><li>Modo avião e gravador na qualidade máxima.</li><li>Depois mande o arquivo aqui para eu analisar e finalizar.</li></ul>'; break;
    case 'repertorio': S.eventType = 'Casamento'; html = '<p>Para casamento, separo em três momentos: cerimônia suave, jantar médio e festa em alta. Estas são as do seu repertório que funcionam:</p>'; pieces = [{ type: 'songs' }]; break;
    case 'medley': html = '<p>Medley de modão com uns 8 minutos, tudo em Sol:</p><ul><li>Saudade da Minha Terra, só o refrão</li><li>Chalana, primeira parte</li><li>Romaria, mudando para toada</li><li>Evidências no fechamento, subindo meio tom</li></ul>'; break;
    case 'levada': html = '<p>Em Evidências, comece com <b>arpejo</b> só de polegar e indicador no primeiro verso e entre com a <b>batida de balada</b> no refrão. Na volta, pare tudo e deixe a plateia cantar.</p>'; break;
    case 'ensaio': html = '<ul><li><b>Sessão 1 (40 min):</b> passar o setlist da sexta com metrônomo.</li><li><b>Sessão 2 (30 min):</b> só transições entre músicas, sem parar.</li><li><b>Sessão 3 (20 min):</b> gravar o refrão de Evidências para o vídeo da Mídia.</li></ul>'; break;
    case 'registrar': html = '<p>Para uma música autoral render dinheiro, o caminho tem seis passos:</p>'; pieces = [{ type: 'rights' }]; break;
    case 'ecad': html = '<p>Orientação geral:</p><ul><li>O ECAD arrecada pela execução pública (shows, rádio, bares, eventos) e repassa às associações.</li><li>Para receber, autores e intérpretes se filiam a uma associação, que cadastra obras e gravações.</li><li>Informar o roteiro musical dos shows ajuda o dinheiro a chegar a quem compôs.</li></ul><p class="small muted">Confirme regras e prazos com a sua associação.</p>'; break;
    case 'isrc': html = '<p>O ISRC é o código que identifica uma <b>gravação</b>, não a composição. Cada versão gravada tem o seu. Normalmente a distribuidora ou a associação gera o código quando você lança a faixa.</p>'; break;
    case 'lancar': html = '<ul><li><b>4 semanas antes:</b> créditos conferidos, capa e distribuidora escolhida.</li><li><b>3 semanas antes:</b> envio para a distribuidora, com ISRC e data de lançamento.</li><li><b>2 semanas antes:</b> pré-salvamento e divulgação com a Mídia.</li><li><b>Dia do lançamento:</b> post, stories e envio para contratantes.</li></ul>'; break;
  }
  thread.push({ html, pieces, did: turnEffects }); render();
}

/* modo simulado para texto livre: entende frases comuns e usa as mesmas ferramentas */
function parseMoney(t) { const clean = t.replace(/dia\s+\d{1,2}(\/\d{1,2})?/g, ' ').replace(/(\d)\s+mil/g, '$1mil'), re = /(r\$\s*|por\s+(?:r\$\s*)?)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?(mil)?/g; let m, best = null; while ((m = re.exec(clean))) { let v = Number(m[2].replace(/\./g, '')) + (m[3] ? Number('0.' + m[3]) : 0); if (m[4]) v *= 1000; const score = (m[1] ? 1e9 : 0) + v; if (!best || score > best.score) best = { v, score }; } return best && best.v >= 50 ? best.v : null; }
function parseDay(t) { const m = /dia\s+(\d{1,2})(?:\/(\d{1,2}))?/.exec(t); if (!m) return null; const day = +m[1]; let dt = new Date(T0.getFullYear(), m[2] ? +m[2] - 1 : T0.getMonth(), day); if (dt < T0) dt = new Date(dt.getFullYear(), dt.getMonth() + 1, day); return dt; }
function simulate(text, agent) {
  const t = fold(text), c = calc(), vz = showById('vizinho'), alfa = showById('alfa');
  const kind = /casament/.test(t) ? 'Casamento' : /corporat|empresa/.test(t) ? 'Corporativo' : /aniver|15 anos/.test(t) ? 'Aniversário' : /bar|restaurante|boteco/.test(t) ? 'Bar' : null;
  if (/^(lembra|lembre|guarda|anota)/.test(t)) { toolRemember({ fato: text.replace(/^(lembra|lembre|guarda|anota)( que| isso:?)?\s*/i, '') }); return { html: '<p>Anotado na memória do Acervo. Todo o time vai usar isso.</p>' }; }
  if (!/^(fechei|fechamos|recebi|gastei|paguei)/.test(t) && (text.length > 120 || /orcamento|quanto fica|quanto voce cobra|vi seu|gostaria de contratar/.test(t))) {
    const k = kind || 'Aniversário', v = k === 'Casamento' ? 2200 : k === 'Bar' ? 600 : 1000, dt = parseDay(t), th = THERMO.find(x => x.k === k);
    toolCreateShow({ titulo: `Pedido de ${k.toLowerCase()}`, tipo: k, data: iso(dt), etapa: 'conversa', cache: v });
    toolDraft({ para: 'Contratante', assunto: 'Resposta ao pedido de orçamento', texto: `Oi! Que alegria, obrigado pelo contato 😊\n\n${dt ? (hugoBusy(dt) ? `Dia ${dt.getDate()} já está reservado; posso sugerir outra data? ` : `Dia ${dt.getDate()} está livre na minha agenda. `) : ''}Faço voz e violão com repertório sertanejo para todo mundo cantar. Para o seu evento, o investimento fica em ${brl(v)}, com 50% para reservar a data.\n\nQuer que eu mande uma sugestão de músicas?` });
    return { html: `<p>É um pedido de orçamento para <b>${k.toLowerCase()}</b>${dt ? ` em ${fdate(dt)}` : ''}. Sugiro <b>${brl(v)}</b>; na região, esse tipo de evento paga de ${brl(th.lo)} a ${brl(th.hi)}. Criei o pedido no funil e a resposta está esperando sua aprovação.</p>` };
  }
  if (/fechei|fechamos|confirmou|confirmaram|contrataram|vou tocar/.test(t) && (kind || parseMoney(t))) {
    const v = parseMoney(t) || S.artist.baseFee, dt = parseDay(t), k = kind || 'Bar', th = THERMO.find(x => x.k === k);
    toolCreateShow({ titulo: k === 'Casamento' ? 'Casamento novo' : k === 'Aniversário' ? 'Aniversário novo' : k === 'Corporativo' ? 'Evento de empresa' : 'Show no bar', tipo: k, data: iso(dt), cache: v, etapa: 'confirmado' });
    return { html: `<p>Parabéns! Registrei o ${k.toLowerCase()} ${dt ? 'em ' + fdate(dt) : 'ainda sem data'} por <b>${brl(v)}</b>, confirmado. O valor entrou no “a receber” do Financeiro e o Palco já montou um setlist. ${th && v < th.med ? `Ficou abaixo da mediana da região (${brl(th.med)}).` : 'Valor dentro do que o mercado paga.'}</p>` };
  }
  if (/recebi|caiu|pagou|pagaram/.test(t)) { const s = S.shows.find(x => !x.paid && ['confirmed', 'done'].includes(x.stage) && t.includes(fold(x.venue.split(' ').pop()))); if (s) { toolPaid({ show_id: s.id }); turnPieces.push({ type: 'month' }); return { html: `<p>Ótimo! Marquei <b>${esc(s.title)}</b> como recebido (${brl(total(s))}). Sua folga subiu para <b>${runwayText(calc().runwayDays)}</b>.</p>` }; } const v = parseMoney(t); if (v) { toolLedger({ tipo: 'entrada', descricao: /aula/.test(t) ? 'Aula de violão' : 'Entrada', valor: v }); return { html: `<p>Lancei a entrada de <b>${brl(v)}</b>.</p>` }; } }
  if (/gastei|paguei|comprei/.test(t) && parseMoney(t)) { const v = parseMoney(t), desc = /corda/.test(t) ? 'Cordas' : /gasolina|uber|combust/.test(t) ? 'Transporte' : 'Gasto'; toolLedger({ tipo: 'saida', descricao: desc, valor: v }); return { html: `<p>Lancei a saída de <b>${brl(v)}</b> em ${desc.toLowerCase()}.</p>` }; }
  if (/setlist/.test(t)) { const s = S.shows.find(x => x.stage !== 'done' && t.includes(fold(x.title.split(' ').pop()))) || (/casament|lima/.test(t) ? showById('lima') : vz); toolSetlist({ show_id: s.id, musicas: autoSet(s) }); return { html: `<p>Setlist do <b>${esc(s.title)}</b> montado pela energia do público.</p>` }; }
  if (/abordagem/.test(t)) { const p = PLACES.find(x => t.includes(fold(x.name))) || PLACES[0]; toolDraft({ para: p.name, assunto: `Abordagem para o ${p.name}`, texto: `Oi, tudo bem? Sou o Hugo Lins, cantor sertanejo de voz e violão de ${S.artist.city}. Vi que vocês ${p.why}, e acho que meu show combina com o público de vocês.\n\nMeu trabalho está ${S.artist.instagram ? `no Instagram @${S.artist.instagram}` : 'no meu anúncio do Show na Mão'}. Posso fazer uma apresentação de teste numa data que vocês escolherem?` }); return { html: `<p>Escrevi uma abordagem curta e pessoal para o <b>${p.name}</b>. Mensagem genérica responde menos.</p>` }; }
  if (/quanto cobrar|preco|esta bom/.test(t)) { const k = kind || 'Casamento', th = THERMO.find(x => x.k === k); return { html: `<p>Para <b>${k.toLowerCase()}</b> na região, voz e violão fecha entre <b>${brl(th.lo)}</b> e <b>${brl(th.hi)}</b>. Sugiro <b>${brl(Math.round(th.med * 1.05 / 50) * 50)}</b> mais o deslocamento.</p>`, pieces: [{ type: 'thermo' }] }; }
  if (/cobr|atrasad/.test(t)) { if (alfa && !alfa.paid) { toolDraft({ para: alfa.who, assunto: `Cobrança do ${alfa.venue}`, texto: chargeText(alfa) }); return { html: `<p>O Hotel Alfa deve <b>${brl(total(alfa))}</b>. A cobrança está esperando sua aprovação.</p>` }; } return { html: '<p>Nada atrasado agora.</p>' }; }
  if (/aperto|crise|sem dinheiro|apertad|divida|desesper/.test(t)) { toolCrisis(); return { html: `<p>A reserva paga <b>${runwayText(c.runwayDays)}</b> de contas, mas o aperto é de recebimento. Montei o plano de quatro semanas.</p>` }; }
  if (/post|divulg|instagram|cartaz|stories/.test(t)) { toolDraft({ para: 'Instagram', assunto: `Anúncio do ${vz.title}`, texto: postText(vz) }); return { html: `<p>O anúncio do <b>${vz.title}</b> está pronto, com cartaz usando a sua foto.</p>`, pieces: [{ type: 'poster', show: 'vizinho' }] }; }
  if (/medic|analis/.test(t) && ST.a) return { html: `<p>${quickAdvice(ST.a)}</p>` };
  return { html: '<p>No modo simulado, experimente uma das sugestões por área abaixo. Com a IA real ligada, o Maestro coordena todos os especialistas nesta conversa.</p>', pieces: [] };
}

/* ================= telas do painel ================= */
const THEME_STORAGE_KEY = 'show-na-mao-plus-theme';
function themeToggleMarkup() {
  const dark = document.documentElement.dataset.theme === 'dark';
  return `<button class="theme-toggle" data-act="toggle-theme" type="button" aria-label="Alternar para o tema ${dark ? 'claro' : 'escuro'}" aria-pressed="${dark}">${themeIcon(dark)}<span>${dark ? 'Tema claro' : 'Tema escuro'}</span></button>`;
}
function themeIcon(dark: boolean) {
  return `<svg class="icon-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dark ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>' : '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>'}</svg>`;
}
function syncThemeToggle() {
  const dark = document.documentElement.dataset.theme === 'dark';
  document.querySelectorAll<HTMLButtonElement>('.theme-toggle').forEach(button => {
    button.innerHTML = `${themeIcon(dark)}<span>${dark ? 'Tema claro' : 'Tema escuro'}</span>`;
    button.setAttribute('aria-label', `Alternar para o tema ${dark ? 'claro' : 'escuro'}`);
    button.setAttribute('aria-pressed', String(dark));
  });
}
function setTheme(dark: boolean, persist = true) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  syncThemeToggle();
  if (!persist) return;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
  } catch (error) {
    console.error('Não foi possível salvar a preferência de tema.', error);
    toast('O tema foi alterado, mas a preferência não pôde ser salva neste navegador.');
  }
}
function restoreTheme() {
  try {
    setTheme(localStorage.getItem(THEME_STORAGE_KEY) === 'dark', false);
  } catch (error) {
    console.error('Não foi possível carregar a preferência de tema.', error);
    setTheme(false, false);
  }
}
function deskHtml() {
  if (authenticatedUser?.role === 'contractor') {
    const h = route();
    return `<div class="desk-brand"><a href="#inicio">Show na Mão<span>+</span></a></div>
      <div class="desk-scroll"><div class="desk-label">Contratante</div>
        <a class="chan" href="#acervo-pedidos" ${h === 'acervo-pedidos' ? 'aria-current="page"' : ''}>${icon('contacts')}<span class="t"><b>Meus pedidos</b><span>Solicitações enviadas a artistas</span></span></a>
      </div>
      <div class="desk-foot"><a class="desk-link" href="#buscar">Encontrar artistas</a><a class="desk-link" href="#inicio">Voltar à vitrine</a></div>`;
  }
  const pendingCount = S.approvals.filter(a => !S.dismissed.has(a.id)).length, h = route();
  const library = [['relatorio', 'Relatórios', 'report'], ['shows', 'Shows', 'calendar'], ['contatos', 'Contatos', 'contacts'], ['dinheiro', 'Dinheiro', 'money'], ['repertorio', 'Repertório', 'music'], ['materiais', 'Materiais', 'materials'], ['memoria', 'Memória e ajustes', 'settings']];
  library.push(['solicitacoes', 'Pedidos recebidos', 'contacts']);
  if (authenticatedUser?.role === 'admin') library.push(['moderacao', 'Moderação', 'report']);
  return `<div class="desk-brand"><a href="#ag-maestro">Show na Mão<span>+</span></a></div>
  <button class="newchat" data-act="new-chat">${icon('plus')}Nova conversa</button>
  <div class="desk-scroll">
    <div class="desk-label">Seu time</div>
    <a class="chan" href="#ag-maestro" style="--c:${AGENTS[0].color}" ${h === 'ag-maestro' ? 'aria-current="page"' : ''}>${knob(AGENTS[0])}<span class="t"><b>Maestro</b><span>${pendingCount ? plural(pendingCount, 'item esperando você', 'itens esperando você') : 'Todos os especialistas em um só chat'}</span></span><span class="meter-led ${pendingCount > 1 ? 'hot' : pendingCount ? 'on' : ''}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></a>
    <div class="desk-label">Acervo</div>
    ${library.map(([k, l, glyph]) => `<a class="chan" href="#acervo-${k}" style="--c:#8b929d" ${h === 'acervo-' + k || (k === 'shows' && h.startsWith('acervo-show-')) ? 'aria-current="page"' : ''}>${icon(glyph)}<span class="t"><b style="font-weight:500">${l}</b></span></a>`).join('')}
    ${S.recents.length ? `<div class="desk-label">Recentes</div>${S.recents.map(r => `<a class="recent" href="#ag-maestro"><i>${agentBy(r.agent).name}:</i> ${esc(r.text)}</a>`).join('')}` : ''}
  </div>
  <div class="desk-foot"><a class="me" href="#acervo-memoria"><img src="hugo-lins.png" alt=""><div><b style="color:inherit;font-weight:600">${esc(S.artist.name || authenticatedUser?.displayName || 'Meu perfil')}</b><span>Editar meu anúncio</span></div></a>${themeToggleMarkup()}<a class="desk-link" href="#inicio">Ir para a vitrine de contratantes</a><span class="desk-link" style="cursor:default">${AI_MODE === 'real' ? 'IA real ligada' : AI_MODE === 'checking' ? 'Verificando a IA…' : 'IA em modo simulado'}</span></div>`;
}
function renderDesk() { $('#desk').innerHTML = deskHtml(); }
type MarketplacePageState = {
  route: string;
  loading: boolean;
  loaded: boolean;
  error: string;
  requests: any[];
  reports: any[];
  legalDocument: any;
};
let marketplacePageState: MarketplacePageState = {
  route: '',
  loading: false,
  loaded: false,
  error: '',
  requests: [],
  reports: [],
  legalDocument: null,
};
async function loadMarketplaceData(pageRoute: string, force = false): Promise<void> {
  if (!force && marketplacePageState.route === pageRoute && (marketplacePageState.loading || marketplacePageState.loaded)) return;
  marketplacePageState = { route: pageRoute, loading: true, loaded: false, error: '', requests: [], reports: [], legalDocument: null };
  try {
    if (pageRoute === 'acervo-pedidos' || pageRoute === 'acervo-solicitacoes') {
      const response = await fetch('/api/contact-requests', { credentials: 'same-origin', cache: 'no-store' });
      const result = await responseJson(response);
      if (!Array.isArray(result.requests)) throw new Error('A lista de solicitações retornada pelo servidor é inválida.');
      marketplacePageState.requests = result.requests;
    } else {
      const [reportsResponse, documentResponse] = await Promise.all([
        fetch('/api/admin/moderation/reports', { credentials: 'same-origin', cache: 'no-store' }),
        fetch('/api/admin/legal/contact-sharing', { credentials: 'same-origin', cache: 'no-store' }),
      ]);
      const [reportsResult, documentResult] = await Promise.all([responseJson(reportsResponse), responseJson(documentResponse)]);
      marketplacePageState.reports = Array.isArray(reportsResult.reports) ? reportsResult.reports : [];
      marketplacePageState.legalDocument = documentResult.document || null;
    }
    marketplacePageState.loaded = true;
  } catch (error) {
    marketplacePageState.error = error instanceof Error ? error.message : 'Não foi possível carregar esta área.';
  } finally {
    marketplacePageState.loading = false;
    if (route() === pageRoute) render();
  }
}
function marketplacePage(pageRoute: string): string {
  const state = marketplacePageState;
  if (state.route !== pageRoute || state.loading) {
    return '<div class="section"><h1>Carregando…</h1><p class="muted">Buscando os dados com segurança.</p></div>';
  }
  if (state.error) {
    return `<div class="section"><h1>Não foi possível carregar</h1><p class="form-error">${esc(state.error)}</p><button class="btn" data-act="marketplace-refresh">Tentar novamente</button></div>`;
  }
  if (pageRoute === 'acervo-pedidos' || pageRoute === 'acervo-solicitacoes') {
    const received = pageRoute === 'acervo-solicitacoes';
    const requests = state.requests;
    return `<section class="section"><h1>${received ? 'Pedidos recebidos' : 'Meus pedidos'}</h1>
      <p class="lede">${received ? 'Solicitações enviadas por contratantes aos seus anúncios. Os dados de contato são exibidos somente para o artista responsável pelo perfil.' : 'Acompanhe os pedidos enviados a artistas. O cachê é combinado e pago diretamente entre as partes.'}</p>
      <a class="btn" href="${received ? '#acervo-memoria' : '#buscar'}">${received ? 'Editar meu perfil público' : 'Encontrar artistas'}</a></section>
      <section class="section"><div class="head"><h2>Solicitações</h2><button class="btn sm" data-act="marketplace-refresh">Atualizar</button></div>
      ${requests.length ? `<div class="contact-list">${requests.map(request => {
        const status = { new: 'Novo', read: 'Lido', closed: 'Encerrado' }[request.status] || 'Atualizado';
        const date = request.event_date ? new Date(`${request.event_date}T12:00:00`).toLocaleDateString('pt-BR') : 'Data a combinar';
        const created = request.created_at ? new Date(request.created_at).toLocaleString('pt-BR') : '';
        return `<article class="contact-card"><div class="contact-card-head"><div class="r-main"><h3>${esc(request.artist_name || request.requester_name || 'Solicitação')}</h3><div class="r-sub">${esc(status)} · ${esc(created)}</div></div><span class="status ${request.status === 'new' ? 'wait' : request.status === 'closed' ? 'ok' : ''}">${esc(status)}</span></div>
          <div class="lines"><div class="l"><span>Evento</span><b>${esc(request.event_type)}</b></div><div class="l"><span>Data</span><b>${esc(date)}</b></div><div class="l"><span>Cidade</span><b>${esc(request.city)}</b></div></div>
          <p>${esc(request.message)}</p>
          ${received ? `<div class="row"><span>${esc(request.requester_name)}</span><a class="btn sm" href="mailto:${encodeURIComponent(request.requester_email)}">${icon('mail', 16)}${esc(request.requester_email)}</a>${request.requester_phone ? `<a class="btn sm" href="https://wa.me/${esc(request.requester_phone.replace(/\D/g, ''))}" target="_blank" rel="noopener noreferrer">${icon('phone', 16)}WhatsApp</a>` : ''}</div>` : ''}
          ${received && request.status !== 'closed' ? `<div class="row">${request.status === 'new' ? `<button class="btn sm" data-act="contact-request-status" data-arg="${esc(request.id)}:read">Marcar como lido</button>` : ''}<button class="btn sm text" data-act="contact-request-status" data-arg="${esc(request.id)}:closed">Encerrar</button></div>` : ''}
        </article>`;
      }).join('')}</div>` : '<p class="muted">Ainda não há solicitações nesta caixa.</p>'}</section>`;
  }
  const document = state.legalDocument;
  const reasonNames = { fake_profile: 'Perfil falso', inappropriate_content: 'Conteúdo inadequado', fraud: 'Suspeita de fraude', privacy: 'Privacidade', other: 'Outro' };
  const reportCards = state.reports.length ? `<div class="contact-list">${state.reports.map(report => `<article class="contact-card">
    <div class="contact-card-head"><div class="r-main"><h3>${esc(report.target_name || report.target_slug)}</h3><div class="r-sub">${esc(reasonNames[report.reason] || report.reason)} · ${esc(new Date(report.created_at).toLocaleString('pt-BR'))}</div></div><span class="status ${report.status === 'new' ? 'wait' : ''}">${esc(report.status)}</span></div>
    <p>${esc(report.details || 'Nenhum detalhe adicional.')}</p><p class="small muted">Denunciante: ${esc(report.reporter_name || 'Conta')}</p>
    ${report.moderation_note ? `<p class="small muted">Observação: ${esc(report.moderation_note)}</p>` : ''}
    ${['new', 'in_review'].includes(report.status) ? `<div class="row">${report.status === 'new' ? `<button class="btn sm" data-act="moderation-status" data-arg="${esc(report.id)}:in_review">Iniciar análise</button>` : ''}<button class="btn sm primary" data-act="moderation-status" data-arg="${esc(report.id)}:resolved">Resolver</button><button class="btn sm text" data-act="moderation-status" data-arg="${esc(report.id)}:dismissed">Arquivar</button></div>` : ''}
  </article>`).join('')}</div>` : '<p class="muted">Não há denúncias registradas.</p>';
  return `<section class="section"><h1>Moderação</h1><p class="lede">Acesso administrativo restrito às contas configuradas no servidor. As alterações são registradas na trilha de auditoria.</p></section>
    <section class="section"><div class="head"><h2>Denúncias de perfis</h2><button class="btn sm" data-act="marketplace-refresh">Atualizar</button></div>${reportCards}</section>
    <section class="section"><h2>Aviso de compartilhamento</h2>
      ${document ? `<p><strong>${esc(document.title)}</strong> · ${esc(document.version)} · status: ${esc(document.status)}</p><p class="small muted">${esc(document.body)}</p>
        ${document.status === 'draft' ? '<p class="security-note">Publique somente após a revisão jurídica do texto e da política de privacidade da plataforma.</p><button class="btn primary" data-act="publish-contact-document">Confirmar revisão e publicar aviso</button>' : '<p class="status ok">Aviso publicado. Novos pedidos aceitam esta versão.</p>'}` : '<p class="form-error">A minuta não foi encontrada.</p>'}
    </section>`;
}
async function changeContactRequestStatus(argument: string): Promise<void> {
  const [id, status] = argument.split(':');
  try {
    const response = await fetch(`/api/contact-requests/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await responseJson(response);
    await loadMarketplaceData(route(), true);
    toast(status === 'closed' ? 'Solicitação encerrada.' : 'Solicitação marcada como lida.');
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Não foi possível atualizar a solicitação.');
  }
}
async function changeModerationStatus(argument: string): Promise<void> {
  const [id, status] = argument.split(':');
  try {
    const response = await fetch(`/api/admin/moderation/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status, note: '' }),
    });
    await responseJson(response);
    await loadMarketplaceData(route(), true);
    toast('Denúncia atualizada e registrada na trilha de auditoria.');
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Não foi possível atualizar a denúncia.');
  }
}
async function publishContactDocument(): Promise<void> {
  if (!window.confirm('Confirme somente se o aviso e a política de privacidade foram revisados por assessoria jurídica brasileira. Publicar permitirá enviar pedidos reais de contato.')) return;
  try {
    const response = await fetch('/api/admin/legal/contact-sharing/publish', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ confirmLegalReview: true }),
    });
    await responseJson(response);
    await loadMarketplaceData(route(), true);
    toast('Aviso publicado. Novos pedidos aceitarão esta versão.');
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Não foi possível publicar o aviso.');
  }
}
async function toggleArtistListing(): Promise<void> {
  if (!authenticatedUser || !['musician', 'admin'].includes(authenticatedUser.role)) {
    toast('Somente uma conta de músico pode publicar um perfil.');
    return;
  }
  if (!S.listing.on && !artistProfileReady()) {
    toast('Complete nome, cidade, estado, estilo, eventos atendidos e descrição antes de publicar.');
    location.hash = 'acervo-memoria';
    return;
  }
  S.listing.on = !S.listing.on;
  render();
  try {
    await flushRemoteState();
    if (remoteSaveFailure) throw new Error(remoteSaveFailure);
    await loadPublishedArtists();
    if (publicDirectoryError) throw new Error(publicDirectoryError);
    render();
    toast(S.listing.on ? 'Perfil publicado na busca de artistas.' : 'Perfil pausado e removido da busca.');
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Não foi possível atualizar a publicação do perfil.');
  }
}
function chatHead(a) { return `<button class="btn text burger" data-act="open-desk" aria-label="Abrir menu">${icon('menu', 22)}</button>${a ? knob(a) : ''}<div class="grow"><h2>${a ? a.name : `${icon('materials')}Acervo`}</h2><span class="role">${a ? a.role : 'Tudo o que o time sabe e produziu'}</span></div>`; }
function renderThread() {
  const a = agentBy(CUR), thread = S.chats[CUR], pane = $('#pane');
  if (!pane || !route().startsWith('ag-')) return;
  const lastAudio = thread.map((m, i) => (m.pieces || []).some(p => p.type === 'audio') ? i : -1).filter(i => i >= 0).at(-1);
  const c = calc();
  const knows = { maestro: [`Folga <b>${runwayText(c.runwayDays)}</b>`, `<b>${S.approvals.filter(x => !S.dismissed.has(x.id)).length}</b> itens esperando você`, `<b>${S.shows.filter(s => s.stage === 'confirmed').length}</b> shows confirmados`], empresario: [`<b>${S.shows.filter(s => s.waiting).length}</b> contratantes sem resposta`, `Cachê-base <b>${brl(S.artist.baseFee)}</b>`, `<b>${S.listing.leads}</b> pedidos da vitrine`], financeiro: [`Folga <b>${runwayText(c.runwayDays)}</b>`, `A receber <b>${brl(c.receivable)}</b>`, `Atrasado <b>${brl(c.overdueTotal)}</b>`], palco: [`Próximo show <b>${fdate(S.shows.filter(s => s.date && s.stage === 'confirmed' && s.date >= T0).sort((x, y) => x.date.getTime() - y.date.getTime())[0]?.date)}</b>`, `<b>${S.songs.length}</b> músicas no repertório`], midia: [S.artist.instagram ? `Instagram <b>@${S.artist.instagram}</b>` : 'Instagram não cadastrado', `<b>${S.shows.filter(s => s.public && s.stage === 'confirmed').length}</b> show público para divulgar`], estudio: [ST.a ? `Última faixa <b>${esc(ST.name)}</b>` : 'Nenhuma faixa analisada', `Metrônomo em <b>${ST.metro.bpm}</b>`], produtor: [`<b>${S.songs.length}</b> músicas`, `Mais pedidas: <b>Evidências, Boate Azul</b>`], direitos: ['Nenhuma música autoral cadastrada ainda'] }[a.id] || [];
  const welcome = `<div class="welcome">${knob(a, 'lg')}<h1>${a.name}</h1>${viz(36)}<p>${a.intro}</p><div class="knows">${knows.map(k => `<span>${k}</span>`).join('')}</div></div>`;
  const sugg = `<div class="sugg-groups">${AGENTS.map((specialist, index) => `<details class="sugg-group" ${index === 0 ? 'open' : ''}><summary>${knob(specialist)}<span><b>${specialist.name}</b><small>${specialist.role}</small></span></summary><div class="sugg" style="--c:${specialist.color}">${specialist.sugg.map(([l, h, k]) => `<button data-act="sugg" data-agent="${specialist.id}" data-arg="${k}" data-label="${esc(l)}"><b>${l}</b><span>${h}</span></button>`).join('')}</div></details>`).join('')}</div>`;
  const msgs = thread.map((m, i) => {
    if (m.me) return `<div class="msg me">${esc(m.text)}</div>`;
    const speaker = agentBy(m.agent || CUR);
    return `<div class="msg bot">${knob(speaker)}<div class="body"><span class="by">${speaker.name}</span>${m.pending && !m.html ? `<span class="eq" style="--c:${speaker.color}" aria-label="Pensando"><i></i><i></i><i></i><i></i></span>` : m.html || ''}${(m.pieces || []).map(p => renderPiece(p, i, i === lastAudio)).join('')}${m.did?.length ? `<div class="did">${m.did.map(x => `<span>Feito: ${esc(x)}</span>`).join('')}</div>` : ''}${m.pending ? '<button class="btn sm text" data-act="stop" style="align-self:flex-start">Parar</button>' : ''}</div></div>`;
  }).join('');
  pane.innerHTML = `<div class="col" style="--c:${a.color}">${thread.length ? '' : welcome}${thread.length ? `<div class="thread">${msgs}</div><div class="section"><span class="small muted">Outras coisas que eu faço</span>${sugg}</div>` : sugg}</div>`;
  requestAnimationFrame(drawWave);
  const ci = $('#cifra'); if (ci) ci.oninput = () => { ST.sheet = ci.value; $('#cifraOut').textContent = transpose(ST.sheet, ST.tshift); };
  const sc = $('#scroll'); if (thread.length) sc.scrollTop = sc.scrollHeight;
}
function moneyChart() {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(T0.getFullYear(), T0.getMonth() - 5 + index, 1);
    const entries = S.money.ledger.filter(entry => entry.when instanceof Date && entry.when.getFullYear() === date.getFullYear() && entry.when.getMonth() === date.getMonth());
    return { label: MO[date.getMonth()], income: sum(entries.filter(entry => entry.v > 0).map(entry => entry.v)), expense: -sum(entries.filter(entry => entry.v < 0).map(entry => entry.v)) };
  });
  const max = Math.max(1, ...months.flatMap(month => [month.income, month.expense]));
  const shortBrl = (value: number) => value ? `R$ ${new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}` : '—';
  const chart = months.map(month => `<div class="chart-month" aria-label="${month.label}: entradas ${brl(month.income)}, saídas ${brl(month.expense)}"><div class="chart-values"><span title="${brl(month.income)}">${shortBrl(month.income)}</span><span title="${brl(month.expense)}">${shortBrl(month.expense)}</span></div><div class="chart-bars"><i class="income-bar" style="height:${Math.max(month.income ? 4 : 0, month.income / max * 100)}%" title="Entradas: ${brl(month.income)}"></i><i class="expense-bar" style="height:${Math.max(month.expense ? 4 : 0, month.expense / max * 100)}%" title="Saídas: ${brl(month.expense)}"></i></div><b>${month.label}</b></div>`).join('');
  return `<section class="section"><div class="head"><div><h2>Entradas e saídas</h2><p class="small muted">Movimentação registrada nos últimos seis meses.</p></div></div><div class="money-chart" role="img" aria-label="Gráfico mensal comparando entradas e saídas"><div class="chart-legend"><span><i class="income-bar"></i>Entradas</span><span><i class="expense-bar"></i>Saídas</span></div><div class="chart-grid">${chart}</div></div></section>`;
}
function expenseForm() {
  return `<section class="section"><h2>Registrar uma despesa</h2><p class="small muted">Registre cada gasto com categoria e data para acompanhar onde o dinheiro está indo.</p>
    <form class="piece finance-form" data-form="expense" novalidate><div class="form">
      <div class="field"><label for="expense-name">Descrição</label><input id="expense-name" name="description" placeholder="Ex.: combustível do show" required></div>
      <div class="field"><label for="expense-category">Categoria</label><select id="expense-category" name="category"><option>Transporte</option><option>Equipamento</option><option>Divulgação</option><option>Alimentação</option><option>Equipe</option><option>Taxas</option><option>Outro</option></select></div>
      <div class="field"><label for="expense-amount">Valor (R$)</label><input id="expense-amount" name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="0,00" required></div>
      <div class="field"><label for="expense-date">Data</label><input id="expense-date" name="date" type="date" value="${iso(T0)}" max="${iso(T0)}" required></div>
      <div class="field wide"><label for="expense-show">Vincular a um show <span class="muted">(opcional)</span></label><select id="expense-show" name="showId"><option value="">Despesa geral</option>${S.shows.map(show => `<option value="${esc(show.id)}">${esc(show.title)}</option>`).join('')}</select></div>
    </div><p class="small form-error" data-error aria-live="polite"></p><button class="btn primary" type="submit">Salvar despesa</button></form></section>`;
}
function ticketSalesPanel(show: ShowRecord) {
  const sales = S.ticketSales[show.id] || [];
  const sold = sum(sales.map(sale => sale.quantity)), gross = sum(sales.map(sale => sale.quantity * sale.unitPrice));
  const expenses = S.money.ledger.filter(entry => entry.showId === show.id && entry.v < 0);
  const totalExpenses = sum(expenses.map(entry => Math.abs(entry.v)));
  const sympla = symplaSales[show.id], loading = symplaLoading[show.id];
  const linkedEvent = symplaEvents.find(event => event.id === show.symplaEventId);
  const symplaPanel = `<section class="section sympla-connect"><div class="head"><div><h3>Vendas pela Sympla</h3><p class="small muted">Consulte ingressos ativos, valor bruto e líquido do evento conectado.</p></div></div>
    ${show.symplaEventId ? `<p class="small">Evento conectado: <strong>${esc(linkedEvent?.name || show.symplaEventName || show.symplaEventId)}</strong></p>` : '<p class="small muted">Conecte este show a um evento da sua conta Sympla.</p>'}
    <div class="row"><button class="btn sm" data-act="sympla-events" data-arg="${esc(show.id)}" ${loading ? 'disabled' : ''}>${loading === 'events' ? 'Buscando eventos…' : 'Buscar eventos da Sympla'}</button><button class="btn sm primary" data-act="sympla-sales" data-arg="${esc(show.id)}" ${!show.symplaEventId || loading ? 'disabled' : ''}>${loading === 'sales' ? 'Atualizando…' : 'Atualizar vendas'}</button></div>
    ${symplaEvents.length ? `<div class="field"><label for="sympla-event-${esc(show.id)}">Evento da Sympla</label><select id="sympla-event-${esc(show.id)}" data-act="sympla-event" data-arg="${esc(show.id)}"><option value="">Selecione um evento</option>${symplaEvents.map(event => `<option value="${esc(event.id)}" ${event.id === show.symplaEventId ? 'selected' : ''}>${esc(event.name)}${event.startDate ? ` · ${esc(new Date(event.startDate).toLocaleDateString('pt-BR'))}` : ''}</option>`).join('')}</select></div>` : ''}
    ${sympla ? `<div class="kpis"><div><span>Ingressos ativos · Sympla</span><b>${sympla.tickets}</b></div><div><span>Valor bruto</span><b>${brl(sympla.gross)}</b></div><div><span>Valor líquido</span><b>${brl(sympla.net)}</b></div></div><p class="small muted">Atualizado em ${esc(new Date(sympla.syncedAt).toLocaleString('pt-BR'))}. Esses números ficam separados dos lançamentos manuais para evitar duplicidade.</p>` : ''}
    ${symplaMessages[show.id] ? `<p class="small form-error" role="status">${esc(symplaMessages[show.id])}</p>` : ''}</section>`;
  return `${P('Vendas de ingressos', `<div class="kpis"><div><span>Ingressos vendidos (manual)</span><b>${sold}</b></div><div><span>Arrecadação manual</span><b>${brl(gross)}</b></div><div><span>Despesas do show</span><b>${brl(totalExpenses)}</b></div><div><span>Líquido manual</span><b>${brl(gross - totalExpenses)}</b></div></div>
    ${symplaPanel}
    <form class="ticket-form" data-form="ticket-sale" data-show="${esc(show.id)}" novalidate><h3>Registrar venda do dia</h3><div class="form">
      <div class="field"><label for="sale-quantity">Quantidade</label><input id="sale-quantity" name="quantity" type="number" min="1" step="1" inputmode="numeric" required></div>
      <div class="field"><label for="sale-price">Valor por ingresso (R$)</label><input id="sale-price" name="unitPrice" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="0,00" required></div>
      <div class="field"><label for="sale-date">Data da venda</label><input id="sale-date" name="date" type="date" value="${iso(T0)}" max="${iso(T0)}" required></div>
      <div class="field"><label for="sale-channel">Canal</label><select id="sale-channel" name="channel"><option>Bilheteria</option><option>Pix</option><option>Online</option><option>Outro</option></select></div>
    </div><p class="small form-error" data-error aria-live="polite"></p><button class="btn primary" type="submit">Registrar venda</button></form>
    <div><h3>Vendas registradas</h3>${sales.length ? `<div class="rows">${[...sales].sort((a, b) => b.when.getTime() - a.when.getTime()).map(sale => `<div class="r"><div class="r-main"><div class="r-title">${sale.quantity} ${sale.quantity === 1 ? 'ingresso' : 'ingressos'} · ${esc(sale.channel)}</div><div class="r-sub">${fdate(sale.when)} · ${brl(sale.unitPrice)} cada</div></div><span class="amount">${brl(sale.quantity * sale.unitPrice)}</span></div>`).join('')}</div>` : '<p class="small muted">Ainda não há vendas lançadas para este show.</p>'}</div>
    ${expenses.length ? `<div><h3>Despesas vinculadas</h3><div class="rows">${expenses.map(entry => `<div class="r"><div class="r-main"><div class="r-title">${esc(entry.t)}</div><div class="r-sub">${esc(entry.category || 'Despesa')} · ${fdate(entry.when)}</div></div><span class="amount">${brl(Math.abs(entry.v))}</span></div>`).join('')}</div></div>` : ''}`, `<a class="btn sm" href="#acervo-dinheiro">Ver painel financeiro</a>`)}`;
}
async function loadSymplaEvents(showId: string) {
  const show = showById(showId);
  if (!show) return;
  symplaLoading[showId] = 'events';
  symplaMessages[showId] = '';
  render();
  try {
    const response = await fetch('/api/sympla/events');
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Falha ao buscar eventos (HTTP ${response.status}).`);
    if (!Array.isArray(result.events) || result.events.some(event => typeof event.id !== 'string' || typeof event.name !== 'string')) {
      throw new Error('A resposta do servidor de eventos não veio no formato esperado.');
    }
    symplaEvents = result.events;
    const selected = symplaEvents.find(event => event.id === show.symplaEventId);
    if (selected) show.symplaEventName = selected.name;
    if (!symplaEvents.length) symplaMessages[showId] = 'Nenhum evento foi encontrado na conta Sympla conectada.';
  } catch (error) {
    console.error('Não foi possível carregar os eventos da Sympla.', error);
    symplaMessages[showId] = error instanceof Error ? error.message : 'Não foi possível carregar os eventos da Sympla.';
  } finally {
    delete symplaLoading[showId];
    render();
  }
}
async function loadSymplaSales(showId: string) {
  const show = showById(showId);
  if (!show?.symplaEventId) return;
  symplaLoading[showId] = 'sales';
  symplaMessages[showId] = '';
  render();
  try {
    const response = await fetch(`/api/sympla/events/${encodeURIComponent(show.symplaEventId)}/sales`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Falha ao atualizar vendas (HTTP ${response.status}).`);
    if (!Number.isInteger(result.tickets) || !Number.isFinite(result.gross) || !Number.isFinite(result.net) || typeof result.syncedAt !== 'string') {
      throw new Error('A resposta de vendas da Sympla não veio no formato esperado.');
    }
    symplaSales[showId] = result;
  } catch (error) {
    console.error('Não foi possível atualizar as vendas da Sympla.', error);
    symplaMessages[showId] = error instanceof Error ? error.message : 'Não foi possível atualizar as vendas da Sympla.';
  } finally {
    delete symplaLoading[showId];
    render();
  }
}
function submitExpense(form: HTMLFormElement) {
  const data = new FormData(form), description = String(data.get('description') || '').trim(), category = String(data.get('category') || 'Outro');
  const amount = Number(data.get('amount')), date = fromIso(String(data.get('date') || '')), showId = String(data.get('showId') || '');
  const error = !description ? 'Informe uma descrição para a despesa.' : !Number.isFinite(amount) || amount <= 0 ? 'Informe um valor maior que zero.' : !date || date > T0 ? 'Escolha uma data válida, até hoje.' : showId && !showById(showId) ? 'O show selecionado não foi encontrado.' : '';
  const output = form.querySelector<HTMLElement>('[data-error]');
  if (output) output.textContent = error;
  if (error) return;
  const entry = { t: description.slice(0, 100), v: -amount, when: date, category, ...(showId ? { showId } : {}) };
  S.money.ledger.unshift(entry);
  S.money.reserve -= amount;
  addLog(`Despesa registrada: ${entry.t}, ${brl(amount)}`, () => { S.money.ledger = S.money.ledger.filter(item => item !== entry); S.money.reserve += amount; }, 'financeiro');
  render(); toast('Despesa registrada no painel financeiro.');
}
function submitTicketSale(form: HTMLFormElement) {
  const showId = form.dataset.show || '', show = showById(showId), data = new FormData(form);
  const quantity = Number(data.get('quantity')), unitPrice = Number(data.get('unitPrice')), date = fromIso(String(data.get('date') || '')), channel = String(data.get('channel') || 'Bilheteria');
  const error = !show ? 'O show selecionado não foi encontrado.' : !Number.isInteger(quantity) || quantity < 1 ? 'Informe pelo menos um ingresso vendido.' : !Number.isFinite(unitPrice) || unitPrice <= 0 ? 'Informe um valor por ingresso maior que zero.' : !date || date > T0 ? 'Escolha uma data válida, até hoje.' : '';
  const output = form.querySelector<HTMLElement>('[data-error]');
  if (output) output.textContent = error;
  if (error) return;
  const sale: TicketSale = { id: 'ticket-' + Date.now().toString(36) + (++seq), quantity, unitPrice, when: date, channel };
  const entry = { t: `Ingressos · ${show.title} (${quantity} ${quantity === 1 ? 'ingresso' : 'ingressos'})`, v: quantity * unitPrice, when: date, category: 'Ingresso', showId };
  (S.ticketSales[showId] ||= []).unshift(sale);
  S.money.ledger.unshift(entry);
  S.money.reserve += entry.v;
  addLog(`${plural(quantity, 'ingresso vendido', 'ingressos vendidos')} para ${esc(show.title)}: ${brl(entry.v)}`, () => { S.ticketSales[showId] = (S.ticketSales[showId] || []).filter(item => item.id !== sale.id); S.money.ledger = S.money.ledger.filter(item => item !== entry); S.money.reserve -= entry.v; }, 'financeiro');
  render(); toast('Venda registrada e incluída nas entradas do painel.');
}
async function compressArtistPhoto(file: File): Promise<string> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) throw new Error('Use uma foto JPG, PNG, WebP ou GIF.');
  if (file.size > 12 * 1024 * 1024) throw new Error('Cada foto deve ter no máximo 12 MB antes da redução.');
  const bitmap = await createImageBitmap(file);
  try {
    let scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 8; attempt++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Não foi possível preparar a foto neste navegador.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(result => result ? resolve(result) : reject(new Error('Não foi possível reduzir uma das fotos.')), 'image/jpeg', Math.max(.6, .84 - attempt * .035));
      });
      if (blob.size <= 350 * 1024) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Não foi possível ler a foto reduzida.'));
          reader.onerror = () => reject(new Error('Não foi possível ler a foto reduzida.'));
          reader.readAsDataURL(blob);
        });
        if (isStoredPhoto(dataUrl)) return dataUrl;
      }
      scale *= .82;
    }
    throw new Error(`A foto "${file.name}" não pôde ser reduzida o suficiente. Escolha uma imagem menor.`);
  } finally {
    bitmap.close();
  }
}
async function submitArtistProfile(form: HTMLFormElement) {
  const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (submitButton?.disabled) return;
  if (submitButton) submitButton.disabled = true;
  const output = form.querySelector<HTMLElement>('[data-error]');
  const setError = (message: string) => { if (output) output.textContent = message; };
  try {
    const data = new FormData(form), socials: Partial<Record<SocialPlatform, string>> = {};
    setError('');
    const name = String(data.get('artistName') || '').trim();
    const type = String(data.get('artistType') || '');
    const city = String(data.get('artistCity') || '').trim();
    const uf = String(data.get('artistUf') || '');
    const styles = [...new Set(String(data.get('artistStyles') || '').split(',').map(value => value.trim()).filter(Boolean))].slice(0, 8);
    const events = [...new Set(String(data.get('artistEvents') || '').split(',').map(value => value.trim()).filter(Boolean))].slice(0, 10);
    const members = Number(data.get('artistMembers'));
    const formation = String(data.get('artistFormation') || '').trim();
    const fee = Number(data.get('artistFee'));
    const bio = String(data.get('artistBio') || '').trim();
    if (!name || name.length > 120 || !TYPES.includes(type) || city.length > 120 ||
        uf && !UFS.some(([value]) => value === uf) || members < 1 || members > 50 || !Number.isInteger(members) ||
        !Number.isFinite(fee) || fee < 0 || fee > 1000000 || formation.length > 120 || bio.length > 4000) {
      setError('Confira nome, formato, integrantes e cachê; os limites dos campos devem ser respeitados.');
      return;
    }
    if (S.listing.on && (!city || !uf || !styles.length || !events.length || !bio)) {
      setError('Para manter o anúncio publicado, informe cidade, estado, ao menos um estilo e evento atendido, e uma descrição.');
      return;
    }
    for (const social of SOCIALS) {
      const raw = String(data.get(`social-${social.id}`) || '').trim();
      const value = normalizeSocialUrl(social.id, raw);
      if (raw && !value) {
        setError(`Confira o link informado para ${social.label}.`);
        return;
      }
      if (value) socials[social.id] = value;
    }
    const videos: ArtistVideo[] = [];
    for (let i = 0; i < 3; i++) {
      const title = String(data.get(`videoTitle${i}`) || '').trim(), url = String(data.get(`videoUrl${i}`) || '').trim();
      if (!title && !url) continue;
      if (!title || !url) {
        setError(`Preencha título e link do vídeo ${i + 1}, ou deixe os dois campos vazios.`);
        return;
      }
      if (!videoEmbedUrl(url)) {
        setError(`O vídeo ${i + 1} precisa ter um link público do YouTube ou Vimeo.`);
        return;
      }
      videos.push({ title: title.slice(0, 80), url: validHttpsUrl(url)!.href });
    }
    const currentPhotos = (S.artist.photos || []).filter(isStoredPhoto);
    const photoInput = form.querySelector<HTMLInputElement>('[name="photos"]');
    const selectedPhotos = Array.from(photoInput?.files || []);
    if (currentPhotos.length + selectedPhotos.length > 5) {
      setError(`Você já tem ${currentPhotos.length} foto(s). Remova alguma antes de adicionar mais; o limite é 5.`);
      return;
    }
    const addedPhotos = await Promise.all(selectedPhotos.map(compressArtistPhoto));
    S.artist.name = name;
    S.artist.type = type;
    S.artist.city = city;
    S.artist.uf = uf;
    S.artist.styles = styles;
    S.artist.genre = styles.join(', ');
    S.artist.events = events;
    S.artist.members = members;
    S.artist.formation = formation;
    S.artist.minFee = fee;
    S.artist.baseFee = fee;
    S.artist.bio = bio;
    S.artist.socials = socials;
    S.artist.instagram = instagramHandle(String(data.get('social-instagram') || ''));
    S.artist.videos = videos;
    S.artist.photos = [...currentPhotos, ...addedPhotos];
    addLog('Perfil público, fotos, redes sociais e vídeos atualizados', null, 'midia');
    saveState();
    await flushRemoteState();
    if (remoteSaveFailure) throw new Error(remoteSaveFailure);
    await loadPublishedArtists();
    if (publicDirectoryError) throw new Error(publicDirectoryError);
    render(); toast('Perfil, fotos e vídeos salvos na sua conta.');
  } catch (error) {
    console.error('Não foi possível salvar as fotos do perfil.', error);
    setError(error instanceof Error ? error.message : 'Não foi possível processar as fotos selecionadas.');
  } finally {
    if (form.isConnected && submitButton) submitButton.disabled = false;
  }
}
async function submitSpotifyArtist(form: HTMLFormElement): Promise<void> {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (button?.disabled) return;
  if (button) button.disabled = true;
  const output = form.querySelector<HTMLElement>('[data-error]');
  const setError = (message: string) => { if (output) output.textContent = message; };
  try {
    setError('');
    const url = String(new FormData(form).get('url') || '').trim();
    if (!url) throw new Error('Cole o link do perfil de artista no Spotify.');
    const response = await fetch(`/api/spotify/artist?${new URLSearchParams({ url })}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    let result: { artist?: unknown; error?: string };
    try {
      result = await response.json();
    } catch {
      throw new Error('O servidor retornou uma resposta inválida. Reinicie o app e tente novamente.');
    }
    if (!response.ok) throw new Error(result.error || `Não foi possível consultar o Spotify (HTTP ${response.status}).`);
    if (!isSpotifyArtistProfile(result.artist)) throw new Error('O Spotify retornou dados de perfil inválidos.');
    S.artist.spotifyProfile = result.artist;
    addLog(`Perfil Spotify conectado: ${esc(result.artist.name)}`, null, 'midia');
    render();
    toast('Perfil Spotify conectado ao anúncio.');
  } catch (error) {
    console.error('Não foi possível conectar o perfil público do Spotify.', error);
    setError(error instanceof Error ? error.message : 'Não foi possível consultar o perfil do Spotify.');
  } finally {
    if (form.isConnected && button) button.disabled = false;
  }
}
function audioDuration(file: File): Promise<number> {
  const url = URL.createObjectURL(file), audio = new Audio();
  return new Promise((resolve, reject) => {
    const finish = (error?: Error, duration = audio.duration) => {
      clearTimeout(timer);
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
      if (error) reject(error);
      else resolve(duration);
    };
    const timer = setTimeout(() => finish(new Error(`Não foi possível ler a duração de "${file.name}".`)), 10000);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => Number.isFinite(audio.duration) && audio.duration > 0
      ? finish(undefined, audio.duration)
      : finish(new Error(`O arquivo "${file.name}" não tem uma duração de áudio válida.`));
    audio.onerror = () => finish(new Error(`O navegador não conseguiu abrir "${file.name}".`));
    audio.src = url;
  });
}
async function submitRepertoireAudio(form: HTMLFormElement): Promise<void> {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (button?.disabled) return;
  if (button) button.disabled = true;
  const output = form.querySelector<HTMLElement>('[data-error]');
  const setError = (message: string) => { if (output) output.textContent = message; };
  try {
    setError('');
    const input = form.querySelector<HTMLInputElement>('[name="audio"]');
    const files = Array.from(input?.files || []);
    const tracks = S.repertoireTracks || [];
    const title = String(new FormData(form).get('title') || '').trim();
    const maxBytes = 8 * 1024 * 1024, totalBytes = tracks.reduce((total, track) => total + track.size, 0);
    if (!files.length) throw new Error('Selecione pelo menos um arquivo de áudio.');
    if (tracks.length + files.length > 5) throw new Error(`O anúncio aceita até 5 faixas. Você já tem ${tracks.length}.`);
    if (files.some(file => !/\.(mp3|wav|m4a)$/i.test(file.name))) throw new Error('Use arquivos MP3, WAV ou M4A.');
    if (files.some(file => file.size > maxBytes)) throw new Error('Cada faixa deve ter até 8 MB.');
    const incomingBytes = files.reduce((total, file) => total + file.size, 0);
    if (totalBytes + incomingBytes > 20 * 1024 * 1024) throw new Error('O limite total de áudio do anúncio é 20 MB.');
    const durations = await Promise.all(files.map(audioDuration));
    if (durations.some(duration => duration > 90)) throw new Error('Cada gravação deve ter no máximo 90 segundos. Envie um trecho curto da faixa.');
    const newTracks = files.map((file, index) => {
      const extension = file.name.split('.').pop()!.toLowerCase();
      const mime = extension === 'mp3' ? 'audio/mpeg' : extension === 'm4a' ? 'audio/mp4' : 'audio/wav';
      const id = `track-${crypto.randomUUID?.() || `${Date.now().toString(36)}-${++seq}`}`;
      const fallbackTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      return {
        metadata: { id, title: (files.length === 1 && title ? title : fallbackTitle || `Faixa ${tracks.length + index + 1}`).slice(0, 70), mime, size: file.size, duration: durations[index] },
        blob: new Blob([file], { type: mime }),
      };
    });
    await writeAudioRecords(newTracks.map(track => ({ id: track.metadata.id, blob: track.blob })));
    S.repertoireTracks.push(...newTracks.map(track => track.metadata));
    for (const track of newTracks) repertoireAudioUrls.set(track.metadata.id, URL.createObjectURL(track.blob));
    addLog(`${plural(newTracks.length, 'áudio adicionado', 'áudios adicionados')} ao anúncio`, null, 'midia');
    render();
    toast('Áudio adicionado ao anúncio público.');
  } catch (error) {
    console.error('Não foi possível adicionar áudio ao anúncio.', error);
    setError(error instanceof Error ? error.message : 'Não foi possível salvar esses arquivos de áudio.');
  } finally {
    if (form.isConnected && button) button.disabled = false;
  }
}
function submitContact(form: HTMLFormElement) {
  const data = new FormData(form), id = form.dataset.contactId || '';
  const name = String(data.get('name') || '').trim(), category = String(data.get('category') || '') as ContactCategory;
  const phone = String(data.get('phone') || '').trim(), email = String(data.get('email') || '').trim().toLowerCase();
  const rawInstagram = String(data.get('instagram') || '').trim(), notes = String(data.get('notes') || '').trim();
  const instagramUrl = rawInstagram ? normalizeSocialUrl('instagram', rawInstagram) : '';
  const error = !name ? 'Informe o nome do contato ou da empresa.'
    : !CONTACT_CATEGORIES.some(([value]) => value === category) ? 'Selecione um grupo válido.'
    : email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Confira o formato do e-mail.'
    : rawInstagram && !instagramUrl ? 'Informe um perfil ou link válido do Instagram.'
    : !phone && !email && !instagramUrl ? 'Adicione ao menos um telefone, e-mail ou Instagram para encontrar este contato depois.'
    : S.contacts.some(contact => contact.id !== id && contact.category === category && fold(contact.name) === fold(name)) ? 'Já existe um contato com esse nome neste grupo. Edite o registro existente.'
    : '';
  const output = form.querySelector<HTMLElement>('[data-error]');
  if (output) output.textContent = error;
  if (error) return;
  const record: ContactRecord = { id: id || `contact-${Date.now().toString(36)}-${++seq}`, category, name: name.slice(0, 80), phone: phone.slice(0, 40), email: email.slice(0, 120), instagram: instagramUrl || '', notes: notes.slice(0, 400) };
  const existingIndex = S.contacts.findIndex(contact => contact.id === id);
  if (existingIndex >= 0) S.contacts[existingIndex] = record;
  else S.contacts.unshift(record);
  addLog(`${existingIndex >= 0 ? 'Contato atualizado' : 'Novo contato adicionado'}: ${esc(record.name)}`, null, 'empresario');
  if ($('#sheet').open) $('#sheet').close();
  render(); toast(existingIndex >= 0 ? 'Contato atualizado.' : 'Contato adicionado ao grupo.');
}
function submitMaterial(form: HTMLFormElement) {
  const data = new FormData(form), id = form.dataset.materialId || '';
  const title = String(data.get('title') || '').trim(), kind = String(data.get('kind') || '').trim();
  const body = String(data.get('body') || '').trim(), rawUrl = String(data.get('url') || '').trim();
  const url = rawUrl ? validHttpsUrl(rawUrl) : null;
  const error = !title ? 'Informe um título para o material.'
    : !kind ? 'Selecione um tipo de material.'
    : rawUrl && !url ? 'Informe um link válido começando com https://.'
    : kind === 'Vídeo' && rawUrl && !videoEmbedUrl(rawUrl) ? 'Para vídeos, use um link público do YouTube ou Vimeo.'
    : !body && !rawUrl ? 'Adicione uma descrição ou um link para este material.'
    : '';
  const output = form.querySelector<HTMLElement>('[data-error]');
  if (output) output.textContent = error;
  if (error) return;
  const existing = S.materials.find(material => material.id === id);
  const record: Material = {
    id: id || `mt${++seq}`,
    kind: kind.slice(0, 40),
    title: title.slice(0, 100),
    body: body.slice(0, 2000),
    url: url?.href,
    agent: existing?.agent || 'maestro',
    at: existing?.at || new Date(),
  };
  const index = S.materials.findIndex(material => material.id === id);
  if (index >= 0) S.materials[index] = record;
  else S.materials.unshift(record);
  addLog(`${index >= 0 ? 'Material atualizado' : 'Material salvo'}: ${esc(record.title)}`, null, 'maestro');
  if ($('#sheet').open) $('#sheet').close();
  render(); toast(index >= 0 ? 'Material atualizado.' : 'Material adicionado ao Acervo.');
}
function calendarView() {
  const month = S.calendarMonth, year = month.getFullYear(), monthIndex = month.getMonth();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const monthLabel = month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const monthTitle = monthLabel[0].toLocaleUpperCase('pt-BR') + monthLabel.slice(1);
  const events = S.shows.filter(show => show.date && show.date.getFullYear() === year && show.date.getMonth() === monthIndex);
  const cells = Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) return '<div class="calendar-day outside" aria-hidden="true"></div>';
    const date = new Date(year, monthIndex, day), dayShows = events.filter(show => show.date && show.date.getDate() === day).sort((a, b) => a.time.localeCompare(b.time));
    return `<div class="calendar-day ${iso(date) === iso(T0) ? 'today' : ''}" role="gridcell" aria-label="${date.toLocaleDateString('pt-BR', { dateStyle: 'full' })}"><b>${day}</b>${dayShows.map(show => `<a class="calendar-event" href="#acervo-show-${encodeURIComponent(show.id)}" title="${esc(show.title)}" aria-label="Abrir ${esc(show.title)}">${show.time ? `<time>${esc(hour(show.time))}</time> ` : ''}${esc(show.title)}</a>`).join('')}</div>`;
  }).join('');
  return `<section class="section calendar-section"><div class="head"><div><h2>${icon('calendar')}Calendário de shows</h2><p class="small muted">Toque em um show para ver os detalhes.</p></div><div class="row calendar-controls"><button class="btn sm calendar-nav" data-act="calendar-nav" data-arg="-1" aria-label="Mês anterior">${icon('chevronLeft', 16)}</button><b class="calendar-month" aria-live="polite">${monthTitle}</b><button class="btn sm calendar-nav" data-act="calendar-nav" data-arg="1" aria-label="Próximo mês">${icon('chevronRight', 16)}</button></div></div><div class="calendar-grid" role="grid" aria-label="Calendário de shows de ${monthTitle}">${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => `<div class="calendar-weekday" role="columnheader">${day}</div>`).join('')}${cells}</div></section>`;
}
function showMap(show: ShowRecord) {
  const query = [show.address, show.venue, show.city].filter(Boolean).join(', ');
  if (!query) return '';
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
  return `<section class="section map-section"><div class="head"><div><h2>${icon('map')}Endereço do show</h2><p class="small muted">${esc(query)}</p></div><a class="btn sm" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)}Abrir no Google Maps</a></div><iframe class="show-map" src="${esc(embedUrl)}" title="Mapa de ${esc(query)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></section>`;
}
function viewAcervo(tab) {
  const c = calc();
  const tabs = [['relatorio', 'Relatórios'], ['shows', 'Shows'], ['contatos', 'Contatos'], ['dinheiro', 'Dinheiro'], ['repertorio', 'Repertório'], ['materiais', 'Materiais'], ['memoria', 'Memória e ajustes']];
  let body = '';
  if (tab.startsWith('show-')) body = viewShow(tab.slice(5));
  else if (tab === 'relatorio') body = renderPiece({ type: 'report' }) + `<div class="row"><a class="btn" href="#ag-maestro" data-act="sugg-go" data-agent="maestro" data-arg="relatorio" data-label="Relatório do mês">Pedir ao Maestro para comentar</a></div>`;
  else if (tab === 'shows') body = calendarView() + renderPiece({ type: 'funnel' });
  else if (tab === 'contatos') body = contactsView();
  else if (tab === 'dinheiro') {
    const expenses = S.money.ledger.filter(entry => entry.v < 0);
    const byCategory = [...new Set(expenses.map(entry => entry.category || 'Outros'))].map(category => ({ category, value: -sum(expenses.filter(entry => (entry.category || 'Outros') === category).map(entry => entry.v)) })).sort((a, b) => b.value - a.value);
    body = `<section class="section"><h1>Ganhos e perdas</h1><p class="lede">Acompanhe o que entrou, o que saiu e os gastos ligados a cada show.</p></section>${renderPiece({ type: 'month' })}${moneyChart()}${expenseForm()}
      <section class="section"><div class="head"><h2>Despesas por categoria</h2><span class="amount">${brl(-sum(expenses.map(entry => entry.v)))}</span></div>${byCategory.length ? `<div class="lines">${byCategory.map(item => `<div class="l"><span>${esc(item.category)}</span><b>${brl(item.value)}</b></div>`).join('')}</div>` : '<p class="small muted">As despesas registradas aparecerão aqui.</p>'}</section>
      <section class="section"><h2>Últimos lançamentos</h2><div class="rows">${S.money.ledger.slice(0, 12).map(entry => `<div class="r"><div class="r-main"><div class="r-title">${esc(entry.t)}</div><div class="r-sub">${fdate(entry.when)}${entry.category ? ` · ${esc(entry.category)}` : ''}${entry.showId && showById(entry.showId) ? ` · ${esc(showById(entry.showId).title)}` : ''}</div></div><span class="amount" style="color:${entry.v > 0 ? 'var(--ok)' : 'var(--late)'}">${entry.v > 0 ? '+' : '−'} ${brl(Math.abs(entry.v))}</span></div>`).join('') || '<p class="small muted">Nenhum lançamento registrado ainda.</p>'}</div></section>
      <section class="section"><div class="head"><h2>Contas mensais estimadas</h2><span class="amount">${brl(c.cost)}</span></div><div class="lines">${S.money.fixed.map(f => `<div class="l"><span>${esc(f.t)}</span><span>${brl(f.v)}</span></div>`).join('')}<div class="l"><span>Gastos variáveis, em média</span><span>${brl(S.money.variable)}</span></div></div></section>${S.crisis ? renderPiece({ type: 'crisis' }) : ''}`;
  }
  else if (tab === 'repertorio') body = renderPiece({ type: 'songs' }) + repertoireAudioView();
  else if (tab === 'materiais') body = materialsView();
  else if (tab === 'memoria') body = profileForm() + spotifyArtistForm() + `<section class="section"><h2>O que o time sabe sobre você</h2><div class="rows">${S.memory.map((m, i) => `<div class="r"><div class="r-main"><div style="color:var(--ink)">${esc(m.f)}</div><div class="r-sub">${m.src === 'perfil' ? 'Do seu perfil' : m.src === 'conversa' ? 'Aprendido na conversa' : 'Exemplo'}</div></div><button class="btn sm text" data-act="forget" data-arg="${i}">Esquecer</button></div>`).join('')}</div><p class="small muted">Diga “lembra que…” para qualquer especialista e ele guarda aqui.</p></section>
    <section class="section"><h2>Até onde o time vai sozinho</h2><div class="rows"><div class="r"><div class="r-main"><div class="r-title">Registrar shows e valores que eu contar</div><div class="r-sub">Desligado, o time prepara e você aplica.</div></div><button class="switch" role="switch" aria-checked="${S.auto.registros}" aria-label="Registrar sozinho" data-act="auto"></button></div><div class="r"><div class="r-main"><div class="r-title">Enviar mensagens para contratantes e fãs</div><div class="r-sub">Sempre com a sua aprovação.</div></div><button class="switch" role="switch" aria-checked="false" aria-label="Enviar sozinho" disabled></button></div><div class="r"><div class="r-main"><div class="r-title">Anúncio na vitrine</div><div class="r-sub">Contratantes encontram você na busca.</div></div><button class="switch" role="switch" aria-checked="${S.listing.on}" aria-label="Anúncio publicado" data-act="listing"></button></div></div></section>
    <section class="section security-note"><h2>Privacidade e segurança</h2><p class="small muted">Os dados da sua conta são carregados após a autenticação e permanecem separados dos dados de outras contas. Use uma senha longa e exclusiva e nunca compartilhe sua senha ou credenciais de integração.</p><p class="small muted"><strong>Cuide do backup:</strong> o arquivo exportado inclui informações pessoais, contatos e registros financeiros em formato JSON sem criptografia. Guarde-o em um local privado e evite enviá-lo por canais públicos.</p></section>
    <section class="section"><h2>Backup dos seus dados</h2><p class="small muted">As alterações são salvas na sua conta. Exporte um arquivo para guardar uma cópia ou restaurar seus dados.</p><div class="row"><button class="btn sm" data-act="backup-export">Baixar backup</button><button class="btn sm" data-act="backup-import">Restaurar backup</button></div></section>
    <section class="section"><h2>App Show na Mão</h2><div class="rows"><div class="r"><div class="r-main"><div class="r-title">Importar do app</div><div class="r-sub">No app, em Perfil, use “Exportar meus dados” e envie o arquivo aqui.</div></div><button class="btn sm" data-act="import">Enviar arquivo</button></div></div></section>`;
  const cur = tab.startsWith('show-') ? 'shows' : tab;
  return `<div class="acervo"><div class="tabs" role="tablist" aria-label="Acervo">${tabs.map(([k, l]) => `<a href="#acervo-${k}" ${cur === k ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</div>${body}</div>`;
}
function viewShow(id) {
  const s = showById(id); if (!s) return '<p class="muted">Show não encontrado.</p>';
  const tab = S.showTab[id] || (s.stage === 'confirmed' && s.public ? 'divulgacao' : s.stage === 'done' ? 'dinheiro' : 'proposta');
  const ticketIncome = sum((S.ticketSales[s.id] || []).map(sale => sale.quantity * sale.unitPrice));
  const showExpenses = -sum(S.money.ledger.filter(entry => entry.showId === s.id && entry.v < 0).map(entry => entry.v));
  const net = total(s) + ticketIncome - showExpenses - S.money.costPerShow;
  return `<a class="btn text" href="#acervo-shows" style="align-self:flex-start">Todos os shows</a>
  <div class="intro"><h1>${esc(s.title)}</h1><p class="lede">${whenOf(s)}, em ${esc(place(s))}. ${s.kind}, ${s.dur} minutos, com ${esc(s.who)}.${s.guests ? ` ${s.guests} convidados.` : ''}</p>${s.address ? `<p class="small muted">${esc(s.address)}</p>` : ''}${s.instagram ? `<p class="small muted">Instagram do contratante: @${esc(s.instagram)}</p>` : ''}${s.details ? `<p>${esc(s.details)}</p>` : ''}${status(s)}</div>${showMap(s)}
  <div class="track" role="group" aria-label="Situação">${STAGES.map(([k, l]) => `<button aria-pressed="${s.stage === k}" data-act="stage" data-arg="${s.id}:${k}">${l}</button>`).join('')}</div>
  <div class="tabs" role="tablist" aria-label="Partes do show">${[['proposta', 'Proposta'], ['divulgacao', 'Divulgação'], ['palco', 'Palco'], ['ingressos', 'Ingressos'], ['dinheiro', 'Dinheiro']].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-act="show-tab" data-arg="${s.id}:${k}">${l}</button>`).join('')}</div>
  ${tab === 'proposta' ? P('Proposta, pelo Empresário', `<div class="draft" id="prop-${s.id}">${esc(proposalText(s))}</div>`, `<div class="row"><button class="btn sm primary" data-act="copy" data-arg="prop-${s.id}">Copiar</button><a class="btn sm" href="#ag-maestro">Falar com o Maestro</a></div>`)
  : tab === 'divulgacao' ? (s.public && s.date ? renderPiece({ type: 'promo', show: s.id }) : '<p class="muted">Evento fechado ou sem data: sem divulgação pública.</p>')
  : tab === 'palco' ? (S.setlists[s.id] ? renderPiece({ type: 'setlist', show: s.id }) : `<p class="muted">Ainda sem setlist.</p><div class="row"><button class="btn" data-act="mk-setlist" data-arg="${s.id}">Montar setlist</button></div>`) + P('Rider técnico', `<div class="draft">${esc(S.rider)}</div>`)
  : tab === 'ingressos' ? ticketSalesPanel(s)
  : P('Dinheiro do show', `<div class="lines"><div class="l"><span>Cachê e deslocamento</span><span>${brl(total(s))}</span></div><div class="l"><span>Ingressos vendidos</span><span>+ ${brl(ticketIncome)}</span></div><div class="l"><span>Despesas registradas neste show</span><span>− ${brl(showExpenses)}</span></div><div class="l"><span>Custos operacionais estimados</span><span>− ${brl(S.money.costPerShow)}</span></div><div class="l total"><span>Líquido estimado do show</span><span>${brl(net)}</span></div></div><div class="row"><button class="btn sm" data-act="show-tab" data-arg="${s.id}:ingressos">Controlar ingressos</button>${!s.paid && ['confirmed', 'done'].includes(s.stage) ? `<button class="btn sm primary" data-act="paid" data-arg="${s.id}">Marcar como recebido</button>` : ''}${s.stage === 'done' && !s.paid ? `<button class="btn sm" data-act="review" data-arg="charge-${s.id}">Cobrar agora</button>` : ''}${s.paid ? '<span class="status ok">Recebido</span>' : ''}</div><p class="small muted">O valor líquido usa os custos operacionais médios configurados no app, além das despesas lançadas para este show.</p>`)}`;
}

/* ================= folhas ================= */
function openSheet(html) { $('#sheetBody').innerHTML = html; $('#sheet').showModal(); bindSheet(); }
function review(id) {
  let a = S.approvals.find(x => x.id === id);
  if (!a && id.startsWith('charge-')) { const s = showById(id.slice(7)); a = s && { id, agent: 'financeiro', who: 'Financeiro', title: `Cobrar ${brl(total(s))} do ${s.venue}`, text: `Cobrança para ${s.who}.`, draft: chargeText(s), to: s.who }; }
  if (!a) return;
  openSheet(`<div class="row between"><h2 id="sheetTitle">${esc(a.title)}</h2><button class="btn text" data-act="close-sheet">Fechar</button></div><span class="small muted">${esc(a.who)}${a.to ? ', para ' + esc(a.to) : ''}</span>${a.poster ? poster(showById(a.poster)) : ''}<div class="field"><label for="draftEdit">Revise e ajuste</label><textarea id="draftEdit" class="draft">${esc(a.draft)}</textarea></div><div class="row"><button class="btn primary" data-act="approve" data-arg="${a.id}">Aprovar</button><button class="btn" data-act="copy" data-arg="draftEdit">Copiar</button></div><p class="small muted">No produto, o envio sai pelo seu WhatsApp ou Instagram e o especialista acompanha a resposta.</p>`);
}
function bindSheet() {
  const qf = $('#quoteForm');
  if (qf) qf.onsubmit = e => {
    e.preventDefault(); const nm = $('#q-name').value.trim(), ph = $('#q-phone').value.trim(), slug = qf.dataset.slug, a = artistBy(slug);
    if (!nm || ph.replace(/\D/g, '').length < 10) { $('#q-err').textContent = !nm ? 'Escreva um nome fictício.' : 'Informe um número de exemplo com DDD.'; return; }
    const dateValue = $('#q-date').value, dt = fromIso(dateValue);
    if (dateValue && (!dt || dt < T0)) { $('#q-err').textContent = 'Escolha uma data válida a partir de hoje.'; return; }
    const ev = $('#q-event').value, city = $('#q-city').value.trim() || S.artist.city;
    const instagram = $('#q-instagram').value.trim().replace(/^@/, ''), venue = $('#q-venue').value.trim();
    const time = $('#q-time').value, guests = Number($('#q-guests').value) || 0, details = $('#q-msg').value.trim();
    if (slug === 'hugo-lins') {
      const prev = CUR; CUR = 'empresario'; S.listing.leads++; turnPieces = []; turnEffects = [];
      const k = ['Casamento', 'Aniversário', 'Bar', 'Corporativo'].includes(ev) ? ev : 'Aniversário', v = k === 'Casamento' ? S.artist.baseFee + 700 : k === 'Bar' ? S.artist.minFee : S.artist.baseFee;
      toolCreateShow({ titulo: `${ev} de ${nm}`, contratante: nm, contato: ph, instagram, tipo: k, cidade: city, local: venue, endereco: $('#q-address').value.trim(), horario: time, data: iso(dt), convidados: guests, detalhes: details, etapa: 'conversa', cache: v, vitrine: true });
      toolDraft({ para: nm, assunto: `Responder ${nm}, pedido da vitrine`, texto: `Oi, ${firstName(nm)}! Aqui é o Hugo Lins, obrigado pelo pedido pela vitrine.\n\n${dt ? (hugoBusy(dt) ? `${fdate(dt)} já está reservado. Posso sugerir outra data?\n\n` : `${fdate(dt)} está livre na minha agenda. `) : ''}Para ${ev.toLowerCase()}${venue ? ` no local ${venue}` : ''} em ${city}${guests ? `, para cerca de ${guests} convidados` : ''}, voz e violão por ${S.artist.baseDur} minutos fica em ${brl(v)}, com 50% para reservar a data.\n${time ? `Horário previsto: ${time}.\n` : ''}${details ? `\nSobre o evento: ${details}\n` : ''}\nMe conta se ficou faltando algum detalhe?` });
      S.chats.maestro.push({ html: `<p>Chegou um pedido pela vitrine: <b>${esc(ev.toLowerCase())}</b> de ${esc(nm)}${dt ? ` em ${fdate(dt)}` : ''}${dt && hugoBusy(dt) ? ', mas essa data já está ocupada' : ''}${instagram ? ` (@${esc(instagram)})` : ''}. Coloquei no funil e escrevi a resposta.</p>`, pieces: turnPieces, did: turnEffects });
      CUR = prev;
    }
    $('#sheet').close(); saveState(); toast('Pedido simulado. Nenhuma mensagem foi enviada ao artista.');
  };
  const requestForm = $('#contactRequestForm') as HTMLFormElement | null;
  if (requestForm) requestForm.onsubmit = async event => {
    event.preventDefault();
    const formData = new FormData(requestForm);
    const output = requestForm.querySelector<HTMLElement>('[data-error]');
    const button = requestForm.querySelector<HTMLButtonElement>('button[type="submit"]');
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const eventType = String(formData.get('eventType') || '').trim();
    const eventDate = String(formData.get('eventDate') || '');
    const city = String(formData.get('city') || '').trim();
    const message = String(formData.get('message') || '').trim();
    const consent = requestForm.querySelector<HTMLInputElement>('[name="consent"]');
    const setError = (text: string) => { if (output) output.textContent = text; };
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !eventType || !city || !message) {
      setError('Preencha seu nome, e-mail, tipo de evento, cidade e detalhes.');
      return;
    }
    if (phone && phone.replace(/\D/g, '').length < 8) {
      setError('Confira o telefone informado ou deixe o campo em branco.');
      return;
    }
    if (eventDate) {
      const date = fromIso(eventDate);
      if (!date || date < T0) {
        setError('Escolha uma data válida a partir de hoje.');
        return;
      }
    }
    if (!consent?.checked) {
      setError('Você precisa aceitar o aviso de compartilhamento para enviar o pedido.');
      return;
    }
    if (button) button.disabled = true;
    setError('');
    try {
      const response = await fetch('/api/contact-requests', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          artistSlug: requestForm.dataset.slug,
          name,
          email,
          phone,
          eventType,
          eventDate,
          city,
          message,
          consentVersion: requestForm.dataset.version,
        }),
      });
      await responseJson(response);
      $('#sheet').close();
      toast('Pedido enviado. Ele ficará disponível na área de solicitações do artista.');
      if (route() === 'acervo-pedidos') void loadMarketplaceData(route());
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Não foi possível enviar o pedido.');
    } finally {
      if (button?.isConnected) button.disabled = false;
    }
  };
  const reportForm = $('#profileReportForm') as HTMLFormElement | null;
  if (reportForm) reportForm.onsubmit = async event => {
    event.preventDefault();
    const formData = new FormData(reportForm);
    const output = reportForm.querySelector<HTMLElement>('[data-error]');
    const button = reportForm.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (button) button.disabled = true;
    if (output) output.textContent = '';
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          targetSlug: reportForm.dataset.slug,
          reason: String(formData.get('reason') || ''),
          details: String(formData.get('details') || ''),
        }),
      });
      await responseJson(response);
      $('#sheet').close();
      toast('Denúncia enviada para análise da moderação.');
    } catch (error) {
      if (output) output.textContent = error instanceof Error ? error.message : 'Não foi possível enviar a denúncia.';
    } finally {
      if (button?.isConnected) button.disabled = false;
    }
  };
}

/* ================= roteamento ================= */
function render() {
  const h = route(), panel = isPanel(h);
  $('.skip-link').href = panel && authenticatedUser ? '#pane' : '#vitrine';
  if (panel && !authenticatedUser) {
    showAuthGate('login');
    return;
  }
  if (!panel) $('#authGate').hidden = true;
  if (panel && authenticatedUser?.role === 'contractor' &&
      (h.startsWith('ag-') || h.startsWith('acervo-') && h !== 'acervo-pedidos')) {
    location.hash = 'acervo-pedidos';
    return;
  }
  if (panel && authenticatedUser?.role === 'musician' && h === 'acervo-pedidos') {
    location.hash = 'acervo-solicitacoes';
    return;
  }
  if (panel && h === 'acervo-moderacao' && authenticatedUser?.role !== 'admin') {
    location.hash = authenticatedUser?.role === 'contractor' ? 'acervo-pedidos' : 'acervo-solicitacoes';
    return;
  }
  if (h.startsWith('ag-') && h !== 'ag-maestro') { location.hash = 'ag-maestro'; return; }
  syncThemeToggle();
  document.body.classList.toggle('painel', panel); document.body.classList.toggle('vitrine', !panel); document.body.classList.remove('desk-open');
  if (!panel) {
    const institutional = ['termos', 'privacidade', 'cookies', 'denuncias', 'golpes', 'comunidade', 'faq'];
    $('#vitrine').innerHTML = h.startsWith('artista-') ? viewArtistaPub(h.slice(8))
      : institutional.includes(h) ? institutionalPage(h)
      : ({ buscar: viewBuscar, como: () => `<div class="page">${howItWorks()}${siteFooter()}</div>` }[h] || viewInicio)();
    $('#links').innerHTML = VIT.map(([k, l]) => `<a href="#${k}" ${k === h ? 'aria-current="page"' : ''}>${l}</a>`).join('');
    bindVitrine(h); saveState(); return;
  }
  renderDesk();
  if (['acervo-pedidos', 'acervo-solicitacoes', 'acervo-moderacao'].includes(h)) {
    $('#chathead').innerHTML = chatHead(null);
    $('#chathead').style.setProperty('--c', '#8b929d');
    $('#transport').hidden = true;
    $('#attachBtn').hidden = true;
    $('#pane').innerHTML = marketplacePage(h);
    $('#scroll').scrollTop = 0;
    void loadMarketplaceData(h);
  } else if (h.startsWith('ag-')) {
    const prevAgent = CUR; CUR = 'maestro'; const a = agentBy(CUR); if (prevAgent !== CUR) $('#askInput').value = '';
    $('#chathead').innerHTML = chatHead(a); $('#chathead').style.setProperty('--c', a.color);
    $('#transport').hidden = false; $('#attachBtn').hidden = false;
    $('#askInput').placeholder = `Fale com o ${a.name}`; $('#hint').textContent = AI_MODE === 'real' ? 'O Maestro coordena todos os especialistas e usa o seu Acervo. Mensagens para outras pessoas só saem com a sua aprovação.' : 'Modo simulado: escolha uma área nos cartões ou tente “fechei um casamento dia 20 por 2.500”.';
    renderThread();
  } else {
    $('#chathead').innerHTML = chatHead(null); $('#chathead').style.setProperty('--c', '#8b929d'); $('#transport').hidden = true;
    $('#pane').innerHTML = viewAcervo(h.replace(/^acervo-?/, '') || 'relatorio'); $('#scroll').scrollTop = 0;
  }
  saveState();
}
function bindVitrine(h) {
  const ff = $('#filterFind'); if (ff) ff.onsubmit = e => { e.preventDefault(); Object.assign(S.q, { uf: $('#fUf').value, city: $('#fCity').value.trim(), style: $('#fStyle').value, type: '', event: '', max: '', sort: 'relevancia', ai: null }); if (location.hash !== '#buscar') location.hash = 'buscar'; else render(); };
  const af = $('#aiFind'); if (af) af.onsubmit = e => { e.preventDefault(); const v = $('#aiText').value.trim(); if (!v) return $('#aiText').focus(); af.querySelector('button').textContent = 'Lendo o pedido…'; af.querySelector('button').disabled = true; aiFind(v); };
  document.querySelectorAll<HTMLSelectElement>('[data-filter]').forEach(sel => sel.onchange = () => { const map = { fType: 'type', fEvent: 'event', fMax: 'max', fSort: 'sort' }; S.q[map[sel.id]] = sel.value; if (sel.id !== 'fSort' && S.q.ai) S.q.ai = { ...S.q.ai, order: null }; render(); });
  const cd = $('#chkDate'); if (cd) {
    const updateAvailability = () => {
      const dt = fromIso(cd.value), slug = h.slice(8), v = $('#verdict');
      if (!dt) { v.className = 'verdict'; v.textContent = ''; return; }
      if (dt < T0) { v.className = 'verdict late'; v.textContent = 'Escolha hoje ou uma data futura.'; return; }
      const artist = artistBy(slug);
      if (artist?.publicAccount) {
        v.className = 'verdict';
        v.textContent = 'A disponibilidade não é exibida em tempo real. Envie um pedido para confirmar a data com o artista.';
        return;
      }
      const busyD = slug === 'hugo-lins' ? hugoBusy(dt) : hue(slug + cd.value) % 5 === 0;
      v.className = `verdict ${busyD ? 'late' : 'ok'}`;
      v.textContent = busyD ? `${fdate(dt)} já está reservado. Você ainda pode enviar um pedido para confirmar alternativas.` : `${fdate(dt)} parece livre. Envie um pedido para confirmar com o artista.`;
    };
    cd.oninput = updateAvailability;
    cd.onchange = updateAvailability;
  }
}
window.addEventListener('hashchange', () => {
  if (isPanel(route()) && !authenticatedUser) void initializeAuthenticatedApp();
  else render();
  window.scrollTo(0, 0);
});
let toastTimer;
function toast(text) { const el = $('#toast'); el.textContent = text; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 4000); }
async function openAudioFile(f) { if (f.size > 80 * 1024 * 1024) return toast('Arquivo grande demais para o protótipo: o limite é 80 MB.'); try { const buf = await audioCtx().decodeAudioData(await f.arrayBuffer()); await loadAudio(buf, f.name.replace(/\.[^.]+$/, '')); } catch { toast('Não consegui ler esse áudio. Tente WAV, MP3 ou M4A.'); } }

/* ================= ações ================= */
const ACT = {
  'toggle-theme': () => setTheme(document.documentElement.dataset.theme !== 'dark'),
  sugg: (arg, el) => suggest(el.dataset.agent || 'maestro', arg, el.dataset.label), 'sugg-go': (arg, el, e) => { e.preventDefault(); location.hash = 'ag-maestro'; setTimeout(() => suggest(el.dataset.agent || 'maestro', arg, el.dataset.label), 30); },
  ask: arg => send(arg), stop: () => ctl?.abort(),
  'new-chat': () => { if (!route().startsWith('ag-')) { location.hash = 'ag-maestro'; return; } S.chats[CUR] = []; render(); toast('Conversa nova. A anterior continua no Acervo.'); },
  'open-desk': () => document.body.classList.add('desk-open'), 'close-desk': () => document.body.classList.remove('desk-open'),
  review: arg => review(arg),
  approve: arg => { const a = S.approvals.find(x => x.id === arg); S.approvals = S.approvals.filter(x => x.id !== arg); $('#sheet').close(); addLog(`Aprovado: ${esc(a?.title || 'mensagem')}`, null, a?.agent); if (a?.draft) saveMaterial('Mensagem', a.title, a.draft, a.agent); render(); toast('Aprovado e guardado no Acervo.'); },
  apply: arg => { const a = S.approvals.find(x => x.id === arg); if (!a) return; if (typeof a.apply !== 'function') { toast('Essa ação temporária não pode ser aplicada após recarregar. Gere-a novamente com o especialista.'); return; } a.apply(); S.approvals = S.approvals.filter(x => x.id !== arg); render(); toast('Aplicado.'); },
  save: arg => { for (const m of Object.values(S.chats).flat()) for (const p of m.pieces || []) if (p.key === arg) { saveMaterial('Texto', p.title, p.text); toast('Salvo no Acervo, em Materiais.'); return; } },
  undo: arg => { const l = S.log.find(x => x.id === arg); if (l?.undo) { l.undo(); l.undo = null; l.text = '<s>' + l.text + '</s> (desfeito)'; render(); toast('Desfeito.'); } },
  'close-sheet': () => $('#sheet').close(),
  'photo-cover': arg => {
    const index = Number(arg), photos = S.artist.photos || [];
    if (!Number.isInteger(index) || index < 0 || index >= photos.length) return toast('Essa foto não está mais disponível.');
    photos.unshift(...photos.splice(index, 1));
    render(); toast('Foto de capa atualizada no anúncio.');
  },
  'photo-remove': arg => {
    const index = Number(arg), photos = S.artist.photos || [];
    if (!Number.isInteger(index) || index < 0 || index >= photos.length) return toast('Essa foto não está mais disponível.');
    photos.splice(index, 1);
    render(); toast('Foto removida do anúncio.');
  },
  'spotify-profile-remove': () => {
    if (!S.artist.spotifyProfile) return toast('Não há perfil Spotify conectado.');
    S.artist.spotifyProfile = undefined;
    addLog('Perfil Spotify removido do anúncio', null, 'midia');
    render(); toast('Perfil Spotify removido do anúncio.');
  },
  'repertoire-audio-delete': async arg => {
    const track = S.repertoireTracks.find(item => item.id === arg);
    if (!track) return toast('Essa faixa não foi encontrada.');
    if (!window.confirm(`Remover “${track.title}” do anúncio?`)) return;
    try {
      await deleteAudioRecord(track.id);
      S.repertoireTracks = S.repertoireTracks.filter(item => item.id !== track.id);
      revokeAudioUrl(track.id);
      addLog(`Áudio removido do anúncio: ${esc(track.title)}`, null, 'midia');
      render();
      toast('Faixa removida do anúncio.');
    } catch (error) {
      console.error('Não foi possível remover o áudio do anúncio.', error);
      toast(error instanceof Error ? error.message : 'Não foi possível remover essa faixa.');
    }
  },
  copy: async arg => { const el = document.getElementById(arg); if (!el) return; const text = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : el.textContent || ''; try { await navigator.clipboard.writeText(text); toast('Copiado.'); } catch { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Texto selecionado. Use Ctrl+C para copiar.'); } },
  stage: arg => { const [id, st] = arg.split(':'); const s = showById(id), before = { ...s }; s.stage = st; delete s.waiting; if (st === 'confirmed' && !S.setlists[id]) S.setlists[id] = autoSet(s); addLog(`${esc(s.title)} passou para ${STAGES.find(x => x[0] === st)[1].toLowerCase()}`, () => Object.assign(s, before), 'empresario'); render(); toast(st === 'confirmed' ? 'Confirmado. Financeiro, Palco e Mídia já foram avisados.' : 'Situação atualizada.'); },
  'show-tab': arg => { const [id, t] = arg.split(':'); S.showTab[id] = t; render(); },
  'edit-contact': arg => {
    const contact = S.contacts.find(item => item.id === arg);
    if (!contact) return toast('Esse contato não foi encontrado.');
    openSheet(`<div class="row between"><h2 id="sheetTitle">Editar contato</h2><button class="btn text" data-act="close-sheet">Fechar</button></div>${contactForm(contact)}`);
  },
  'delete-contact': arg => {
    const contact = S.contacts.find(item => item.id === arg);
    if (!contact) return toast('Esse contato não foi encontrado.');
    if (!window.confirm(`Excluir o contato “${contact.name}”?`)) return;
    S.contacts = S.contacts.filter(item => item.id !== arg);
    addLog(`Contato removido: ${esc(contact.name)}`, () => S.contacts.unshift(contact), 'empresario');
    render(); toast('Contato excluído.');
  },
  'edit-material': arg => {
    const material = S.materials.find(item => item.id === arg);
    if (!material) return toast('Esse material não foi encontrado.');
    openSheet(`<div class="row between"><h2 id="sheetTitle">Editar material</h2><button class="btn text" data-act="close-sheet">Fechar</button></div>${materialForm(material)}`);
  },
  'delete-material': arg => {
    const material = S.materials.find(item => item.id === arg);
    if (!material) return toast('Esse material não foi encontrado.');
    if (!window.confirm(`Excluir “${material.title}” do Acervo?`)) return;
    S.materials = S.materials.filter(item => item.id !== arg);
    addLog(`Material removido: ${esc(material.title)}`, () => S.materials.unshift(material), 'maestro');
    render(); toast('Material excluído do Acervo.');
  },
  'sympla-events': arg => { void loadSymplaEvents(arg); },
  'sympla-sales': arg => { void loadSymplaSales(arg); },
  'sympla-event': (arg, el) => {
    if (!(el instanceof HTMLSelectElement)) return;
    const show = showById(arg), event = symplaEvents.find(item => item.id === el.value);
    if (!show) return;
    if (!event) { delete show.symplaEventId; delete show.symplaEventName; delete symplaSales[arg]; }
    else { show.symplaEventId = event.id; show.symplaEventName = event.name; delete symplaSales[arg]; }
    symplaMessages[arg] = '';
    render();
  },
  'calendar-nav': arg => { const offset = Number(arg); if (!Number.isInteger(offset) || ![-1, 1].includes(offset)) return; S.calendarMonth = new Date(S.calendarMonth.getFullYear(), S.calendarMonth.getMonth() + offset, 1); render(); },
  'mk-setlist': arg => { S.setlists[arg] = autoSet(showById(arg)); addLog(`Setlist do ${esc(showById(arg).title)} montado`, null, 'palco'); render(); },
  promo: arg => { const [id, i] = arg.split(':'); const p = promoPlan(showById(id))[+i]; openSheet(`<div class="row between"><h2 id="sheetTitle">${p.what}</h2><button class="btn text" data-act="close-sheet">Fechar</button></div><p class="muted">${p.how}.</p><div class="field"><label for="draftEdit">Legenda</label><textarea id="draftEdit" class="draft">${esc(p.text)}</textarea></div><div class="row"><button class="btn primary" data-act="copy" data-arg="draftEdit">Copiar a legenda</button></div>`); },
  paid: arg => { toolPaid({ show_id: arg }); render(); toast('Recebido. A folga foi atualizada.'); },
  task: (arg, el) => { el.checked ? S.tasks.add(+arg) : S.tasks.delete(+arg); render(); }, check: (arg, el) => { el.checked ? S.checks.add(+arg) : S.checks.delete(+arg); render(); },
  event: arg => { S.eventType = arg; render(); },
  listing: () => { void toggleArtistListing(); },
  auto: () => { S.auto.registros = !S.auto.registros; render(); toast(S.auto.registros ? 'O time registra sozinho o que você contar.' : 'O time vai preparar e esperar você aplicar.'); },
  forget: arg => { const f = S.memory[+arg]; S.memory.splice(+arg, 1); addLog(`Memória apagada: ${esc(f.f)}`, () => S.memory.splice(+arg, 0, f), 'maestro'); render(); },
  import: () => $('#fileImport').click(),
  'backup-export': () => exportBackup(),
  'backup-import': () => $('#fileBackup').click(),
  finder: arg => { S.finder = arg; render(); setTimeout(() => $(arg === 'ia' ? '#aiText' : '#fCity')?.focus(), 30); },
  'style-go': arg => { Object.assign(S.q, { style: arg, ai: null }); location.hash = 'buscar'; },
  'clear-filters': () => { S.q = { uf: '', city: '', style: '', type: '', max: '', event: '', sort: 'relevancia', text: '', ai: null }; render(); }, 'clear-ai': () => { S.q.ai = null; render(); },
  quote: arg => quoteSheet(arg),
  'contact-request': arg => { void openContactRequest(arg); },
  'report-profile': arg => openReportProfile(arg),
  'contact-request-status': arg => { void changeContactRequestStatus(arg); },
  'moderation-status': arg => { void changeModerationStatus(arg); },
  'publish-contact-document': () => { void publishContactDocument(); },
  'marketplace-refresh': () => { void loadMarketplaceData(route(), true); },
  play: () => { if (ST.playing) stopPlay(); else play(); refreshStudio(); },
  ab: arg => { const was = !!ST.playing; stopPlay(); ST.ab = arg; if (was) play(); refreshStudio(); },
  match: (_, el) => { ST.match = el.checked; if (ST.playing) { stopPlay(); play(); } },
  seek: (_, el, e) => { const buf = ST.ab === 'B' && ST.master ? ST.master : ST.orig; if (!buf) return; const r = el.getBoundingClientRect(), was = !!ST.playing; stopPlay(); ST.offset = (e.clientX - r.left) / r.width * buf.duration; if (was) play(); drawWave(); },
  preset: arg => { ST.preset = arg; refreshStudio(); }, master: () => masterIt().catch(error => { console.error('Não foi possível finalizar o áudio.', error); ST.busy = ''; refreshStudio(); toast('Não consegui finalizar esse áudio. Tente novamente.'); }),
  export: async () => { if (!DL) return toast('O download não está disponível nesta visualização.'); const base = ST.name.replace(/[^\w\- ]+/g, '').trim() || 'faixa'; try { await DL.save({ filename: `${base} finalizada.zip`, data: zipStore(`${base} finalizada.wav`, wavBlob(ST.master)) }); toast('Arquivo salvo.'); } catch (e) { if (e.code !== 'declined') toast('Não foi possível salvar o arquivo.'); } },
  metro: () => metroToggle(), bpm: arg => { ST.metro.bpm = Math.max(40, Math.min(220, ST.metro.bpm + +arg)); refreshStudio(); }, beats: arg => { ST.metro.beats = +arg; refreshStudio(); },
  tap: () => { const m = ST.metro, t = performance.now(); m.taps = m.taps.filter(x => t - x < 3000); m.taps.push(t); if (m.taps.length > 1) m.bpm = Math.round(60000 / ((m.taps.at(-1) - m.taps[0]) / (m.taps.length - 1))); refreshStudio(); },
  shift: arg => { ST.shift = (ST.shift + +arg + 12) % 12; refreshStudio(); }, tshift: arg => { ST.tshift = Math.max(-11, Math.min(11, ST.tshift + +arg)); refreshStudio(); },
};
document.addEventListener('click', e => { if (!(e.target instanceof Element)) return; const el = e.target.closest<HTMLElement>('[data-act]'); if (!el || el.tagName === 'INPUT' || el.tagName === 'SELECT') return; const fn = ACT[el.dataset.act]; if (fn) fn(el.dataset.arg, el, e); });
document.addEventListener('change', e => { if (!(e.target instanceof Element)) return; const el = e.target.closest<HTMLInputElement | HTMLSelectElement>('input[data-act], select[data-act]'); if (!el) return; if (el.dataset.act === 'amount' && el instanceof HTMLInputElement) { ST.amount = +el.value; refreshStudio(); } else ACT[el.dataset.act]?.(el.dataset.arg, el, e); });
document.addEventListener('submit', e => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;
  if (form.dataset.form === 'expense') { e.preventDefault(); submitExpense(form); }
  if (form.dataset.form === 'ticket-sale') { e.preventDefault(); submitTicketSale(form); }
  if (form.dataset.form === 'artist-profile') { e.preventDefault(); submitArtistProfile(form); }
  if (form.dataset.form === 'spotify-profile') { e.preventDefault(); void submitSpotifyArtist(form); }
  if (form.dataset.form === 'repertoire-audio') { e.preventDefault(); void submitRepertoireAudio(form); }
  if (form.dataset.form === 'contact') { e.preventDefault(); submitContact(form); }
  if (form.dataset.form === 'material') { e.preventDefault(); submitMaterial(form); }
});
$('#sheet').addEventListener('click', e => { if (e.target === $('#sheet')) $('#sheet').close(); });
$('#askForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#askInput').value; $('#askInput').value = ''; send(v); });
$('#askInput').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#askForm').requestSubmit(); } });
$('#attachBtn').addEventListener('click', () => $('#fileAudio').click());
document.addEventListener('keydown', e => { if (e.key === 'Escape') ACT['close-desk'](); });
$('#fileImport').addEventListener('change', async e => { const input = e.currentTarget as HTMLInputElement, f = input.files?.[0]; if (!f) return; try { const data = JSON.parse(await f.text()), n = k => Array.isArray(data[k]) ? data[k].length : 0; if (n('shows') || n('songs')) { addLog(`Importados do app: ${n('shows')} shows e ${n('songs')} músicas (simulação)`, null, 'maestro'); toast(`Lidos ${n('shows')} shows e ${n('songs')} músicas do app.`); render(); } else toast('Esse arquivo não parece ser do app Show na Mão.'); } catch (error) { console.error('Falha ao ler o arquivo exportado do app Show na Mão.', error); toast('Não consegui ler esse arquivo. Confira o JSON e tente novamente.'); } finally { input.value = ''; } });
$('#fileBackup').addEventListener('change', async e => {
  const input = e.currentTarget as HTMLInputElement, file = input.files?.[0];
  if (!file) return;
  try {
    if (file.size > 40 * 1024 * 1024) throw new Error('O backup ultrapassa o limite de 40 MB.');
    const state = parseBackup(await file.text());
    if (!window.confirm('Restaurar este backup substituirá os dados atuais do app. Deseja continuar?')) return;
    const media = state.repertoireMedia as StoredTrackAudio[];
    if (media.length || S.repertoireTracks.length) await writeAudioRecords(media, true);
    revokeAllAudioUrls();
    applyState(state);
    if (media.length) await hydrateRepertoireAudio();
    else render();
    toast('Backup restaurado e salvo na sua conta.');
  } catch (error) {
    console.error('Falha ao restaurar backup.', error);
    toast(error instanceof Error ? error.message : 'Não foi possível restaurar esse backup.');
  } finally {
    input.value = '';
  }
});
$('#fileAudio').addEventListener('change', e => { const input = e.currentTarget as HTMLInputElement, file = input.files?.[0]; input.value = ''; if (file) { if (route() !== 'ag-maestro') location.hash = 'ag-maestro'; openAudioFile(file); } });
function setupDictation(dc) {
  const btn = $('#micBtn'); btn.hidden = false; let base = '';
  dc.onPartial(({ text }) => { $('#askInput').value = (base + ' ' + text).trim(); });
  dc.onFinal(({ text }) => { base = (base + text).trim(); $('#askInput').value = base; });
  dc.onState(({ state, reason }) => { btn.classList.toggle('on', state === 'listening' || state === 'starting'); btn.setAttribute('aria-label', state === 'idle' ? 'Falar em vez de digitar' : 'Parar de ouvir'); if (state === 'idle' && ['not_granted', 'unavailable'].includes(reason)) btn.hidden = true; });
  btn.addEventListener('click', () => { if (dc.active()) { dc.stop().then(() => { if ($('#askInput').value.trim()) $('#askForm').requestSubmit(); }); } else { base = $('#askInput').value; dc.start().catch(err => { if (['not_granted', 'unavailable'].includes(err.code)) btn.hidden = true; }); } });
}

let authMode: 'login' | 'register' = 'login';
let authInitialization = 0;
let pendingContactSlug = '';
let pendingReportSlug = '';
let availableAuthProviders = { google: false, microsoft: false };
function setAuthError(message: string): void {
  const error = $('#authError') as HTMLElement;
  error.textContent = message;
  error.hidden = !message;
}

function showAuthGate(mode: 'login' | 'register' = 'login'): void {
  authMode = mode;
  $('#authGate').hidden = false;
  $('#accountBar').hidden = true;
  $('#authNameField').hidden = mode !== 'register';
  $('#authRoleField').hidden = mode !== 'register';
  ($('#authName') as HTMLInputElement).required = mode === 'register';
  $('#authTitle').textContent = mode === 'register' ? 'Crie sua conta' : 'Acesse sua conta';
  $('#authSubmit').textContent = mode === 'register' ? 'Criar conta' : 'Entrar';
  $('#authPassword').autocomplete = mode === 'register' ? 'new-password' : 'current-password';
  $('#authModeSwitch').textContent = mode === 'register' ? 'Já tem uma conta? Entrar' : 'Ainda não tem uma conta? Criar conta';
  const showOAuth = mode === 'login' && (availableAuthProviders.google || availableAuthProviders.microsoft);
  $('.auth-separator').hidden = !showOAuth;
  $('.auth-providers').hidden = !showOAuth;
  if (mode === 'login') {
    $('#googleLogin').hidden = !availableAuthProviders.google;
    $('#microsoftLogin').hidden = !availableAuthProviders.microsoft;
  }
  setAuthError('');
}

async function responseJson(response: Response): Promise<any> {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Não foi possível concluir a solicitação.');
  return result;
}

async function initializeProviders(): Promise<void> {
  const response = await fetch('/api/auth/providers', { credentials: 'same-origin', cache: 'no-store' });
  const providers = await responseJson(response);
  availableAuthProviders = { google: providers.google === true, microsoft: providers.microsoft === true };
  const showOAuth = authMode === 'login' && (availableAuthProviders.google || availableAuthProviders.microsoft);
  $('#googleLogin').hidden = !availableAuthProviders.google;
  $('#microsoftLogin').hidden = !availableAuthProviders.microsoft;
  $('.auth-separator').hidden = !showOAuth;
  $('.auth-providers').hidden = !showOAuth;
}

async function initializeAuthenticatedApp(): Promise<void> {
  const attempt = ++authInitialization;
  const needsLogin = isPanel(route());
  if (needsLogin) showAuthGate('login');
  else $('#authGate').hidden = true;
  const oauthError = new URLSearchParams(location.search).get('auth_error');
  if (oauthError) {
    const messages: Record<string, string> = {
      oauth_state: 'Não foi possível validar o início do login. Tente novamente.',
      oauth_expired: 'A solicitação de login expirou. Tente novamente.',
      oauth_failed: 'O login pelo provedor não foi concluído.',
      account_exists: 'Já existe uma conta com esse e-mail. Entre usando o método vinculado a ela.',
    };
    setAuthError(messages[oauthError] || 'O login não foi concluído. Tente novamente.');
    history.replaceState(null, '', `${location.pathname}${location.hash}`);
  }
  try {
    await initializeProviders();
    if (attempt !== authInitialization) return;
    const response = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
    if (attempt !== authInitialization) return;
    if (response.status === 401) {
      authenticatedUser = null;
      remoteStateReady = false;
      $('#accountBar').hidden = true;
      if (needsLogin) showAuthGate('login');
      else render();
      return;
    }
    const data = await responseJson(response);
    if (attempt !== authInitialization) return;
    authenticatedUser = data.user as AuthUser;
    let accountState = data.state;
    let importedLegacy = false;
    remoteStateVersion = Number.isInteger(data.stateVersion) && data.stateVersion > 0 ? data.stateVersion : 1;
    remoteStateConflict = false;
    remoteSaveFailure = '';
    if (!accountState || typeof accountState !== 'object' || Object.keys(accountState).length === 0) {
      if (authenticatedUser.role === 'contractor') {
        accountState = blankAccountState(authenticatedUser.displayName);
      } else {
        let legacy: string | null = null;
        try {
          legacy = localStorage.getItem(STORAGE_KEY);
        } catch (error) {
          console.error('Não foi possível verificar os dados antigos deste navegador.', error);
        }
        if (legacy && window.confirm('Há dados antigos salvos neste navegador. Deseja importá-los para esta conta? Eles podem pertencer a outro perfil; confirme somente se reconhecer esses dados.')) {
          accountState = parseBackup(legacy, false);
          importedLegacy = true;
        } else {
          accountState = blankAccountState(authenticatedUser.displayName);
        }
      }
    } else {
      accountState = parseBackup(JSON.stringify({ format: 'show-na-mao-plus', version: 1, state: accountState }), false);
    }
    if (importedLegacy && accountState.repertoireTracks.length) {
      const oldRecords = await readLegacyAudioRecords();
      const availableIds = new Set(oldRecords.map(record => record.id));
      const legacyTracks = oldRecords.filter(record => accountState.repertoireTracks.some((track: RepertoireTrack) => track.id === record.id));
      if (legacyTracks.length) await writeAudioRecords(legacyTracks);
      if (accountState.repertoireTracks.some((track: RepertoireTrack) => !availableIds.has(track.id))) {
        toast('Alguns áudios antigos não foram encontrados neste navegador. Reenvie-os após entrar.');
      }
    }
    if (attempt !== authInitialization) return;
    applyState(accountState);
    remoteStateReady = true;
    $('#authGate').hidden = true;
    $('#accountBar').hidden = false;
    $('#accountIdentity').textContent = authenticatedUser.displayName || authenticatedUser.email || 'Conta';
    const accountAreaLink = $('#accountAreaLink') as HTMLAnchorElement;
    accountAreaLink.href = authenticatedUser.role === 'admin' ? '#acervo-moderacao'
      : authenticatedUser.role === 'contractor' ? '#acervo-pedidos' : '#acervo-solicitacoes';
    accountAreaLink.textContent = authenticatedUser.role === 'admin' ? 'Moderação'
      : authenticatedUser.role === 'contractor' ? 'Meus pedidos' : 'Solicitações';
    render();
    if (pendingContactSlug && authenticatedUser.role === 'contractor') {
      const slug = pendingContactSlug;
      pendingContactSlug = '';
      window.setTimeout(() => { void openContactRequest(slug); }, 0);
    } else if (pendingContactSlug && authenticatedUser.role !== 'contractor') {
      pendingContactSlug = '';
      toast('Para pedir contato, crie ou acesse uma conta de contratante.');
    }
    if (pendingReportSlug) {
      const slug = pendingReportSlug;
      pendingReportSlug = '';
      window.setTimeout(() => { void openReportProfile(slug); }, 0);
    }
    if (authenticatedUser.role !== 'contractor') {
      void hydrateRepertoireAudio().catch(error => {
        console.error('Não foi possível carregar os áudios da conta.', error);
        if (S.repertoireTracks.length) toast(error instanceof Error ? error.message : 'Os áudios do repertório não puderam ser carregados.');
      });
      void connectAssistantServices();
    }
  } catch (error) {
    if (attempt !== authInitialization) return;
    console.error('Não foi possível carregar a conta.', error);
    authenticatedUser = null;
    remoteStateReady = false;
    $('#accountBar').hidden = true;
    if (needsLogin) {
      showAuthGate('login');
      setAuthError(error instanceof Error ? error.message : 'Não foi possível conectar à sua conta.');
    } else {
      $('#authGate').hidden = true;
      render();
    }
  }
}

$('#authModeSwitch').addEventListener('click', () => showAuthGate(authMode === 'login' ? 'register' : 'login'));
$('#authForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const submit = $('#authSubmit') as HTMLButtonElement;
  const formData = new FormData(form);
  const payload = {
    email: String(formData.get('email') || ''),
    password: String(formData.get('password') || ''),
    ...(authMode === 'register' ? {
      name: String(formData.get('name') || ''),
      role: String(formData.get('role') || 'musician'),
    } : {}),
  };
  submit.disabled = true;
  submit.textContent = authMode === 'register' ? 'Criando conta…' : 'Entrando…';
  setAuthError('');
  try {
    const response = await fetch(`/api/auth/${authMode}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    await responseJson(response);
    await initializeAuthenticatedApp();
    if (!authenticatedUser) throw new Error('A conta foi autenticada, mas não foi possível carregar seus dados.');
    form.reset();
  } catch (error) {
    setAuthError(error instanceof Error ? error.message : 'Não foi possível autenticar.');
  } finally {
    submit.disabled = false;
    submit.textContent = authMode === 'register' ? 'Criar conta' : 'Entrar';
  }
});

$('#logoutButton').addEventListener('click', async () => {
  const button = $('#logoutButton') as HTMLButtonElement;
  button.disabled = true;
  try {
    try {
      await flushRemoteState();
    } catch (error) {
      if (!window.confirm(`${error instanceof Error ? error.message : 'Há dados que não foram salvos.'}\n\nDeseja sair mesmo assim? As alterações não sincronizadas serão descartadas.`)) throw error;
    }
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    await responseJson(response);
    authInitialization++;
    remoteStateReady = false;
    authenticatedUser = null;
    revokeAllAudioUrls();
    if (audioDbPromise) void audioDbPromise.then(db => db.close()).catch(() => undefined);
    audioDbPromise = null;
    audioDbName = '';
    applyState(blankAccountState(''));
    $('#vitrine').innerHTML = '<div class="page"><section class="section narrow"><h1>Show na Mão Plus</h1><p class="lede">Entre para acessar seu espaço profissional.</p></section></div>';
    $('#pane').innerHTML = '';
    $('#chathead').innerHTML = '';
    showAuthGate('login');
    $('#authEmail').value = '';
    $('#authPassword').value = '';
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Não foi possível sair da conta.');
  } finally {
    button.disabled = false;
  }
});

async function connectAssistantServices(): Promise<void> {
  const runtime = window.claude;
  if (!runtime?.use) {
    AI_MODE = 'sim';
    if (isPanel(route())) render();
    return;
  }
  try {
    SAMPLE = await runtime.use('sample');
    const limits = SAMPLE ? await SAMPLE.limits() : null;
    AI_MODE = limits?.tools ? 'real' : 'sim';
  } catch (error) {
    SAMPLE = null;
    AI_MODE = 'sim';
    console.error('Não foi possível iniciar a integração de IA.', error);
    toast('A IA não está disponível nesta sessão. O app seguirá em modo simulado.');
  }
  if (isPanel(route())) render();
  try {
    const dictation = await runtime.use('dictation');
    if (dictation) setupDictation(dictation);
  } catch (error) {
    console.error('O ditado por voz não está disponível.', error);
    toast('O ditado por voz está indisponível nesta sessão.');
  }
  try {
    DL = await runtime.use('downloads');
  } catch (error) {
    console.error('O serviço de download não está disponível.', error);
  }
}

/* ================= início ================= */
restoreTheme();
void initializeAuthenticatedApp();
void loadPublishedArtists();

async function exportBackup(): Promise<void> {
  try {
    const records = S.repertoireTracks.length ? await readAudioRecords() : [];
    const available = new Map(records.map(record => [record.id, record.blob]));
    const repertoireAudio = await Promise.all(S.repertoireTracks.map(async track => {
      const blob = available.get(track.id);
      if (!blob) throw new Error(`O áudio “${track.title}” não foi encontrado. Reenvie a faixa antes de exportar o backup.`);
      return { id: track.id, data: await blobToDataUrl(blob) };
    }));
    const backup = { format: 'show-na-mao-plus', version: 1, exportedAt: new Date().toISOString(), state: encodeState(S), repertoireAudio };
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `show-na-mao-plus-backup-${iso(T0)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Backup baixado.');
  } catch (error) {
    console.error('Não foi possível exportar o backup.', error);
    toast('Não foi possível baixar o backup. Tente novamente neste navegador.');
  }
}

export {};