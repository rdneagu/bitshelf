import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Library,Heart,History,Search,ChevronLeft,ChevronRight,Play,ArrowLeft,Maximize,Gamepad2,Sparkles} from 'lucide-react'
import {games} from './games'
import './style.css'

const tabs=[['Library',Library],['Favourites',Heart],['Recent',History]]
function saved(key){
 try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}
}
function useList(key){
 const [ids,set]=useState(()=>saved(key))
 return [ids,list=>{set(list);try{localStorage.setItem(key,JSON.stringify(list))}catch{}}]
}
function Art({game}){
 const [src,set]=useState('')
 useEffect(()=>{
   let current=true
   fetch('./games/'+game.id+'.json').then(r=>r.json()).then(data=>{if(current)set(data)}).catch(()=>{})
   return ()=>{current=false}
 },[game])
 return src?<img className={game.id} src={src} alt=""/>:<Gamepad2 size={48}/>
}
function Player({game}){
 const [exit,setExit]=useState(false)
 const frame=React.useRef()
 function start(){
   const doc=frame.current.contentDocument
   const boot=doc.getElementById('boot')
   if(boot){frame.current.contentWindow.focus();boot.click()}
 }
 return <div className="player">
   <div className="toolbar"><button onClick={()=>setExit(true)}><ArrowLeft/> Library</button><strong>{game.name}</strong>
   <span>{game.help}</span>
   {document.fullscreenEnabled&&<button aria-label="Toggle fullscreen" onClick={()=>document.fullscreenElement?document.exitFullscreen():frame.current.requestFullscreen()}><Maximize/></button>}</div>
   <iframe ref={frame} src={'./games/'+game.id+'/index.html'} title={game.name} onLoad={start} allow="autoplay; fullscreen" allowFullScreen/>
   {exit&&<div className="shade"><div role="dialog" aria-modal="true"><h2>Leave {game.name}?</h2><p>Unsaved progress will be lost.</p><button autoFocus onClick={()=>{setExit(false);frame.current.focus()}}>Keep playing</button> <button className="primary" onClick={()=>history.state?.player?history.back():location.replace(location.href.split("#")[0])}>Leave game</button></div></div>}
 </div>
}
function App(){
 const [active,setActive]=useState(null)
 const [tab,setTab]=useState('Library')
 const [query,setQuery]=useState('')
 const [slide,setSlide]=useState(0)
 const [fav,setFav]=useList('bitshelf-favourites')
 const [recent,setRecent]=useList('bitshelf-recent')
 const [genre,setGenre]=useState('All genres')
 const [scroll,setScroll]=useState(0)
 useEffect(()=>{
   const sync=()=>setActive(games.find(g=>location.hash==='#play/'+g.id))
   sync();addEventListener('popstate',sync)
   return ()=>removeEventListener('popstate',sync)
 },[])
 useEffect(()=>{if(!active)window.scrollTo(0,scroll)},[active])
 function play(g){
   setRecent([g.id,...recent.filter(id=>id!==g.id)])
   setScroll(window.scrollY)
   history.pushState({player:true},'','#play/'+g.id)
   setActive(g)
 }
 function choose(t){setTab(t);setQuery('');setGenre('All genres')}
 function like(g){
   const yes=fav.includes(g.id)
   return <button className="like" aria-label={'Favourite '+g.name} aria-pressed={yes} onClick={()=>setFav(yes?fav.filter(id=>id!==g.id):[...fav,g.id])}><Heart fill={yes?'currentColor':'none'}/></button>
 }
 if(active)return <Player game={active}/>
 const list=(tab==='Recent'?recent.map(id=>games.find(g=>g.id===id)).filter(Boolean):games.slice(1).concat(games[0]))
 .filter(g=>(tab!=='Favourites'||fav.includes(g.id))&&(genre==='All genres'||genre===g.genre)&&g.name.toLowerCase().includes(query.toLowerCase().trim()))
 const g=games[slide]
 return <>
 <header><div className="wrap top">
  <button className="brand" onClick={()=>{choose('Library');setSlide(0)}}><svg viewBox="0 0 13 10" fill="currentColor" width="39" aria-hidden="true"><path fillRule="evenodd" d="M2 0h2v1H2zm7 0h2v1H9zM4 1h1v1H4zm4 0h1v1H8zM2 2h9v1h1v1h1v4h-2V6h-1v2H3V6H2v2H0V4h1V3h1zM3 4v1h2V4zm5 0v1h2V4zM3 8v1H1v1h3V8zm6 0v2h3V9h-2V8z"/></svg>BitShelf</button>
  <nav>{tabs.map(([t,Icon])=><button key={t} aria-pressed={tab===t} onClick={()=>choose(t)}><Icon/>{t}</button>)}</nav>
  <label><Search/><input type="search" placeholder="Search" aria-label="Search games" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 </div></header>
 <main className="wrap">
 {tab==='Library'&&!query&&genre==='All genres'&&<section className={'hero h'+slide}>
  <div className="back" key={g.id}><Art game={g}/></div>
  <div className="intro"><small><Sparkles/> Featured game</small><h1>{g.name}</h1>
  <p>{g.description}</p><div className="actions"><button className="primary" onClick={()=>play(g)}><Play fill="currentColor"/> Play now</button>{like(g)}</div></div>
  <div className="slides"><button aria-label="Previous game" onClick={()=>setSlide((slide+games.length-1)%games.length)}><ChevronLeft/></button>
  {games.map((s,i)=><button key={s.id} className="dot" aria-label={'Feature '+s.name} aria-pressed={i===slide} onClick={()=>setSlide(i)}/>)}
  <button aria-label="Next game" onClick={()=>setSlide((slide+1)%games.length)}><ChevronRight/></button></div>
 </section>}
 <div className="heading"><h2>{query?'Search results':tab==='Library'?'All games':tab}<b>{list.length}</b></h2>
 <select value={genre} aria-label="Filter by genre" onChange={e=>setGenre(e.target.value)}>{['All genres',...new Set(games.map(x=>x.genre))].map(t=><option key={t}>{t}</option>)}</select></div>
 <div className="grid">{list.map(game=><article key={game.id}>
 <button className="card" onClick={()=>play(game)}><div className="art"><Art game={game}/><span><Play fill="currentColor"/></span></div>
 <div className="caption"><strong>{game.name}</strong><em>{game.genre} <i/> MS-DOS</em></div></button>{like(game)}</article>)}</div>
 {!list.length&&<div className="empty"><Gamepad2 size={48}/><h2>{query||genre!=='All genres'?'No matching games':tab==='Recent'?'No games played yet':'Tap a heart to save a favourite'}</h2><button className="primary" onClick={()=>choose('Library')}>Show all games</button></div>}
 </main></>
}
createRoot(document.getElementById('root')).render(<App/>)
