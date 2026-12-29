'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Field } from './Field';
import { GearImage } from './GearImage';
import { PackagePricingFields } from './PackagePricingFields';
import { parsePackageItems } from '../lib/package-items';
import { money } from '../lib/money';
const TrekAdmin = dynamic(() => import('./TrekAdmin'));

type Props = {
  admin: Record<string, any>;
  settings: Record<string, any>;
  api: (action: string, body?: unknown) => Promise<any>;
  run: (fn: () => Promise<any>) => Promise<void>;
  busy: boolean;
  setAdmin: (value: any) => void;
  setCatalogue: (value: any) => void;
  notify: (message: string) => void;
};

export default function AdminPanel({ admin, settings, api, run, busy, setAdmin, setCatalogue, notify }: Props) {
  const [query, setQuery] = useState('');
  const [section, setSection] = useState('Overview');
  const [edit, setEdit] = useState<any>(null);
  const sections = [
    'Overview',
    'Inventory',
    'Categories',
    'Packages',
    'Trekking Packages',
    'Customers',
    'Messages',
    'Guides',
    'Subscribers',
    'Settings',
    'Users',
  ];
  const map: Record<string, string> = {
    Inventory: 'catalog',
    Categories: 'categories',
    Packages: 'packages',
    Customers: 'profiles',
    Messages: 'messages',
    Guides: 'guides',
    Subscribers: 'subscribers',
    Users: 'roles',
  };
  const templates: Record<string, any> = {
    Inventory: {
      name: '',
      category: 'Tents',
      description: '',
      price: 0,
      stock: 0,
      images: [],
      specs: '',
      active: true,
      featured: false,
      sale_price: null,
    },
    Categories: { name: '' },
    Packages: {
      name: '',
      description: '',
      price: 0,
      items: [],
      image: '',
      active: true,
      featured: false,
    },
    Guides: { title: '', category: '', content: '', image: '', active: true },
    Users: { user_id: '', role: 'Staff' },
  };
  async function refresh() {
    setAdmin(await api('admin'));
    setCatalogue(await api('public'));
  }
  // The category field suggests these, so each category keeps one spelling.
  const officialCategories = [
    ...new Set<string>(
      (admin?.categories ?? [])
        .map((category: any) => String(category?.name ?? '').trim())
        .filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b));
  function saveAdminEdit() {
    void run(async () => {
      const values = { ...edit };
      if (section === 'Inventory' && typeof values.category === 'string') {
        // A typed category that matches an official one saves with its spelling ("hiking" saves as "Hiking").
        const typed = values.category.trim().replace(/\s+/g, ' ');
        values.category =
          officialCategories.find((name) => name.toLowerCase() === typed.toLowerCase()) ?? typed;
      }
      if (section === 'Packages') {
        const items = parsePackageItems(values.items);
        if (!items) throw Error('Enter a valid package items list.');
        const price = Number(values.price);
        if (!String(values.price ?? '').trim() || !Number.isFinite(price) || price < 0) {
          throw Error('Enter a package rental price of Rs. 0 or more.');
        }
        values.items = items;
        values.price = price;
      }
      if (typeof values.images === 'string') values.images = JSON.parse(values.images);
      await api('manage', { table: map[section], id: values.id, data: values });
      setEdit(null);
      await refresh();
      notify('Saved');
    });
  }
  const rows = admin[map[section]] || [];
  const settingsDraft = edit || admin.settings;
  const showHandover = settingsDraft?.show_handover === true;
  return (
    <div className="admin">
      <aside className="side">
        <div className="brand">
          <img src={settings.logo} alt="" />
          Admin
        </div>
        {sections
          .filter((x) => admin.role === 'Owner' || !['Users', 'Settings'].includes(x))
          .map((x) => (
            <button
              key={x}
              style={{ fontWeight: section === x ? 800 : 400 }}
              onClick={() => {
                setSection(x);
                setEdit(null);
                setQuery('');
              }}
            >
              {x}
            </button>
          ))}
      </aside>
      <main className="stack min-w-0">
        <h2>{section}</h2>
        {section === 'Trekking Packages' ? (
          <TrekAdmin api={api} />
        ) : section === 'Overview' ? (
          <div className="gridcards">
            {[
              ['Rental items', admin.catalog.length],
              ['Rental packages', admin.packages.length],
              ['Customer profiles', admin.profiles.length],
              ['Unread messages', admin.messages.filter((m: any) => !m.read).length],
            ].map(([label, value]) => (
              <div className="paper" key={label}>
                <p>{label}</p>
                <h2>{value}</h2>
              </div>
            ))}
          </div>
        ) : section === 'Settings' ? (
          <form
            className="paper fields"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const clean = { ...(edit || admin.settings) };
                if (typeof clean.gallery_images === 'string')
                  clean.gallery_images = JSON.parse(clean.gallery_images || '[]');
                if (typeof clean.hidden_reviews === 'string')
                  clean.hidden_reviews = JSON.parse(clean.hidden_reviews);
                await api('settings', clean);
                await refresh();
                setEdit(null);
                notify('Settings saved');
              });
            }}
          >
            <section style={{ gridColumn: '1 / -1' }}>
              <h3>How will you get your gear?</h3>
              <p>
                Checkout pickup and delivery options are {showHandover ? 'shown' : 'hidden'} in these
                settings. Click Save settings to publish.
              </p>
              <button
                type="button"
                className="btn outline"
                disabled={busy}
                onClick={() => setEdit({ ...settingsDraft, show_handover: !showHandover })}
              >
                {showHandover ? 'Hide' : 'Show'} pickup and delivery options
              </button>
            </section>
            {Object.entries(settingsDraft)
              .filter(([k]) => k !== 'hidden_reviews' && k !== 'gallery_images' && k !== 'show_handover')
              .map(([k, v]) => (
                <Field
                  key={k}
                  name={k}
                  value={Array.isArray(v) ? JSON.stringify(v) : v}
                  type={typeof v === 'boolean' ? 'checkbox' : typeof v === 'number' ? 'number' : 'text'}
                  onChange={(x) => setEdit({ ...(edit || admin.settings), [k]: x })}
                />
              ))}
            <label>
              Upload logo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) =>
                  run(async () => {
                    const f = new FormData();
                    f.append('file', e.target.files![0]);
                    setEdit({ ...(edit || admin.settings), logo: (await api('upload', f)).url });
                  })
                }
              />
            </label>
            <div className="gallery-admin-panel">
              <h3>Adventure gallery photos</h3>
              <p className="muted">
                Upload your adventure photos (JPEG, PNG or WebP, up to 5 MB each). They appear on the
                homepage after Save settings.
              </p>
              <label>
                Add gallery photos
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={busy}
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    e.currentTarget.value = '';
                    if (!files.length) return;
                    run(async () => {
                      const urls: string[] = [];
                      for (const file of files) {
                        if (file.size > 5_000_000) throw new Error(`${file.name} is over 5 MB`);
                        const form = new FormData();
                        form.append('file', file);
                        urls.push((await api('upload', form)).url);
                      }
                      setEdit((current: any) => {
                        const base = current || admin.settings;
                        const existing = Array.isArray(base.gallery_images) ? base.gallery_images : [];
                        return { ...base, gallery_images: [...existing, ...urls] };
                      });
                      notify(`${urls.length} photo(s) uploaded. Click Save settings to publish.`);
                    });
                  }}
                />
              </label>
              <div className="gallery-admin-thumbs">
                {(Array.isArray((edit || admin.settings).gallery_images)
                  ? (edit || admin.settings).gallery_images
                  : []
                ).map((url: string, i: number) => (
                  <div className="gallery-admin-thumb" key={`${url}-${i}`}>
                    <img src={url} alt={`Adventure photo ${i + 1}`} loading="lazy" />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setEdit((current: any) => {
                          const base = current || admin.settings;
                          return {
                            ...base,
                            gallery_images: (Array.isArray(base.gallery_images)
                              ? base.gallery_images
                              : []
                            ).filter((_: string, j: number) => j !== i),
                          };
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <p className="muted">
                Removing a photo here only removes it from the gallery list when you save; it does not
                delete the stored file.
              </p>
            </div>
            <button className="btn" disabled={busy}>
              Save settings
            </button>
          </form>
        ) : (
          <>
            <div className="row">
              <input
                className="max-w-xs"
                placeholder="Search records"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {templates[section] && (
                <button className="btn" onClick={() => setEdit({ ...templates[section] })}>
                  Add new
                </button>
              )}
              {section === 'Subscribers' && (
                <button
                  className="btn"
                  onClick={() => {
                    const csv = [
                      'name,contact,created_at',
                      ...rows.map((r: any) =>
                        [r.name, r.contact, r.created_at]
                          .map(
                            (v) =>
                              '"' +
                              String(v)
                                .replace(/^[=+@-]/, "'$&")
                                .replaceAll('"', '""') +
                              '"',
                          )
                          .join(','),
                      ),
                    ].join('\n');
                    const u = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
                    const a = document.createElement('a');
                    a.href = u;
                    a.download = 'subscribers.csv';
                    a.click();
                    URL.revokeObjectURL(u);
                  }}
                >
                  Export CSV
                </button>
              )}
            </div>
            {edit && (
              <form
                className="paper fields"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveAdminEdit();
                }}
              >
                {Object.keys(templates[section] || {})
                  .filter((key) => section !== 'Packages' || key !== 'price')
                  .map((k) => (
                    <Field
                      key={k}
                      name={k}
                      options={
                        section === 'Inventory' && k === 'category' ? officialCategories : undefined
                      }
                      value={Array.isArray(edit[k]) ? JSON.stringify(edit[k]) : edit[k]}
                      type={
                        typeof edit[k] === 'boolean'
                          ? 'checkbox'
                          : typeof edit[k] === 'number'
                            ? 'number'
                            : ['description', 'content', 'specs', 'items', 'images'].includes(k)
                              ? 'textarea'
                              : 'text'
                      }
                      onChange={(v) => setEdit({ ...edit, [k]: v })}
                    />
                  ))}
                {section === 'Inventory' && Array.isArray(edit.images) && edit.images.length > 1 && (
                  <div className="cover-picker">
                    <p>
                      Use a clean, square product photo first and a photo of the gear in use second. The
                      second photo appears on hover.
                    </p>
                    <div className="gallery-options">
                      {edit.images.map((src: string, i: number) => {
                        function position(at: number) {
                          const photos = [...edit.images];
                          photos.splice(i, 1);
                          photos.splice(at, 0, src);
                          setEdit({ ...edit, images: photos });
                        }
                        return (
                          <div key={i}>
                            <GearImage src={src} alt={'Photo ' + (i + 1)} sizes="128px" />
                            <button
                              type="button"
                              aria-pressed={i === 0}
                              disabled={i === 0}
                              onClick={() => position(0)}
                            >
                              {i === 0 ? '✓ Cover' : 'Set cover'}
                            </button>
                            {i > 0 && (
                              <button
                                type="button"
                                aria-pressed={i === 1}
                                disabled={i === 1}
                                onClick={() => position(1)}
                              >
                                {i === 1 ? '✓ Hover' : 'Set hover'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {['Inventory', 'Packages', 'Guides'].includes(section) && (
                  <label>
                    Upload images
                    <input
                      type="file"
                      multiple={section === 'Inventory'}
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        run(async () => {
                          const urls = [];
                          for (const file of Array.from(e.target.files || [])) {
                            const f = new FormData();
                            f.append('file', file);
                            urls.push((await api('upload', f)).url);
                          }
                          setEdit({
                            ...edit,
                            ...(section === 'Inventory'
                              ? {
                                  images: [
                                    ...(Array.isArray(edit.images)
                                      ? edit.images
                                      : JSON.parse(edit.images || '[]')),
                                    ...urls,
                                  ],
                                }
                              : { image: urls[0] }),
                          });
                        })
                      }
                    />
                  </label>
                )}
                {section === 'Packages' && (
                  <PackagePricingFields
                    items={edit.items}
                    catalog={admin.catalog}
                    price={edit.price}
                    onItemsChange={(items) => setEdit((current: any) => ({ ...current, items }))}
                    onPriceChange={(price) => setEdit((current: any) => ({ ...current, price }))}
                  />
                )}
                <button
                  className="btn"
                  type={section === 'Packages' ? 'submit' : 'button'}
                  onClick={section === 'Packages' ? undefined : saveAdminEdit}
                  disabled={busy}
                >
                  Save changes
                </button>
                <button type="button" onClick={() => setEdit(null)}>
                  Cancel
                </button>
              </form>
            )}
            <div className="scroll paper">
              <table>
                <thead>
                  <tr>
                    <th>Record</th>
                    <th>Details</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows
                    .filter((r: any) => JSON.stringify(r).toLowerCase().includes(query.toLowerCase()))
                    .map((r: any) => (
                      <tr key={r.id || r.user_id}>
                        <td>{r.name || r.title || r.user_id}</td>
                        <td>
                          {section === 'Messages' ? (
                            <div>
                              {r.subject}
                              <p>{r.message}</p>
                              <p>
                                {r.email} · {r.read ? 'Read' : 'Unread'}
                              </p>
                            </div>
                          ) : section === 'Inventory' ? (
                            `${money(r.price)} · ${r.stock} in stock`
                          ) : section === 'Subscribers' ? (
                            r.contact
                          ) : section === 'Customers' ? (
                            r.phone
                          ) : (
                            r.role || r.category || r.description || ''
                          )}
                        </td>
                        <td>
                          <div className="row">
                            {templates[section] && (
                              <>
                                <button onClick={() => setEdit({ ...r })}>Edit</button>
                                <button
                                  onClick={() => {
                                    if (confirm('Delete this record?'))
                                      run(async () => {
                                        await api('manage', {
                                          table: map[section],
                                          id: r.id || r.user_id,
                                          remove: true,
                                        });
                                        await refresh();
                                      });
                                  }}
                                >
                                  Delete
                                </button>
                              </>
                            )}
                            {section === 'Messages' && (
                              <>
                                <a href={'mailto:' + r.email}>Reply</a>
                                <button
                                  onClick={() =>
                                    run(async () => {
                                      await api('manage', {
                                        table: 'messages',
                                        id: r.id,
                                        data: { ...r, read: !r.read },
                                      });
                                      await refresh();
                                    })
                                  }
                                >
                                  Toggle read
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {!rows.length && <p>No records yet.</p>}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
