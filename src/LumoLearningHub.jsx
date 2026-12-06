import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import { BookOpen, FileText, Headphones, Video, Search, Download, Clock3, CheckCircle2, Upload, GraduationCap, Library, Brain, ChevronRight, ArrowLeft, Send, Award, Plus, Timer, Target, NotebookPen, ListChecks, Play, Pause, RotateCcw } from 'lucide-react'

const kindLabel = { course:'Cours', worksheet:'Fiche / exercice', book:'Livre', novel:'Roman', video:'Vidéo', audio:'Audio', reference:'Référence' }
const kindIcon = { course:BookOpen, worksheet:FileText, book:BookOpen, novel:Library, video:Video, audio:Headphones, reference:GraduationCap }

export default function LumoLearningHub({ school, students = [], homework = [], isParent = false }) {
  const [tab,setTab]=useState('library')
  const [resources,setResources]=useState([])
  const [exercises,setExercises]=useState([])
  const [selectedExercise,setSelectedExercise]=useState(null)
  const [questions,setQuestions]=useState([])
  const [answers,setAnswers]=useState({})
  const [result,setResult]=useState(null)
  const [selectedStudent,setSelectedStudent]=useState(students[0]?.id||'')
  const [submissions,setSubmissions]=useState([])
  const [query,setQuery]=useState('')
  const [kind,setKind]=useState('all')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const studyStorageKey='lumo-study-'+school.id+'-'+(currentStudent?.id||'student')
  const readStudyData=()=>{try{return JSON.parse(window.localStorage.getItem(studyStorageKey)||'{}')}catch{return {}}}
  const [studyTasks,setStudyTasks]=useState(()=>readStudyData().tasks||[])
  const [studyNote,setStudyNote]=useState(()=>readStudyData().note||'')
  const [newStudyTask,setNewStudyTask]=useState('')
  const [focusSeconds,setFocusSeconds]=useState(25*60)
  const [focusRunning,setFocusRunning]=useState(false)
  const [focusMode,setFocusMode]=useState('focus')
  useEffect(()=>{
    const data=readStudyData()
    setStudyTasks(Array.isArray(data.tasks)?data.tasks:[])
    setStudyNote(typeof data.note==='string'?data.note:'')
  },[studyStorageKey])
  useEffect(()=>{
    if(!focusRunning)return
    const timer=window.setInterval(()=>setFocusSeconds(value=>{
      if(value<=1){setFocusRunning(false);return 0}
      return value-1
    }),1000)
    return ()=>window.clearInterval(timer)
  },[focusRunning])
  function saveStudyData(tasks=studyTasks,note=studyNote){
    try{window.localStorage.setItem(studyStorageKey,JSON.stringify({tasks,note,updatedAt:new Date().toISOString()}))}catch{}
  }
  function addStudyTask(e){
    e.preventDefault()
    const title=newStudyTask.trim()
    if(!title)return
    const next=[...studyTasks,{id:Date.now().toString(),title,done:false}]
    setStudyTasks(next);saveStudyData(next,studyNote);setNewStudyTask('')
  }
  function toggleStudyTask(id){
    const next=studyTasks.map(task=>task.id===id?{...task,done:!task.done}:task)
    setStudyTasks(next);saveStudyData(next,studyNote)
  }
  function deleteStudyTask(id){
    const next=studyTasks.filter(task=>task.id!==id)
    setStudyTasks(next);saveStudyData(next,studyNote)
  }
  function updateStudyNote(value){setStudyNote(value);saveStudyData(studyTasks,value)}
  const focusClock=String(Math.floor(focusSeconds/60)).padStart(2,'0')+':'+String(focusSeconds%60).padStart(2,'0')
  const [submissionText,setSubmissionText]=useState({})
  const [submissionFiles,setSubmissionFiles]=useState({})
  const classLabels=useMemo(()=>[...new Set(students.map(s=>s.class_label).filter(Boolean))],[students])
  const currentStudent=students.find(s=>s.id===selectedStudent)||students[0]||null
  const load=useCallback(async()=>{
    setError('')
    const schoolScope=await supabase.from('learning_resources')
      .select('id,school_id,title,description,resource_type,subject_label,class_label,author_name,language_code,content_path,external_url,cover_path,is_premium,created_at')
      .eq('is_published',true)
      .or('school_id.is.null,school_id.eq.'+school.id)
      .order('created_at',{ascending:false}).limit(200)
    if(schoolScope.error){setError(schoolScope.error.message);return}
    const ex=await supabase.from('learning_exercises')
      .select('id,title,description,class_label,subject_label,created_at')
      .eq('school_id',school.id).eq('is_published',true).order('created_at',{ascending:false}).limit(100)
    if(ex.error){setError(ex.error.message);return}
    setResources(schoolScope.data||[])
    setExercises((ex.data||[]).filter(x=>!classLabels.length||classLabels.includes(x.class_label)))
    if(!isParent&&currentStudent){
      const {data,error:e}=await supabase.from('school_homework_submissions')
        .select('id,homework_id,student_id,submitted_at,status,teacher_feedback,score,max_score')
        .eq('school_id',school.id).eq('student_id',currentStudent.id)
      if(e)setError(e.message);else setSubmissions(data||[])
    }
  },[school.id,isParent,currentStudent?.id,classLabels.join('|')])
  useEffect(()=>{load()},[load])
  useEffect(()=>{if(students.length&&!students.some(s=>s.id===selectedStudent))setSelectedStudent(students[0].id)},[students,selectedStudent])
  const filteredResources=resources.filter(r=>
    (kind==='all'||r.resource_type===kind)
    && (!query||[r.title,r.description,r.subject_label,r.author_name].filter(Boolean).join(' ').toLowerCase().includes(query.toLowerCase()))
    && (!r.class_label||!classLabels.length||classLabels.includes(r.class_label))
  )
  async function openResource(resource){
    if(resource.external_url){window.open(resource.external_url,'_blank','noopener,noreferrer');return}
    if(!resource.content_path)return
    const {data,error:e}=await supabase.storage.from('lumo-learning-files').createSignedUrl(resource.content_path,3600)
    if(e){setError(e.message);return}
    if(data?.signedUrl)window.open(data.signedUrl,'_blank','noopener,noreferrer')
  }
  async function openExercise(exercise){
    setError('');setResult(null);setAnswers({});setBusy(true)
    try{
      const {data,error:e}=await supabase.from('learning_exercise_questions')
        .select('id,prompt,question_type,options,points,position')
        .eq('exercise_id',exercise.id).order('position')
      if(e)throw e
      setQuestions(data||[]);setSelectedExercise(exercise);setTab('exercise')
    }catch(err){setError(err.message||'Impossible de charger cet exercice.')}
    finally{setBusy(false)}
  }
  async function submitExercise(){
    if(!selectedExercise||!currentStudent||isParent)return
    setBusy(true);setError('')
    try{
      const {data,error:e}=await supabase.rpc('grade_lumo_exercise',{p_exercise_id:selectedExercise.id,p_answers:answers})
      if(e)throw e
      setResult(data);setNotice('Exercice corrigé et résultat enregistré.')
    }catch(err){setError(err.message||'Correction automatique impossible.')}
    finally{setBusy(false)}
  }
  async function submitHomework(item){
    if(!currentStudent||isParent)return
    setBusy(true);setError('');setNotice('')
    let path=null
    try{
      const file=submissionFiles[item.id]
      const response=(submissionText[item.id]||'').trim()
      if(!file&&!response)throw new Error('Ajoute un fichier ou saisis ta réponse avant de remettre le devoir.')
      if(file){
        if(file.size>20*1024*1024)throw new Error('Le fichier ne doit pas dépasser 20 Mo.')
        const ext=(file.name.split('.').pop()||'file').toLowerCase().replace(/[^a-z0-9]/g,'')
        path=school.id+'/'+currentStudent.id+'/'+item.id+'/'+Date.now()+'.'+ext
        const {error:up}=await supabase.storage.from('lumo-learning-files').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false})
        if(up)throw up
      }
      const {error:e}=await supabase.from('school_homework_submissions').upsert({
        homework_id:item.id,school_id:school.id,student_id:currentStudent.id,
        submission_path:path,response_text:response||null,status:'submitted'
      },{onConflict:'homework_id,student_id'})
      if(e)throw e
      setNotice('Ton devoir a été remis à ton enseignant.')
      setSubmissionText(v=>({...v,[item.id]:''}))
      setSubmissionFiles(v=>({...v,[item.id]:null}))
      await load()
    }catch(err){if(path)await supabase.storage.from('lumo-learning-files').remove([path]);setError(err.message||'Remise du devoir impossible.')}
    finally{setBusy(false)}
  }
  const statusText=s=>s==='reviewed'?'Corrigé':s==='returned'?'À reprendre':'Remis'
  return <section className="mt-5 space-y-4">
    <div className="overflow-hidden rounded-3xl bg-[#101c35] p-5 text-white md:p-7">
      <div className="flex items-center gap-2 text-cyan-200"><Library size={18}/><span className="text-[10px] font-black uppercase tracking-[.2em]">LUMO LEARNING HUB</span></div>
      <h2 className="mt-2 text-2xl font-black md:text-3xl">Apprendre au-delà de la salle de classe.</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Cours, livres, romans, devoirs et exercices interactifs réunis dans une bibliothèque numérique.</p>
      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-white/10 p-3"><BookOpen size={18}/><strong className="mt-2 block text-lg">{resources.length}</strong><span className="text-[10px] text-slate-300">Ressources</span></div>
        <div className="rounded-xl bg-white/10 p-3"><Brain size={18}/><strong className="mt-2 block text-lg">{exercises.length}</strong><span className="text-[10px] text-slate-300">Exercices</span></div>
        <div className="rounded-xl bg-white/10 p-3"><FileText size={18}/><strong className="mt-2 block text-lg">{homework.length}</strong><span className="text-[10px] text-slate-300">Devoirs</span></div>
      </div>
    </div>
    <div className="flex flex-wrap gap-2">
      <button onClick={()=>{setTab('library');setSelectedExercise(null)}} className={'rounded-xl px-4 py-2.5 text-xs font-bold '+(tab==='library'?'bg-violet-700 text-white':'border border-slate-200 bg-white')}>Bibliothèque</button>
      <button onClick={()=>{setTab('homework');setSelectedExercise(null)}} className={'rounded-xl px-4 py-2.5 text-xs font-bold '+(tab==='homework'?'bg-violet-700 text-white':'border border-slate-200 bg-white')}>Devoirs</button>
      <button onClick={()=>{setTab('exercises');setSelectedExercise(null)}} className={'rounded-xl px-4 py-2.5 text-xs font-bold '+(['exercises','exercise'].includes(tab)?'bg-violet-700 text-white':'border border-slate-200 bg-white')}>Exercices interactifs</button>
      <button onClick={()=>{setTab('study');setSelectedExercise(null)}} className={'rounded-xl px-4 py-2.5 text-xs font-bold '+(tab==='study'?'bg-violet-700 text-white':'border border-slate-200 bg-white')}>Mon organisation</button>
    </div>
    {error&&<div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    {notice&&<div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
    {tab==='library'&&<div className="lumo-panel">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-black">Bibliothèque numérique</h3><p className="mt-1 text-xs text-slate-500">Les contenus sont filtrés selon la classe de ton espace scolaire.</p></div><div className="relative min-w-[180px] flex-1 sm:max-w-xs"><Search size={15} className="absolute left-3 top-3 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} className="field pl-9" placeholder="Rechercher un livre, un cours…"/></div></div>
      <div className="mt-4 flex flex-wrap gap-2">{[['all','Tout'],['course','Cours'],['worksheet','Fiches'],['book','Livres'],['novel','Romans'],['video','Vidéos'],['audio','Audio'],['reference','Références']].map(([v,l])=><button key={v} onClick={()=>setKind(v)} className={'rounded-full px-3 py-2 text-[11px] font-bold '+(kind===v?'bg-cyan-700 text-white':'bg-slate-100 text-slate-600')}>{l}</button>)}</div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filteredResources.map(r=>{const Icon=kindIcon[r.resource_type]||BookOpen;return <article key={r.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex h-28 items-center justify-center bg-gradient-to-br from-[#101c35] to-violet-800 text-white"><Icon size={34}/></div><div className="p-4"><div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-violet-700"><span>{kindLabel[r.resource_type]||'Ressource'}</span>{r.is_premium&&<span className="rounded-full bg-amber-100 px-2 py-1 text-amber-800">Collection premium incluse</span>}</div><h4 className="mt-2 font-black">{r.title}</h4><p className="mt-1 line-clamp-3 text-xs leading-5 text-slate-500">{r.description}</p><div className="mt-3 text-[10px] text-slate-400">{[r.author_name,r.subject_label,r.class_label].filter(Boolean).join(' · ')||'Collection LUMO'}</div><button onClick={()=>openResource(r)} className="primary mt-4 w-full"><Download size={14}/> Ouvrir la ressource</button></div></article>})}{!filteredResources.length&&<div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 sm:col-span-2 xl:col-span-3">Aucune ressource publiée ne correspond à cette recherche. Les contenus apparaîtront ici dès leur publication par LUMO ou l’établissement.</div>}</div>
    </div>}
    {tab==='homework'&&<div className="space-y-3">{students.length>1&&<label className="block text-xs font-bold text-slate-600">Dossier consulté<select className="field mt-1" value={selectedStudent} onChange={e=>setSelectedStudent(e.target.value)}>{students.map(s=><option key={s.id} value={s.id}>{s.first_name} {s.last_name} · {s.class_label}</option>)}</select></label>}{homework.map(h=>{const sub=submissions.find(s=>s.homework_id===h.id&&s.student_id===currentStudent?.id);return <article key={h.id} className="lumo-panel"><div className="flex flex-wrap items-center justify-between gap-2"><div className="text-[10px] font-bold uppercase tracking-wider text-violet-700">{h.class_label} · {h.subject_label}</div>{sub&&<span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">{statusText(sub.status)}</span>}</div><h3 className="mt-2 text-lg font-black">{h.title}</h3><p className="mt-1 text-xs text-slate-500">À remettre avant le {h.due_date||'—'}</p>{h.instructions&&<p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{h.instructions}</p>}{h.attachment_path&&<button onClick={async()=>{const {data,error:e}=await supabase.storage.from('lumo-learning-files').createSignedUrl(h.attachment_path,3600);if(e)setError(e.message);else window.open(data.signedUrl,'_blank','noopener,noreferrer')}} className="secondary mt-3"><Download size={14}/> Télécharger le document du professeur</button>}{sub?.teacher_feedback&&<div className="mt-3 rounded-xl bg-cyan-50 p-3 text-sm"><strong>Retour de l’enseignant</strong><p className="mt-1">{sub.teacher_feedback}</p>{sub.score!==null&&<b className="mt-2 block">{sub.score}/{sub.max_score}</b>}</div>}{!isParent&&<div className="mt-4 space-y-2 border-t border-slate-100 pt-4"><label className="block text-xs font-bold text-slate-600">Joindre ton travail (PDF, photo ou document · 20 Mo max)<input type="file" className="field mt-1" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp" onChange={e=>setSubmissionFiles(v=>({...v,[h.id]:e.target.files?.[0]||null}))}/></label><textarea rows="3" className="field" placeholder="Ou écris ta réponse ici…" value={submissionText[h.id]||''} onChange={e=>setSubmissionText(v=>({...v,[h.id]:e.target.value}))}/><button disabled={busy} onClick={()=>submitHomework(h)} className="primary w-full"><Upload size={14}/> Remettre mon devoir</button></div>}</article>})}{!homework.length&&<div className="lumo-panel py-8 text-center text-sm text-slate-500">Aucun devoir publié pour cette classe pour le moment.</div>}</div>}
    {tab==='exercises'&&<div className="space-y-3">{exercises.map(x=><article key={x.id} className="lumo-panel flex flex-wrap items-center justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-wider text-violet-700">{x.class_label} · {x.subject_label}</div><h3 className="mt-1 font-black">{x.title}</h3><p className="mt-1 text-xs text-slate-500">{x.description}</p></div><button disabled={busy} onClick={()=>openExercise(x)} className="primary">Commencer <ChevronRight size={15}/></button></article>)}{!exercises.length&&<div className="lumo-panel py-8 text-center text-sm text-slate-500">Aucun exercice interactif publié pour cette classe.</div>}</div>}
    {tab==='study'&&<div className="grid gap-4 lg:grid-cols-2">
      <section className="lumo-panel">
        <div className="flex items-center gap-2"><Timer size={19} className="text-violet-700"/><h3 className="font-black">Minuteur de concentration</h3></div>
        <p className="mt-1 text-xs text-slate-500">Travaille sans distraction, puis prends une courte pause.</p>
        <div className="my-5 text-center"><div className="text-5xl font-black tabular-nums text-[#101c35]">{focusClock}</div><div className="mt-2 text-xs font-semibold text-slate-500">{focusSeconds===0?'Session terminée':focusMode==='focus'?'Temps de travail':'Temps de pause'}</div></div>
        <div className="flex flex-wrap justify-center gap-2"><button onClick={()=>{setFocusMode('focus');setFocusSeconds(25*60);setFocusRunning(false)}} className="secondary text-xs">Travail · 25 min</button><button onClick={()=>{setFocusMode('break');setFocusSeconds(5*60);setFocusRunning(false)}} className="secondary text-xs">Pause · 5 min</button></div>
        <div className="mt-4 flex justify-center gap-2"><button onClick={()=>setFocusRunning(v=>!v)} disabled={focusSeconds===0} className="primary">{focusRunning?<Pause size={15}/>:<Play size={15}/>} {focusRunning?'Pause':'Démarrer'}</button><button onClick={()=>{setFocusRunning(false);setFocusSeconds(focusMode==='focus'?25*60:5*60)}} className="secondary"><RotateCcw size={15}/> Réinitialiser</button></div>
      </section>
      <section className="lumo-panel">
        <div className="flex items-center gap-2"><ListChecks size={19} className="text-violet-700"/><h3 className="font-black">Mon plan de révision</h3></div>
        <p className="mt-1 text-xs text-slate-500">Ajoute les matières et les tâches que tu veux terminer.</p>
        <form onSubmit={addStudyTask} className="mt-4 flex gap-2"><input className="field min-w-0 flex-1" value={newStudyTask} onChange={e=>setNewStudyTask(e.target.value)} placeholder="Ex. Réviser les équations"/><button className="primary shrink-0" disabled={!newStudyTask.trim()}><Plus size={15}/> Ajouter</button></form>
        <div className="mt-4 space-y-2">{studyTasks.map(task=><div key={task.id} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3"><input type="checkbox" checked={task.done} onChange={()=>toggleStudyTask(task.id)} className="h-4 w-4"/><span className={'min-w-0 flex-1 text-sm '+(task.done?'text-slate-400 line-through':'text-slate-700')}>{task.title}</span><button onClick={()=>deleteStudyTask(task.id)} className="px-2 text-xs font-bold text-rose-600">Retirer</button></div>)}{!studyTasks.length&&<p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">Ton planning est vide. Ajoute ta première tâche de révision.</p>}</div>
        <div className="mt-3 text-[11px] font-semibold text-slate-500">{studyTasks.filter(t=>t.done).length} / {studyTasks.length} tâche(s) terminée(s)</div>
      </section>
      <section className="lumo-panel lg:col-span-2">
        <div className="flex items-center gap-2"><NotebookPen size={19} className="text-violet-700"/><h3 className="font-black">Mon carnet de révision</h3></div>
        <p className="mt-1 text-xs text-slate-500">Note les formules, définitions, idées et points à revoir.</p>
        <textarea rows="5" className="field mt-3" value={studyNote} onChange={e=>updateStudyNote(e.target.value)} placeholder="Écris tes notes de cours ici…"/>
        <p className="mt-2 text-[10px] text-slate-400">Tes tâches et tes notes sont enregistrées sur cet appareil et dans ce navigateur. Elles ne sont pas visibles par les enseignants.</p>
      </section>
    </div>}
    {tab==='exercise'&&selectedExercise&&<div className="lumo-panel"><button onClick={()=>{setTab('exercises');setResult(null)}} className="secondary mb-4"><ArrowLeft size={14}/> Retour aux exercices</button><div className="text-[10px] font-bold uppercase tracking-wider text-violet-700">{selectedExercise.class_label} · {selectedExercise.subject_label}</div><h3 className="mt-1 text-xl font-black">{selectedExercise.title}</h3><p className="mt-2 text-sm text-slate-600">{selectedExercise.description}</p><div className="mt-5 space-y-4">{questions.map((q,i)=><section key={q.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><h4 className="font-bold">{i+1}. {q.prompt}</h4><span className="shrink-0 text-[10px] text-slate-400">{q.points} pt(s)</span></div>{q.question_type==='single_choice'?<div className="mt-3 space-y-2">{(q.options||[]).map((option,j)=><label key={j} className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input type="radio" name={q.id} checked={answers[q.id]===option} onChange={()=>setAnswers(v=>({...v,[q.id]:option}))}/>{option}</label>)}</div>:q.question_type==='true_false'?<div className="mt-3 flex gap-2">{['true','false'].map(v=><button key={v} onClick={()=>setAnswers(a=>({...a,[q.id]:v==='true'}))} className={'rounded-lg px-4 py-2 text-sm font-bold '+(answers[q.id]===(v==='true')?'bg-violet-700 text-white':'bg-slate-100')}>{v==='true'?'Vrai':'Faux'}</button>)}</div>:<input className="field mt-3" value={answers[q.id]||''} onChange={e=>setAnswers(v=>({...v,[q.id]:e.target.value}))} placeholder="Ta réponse"/>}</section>)}</div>{result?<div className="mt-5 rounded-2xl bg-emerald-50 p-4"><div className="flex items-center gap-2 text-emerald-800"><Award size={20}/><strong>Correction terminée</strong></div><div className="mt-2 text-3xl font-black text-emerald-900">{result.score}/{result.max_score}</div><div className="mt-3 space-y-2">{(result.feedback||[]).map((f,i)=><div key={f.question_id} className="rounded-lg bg-white p-3 text-xs"><div className="flex items-center gap-2">{f.correct?<CheckCircle2 size={15} className="text-emerald-600"/>:<Clock3 size={15} className="text-rose-600"/>}<b>{i+1}. {f.prompt}</b></div>{f.explanation&&<p className="mt-1 text-slate-500">{f.explanation}</p>}</div>)}</div></div>:<button disabled={busy||!questions.length||isParent} onClick={submitExercise} className="primary mt-5 w-full"><CheckCircle2 size={15}/> Corriger automatiquement</button>}</div>}
  </section>
}


export function LumoExerciseBuilder({school,assignments=[]}) {
  const classes=[...new Set(assignments.map(a=>a.class_label))].sort((a,b)=>a.localeCompare(b,'fr'))
  const [form,setForm]=useState({title:'',description:'',class_label:classes[0]||'',subject_label:assignments[0]?.subject_label||''})
  const [questions,setQuestions]=useState([{prompt:'',question_type:'single_choice',options:'',answer:'',explanation:'',points:'1'}])
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
  const subjects=[...new Set(assignments.filter(a=>a.class_label===form.class_label).map(a=>a.subject_label))]
  function updateQuestion(index,patch){setQuestions(items=>items.map((q,i)=>i===index?{...q,...patch}:q))}
  async function publish(e){
    e.preventDefault();setError('');setNotice('')
    if(!form.title.trim()||!form.class_label||!form.subject_label){setError('Complète le titre, la classe et la matière.');return}
    const payload=questions.map(q=>({...q,points:Number(q.points),options:q.question_type==='single_choice'?q.options.split('|').map(x=>x.trim()).filter(Boolean):[]}))
    if(payload.some(q=>!q.prompt.trim()||!q.answer.trim()||(q.question_type==='single_choice'&&(q.options.length<2||!q.options.includes(q.answer))))){setError('Vérifie chaque question : les QCM doivent avoir au moins deux choix et une bonne réponse parmi les choix.');return}
    setBusy(true)
    try{
      const {error:e}=await supabase.rpc('publish_lumo_exercise',{p_school_id:school.id,p_title:form.title.trim(),p_description:form.description.trim(),p_class_label:form.class_label,p_subject_label:form.subject_label,p_questions:payload})
      if(e)throw e
      setNotice('Exercice publié. Les élèves de la classe peuvent maintenant le réaliser et obtenir une correction automatique.')
      setForm(v=>({...v,title:'',description:''}))
      setQuestions([{prompt:'',question_type:'single_choice',options:'',answer:'',explanation:'',points:'1'}])
    }catch(err){setError(err.message||'Publication impossible.')}finally{setBusy(false)}
  }
  return <section className="lumo-panel mt-5">
    <div className="flex items-center gap-2"><Brain size={18} className="text-violet-700"/><h3 className="font-black">Créer un exercice interactif</h3></div>
    <p className="mt-1 text-xs text-slate-500">Les réponses correctes restent privées. LUMO effectue la correction sur le serveur.</p>
    {error&&<p className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
    {notice&&<p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{notice}</p>}
    {!assignments.length?<p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Aucune classe ou matière n’est encore attribuée à ce compte.</p>:<form onSubmit={publish} className="mt-4 space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-bold">Titre<input required className="field mt-1" value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} placeholder="Ex. Révision sur les fractions"/></label>
        <label className="text-xs font-bold">Classe<select className="field mt-1" value={form.class_label} onChange={e=>{const c=e.target.value;const sub=assignments.find(a=>a.class_label===c)?.subject_label||'';setForm(v=>({...v,class_label:c,subject_label:sub}))}}>{classes.map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="text-xs font-bold">Matière<select className="field mt-1" value={form.subject_label} onChange={e=>setForm(v=>({...v,subject_label:e.target.value}))}>{subjects.map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="text-xs font-bold">Description<input className="field mt-1" value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))} placeholder="Objectif de l’exercice"/></label>
      </div>
      {questions.map((q,i)=><div key={i} className="rounded-2xl border border-slate-200 p-4">
        <div className="mb-3 flex items-center justify-between"><strong className="text-sm">Question {i+1}</strong>{questions.length>1&&<button type="button" onClick={()=>setQuestions(v=>v.filter((_,n)=>n!==i))} className="text-xs font-bold text-rose-600">Supprimer</button>}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold sm:col-span-2">Consigne<textarea required rows="2" className="field mt-1" value={q.prompt} onChange={e=>updateQuestion(i,{prompt:e.target.value})}/></label>
          <label className="text-xs font-bold">Type<select className="field mt-1" value={q.question_type} onChange={e=>updateQuestion(i,{question_type:e.target.value,options:'',answer:''})}><option value="single_choice">QCM · choix unique</option><option value="true_false">Vrai ou faux</option><option value="short_text">Réponse courte exacte</option></select></label>
          <label className="text-xs font-bold">Points<input type="number" min="0.5" max="100" step="0.5" className="field mt-1" value={q.points} onChange={e=>updateQuestion(i,{points:e.target.value})}/></label>
          {q.question_type==='single_choice'&&<label className="text-xs font-bold sm:col-span-2">Choix séparés par le symbole |<input required className="field mt-1" value={q.options} onChange={e=>updateQuestion(i,{options:e.target.value})} placeholder="Option A | Option B | Option C"/></label>}
          <label className="text-xs font-bold">{q.question_type==='true_false'?'Bonne réponse':'Réponse correcte'}{q.question_type==='true_false'?<select className="field mt-1" value={q.answer} onChange={e=>updateQuestion(i,{answer:e.target.value})}><option value="">Choisir</option><option value="true">Vrai</option><option value="false">Faux</option></select>:<input required className="field mt-1" value={q.answer} onChange={e=>updateQuestion(i,{answer:e.target.value})} placeholder={q.question_type==='single_choice'?'Copier exactement un choix':'Réponse attendue'}/>}</label>
          <label className="text-xs font-bold">Explication après correction<input className="field mt-1" value={q.explanation} onChange={e=>updateQuestion(i,{explanation:e.target.value})} placeholder="Explication facultative"/></label>
        </div>
      </div>)}
      <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>setQuestions(v=>[...v,{prompt:'',question_type:'single_choice',options:'',answer:'',explanation:'',points:'1'}])} className="secondary"><Plus size={14}/> Ajouter une question</button><button disabled={busy} className="primary"><Send size={14}/>{busy?'Publication…':'Publier pour les élèves'}</button></div>
    </form>}
  </section>
}


export function LumoLibraryManager() {
  const [items,setItems]=useState([])
  const [file,setFile]=useState(null)
  const [cover,setCover]=useState(null)
  const [form,setForm]=useState({title:'',description:'',resource_type:'novel',subject_label:'Littérature',class_label:'',author_name:'',language_code:'fr',external_url:'',is_premium:true,is_published:false})
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
  const load=useCallback(async()=>{
    const {data,error:e}=await supabase.from('learning_resources').select('id,title,resource_type,author_name,is_premium,is_published,created_at').is('school_id',null).order('created_at',{ascending:false}).limit(100)
    if(e)setError(e.message);else setItems(data||[])
  },[])
  useEffect(()=>{load()},[load])
  async function save(e){
    e.preventDefault();setError('');setNotice('')
    if(!form.title.trim()||(!file&&!form.external_url.trim())){setError('Ajoute un titre et un fichier ou une adresse de ressource.');return}
    if(file&&file.size>20*1024*1024){setError('Le fichier principal ne doit pas dépasser 20 Mo.');return}
    if(cover&&cover.size>5*1024*1024){setError('La couverture ne doit pas dépasser 5 Mo.');return}
    setBusy(true);let contentPath=null,coverPath=null
    try{
      const {data:userData,error:userError}=await supabase.auth.getUser();if(userError)throw userError
      const stamp=Date.now()+'-'+Math.random().toString(36).slice(2)
      if(file){const ext=(file.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'');contentPath='global/'+stamp+'/content.'+ext;const {error:e}=await supabase.storage.from('lumo-learning-files').upload(contentPath,file,{contentType:file.type||'application/octet-stream',upsert:false});if(e)throw e}
      if(cover){const ext=(cover.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');coverPath='global/'+stamp+'/cover.'+ext;const {error:e}=await supabase.storage.from('lumo-learning-files').upload(coverPath,cover,{contentType:cover.type||'image/jpeg',upsert:false});if(e)throw e}
      const {error:e}=await supabase.from('learning_resources').insert({
        school_id:null,title:form.title.trim(),description:form.description.trim(),resource_type:form.resource_type,
        subject_label:form.subject_label.trim()||null,class_label:form.class_label.trim()||null,
        author_name:form.author_name.trim()||null,language_code:form.language_code,
        content_path:contentPath,external_url:form.external_url.trim()||null,cover_path:coverPath,
        is_premium:form.is_premium,is_published:form.is_published,created_by:userData.user.id
      })
      if(e)throw e
      setNotice('Ressource ajoutée au catalogue central LUMO.')
      setForm(v=>({...v,title:'',description:'',external_url:''}));setFile(null);setCover(null)
      await load()
    }catch(err){if(contentPath)await supabase.storage.from('lumo-learning-files').remove([contentPath]);if(coverPath)await supabase.storage.from('lumo-learning-files').remove([coverPath]);setError(err.message||'Ajout impossible.')}finally{setBusy(false)}
  }
  async function togglePublish(item){const {error:e}=await supabase.from('learning_resources').update({is_published:!item.is_published}).eq('id',item.id);if(e)setError(e.message);else{setNotice('Publication mise à jour.');await load()}}
  return <section className="panel mt-5">
    <div className="flex items-center gap-2"><Library size={19} className="text-violet-700"/><div><h2 className="font-black">Catalogue central · LUMO LEARNING HUB</h2><p className="mt-1 text-xs text-slate-500">Ajoute les romans, livres et ressources qui seront accessibles aux établissements disposant d’une licence active.</p></div></div>
    {error&&<p className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}{notice&&<p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{notice}</p>}
    <form onSubmit={save} className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-xs font-bold">Titre<input required className="field mt-1" value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} placeholder="Titre du roman ou de la ressource"/></label>
      <label className="text-xs font-bold">Type<select className="field mt-1" value={form.resource_type} onChange={e=>setForm(v=>({...v,resource_type:e.target.value}))}>{[['novel','Roman'],['book','Livre'],['course','Cours'],['worksheet','Fiche / exercice'],['reference','Référence'],['video','Vidéo'],['audio','Audio']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
      <label className="text-xs font-bold">Auteur / autrice<input className="field mt-1" value={form.author_name} onChange={e=>setForm(v=>({...v,author_name:e.target.value}))} placeholder="Ton nom ou celui de l’auteur de l’œuvre"/></label>
      <label className="text-xs font-bold">Matière / domaine<input className="field mt-1" value={form.subject_label} onChange={e=>setForm(v=>({...v,subject_label:e.target.value}))}/></label>
      <label className="text-xs font-bold">Classe ciblée (facultatif)<input className="field mt-1" value={form.class_label} onChange={e=>setForm(v=>({...v,class_label:e.target.value}))} placeholder="Vide = toutes les classes"/></label>
      <label className="text-xs font-bold">Langue<select className="field mt-1" value={form.language_code} onChange={e=>setForm(v=>({...v,language_code:e.target.value}))}><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option><option value="es">Español</option><option value="pt">Português</option></select></label>
      <label className="text-xs font-bold sm:col-span-2">Présentation<textarea rows="2" className="field mt-1" value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))}/></label>
      <label className="text-xs font-bold sm:col-span-2">Fichier PDF / EPUB / vidéo / audio (20 Mo max)<input type="file" className="field mt-1" accept=".pdf,.epub,.mp4,.mp3,.m4a,application/pdf,application/epub+zip,video/mp4,audio/mpeg,audio/mp4" onChange={e=>setFile(e.target.files?.[0]||null)}/></label>
      <label className="text-xs font-bold">Couverture (facultatif)<input type="file" className="field mt-1" accept="image/png,image/jpeg,image/webp" onChange={e=>setCover(e.target.files?.[0]||null)}/></label>
      <label className="text-xs font-bold">Lien externe (facultatif)<input type="url" className="field mt-1" value={form.external_url} onChange={e=>setForm(v=>({...v,external_url:e.target.value}))} placeholder="https://…"/></label>
      <div className="flex flex-wrap items-center gap-4 text-xs sm:col-span-2"><label className="flex items-center gap-2"><input type="checkbox" checked={form.is_premium} onChange={e=>setForm(v=>({...v,is_premium:e.target.checked}))}/> Collection premium incluse dans la licence</label><label className="flex items-center gap-2"><input type="checkbox" checked={form.is_published} onChange={e=>setForm(v=>({...v,is_published:e.target.checked}))}/> Publier immédiatement</label></div>
      <button disabled={busy} className="primary sm:col-span-2"><Upload size={15}/>{busy?'Ajout en cours…':'Ajouter au catalogue central'}</button>
    </form>
    <div className="mt-6"><h3 className="font-black">Ressources du catalogue ({items.length})</h3><div className="mt-3 divide-y divide-slate-100">{items.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><div className="font-bold">{item.title}</div><div className="text-[10px] text-slate-500">{kindLabel[item.resource_type]} · {item.author_name||'Auteur non renseigné'} · {item.is_premium?'Licence premium':'Catalogue standard'}</div></div><button onClick={()=>togglePublish(item)} className={item.is_published?'secondary':'primary'}>{item.is_published?'Dépublier':'Publier'}</button></div>)}{!items.length&&<p className="py-4 text-xs text-slate-400">Le catalogue est encore vide. Tu pourras y importer tes romans et les ressources autorisées.</p>}</div></div>
  </section>
}
