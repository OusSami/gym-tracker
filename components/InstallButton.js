import { appIcon } from '../lib/theme'
import { useState, useEffect } from 'react'

// Install-as-app button. Chrome/Edge/Android: real install prompt. iPhone/iPad: short how-to.
export default function InstallButton({ compact }) {
  const [evt, setEvt] = useState(null)
  const [installed, setInstalled] = useState(false)
  const [ios, setIos] = useState(false)
  const [help, setHelp] = useState(false)

  useEffect(() => {
    try {
      const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone
      if (standalone) { setInstalled(true); return }
      setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
      if (window.__gtInstall) setEvt(window.__gtInstall)
      const on = e => { e.preventDefault(); window.__gtInstall = e; setEvt(e) }
      const done = () => { setInstalled(true); window.__gtInstall = null }
      window.addEventListener('beforeinstallprompt', on)
      window.addEventListener('appinstalled', done)
      return () => { window.removeEventListener('beforeinstallprompt', on); window.removeEventListener('appinstalled', done) }
    } catch (e) {}
  }, [])

  if (installed) return null

  const click = async () => {
    if (evt) { try { evt.prompt(); await evt.userChoice } catch (e) {} setEvt(null); window.__gtInstall = null }
    else setHelp(true)
  }

  return (
    <>
      <button onClick={click} style={{width:'100%',display:'flex',alignItems:'center',gap:12,padding:compact?'10px 14px':'14px 16px',marginBottom:14,background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.12)',borderRadius:14,color:'#fff',cursor:'pointer',textAlign:'left',fontFamily:"'DM Sans',sans-serif"}}>
        <img src={appIcon()} alt="" style={{width:compact?34:42,height:compact?34:42,borderRadius:10}}/>
        <div style={{flex:1}}>
          <div style={{fontWeight:700,fontSize:'.9rem'}}>Install the app</div>
          <div style={{fontSize:'.7rem',color:'rgba(255,255,255,0.45)'}}>Home screen icon, works offline</div>
        </div>
        <span style={{fontSize:'.78rem',fontWeight:700,padding:'6px 14px',borderRadius:20,background:'#fff',color:'#000'}}>Install</span>
      </button>
      {help&&(
        <div onClick={()=>setHelp(false)} style={{position:'fixed',inset:0,zIndex:9999,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'flex-end',justifyContent:'center'}}>
          <div onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:480,background:'#14161b',borderRadius:'20px 20px 0 0',padding:'22px 20px calc(24px + env(safe-area-inset-bottom))',color:'#fff'}}>
            <div style={{fontWeight:800,fontSize:'1.05rem',marginBottom:12}}>Add to Home Screen</div>
            {ios ? (
              <ol style={{paddingLeft:20,lineHeight:1.9,fontSize:'.9rem',color:'rgba(255,255,255,0.8)',margin:0}}>
                <li>Open this page in <b>Safari</b></li>
                <li>Tap the <b>Share</b> button (square with an arrow)</li>
                <li>Tap <b>Add to Home Screen</b>, then <b>Add</b></li>
              </ol>
            ) : (
              <ol style={{paddingLeft:20,lineHeight:1.9,fontSize:'.9rem',color:'rgba(255,255,255,0.8)',margin:0}}>
                <li>Open the browser menu (<b>⋮</b>)</li>
                <li>Tap <b>Install app</b> or <b>Add to Home screen</b></li>
              </ol>
            )}
            <button onClick={()=>setHelp(false)} style={{marginTop:18,width:'100%',padding:'12px',borderRadius:12,border:'none',background:'#fff',color:'#000',fontWeight:700,cursor:'pointer'}}>Got it</button>
          </div>
        </div>
      )}
    </>
  )
}
