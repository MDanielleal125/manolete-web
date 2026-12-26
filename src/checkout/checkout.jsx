import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {QRCodeSVG} from 'qrcode.react';
import {mapsUrl, cop, extraLabel, variants, message, whatsapp, seal, putDraft, getDraft, handoffUrl, parseHandoff, makeOrder, reference} from './core.mjs';
const drafts=new Map();
function draftFor(order,catalog){
  const cached=drafts.get(order.id);
  if(cached && Date.now()-cached.at < 15*60*1000) return cached.promise;
  const promise=seal(order,catalog);
  drafts.set(order.id,{at:Date.now(),promise});
  promise.catch(()=>drafts.delete(order.id));
  return promise;
}

class QRBoundary extends React.Component {
  state={error:false};
  static getDerivedStateFromError(){return {error:true}}
  render(){return this.state.error ? <p role="alert">El pedido es demasiado extenso para este QR. Usa las alternativas.</p> : this.props.children}
}
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  const el=document.createElement('textarea');el.value=text;el.style.position='fixed';el.style.opacity='0';document.body.append(el);el.select();
  const ok=document.execCommand('copy');el.remove();if(!ok) throw Error('No se pudo copiar.');
}
function Checkout({order,catalog,onEdit}) {
  const config=window.ManoleteCheckoutConfig;
  const mobile=window.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const smartAvailable=Boolean(config.databaseURL);
  const [strategy,setStrategy]=useState(smartAvailable && config.strategy==='firebase'?'firebase':'direct');
  const [qr,setQr]=useState(''),[state,setState]=useState('loading'),[notice,setNotice]=useState('');
  const draft=useRef(null);
  const text=message(order,catalog), wa=whatsapp(config.phone,text);
  const point=order.details.point;


  const web='https://web.whatsapp.com/send?phone='+config.phone+'&text='+encodeURIComponent(text);
  useEffect(()=>{
    let active=true;setQr('');setNotice('');setState('loading');
    async function prepare(){
      try {
        if(mobile){if(active)setState('ready');return}
        let value=wa;
        if(strategy==='firebase'){
          if(!draft.current) draft.current=draftFor(order,catalog);
          const sealed=await draft.current;
          if(!active) return;
          await putDraft(config.databaseURL,sealed);
          value=handoffUrl(window.location.href,sealed.token,sealed.key);
        }
        if(value.length>2200) throw Error('El enlace es demasiado largo para un QR cómodo de escanear. Copia el pedido o usa Firebase si está disponible.');
        if(active){setQr(value);setState('ready')}
      } catch(e){if(active){setState('error');setNotice(e.message||'No se pudo generar el QR.')}}
    }
    prepare();return ()=>{active=false};
  },[strategy]);
  async function copy(){try{await copyText(text);setNotice('Pedido copiado.')}catch{setNotice('No se pudo copiar. Selecciona el resumen del pedido.')}} 
  return <div className="checkout-panel">
    <p className="mini">Referencia {reference(order.id)}</p>
    <ul className="checkout-summary">{order.lines.map((l,i)=><li key={i}><b>{l.q} × {catalog[l.id].name}</b>
      {variants(catalog[l.id])[l.opt][0]!=='Única' && ' · '+variants(catalog[l.id])[l.opt][0]}
      {l.flavor && ' · '+l.flavor}
      {l.extras?.length>0 && <small>Complementos por unidad · {l.extras.map(e=>extraLabel(e,catalog)).join(', ')}</small>}
      {l.n && <small>{l.n}</small>}</li>)}</ul>
    <p><b>Subtotal {cop(order.subtotal)} COP</b></p>
    {order.details.tipo==='Domicilio' && <p className="mini">Domicilio pendiente de confirmación.</p>}
    {point && <div className="pin-review">
      <a href={mapsUrl(point)} target="_blank" rel="noreferrer">Ver punto en Google Maps ↗</a>
      <small>La ubicación va en el mismo mensaje del pedido.</small>
    </div>}
    {mobile ? <>
      <p>Abre WhatsApp, revisa el mensaje y envíalo al restaurante.</p>
      <a className="cta green wide" href={wa} target="_blank" rel="noopener noreferrer" onClick={()=>setNotice('Revisa y envía el mensaje en WhatsApp. El pedido sigue pendiente de confirmación.')}>Abrir WhatsApp</a>
    </> : <>
      <p>Escanea el código con la cámara del celular para continuar.</p>
      {smartAvailable && <label>Tipo de QR<select value={strategy} onChange={e=>setStrategy(e.target.value)}>
        <option value="direct">Directo a WhatsApp</option><option value="firebase">Pedido temporal en Firebase</option>
      </select></label>}
      <p className="mini">{strategy==='direct'?'El QR contiene el mensaje completo, incluidos tus datos. Compártelo solo con personas de confianza.':'El enlace permite acceder al borrador cifrado durante 15 minutos. Compártelo solo con tu celular.'}</p>
      {state==='loading' && <p role="status">Preparando código QR…</p>}
      {state==='ready' && qr && <QRBoundary key={qr}><div className="checkout-qr"><QRCodeSVG value={qr} size={260} level="M" marginSize={4} title="Código QR para continuar el pedido"/></div></QRBoundary>}
      <a className="cta green wide" href={web} target="_blank" rel="noopener noreferrer">Abrir WhatsApp Web</a>
    </>}
    <button type="button" className="wide" onClick={copy}>Copiar pedido</button>
    <button type="button" className="wide" onClick={()=>setTimeout(onEdit,0)}>Editar datos</button>
    {notice && <p role="status" className="mini">{notice}</p>}
    <p className="mini">Generar o escanear el QR no envía ni confirma el pedido. Manolete debe confirmar disponibilidad y total.</p>
  </div>;
}
let root;
window.ManoleteCheckout={
  makeOrder, mapsUrl,
  mount(el,opts){if(root)root.unmount();root=createRoot(el);root.render(<Checkout {...opts}/>);},
  unmount(){if(root){root.unmount();root=null;}},
  async recover(hash,catalog){
    const config=window.ManoleteCheckoutConfig;
    if(!config.databaseURL) throw Error('La recuperación de pedidos no está configurada.');
    const {token,key}=parseHandoff(hash);
    return getDraft(config.databaseURL,token,key,catalog);
  }
};
