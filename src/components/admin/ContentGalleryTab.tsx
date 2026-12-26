'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Star, Trash2, Upload } from 'lucide-react';
import { confirmAction, send } from './platform/ui';
import type { Amenity, Experience, GalleryAsset, WebsiteContent } from '@/lib/types';

export function ContentTab({
  content,
  amenities,
  experiences,
  onRefresh,
}: {
  content: WebsiteContent;
  amenities: Amenity[];
  experiences: Experience[];
  onRefresh: () => Promise<void>;
}) {
  const [cms, setCms] = useState<WebsiteContent>(content);
  const [amList, setAmList] = useState<Amenity[]>(amenities);
  const [expList, setExpList] = useState<Experience[]>(experiences);
  const [busy, setBusy] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  async function saveSection(section: string, payload: Record<string, unknown>) {
    setBusy(true);
    setSavedMsg('');
    try {
      if (await send('/api/admin/content', 'PATCH', { section, ...payload }, 'Saved')) {
        setSavedMsg(`Saved ${section.replace('_', ' ')} successfully.`);
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {savedMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 text-xs font-medium">
          {savedMsg}
        </div>
      )}

      {/* Website Content CMS */}
      <div className="bg-white border border-stone-200 p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-espresso">Public Website Content &amp; SEO</h3>
            <p className="text-xs text-stone-500">
              Changes persist to the database and appear immediately on the public website.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => saveSection('website_content', { content: cms })}
            className="bg-olive text-white px-5 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-espresso"
          >
            Save Website Content
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <span>Hero Headline</span>
            <input
              type="text"
              value={cms.hero_headline}
              onChange={(e) => setCms({ ...cms, hero_headline: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Hero Supporting Text</span>
            <input
              type="text"
              value={cms.hero_supporting}
              onChange={(e) => setCms({ ...cms, hero_supporting: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Primary CTA Label</span>
            <input
              type="text"
              value={cms.hero_cta_label}
              onChange={(e) => setCms({ ...cms, hero_cta_label: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>About Headline</span>
            <input
              type="text"
              value={cms.about_headline}
              onChange={(e) => setCms({ ...cms, about_headline: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span>About Body</span>
            <textarea
              rows={2}
              value={cms.about_body}
              onChange={(e) => setCms({ ...cms, about_body: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span>Villa Overview</span>
            <textarea
              rows={2}
              value={cms.villa_overview}
              onChange={(e) => setCms({ ...cms, villa_overview: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span>Bedroom One</span>
            <textarea
              rows={2}
              value={cms.bedroom_one_desc}
              onChange={(e) => setCms({ ...cms, bedroom_one_desc: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span>Bedroom Two</span>
            <textarea
              rows={2}
              value={cms.bedroom_two_desc}
              onChange={(e) => setCms({ ...cms, bedroom_two_desc: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span>Bathrooms</span>
            <textarea
              rows={2}
              value={cms.bathroom_desc}
              onChange={(e) => setCms({ ...cms, bathroom_desc: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span>Honeymoon Introduction</span>
            <textarea
              rows={2}
              value={cms.honeymoon_intro}
              onChange={(e) => setCms({ ...cms, honeymoon_intro: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span>Location Introduction</span>
            <textarea
              rows={2}
              value={cms.location_intro}
              onChange={(e) => setCms({ ...cms, location_intro: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Booking Policy</span>
            <textarea
              rows={2}
              value={cms.booking_policy}
              onChange={(e) => setCms({ ...cms, booking_policy: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Cancellation Policy</span>
            <textarea
              rows={2}
              value={cms.cancellation_policy}
              onChange={(e) => setCms({ ...cms, cancellation_policy: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>SEO Title</span>
            <input
              type="text"
              value={cms.seo_title}
              onChange={(e) => setCms({ ...cms, seo_title: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Footer Tagline</span>
            <input
              type="text"
              value={cms.footer_tagline}
              onChange={(e) => setCms({ ...cms, footer_tagline: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span>SEO Description</span>
            <input
              type="text"
              value={cms.seo_description}
              onChange={(e) => setCms({ ...cms, seo_description: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        {/* FAQs Editor */}
        <div className="border-t border-stone-100 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Frequently Asked Questions
            </h4>
            <button
              type="button"
              onClick={() =>
                setCms({
                  ...cms,
                  faqs: [
                    ...cms.faqs,
                    {
                      id: `faq-${Date.now()}`,
                      category: 'Booking & Stay',
                      question: 'New Question',
                      answer: 'Answer details...',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-olive hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Add FAQ
            </button>
          </div>
          {cms.faqs.map((f, idx) => (
            <div key={f.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 border border-stone-200 p-3 text-xs">
              <input
                type="text"
                value={f.question}
                onChange={(e) => {
                  const next = [...cms.faqs];
                  next[idx] = { ...f, question: e.target.value };
                  setCms({ ...cms, faqs: next });
                }}
                className="sm:col-span-5 border border-stone-300 px-2.5 py-1.5"
              />
              <input
                type="text"
                value={f.answer}
                onChange={(e) => {
                  const next = [...cms.faqs];
                  next[idx] = { ...f, answer: e.target.value };
                  setCms({ ...cms, faqs: next });
                }}
                className="sm:col-span-6 border border-stone-300 px-2.5 py-1.5"
              />
              <button
                type="button"
                onClick={() =>
                  setCms({ ...cms, faqs: cms.faqs.filter((_, i) => i !== idx) })
                }
                className="sm:col-span-1 text-red-600 flex items-center justify-center"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Amenities Editor */}
      <div className="bg-white border border-stone-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-espresso">Villa Amenities</h3>
          <button
            type="button"
            disabled={busy}
            onClick={() => saveSection('amenities', { amenities: amList })}
            className="bg-olive text-white px-4 py-2 text-xs font-semibold uppercase tracking-wider"
          >
            Save Amenities
          </button>
        </div>
        <div className="space-y-3">
          {amList.map((am, idx) => (
            <div key={am.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 border border-stone-200 p-3 text-xs items-center">
              <input
                type="text"
                value={am.title}
                onChange={(e) => {
                  const next = [...amList];
                  next[idx] = { ...am, title: e.target.value };
                  setAmList(next);
                }}
                className="sm:col-span-4 border border-stone-300 px-2.5 py-1.5 font-medium"
              />
              <input
                type="text"
                value={am.description}
                onChange={(e) => {
                  const next = [...amList];
                  next[idx] = { ...am, description: e.target.value };
                  setAmList(next);
                }}
                className="sm:col-span-6 border border-stone-300 px-2.5 py-1.5"
              />
              <label className="sm:col-span-2 flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={am.is_active}
                  onChange={(e) => {
                    const next = [...amList];
                    next[idx] = { ...am, is_active: e.target.checked };
                    setAmList(next);
                  }}
                />
                Visible
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Experiences Editor */}
      <div className="bg-white border border-stone-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-espresso">Honeymoon &amp; Experiences</h3>
          <button
            type="button"
            disabled={busy}
            onClick={() => saveSection('experiences', { experiences: expList })}
            className="bg-olive text-white px-4 py-2 text-xs font-semibold uppercase tracking-wider"
          >
            Save Experiences
          </button>
        </div>
        <div className="space-y-3">
          {expList.map((exp, idx) => (
            <div key={exp.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 border border-stone-200 p-3 text-xs items-center">
              <input
                type="text"
                value={exp.title}
                onChange={(e) => {
                  const next = [...expList];
                  next[idx] = { ...exp, title: e.target.value };
                  setExpList(next);
                }}
                className="sm:col-span-4 border border-stone-300 px-2.5 py-1.5 font-medium"
              />
              <input
                type="text"
                value={exp.description}
                onChange={(e) => {
                  const next = [...expList];
                  next[idx] = { ...exp, description: e.target.value };
                  setExpList(next);
                }}
                className="sm:col-span-6 border border-stone-300 px-2.5 py-1.5"
              />
              <label className="sm:col-span-2 flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={exp.is_active}
                  onChange={(e) => {
                    const next = [...expList];
                    next[idx] = { ...exp, is_active: e.target.checked };
                    setExpList(next);
                  }}
                />
                Visible
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const PHOTO_CATEGORIES = ['Pool & Courtyard', 'Bathrooms', 'Living Spaces', 'Bedrooms', 'Living & Dining', 'Kitchen & Details', 'Arrival', 'Editorial Atmosphere'];

/** Phone photos are often 5–12 MB; the hosting accepts about 4 MB. Resize in the browser first. */
async function shrinkPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`${file.name} is not a photo this browser can read. Use JPEG, PNG or WebP.`));
      img.src = url;
    });
    const scale = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    if (scale === 1 && file.size < 3_000_000) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not prepare the photo.'))), 'image/jpeg', 0.88));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function GalleryTab({
  assets,
  onRefresh,
}: {
  assets: GalleryAsset[];
  onRefresh: () => Promise<void>;
}) {
  const [list, setList] = useState<GalleryAsset[]>(assets);
  const [category, setCategory] = useState('Pool & Courtyard');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError('');
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', await shrinkPhoto(file), 'photo.jpg');
        fd.append('title', title || file.name.replace(/\.[^.]+$/, ''));
        fd.append('caption', caption);
        fd.append('alt_text', title || 'ALAMI Villas photograph');
        fd.append('category', category);
        const res = await fetch('/api/admin/gallery', { method: 'POST', body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(`${file.name}: ${data.error || 'upload failed.'}`);
          break;
        }
        setList((l) => [...l, data.asset as GalleryAsset]);
      }
      setTitle('');
      setCaption('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Upload failed.');
    } finally {
      e.target.value = '';
      setBusy(false);
    }
  }

  async function saveOrder(nextList: GalleryAsset[]) {
    const before = list;
    setList(nextList);
    if (!(await send('/api/admin/gallery', 'PATCH', { assets: nextList }, 'Saved'))) return setList(before);
    await onRefresh();
  }

  async function deleteAsset(id: string) {
    if (!confirmAction('Delete this photo from the website?')) return;
    if (!(await send(`/api/admin/gallery?id=${encodeURIComponent(id)}`, 'DELETE', undefined, 'Photo deleted'))) return;
    setList((l) => l.filter((a) => a.id !== id));
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-espresso">Upload Property Photographs</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1">
            <span>Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            >
              {PHOTO_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span>Title (Optional)</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sunset Courtyard View"
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Caption (Optional)</span>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <label className="inline-flex items-center gap-2 bg-olive text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider cursor-pointer hover:bg-espresso transition">
          <Upload className="h-4 w-4" />
          {busy ? 'Uploading...' : 'Select Image(s) to Upload (JPEG, PNG, WebP)'}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleUpload}
            className="hidden"
            disabled={busy}
          />
        </label>
        {error && <p className="text-xs text-red-700">{error}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((item, idx) => (
          <div key={item.id} className="bg-white border border-stone-200 overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-stone-100 relative">
              <img
                src={item.image_url.startsWith('/images/') ? item.image_url.replace('/images/', '/images/_r/640/') : item.image_url}
                loading="lazy"
                alt={item.alt_text}
                className="h-full w-full object-cover"
              />
              {item.is_featured && (
                <span className="absolute top-2 left-2 bg-champagne text-espresso px-2 py-0.5 text-[10px] font-semibold uppercase">
                  Featured
                </span>
              )}
            </div>
            <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between text-xs">
              <div className="space-y-2">
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...item, title: e.target.value };
                    setList(next);
                  }}
                  className="w-full border border-stone-300 px-2 py-1 font-semibold"
                />
                <input
                  type="text"
                  value={item.alt_text}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...item, alt_text: e.target.value };
                    setList(next);
                  }}
                  placeholder="Alt text"
                  className="w-full border border-stone-300 px-2 py-1 text-stone-600"
                />
                <input
                  type="text"
                  value={item.caption}
                  aria-label="Caption"
                  onChange={(e) => setList(list.map((x) => (x.id === item.id ? { ...x, caption: e.target.value } : x)))}
                  placeholder="Caption"
                  className="w-full border border-stone-300 px-2 py-1 text-stone-600"
                />
                <select aria-label="Category" value={item.category} onChange={(e) => setList(list.map((x) => (x.id === item.id ? { ...x, category: e.target.value } : x)))} className="w-full border border-stone-300 px-2 py-1 text-stone-600">
                  {Array.from(new Set([...PHOTO_CATEGORIES, item.category])).map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...list];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      saveOrder(next);
                    }}
                    className="p-1 border border-stone-200 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === list.length - 1}
                    onClick={() => {
                      const next = [...list];
                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      saveOrder(next);
                    }}
                    className="p-1 border border-stone-200 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...list];
                      next[idx] = { ...item, is_featured: !item.is_featured };
                      saveOrder(next);
                    }}
                    title="Toggle featured"
                    className={`p-1 border ${
                      item.is_featured ? 'border-champagne text-champagne' : 'border-stone-200'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => saveOrder(list)}
                    className="text-[11px] font-semibold text-olive hover:underline"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAsset(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="p-1 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
