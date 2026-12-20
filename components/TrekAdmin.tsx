'use client';

import {useEffect, useState} from 'react';
import {trekSchema, type Trek, type TrekRecord, type TrekData} from '../lib/trek-schema';
import styles from './TrekAdmin.module.css';

type Api = (action:string, body?:unknown)=>Promise<any>;
const facts = {
  id:'Package number', title:'Package name', location:'Location', duration:'Duration',
  difficulty:'Difficulty', type:'Trekking type', distance:'Approximate distance (include km, optional)',
  walking:'Walking time (optional)', fromKandy:'Distance from Kandy (optional)',
  summary:'Card summary', about:'About this adventure',
};
const lists = {highlights:'Highlights', included:'What’s included', packing:'What to bring', conditions:'Hike conditions', notes:'Important information'};
const blank: Trek = {
  id:'', title:'', slug:'', location:'', duration:'', difficulty:'', type:'', distance:null,
  summary:'', about:'', price:null, priceUnit:'per person', images:[], artwork:0, active:false,
  highlights:[], included:[], packing:[], conditions:[], notes:[],
};
function move<T>(items:T[], from:number, to:number) {
  const copy = [...items];
  copy.splice(to,0,...copy.splice(from,1));
  return copy;
}
function slugify(title:string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100).replace(/-$/,'');
}

