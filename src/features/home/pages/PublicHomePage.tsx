import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  CreditCard,
  ExternalLink,
  LoaderCircle,
  Newspaper,
  QrCode,
  RefreshCw,
  Sparkles,
  TentTree,
  UserPlus,
  Users,
  Waves,
  Mountain,
} from 'lucide-react';
import { useUIStore } from '../../../stores/uiStore';
import { useAuthStore } from '../../../stores/authStore';
import { contentApi, ContentItem } from '../../../services/api/content.api';

const WI = {
  blue: '#169CD8',
  green: '#63B32E',
  purple: '#6F3BC5',
  orange: '#F7941D',
  pink: '#EC2F78',
  navy: '#0B2F5B',
};

const shortcuts = [
  { label: 'Daftar', sub: 'Anggota baru', icon: UserPlus, action: 'registration', color: WI.orange },
  { label: 'Masuk', sub: 'Dashboard', icon: CreditCard, action: 'LOGIN', color: WI.blue },
  { label: 'SKK', sub: 'Belajar', icon: BookOpen, action: 'skk-learning', color: WI.purple },
  { label: 'Jelajah', sub: 'Destinasi', icon: Compass, action: 'tourism', color: WI.green },
  { label: 'Verifikasi', sub: 'Cek KTA', icon: QrCode, action: 'kta-verification', color: WI.pink },
];

const experiences = [
  {
    number: '01',
    eyebrow: 'JELAJAH',
    title: 'Mengenal pesona Nusantara',
    description: 'Temukan kekayaan alam, budaya, dan destinasi wisata Indonesia melalui pengalaman belajar di lapangan.',
    image: 'https://images.unsplash.com/photo-1516690561799-46d8f74f9abf?auto=format&fit=crop&w=1000&q=85',
    icon: Compass,
    action: 'tourism',
  },
  {
    number: '02',
    eyebrow: 'BELAJAR',
    title: 'Tumbuh dengan keterampilan',
    description: 'Kembangkan pengetahuan kepariwisataan melalui Krida dan Syarat Kecakapan Khusus (SKK).',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1000&q=85',
    icon: BookOpen,
    action: 'skk-learning',
  },
  {
    number: '03',
    eyebrow: 'BERKARYA',
    title: 'Aktif, kreatif, dan berdampak',
    description: 'Bangun persahabatan, lakukan aksi nyata, dan bagikan karya untuk memberi manfaat bagi sekitar.',
    image: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1000&q=85',
    icon: Users,
    action: 'content',
  },
];

const isApproved = (item: ContentItem) =>
  String(item.status || '').trim().toUpperCase() === 'APPROVED';

const validHttpUrl = (value?: string) => {
  const url = String(value || '').trim();
  return /^https?:\/\//i.test(url) ? url : '';
};

const platformLabel = (value?: string) => {
  const url = validHttpUrl(value);
  if (!url) return 'Warta SAKA';
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'instagram.com' || host.endsWith('.instagram.com')) return 'Instagram';
    if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) return 'TikTok';
    if (host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be') return 'YouTube';
    return host;
  } catch {
    return 'Warta SAKA';
  }
};

const dateLabel = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
};

const reveal = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } },
};

const ContentThumbnail: React.FC<{ src?: string; title: string }> = ({ src, title }) => {
  const [failed, setFailed] = useState(false);
  const image = validHttpUrl(src);
  if (!image || failed) {
    return <div className="grid h-full min-h-[190px] place-items-center bg-slate-50 text-slate-300"><Newspaper className="h-10 w-10" aria-hidden="true" /></div>;
  }
  return <img src={image} alt={title ? `Thumbnail ${title}` : 'Thumbnail Warta SAKA'} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-full min-h-[190px] w-full object-cover" />;
};

