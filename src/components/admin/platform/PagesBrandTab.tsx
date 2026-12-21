'use client';

import { useState } from 'react';
import type { Brand, CmsPage } from '@/lib/platform/schema';
import { Badge, Btn, Card, Field, Loading, SubTabs, confirmAction, toast, usePlatformDocs } from './ui';

type Sub = 'pages' | 'brand';

export default function PagesBrandTab({ role }: { role: string }) {
  const { docs, save, patch } = usePlatformDocs(['pages', 'brand']);
  const [sub, setSub] = useState<Sub>('pages');
  const [slug, setSlug] = useState('privacy-policy');
  const [preview, setPreview] = useState(false);
  const canEdit = role !== 'staff';
  if (!docs) return <Loading />;
  const page = docs.pages.find((p) => p.slug === slug) || docs.pages[0];

  async function action(a: 'publish' | 'unpublish' | 'restore', at?: string) {
    if (a === 'publish' && !page.draft.trim()) return toast('Draft is empty', 'error');
    const saved = await save('pages', docs!.pages); // persist current draft first
    if (!saved) return;
    const r = await fetch('/api/admin/platform', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: a, slug: page.slug, at }) });
    const j = await r.json();
    if (!r.ok) return toast(j.error || 'Failed', 'error');
    patch('pages', j.pages as CmsPage[]);
    toast(a === 'publish' ? 'Published to the website' : a === 'restore' ? 'Revision loaded into draft' : 'Unpublished');
  }

  const setPage = (p: Partial<CmsPage>) => patch('pages', docs.pages.map((x) => (x.slug === page.slug ? { ...x, ...p } : x)));
  const b = docs.brand;
  const setBrand = (p: Partial<Brand>) => patch('brand', { ...b, ...p });

  return (
    <div className="space-y-5">
      <SubTabs<Sub> value={sub} onChange={setSub} tabs={[{ id: 'pages', label: 'Policies & guide pages' }, { id: 'brand', label: 'Brand' }]} />

      {sub === 'pages' && (
        <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <ul className="bg-white border border-stone-200 divide-y divide-stone-100 text-xs self-start">
            {docs.pages.map((p) => (
              <li key={p.slug}>
                <button type="button" onClick={() => { setSlug(p.slug); setPreview(false); }} className={`w-full text-left p-3 ${p.slug === page.slug ? 'bg-stone-100 font-semibold' : 'hover:bg-stone-50'}`}>
                  {p.title}
                  <span className="block mt-1"><Badge>{p.published ? (p.draft !== p.published ? 'Submitted' : 'Approved') : 'Draft'}</Badge></span>
                </button>
              </li>
            ))}
          </ul>
          <Card title={page.title} subtitle={page.published ? `Live at /legal/${page.slug} · published ${page.published_at?.slice(0, 10)}${page.draft !== page.published ? ' · draft has unpublished changes' : ''}` : 'Not published — nothing is shown on the website.'}
            actions={canEdit && <>
              <Btn kind="ghost" onClick={() => setPreview(!preview)}>{preview ? 'Edit' : 'Preview'}</Btn>
              <Btn kind="ghost" onClick={() => save('pages', docs.pages)}>Save draft</Btn>
              {page.published && <Btn kind="danger" onClick={() => confirmAction('Remove this page from the website?') && action('unpublish')}>Unpublish</Btn>}
              <Btn onClick={() => action('publish')}>Publish</Btn>
            </>}>
            <Field label="Page title" value={page.title} onChange={(v) => setPage({ title: v })} />
            {preview ? (
              <div className="border border-stone-200 p-5 bg-ivory text-sm leading-relaxed whitespace-pre-line min-h-[200px]">{page.draft || 'Empty draft'}</div>
            ) : (
              <Field label="Content (blank line = new paragraph · “# ” heading · “- ” bullet)" textarea rows={16} value={page.draft} onChange={(v) => setPage({ draft: v })} hint="Only publish real, owner-approved policy text." />
            )}
            {page.revisions.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-600 mb-2">Revision history</p>
                <ul className="space-y-1">
                  {page.revisions.map((r) => (
                    <li key={r.at} className="flex items-center justify-between gap-2 border-b border-stone-100 py-1">
                      <span>{new Date(r.at).toLocaleString()} · {r.by}</span>
                      {canEdit && <Btn kind="ghost" onClick={() => action('restore', r.at)}>Load into draft</Btn>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      )}

      {sub === 'brand' && (
        <Card title="Brand management" subtitle="Brand name, address and contact details are edited in Settings; hero texts and footer tagline in Website CMS." actions={canEdit && <Btn onClick={() => save('brand', b)}>Save brand</Btn>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tagline" value={b.tagline} onChange={(v) => setBrand({ tagline: v })} />
            <Field label="Copyright line" value={b.copyright} placeholder="© ALAMI Villas" onChange={(v) => setBrand({ copyright: v })} />
            <Field label="Main logo URL" value={b.logo_url} onChange={(v) => setBrand({ logo_url: v })} hint="Upload images in Gallery, then paste the URL." />
            <Field label="Alternative logo URL" value={b.logo_alt_url} onChange={(v) => setBrand({ logo_alt_url: v })} />
            <Field label="Favicon URL (.png/.ico)" value={b.favicon_url} onChange={(v) => setBrand({ favicon_url: v })} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Primary colour" type="color" value={b.color_primary} onChange={(v) => setBrand({ color_primary: v })} />
              <Field label="Accent colour" type="color" value={b.color_accent} onChange={(v) => setBrand({ color_accent: v })} />
            </div>
          </div>
          <Field label="Property description" textarea rows={4} value={b.description} onChange={(v) => setBrand({ description: v })} />
          <div className="flex items-center gap-4">
            {b.logo_url && /^(\/|https:\/\/)/.test(b.logo_url) && <img src={b.logo_url} alt="Logo preview" className="h-16 w-16 rounded-full object-cover border" />}
            <span className="h-8 w-8 border" style={{ background: b.color_primary }} />
            <span className="h-8 w-8 border" style={{ background: b.color_accent }} />
          </div>
        </Card>
      )}
    </div>
  );
}