export default function TrekAdmin({api}:{api:Api}) {
  const [record,setRecord] = useState<TrekRecord>();
  const [editing,setEditing] = useState<number|'info'|null>(null);
  const [pending,setPending] = useState(false);
  const [message,setMessage] = useState('');
  const [conflict,setConflict] = useState(false);
  const [draft,setDraft] = useState<Trek>(blank);
  const [info,setInfo] = useState<TrekData['info']>([]);
  useEffect(()=>{
    let current=true;
    api('treks').then(result=>{if(current)setRecord(result)}).catch(error=>{if(current)setMessage(error.message)});
    return ()=>{current=false};
  },[]);
  if(!record) return <p role="status">{message || 'Loading packages…'}</p>;
  const {trips} = record.data;
  const isNew = editing === trips.length;
  const patch = (values:Partial<Trek>) => setDraft(prev=>({...prev,...values}));
  function close() {setEditing(null);setMessage('');}
  async function save(data:TrekData) {
    if(pending || !record || conflict) return;
    const parsed=trekSchema.safeParse(data);
    if(!parsed.success) {
      const issue=parsed.error.issues[0];
      setMessage([issue.path.slice(2).join(' '),issue.message].filter(Boolean).join(' — '));
      return;
    }
    setPending(true);
    try {
      const result=await api('treks',{revision:record.revision,data:parsed.data});
      setRecord(result);
      close();
      setMessage('Saved. Changes appear on the next page load.');
    } catch(error:any) {
      setMessage(error.message);
      if(error.status===409) setConflict(true);
    } finally {setPending(false)}
  }
  async function upload(files:File[]) {
    if(!files.length) return;
    if(files.length+draft.images.length>12 || files.some(f=>f.size>5000000 || !['image/jpeg','image/png','image/webp'].includes(f.type))) {
      setMessage('Choose up to 12 JPEG, PNG or WebP photos, each under 5 MB.');return;
    }
    setPending(true);
    try {
      for(const file of files) {
        setMessage('Uploading '+file.name);
        const form=new FormData();
        form.append('file',file);
        const {url}=await api('upload',form);
        setDraft(prev=>({...prev,images:[...prev.images,url]}));
      }
      setMessage('Photos uploaded. Save the package to apply.');
    } catch(error:any) {setMessage(error.message)}
    finally {setPending(false)}
  }
  function saveDraft() {
    const next=[...trips];
    if(typeof editing!=='number') return;
    next[editing]={...draft,slug:draft.slug || slugify(draft.title),distance:draft.distance?.trim() || null};
    return save({...record!.data,trips:next});
  }
  const feedback=<div role="status">{message}
    {conflict && <button type="button" onClick={async()=>{
      if(!confirm('Discard your unsaved edits and load the latest packages?'))return;
      try {setRecord(await api('treks'));setConflict(false);close()} catch(e:any){setMessage(e.message)}
    }}>Reload packages</button>}
  </div>;
  return <div className={styles.editor}>
    {editing===null ? <>
      <div className={styles.row}>
        <button className="btn gold" disabled={pending} onClick={()=>{setDraft(blank);setEditing(trips.length);setMessage('')}}>+ Add package</button>
        <button className="btn outline" disabled={pending} onClick={()=>{setInfo(record.data.info);setEditing('info');setMessage('')}}>Edit general information &amp; policies</button>
        <a href="/guide" target="_blank" rel="noopener">View treks ↗</a>
      </div>
      {feedback}
      <p>Use the arrows to change the display order. Visibility and order changes save immediately.</p>
      {!trips.length && <p>No packages yet. Add your first trek above.</p>}
      {trips.map((trip,i)=>{
        const update=(next:Trek[])=>save({...record.data,trips:next});
        return <section key={trip.slug} className="paper">
          <div className={styles.row}>
            {trip.images[0] && <img src={trip.images[0]} alt=""/>}
            <div><strong>{trip.id} · {trip.title}</strong><p>{trip.active?'Visible':'Hidden'} · {trip.duration} · {trip.usdRates ? 'USD group rates' : trip.price ? 'Rs. '+trip.price+' '+trip.priceUnit : 'Price on request'}</p></div>
          </div>
          <div className={styles.row}>
            <button disabled={pending || !i} aria-label={'Move up '+trip.title} onClick={()=>update(move(trips,i,i-1))}>↑</button>
            <button disabled={pending || i===trips.length-1} aria-label={'Move down '+trip.title} onClick={()=>update(move(trips,i,i+1))}>↓</button>
            <button disabled={pending} onClick={()=>{setDraft(trip);setEditing(i);setMessage('')}}>Edit</button>
            <button disabled={pending} onClick={()=>update(trips.map(t=>t===trip?{...t,active:!t.active}:t))}>{trip.active?'Hide':'Show'}</button>
            {trip.active && <a href={'/guide/'+trip.slug} target="_blank" rel="noopener">View ↗</a>}
            <button className={styles.danger} disabled={pending} onClick={()=>{
              if(confirm('Delete '+trip.title+' permanently? Choose Hide instead to keep the details.'))update(trips.filter(t=>t!==trip));
            }}>Delete</button>
          </div>
        </section>;
      })}
    </> : <form className="paper" onSubmit={e=>{e.preventDefault();if(editing==='info')void save({...record.data,info});else void saveDraft()}}>
      <fieldset disabled={pending}>
        {editing==='info' ? <>
          <h3>General information &amp; policies</h3>
          <p>These sections appear on the listing and every trek page.</p>
          {info.map(({title,text},i)=><label key={i}>{title}
            <textarea required rows={5} maxLength={5000} value={text} onChange={e=>setInfo(info.map((p,j)=>j===i?{...p,text:e.target.value}:p))}/>
          </label>)}
        </> : <>
          <h3>{isNew?'New trek':'Edit trek'}</h3>
          <label className={styles.row}><input type="checkbox" checked={draft.active} onChange={e=>patch({active:e.target.checked})}/>Visible on the website</label>
          <div className={styles.grid}>
            {(Object.keys(facts) as (keyof typeof facts)[]).map(k=><label key={k}>{facts[k]}
              {k==='summary'||k==='about' ?
                <textarea rows={5} required maxLength={k==='summary'?500:10000} value={draft[k]} onChange={e=>patch({[k]:e.target.value})}/> :
                <input required={!['distance','walking','fromKandy'].includes(k)} maxLength={k==='id'?24:500} value={draft[k]??''} onChange={e=>patch({[k]:e.target.value || undefined})}/>}
            </label>)}
            <label>Page URL after /guide/
              <input readOnly={!isNew} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder={slugify(draft.title)} value={draft.slug} onChange={e=>patch({slug:e.target.value})}/>
            </label>
            <label>Pricing
              <select value={draft.usdRates ? 'USD' : 'LKR'} onChange={e=>patch({
                price:null, usdRates:e.target.value==='USD' ? {solo:0,pair:0,trio:48,group:0,porter:0} : undefined,
              })}>
                <option value="LKR">LKR or price on request</option>
                <option value="USD">USD per person by group size</option>
              </select>
            </label>
            {draft.usdRates ? (['solo','pair','trio','group','porter'] as const).map(key=>
              <label key={key}>{{solo:'1 guest',pair:'2 guests',trio:'3 guests',group:'More than 3 guests',porter:'Optional porter per group'}[key]} (USD)
                <input type="number" min="0.01" step="0.01" required value={draft.usdRates![key] || ''}
                  onChange={e=>patch({usdRates:{...draft.usdRates!,[key]:Number(e.target.value)}})}/>
              </label>
            ) : <><label>Price in LKR (blank for enquiries)
              <input type="number" min="0.01" step="0.01" value={draft.price??''} onChange={e=>patch({price:e.target.value?Number(e.target.value):null})}/>
            </label>
            <label>Price basis<select value={draft.priceUnit} onChange={e=>patch({priceUnit:e.target.value as Trek['priceUnit']})}>
              {['per person','per group','per package'].map(v=><option key={v}>{v}</option>)}
            </select></label></>}
          </div>
          <h3>Photos</h3>
          <p>The first photo is the cover. Removing a photo detaches it from this trek. Stored files are retained.</p>
          <label>Upload photos (up to 12, 5 MB each)
            <input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={e=>{void upload(Array.from(e.target.files??[]));e.target.value=''}}/>
          </label>
          {draft.images.map((url,i)=><div key={url} className={styles.row}>
            <img src={url} alt={'Trek photo '+(i+1)}/>
            {i===0 ? 'Cover' : <button type="button" onClick={()=>patch({images:move(draft.images,i,0)})}>Make cover</button>}
            <button type="button" onClick={()=>patch({images:draft.images.filter((_,j)=>i!==j)})}>Remove</button>
          </div>)}
          {(Object.keys(lists) as (keyof typeof lists)[]).map(k=>{
            const items=draft[k];
            return <section key={k}>
              <h3>{lists[k]}</h3>
              {items.map((text,i)=><div className={styles.point} key={i}>
                <textarea aria-label={lists[k]+' '+(i+1)} required maxLength={500} rows={2} value={text} onChange={e=>patch({[k]:items.map((v,j)=>j===i?e.target.value:v)})}/>
                <button type="button" aria-label={'Remove '+lists[k]+' '+(i+1)} onClick={()=>patch({[k]:items.filter((_,j)=>j!==i)})}>Remove</button>
              </div>)}
              <button type="button" disabled={items.length>=50} onClick={()=>patch({[k]:[...items,'']})}>+ Add point</button>
            </section>
          })}
        </>}
      </fieldset>
      <div className={styles.bar}>
        {feedback}
        <div className={styles.row}>
          <button type="submit" className="btn gold" disabled={pending || conflict}>{pending?'Working…':'Save changes'}</button>
          <button type="button" disabled={pending} onClick={close}>Cancel</button>
        </div>
      </div>
    </form>}
  </div>;
}