export const PublicHomePage: React.FC = () => {
  const { setActiveView, setLoginModalOpen } = useUIStore();
  const { isAuthenticated, currentUser } = useAuthStore();
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reduceMotion = useReducedMotion();

  const loadPublicContent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await contentApi.list();
      const rows = Array.isArray(response?.data) ? response.data : [];
      setContents(rows.filter(isApproved).sort((a, b) => {
        const aTime = new Date(String(a.approved_at || a.created_at || 0)).getTime();
        const bTime = new Date(String(b.approved_at || b.created_at || 0)).getTime();
        return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
      }));
    } catch {
      setContents([]);
      setError('Warta SAKA belum dapat dimuat dari server. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadPublicContent(); }, [loadPublicContent]);

  const dashboard = () => {
    if (!isAuthenticated) return setLoginModalOpen(true);
    const role = String(currentUser?.role || '');
    setActiveView(role.includes('ADMIN') ? 'admin-portal' : 'membership');
  };
  const go = (action: string) => (action === 'LOGIN' ? dashboard() : setActiveView(action));
  const initial = reduceMotion ? {} : { opacity: 0, y: 22 };
  const enter = reduceMotion ? {} : { opacity: 1, y: 0 };

  return (
    <div className="overflow-hidden bg-white text-slate-900">
      {/* CINEMATIC HERO */}
      <section className="relative isolate flex min-h-[610px] items-center overflow-hidden bg-[#071D36] sm:min-h-[680px] lg:min-h-[740px]">
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-cover bg-[center_42%]"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=2200&q=90')" }}
          initial={reduceMotion ? false : { scale: 1.12 }}
          animate={reduceMotion ? undefined : { scale: 1.02 }}
          transition={{ duration: 12, ease: 'easeOut' }}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#061A31]/95 via-[#082A49]/75 to-[#082A49]/20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#061A31]/85 via-transparent to-[#061A31]/25" />
        <div className="absolute -right-24 top-24 -z-10 h-72 w-72 rounded-full border border-white/15 sm:h-[440px] sm:w-[440px]" />
        <div className="absolute -right-12 top-36 -z-10 h-52 w-52 rounded-full border border-white/10 sm:h-[340px] sm:w-[340px]" />

        <div className="mx-auto w-full max-w-[1440px] px-5 pb-24 pt-20 sm:px-8 sm:pb-28 sm:pt-24 lg:px-14">
          <motion.div initial={initial} animate={enter} transition={{ duration: 0.8, ease: 'easeOut' }} className="max-w-3xl text-white">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[.22em] text-white/90 backdrop-blur-md sm:text-xs">
              <Sparkles className="h-4 w-4 text-amber-300" /> Jelajah • Belajar • Berkarya
            </div>
            <h1 className="mt-7 max-w-3xl text-[42px] font-black leading-[1.02] tracking-[-.045em] sm:text-6xl lg:text-[76px]">
              Petualangan hebat,
              <span className="mt-1 block text-[#FFD36A]">dimulai bersama.</span>
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-7 text-blue-50/90 sm:text-lg sm:leading-8">
              Ruang tumbuh generasi muda untuk mengenal pariwisata Indonesia, mengasah keterampilan, dan menghadirkan aksi nyata bagi masyarakat.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => setActiveView('registration')} className="group inline-flex items-center gap-3 rounded-full bg-[#F7941D] px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_12px_35px_rgba(247,148,29,.28)] transition hover:-translate-y-1 hover:bg-[#ff9f2d]">
                Bergabung sekarang <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button onClick={() => setActiveView('tourism')} className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20">
                <Compass className="h-4 w-4" /> Jelajahi SAKA
              </button>
            </div>
          </motion.div>
          <motion.div initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 1 }} className="mt-16 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[.2em] text-white/65 sm:mt-20">
            <span className="h-px w-10 bg-[#FFD36A]" /> Wadah belajar dan beraksi untuk Indonesia
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* QUICK ACCESS */}
      <section className="relative z-10 mx-auto -mt-10 max-w-[1180px] px-3 sm:-mt-14 sm:px-6">
        <motion.div initial={initial} whileInView={enter} viewport={{ once: true, amount: 0.25 }} transition={{ staggerChildren: 0.08 }} className="grid grid-cols-5 gap-1.5 rounded-[25px] border border-slate-200/80 bg-white p-2.5 shadow-[0_22px_60px_rgba(11,47,91,.13)] sm:gap-3 sm:rounded-[30px] sm:p-4">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <motion.button key={item.label} variants={reduceMotion ? undefined : reveal} onClick={() => go(item.action)} className="group flex min-w-0 flex-col items-center gap-2 rounded-2xl px-1 py-3 text-center transition hover:bg-slate-50 sm:gap-3 sm:py-4">
                <span className="grid h-11 w-11 place-items-center rounded-2xl text-white shadow-lg transition duration-300 group-hover:-translate-y-1 group-hover:scale-105 sm:h-14 sm:w-14" style={{ backgroundColor: item.color }}><Icon className="h-5 w-5 sm:h-6 sm:w-6" /></span>
                <span className="text-[10px] font-black text-[#0B2F5B] sm:text-sm">{item.label}</span>
                <span className="hidden text-[11px] text-slate-400 sm:block">{item.sub}</span>
              </motion.button>
            );
          })}
        </motion.div>
      </section>

      {/* INTRO */}
      <section className="mx-auto grid max-w-[1200px] gap-8 px-5 pb-8 pt-20 sm:px-8 sm:pb-12 sm:pt-28 lg:grid-cols-[.8fr_1.2fr] lg:items-end">
        <motion.div variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }}>
          <p className="text-[10px] font-black uppercase tracking-[.24em] text-[#169CD8]">Tentang SAKA Pariwisata</p>
          <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-[#0B2F5B] sm:text-4xl">Bukan sekadar kegiatan. Ini tentang pengalaman dan kontribusi.</h2>
        </motion.div>
        <motion.p variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }} className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">
          SAKA Pariwisata menjadi ruang bagi generasi muda untuk mengenal potensi pariwisata, membangun karakter, serta mengembangkan kecakapan melalui kegiatan yang menyenangkan dan bermanfaat.
        </motion.p>
      </section>

      {/* THREE PILLARS */}
      <section className="mx-auto max-w-[1200px] px-5 pb-20 sm:px-8 sm:pb-28">
        <div className="grid gap-5 md:grid-cols-3">
          {experiences.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.article key={item.number} initial={reduceMotion ? false : { opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.18 }} transition={{ duration: 0.65, delay: index * 0.12 }} className="group relative min-h-[420px] overflow-hidden rounded-[26px] bg-[#0B2F5B] shadow-[0_16px_40px_rgba(11,47,91,.12)]">
                <img src={item.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#061A31]/95 via-[#061A31]/35 to-transparent" />
                <div className="absolute left-6 top-6 flex items-center gap-2 text-xs font-black tracking-[.18em] text-white/80"><span>{item.number}</span><span className="h-px w-7 bg-[#FFD36A]" /><span>{item.eyebrow}</span></div>
                <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-7">
                  <span className="mb-4 grid h-11 w-11 place-items-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-md"><Icon className="h-5 w-5 text-[#FFD36A]" /></span>
                  <h3 className="text-2xl font-black leading-tight">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-white/75">{item.description}</p>
                  <button onClick={() => setActiveView(item.action)} className="mt-5 inline-flex items-center gap-2 text-xs font-extrabold text-[#FFD36A] transition group-hover:gap-3">Pelajari lebih lanjut <ArrowRight className="h-4 w-4" /></button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* FIELD ACTIVITY FEATURE */}
      <section className="relative overflow-hidden bg-[#F4F8FB] py-16 sm:py-24">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1.05fr_.95fr]">
          <motion.div initial="hidden" whileInView="visible" variants={reveal} viewport={{ once: true, amount: 0.2 }} className="relative overflow-hidden rounded-[28px] shadow-xl">
            <img src="https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1400&q=85" alt="Kegiatan berkemah di alam terbuka" loading="lazy" className="h-[300px] w-full object-cover sm:h-[430px]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#061A31]/55 to-transparent" />
            <div className="absolute bottom-6 left-6 flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-bold text-white backdrop-blur-md"><TentTree className="h-4 w-4 text-[#FFD36A]" /> Belajar langsung dari pengalaman</div>
          </motion.div>
          <motion.div initial="hidden" whileInView="visible" variants={reveal} viewport={{ once: true, amount: 0.2 }}>
            <p className="text-[10px] font-black uppercase tracking-[.24em] text-[#169CD8]">Pengalaman yang membentuk</p>
            <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-[#0B2F5B] sm:text-4xl">Temukan hal baru. Bangun kepedulian. Ciptakan perubahan.</h2>
            <p className="mt-5 text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">Dari mengenal alam dan budaya, belajar menjadi pemandu yang bertanggung jawab, hingga berkolaborasi dalam kegiatan sosial. Setiap pengalaman adalah kesempatan untuk tumbuh.</p>
            <div className="mt-7 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4"><Mountain className="h-5 w-5 text-[#63B32E]" /><p className="mt-3 text-sm font-extrabold text-[#0B2F5B]">Cinta alam</p><p className="mt-1 text-xs leading-5 text-slate-500">Kenali dan jaga lingkungan.</p></div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4"><Waves className="h-5 w-5 text-[#169CD8]" /><p className="mt-3 text-sm font-extrabold text-[#0B2F5B]">Cinta budaya</p><p className="mt-1 text-xs leading-5 text-slate-500">Hargai keragaman Nusantara.</p></div>
            </div>
            <button onClick={() => setActiveView('skk-learning')} className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#0B2F5B] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#124578]">Lihat program kecakapan <ArrowRight className="h-4 w-4" /></button>
          </motion.div>
        </div>
      </section>

      {/* WARTA SAKA: existing live API integration preserved */}
      <section className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <motion.div initial="hidden" whileInView="visible" variants={reveal} viewport={{ once: true }}>
            <p className="text-[10px] font-black uppercase tracking-[.24em] text-[#169CD8]">Cerita dan kabar terbaru</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-[#0B2F5B] sm:text-4xl">Warta SAKA</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Publikasi dari Instagram, TikTok, YouTube, dan sumber lain yang telah disetujui admin.</p>
          </motion.div>
          <button onClick={() => setActiveView('content')} className="inline-flex items-center gap-2 text-sm font-extrabold text-[#169CD8] transition hover:gap-3">Lihat semua <ArrowRight className="h-4 w-4" /></button>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 py-14 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" /> Memuat Warta SAKA dari GAS…</div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-8 text-center text-sm text-amber-900"><p>{error}</p><button onClick={() => void loadPublicContent()} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 font-bold shadow-sm"><RefreshCw className="h-4 w-4" /> Coba lagi</button></div>
          ) : contents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center"><Newspaper className="mx-auto h-9 w-9 text-slate-300" /><p className="mt-3 text-sm font-semibold text-slate-700">Belum ada Warta SAKA yang dipublikasikan.</p><p className="mt-1 text-xs text-slate-500">Kiriman akan tampil di sini setelah disetujui admin.</p></div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {contents.map((item, index) => {
                const sourceUrl = validHttpUrl(item.url);
                const date = dateLabel(item.approved_at || item.created_at);
                return (
                  <motion.article key={item.id} initial={reduceMotion ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.5, delay: index % 3 * 0.08 }} className="group overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                    <div className="h-[210px] overflow-hidden bg-slate-50"><div className="h-full transition duration-700 group-hover:scale-105"><ContentThumbnail src={item.thumbnail_url} title={item.title} /></div></div>
                    <div className="p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-blue-700">{String(item.content_type || 'WARTA').replace(/_/g, ' ')}</span><span className="text-[10px] font-semibold text-emerald-700">Disetujui</span></div>
                      <h3 className="mt-4 line-clamp-2 break-words text-base font-black leading-snug text-[#0B2F5B]">{item.title}</h3>
                      {item.description && <p className="mt-2 line-clamp-3 break-words text-xs leading-6 text-slate-600">{item.description}</p>}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400"><span>{item.member_name || 'Anggota SAKA Pariwisata'}</span>{date && <span>{date}</span>}</div>
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4"><span className="truncate text-[11px] font-semibold text-slate-500">{platformLabel(sourceUrl)}</span>{sourceUrl ? <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#169CD8] hover:underline">Buka sumber <ExternalLink className="h-3.5 w-3.5" /></a> : <span className="text-[10px] text-slate-400">Sumber tidak tersedia</span>}</div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative mx-4 mb-10 overflow-hidden rounded-[30px] bg-[#0B2F5B] sm:mx-auto sm:mb-16 sm:max-w-[1200px]">
        <div className="absolute inset-0 opacity-25" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1600&q=80')", backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#061A31]/95 via-[#0B2F5B]/90 to-[#0B2F5B]/60" />
        <div className="relative flex flex-col items-start justify-between gap-7 px-6 py-10 text-white sm:flex-row sm:items-center sm:px-12 sm:py-14">
          <div className="max-w-2xl"><p className="text-[10px] font-black uppercase tracking-[.24em] text-[#FFD36A]">Perjalananmu dimulai di sini</p><h2 className="mt-3 text-2xl font-black leading-tight sm:text-4xl">Jadilah bagian dari generasi penjaga pesona Indonesia.</h2><p className="mt-3 text-sm leading-6 text-blue-100/80">Bergabung, belajar, dan tumbuh bersama SAKA Pariwisata.</p></div>
          <button onClick={() => setActiveView('registration')} className="group inline-flex shrink-0 items-center gap-3 rounded-full bg-[#F7941D] px-6 py-4 text-sm font-black text-white shadow-lg transition hover:-translate-y-1 hover:bg-[#ff9f2d]">Daftar anggota <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></button>
        </div>
      </section>
    </div>
  );
};

export default PublicHomePage;
