import {useState} from "react";
import {BookOpen,FileText,Search,Sparkles,UploadCloud,MessageSquareText,ShieldCheck,ArrowUpRight,Plus,Menu} from "lucide-react";

const starterFiles=[
 {name:"Project proposal.pdf",meta:"PDF · Example document",kind:"PDF"},
 {name:"Research notes.txt",meta:"TXT · Example document",kind:"TXT"},
 {name:"Product handbook.pdf",meta:"PDF · Example document",kind:"PDF"}
];

export default function App(){
 const [question,setQuestion]=useState("");
 const [files,setFiles]=useState(starterFiles);
 const [notice,setNotice]=useState("Workspace ready. Upload a document to begin.");
 const [menuOpen,setMenuOpen]=useState(false);

 function upload(event){
  const selected=Array.from(event.target.files||[]);
  if(!selected.length)return;
  setFiles(current=>[...current,...selected.map(file=>({name:file.name,meta:`${Math.ceil(file.size/1024)} KB · Selected`,kind:file.name.split(".").pop()?.toUpperCase()||"FILE",file}))]);
  setNotice("Files selected in the browser. Connect the backend upload API to process and index them.");
  event.target.value="";
 }
 async function ask(event){
  event.preventDefault();
  if(!question.trim())return;
  try{
   const response=await fetch("/api/health");
   if(!response.ok)throw new Error("API unavailable");
   setNotice("Backend is reachable. Question-answer and citation endpoints are being implemented.");
  }catch{
   setNotice("Backend is not running yet. Start the Spring Boot API on port 8080.");
  }
 }
 return <div className="shell">
  <aside className={menuOpen?"sidebar open":"sidebar"}>
   <a className="brand" href="#"><span className="brand-mark"><BookOpen size={20}/></span><span>CiteWise<small>DOCUMENT INTELLIGENCE</small></span></a>
   <div className="side-label">WORKSPACE</div>
   <button className="nav active"><MessageSquareText size={17}/>Ask documents</button>
   <button className="nav"><FileText size={17}/>My library <span className="count">{files.length}</span></button>
   <div className="side-bottom"><div className="privacy"><ShieldCheck size={18}/><span><b>Your sources stay yours</b><small>Answers grounded in your files</small></span></div><div className="profile"><span className="avatar">CW</span><span><b>My workspace</b><small>Document assistant</small></span></div></div>
  </aside>
  <main className="main">
   <header className="topbar"><button className="mobile-menu" onClick={()=>setMenuOpen(!menuOpen)}><Menu size={19}/></button><div>Workspace <span>/</span> <b>Ask documents</b></div><div className="top-status"><i/>Workspace ready <button><Plus size={17}/></button></div></header>
   <section className="hero"><div className="eyebrow"><Sparkles size={14}/> YOUR DOCUMENTS, UNDERSTOOD</div><h1>Answers you can <em>verify.</em></h1><p>Ask questions across your documents. Get clear answers with citations that take you straight to the source.</p>
    <form className="askbox" onSubmit={ask}><Search size={19}/><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ask anything about your documents…"/><button>Ask CiteWise <ArrowUpRight size={16}/></button></form>
    <div className="suggestions"><span>TRY ASKING</span>{["Summarize the key points","What are the deadlines?","Compare the main findings"].map(item=><button key={item} onClick={()=>setQuestion(item)}>{item}</button>)}</div>
   </section>
   <section className="grid">
    <div className="library"><div className="section-head"><div><span className="eyebrow muted">YOUR KNOWLEDGE BASE</span><h2>Document library</h2></div><label className="upload"><UploadCloud size={16}/>Add documents<input type="file" accept=".pdf,.txt,.doc,.docx" multiple onChange={upload}/></label></div>
     <div className="files">{files.map((file,index)=><div className="file-row" key={file.name+index}><span className="file-icon"><FileText size={19}/></span><span className="file-info"><b>{file.name}</b><small>{file.meta}</small></span><span className="file-state"><i/>Ready</span></div>)}</div>
     <div className="library-foot">{files.length} files in this workspace <span>PDF · TXT · DOCX</span></div>
    </div>
    <aside className="right-col"><div className="trust"><span className="trust-icon"><ShieldCheck size={19}/></span><h3>Every answer has a source.</h3><p>CiteWise is designed to show where information comes from. No made-up page numbers or unsupported claims.</p><div className="trust-foot">● SOURCE-TRACEABLE BY DESIGN</div></div>
     <div className="how"><span className="eyebrow muted">HOW IT WORKS</span><h3>From file to insight</h3>{[["01","Upload","Add PDFs and documents"],["02","Retrieve","Find the most relevant passages"],["03","Verify","Read answers with citations"]].map(step=><div className="step" key={step[0]}><b>{step[0]}</b><span><strong>{step[1]}</strong><small>{step[2]}</small></span></div>)}</div>
    </aside>
   </section>
   <div className="notice"><i/>{notice}</div><footer>© 2026 CiteWise <span>Built for answers you can trust.</span></footer>
  </main>
 </div>;
}
