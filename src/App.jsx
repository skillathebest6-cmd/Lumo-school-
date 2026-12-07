import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import { translateLumoText } from './i18n'
import LumoLearningHub, { LumoExerciseBuilder, LumoLibraryManager } from './LumoLearningHub'
import { Newspaper, Vote, LayoutDashboard, School, KeyRound, Users, LogOut, Plus, RefreshCw, Search, Copy, CheckCircle2, AlertCircle, Menu, X, GraduationCap, ShieldCheck, Clock3, Globe2, Eye, EyeOff, ArrowRight, Sparkles, BookOpen, LockKeyhole, Mail, UserRound, Send, Bot, Wallet, Printer, Download, Camera, TrendingUp, CalendarCheck, BookMarked, ImagePlus, Video, VideoOff, Mic, MicOff, PhoneOff, PhoneCall, CalendarDays, ArrowLeft, FileText, Bell, BellRing } from 'lucide-react'

function getImageFileDetails(file) {
  if (!file) return null
  const extension = String(file.name || '').split('.').pop().toLowerCase()
  const mimeByExtension = { png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', webp:'image/webp', heic:'image/heic', heif:'image/heif' }
  const mime = (file.type || mimeByExtension[extension] || '').toLowerCase()
  const extensionByMime = { 'image/png':'png', 'image/jpeg':'jpg', 'image/webp':'webp', 'image/heic':'heic', 'image/heif':'heif' }
  const ext = extensionByMime[mime]
  return ext ? { mime, ext } : null
}


const demoProfilePhotos = ['https://randomuser.me/api/portraits/men/32.jpg','https://randomuser.me/api/portraits/women/44.jpg','https://randomuser.me/api/portraits/men/46.jpg','https://randomuser.me/api/portraits/women/68.jpg','https://randomuser.me/api/portraits/men/75.jpg','https://randomuser.me/api/portraits/women/12.jpg','https://randomuser.me/api/portraits/men/18.jpg','https://randomuser.me/api/portraits/women/23.jpg','https://randomuser.me/api/portraits/men/52.jpg','https://randomuser.me/api/portraits/women/55.jpg','https://randomuser.me/api/portraits/men/61.jpg','https://randomuser.me/api/portraits/women/71.jpg'];
function getDemoAvatarUrl(student) {
  const seed = String(student?.student_number || student?.id || student?.first_name || 'lumo').split('').reduce((n,c)=>n+c.charCodeAt(0),0);
  return demoProfilePhotos[seed % demoProfilePhotos.length];
}

function downloadHtmlDocument(html, filename) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.html') ? filename : filename + '.html'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

function printHtmlDocument(html) {
  const frame = document.createElement('iframe')
  frame.setAttribute('title', 'Document à imprimer')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none'
  let printed = false
  const cleanup = () => { if (frame.parentNode) frame.parentNode.removeChild(frame) }
  frame.onload = () => {
    if (printed) return
    printed = true
    const view = frame.contentWindow
    if (!view) { cleanup(); return }
    view.onafterprint = cleanup
    window.setTimeout(() => {
      try { view.focus(); view.print() } catch { cleanup() }
    }, 250)
    window.setTimeout(cleanup, 60000)
  }
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  if (!doc) { cleanup(); return false }
  doc.open()
  doc.write(html)
  doc.close()
  return true
}

const unitTemplates = [
  { level: 'primary', name: 'École primaire', manager_title: 'Directeur du primaire', name_en: 'Primary School', manager_title_en: 'Primary School Principal' },
  { level: 'college', name: 'Collège', manager_title: 'Directeur général du collège', name_en: 'Junior High School', manager_title_en: 'Junior High School Principal' },
  { level: 'lycee', name: 'Lycée', manager_title: 'Proviseur du lycée', name_en: 'Senior High School', manager_title_en: 'Senior High School Principal' },
  { level: 'technical', name: 'Enseignement technique', manager_title: 'Directeur de l’enseignement technique', name_en: 'Technical Education', manager_title_en: 'Technical Education Director' },
  { level: 'higher', name: 'Enseignement supérieur', manager_title: 'Recteur de l’enseignement supérieur', name_en: 'Higher Education', manager_title_en: 'University Rector' },
]
const africanCurrencies = [
  ['DZD','Dinar algérien'],['AOA','Kwanza angolais'],['XOF','Franc CFA BCEAO'],['XAF','Franc CFA BEAC'],['BWP','Pula botswanais'],['BIF','Franc burundais'],['CVE','Escudo cap-verdien'],['KMF','Franc comorien'],['CDF','Franc congolais'],['DJF','Franc djiboutien'],['EGP','Livre égyptienne'],['ERN','Nakfa érythréen'],['SZL','Lilangeni'],['ETB','Birr éthiopien'],['GMD','Dalasi gambien'],['GHS','Cedi ghanéen'],['GNF','Franc guinéen'],['KES','Shilling kényan'],['LSL','Loti lésothan'],['LRD','Dollar libérien'],['LYD','Dinar libyen'],['MGA','Ariary malgache'],['MWK','Kwacha malawien'],['MUR','Roupie mauricienne'],['MAD','Dirham marocain'],['MZN','Metical mozambicain'],['NAD','Dollar namibien'],['NGN','Naira nigérian'],['RWF','Franc rwandais'],['STN','Dobra santoméen'],['SCR','Roupie seychelloise'],['SLE','Leone sierra-léonais'],['SOS','Shilling somalien'],['ZAR','Rand sud-africain'],['SSP','Livre sud-soudanaise'],['SDG','Livre soudanaise'],['TZS','Shilling tanzanien'],['TND','Dinar tunisien'],['UGX','Shilling ougandais'],['ZMW','Kwacha zambien'],['ZWG','Zimbabwe Gold'],['MRU','Ouguiya mauritanienne']
]
const money = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const date = v => v ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(v)) : '—'

function PublicReceiptVerification({paymentId}) {
  const [state,setState]=useState({loading:true,data:null,error:''})
  useEffect(()=>{
    let active=true
    ;(async()=>{
      if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(paymentId)){
        if(active)setState({loading:false,data:null,error:'La référence du reçu est invalide.'})
        return
      }
      if(!isSupabaseConfigured||!supabase){
        if(active)setState({loading:false,data:null,error:'Le service de vérification est temporairement indisponible.'})
        return
      }
      const {data,error}=await supabase.rpc('verify_school_receipt',{p_payment_id:paymentId})
      if(!active)return
      const record=Array.isArray(data)?data[0]:data
      if(error||!record?.valid)setState({loading:false,data:null,error:'Aucun reçu authentique ne correspond à cette référence.'})
      else setState({loading:false,data:record,error:''})
    })()
    return()=>{active=false}
  },[paymentId])
  const record=state.data
  const formatAmount=(amount,currency)=>{
    try{return new Intl.NumberFormat('fr-FR',{style:'currency',currency:currency||'GNF',maximumFractionDigits:currency==='GNF'?0:2}).format(Number(amount)||0)}
    catch{return (Number(amount)||0).toLocaleString('fr-FR')+' '+(currency||'')}
  }
  return <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
    <div className="mx-auto max-w-xl">
      <div className="mb-6 text-center"><div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-violet-100 text-violet-700"><ShieldCheck size={28}/></div><div className="text-xl font-black tracking-tight">LUMO SCHOOL</div><p className="mt-1 text-sm text-slate-500">Vérification d’un document officiel</p></div>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {state.loading?<div className="py-8 text-center"><div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-violet-600 border-t-transparent"/><p className="text-sm text-slate-500">Vérification du reçu en cours…</p></div>
        :record?<><div className="mb-6 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800"><CheckCircle2 size={26}/><div><div className="font-bold">Reçu authentique</div><div className="text-xs">Cette référence correspond à un paiement enregistré.</div></div></div><h1 className="text-lg font-extrabold">{record.school_name}</h1><p className="mt-1 text-xs text-slate-500">Reçu n° {record.receipt_number}</p><div className="my-6 rounded-2xl bg-slate-50 p-5"><div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Montant enregistré</div><div className="mt-2 text-3xl font-black tabular-nums">{formatAmount(record.amount,record.currency_code)}</div><div className="mt-4 text-xs text-slate-500">Date d’émission : {record.issued_at?new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeStyle:'short'}).format(new Date(record.issued_at)):'—'}</div></div><p className="text-xs leading-5 text-slate-500">Cette vérification confirme l’existence du paiement dans le registre de l’établissement. Elle ne remplace pas le reçu original.</p></>
        :<div className="py-7 text-center"><div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-rose-100 text-rose-700"><AlertCircle size={25}/></div><h1 className="text-lg font-bold">Document non vérifié</h1><p className="mt-2 text-sm text-slate-600">{state.error}</p><p className="mt-4 text-xs text-slate-400">Vérifiez le QR code ou contactez l’établissement émetteur.</p></div>}
      </div>
      <p className="mt-5 text-center text-xs text-slate-400">Service indépendant de vérification · MATENGBEH INNOVATION</p>
    </div>
  </div>
}

function PublicAcademicDocumentVerification({token}){
  const [state,setState]=useState({loading:true,data:null,error:''})
  useEffect(()=>{
    let active=true
    ;(async()=>{
      if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)){
        if(active)setState({loading:false,data:null,error:'La référence de vérification est invalide.'})
        return
      }
      const {data,error}=await supabase.rpc('verify_school_academic_document',{p_token:token})
      if(!active)return
      const record=Array.isArray(data)?data[0]:data
      if(error||!record?.valid)setState({loading:false,data:null,error:'Aucun document authentique ne correspond à cette référence.'})
      else setState({loading:false,data:record,error:''})
    })()
    return()=>{active=false}
  },[token])
  const record=state.data
  return <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900"><div className="mx-auto max-w-xl"><div className="mb-6 text-center"><div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-cyan-100 text-cyan-800"><ShieldCheck size={28}/></div><div className="text-xl font-black">LUMO SCHOOL</div><p className="mt-1 text-sm text-slate-500">Vérification d’un document scolaire</p></div><div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">{state.loading?<p className="py-8 text-center text-sm text-slate-500">Vérification en cours…</p>:record?<><div className="mb-5 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800"><CheckCircle2 size={25}/><div><b>Document authentique</b><div className="text-xs">Document publié et enregistré dans LUMO SCHOOL.</div></div></div><h1 className="text-xl font-black">{record.school_name}</h1><p className="mt-1 text-sm text-slate-600">{record.student_name}</p><div className="mt-5 space-y-3 rounded-2xl bg-slate-50 p-4 text-sm"><div className="flex justify-between gap-3"><span>Type</span><b>{record.document_type==='report_card'?'Bulletin scolaire':'Certificat de réussite'}</b></div><div className="flex justify-between gap-3"><span>Référence</span><b>{record.serial_number}</b></div><div className="flex justify-between gap-3"><span>Moyenne</span><b>{record.average}/20</b></div><div className="flex justify-between gap-3"><span>Période</span><b>{record.period_name||'—'}</b></div><div className="flex justify-between gap-3"><span>Date d’émission</span><b>{record.issued_at?new Date(record.issued_at).toLocaleDateString('fr-FR'):'—'}</b></div></div></>:<div className="py-7 text-center"><AlertCircle size={28} className="mx-auto mb-3 text-rose-600"/><b>Document non vérifié</b><p className="mt-2 text-sm text-slate-600">{state.error}</p></div>}</div><p className="mt-5 text-center text-xs text-slate-400">Service de vérification · MATENGBEH INNOVATION</p></div></div>
}

export default function App() {
  const [session, setSession] = useState(null)
  const [demoWorkspace,setDemoWorkspace] = useState(null)
  const [booting, setBooting] = useState(true)
  const [page, setPage] = useState('overview')
  const pageHistory = useRef([])
  const navigatePage = (next) => { if(next!==page){pageHistory.current=[...pageHistory.current,page].slice(-30);setPage(next)} }
  const goBackPage = () => { const previous=pageHistory.current.pop()||'overview';setPage(previous);setMobileNav(false) }
  const [lang, setLang] = useState(()=>{try{return localStorage.getItem('lumo_language')||'fr'}catch{return 'fr'}})
  const languageOriginals=useRef({text:new WeakMap(),attributes:new WeakMap()})
  const [mobileNav, setMobileNav] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [schools, setSchools] = useState([])
  const [licenses, setLicenses] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [platformAdmins, setPlatformAdmins] = useState([])
  const [adminEmail, setAdminEmail] = useState('')
  const [units, setUnits] = useState([])
  const [search, setSearch] = useState('')
  const [showSchoolForm, setShowSchoolForm] = useState(false)
  const [schoolForm, setSchoolForm] = useState({ name: '', slug: '', email: '', phone: '', address: '', academic_system: 'francophone', levels: ['primary','college','lycee'] })
  const [licenseDuration, setLicenseDuration] = useState('3')
  const [newCode, setNewCode] = useState('')
  const [authMode, setAuthMode] = useState('login')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [signIn, setSignIn] = useState({ email: '', password: '' })
  const [signUp, setSignUp] = useState({ fullName: '', email: '', password: '', confirmPassword: '', schoolName: '', licenseCode: '', currency_code: 'GNF', academic_system: 'francophone' })
  const [schoolWorkspace, setSchoolWorkspace] = useState(null)
  const [schoolWorkspaceLoading, setSchoolWorkspaceLoading] = useState(false)
  const schoolActivationInProgress = useRef(false)
  const [workspaceLoadError, setWorkspaceLoadError] = useState('')
  const [activationForm, setActivationForm] = useState(() => { try { const pending = JSON.parse(localStorage.getItem('lumo_pending_school_activation') || 'null'); return { schoolName: pending?.schoolName || '', licenseCode: pending?.licenseCode || '', academic_system: pending?.academic_system || 'francophone', currency_code: pending?.currency_code || 'GNF', email: '', phone: '', address: '' } } catch { return { schoolName: '', licenseCode: '', academic_system: 'francophone', currency_code: 'GNF', email: '', phone: '', address: '' } } })
  const [joinForm,setJoinForm] = useState({email:'',password:'',confirmPassword:'',accessCode:''})
  const [pendingJoinCode,setPendingJoinCode] = useState(()=>typeof window!=='undefined'?(window.localStorage.getItem('lumo_pending_invite')||''):'')

  useEffect(()=>{try{localStorage.setItem('lumo_language',lang)}catch{}},[lang])
  useEffect(()=>{
    if(typeof document==='undefined') return
    const originalText=languageOriginals.current.text
    const originalAttributes=languageOriginals.current.attributes
    const applyLanguage=()=>{
      document.documentElement.lang=lang
      document.documentElement.dir=lang==='ar'?'rtl':'ltr'
      const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
      const nodes=[]
      while(walker.nextNode()) nodes.push(walker.currentNode)
      nodes.forEach(node=>{
        const current=node.nodeValue||''
        let saved=originalText.get(node)
        if(!saved){
          saved={source:current,lastTranslated:null}
          originalText.set(node,saved)
        }else if(current!==saved.lastTranslated){
          // React may reuse a text node for a different message. Keep that new source
          // instead of translating the stale text captured on the first render.
          saved.source=current
        }
        const translated=translateLumoText(saved.source,lang)
        saved.lastTranslated=translated
        if(current!==translated) node.nodeValue=translated
      })
      document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(el=>{
        let saved=originalAttributes.get(el)
        if(!saved){saved={};originalAttributes.set(el,saved)}
        ;['placeholder','title','aria-label'].forEach(attr=>{
          const current=el.getAttribute(attr)
          if(current!==null){
            let record=saved[attr]
            if(!record){record={source:current,lastTranslated:null};saved[attr]=record}
            else if(current!==record.lastTranslated) record.source=current
            const translated=translateLumoText(record.source,lang)
            record.lastTranslated=translated
            if(current!==translated)el.setAttribute(attr,translated)
          }
        })
      })
    }
    applyLanguage()
    const observer=new MutationObserver(()=>applyLanguage())
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']})
    return()=>observer.disconnect()
  },[lang])

  const platformRole = session?.user?.app_metadata?.platform_role
  const isFounder = platformRole === 'founder' || platformRole === 'super_admin'
  const isPlatformAdmin = isFounder || platformRole === 'platform_admin'
  const workspaceTitle = isFounder ? 'Fondateur' : 'Administrateur plateforme'
  const userEmail = session?.user?.email || ''

  const loadData = useCallback(async () => {
    if (!isPlatformAdmin) return
    setLoading(true); setError('')
    try {
      const [s, l, u, a] = await Promise.all([
        supabase.from('schools').select('id,name,slug,email,phone,address,status,license_expires_at,created_at,academic_system').order('created_at', { ascending: false }),
        supabase.from('license_codes').select('id,duration_months,status,school_id,created_at,assigned_at,redeemed_at,expires_at').order('created_at', { ascending: false }).limit(100),
        supabase.from('school_units').select('id,school_id,level,name,manager_title,is_active,created_at').order('created_at', { ascending: false }),
        isFounder ? supabase.from('platform_audit_logs').select('id,actor_user_id,action,entity_type,entity_id,metadata,created_at').order('created_at', { ascending: false }).limit(100) : Promise.resolve({ data: [], error: null }),
      ])
      if (s.error) throw s.error
      if (l.error) throw l.error
      if (u.error) throw u.error
      if (a.error) throw a.error
      const adminResult = isFounder ? await supabase.functions.invoke('manage-platform-admins', { body: { action: 'list' } }) : { data: { admins: [] }, error: null }
      if (adminResult.error) throw adminResult.error
      setSchools(s.data || []); setLicenses(l.data || []); setUnits(u.data || []); setAuditLogs(a.data || []); setPlatformAdmins(adminResult.data?.admins || [])
    } catch (e) { setError(e.message || 'Impossible de charger les données.') }
    finally { setLoading(false) }
  }, [isPlatformAdmin, isFounder])

  useEffect(() => {
    if (!isSupabaseConfigured) { setBooting(false); return }
    supabase.auth.getSession().then(async ({ data, error: e }) => {
      if (e) {
        setError(e.message || 'Votre session a expiré. Reconnectez-vous.');
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
        setSession(null)
      } else setSession(data?.session || null)
      setBooting(false)
    }).catch(async (err) => {
      console.error('LUMO session restore failed:', err)
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
      setSession(null)
      setError('Impossible de restaurer votre session. Reconnectez-vous pour continuer.')
      setBooting(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => listener.subscription.unsubscribe()
  }, [])

  const redeemingInviteRef=useRef(false)
  useEffect(()=>{
    if(!session||!pendingJoinCode||redeemingInviteRef.current)return
    redeemingInviteRef.current=true
    let active=true
    ;(async()=>{
      const {error:joinError}=await supabase.rpc('redeem_school_invitation',{p_code:pendingJoinCode})
      if(!active)return
      if(joinError){setError(joinError.message);redeemingInviteRef.current=false}
      else{
        const {data:membership,error:membershipError}=await supabase.from('school_memberships').select('role,class_label,schools(id,name,license_expires_at,status,currency_code,logo_path,stamp_path,academic_system)').eq('user_id',session.user.id).eq('is_active',true).limit(1).maybeSingle()
        if(membershipError){setError(membershipError.message);redeemingInviteRef.current=false;return}
        setSchoolWorkspace(membership||null);setPendingJoinCode('');window.localStorage.removeItem('lumo_pending_invite');setNotice('Votre compte est associé à votre établissement avec le rôle prévu par votre code.');redeemingInviteRef.current=false
      }
    })()
    return()=>{active=false}
  },[session,pendingJoinCode])
  useEffect(() => { if (isPlatformAdmin) loadData() }, [isPlatformAdmin, loadData])
  useEffect(() => {
    if (!session || isPlatformAdmin) { setSchoolWorkspace(null); return }
    if (schoolActivationInProgress.current) return
    let alive = true
    setSchoolWorkspaceLoading(true)
    setWorkspaceLoadError('')
    supabase.from('school_memberships')
      .select('role,class_label,schools(id,name,license_expires_at,status,currency_code,logo_path,stamp_path)')
      .eq('user_id', session.user.id)
      .eq('is_active', true)
      .limit(1)
      .maybeSingle()
      .then(({ data, error: e }) => {
        if (!alive) return
        if (e) { const message=e.message || 'Impossible de charger votre établissement.'; setError(message); setWorkspaceLoadError(message); setSchoolWorkspace(null) }
        else { setError(''); setWorkspaceLoadError(''); setSchoolWorkspace(data || null) }
        setSchoolWorkspaceLoading(false)
      }).catch((err) => {
        if (!alive) return
        console.error('LUMO school workspace load failed:', err)
        const message=err?.message === 'Load failed' ? 'Connexion au serveur interrompue. Vérifiez votre connexion puis réessayez.' : (err?.message || 'Impossible de charger votre établissement.')
        setError(message)
        setWorkspaceLoadError(message)
        setSchoolWorkspace(null)
        setSchoolWorkspaceLoading(false)
      })
    return () => { alive = false }
  }, [session, isPlatformAdmin])


  const filteredSchools = useMemo(() => schools.filter(s => (s.name + ' ' + s.slug + ' ' + (s.email || '')).toLowerCase().includes(search.toLowerCase())), [schools, search])
  const activeLicenses = licenses.filter(x => x.status === 'available' || x.status === 'assigned').length
  const schoolName = id => schools.find(s => s.id === id)?.name || 'Non attribuée'

  async function handleSignIn(e) {
    e.preventDefault(); setError(''); setNotice(''); setLoading(true)
    const { data, error: e2 } = await supabase.auth.signInWithPassword(signIn)
    if (e2) setError(e2.message)
    else if ((data.user?.email || '').toLowerCase() === 'skilakamara@gmail.com') {
      const { data: activation, error: activationError } = await supabase.functions.invoke('initialize-founder')
      if (activationError) setNotice('Connexion réussie. Si ton adresse est confirmée, actualise la page pour vérifier l’activation Fondateur.')
      else if (activation?.success) {
        await supabase.auth.refreshSession()
        setNotice(activation.message || 'Espace Fondateur activé.')
      } else if (activation?.error) setNotice(activation.error)
    }
    setLoading(false)
  }
  async function handleSignUp(e) {
    e.preventDefault(); setError(''); setNotice('')
    if (signUp.password.length < 8) { setError('Le mot de passe doit contenir au moins 8 caractères.'); return }
    if (signUp.password !== signUp.confirmPassword) { setError('Les deux mots de passe ne correspondent pas.'); return }
    if (signUp.schoolName.trim().length < 2) { setError('Le nom de l’établissement est obligatoire.'); return }
    if (!signUp.licenseCode.trim()) { setError('Le code de licence fourni par LUMO SCHOOL est obligatoire.'); return }
    schoolActivationInProgress.current = true
    setLoading(true)
    try {
      const email = signUp.email.trim().toLowerCase()
      const { data, error: signUpError } = await supabase.auth.signUp({
        email, password: signUp.password,
        options: { data: { full_name: signUp.fullName.trim() }, emailRedirectTo: window.location.origin }
      })
      if (signUpError) throw signUpError
      if (!data.session) {
        window.localStorage.setItem('lumo_pending_school_activation', JSON.stringify({
          schoolName: signUp.schoolName.trim(), licenseCode: signUp.licenseCode.trim(),
          currency_code: signUp.currency_code, academic_system: signUp.academic_system
        }))
        setNotice('Compte créé. Confirmez votre adresse e-mail, puis reconnectez-vous. Vos informations et votre code de licence seront conservés pour terminer l’activation.')
        setAuthMode('login')
        setSignIn({ email, password: '' })
        return
      }
      if (email === 'skilakamara@gmail.com') {
        setSession(data.session)
        const { data: activation, error: activationError } = await supabase.functions.invoke('initialize-founder')
        if (!activationError && activation?.success) {
          await supabase.auth.refreshSession()
          setNotice(activation.message || 'Espace Fondateur activé.')
        } else setNotice('Compte créé. Ton espace Fondateur sera vérifié à la prochaine connexion.')
      } else {
        const slug = signUp.schoolName.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        const { error: redeemError } = await supabase.rpc('redeem_license', {
          p_code: signUp.licenseCode.trim(), p_school_name: signUp.schoolName.trim(), p_slug: slug
        })
        if (redeemError) throw redeemError
        const { data: membership, error: membershipError } = await supabase.from('school_memberships')
          .select('role,class_label,schools(id,name,license_expires_at,status,currency_code,logo_path,stamp_path,academic_system)')
          .eq('user_id', data.session.user.id).eq('is_active', true).limit(1).maybeSingle()
        if (membershipError) throw membershipError
        if (!membership?.schools) throw new Error('La licence a été validée, mais votre établissement ne s’est pas encore chargé. Cliquez sur Réessayer dans quelques secondes.')
        if (signUp.currency_code && membership.schools.currency_code !== signUp.currency_code) {
          const { error: currencyError } = await supabase.from('schools').update({ currency_code: signUp.currency_code }).eq('id', membership.schools.id)
          if (currencyError) throw currencyError
        }
        window.localStorage.removeItem('lumo_pending_school_activation')
        setSchoolWorkspace(membership)
        setSession(data.session)
        setNotice('Félicitations ! Votre école « ' + signUp.schoolName.trim() + ' » est créée et activée. Votre tableau de bord est prêt.')
      }
      setSignUp({ fullName: '', email: '', password: '', confirmPassword: '', schoolName: '', licenseCode: '', currency_code: 'GNF', academic_system: 'francophone' })
    } catch (e2) { setError(e2.message || 'Impossible de créer et activer l’établissement.') }
    finally { schoolActivationInProgress.current = false; setLoading(false) }
  }
  async function handleJoinSchool(e) {
    e.preventDefault();setError('');setNotice('')
    const email=joinForm.email.trim().toLowerCase()
    const code=joinForm.accessCode.trim().toUpperCase()
    if(!email){setError('Saisis ton adresse e-mail.');return}
    if(code.length<8){setError('Saisis le code d’accès transmis par ton établissement.');return}
    if(joinForm.password.length<8){setError('Le mot de passe doit contenir au moins 8 caractères.');return}
    if(joinForm.password!==joinForm.confirmPassword){setError('Les deux mots de passe ne correspondent pas.');return}
    setLoading(true)
    try{
      const redirectUrl=window.location.origin
      const {data,error:signUpError}=await supabase.auth.signUp({
        email,
        password:joinForm.password,
        options:{emailRedirectTo:redirectUrl}
      })
      if(signUpError)throw signUpError
      window.localStorage.setItem('lumo_pending_invite',code)
      setPendingJoinCode(code)
      if(data.session){
        setNotice('Compte créé. LUMO associe maintenant ton profil à l’établissement.')
      }else{
        setNotice('Compte créé. Consulte ta boîte e-mail et confirme ton adresse grâce au lien reçu. LUMO associera ensuite automatiquement ton profil à l’établissement.')
      }
      setJoinForm({email:'',password:'',confirmPassword:'',accessCode:''})
    }catch(err){
      setError(err.message||'Impossible de créer le compte.')
    }finally{setLoading(false)}
  }

  async function activateExistingSchool(e) {
    e.preventDefault(); setError(''); setNotice('')
    if (activationForm.schoolName.trim().length < 2 || !activationForm.licenseCode.trim()) {
      setError('Renseigne le nom de l’école et le code de licence.'); return
    }
    setLoading(true)
    try {
      const slug = activationForm.schoolName.trim().toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      const { error: redeemError } = await supabase.rpc('redeem_license', {
        p_code: activationForm.licenseCode.trim(), p_school_name: activationForm.schoolName.trim(), p_slug: slug
      })
      if (redeemError) throw redeemError
      const { data: membership, error: membershipError } = await supabase.from('school_memberships')
        .select('role,class_label,schools(id,name,license_expires_at,status,currency_code,logo_path,stamp_path,academic_system)')
        .eq('user_id', session.user.id).eq('is_active', true).limit(1).maybeSingle()
      if (membershipError) throw membershipError
      if (!membership?.schools) throw new Error('La licence a été validée, mais votre espace n’est pas encore chargé. Actualisez la page puis réessayez.')
      setSchoolWorkspace(membership)
      setActivationForm({ schoolName: '', licenseCode: '', academic_system: 'francophone', currency_code: 'GNF', email: '', phone: '', address: '' })
      window.localStorage.removeItem('lumo_pending_school_activation')
      setNotice('Votre établissement est activé. Votre tableau de bord est prêt.')
    } catch (e) { setError(e.message || 'Activation impossible.') }
    finally { setLoading(false) }
  }

  async function handleSignOut() { await supabase.auth.signOut({scope:'local'}).catch(()=>{}); setSession(null); setSchoolWorkspace(null); setSchools([]); setLicenses([]); setUnits([]); setAuditLogs([]); setPlatformAdmins([]) }

  async function createSchool(e) {
    e.preventDefault(); setError(''); setNotice(''); setLoading(true)
    try {
      const slug = schoolForm.slug.trim() || schoolForm.name.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      const { data, error: insertError } = await supabase.from('schools').insert({
        name: schoolForm.name.trim(), slug, email: schoolForm.email.trim() || null,
        phone: schoolForm.phone.trim() || null, address: schoolForm.address.trim() || null,
        status: 'pending', academic_system: schoolForm.academic_system
      }).select('id').single()
      if (insertError) throw insertError
      const selected = unitTemplates.filter(u => schoolForm.levels.includes(u.level)).map(u => ({ ...u, name: schoolForm.academic_system === 'anglophone' ? u.name_en : u.name, manager_title: schoolForm.academic_system === 'anglophone' ? u.manager_title_en : u.manager_title, school_id: data.id }))
      if (selected.length) {
        const { error: unitError } = await supabase.from('school_units').insert(selected)
        if (unitError) throw unitError
      }
      setNotice('Établissement créé. Les unités choisies sont prêtes à recevoir leurs responsables.')
      setShowSchoolForm(false)
      setSchoolForm({ name: '', slug: '', email: '', phone: '', address: '', academic_system: 'francophone', levels: ['primary','college','lycee'] })
      await loadData()
    } catch (e2) { setError(e2.message || 'Création impossible.') }
    finally { setLoading(false) }
  }

  async function generateLicense() {
    if (!isFounder) { setError('Seul le Fondateur peut générer des codes de licence.'); return }
    setError(''); setNotice(''); setNewCode(''); setLoading(true)
    try {
      const { data, error: rpcError } = await supabase.rpc('issue_license_code', { p_duration_months: Number(licenseDuration) })
      if (rpcError) throw rpcError
      setNewCode(data)
      setNotice('Code généré. Copie-le maintenant : il ne sera plus affiché après fermeture de cet écran.')
      await loadData()
    } catch (e) { setError(e.message || 'Génération du code impossible.') }
    finally { setLoading(false) }
  }

  async function managePlatformAdmin(action, targetEmail = adminEmail) {
    setError(''); setNotice(''); setLoading(true)
    try {
      const { data, error: fnError } = await supabase.functions.invoke('manage-platform-admins', { body: { action, email: targetEmail.trim() } })
      if (fnError) throw fnError
      if (data?.error) throw new Error(data.error)
      setNotice(data?.message || (action === 'grant' ? 'Administrateur ajouté.' : 'Administrateur retiré.'))
      setAdminEmail('')
      await loadData()
    } catch (e) { setError(e.message || 'Gestion des administrateurs impossible.') }
    finally { setLoading(false) }
  }

  async function copyCode() {
    try { await navigator.clipboard.writeText(newCode); setNotice('Code copié dans le presse-papiers.') }
    catch { setNotice('Sélectionne et copie le code manuellement.') }
  }

  const verificationMatch=typeof window!=='undefined'?window.location.pathname.match(/^\/verify-receipt\/([^/]+)\/?$/):null
  if (verificationMatch) return <PublicReceiptVerification paymentId={verificationMatch[1]}/>
  const academicVerificationMatch=typeof window!=='undefined'?window.location.pathname.match(/^\/verify-academic\/([^/]+)\/?$/):null
  if (academicVerificationMatch) return <PublicAcademicDocumentVerification token={academicVerificationMatch[1]}/>
  if (typeof window!=='undefined' && /^\/about\/?$/.test(window.location.pathname)) return <PublicAboutPage/>

  if (booting) return <Centered><LoaderText>Chargement sécurisé de LUMO SCHOOL…</LoaderText></Centered>
  if (!isSupabaseConfigured) return <Centered><Panel><Logo/><h1 className="mt-5 text-2xl font-black">Connexion Supabase manquante</h1><p className="mt-2 text-sm text-slate-500">Les variables de connexion ne sont pas présentes dans cet environnement Vercel. Vérifie les variables de prévisualisation de la branche feat/platform-foundation puis relance le déploiement.</p></Panel></Centered>
  if (!session) return <div className="auth-shell">
    <div className="auth-glow auth-glow-one"/><div className="auth-glow auth-glow-two"/>
    <div className="auth-topbar"><Logo light/><div className="flex items-center gap-2 text-xs text-slate-300"><a href="/about" className="rounded-full border border-white/15 px-3 py-1.5 transition hover:bg-white/10">À propos</a><span className="hidden sm:inline">La gestion scolaire, autrement</span><label className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white"><Globe2 size={14}/><span className="sr-only">Langue</span><select aria-label="Langue de l’application" value={lang} onChange={e=>setLang(e.target.value)} className="bg-transparent text-white outline-none [&>option]:text-slate-900"><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option><option value="es">Español</option><option value="pt">Português</option></select></label></div></div>
    <div className="auth-layout">
      <section className="auth-story"><div className="auth-pill"><Sparkles size={14}/> L'ÉDUCATION CONNECTÉE</div>
        <h1>Chaque école mérite<br/><span>de voir plus loin.</span></h1>
        <p>Une seule plateforme pour organiser, suivre et faire grandir votre communauté éducative.</p>
        <div className="auth-feature-list">
          <div className="auth-feature"><span><BookOpen size={19}/></span><div><strong>Tout votre établissement, au même endroit</strong><small>Élèves, enseignants, résultats et vie scolaire.</small></div></div>
          <div className="auth-feature"><span><ShieldCheck size={19}/></span><div><strong>Des espaces sécurisés par rôle</strong><small>Chaque membre accède uniquement à son espace.</small></div></div>
          <div className="auth-feature"><span><Globe2 size={19}/></span><div><strong>Une communauté internationale</strong><small>Une expérience pensée pour le français, l'anglais et l'arabe.</small></div></div>
        </div>
        <div className="auth-orbit orbit-a"/><div className="auth-orbit orbit-b"/>
        <div className="auth-quote"><span>“</span><div><strong>Apprendre. Organiser. Réussir.</strong><small>LUMO SCHOOL · Une nouvelle vision de l'école</small></div></div>
      </section>
      <section className="auth-card-wrap"><div className="auth-card">
        <div className="mb-6 flex items-center justify-between"><div><div className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700">{authMode==='login'?'Ravi de vous revoir':authMode==='join'?'Rejoindre un établissement':'Activez votre établissement'}</div><h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">{authMode==='login'?'Connectez-vous':authMode==='join'?'Créer mon compte membre':'Créer mon école'}</h2><p className="mt-1 text-sm text-slate-500">{authMode==='login'?'Retrouvez votre espace de travail.':authMode==='join'?'Saisissez le code personnel fourni par votre établissement.':'Créez le compte du responsable et saisissez votre code de licence.'}</p></div><div className="auth-card-icon"><GraduationCap size={23}/></div></div>
        <div className="auth-tabs"><button type="button" onClick={()=>{setAuthMode('login');setError('');setNotice('')}} className={authMode==='login'?'auth-tab active':'auth-tab'}>Connexion</button><button type="button" onClick={()=>{setAuthMode('join');setError('');setNotice('')}} className={authMode==='join'?'auth-tab active':'auth-tab'}>Code d’accès</button><button type="button" onClick={()=>{setAuthMode('signup');setError('');setNotice('')}} className={authMode==='signup'?'auth-tab active':'auth-tab'}>Créer mon école</button></div>
        {authMode==='login' ? <form onSubmit={handleSignIn} className="mt-6 space-y-4 auth-form">
          <Field label="Adresse e-mail"><div className="auth-input-wrap"><Mail size={17}/><input required type="email" autoComplete="username" value={signIn.email} onChange={e=>setSignIn({...signIn,email:e.target.value})} className="auth-input" placeholder="vous@exemple.com"/></div></Field>
          <Field label="Mot de passe"><div className="auth-input-wrap"><LockKeyhole size={17}/><input required type={showPassword?'text':'password'} autoComplete="current-password" value={signIn.password} onChange={e=>setSignIn({...signIn,password:e.target.value})} className="auth-input" placeholder="Votre mot de passe"/><button type="button" className="auth-eye" onClick={()=>setShowPassword(!showPassword)} aria-label="Afficher ou masquer le mot de passe">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></Field>
          <button disabled={loading} className="auth-submit">{loading?'Connexion…':<>Se connecter <ArrowRight size={17}/></>}</button>
        </form> : authMode==='join' ? <form onSubmit={handleJoinSchool} className="mt-5 space-y-3 auth-form">
          <Field label="Adresse e-mail"><div className="auth-input-wrap"><Mail size={17}/><input required type="email" autoComplete="email" value={joinForm.email} onChange={e=>setJoinForm({...joinForm,email:e.target.value})} className="auth-input" placeholder="vous@exemple.com"/></div></Field>
          <Field label="Mot de passe"><div className="auth-input-wrap"><KeyRound size={17}/><input required type="password" minLength={8} autoComplete="new-password" value={joinForm.password} onChange={e=>setJoinForm({...joinForm,password:e.target.value})} className="auth-input" placeholder="Au moins 8 caractères"/></div></Field>
          <Field label="Confirmer le mot de passe"><div className="auth-input-wrap"><KeyRound size={17}/><input required type="password" minLength={8} autoComplete="new-password" value={joinForm.confirmPassword} onChange={e=>setJoinForm({...joinForm,confirmPassword:e.target.value})} className="auth-input" placeholder="Répétez le mot de passe"/></div></Field>
          <Field label="Code d’accès fourni par l’école"><div className="auth-input-wrap"><KeyRound size={17}/><input required value={joinForm.accessCode} onChange={e=>setJoinForm({...joinForm,accessCode:e.target.value.toUpperCase()})} className="auth-input uppercase tracking-wider" placeholder="Code personnel"/></div></Field>
          <p className="pt-1 text-[11px] leading-relaxed text-slate-500">Le code définit votre établissement et vos permissions. Ne partagez pas ce code.</p>
          <button disabled={loading} className="auth-submit">{loading?'Création du compte…':<>Créer mon compte et rejoindre l’école <ArrowRight size={17}/></>}</button>
        </form> : <form onSubmit={handleSignUp} className="mt-5 space-y-3 auth-form">
          <Field label="Nom complet du responsable"><div className="auth-input-wrap"><UserRound size={17}/><input required minLength={2} autoComplete="name" value={signUp.fullName} onChange={e=>setSignUp({...signUp,fullName:e.target.value})} className="auth-input" placeholder="Votre nom complet"/></div></Field>
          <Field label="Nom de l’établissement"><div className="auth-input-wrap"><School size={17}/><input required minLength={2} value={signUp.schoolName} onChange={e=>setSignUp({...signUp,schoolName:e.target.value})} className="auth-input" placeholder="Nom officiel de votre école"/></div></Field>
          <Field label="Code de licence fourni par LUMO SCHOOL"><div className="auth-input-wrap"><KeyRound size={17}/><input required value={signUp.licenseCode} onChange={e=>setSignUp({...signUp,licenseCode:e.target.value.toUpperCase()})} className="auth-input uppercase tracking-wider" placeholder="Saisissez votre code de licence"/></div></Field>
          <Field label="Système scolaire / Academic system"><select required className="field" value={signUp.academic_system} onChange={e=>setSignUp({...signUp,academic_system:e.target.value})}><option value="francophone">Francophone · Programme français</option><option value="anglophone">Anglophone · English curriculum</option></select></Field>
          <Field label="Devise principale de l’établissement"><select required className="field" value={signUp.currency_code} onChange={e=>setSignUp({...signUp,currency_code:e.target.value})}>{africanCurrencies.map(([code,label])=><option key={code} value={code}>{label} ({code})</option>)}</select></Field>
          <Field label="Adresse e-mail du responsable"><div className="auth-input-wrap"><Mail size={17}/><input required type="email" autoComplete="email" value={signUp.email} onChange={e=>setSignUp({...signUp,email:e.target.value})} className="auth-input" placeholder="vous@exemple.com"/></div></Field>
          <Field label="Mot de passe"><div className="auth-input-wrap"><LockKeyhole size={17}/><input required minLength={8} type={showPassword?'text':'password'} autoComplete="new-password" value={signUp.password} onChange={e=>setSignUp({...signUp,password:e.target.value})} className="auth-input" placeholder="8 caractères minimum"/><button type="button" className="auth-eye" onClick={()=>setShowPassword(!showPassword)} aria-label="Afficher ou masquer">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></Field>
          <Field label="Confirmer le mot de passe"><div className="auth-input-wrap"><LockKeyhole size={17}/><input required minLength={8} type={showConfirmPassword?'text':'password'} autoComplete="new-password" value={signUp.confirmPassword} onChange={e=>setSignUp({...signUp,confirmPassword:e.target.value})} className="auth-input" placeholder="Répétez le mot de passe"/><button type="button" className="auth-eye" onClick={()=>setShowConfirmPassword(!showConfirmPassword)} aria-label="Afficher ou masquer">{showConfirmPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></Field>
          <p className="pt-1 text-[11px] leading-relaxed text-slate-500">Votre compte devient le compte responsable de l’école. Une période d’essai de 30 jours est incluse pour découvrir la plateforme.</p>
          <button disabled={loading} className="auth-submit">{loading?'Création et activation…':<>Créer mon école <ArrowRight size={17}/></>}</button>
        </form>}
        <Alerts error={error} notice={notice}/>
        <div className="auth-secure"><LockKeyhole size={13}/> Connexion sécurisée par Supabase Auth</div>
        <p className="mt-5 text-center text-[11px] text-slate-400"><a href="/about" className="font-semibold text-cyan-700 hover:underline">À propos de LUMO SCHOOL</a><span className="mx-2">·</span>© 2026 LUMO SCHOOL · Tous droits réservés</p>
      </div></section>
    </div>
  </div>
  if (isPlatformAdmin && demoWorkspace) return <SchoolAdminWorkspace workspace={demoWorkspace} userEmail={userEmail} onSignOut={()=>setDemoWorkspace(null)} language={lang} onLanguageChange={setLang}/>
  if (!isPlatformAdmin) {
    if (schoolWorkspace?.schools && schoolWorkspace.role==='chef_de_classe') return <ClassLeaderWorkspace workspace={schoolWorkspace} userEmail={userEmail} onSignOut={handleSignOut} language={lang} onLanguageChange={setLang}/>
    if (schoolWorkspace?.schools && schoolWorkspace.role==='teacher') return <TeacherWorkspace workspace={schoolWorkspace} userEmail={userEmail} onSignOut={handleSignOut} language={lang} onLanguageChange={setLang}/>
    if (schoolWorkspace?.schools && ['student','parent'].includes(schoolWorkspace.role)) return <StudentParentWorkspace workspace={schoolWorkspace} userEmail={userEmail} onSignOut={handleSignOut} language={lang} onLanguageChange={setLang}/>
    if (schoolWorkspace?.schools && schoolWorkspace.role==='accountant') return <AccountantWorkspace workspace={schoolWorkspace} userEmail={userEmail} onSignOut={handleSignOut} language={lang} onLanguageChange={setLang}/>
    if (schoolWorkspace?.schools && ['director','deputy_director','general_secretary'].includes(schoolWorkspace.role)) return <LeadershipWorkspace workspace={schoolWorkspace} userEmail={userEmail} onSignOut={handleSignOut} language={lang} onLanguageChange={setLang}/>
    if (schoolWorkspace?.schools) return <SchoolAdminWorkspace workspace={schoolWorkspace} userEmail={userEmail} onSignOut={handleSignOut} language={lang} onLanguageChange={setLang}/>
    return <Centered><Panel>
      <Logo/>
      {schoolWorkspaceLoading ? <div className="py-10 text-center text-sm text-slate-500">Chargement de votre espace scolaire…</div> : workspaceLoadError ? <div className="mt-7 rounded-2xl border border-rose-100 bg-rose-50 p-5 text-left"><div className="flex items-center gap-2 font-bold text-rose-800"><AlertCircle size={19}/> Connexion interrompue</div><p className="mt-2 text-sm text-rose-700">{workspaceLoadError}</p><button onClick={()=>window.location.reload()} className="primary mt-4 w-full">Réessayer</button></div> : <>
        <div className="mt-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"><School size={28}/></div>
        <h1 className="mt-5 text-2xl font-black">Créons votre établissement</h1>
        <p className="mt-2 text-sm text-slate-500">Le compte <strong>{userEmail}</strong> est prêt. Renseignez les informations de votre école et le code de licence fourni par LUMO SCHOOL pour terminer l’activation et accéder à votre tableau de bord.</p>
        <form onSubmit={activateExistingSchool} className="mt-5 space-y-3 text-left">
          <Field label="Nom de l’établissement"><input required minLength={2} className="field" value={activationForm.schoolName} onChange={e=>setActivationForm({...activationForm,schoolName:e.target.value})} placeholder="Nom officiel de l’école"/></Field>
          <Field label="Code de licence fourni par LUMO SCHOOL"><input required className="field uppercase tracking-wider" value={activationForm.licenseCode} onChange={e=>setActivationForm({...activationForm,licenseCode:e.target.value.toUpperCase()})} placeholder="Code de licence"/></Field>
          <Field label="Système scolaire"><select className="field" value={activationForm.academic_system} onChange={e=>setActivationForm({...activationForm,academic_system:e.target.value})}><option value="francophone">Francophone · Programme français</option><option value="anglophone">Anglophone · English curriculum</option></select></Field>
          <Field label="Devise principale"><select className="field" value={activationForm.currency_code} onChange={e=>setActivationForm({...activationForm,currency_code:e.target.value})}>{africanCurrencies.map(([code,label])=><option key={code} value={code}>{label} ({code})</option>)}</select></Field>
          <Field label="E-mail de l’établissement (facultatif)"><input type="email" className="field" value={activationForm.email} onChange={e=>setActivationForm({...activationForm,email:e.target.value})} placeholder={userEmail}/></Field>
          <Field label="Téléphone (facultatif)"><input className="field" value={activationForm.phone} onChange={e=>setActivationForm({...activationForm,phone:e.target.value})} placeholder="+224..."/></Field>
          <Field label="Adresse (facultatif)"><input className="field" value={activationForm.address} onChange={e=>setActivationForm({...activationForm,address:e.target.value})} placeholder="Ville, quartier, adresse"/></Field>
          <button disabled={loading} className="primary w-full">{loading?'Création de votre école…':'Créer mon école et accéder au tableau de bord'}</button>
        </form>
      </>}
      <button onClick={handleSignOut} className="secondary mt-5 w-full"><LogOut size={16}/> Se déconnecter</button><Alerts error={error}/>
    </Panel></Centered>
  }

  const nav = [
    { id: 'overview', label: 'Vue générale', icon: LayoutDashboard },
    { id: 'schools', label: 'Établissements', icon: School },
    ...(isFounder ? [{ id: 'licenses', label: 'Licences & codes', icon: KeyRound }, { id: 'admins', label: 'Administrateurs', icon: Users }, { id: 'audit', label: 'Journal d’activité', icon: ShieldCheck }] : []),
    { id: 'units', label: 'Unités & hiérarchie', icon: GraduationCap },
    { id: 'settings', label: 'Paramètres', icon: Globe2 },
    { id: 'about', label: 'À propos', icon: Globe2 },
  ]
  const pageTitle = nav.find(n=>n.id===page)?.label || 'Vue générale'
  return <div className="min-h-screen bg-[#f5f7fb] text-slate-900 md:flex" dir={lang==='ar'?'rtl':'ltr'}>
    <aside className={`${mobileNav?'fixed inset-0 z-40':'hidden'} md:relative md:flex md:w-72 md:flex-col bg-[#101c35] p-5 text-white`}>
      <div className="flex items-center justify-between"><Logo light/><button className="md:hidden" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="mt-10 text-[10px] font-bold uppercase tracking-[.22em] text-slate-500">Administration plateforme</div>
      <nav className="mt-3 space-y-1">{nav.map(({id,label,icon:Icon})=><button key={id} onClick={()=>{navigatePage(id);setMobileNav(false)}} className={`nav-item ${page===id?'nav-active':''}`}><Icon size={18}/>{label}</button>)}</nav>
      <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4"><div className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={17} className="text-cyan-300"/> {workspaceTitle}</div><p className="mt-2 break-all text-xs text-slate-400">{userEmail}</p><p className="mt-3 text-[10px] text-slate-500">{isFounder ? "Autorité du Fondateur" : "Accès opérationnel délégué"} · Tous établissements</p></div>
    </aside>
    <main className="min-w-0 flex-1">
      <header className="lumo-topbar sticky top-0 z-20 flex items-center justify-between px-4 py-4 backdrop-blur md:px-8"><div className="flex items-center gap-3"><button type="button" onClick={goBackPage} className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 active:scale-95" aria-label="Retour"><ArrowLeft size={16}/><span>Retour</span></button><button className="md:hidden" onClick={()=>setMobileNav(true)}><Menu/></button><div><div className="text-xs text-slate-400">LUMO SCHOOL / {workspaceTitle}</div><h1 className="text-lg font-extrabold">{pageTitle}</h1></div></div><div className="flex items-center gap-2"><select aria-label="Langue" value={lang} onChange={e=>setLang(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"><option value="fr">FR</option><option value="en">EN</option><option value="ar">AR</option><option value="es">ES</option><option value="pt">PT</option></select><button onClick={loadData} className="icon-btn" title="Actualiser"><RefreshCw size={17}/></button><button onClick={handleSignOut} className="icon-btn" title="Déconnexion"><LogOut size={17}/></button></div></header>
      <div className="mx-auto max-w-[1480px] p-4 md:p-8">
        <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Centre de contrôle global</p><h2 className="mt-2 text-2xl font-black md:text-3xl">{page === 'overview' ? `Bienvenue, ${workspaceTitle}` : pageTitle}</h2><p className="mt-2 text-sm text-slate-500">Supervision sécurisée de l’écosystème scolaire.</p></div><div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500"/> Base Supabase connectée</div></div>
        <Alerts error={error} notice={notice}/>
        {loading && <div className="mb-4 flex items-center gap-2 text-xs text-slate-500"><RefreshCw size={14} className="animate-spin"/> Synchronisation…</div>}
        {page==='overview' && <><div className="lumo-dashboard-metrics grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={School} label="Établissements" value={schools.length} detail="Enregistrés sur la plateforme"/>{isFounder && <Metric icon={KeyRound} label="Codes disponibles" value={licenses.filter(x=>x.status==='available').length} detail="Prêts à être vendus"/>}<Metric icon={ShieldCheck} label="Licences actives" value={activeLicenses} detail="Disponibles ou attribuées"/><Metric icon={GraduationCap} label="Unités scolaires" value={units.length} detail="Primaire, collège, lycée…"/></div><div className="mt-7 grid gap-5 xl:grid-cols-[1.4fr_1fr]"><section className="panel"><div className="mb-4 flex items-center justify-between"><h3 className="font-extrabold">Derniers établissements</h3><button className="text-xs font-bold text-cyan-700" onClick={()=>navigatePage('schools')}>Tout voir</button></div><SchoolTable rows={schools.slice(0,5)}/></section><section className="panel"><h3 className="font-extrabold">Actions rapides</h3><button className="action-card mt-4" onClick={()=>{navigatePage('schools');setShowSchoolForm(true)}}><Plus size={19}/><span><strong>Créer un établissement</strong><small>Ajouter une école et ses unités</small></span></button>{isFounder && <button className="action-card mt-2" onClick={()=>navigatePage('licenses')}><KeyRound size={19}/><span><strong>Générer une licence</strong><small>Code de 3, 6 ou 9 mois</small></span></button>}
            <button className="action-card mt-2" onClick={async()=>{setError('');setLoading(true);const {data,error:e}=await supabase.from('schools').select('id,name,slug,status,currency_code,license_expires_at').eq('slug','lumo-demo-campus').maybeSingle();setLoading(false);if(e){setError(e.message);return}if(!data){setError('L’établissement de démonstration francophone est introuvable.');return}setDemoWorkspace({role:'school_admin',schools:data})}}><BookOpen size={19}/><span><strong>Ouvrir la démonstration francophone</strong><small>LUMO Demo Campus · Élèves, classes, notes, présences et paiements fictifs</small></span></button>
            <button className="action-card mt-2" onClick={async()=>{setError('');setLoading(true);const {data,error:e}=await supabase.from('schools').select('id,name,slug,status,currency_code,license_expires_at,academic_system').eq('slug','nelson-mandela-international-school').maybeSingle();setLoading(false);if(e){setError(e.message);return}if(!data){setError('NELSON MANDELA INTERNATIONAL SCHOOL est introuvable.');return}if(data.academic_system!=='anglophone'){setError('Cette démonstration n’est pas configurée en système anglophone.');return}setDemoWorkspace({role:'school_admin',schools:data})}}><BookOpen size={19}/><span><strong>Ouvrir la démo anglophone</strong><small>NELSON MANDELA INTERNATIONAL SCHOOL · Grades 1–12</small></span></button></section></div></>}
        {page==='schools' && <section className="panel"><div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-extrabold">Tous les établissements</h3><p className="mt-1 text-xs text-slate-500">{schools.length} établissement(s) enregistré(s)</p></div><button onClick={()=>setShowSchoolForm(true)} className="primary"><Plus size={17}/> Nouvel établissement</button></div><div className="relative mb-4 max-w-sm"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input className="field pl-9" placeholder="Rechercher un établissement…" value={search} onChange={e=>setSearch(e.target.value)}/></div><SchoolTable rows={filteredSchools}/></section>}
        {page==='licenses' && isFounder && <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]"><section className="panel"><h3 className="font-extrabold">Générer un code de licence</h3><p className="mt-2 text-sm text-slate-500">Le code en clair n’est affiché qu’une seule fois. Conserve-le avant de quitter cet écran.</p><label className="mt-5 block text-xs font-bold text-slate-600">Durée de validité</label><select value={licenseDuration} onChange={e=>setLicenseDuration(e.target.value)} className="field mt-2"><option value="3">3 mois — {money(300)}</option><option value="6">6 mois — {money(600)}</option><option value="9">9 mois — {money(900)}</option></select><button disabled={loading} onClick={generateLicense} className="primary mt-4 w-full"><KeyRound size={17}/> Générer le code</button>{newCode&&<div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-xs font-bold text-emerald-800">NOUVEAU CODE — À COPIER MAINTENANT</p><div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 break-all text-lg font-black tracking-wider text-emerald-950">{newCode}</code><button onClick={copyCode} className="rounded-lg bg-white p-2 text-emerald-800"><Copy size={17}/></button></div></div>}<div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Les paiements Stripe et Chariow ne sont pas activés. Tu gères la vente des codes manuellement.</div></section><section className="panel"><h3 className="mb-4 font-extrabold">Historique des licences</h3><LicenseTable rows={licenses} schoolName={schoolName}/></section></div>}
        {page==='admins' && isFounder && <section className="panel"><div className="mb-5"><h3 className="font-extrabold">Administrateurs de la plateforme</h3><p className="mt-1 text-sm text-slate-500">Attribue ou retire le rôle opérationnel. Ces comptes ne reçoivent jamais les droits du Fondateur.</p></div><form onSubmit={e=>{e.preventDefault();managePlatformAdmin('grant')}} className="mb-6 flex flex-col gap-3 sm:flex-row"><input required type="email" className="field flex-1" placeholder="adresse@email.com" value={adminEmail} onChange={e=>setAdminEmail(e.target.value)}/><button disabled={loading} className="primary"><Plus size={17}/> Ajouter un administrateur</button></form><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b text-[11px] uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Adresse e-mail</th><th className="px-3 py-3">Dernière connexion</th><th className="px-3 py-3">Action</th></tr></thead><tbody>{platformAdmins.map(admin=><tr key={admin.id} className="border-b border-slate-100"><td className="px-3 py-4 font-semibold">{admin.email}</td><td className="px-3 py-4 text-xs text-slate-500">{date(admin.last_sign_in_at)}</td><td className="px-3 py-4"><button disabled={loading} onClick={()=>{if(window.confirm('Retirer le rôle Administrateur plateforme à '+admin.email+' ?')){managePlatformAdmin('revoke', admin.email)}}} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">Retirer l’accès</button></td></tr>)}</tbody></table>{platformAdmins.length===0&&<Empty>Aucun administrateur délégué pour le moment.</Empty>}</div><p className="mt-4 text-xs text-slate-400">La personne doit d’abord créer un compte LUMO SCHOOL avec son adresse e-mail. Elle devra ensuite se reconnecter pour actualiser ses droits.</p></section>}
        {page==='audit' && isFounder && <section className="panel"><div className="mb-4"><h3 className="font-extrabold">Journal des actions sensibles</h3><p className="mt-1 text-xs text-slate-500">Historique réservé au Fondateur · 100 dernières opérations</p></div>{auditLogs.length ? <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b text-[11px] uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Action</th><th className="px-3 py-3">Objet</th><th className="px-3 py-3">Détails</th><th className="px-3 py-3">Date</th></tr></thead><tbody>{auditLogs.map(log=><tr key={log.id} className="border-b border-slate-100"><td className="px-3 py-3 font-semibold">{log.action}</td><td className="px-3 py-3">{log.entity_type}</td><td className="px-3 py-3 text-xs text-slate-500">{JSON.stringify(log.metadata || {})}</td><td className="px-3 py-3 text-xs text-slate-500">{date(log.created_at)}</td></tr>)}</tbody></table></div> : <Empty>Aucune action enregistrée pour le moment.</Empty>}</section>}
        {page==='settings' && <section className="panel max-w-3xl"><div className="flex items-center gap-3"><Globe2 className="text-cyan-700"/><div><h3 className="font-extrabold">Langue de l’application</h3><p className="mt-1 text-sm text-slate-500">Choisis la langue utilisée dans les menus et les espaces LUMO SCHOOL. Ton choix est conservé sur cet appareil.</p></div></div><label className="mt-5 block text-xs font-bold text-slate-600">Langue</label><select aria-label="Langue de l’application" value={lang} onChange={e=>setLang(e.target.value)} className="field mt-2 max-w-sm"><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option><option value="es">Español</option><option value="pt">Português</option></select><p className="mt-3 text-xs text-slate-400">Le changement s’applique immédiatement. L’arabe active également l’affichage de droite à gauche.</p></section>}
         {page==='about' && <div className="space-y-5">
          <section className="overflow-hidden rounded-3xl bg-[#101c35] p-6 text-white md:p-9">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-[.22em] text-cyan-300"><span>Notre identité</span><span className="h-1 w-1 rounded-full bg-cyan-300"/><span>Écosystème Matengbeh</span></div>
            <h2 className="mt-4 text-3xl font-black tracking-tight md:text-4xl">LUMO SCHOOL</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300 md:text-base">Une plateforme numérique de gestion scolaire conçue pour aider les établissements à mieux organiser leurs activités, suivre les apprentissages et connecter leur communauté éducative.</p>
            <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400/15 text-cyan-300"><Globe2 size={23}/></div><div><div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Une entreprise de</div><div className="mt-1 text-lg font-extrabold">MATENGBEH INNOVATION</div></div></div>
          </section>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="panel"><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-50 text-cyan-800"><ShieldCheck size={21}/></div><div><div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Entreprise mère</div><h3 className="text-lg font-black">MATENGBEH INNOVATION</h3></div></div><p className="mt-4 text-sm leading-6 text-slate-600">MATENGBEH INNOVATION est l’entreprise mère qui porte LUMO SCHOOL. Elle développe des solutions numériques et des projets innovants pour répondre aux besoins des organisations et des communautés.</p><div className="mt-4 rounded-xl bg-slate-50 p-4"><div className="text-xs font-bold text-slate-500">Relation avec LUMO SCHOOL</div><p className="mt-1 text-sm font-semibold text-slate-800">LUMO SCHOOL est un produit numérique de MATENGBEH INNOVATION, et non une entreprise indépendante.</p></div></section>
            <section className="panel"><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-violet-50 text-violet-700"><GraduationCap size={21}/></div><div><div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Notre produit</div><h3 className="text-lg font-black">La gestion scolaire, autrement</h3></div></div><p className="mt-4 text-sm leading-6 text-slate-600">LUMO SCHOOL rassemble les outils essentiels à la vie d’un établissement dans un environnement numérique centralisé.</p><ul className="mt-4 space-y-2 text-sm text-slate-700"><li className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600"/> Gestion des élèves, classes et personnels</li><li className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600"/> Suivi pédagogique, présences et évaluations</li><li className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600"/> Scolarité, paiements et reçus</li><li className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600"/> Communication, annonces et réunions</li><li className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600"/> Accès personnalisés selon les rôles</li></ul></section>
          </div>
          <section className="panel"><h3 className="font-extrabold">Notre ambition</h3><p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">Rendre la gestion des établissements plus claire, plus efficace et plus accessible grâce à la technologie. Nous voulons offrir aux équipes éducatives un espace de travail fiable, aux familles une meilleure visibilité et aux apprenants un environnement mieux organisé.</p><div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-4"><div className="font-bold">Simplicité</div><p className="mt-1 text-xs leading-5 text-slate-500">Des outils faciles à comprendre et à utiliser.</p></div><div className="rounded-xl bg-slate-50 p-4"><div className="font-bold">Responsabilité</div><p className="mt-1 text-xs leading-5 text-slate-500">Des accès adaptés aux missions de chacun.</p></div><div className="rounded-xl bg-slate-50 p-4"><div className="font-bold">Innovation</div><p className="mt-1 text-xs leading-5 text-slate-500">Une plateforme qui évolue avec les besoins des écoles.</p></div></div></section>
          <section className="panel"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-widest text-cyan-700">Contact officiel</div><h3 className="mt-1 text-xl font-black">Parlons de votre projet</h3><p className="mt-1 text-sm text-slate-500">Pour toute demande concernant LUMO SCHOOL ou MATENGBEH INNOVATION.</p></div><div className="rounded-xl bg-cyan-50 p-3 text-cyan-800"><Mail size={22}/></div></div><div className="mt-5 grid gap-3 sm:grid-cols-2"><a href="mailto:skilakamara@gmail.com" className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-cyan-300 hover:bg-cyan-50/40"><Mail size={19} className="text-cyan-700"/><span><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">E-mail</span><strong className="text-sm">skilakamara@gmail.com</strong></span></a><a href="https://wa.me/224613081363" className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"><PhoneCall size={19} className="text-emerald-700"/><span><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">WhatsApp · Guinée</span><strong className="text-sm">+224 613 08 13 63</strong></span></a><a href="https://wa.me/15872880161" className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"><PhoneCall size={19} className="text-emerald-700"/><span><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">WhatsApp · International</span><strong className="text-sm">+1 587 288 0161</strong></span></a><div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"><Users size={19} className="text-violet-700"/><span><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Fondateur & CEO</span><strong className="text-sm">Mohammed Kila</strong></span></div></div><p className="mt-4 text-xs text-slate-400">MATENGBEH INNOVATION · Guinée et international</p></section>
          <p className="px-1 text-center text-xs text-slate-400">© 2026 LUMO SCHOOL · Un produit MATENGBEH INNOVATION</p>
        </div>}
        {page==='units' && <section className="panel"><h3 className="font-extrabold">Hiérarchie des établissements</h3><p className="mt-1 text-sm text-slate-500">Chaque responsable est limité à son unité. Les nominations nominatives seront activées avec le module d’invitation des comptes.</p><div className="mt-5 space-y-3">{schools.map(s=><div key={s.id} className="rounded-xl border border-slate-200 p-4"><div className="font-bold">{s.name}</div><div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{units.filter(u=>u.school_id===s.id).map(u=><div key={u.id} className="rounded-lg bg-slate-50 p-3"><div className="text-xs font-bold text-cyan-800">{u.manager_title}</div><div className="mt-1 text-sm font-semibold">{u.name}</div><div className="mt-1 text-[11px] text-slate-500">{u.is_active?'Unité active':'Unité inactive'} · Responsable non nommé</div></div>)}</div></div>)}{schools.length===0&&<Empty>Les unités apparaîtront après la création du premier établissement.</Empty>}</div></section>}
        {isFounder&&<LumoLibraryManager/>}
        <YasmineChat userRole={isFounder?'Fondateur':'Administrateur plateforme'} schoolName="" language={lang}/>
        <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-5 text-[11px] text-slate-400 sm:flex-row"><span>© 2026 LUMO SCHOOL · {workspaceTitle}</span><span className="flex items-center gap-1"><Globe2 size={13}/> Données synchronisées avec Supabase</span></footer>
      </div>
    </main>
    {showSchoolForm&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><form onSubmit={createSchool} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><h3 className="text-xl font-black">Nouvel établissement</h3><button type="button" onClick={()=>setShowSchoolForm(false)} className="icon-btn"><X size={18}/></button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Nom de l’établissement"><input required className="field" value={schoolForm.name} onChange={e=>setSchoolForm({...schoolForm,name:e.target.value})}/></Field><Field label="Système scolaire"><select required className="field" value={schoolForm.academic_system} onChange={e=>setSchoolForm({...schoolForm,academic_system:e.target.value})}><option value="francophone">Francophone · Programme français</option><option value="anglophone">Anglophone · English curriculum</option></select></Field><Field label="Identifiant (slug)"><input className="field" placeholder="genere-automatiquement" value={schoolForm.slug} onChange={e=>setSchoolForm({...schoolForm,slug:e.target.value})}/></Field><Field label="E-mail"><input type="email" className="field" value={schoolForm.email} onChange={e=>setSchoolForm({...schoolForm,email:e.target.value})}/></Field><Field label="Téléphone"><input className="field" value={schoolForm.phone} onChange={e=>setSchoolForm({...schoolForm,phone:e.target.value})}/></Field><div className="sm:col-span-2"><Field label="Adresse"><input className="field" value={schoolForm.address} onChange={e=>setSchoolForm({...schoolForm,address:e.target.value})}/></Field></div></div><div className="mt-5"><div className="mb-2 text-xs font-bold text-slate-600">Unités à créer</div><div className="grid gap-2 sm:grid-cols-2">{unitTemplates.map(u=><label key={u.level} className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input type="checkbox" checked={schoolForm.levels.includes(u.level)} onChange={e=>setSchoolForm({...schoolForm,levels:e.target.checked?[...schoolForm.levels,u.level]:schoolForm.levels.filter(x=>x!==u.level)})}/>{schoolForm.academic_system==='anglophone'?u.name_en:u.name}</label>)}</div></div><div className="mt-6 flex justify-end gap-2"><button type="button" className="secondary" onClick={()=>setShowSchoolForm(false)}>Annuler</button><button disabled={loading} className="primary">Créer l’établissement</button></div></form></div>}
  </div>
}

function YasmineChat({userRole,schoolName,language='fr'}) {
  const [open,setOpen] = useState(false)
  const [input,setInput] = useState('')
  const [position,setPosition] = useState(null)
  const dragRef = useRef(null)
  function startAssistantDrag(e) {
    if (e.button !== undefined && e.button !== 0) return
    const rect=e.currentTarget.parentElement.getBoundingClientRect()
    dragRef.current={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,x:rect.left,y:rect.top,moved:false}
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  function moveAssistantDrag(e) {
    const d=dragRef.current
    if(!d || d.pointerId!==e.pointerId)return
    const dx=e.clientX-d.startX,dy=e.clientY-d.startY
    if(Math.abs(dx)>4||Math.abs(dy)>4)d.moved=true
    if(!d.moved)return
    const width=190,height=48
    setPosition({x:Math.max(8,Math.min(window.innerWidth-width,d.x+dx)),y:Math.max(8,Math.min(window.innerHeight-height,d.y+dy))})
  }
  function endAssistantDrag(e) {
    if(dragRef.current?.pointerId===e.pointerId)dragRef.current=null
  }
  const [sending,setSending] = useState(false)
  const [messages,setMessages] = useState([{role:'assistant',content:'Bonjour ! Je suis Yasmine Kaba, votre assistante IA LUMO SCHOOL. Comment puis-je vous aider aujourd’hui ?'}])
  async function sendMessage(e) {
    e?.preventDefault(); const prompt=input.trim(); if(!prompt || sending) return
    const next=[...messages,{role:'user',content:prompt}]; setMessages(next);setInput('');setSending(true)
    try {
      const {data,error}=await supabase.functions.invoke('yasmine-assistant',{body:{messages:next.slice(-12).map(({role,content})=>({role,content})),language,userRole,schoolName}})
      if(error) throw error; if(data?.error) throw new Error(data.error)
      setMessages(current=>[...current,{role:'assistant',content:data.reply || 'Je n’ai pas pu formuler une réponse. Réessayez.'}])
    } catch(err) {
      const msg=String(err.message||''); setMessages(current=>[...current,{role:'assistant',content:msg.includes('OPENAI_API_KEY')?'Mon moteur IA doit encore être configuré par le Fondateur. Ajoutez la clé API du fournisseur IA dans les secrets Supabase pour activer mes réponses.':'Je rencontre un problème de connexion. Réessayez dans quelques instants.'}])
    } finally {setSending(false)}
  }
  return <div className="fixed z-[60] flex flex-col items-end" style={position?{left:position.x,top:position.y}:{right:20,bottom:20}}>
    {open && <section className="mb-3 flex h-[min(590px,78vh)] w-[min(380px,calc(100vw-28px))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
      <header className="flex items-center gap-3 bg-[#101c35] px-4 py-4 text-white"><div className="grid h-10 w-10 place-items-center rounded-2xl bg-cyan-400 text-slate-950"><Bot size={22}/></div><div className="min-w-0 flex-1"><div className="font-extrabold">Yasmine Kaba</div><div className="text-[11px] text-cyan-100">Assistante IA · LUMO SCHOOL</div></div><button onClick={()=>setOpen(false)} aria-label="Fermer Yasmine" className="rounded-lg p-2 text-white/80 hover:bg-white/10"><X size={18}/></button></header>
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3"><div className="mx-auto mb-3 max-w-[270px] text-center text-[10px] leading-relaxed text-slate-400">Connectée à votre espace {schoolName ? '· '+schoolName : ''}. Ne partagez pas de mots de passe ni de données sensibles.</div>
        {messages.map((m,i)=><div key={i} className={m.role==='user'?'ml-8 rounded-2xl rounded-br-sm bg-[#10213d] p-3 text-sm text-white':'mr-6 rounded-2xl rounded-bl-sm border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-700'}>{m.content}</div>)}
        {sending&&<div className="mr-12 rounded-2xl bg-white p-3 text-xs text-slate-400">Yasmine réfléchit…</div>}
      </div>
      <form onSubmit={sendMessage} className="flex items-end gap-2 border-t border-slate-100 bg-white p-3"><textarea rows="1" maxLength="2000" value={input} onChange={e=>setInput(e.target.value)} placeholder="Écrivez à Yasmine…" className="max-h-24 min-h-11 flex-1 resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-cyan-500"/><button disabled={sending||!input.trim()} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-600 text-white disabled:opacity-40" aria-label="Envoyer"><Send size={17}/></button></form>
    </section>}
    <button onPointerDown={startAssistantDrag} onPointerMove={moveAssistantDrag} onPointerUp={endAssistantDrag} onPointerCancel={endAssistantDrag} onClick={()=>{if(dragRef.current?.moved)return;setOpen(!open)}} style={{touchAction:'none',cursor:'grab'}} aria-label="Déplacer ou ouvrir Yasmine Kaba" title="Maintenez et glissez pour déplacer l’assistante" className="ml-auto flex items-center gap-1.5 rounded-full bg-[#10213d] px-2 py-1.5 text-[11px] font-bold text-white shadow-lg ring-2 ring-cyan-100 transition hover:bg-cyan-800 active:cursor-grabbing"><span className="grid h-5 w-5 place-items-center rounded-full bg-cyan-300 text-slate-950"><Sparkles size={12}/></span>{open?'Fermer':'Yasmine Kaba'}</button>
  </div>
}

function PublicAboutPage(){
  return <div className="min-h-screen bg-[#f4f6fb] px-4 py-8 text-slate-900 md:px-8">
    <div className="mx-auto max-w-5xl">
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4"><Logo/><a href="/" className="secondary">Retour à LUMO SCHOOL <ArrowRight size={15}/></a></header>
      <section className="overflow-hidden rounded-3xl bg-[#101c35] p-6 text-white md:p-10">
        <div className="text-[10px] font-black uppercase tracking-[.22em] text-cyan-300">Notre identité · Écosystème Matengbeh</div>
        <h1 className="mt-4 text-3xl font-black md:text-5xl">LUMO SCHOOL</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300 md:text-base">Une plateforme numérique de gestion scolaire conçue pour aider les établissements à mieux organiser leurs activités, suivre les apprentissages et connecter leur communauté éducative.</p>
        <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400/15 text-cyan-300"><Globe2 size={23}/></div><div><div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Un produit de</div><div className="mt-1 text-lg font-extrabold">MATENGBEH INNOVATION</div></div></div>
      </section>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-lg font-black">Notre mission</h2><p className="mt-3 text-sm leading-7 text-slate-600">LUMO SCHOOL rassemble les outils essentiels à la vie d’un établissement dans un environnement numérique centralisé : gestion des élèves, classes et personnels, suivi pédagogique, présences, évaluations, scolarité, paiements, reçus, annonces et réunions.</p><p className="mt-3 text-sm leading-7 text-slate-600">Chaque membre dispose d’un espace adapté à son rôle et à ses responsabilités.</p></section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-lg font-black">L’entreprise</h2><p className="mt-3 text-sm leading-7 text-slate-600"><strong>MATENGBEH INNOVATION</strong> est l’entreprise mère qui porte LUMO SCHOOL. Elle développe des solutions numériques et des projets innovants pour répondre aux besoins des organisations et des communautés.</p><div className="mt-4 rounded-xl bg-slate-50 p-4"><div className="text-xs font-bold text-slate-500">Fondateur & CEO</div><div className="mt-1 text-lg font-black">Mohammed Kila</div></div></section>
      </div>
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-widest text-cyan-700">Contact officiel</div><h2 className="mt-1 text-2xl font-black">Restons en contact</h2><p className="mt-2 text-sm text-slate-500">Pour toute question, collaboration ou demande concernant LUMO SCHOOL et MATENGBEH INNOVATION.</p></div><div className="rounded-xl bg-cyan-50 p-3 text-cyan-800"><Mail size={22}/></div></div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <a href="mailto:skilakamara@gmail.com" className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-cyan-300 hover:bg-cyan-50/40"><Mail size={19} className="text-cyan-700"/><span><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">E-mail</span><strong className="text-sm">skilakamara@gmail.com</strong></span></a>
          <a href="https://wa.me/224613081363" className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"><PhoneCall size={19} className="text-emerald-700"/><span><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">WhatsApp · Guinée</span><strong className="text-sm">+224 613 08 13 63</strong></span></a>
          <a href="https://wa.me/15872880161" className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"><PhoneCall size={19} className="text-emerald-700"/><span><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">WhatsApp · International</span><strong className="text-sm">+1 587 288 0161</strong></span></a>
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"><Users size={19} className="text-violet-700"/><span><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Fondateur & CEO</span><strong className="text-sm">Mohammed Kila</strong></span></div>
        </div>
      </section>
      <footer className="py-7 text-center text-xs text-slate-400">© 2026 LUMO SCHOOL · Un produit MATENGBEH INNOVATION</footer>
    </div>
  </div>
}

function Logo({light=false}) { return <div className="flex items-center"><img src="/icons/lumo-logo.svg" alt="LUMO SCHOOL MANAGEMENT" className="block h-auto w-[150px] max-w-[48vw] rounded-lg object-contain"/></div> }
function Centered({children}) { return <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] p-4">{children}</div> }
function Panel({children}) { return <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">{children}</div> }
function LoaderText({children}) { return <div className="text-sm font-semibold text-slate-500">{children}</div> }
function Field({label,children}) { return <label className="block"><span className="mb-1.5 block text-xs font-bold text-slate-600">{label}</span>{children}</label> }
function Alerts({error,notice}) { return <>{error&&<div className="mt-4 flex gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} className="shrink-0"/><span>{error}</span></div>}{notice&&<div className="mt-4 flex gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={17} className="shrink-0"/><span>{notice}</span></div>}</> }
function Metric({icon:Icon,label,value,detail}) { return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-sm text-slate-500"><span>{label}</span><span className="rounded-xl bg-cyan-50 p-2 text-cyan-700"><Icon size={19}/></span></div><div className="mt-4 text-3xl font-black">{value}</div><div className="mt-1 text-xs text-slate-400">{detail}</div></div> }
function Empty({children}) { return <div className="py-10 text-center text-sm text-slate-400">{children}</div> }
function SchoolTable({rows}) { return rows.length?<div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b text-[11px] uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Établissement</th><th className="px-3 py-3">Contact</th><th className="px-3 py-3">Statut</th><th className="px-3 py-3">Créé le</th></tr></thead><tbody>{rows.map(s=><tr key={s.id} className="border-b border-slate-100 last:border-0"><td className="px-3 py-4"><div className="font-bold">{s.name}</div><div className="text-xs text-slate-400">{s.slug}</div></td><td className="px-3 py-4 text-xs text-slate-500">{s.email||s.phone||'—'}</td><td className="px-3 py-4"><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">{s.status}</span></td><td className="px-3 py-4 text-xs text-slate-500">{date(s.created_at)}</td></tr>)}</tbody></table></div>:<Empty>Aucun établissement enregistré.</Empty> }
function LicenseTable({rows,schoolName}) { return rows.length?<div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead><tr className="border-b text-[11px] uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Durée</th><th className="px-3 py-3">Établissement</th><th className="px-3 py-3">Statut</th><th className="px-3 py-3">Créé le</th><th className="px-3 py-3">Expiration</th></tr></thead><tbody>{rows.map(x=><tr key={x.id} className="border-b border-slate-100 last:border-0"><td className="px-3 py-4 font-bold">{x.duration_months} mois</td><td className="px-3 py-4 text-xs">{schoolName(x.school_id)}</td><td className="px-3 py-4 text-xs">{x.status}</td><td className="px-3 py-4 text-xs text-slate-500">{date(x.created_at)}</td><td className="px-3 py-4 text-xs text-slate-500">{date(x.expires_at)}</td></tr>)}</tbody></table></div>:<Empty>Aucune licence générée pour le moment.</Empty> }



function MeetingsHub({school,role,classes:assignedClasses=[]}){
  const classes=Array.isArray(assignedClasses)?assignedClasses:[]
  const canCreate=['school_admin','general_secretary','director','deputy_director','teacher'].includes(role)
  const [items,setItems]=useState([]),[form,setForm]=useState({title:'',description:'',audience:role==='teacher'?'class':'all',class_label:classes[0]||'',starts_at:new Date(Date.now()+1800000).toISOString().slice(0,16)}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[active,setActive]=useState(null),[localStream,setLocalStream]=useState(null),[remoteStreams,setRemoteStreams]=useState([]),[muted,setMuted]=useState(false),[cameraOff,setCameraOff]=useState(false)
  const userId=useRef(null),channelRef=useRef(null),peersRef=useRef(new Map()),localStreamRef=useRef(null),pendingIceRef=useRef(new Map()),localVideo=useRef(null),remoteVideoRefs=useRef(new Map())
  const load=useCallback(async()=>{const {data,error:e}=await supabase.from('school_meetings').select('id,title,description,audience,class_label,starts_at,ends_at,meeting_code,created_by,status').eq('school_id',school.id).order('starts_at',{ascending:false}).limit(60);if(e)setError(e.message);else setItems(data||[])},[school.id])
  useEffect(()=>{load()},[load])
  useEffect(()=>{if(localVideo.current&&localStream)localVideo.current.srcObject=localStream},[localStream,active])
  useEffect(()=>{remoteStreams.forEach(x=>{const el=remoteVideoRefs.current.get(x.id);if(el&&el.srcObject!==x.stream)el.srcObject=x.stream})},[remoteStreams])
  async function createMeeting(e){e.preventDefault();setError('');setNotice('');if(!canCreate)return;if(role==='teacher'&&(form.audience!=='class'||!classes.includes(form.class_label))){setError('Un enseignant ne peut programmer que pour une classe qui lui est attribuée.');return}if(form.audience==='class'&&!form.class_label.trim()){setError('Indique la classe concernée.');return}setBusy(true);try{const {data:u}=await supabase.auth.getUser();const {error:e2}=await supabase.from('school_meetings').insert({school_id:school.id,title:form.title.trim(),description:form.description.trim()||null,audience:form.audience,class_label:form.audience==='class'?form.class_label.trim():null,starts_at:new Date(form.starts_at).toISOString(),created_by:u.user.id});if(e2)throw e2;setForm(v=>({...v,title:'',description:''}));setNotice('Réunion programmée. Les personnes autorisées la verront dans leur espace.');await load()}catch(err){setError(err.message||'Impossible de programmer la réunion.')}finally{setBusy(false)}}
  async function sendSignal(payload){if(channelRef.current)await channelRef.current.send({type:'broadcast',event:'signal',payload:{...payload,from:userId.current}})}
  function getPeer(remoteId,stream){if(peersRef.current.has(remoteId))return peersRef.current.get(remoteId);const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});stream.getTracks().forEach(track=>pc.addTrack(track,stream));pc.onicecandidate=e=>{if(e.candidate)sendSignal({target:remoteId,candidate:e.candidate})};pc.ontrack=e=>{const remote=e.streams?.[0]||new MediaStream([e.track]);setRemoteStreams(current=>[...current.filter(x=>x.id!==remoteId),{id:remoteId,stream:remote}])};pc.onconnectionstatechange=()=>{if(['failed','closed','disconnected'].includes(pc.connectionState))setRemoteStreams(current=>current.filter(x=>x.id!==remoteId))};peersRef.current.set(remoteId,pc);return pc}
  async function joinMeeting(meeting,withVideo=true){setError('');setNotice('');try{const {data:u,error:authError}=await supabase.auth.getUser();if(authError||!u.user)throw new Error('Connecte-toi pour rejoindre la réunion.');userId.current=u.user.id;const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:withVideo});localStreamRef.current=stream;setLocalStream(stream);setActive(meeting);const ch=supabase.channel('school-meeting:'+meeting.id,{config:{private:true,broadcast:{ack:true,self:false}}});channelRef.current=ch;ch.on('broadcast',{event:'signal'},async({payload})=>{try{if(!payload||payload.from===userId.current)return;const sender=payload.from;if(payload.type==='hello'){if(userId.current>sender)await sendSignal({target:sender,type:'hello_ack'});else{const pc=getPeer(sender,stream);if(pc.signalingState==='stable'){const offer=await pc.createOffer();await pc.setLocalDescription(offer);await sendSignal({target:sender,description:pc.localDescription})}}}else if(payload.type==='hello_ack'){if(userId.current<sender){const pc=getPeer(sender,stream);if(pc.signalingState==='stable'){const offer=await pc.createOffer();await pc.setLocalDescription(offer);await sendSignal({target:sender,description:pc.localDescription})}}}else if(payload.target===userId.current&&payload.description){const pc=getPeer(sender,stream);await pc.setRemoteDescription(payload.description);for(const candidate of pendingIceRef.current.get(sender)||[])await pc.addIceCandidate(candidate);pendingIceRef.current.delete(sender);if(payload.description.type==='offer'){const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await sendSignal({target:sender,description:pc.localDescription})}}else if(payload.target===userId.current&&payload.candidate){const pc=peersRef.current.get(sender);if(pc){if(pc.remoteDescription)await pc.addIceCandidate(payload.candidate);else pendingIceRef.current.set(sender,[...(pendingIceRef.current.get(sender)||[]),payload.candidate])}}}catch(err){setError('Connexion audio/vidéo : '+(err.message||'signalisation impossible'))}});ch.subscribe(async status=>{if(status==='SUBSCRIBED')await sendSignal({type:'hello'});if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')setError('Impossible de rejoindre le salon. Vérifie ton accès et ta connexion.')})}catch(err){setError(err.name==='NotAllowedError'?'Autorise l’accès au microphone et à la caméra.':err.message||'Impossible de démarrer l’appel.')}} 
  async function leaveMeeting(){if(channelRef.current){await supabase.removeChannel(channelRef.current);channelRef.current=null}peersRef.current.forEach(pc=>pc.close());peersRef.current.clear();localStream?.getTracks().forEach(t=>t.stop());localStreamRef.current=null;pendingIceRef.current.clear();setLocalStream(null);setRemoteStreams([]);setActive(null)}
  function toggleMic(){localStream?.getAudioTracks().forEach(t=>t.enabled=!t.enabled);setMuted(v=>!v)}
  function toggleCamera(){localStream?.getVideoTracks().forEach(t=>t.enabled=!t.enabled);setCameraOff(v=>!v)}
  useEffect(()=>()=>{if(channelRef.current)supabase.removeChannel(channelRef.current);peersRef.current.forEach(pc=>pc.close());localStreamRef.current?.getTracks().forEach(t=>t.stop())},[])
  const fmt=v=>new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v))
  if(active)return <section className="lumo-panel mt-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-widest text-violet-600">Salle de réunion</div><h2 className="text-xl font-black">{active.title}</h2><p className="text-xs text-slate-500">{fmt(active.starts_at)}</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">En appel</span></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="relative overflow-hidden rounded-2xl bg-slate-950">{localStream?.getVideoTracks().length?<video ref={localVideo} autoPlay muted playsInline className="aspect-video w-full object-cover"/>:<div className="grid aspect-video place-items-center text-sm font-bold text-white"><PhoneCall size={28}/> Appel audio</div>}<span className="absolute bottom-2 left-2 rounded-lg bg-black/60 px-2 py-1 text-xs text-white">Vous</span></div>{remoteStreams.map(x=><div key={x.id} className="relative overflow-hidden rounded-2xl bg-slate-950"><video ref={el=>{if(el)remoteVideoRefs.current.set(x.id,el)}} autoPlay playsInline className="aspect-video w-full object-cover"/><span className="absolute bottom-2 left-2 rounded-lg bg-black/60 px-2 py-1 text-xs text-white">Participant</span></div>)}</div><div className="mt-4 flex flex-wrap justify-center gap-3"><button onClick={toggleMic} className="secondary">{muted?<MicOff size={16}/>:<Mic size={16}/>} {muted?'Activer le micro':'Couper le micro'}</button><button onClick={toggleCamera} className="secondary">{cameraOff?<Video size={16}/>:<VideoOff size={16}/>} {cameraOff?'Activer la caméra':'Couper la caméra'}</button><button onClick={leaveMeeting} className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white"><PhoneOff size={16}/> Quitter l’appel</button></div><p className="mt-3 text-center text-[11px] text-slate-400">La qualité dépend du réseau et des permissions caméra/micro.</p></section>
  return <section className="lumo-panel mt-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Video size={18} className="text-violet-700"/><h2 className="font-black">Réunions et appels</h2></div><div className="flex items-center gap-2"><span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">{items.length} réunion(s)</span>{canCreate&&<button type="button" disabled={busy||(role==='teacher'&&!classes.length)} className="primary" onClick={async()=>{setBusy(true);setError('');try{const {data:u}=await supabase.auth.getUser();const {data,error:e}=await supabase.from('school_meetings').insert({school_id:school.id,title:'Appel instantané',audience:role==='teacher'?'class':'all',class_label:role==='teacher'?(classes[0]||null):null,starts_at:new Date().toISOString(),created_by:u.user.id}).select('id,title,starts_at,audience,meeting_code,created_by,status').single();if(e)throw e;await load();joinMeeting(data)}catch(err){setError(err.message||'Impossible de démarrer l’appel.')}finally{setBusy(false)}}}><PhoneCall size={15}/> Démarrer un appel</button>}</div></div><p className="mb-4 text-xs text-slate-500">Programmez une réunion ou rejoignez une salle audio/vidéo.</p>{error&&<p className="mb-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}{notice&&<p className="mb-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700">{notice}</p>}{canCreate&&<form onSubmit={createMeeting} className="mb-5 grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2"><div className="sm:col-span-2"><h3 className="text-sm font-black">Programmer une réunion</h3></div><Field label="Titre"><input required minLength={3} maxLength={180} className="field" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></Field><Field label="Date et heure"><input required type="datetime-local" className="field" value={form.starts_at} onChange={e=>setForm({...form,starts_at:e.target.value})}/></Field><Field label="Participants"><select className="field" value={form.audience} onChange={e=>setForm({...form,audience:e.target.value})}>{role!=='teacher'&&<><option value="all">Toute l’école</option><option value="staff">Personnel uniquement</option></>}<option value="class">Une classe</option></select></Field>{form.audience==='class'&&<Field label="Classe concernée">{role==='teacher'?<select required className="field" value={form.class_label} onChange={e=>setForm({...form,class_label:e.target.value})}>{classes.map(x=><option key={x} value={x}>{x}</option>)}</select>:<input required className="field" value={form.class_label} onChange={e=>setForm({...form,class_label:e.target.value})} placeholder="Ex. Terminale A"/>}</Field>}<div className="sm:col-span-2"><Field label="Ordre du jour (facultatif)"><textarea className="field min-h-20" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></Field></div><button disabled={busy} className="primary sm:col-span-2"><CalendarDays size={15}/>{busy?'Enregistrement…':'Programmer la réunion'}</button></form>}<div className="space-y-3">{items.map(item=><article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-4"><div className="min-w-0"><h3 className="font-bold">{item.title}</h3><p className="mt-1 text-xs text-slate-500">{fmt(item.starts_at)} · {item.audience==='all'?'Toute l’école':item.audience==='staff'?'Personnel':item.class_label}</p>{item.description&&<p className="mt-2 whitespace-pre-wrap text-xs text-slate-600">{item.description}</p>}</div><div className="flex gap-2"><button onClick={()=>joinMeeting(item,false)} className="secondary"><PhoneCall size={15}/> Audio</button><button onClick={()=>joinMeeting(item,true)} className="primary"><Video size={15}/> Vidéo</button></div></article>)}{!items.length&&<p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-400">Aucune réunion programmée pour le moment.</p>}</div></section>
}


function TeacherAnnouncementComposer({school,classes:assignedClasses=[]}){
  const classes=Array.isArray(assignedClasses)?assignedClasses:[]
  const [form,setForm]=useState({title:'',body:'',class_label:classes[0]||''})
  const [items,setItems]=useState([])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const load=useCallback(async()=>{const {data,error:e}=await supabase.from('school_announcements').select('id,title,body,class_label,published_at').eq('school_id',school.id).eq('audience','class').order('published_at',{ascending:false}).limit(30);if(e)setError(e.message);else setItems(data||[])},[school.id])
  useEffect(()=>{load()},[load])
  async function publish(e){e.preventDefault();setError('');setNotice('');if(!form.class_label||form.title.trim().length<3||!form.body.trim()){setError('Choisis une classe et complète le titre et le message.');return}setBusy(true);try{const {data:u}=await supabase.auth.getUser();const {error:e2}=await supabase.from('school_announcements').insert({school_id:school.id,title:form.title.trim(),body:form.body.trim(),audience:'class',class_label:form.class_label,created_by:u.user.id,is_published:true});if(e2)throw e2;const {error:pushError}=await supabase.functions.invoke('lumo-push',{body:{action:'send',school_id:school.id,notification:{title:form.title.trim(),body:form.body.trim(),audience:'class',class_label:form.class_label}}});setForm(v=>({...v,title:'',body:''}));setNotice(pushError?'Annonce publiée, mais les notifications push n’ont pas été envoyées.':'Annonce publiée et notifications envoyées aux appareils abonnés de la classe.');await load()}catch(err){setError(err.message||'Publication impossible.')}finally{setBusy(false)}}
  return <section className="lumo-panel mt-4"><h3 className="font-black">Annonces à mes classes</h3><p className="mt-1 text-xs text-slate-500">Tu peux communiquer uniquement aux classes qui te sont attribuées.</p>{error&&<p className="mt-3 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}{notice&&<p className="mt-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{notice}</p>}<form onSubmit={publish} className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="Classe"><select className="field" value={form.class_label} onChange={e=>setForm({...form,class_label:e.target.value})}>{classes.map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Titre"><input required minLength={3} maxLength={180} className="field" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></Field><div className="sm:col-span-2"><Field label="Message"><textarea required maxLength={10000} className="field min-h-28" value={form.body} onChange={e=>setForm({...form,body:e.target.value})}/></Field></div><button disabled={busy||!classes.length} className="primary sm:col-span-2"><Send size={15}/>{busy?'Publication…':'Publier pour cette classe'}</button></form><div className="mt-5 space-y-2">{items.map(x=><article key={x.id} className="rounded-xl border border-slate-100 p-3"><div className="flex flex-wrap justify-between gap-2"><strong className="text-sm">{x.title}</strong><span className="text-[10px] text-violet-600">{x.class_label} · {date(x.published_at)}</span></div><p className="mt-2 whitespace-pre-wrap text-xs text-slate-600">{x.body}</p></article>)}</div></section>
}

const LUMO_VAPID_PUBLIC_KEY = 'BB8nYuctKqQ6UrAB-jTZdrPtwfyyDLsJvJG9rt6Pz9pSJEm2HaR42Z2aW_6qVD5rM4C6nffbhpnemcJRT1IAs4c'
function urlBase64ToUint8Array(value) { const padding='='.repeat((4-value.length%4)%4); const raw=atob((value+padding).replace(/-/g,'+').replace(/_/g,'/')); return Uint8Array.from([...raw].map(char=>char.charCodeAt(0))) }

function SchoolNotificationCenter({schoolId,userEmail,role,fullPage=false}) {
  const [items,setItems]=useState([])
  const [open,setOpen]=useState(false)
  const [readIds,setReadIds]=useState(()=>{try{return JSON.parse(localStorage.getItem('lumo_read_notifications_'+schoolId+'_'+userEmail)||'[]')}catch{return []}})
  const [permission,setPermission]=useState(typeof Notification!=='undefined'?Notification.permission:'unsupported')
  const [pushEnabled,setPushEnabled]=useState(false)
  const [message,setMessage]=useState('')
  useEffect(()=>{let active=true;if(new URLSearchParams(window.location.search).get('notifications')==='1')setOpen(true);if('serviceWorker' in navigator){const onMessage=event=>{if(event.data?.type==='LUMO_OPEN_NOTIFICATIONS')setOpen(true)};navigator.serviceWorker.addEventListener('message',onMessage);navigator.serviceWorker.ready.then(reg=>reg.pushManager.getSubscription()).then(sub=>{if(active)setPushEnabled(!!sub)}).catch(()=>{});return()=>{active=false;navigator.serviceWorker.removeEventListener('message',onMessage)}}return()=>{active=false}},[])
  const load=useCallback(async()=>{
    if(!schoolId)return
    const {data,error}=await supabase.from('school_announcements').select('id,title,body,audience,class_label,published_at,expires_at').eq('school_id',schoolId).eq('is_published',true).order('published_at',{ascending:false}).limit(50)
    if(!error)setItems((data||[]).filter(x=>!x.expires_at||new Date(x.expires_at)>new Date()).filter(x=>{
      if(role==='student'||role==='parent')return ['all','students','families','class'].includes(x.audience)
      if(role==='teacher'||role==='chef_de_classe')return ['all','staff','class'].includes(x.audience)
      return true
    }))
  },[schoolId,role])
  useEffect(()=>{
    load()
    if(!schoolId)return
    const channel=supabase.channel('lumo-notifications-'+schoolId+'-'+String(userEmail||'').replace(/[^a-z0-9]/gi,''))
      .on('postgres_changes',{event:'*',schema:'public',table:'school_announcements',filter:'school_id=eq.'+schoolId},()=>load()).subscribe()
    return()=>{supabase.removeChannel(channel)}
  },[load,schoolId,userEmail])
  const unread=items.filter(x=>!readIds.includes(x.id)).length
  function markAllRead(){const ids=items.map(x=>x.id);setReadIds(ids);try{localStorage.setItem('lumo_read_notifications_'+schoolId+'_'+userEmail,JSON.stringify(ids))}catch{}}
  async function enableDeviceNotifications(){
    try{
      if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window)){setMessage(/iPhone|iPad|iPod/i.test(navigator.userAgent)?'Sur iPhone ou iPad, ajoute LUMO SCHOOL à l’écran d’accueil, ouvre-la depuis son icône, puis réessaie.':'Les notifications push ne sont pas prises en charge par ce navigateur.');return}
      const result=await Notification.requestPermission();setPermission(result)
      if(result!=='granted'){setMessage('Autorisation non accordée. Active-la dans les réglages de Safari ou de l’application.');return}
      const registration=await navigator.serviceWorker.ready
      let subscription=await registration.pushManager.getSubscription()
      if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(LUMO_VAPID_PUBLIC_KEY)})
      const {error}=await supabase.functions.invoke('lumo-push',{body:{action:'subscribe',school_id:schoolId,subscription:subscription.toJSON()}})
      if(error)throw error
      setPushEnabled(true)
      setMessage('Notifications push activées sur cet appareil. Tu recevras les nouvelles annonces même lorsque LUMO SCHOOL est en arrière-plan.')
    }catch(error){setMessage(error.message||'Impossible d’activer les notifications sur cet appareil.')}
  }
  return <section className={fullPage?'lumo-panel':'relative'}>
    {!fullPage&&<button type="button" onClick={()=>setOpen(v=>!v)} className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50" title="Notifications" aria-label="Notifications"><Bell size={18}/>{unread>0&&<span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white">{unread>9?'9+':unread}</span>}</button>}
    {(fullPage||open)&&<div className={fullPage?'':'absolute right-0 top-12 z-[90] w-[min(92vw,390px)]'}><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4"><div><h3 className="font-black text-slate-900">Centre de notifications</h3><p className="mt-0.5 text-[11px] text-slate-500">{unread} non lue(s) · mises à jour en direct</p></div><div className="flex items-center gap-2">{items.length>0&&<button onClick={markAllRead} className="text-[10px] font-bold text-violet-700">Tout lire</button>}{!fullPage&&<button onClick={()=>setOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={17}/></button>}</div></div>
      <div className={fullPage?'max-h-none divide-y divide-slate-100':'max-h-[55vh] divide-y divide-slate-100 overflow-y-auto'}>
        {items.map(item=><article key={item.id} className={'p-4 '+(!readIds.includes(item.id)?'bg-violet-50/60':'bg-white')}><div className="flex items-start gap-3"><span className="mt-0.5 rounded-lg bg-violet-100 p-2 text-violet-700"><BellRing size={15}/></span><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><h4 className="text-sm font-bold text-slate-900">{item.title}</h4>{!readIds.includes(item.id)&&<span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-600"/>}</div><p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-600">{item.body}</p><div className="mt-2 text-[10px] text-slate-400">{item.published_at?new Date(item.published_at).toLocaleString('fr-FR'):'Nouvelle notification'}</div></div></div></article>)}
        {!items.length&&<div className="p-8 text-center"><Bell size={25} className="mx-auto mb-2 text-slate-300"/><p className="text-sm font-semibold text-slate-600">Aucune notification</p><p className="mt-1 text-xs text-slate-400">Les nouvelles annonces apparaîtront ici.</p></div>}
      </div>
      <div className="border-t border-slate-100 bg-slate-50 p-3"><button type="button" onClick={enableDeviceNotifications} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"><BellRing size={15}/>{pushEnabled?'Notifications push activées':permission==='granted'?'Activer les notifications push':'Activer les notifications sur cet appareil'}</button>{message&&<p className="mt-2 text-[11px] leading-5 text-slate-500">{message}</p>}<p className="mt-2 text-[10px] leading-4 text-slate-400">Les alertes push sont envoyées aux appareils abonnés lors de la publication d’une annonce.</p></div>
    </div></div>}
  </section>
}

function SchoolAnnouncementsFeed({schoolId,role}){
  const [items,setItems]=useState([])
  const [error,setError]=useState('')
  useEffect(()=>{
    let alive=true
    supabase.from('school_announcements').select('id,title,body,audience,class_label,published_at,expires_at').eq('school_id',schoolId).eq('is_published',true).order('published_at',{ascending:false}).limit(6).then(({data,error:e})=>{if(!alive)return;if(e)setError(e.message);else setItems(data||[])})
    return()=>{alive=false}
  },[schoolId])
  if(!items.length&&!error)return null
  return <section className="lumo-panel mb-5"><div className="mb-3 flex items-center gap-2"><Send size={17} className="text-cyan-700"/><h2 className="font-black">Annonces de l’établissement</h2></div>{error?<p className="text-xs text-rose-600">Impossible de charger les annonces.</p>:<div className="space-y-3">{items.map(item=><article key={item.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-bold">{item.title}</h3><span className="text-[10px] text-violet-600">{item.audience==='class'?'Classe : '+item.class_label:item.audience==='staff'?'Personnel':item.audience==='families'?'Parents et élèves':item.audience==='students'?'Élèves':'Toute l’école'}</span></div><span className="text-[10px] text-slate-400">{date(item.published_at)}</span></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.body}</p></article>)}</div>}</section>
}
function AccountantExpenseLedger({school}){
  const [items,setItems]=useState([])
  const [attachmentFile,setAttachmentFile]=useState(null)
  const [form,setForm]=useState({expense_date:new Date().toISOString().slice(0,10),category:'Fonctionnement',description:'',amount:'',payment_method:'cash',vendor:''})
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const currency=school.currency_code||'GNF'
  const fmt=n=>{try{return new Intl.NumberFormat('fr-FR',{style:'currency',currency,maximumFractionDigits:currency==='GNF'?0:2}).format(Number(n)||0)}catch{return (Number(n)||0).toLocaleString('fr-FR')+' '+currency}}
  const load=useCallback(async()=>{const {data,error:e}=await supabase.from('school_expenses').select('id,expense_date,category,description,amount,payment_method,vendor,status,attachment_path,approval_note').eq('school_id',school.id).order('expense_date',{ascending:false}).limit(300);if(e)setError(e.message);else setItems(data||[])},[school.id])
  useEffect(()=>{load()},[load])
  async function save(e){e.preventDefault();setError('');setNotice('');const amount=Number(form.amount);if(!form.description.trim()||!Number.isFinite(amount)||amount<=0){setError('Saisis une description et un montant supérieur à zéro.');return}if(attachmentFile&&(!['application/pdf','image/jpeg','image/png'].includes(attachmentFile.type)||attachmentFile.size>10*1024*1024)){setError('Le justificatif doit être un PDF, JPG ou PNG de 10 Mo maximum.');return}setBusy(true);let uploadedPath=null;try{const user=(await supabase.auth.getUser()).data.user;if(!user)throw new Error('Session utilisateur introuvable.');if(attachmentFile){const ext=attachmentFile.type==='application/pdf'?'pdf':attachmentFile.type==='image/png'?'png':'jpg';uploadedPath=school.id+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;const {error:uploadError}=await supabase.storage.from('school-expense-documents').upload(uploadedPath,attachmentFile,{contentType:attachmentFile.type,upsert:false});if(uploadError)throw uploadError}const {error:e2}=await supabase.from('school_expenses').insert({school_id:school.id,expense_date:form.expense_date,category:form.category,description:form.description.trim(),amount,currency_code:currency,payment_method:form.payment_method,vendor:form.vendor.trim()||null,attachment_path:uploadedPath,created_by:user.id,status:'pending'});if(e2)throw e2;setNotice('Dépense soumise à l’approbation de l’Administrateur.');setForm(v=>({...v,description:'',amount:'',vendor:''}));setAttachmentFile(null);await load()}catch(err){if(uploadedPath)await supabase.storage.from('school-expense-documents').remove([uploadedPath]);setError(err.message||'Impossible d’enregistrer la dépense.')}finally{setBusy(false)}}
  return <section className="lumo-panel mt-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-black">Dépenses de l’établissement</h2><p className="mt-1 text-xs text-slate-500">Registre financier réservé au personnel autorisé.</p></div><div className="text-right"><div className="text-[10px] text-slate-500">Approuvées et historiques</div><strong className="text-rose-700">{fmt(items.filter(x=>x.status==='approved'||x.status==='legacy_record').reduce((n,x)=>n+Number(x.amount||0),0))}</strong><div className="mt-1 text-[10px] text-amber-700">En attente : {fmt(items.filter(x=>x.status==='pending').reduce((n,x)=>n+Number(x.amount||0),0))}</div></div></div>{error&&<p className="mb-3 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}{notice&&<p className="mb-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{notice}</p>}<form onSubmit={save} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Field label="Date"><input type="date" className="field" value={form.expense_date} onChange={e=>setForm({...form,expense_date:e.target.value})}/></Field><Field label="Catégorie"><select className="field" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['Fonctionnement','Salaires','Électricité et eau','Transport','Matériel pédagogique','Entretien','Autre'].map(x=><option key={x}>{x}</option>)}</select></Field><Field label={'Montant ('+currency+')'}><input type="number" min="0.01" step="any" required className="field" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></Field><Field label="Mode de paiement"><select className="field" value={form.payment_method} onChange={e=>setForm({...form,payment_method:e.target.value})}><option value="cash">Espèces</option><option value="bank_transfer">Virement</option><option value="mobile_money">Mobile money</option><option value="card">Carte</option><option value="other">Autre</option></select></Field><div className="sm:col-span-2"><Field label="Description"><input required className="field" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></Field></div><Field label="Fournisseur / bénéficiaire"><input className="field" value={form.vendor} onChange={e=>setForm({...form,vendor:e.target.value})}/></Field><Field label="Justificatif (PDF, JPG, PNG · 10 Mo max)"><input key={attachmentFile?.name||'no-expense-file'} type="file" accept="application/pdf,image/jpeg,image/png" className="field" onChange={e=>setAttachmentFile(e.target.files?.[0]||null)}/></Field><div className="flex items-end"><button disabled={busy} className="primary w-full">{busy?'Soumission…':'Soumettre à l’Administrateur'}</button></div></form><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase text-slate-400"><th className="py-3">Date</th><th>Catégorie</th><th>Description</th><th>Statut</th><th className="text-right">Montant</th></tr></thead><tbody>{items.map(x=><tr key={x.id} className="border-b border-slate-100"><td className="py-3 text-xs">{date(x.expense_date)}</td><td>{x.category}</td><td>{x.description}{x.attachment_path&&<span className="ml-2 text-[10px] text-cyan-700">Justificatif joint</span>}</td><td className="text-xs font-bold">{x.status==='approved'?'Approuvée':x.status==='rejected'?'Rejetée':x.status==='legacy_record'?'Historique':'En attente'}{x.approval_note&&<div className="font-normal text-slate-500">{x.approval_note}</div>}</td><td className="text-right font-bold">{fmt(x.amount)}</td></tr>)}</tbody></table></div></section>
}

function StudentParentWorkspace({workspace,userEmail,onSignOut,language='fr',onLanguageChange=()=>{}}) {
  const school=workspace.schools||{}
  const isParent=workspace.role==='parent'
  const [students,setStudents]=useState([])
  const [grades,setGrades]=useState([])
  const [attendance,setAttendance]=useState([])
  const [homework,setHomework]=useState([])
  const [payments,setPayments]=useState([])
  const [academicDocs,setAcademicDocs]=useState([])
  const [error,setError]=useState('')
  const classes=[...new Set(students.map(x=>x.class_label).filter(Boolean))]
  const load=useCallback(async()=>{
    setError('')
    try{
      const {data:userData,error:userError}=await supabase.auth.getUser()
      if(userError)throw userError
      const uid=userData.user?.id
      let studentIds=[]
      if(isParent){
        const {data:links,error:linkError}=await supabase.from('parent_student_links').select('student_id').eq('school_id',school.id).eq('parent_user_id',uid)
        if(linkError)throw linkError
        studentIds=(links||[]).map(x=>x.student_id)
      }
      const query=supabase.from('students').select('id,first_name,last_name,student_number,class_label,unit_id,status,date_of_birth,registration_fee').eq('school_id',school.id)
      const result=isParent?(studentIds.length?await query.in('id',studentIds):{data:[],error:null}):await query.eq('profile_id',uid)
      if(result.error)throw result.error
      const rows=result.data||[]
      setStudents(rows)
      const ids=rows.map(x=>x.id),classes=[...new Set(rows.map(x=>x.class_label).filter(Boolean))]
      if(!ids.length){setGrades([]);setAttendance([]);setHomework([]);setPayments([]);setAcademicDocs([]);return}
      const [g,a,h,p,d]=await Promise.all([
        supabase.from('student_assessments').select('id,student_id,subject,assessment_name,score,max_score,assessment_date,remarks').eq('school_id',school.id).in('student_id',ids).order('assessment_date',{ascending:false}),
        supabase.from('student_attendance').select('id,student_id,attendance_date,status,reason').eq('school_id',school.id).in('student_id',ids).order('attendance_date',{ascending:false}).limit(100),
        supabase.from('school_homework').select('id,class_label,subject_label,title,instructions,due_date,created_at,attachment_path,assignment_type').eq('school_id',school.id).in('class_label',classes).order('created_at',{ascending:false}).limit(100),
        supabase.from('student_payments').select('id,student_id,receipt_number,amount,currency_code,created_at').eq('school_id',school.id).in('student_id',ids).order('created_at',{ascending:false}).limit(100),
        supabase.from('school_academic_documents').select('id,student_id,document_type,serial_number,average,status,issued_at,verification_token').eq('school_id',school.id).in('student_id',ids).order('issued_at',{ascending:false}).limit(100)
      ])
      for(const x of [g,a,h,p,d])if(x.error)throw x.error
      setGrades(g.data||[]);setAttendance(a.data||[]);setHomework(h.data||[]);setPayments(p.data||[]);setAcademicDocs(d.data||[])
    }catch(err){setError(err.message||'Impossible de charger votre espace.')}
  },[school.id,isParent])
  useEffect(()=>{load()},[load])
  const fmtDate=v=>v?date(v):'—'
  async function printReportCard(student){
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
    const rows=grades.filter(g=>g.student_id===student.id)
    const grouped=Object.values(rows.reduce((acc,g)=>{const key=g.subject||'Autre';if(!acc[key])acc[key]={subject:key,score:0,max:0,count:0};acc[key].score+=Number(g.score)||0;acc[key].max+=Number(g.max_score)||0;acc[key].count++;return acc},{}))
    const average=rows.length?Math.round(rows.reduce((n,g)=>n+(Number(g.score)/Math.max(1,Number(g.max_score)))*20,0)/rows.length*100)/100:0
    const records=attendance.filter(a=>a.student_id===student.id)
    const [logoResult,stampResult]=await Promise.all([
      school.logo_path?supabase.storage.from('school-branding').createSignedUrl(school.logo_path,3600):Promise.resolve({data:null}),
      school.stamp_path?supabase.storage.from('school-branding').createSignedUrl(school.stamp_path,3600):Promise.resolve({data:null})
    ])
    const logoUrl=logoResult.data?.signedUrl||''
    const stampUrl=stampResult.data?.signedUrl||''
    const logoMarkup=logoUrl?'<img src="'+esc(logoUrl)+'" style="max-width:86px;max-height:70px;object-fit:contain;background:white;border-radius:8px;padding:5px">':(isDemoSchool?'<img src="/lumo-demo-logo.svg" style="max-width:86px;max-height:70px;object-fit:contain;background:white;border-radius:8px;padding:5px">':'')
    const stampMarkup=stampUrl?'<img src="'+esc(stampUrl)+'" style="width:110px;height:90px;object-fit:contain">':(isDemoSchool?'<img src="/lumo-demo-stamp.svg" style="width:130px;height:94px;object-fit:contain">':'<div style="height:80px"></div>')
    const qrData='LUMO SCHOOL | BULLETIN | '+(student.student_number||student.id)+' | '+new Date().toISOString().slice(0,10)
    const qrMarkup='<img alt="QR code du bulletin" width="108" height="108" src="https://api.qrserver.com/v1/create-qr-code/?size=108x108&data='+encodeURIComponent(qrData)+'">'
    const html='<!doctype html><html lang="fr"><meta charset="utf-8"><title>Bulletin - '+esc(student.first_name)+' '+esc(student.last_name)+'</title><style>body{font-family:Arial,sans-serif;color:#18243a;margin:0;padding:34px;background:#f1f4f8}.sheet{max-width:820px;margin:auto;background:#fff;padding:38px;border-radius:18px}.head{background:#101c35;color:white;padding:24px;border-radius:14px}.head small{color:#b6a5ff;letter-spacing:2px;font-weight:bold}.head h1{margin:10px 0 4px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:22px 0}.meta div{background:#f4f6fa;padding:12px;border-radius:9px;font-size:13px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{text-align:left;padding:12px;border-bottom:1px solid #e6eaf0;font-size:13px}th{color:#77849a;font-size:10px;text-transform:uppercase}.summary{display:flex;justify-content:space-between;background:#f3efff;padding:18px;border-radius:12px;margin-top:18px}.summary strong{font-size:22px;color:#6842bd}.foot{margin-top:30px;border-top:1px dashed #ccd4df;padding-top:15px;color:#8793a5;font-size:11px}@media print{body{background:white;padding:0}.sheet{border-radius:0;padding:15px}@page{size:A4;margin:14mm}}</style><body><article class="sheet"><header class="head"><div style="display:flex;align-items:center;gap:16px">'+logoMarkup+'<div><small>LUMO SCHOOL · BULLETIN SCOLAIRE</small><h1>'+esc(school.name)+'</h1><div>Relevé des évaluations</div></div></div></header><div class="meta"><div><b>Élève :</b> '+esc(student.first_name+' '+student.last_name)+'</div><div><b>Matricule :</b> '+esc(student.student_number)+'</div><div><b>Classe :</b> '+esc(student.class_label||'—')+'</div><div><b>Édité le :</b> '+esc(new Date().toLocaleDateString('fr-FR'))+'</div></div><h2>Résultats par matière</h2><table><thead><tr><th>Matière</th><th>Évaluations</th><th>Points obtenus</th><th>Barème</th><th>Moyenne</th></tr></thead><tbody>'+grouped.map(g=>'<tr><td>'+esc(g.subject)+'</td><td>'+g.count+'</td><td>'+g.score+'</td><td>'+g.max+'</td><td>'+(g.max?Math.round(g.score/g.max*2000)/100:0)+'/20</td></tr>').join('')+'</tbody></table><div class="summary"><span>Moyenne générale indicative</span><strong>'+average+'/20</strong></div><h2>Assiduité</h2><p>'+records.filter(a=>a.status==='present').length+' présence(s) · '+records.filter(a=>a.status==='absent').length+' absence(s) · '+records.filter(a=>a.status==='late').length+' retard(s) · '+records.filter(a=>a.status==='excused').length+' absence(s) justifiée(s)</p><div style="display:flex;align-items:center;justify-content:space-between;gap:18px;margin-top:28px"><div style="text-align:center">${stampMarkup}<div style="border-top:1px solid #94a3b8;padding-top:5px;font-size:10px">Signature et cachet de la direction</div></div><div style="text-align:center">${qrMarkup}<div style="font-size:9px;color:#64748b">Référence QR du document</div></div></div><div class="foot">Ce relevé reprend les évaluations et pointages enregistrés dans LUMO SCHOOL. Il ne remplace pas un bulletin officiel validé par la direction.</div></article></body></html>'
    if(!printHtmlDocument(html))setError('Impossible de préparer le bulletin pour impression.')
  }
  return <div className="min-h-screen bg-[#f4f6fb] p-4 md:p-8" dir={language==='ar'?'rtl':'ltr'}><div className="mx-auto max-w-6xl"><header className="mb-6 flex items-center justify-between"><div><div className="text-[10px] font-black uppercase tracking-widest text-cyan-700">LUMO SCHOOL · {isParent?'ESPACE PARENT':'ESPACE ÉLÈVE'}</div><h1 className="text-2xl font-black">{school.name}</h1><p className="mt-1 text-xs text-slate-500">{userEmail}</p></div><div className="flex items-center gap-2"><SchoolNotificationCenter schoolId={school.id} userEmail={userEmail} role={workspace.role}/><select aria-label="Langue de l’application" value={language} onChange={e=>onLanguageChange(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option><option value="es">Español</option><option value="pt">Português</option></select><div className="flex items-center gap-2"><select aria-label="Langue de l’application" value={language} onChange={e=>onLanguageChange(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"><option value="fr">FR</option><option value="en">EN</option><option value="ar">AR</option><option value="es">ES</option><option value="pt">PT</option></select><button onClick={onSignOut} className="secondary"><LogOut size={15}/> Déconnexion</button></div></div></header>
    
    <LumoLearningHub school={school} students={students} homework={homework} isParent={isParent}/>
    <MeetingsHub school={school} role={workspace.role} classes={classes}/>
    <div className="lumo-dashboard-hero rounded-3xl p-6 text-white"><div className="text-xs font-bold uppercase tracking-widest text-cyan-200">Mon espace scolaire</div><h2 className="mt-2 text-2xl font-black">{isParent?'Suivi de votre enfant':'Mon parcours scolaire'}</h2><p className="mt-2 text-sm text-slate-300">Consultez les informations scolaires autorisées par votre établissement.</p></div>
    <section className="mt-5 grid gap-3 grid-cols-2 xl:grid-cols-4"><div className="lumo-panel"><div className="text-xs text-slate-500">Moyenne des évaluations</div><strong className="mt-2 block text-2xl font-black text-violet-700">{grades.length?(grades.reduce((sum,g)=>sum+(Number(g.score)/Math.max(1,Number(g.max_score)))*20,0)/grades.length).toFixed(2)+'/20':'—'}</strong><span className="text-[10px] text-slate-400">{grades.length} évaluation(s)</span></div><div className="lumo-panel"><div className="text-xs text-slate-500">Présences enregistrées</div><strong className="mt-2 block text-2xl font-black text-emerald-700">{attendance.filter(a=>a.status==='present').length}</strong><span className="text-[10px] text-slate-400">{attendance.length} pointage(s) au total</span></div><div className="lumo-panel"><div className="text-xs text-slate-500">Devoirs à consulter</div><strong className="mt-2 block text-2xl font-black text-cyan-700">{homework.filter(h=>!h.due_date||h.due_date>=new Date().toISOString().slice(0,10)).length}</strong><span className="text-[10px] text-slate-400">Selon les devoirs publiés</span></div><div className="lumo-panel"><div className="text-xs text-slate-500">Documents officiels</div><strong className="mt-2 block text-2xl font-black text-slate-800">{academicDocs.filter(d=>d.status==='published').length}</strong><span className="text-[10px] text-slate-400">Bulletins et certificats publiés</span></div></section>
    {error&&<div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    {students.length===0?<div className="lumo-panel mt-5 text-sm text-slate-500">Aucun dossier élève n’est encore associé à ce compte. Contactez l’administration de l’établissement.</div>:students.map(st=><div key={st.id} className="mt-5"><div className="lumo-panel"><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-widest text-violet-600">Dossier élève</div><h3 className="mt-1 text-xl font-black">{st.first_name} {st.last_name}</h3><p className="mt-1 text-xs text-slate-500">{st.student_number} · {st.class_label||'Classe non renseignée'}</p></div><div className="flex items-center gap-2"><button onClick={()=>printReportCard(st)} className="secondary"><Printer size={14}/> Bulletin</button><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">{st.status==='active'?'Élève actif':st.status}</span></div></div>
      <div className="mt-5 grid gap-4 md:grid-cols-2"><section><h4 className="font-black">Notes et évaluations</h4><div className="mt-2 space-y-2">{grades.filter(g=>g.student_id===st.id).map(g=><div key={g.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><div><div className="text-sm font-bold">{g.subject}</div><div className="text-xs text-slate-500">{g.assessment_name} · {fmtDate(g.assessment_date)}</div></div><strong className="text-violet-700">{g.score}/{g.max_score}</strong></div>)}{!grades.some(g=>g.student_id===st.id)&&<p className="text-xs text-slate-400">Aucune note publiée.</p>}</div></section>
      <section><h4 className="font-black">Présences et absences</h4><div className="mt-2 space-y-2">{attendance.filter(a=>a.student_id===st.id).slice(0,12).map(a=><div key={a.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><span className="text-xs text-slate-600">{fmtDate(a.attendance_date)}</span><strong className={'text-xs '+(a.status==='present'?'text-emerald-700':a.status==='absent'?'text-rose-700':'text-amber-700')}>{({present:'Présent',absent:'Absent',late:'Retard',excused:'Justifié'})[a.status]||a.status}</strong></div>)}{!attendance.some(a=>a.student_id===st.id)&&<p className="text-xs text-slate-400">Aucun pointage publié.</p>}</div></section></div><section className="mt-4 rounded-xl bg-cyan-50 p-4"><h4 className="font-black text-cyan-900">Situation financière</h4><div className="mt-2 grid grid-cols-3 gap-2 text-center"><div><div className="text-[10px] text-slate-500">Total</div><strong className="text-sm">{new Intl.NumberFormat('fr-FR').format(Number(st.registration_fee||0))} {school.currency_code||'GNF'}</strong></div><div><div className="text-[10px] text-slate-500">Payé</div><strong className="text-sm text-emerald-700">{new Intl.NumberFormat('fr-FR').format(payments.filter(p=>p.student_id===st.id).reduce((n,p)=>n+Number(p.amount||0),0))} {school.currency_code||'GNF'}</strong></div><div><div className="text-[10px] text-slate-500">Reste</div><strong className="text-sm text-rose-700">{new Intl.NumberFormat('fr-FR').format(Math.max(0,Number(st.registration_fee||0)-payments.filter(p=>p.student_id===st.id).reduce((n,p)=>n+Number(p.amount||0),0)))} {school.currency_code||'GNF'}</strong></div></div></section>
      <section className="mt-4 rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-2"><h4 className="font-black">Bulletins et certificats officiels</h4><span className="text-[10px] text-slate-400">{academicDocs.filter(d=>d.student_id===st.id&&d.status==='published').length} document(s)</span></div><div className="mt-3 space-y-2">{academicDocs.filter(d=>d.student_id===st.id&&d.status==='published').map(d=><div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"><div><div className="text-xs font-bold">{d.document_type==='report_card'?'Bulletin scolaire':'Certificat de réussite'}</div><div className="mt-1 text-[10px] text-slate-500">{d.serial_number} · {date(d.issued_at)} · {d.average}/20</div></div><button onClick={()=>window.location.assign('/verify-academic/'+d.verification_token)} className="secondary !px-2.5 !py-1.5 text-xs"><ShieldCheck size={13}/> Vérifier</button></div>)}{!academicDocs.some(d=>d.student_id===st.id&&d.status==='published')&&<p className="text-xs text-slate-400">Aucun document officiel publié pour le moment.</p>}</div></section>
       <ClassChatMemberPanel schoolId={school.id} classLabel={st.class_label}/>
    </div></div>)}
    <section className="lumo-panel mt-5"><h3 className="font-black">Devoirs et travaux à faire</h3><div className="mt-3 grid gap-3 sm:grid-cols-2">{homework.map(h=><div key={h.id} className="rounded-xl border border-slate-100 p-4"><div className="text-[10px] font-bold uppercase tracking-wider text-violet-600">{h.class_label} · {h.subject_label}</div><h4 className="mt-1 font-black">{h.title}</h4><p className="mt-1 text-xs text-slate-500">Date limite : {fmtDate(h.due_date)}</p>{h.instructions&&<p className="mt-3 text-sm text-slate-600">{h.instructions}</p>}</div>)}{!homework.length&&<p className="text-xs text-slate-400">Aucun devoir publié pour le moment.</p>}</div></section>
  </div></div>
}

function AccountantWorkspace({workspace,userEmail,onSignOut,language='fr',onLanguageChange=()=>{}}) {
  const school=workspace.schools||{}
  const [students,setStudents]=useState([])
  const [payments,setPayments]=useState([])
  const [selected,setSelected]=useState('')
  const [amount,setAmount]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const load=useCallback(async()=>{
    const [s,p]=await Promise.all([
      supabase.from('students').select('id,first_name,last_name,student_number,class_label,registration_fee,status').eq('school_id',school.id).eq('status','active').order('last_name'),
      supabase.from('student_payments').select('id,student_id,receipt_number,amount,currency_code,payment_method,created_at').eq('school_id',school.id).order('created_at',{ascending:false}).limit(500)
    ])
    if(s.error||p.error){setError(s.error?.message||p.error?.message);return}
    setStudents(s.data||[]);setPayments(p.data||[])
  },[school.id])
  useEffect(()=>{load()},[load])
  const paid=id=>payments.filter(p=>p.student_id===id).reduce((n,p)=>n+Number(p.amount||0),0)
  const fee=students.reduce((n,s)=>n+Number(s.registration_fee||0),0)
  const collected=payments.reduce((n,p)=>n+Number(p.amount||0),0)
  const outstanding=students.reduce((n,s)=>n+Math.max(0,Number(s.registration_fee||0)-paid(s.id)),0)
  async function collect(e){
    e.preventDefault();setError('');setNotice('')
    const student=students.find(s=>s.id===selected),value=Number(amount)
    if(!student||!Number.isFinite(value)||value<=0){setError('Choisis un élève et saisis un montant valide.');return}
    const remaining=Math.max(0,Number(student.registration_fee||0)-paid(student.id))
    if(value>remaining){setError('Le versement dépasse le solde de cet élève.');return}
    setBusy(true)
    try{
      const {data:userData}=await supabase.auth.getUser()
      const {error:e}=await supabase.from('student_payments').insert({school_id:school.id,student_id:student.id,receipt_number:'LUMO-'+Date.now().toString(36).toUpperCase(),amount:value,currency_code:school.currency_code||'GNF',payment_method:'cash',payment_type:'registration',description:'Règlement des frais scolaires',received_by:userData.user.id})
      if(e)throw e
      setNotice('Versement enregistré.')
      setAmount('');await load()
    }catch(err){setError(err.message||'Encaissement impossible.')}finally{setBusy(false)}
  }
  const fmt=n=>{try{return new Intl.NumberFormat('fr-FR',{style:'currency',currency:school.currency_code||'GNF',maximumFractionDigits:0}).format(n)}catch{return Number(n||0).toLocaleString('fr-FR')+' '+(school.currency_code||'GNF')}}
  return <div className="min-h-screen bg-[#f4f6fb] p-4 md:p-8" dir={language==='ar'?'rtl':'ltr'}><div className="mx-auto max-w-7xl"><header className="mb-6 flex items-center justify-between"><div><div className="text-[10px] font-black uppercase tracking-widest text-emerald-700">LUMO SCHOOL · ESPACE COMPTABLE</div><h1 className="text-2xl font-black">{school.name}</h1><p className="mt-1 text-xs text-slate-500">{userEmail}</p></div><SchoolNotificationCenter schoolId={school.id} userEmail={userEmail} role={workspace.role}/><select aria-label="Langue de l’application" value={language} onChange={e=>onLanguageChange(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"><option value="fr">FR</option><option value="en">EN</option><option value="ar">AR</option><option value="es">ES</option><option value="pt">PT</option></select><button onClick={onSignOut} className="secondary"><LogOut size={15}/> Déconnexion</button></header>
    <AccountantExpenseLedger school={school}/> 
    {error&&<div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}{notice&&<div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
    <div className="grid gap-4 sm:grid-cols-3"><div className="lumo-panel"><div className="text-xs text-slate-500">Total attendu</div><strong className="mt-2 block text-2xl font-black">{fmt(fee)}</strong></div><div className="lumo-panel"><div className="text-xs text-slate-500">Total encaissé</div><strong className="mt-2 block text-2xl font-black text-emerald-700">{fmt(collected)}</strong></div><div className="lumo-panel"><div className="text-xs text-slate-500">Reste à recouvrer</div><strong className="mt-2 block text-2xl font-black text-rose-600">{fmt(outstanding)}</strong></div></div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[.8fr_1.2fr]"><section className="lumo-panel"><h2 className="font-black">Enregistrer un versement</h2><form onSubmit={collect} className="mt-4 space-y-3"><Field label="Élève"><select required className="field" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Sélectionner</option>{students.filter(st=>Number(st.registration_fee)>paid(st.id)).map(st=><option key={st.id} value={st.id}>{st.first_name} {st.last_name} · solde {fmt(Number(st.registration_fee)-paid(st.id))}</option>)}</select></Field><Field label={'Montant ('+(school.currency_code||'GNF')+')'}><input required min="1" type="number" className="field" value={amount} onChange={e=>setAmount(e.target.value)}/></Field><button disabled={busy} className="primary w-full">{busy?'Enregistrement…':'Valider le versement'}</button></form></section>
    <section className="lumo-panel"><h2 className="font-black">Journal des paiements</h2><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase text-slate-400"><th className="py-3">Référence</th><th>Élève</th><th>Date</th><th>Montant</th></tr></thead><tbody>{payments.slice(0,50).map(p=>{const st=students.find(x=>x.id===p.student_id);return <tr key={p.id} className="border-b border-slate-100"><td className="py-3 text-xs font-bold text-emerald-700">{p.receipt_number}</td><td>{st?st.first_name+' '+st.last_name:'Élève'}</td><td className="text-xs text-slate-500">{date(p.created_at)}</td><td className="font-bold">{fmt(p.amount)}</td></tr>})}</tbody></table></div></section></div>
  </div></div>
}

function LeadershipWorkspace({workspace,userEmail,onSignOut,language='fr',onLanguageChange=()=>{}}) {
  const school=workspace.schools||{}
  const isSecretary=workspace.role==='general_secretary'
  const [units,setUnits]=useState([])
  const [students,setStudents]=useState([])
  const [grades,setGrades]=useState([])
  const [attendance,setAttendance]=useState([])
  const [selectedUnit,setSelectedUnit]=useState('all')
  const [error,setError]=useState('')
  const load=useCallback(async()=>{
    const {data:userData,error:userError}=await supabase.auth.getUser()
    if(userError){setError(userError.message);return}
    const uid=userData.user?.id
    const membership=await supabase.from('school_unit_memberships').select('unit_id,role').eq('school_id',school.id).eq('user_id',uid).eq('is_active',true)
    if(membership.error){setError(membership.error.message);return}
    const ids=(membership.data||[]).map(x=>x.unit_id)
    const [u,s,g,a]=await Promise.all([
      supabase.from('school_units').select('id,name,level').eq('school_id',school.id),
      isSecretary?supabase.from('students').select('id,first_name,last_name,student_number,class_label,unit_id,status').eq('school_id',school.id):ids.length?supabase.from('students').select('id,first_name,last_name,student_number,class_label,unit_id,status').eq('school_id',school.id).in('unit_id',ids):Promise.resolve({data:[],error:null}),
      supabase.from('student_assessments').select('id,student_id,subject,score,max_score,assessment_date').eq('school_id',school.id).limit(500),
      supabase.from('student_attendance').select('id,student_id,attendance_date,status').eq('school_id',school.id).limit(500)
    ])
    for(const x of [u,s,g,a])if(x.error){setError(x.error.message);return}
    setUnits(u.data||[]);setStudents(s.data||[]);setGrades(g.data||[]);setAttendance(a.data||[])
  },[school.id,isSecretary])
  useEffect(()=>{load()},[load])
  const visible=students.filter(s=>selectedUnit==='all'||s.unit_id===selectedUnit)
  const average=grades.length?Math.round(grades.reduce((n,g)=>n+(Number(g.score)/Math.max(1,Number(g.max_score)))*100,0)/grades.length):0
  const today=new Date().toISOString().slice(0,10)
  const todayAttendance=attendance.filter(a=>a.attendance_date===today)
  return <div className="min-h-screen bg-[#f4f6fb] p-4 md:p-8" dir={language==='ar'?'rtl':'ltr'}><div className="mx-auto max-w-7xl"><header className="mb-6 flex items-center justify-between"><div><div className="text-[10px] font-black uppercase tracking-widest text-cyan-700">LUMO SCHOOL · {isSecretary?'SECRÉTARIAT GÉNÉRAL':'DIRECTION'}</div><h1 className="text-2xl font-black">{school.name}</h1><p className="mt-1 text-xs text-slate-500">{userEmail}</p></div><button onClick={onSignOut} className="secondary"><LogOut size={15}/> Déconnexion</button></header>
     
    {error&&<div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    <div className="lumo-dashboard-hero rounded-3xl p-6 text-white"><div className="text-xs font-bold uppercase tracking-widest text-cyan-200">{isSecretary?'Administration scolaire':'Pilotage de votre unité'}</div><h2 className="mt-2 text-2xl font-black">{isSecretary?'Suivi administratif':'Vue de direction'}</h2><p className="mt-2 text-sm text-slate-300">{isSecretary?'Suivi des dossiers et des activités scolaires.':'Vous accédez uniquement aux élèves rattachés à votre unité.'}</p></div>
    <div className="mt-5 grid gap-4 sm:grid-cols-3"><div className="lumo-panel"><div className="text-xs text-slate-500">Élèves visibles</div><strong className="mt-2 block text-3xl font-black">{visible.length}</strong></div><div className="lumo-panel"><div className="text-xs text-slate-500">Moyenne des évaluations</div><strong className="mt-2 block text-3xl font-black">{average}%</strong></div><div className="lumo-panel"><div className="text-xs text-slate-500">Pointages aujourd’hui</div><strong className="mt-2 block text-3xl font-black">{todayAttendance.length}</strong></div></div>
    {!isSecretary&&<div className="mt-5 flex flex-wrap gap-2"><button onClick={()=>setSelectedUnit('all')} className={'rounded-full px-3 py-2 text-xs font-bold '+(selectedUnit==='all'?'bg-violet-700 text-white':'bg-white')}>Toutes mes unités</button>{units.filter(u=>students.some(s=>s.unit_id===u.id)).map(u=><button key={u.id} onClick={()=>setSelectedUnit(u.id)} className={'rounded-full px-3 py-2 text-xs font-bold '+(selectedUnit===u.id?'bg-violet-700 text-white':'bg-white')}>{u.name}</button>)}</div>}
    <section className="lumo-panel mt-5"><h2 className="font-black">Registre des élèves</h2><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[540px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase text-slate-400"><th className="py-3">Élève</th><th>Matricule</th><th>Classe</th><th>Statut</th></tr></thead><tbody>{visible.map(st=><tr key={st.id} className="border-b border-slate-100"><td className="py-3 font-bold">{st.first_name} {st.last_name}</td><td className="text-xs text-slate-500">{st.student_number}</td><td>{st.class_label||'—'}</td><td>{st.status}</td></tr>)}</tbody></table></div></section>
  </div></div>
}



function ClassChatMemberPanel({schoolId,classLabel}) {
 const [group,setGroup]=useState(null),[messages,setMessages]=useState([]),[message,setMessage]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[userId,setUserId]=useState('');
 const load=useCallback(async()=>{
  if(!classLabel)return;
  const {data:g,error:ge}=await supabase.from('class_chat_groups').select('id,name,description').eq('school_id',schoolId).eq('class_label',classLabel).maybeSingle();
  if(ge){setError(ge.message);return;}
  setGroup(g||null);
  if(g){const {data:m,error:me}=await supabase.from('class_chat_messages').select('id,message,sender_id,created_at').eq('group_id',g.id).order('created_at').limit(150);if(me)setError(me.message);else setMessages(m||[])}
 },[schoolId,classLabel]);
 useEffect(()=>{supabase.auth.getUser().then(({data})=>setUserId(data.user?.id||''));load()},[load]);
 useEffect(()=>{if(!group?.id)return;const timer=window.setInterval(load,10000);return()=>window.clearInterval(timer)},[group?.id,load]);
 async function send(e){e.preventDefault();if(!message.trim()||!group)return;setBusy(true);setError('');try{const {error:e}=await supabase.from('class_chat_messages').insert({group_id:group.id,school_id:schoolId,class_label:classLabel,sender_id:userId,message:message.trim()});if(e)throw e;setMessage('');await load()}catch(e){setError(e.message||'Envoi impossible.')}finally{setBusy(false)}}
 return <section className="mt-4 rounded-2xl border border-violet-100 bg-white p-4"><div className="flex items-center justify-between gap-2"><div><h4 className="font-black text-violet-950">Groupe de classe · {classLabel}</h4><p className="mt-1 text-xs text-slate-500">Échanges avec les membres de ta classe</p></div><button onClick={load} className="secondary text-xs">Actualiser</button></div>{error&&<p className="mt-2 text-xs text-rose-600">{error}</p>}{!group?<p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Le chef de classe n’a pas encore créé le groupe de discussion.</p>:<><div className="mt-3 max-h-64 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">{messages.map(m=><div key={m.id} className={'max-w-[90%] rounded-xl p-3 '+(m.sender_id===userId?'ml-auto bg-violet-100':'bg-white')}><div className="text-[10px] font-bold text-violet-700">{m.sender_id===userId?'Moi':'Membre de la classe'}</div><p className="mt-1 text-sm">{m.message}</p><small className="text-[10px] text-slate-400">{new Date(m.created_at).toLocaleString('fr-FR')}</small></div>)}{!messages.length&&<p className="py-4 text-center text-xs text-slate-400">Aucun message pour le moment.</p>}</div><form onSubmit={send} className="mt-3 flex gap-2"><input className="field" required maxLength={2000} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Écrire un message…"/><button disabled={busy||!message.trim()} className="primary"><Send size={14}/> Envoyer</button></form></>}</section>
}

function ClassLeaderWorkspace({workspace,userEmail,onSignOut,language='fr',onLanguageChange=()=>{}}) {
 const school=workspace.schools||{}, classLabel=workspace.class_label||'';
 const [students,setStudents]=useState([]),[attendance,setAttendance]=useState([]),[group,setGroup]=useState(null),[messages,setMessages]=useState([]);
 const [tab,setTab]=useState('attendance'),[groupName,setGroupName]=useState('Groupe de classe'),[message,setMessage]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [selectedDate,setSelectedDate]=useState(new Date().toISOString().slice(0,10));
 const load=useCallback(async()=>{
  setError('');
  try{
   const [st,at,gr]=await Promise.all([
    supabase.from('students').select('id,student_number,first_name,last_name,class_label,status').eq('school_id',school.id).eq('class_label',classLabel).order('last_name'),
    supabase.from('student_attendance').select('id,student_id,attendance_date,status,reason').eq('school_id',school.id).eq('attendance_date',selectedDate),
    supabase.from('class_chat_groups').select('id,name,description,class_label').eq('school_id',school.id).eq('class_label',classLabel).maybeSingle()
   ]);
   for(const r of [st,at,gr])if(r.error)throw r.error;
   setStudents(st.data||[]);setAttendance(at.data||[]);setGroup(gr.data||null);
   if(gr.data){const {data,error:e}=await supabase.from('class_chat_messages').select('id,message,sender_id,created_at').eq('group_id',gr.data.id).order('created_at').limit(150);if(e)throw e;setMessages(data||[])}else setMessages([]);
  }catch(e){setError(e.message||'Chargement impossible.')}
 },[school.id,classLabel,selectedDate]);
 useEffect(()=>{load()},[load]);
 useEffect(()=>{if(tab!=='chat'||!group?.id)return;const timer=window.setInterval(async()=>{const {data,error:e}=await supabase.from('class_chat_messages').select('id,message,sender_id,created_at').eq('group_id',group.id).order('created_at').limit(150);if(!e)setMessages(data||[])},10000);return()=>window.clearInterval(timer)},[tab,group?.id]);
 async function mark(st,status){
  setBusy(true);setError('');
  try{const {data:u,error:ue}=await supabase.auth.getUser();if(ue)throw ue;
   const {error:e}=await supabase.from('student_attendance').upsert({school_id:school.id,student_id:st.id,attendance_date:selectedDate,status,recorded_by:u.user.id,reason:null},{onConflict:'student_id,attendance_date'});
   if(e)throw e;setNotice('Présence enregistrée pour '+st.first_name+' '+st.last_name+'.');await load();
  }catch(e){setError(e.message||'Pointage impossible.')}finally{setBusy(false)}
 }
 async function createGroup(e){
  e.preventDefault();setBusy(true);setError('');
  try{const {error:e}=await supabase.from('class_chat_groups').insert({school_id:school.id,class_label:classLabel,name:groupName.trim()});if(e)throw e;setNotice('Groupe de discussion créé.');await load()}
  catch(e){setError(e.message||'Création impossible.')}finally{setBusy(false)}
 }
 async function sendMessage(e){
  e.preventDefault();if(!group||!message.trim())return;setBusy(true);setError('');
  try{const {data:u,error:ue}=await supabase.auth.getUser();if(ue)throw ue;
   const {error:e}=await supabase.from('class_chat_messages').insert({group_id:group.id,school_id:school.id,class_label:classLabel,sender_id:u.user.id,message:message.trim()});
   if(e)throw e;setMessage('');await load();
  }catch(e){setError(e.message||'Envoi impossible.')}finally{setBusy(false)}
 }
 const count=status=>attendance.filter(a=>a.status===status).length;
 const attendanceCoverage=students.length?Math.round((attendance.length/students.length)*100):0;
 return <div className="min-h-screen bg-[#f4f6fb] text-slate-900" dir={language==='ar'?'rtl':'ltr'}>
  <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-white px-4 py-3 md:px-8"><div><div className="text-[10px] font-bold uppercase tracking-widest text-violet-600">LUMO SCHOOL · CHEF DE CLASSE</div><h1 className="text-lg font-black">{school.name} · {classLabel}</h1></div><div className="flex items-center gap-3"><span className="hidden text-xs text-slate-500 sm:block">{userEmail}</span><SchoolNotificationCenter schoolId={school.id} userEmail={userEmail} role={workspace.role}/><select aria-label="Langue de l’application" value={language} onChange={e=>onLanguageChange(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"><option value="fr">FR</option><option value="en">EN</option><option value="ar">AR</option><option value="es">ES</option><option value="pt">PT</option></select><button onClick={onSignOut} className="secondary"><LogOut size={15}/> Déconnexion</button></div></header>
  <main className="mx-auto max-w-6xl p-4 md:p-8">
   <div className="lumo-dashboard-hero rounded-3xl p-6 text-white"><div className="text-xs font-bold uppercase tracking-widest text-violet-200">Espace chef de classe</div><h2 className="mt-2 text-2xl font-black">Bienvenue dans {classLabel}</h2><p className="mt-2 text-sm text-slate-300">Gestion des présences et communication de ta classe. Aucun accès aux notes ou aux finances.</p></div>
   {error&&<div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}{notice&&<div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
   <div className="mt-5 grid gap-3 sm:grid-cols-4"><div className="lumo-panel">Élèves<strong className="mt-2 block text-3xl">{students.length}</strong></div><div className="lumo-panel">Présents<strong className="mt-2 block text-3xl text-emerald-600">{count('present')}</strong></div><div className="lumo-panel">Absents<strong className="mt-2 block text-3xl text-rose-600">{count('absent')}</strong></div><div className="lumo-panel">Retards<strong className="mt-2 block text-3xl text-amber-600">{count('late')}</strong></div><div className="lumo-panel">Appel effectué<strong className="mt-2 block text-3xl text-cyan-700">{attendanceCoverage}%</strong><span className="text-[10px] text-slate-400">{attendance.length}/{students.length} élèves pointés</span></div></div>
   <div className="mt-5 flex gap-2"><button onClick={()=>setTab('attendance')} className={'rounded-xl px-4 py-3 text-xs font-bold '+(tab==='attendance'?'bg-violet-700 text-white':'bg-white border')}>Faire l’appel</button><button onClick={()=>setTab('chat')} className={'rounded-xl px-4 py-3 text-xs font-bold '+(tab==='chat'?'bg-violet-700 text-white':'bg-white border')}>Groupe de discussion</button></div>
   {tab==='attendance'&&<section className="lumo-panel mt-4"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-black">Registre des présences</h3><input type="date" className="field max-w-48" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/></div><div className="mt-4 divide-y">{students.map(st=>{const r=attendance.find(a=>a.student_id===st.id);return <div key={st.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><div className="font-bold">{st.first_name} {st.last_name}</div><div className="text-xs text-slate-500">{st.student_number||'—'} · {r?.status||'Non pointé'}</div></div><div className="flex flex-wrap gap-2"><button disabled={busy} onClick={()=>mark(st,'present')} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">Présent</button><button disabled={busy} onClick={()=>mark(st,'absent')} className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">Absent</button><button disabled={busy} onClick={()=>mark(st,'late')} className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">Retard</button><button disabled={busy} onClick={()=>mark(st,'excused')} className="rounded-lg bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700">Justifié</button></div></div>})}</div></section>}
   {tab==='chat'&&<section className="lumo-panel mt-4"><h3 className="font-black">Groupe de discussion · {classLabel}</h3>{!group?<form onSubmit={createGroup} className="mt-4 flex flex-wrap gap-3"><input required minLength={3} maxLength={80} className="field max-w-sm" value={groupName} onChange={e=>setGroupName(e.target.value)} placeholder="Nom du groupe"/><button disabled={busy} className="primary">Créer le groupe</button></form>:<><div className="mt-3 rounded-xl bg-violet-50 p-3 font-bold text-violet-900">{group.name}</div><div className="mt-3 max-h-96 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3">{messages.map(m=><div key={m.id} className="rounded-xl bg-white p-3"><p className="text-sm">{m.message}</p><small className="text-slate-400">{new Date(m.created_at).toLocaleString('fr-FR')}</small></div>)}{!messages.length&&<p className="py-6 text-center text-sm text-slate-400">Le groupe est prêt. Écris le premier message.</p>}</div><form onSubmit={sendMessage} className="mt-3 flex gap-2"><input required maxLength={2000} className="field" value={message} onChange={e=>setMessage(e.target.value)} placeholder="Écrire un message…"/><button disabled={busy||!message.trim()} className="primary"><Send size={15}/> Envoyer</button></form></>}</section>}
  </main>
 </div>
}

function TeacherWorkspace({workspace,userEmail,onSignOut,language='fr',onLanguageChange=()=>{}}) {
  const school=workspace.schools||{}
  const [userId,setUserId]=useState('')
  const [assignments,setAssignments]=useState([])
  const [students,setStudents]=useState([])
  const [grades,setGrades]=useState([])
  const [attendance,setAttendance]=useState([])
  const [homework,setHomework]=useState([])
  const [classFilter,setClassFilter]=useState('all')
  const [gradeForm,setGradeForm]=useState({student_id:'',subject_label:'',assessment_name:'Devoir',score:'',max_score:'20',assessment_date:new Date().toISOString().slice(0,10),remarks:''})
  const [homeworkForm,setHomeworkForm]=useState({class_label:'',subject_label:'',title:'',instructions:'',due_date:''})
  const [homeworkAttachment,setHomeworkAttachment]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [activeTab,setActiveTab]=useState('overview')
  const classes=[...new Set(assignments.map(a=>a.class_label))].sort((a,b)=>a.localeCompare(b,'fr'))
  const visibleStudents=students.filter(s=>classFilter==='all'||s.class_label===classFilter)
  const subjects=[...new Set(assignments.map(a=>a.subject_label))]
  const load=useCallback(async()=>{
    setError('')
    try{
      const {data:userData,error:userError}=await supabase.auth.getUser()
      if(userError)throw userError
      const id=userData.user?.id
      if(!id)throw new Error('Session utilisateur introuvable.')
      setUserId(id)
      const [a,st,g,at,h]=await Promise.all([
        supabase.from('teacher_assignments').select('id,class_label,subject_label').eq('school_id',school.id).eq('teacher_user_id',id),
        supabase.from('students').select('id,student_number,first_name,last_name,class_label,status').eq('school_id',school.id).eq('status','active').order('last_name'),
        supabase.from('student_assessments').select('id,student_id,subject,assessment_name,score,max_score,assessment_date').eq('school_id',school.id).order('assessment_date',{ascending:false}).limit(300),
        supabase.from('student_attendance').select('id,student_id,attendance_date,status').eq('school_id',school.id).order('attendance_date',{ascending:false}).limit(500),
        supabase.from('school_homework').select('id,class_label,subject_label,title,instructions,due_date,created_at,attachment_path,assignment_type').eq('school_id',school.id).order('created_at',{ascending:false}).limit(100)
      ])
      for(const result of [a,st,g,at,h])if(result.error)throw result.error
      setAssignments(a.data||[]);setStudents(st.data||[]);setGrades(g.data||[]);setAttendance(at.data||[]);setHomework(h.data||[])
      if(a.data?.length&&!homeworkForm.class_label)setHomeworkForm(v=>({...v,class_label:a.data[0].class_label,subject_label:a.data[0].subject_label}))
    }catch(err){setError(err.message||'Chargement impossible.')}
  },[school.id])
  useEffect(()=>{load()},[load])
  async function saveGrade(e){
    e.preventDefault();setError('');setNotice('')
    const score=Number(gradeForm.score),max=Number(gradeForm.max_score)
    if(!gradeForm.student_id||!gradeForm.assessment_name.trim()||!Number.isFinite(score)||!Number.isFinite(max)||max<=0||score<0||score>max){setError('Vérifie l’élève, le nom de l’évaluation et la note.');return}
    const student=students.find(s=>s.id===gradeForm.student_id)
    const assignment=assignments.find(a=>a.class_label===student?.class_label&&a.subject_label===gradeForm.subject_label)
    if(!student||!assignment){setError('Cet élève ne fait pas partie de tes classes attribuées.');return}
    setBusy(true)
    try{
      const {error:e}=await supabase.from('student_assessments').insert({school_id:school.id,student_id:student.id,subject:assignment.subject_label,assessment_name:gradeForm.assessment_name.trim(),score,max_score:max,assessment_date:gradeForm.assessment_date,remarks:gradeForm.remarks.trim()||null,created_by:userId})
      if(e)throw e
      setNotice('Note enregistrée dans le dossier de l’élève.')
      setGradeForm(v=>({...v,score:'',remarks:''}))
      await load()
    }catch(err){setError(err.message||'Impossible d’enregistrer la note.')}finally{setBusy(false)}
  }
  async function markAttendance(student,status){
    setError('');setNotice('')
    setBusy(true)
    try{
      const today=new Date().toISOString().slice(0,10)
      const {error:e}=await supabase.from('student_attendance').upsert({school_id:school.id,student_id:student.id,attendance_date:today,status,recorded_by:userId,reason:null},{onConflict:'student_id,attendance_date'})
      if(e)throw e
      setNotice('Présence de '+student.first_name+' '+student.last_name+' enregistrée.')
      await load()
    }catch(err){setError(err.message||'Pointage impossible.')}finally{setBusy(false)}
  }
  async function saveHomework(e){
    e.preventDefault();setError('');setNotice('')
    if(!homeworkForm.class_label||!homeworkForm.subject_label||!homeworkForm.title.trim()){setError('Classe, matière et titre sont obligatoires.');return}
    if(homeworkAttachment&&(!['application/pdf','image/jpeg','image/png','image/webp'].includes(homeworkAttachment.type)||homeworkAttachment.size>20*1024*1024)){setError('Le document doit être un PDF, JPG, PNG ou WebP de 20 Mo maximum.');return}
    setBusy(true);let attachmentPath=null
    try{
      if(homeworkAttachment){
        const ext=homeworkAttachment.type==='application/pdf'?'pdf':homeworkAttachment.type==='image/png'?'png':homeworkAttachment.type==='image/webp'?'webp':'jpg'
        attachmentPath=school.id+'/homework/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext
        const {error:uploadError}=await supabase.storage.from('lumo-learning-files').upload(attachmentPath,homeworkAttachment,{contentType:homeworkAttachment.type,upsert:false})
        if(uploadError)throw uploadError
      }
      const {error:e}=await supabase.from('school_homework').insert({school_id:school.id,class_label:homeworkForm.class_label,subject_label:homeworkForm.subject_label,title:homeworkForm.title.trim(),instructions:homeworkForm.instructions.trim()||null,due_date:homeworkForm.due_date||null,attachment_path:attachmentPath,assignment_type:'document',created_by:userId})
      if(e)throw e
      setNotice('Devoir publié pour la classe et la matière attribuées.')
      setHomeworkForm(v=>({...v,title:'',instructions:'',due_date:''}));setHomeworkAttachment(null)
      await load()
    }catch(err){if(attachmentPath)await supabase.storage.from('lumo-learning-files').remove([attachmentPath]);setError(err.message||'Publication impossible.')}finally{setBusy(false)}
  }
  const today=new Date().toISOString().slice(0,10)
  const todayRecords=attendance.filter(a=>a.attendance_date===today)
  const present=todayRecords.filter(a=>a.status==='present').length
  const absent=todayRecords.filter(a=>a.status==='absent').length
  const classPerformance=classes.map(classLabel=>{
    const classStudents=students.filter(st=>st.class_label===classLabel)
    const classIds=new Set(classStudents.map(st=>st.id))
    const classGrades=grades.filter(g=>classIds.has(g.student_id))
    const average=classGrades.length?classGrades.reduce((sum,g)=>sum+(Number(g.score)/Math.max(1,Number(g.max_score)))*20,0)/classGrades.length:0
    return {classLabel,studentCount:classStudents.length,assessmentCount:classGrades.length,average:Math.round(average*100)/100}
  })
  const upcomingHomework=homework.filter(item=>item.due_date&&item.due_date>=today).sort((a,b)=>a.due_date.localeCompare(b.due_date)).slice(0,6)
  const teacherAverage=grades.length?Math.round(grades.reduce((sum,g)=>sum+(Number(g.score)/Math.max(1,Number(g.max_score)))*20,0)/grades.length*100)/100:0
  return <div className="min-h-screen bg-[#f4f6fb] text-slate-900" dir={language==='ar'?'rtl':'ltr'}>
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:px-8"><div><div className="text-[10px] font-bold uppercase tracking-widest text-violet-600">LUMO SCHOOL · ESPACE ENSEIGNANT</div><h1 className="text-lg font-black">{school.name}</h1></div><div className="flex items-center gap-3"><span className="hidden text-xs text-slate-500 sm:block">{userEmail}</span><SchoolNotificationCenter schoolId={school.id} userEmail={userEmail} role={workspace.role}/><select aria-label="Langue de l’application" value={language} onChange={e=>onLanguageChange(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"><option value="fr">FR</option><option value="en">EN</option><option value="ar">AR</option><option value="es">ES</option><option value="pt">PT</option></select><button onClick={onSignOut} className="secondary"><LogOut size={15}/> Déconnexion</button></div></header>
     
    <main className="mx-auto max-w-7xl p-4 md:p-8"><div className="lumo-dashboard-hero rounded-3xl p-6 text-white"><div className="text-xs font-bold uppercase tracking-widest text-violet-200">Teacher workspace</div><h2 className="mt-2 text-2xl font-black">Bonjour, votre espace pédagogique</h2><p className="mt-2 text-sm text-slate-300">Gérez uniquement les classes et matières qui vous ont été attribuées.</p><div className="mt-5 flex flex-wrap gap-2">{assignments.map(a=><span key={a.id} className="rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold">{a.class_label} · {a.subject_label}</span>)}</div></div>
      {error&&<div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}{notice&&<div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
      <div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="lumo-panel"><div className="text-xs text-slate-500">Mes élèves</div><strong className="mt-2 block text-3xl font-black">{students.length}</strong></div><div className="lumo-panel"><div className="text-xs text-slate-500">Présents aujourd’hui</div><strong className="mt-2 block text-3xl font-black text-emerald-600">{present}</strong></div><div className="lumo-panel"><div className="text-xs text-slate-500">Absents aujourd’hui</div><strong className="mt-2 block text-3xl font-black text-rose-600">{absent}</strong></div></div>
      <div className="mt-5 flex flex-wrap gap-2">{[['overview','Mes classes'],['grades','Saisir les notes'],['attendance','Présences'],['homework','Devoirs'],['insights','Analyses & suivi'],['announcements','Annonces'],['meetings','Réunions / appels']].map(([id,label])=><button key={id} onClick={()=>setActiveTab(id)} className={'rounded-xl px-4 py-2.5 text-xs font-bold '+(activeTab===id?'bg-violet-700 text-white':'border border-slate-200 bg-white text-slate-600')}>{label}</button>)}</div>
      {activeTab==='announcements'&&<TeacherAnnouncementComposer school={school} classes={classes}/>}
      {activeTab==='meetings'&&<MeetingsHub school={school} role={workspace.role} classes={classes}/>}
      {activeTab==='insights'&&<section className="lumo-panel mt-4 space-y-5"><div><h3 className="font-black">Analyses pédagogiques</h3><p className="mt-1 text-xs text-slate-500">Indicateurs calculés à partir des notes, présences et devoirs déjà enregistrés.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><div className="rounded-xl bg-violet-50 p-4"><div className="text-xs text-violet-700">Moyenne de mes évaluations</div><strong className="mt-1 block text-2xl font-black text-violet-900">{teacherAverage}/20</strong></div><div className="rounded-xl bg-emerald-50 p-4"><div className="text-xs text-emerald-700">Présences enregistrées aujourd’hui</div><strong className="mt-1 block text-2xl font-black text-emerald-900">{present}</strong></div><div className="rounded-xl bg-rose-50 p-4"><div className="text-xs text-rose-700">Absences aujourd’hui</div><strong className="mt-1 block text-2xl font-black text-rose-900">{absent}</strong></div><div className="rounded-xl bg-cyan-50 p-4"><div className="text-xs text-cyan-700">Devoirs à échéance proche</div><strong className="mt-1 block text-2xl font-black text-cyan-900">{upcomingHomework.length}</strong></div></div><div><h4 className="font-bold">Résultats par classe</h4><div className="mt-3 grid gap-3 sm:grid-cols-2">{classPerformance.map(item=><article key={item.classLabel} className="rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-2"><strong>{item.classLabel}</strong><span className="text-xs text-slate-500">{item.studentCount} élève(s)</span></div><div className="mt-3 flex items-end justify-between"><span className="text-xs text-slate-500">{item.assessmentCount} note(s) enregistrée(s)</span><strong className="text-xl text-violet-700">{item.assessmentCount?item.average+'/20':'—'}</strong></div></article>)}</div></div><div><h4 className="font-bold">Prochaines échéances</h4>{upcomingHomework.length?<div className="mt-2 divide-y divide-slate-100">{upcomingHomework.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><strong className="text-sm">{item.title}</strong><p className="text-xs text-slate-500">{item.class_label} · {item.subject_label}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">{date(item.due_date)}</span></div>)}</div>:<p className="mt-2 text-sm text-slate-400">Aucune échéance future enregistrée.</p>}</div></section>}
      {activeTab==='overview'&&<section className="lumo-panel mt-4"><h3 className="font-black">Élèves de mes classes</h3><div className="mt-3 flex flex-wrap gap-2"><button onClick={()=>setClassFilter('all')} className={'rounded-full px-3 py-2 text-xs font-bold '+(classFilter==='all'?'bg-violet-700 text-white':'bg-slate-100')}>Toutes</button>{classes.map(c=><button key={c} onClick={()=>setClassFilter(c)} className={'rounded-full px-3 py-2 text-xs font-bold '+(classFilter===c?'bg-violet-700 text-white':'bg-slate-100')}>{c}</button>)}</div><div className="mt-4 divide-y divide-slate-100">{visibleStudents.map(st=><div key={st.id} className="flex items-center justify-between gap-3 py-3"><div><div className="font-bold">{st.first_name} {st.last_name}</div><div className="text-xs text-slate-500">{st.student_number} · {st.class_label}</div></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">Actif</span></div>)}{!visibleStudents.length&&<p className="py-6 text-center text-sm text-slate-400">Aucun élève dans les classes attribuées.</p>}</div></section>}
      {activeTab==='grades'&&<section className="lumo-panel mt-4"><h3 className="font-black">Saisie des notes</h3><form onSubmit={saveGrade} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Field label="Élève"><select required className="field" value={gradeForm.student_id} onChange={e=>{const st=students.find(x=>x.id===e.target.value);const a=assignments.find(x=>x.class_label===st?.class_label);setGradeForm({...gradeForm,student_id:e.target.value,subject_label:a?.subject_label||''})}}><option value="">Choisir un élève</option>{students.map(st=><option key={st.id} value={st.id}>{st.first_name} {st.last_name} · {st.class_label}</option>)}</select></Field><Field label="Matière"><select required className="field" value={gradeForm.subject_label} onChange={e=>setGradeForm({...gradeForm,subject_label:e.target.value})}><option value="">Choisir</option>{assignments.filter(a=>a.class_label===students.find(st=>st.id===gradeForm.student_id)?.class_label).map(a=><option key={a.id} value={a.subject_label}>{a.subject_label}</option>)}</select></Field><Field label="Évaluation"><input required className="field" value={gradeForm.assessment_name} onChange={e=>setGradeForm({...gradeForm,assessment_name:e.target.value})}/></Field><Field label="Note obtenue"><input required type="number" min="0" step="0.25" className="field" value={gradeForm.score} onChange={e=>setGradeForm({...gradeForm,score:e.target.value})}/></Field><Field label="Barème"><input required type="number" min="1" step="0.25" className="field" value={gradeForm.max_score} onChange={e=>setGradeForm({...gradeForm,max_score:e.target.value})}/></Field><Field label="Date"><input required type="date" className="field" value={gradeForm.assessment_date} onChange={e=>setGradeForm({...gradeForm,assessment_date:e.target.value})}/></Field><Field label="Observation"><input className="field" value={gradeForm.remarks} onChange={e=>setGradeForm({...gradeForm,remarks:e.target.value})}/></Field><div className="sm:col-span-2 lg:col-span-3"><button disabled={busy} className="primary">{busy?'Enregistrement…':'Enregistrer la note'}</button></div></form><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase text-slate-400"><th className="py-2">Élève</th><th>Matière</th><th>Évaluation</th><th>Note</th><th>Date</th></tr></thead><tbody>{grades.slice(0,40).map(g=><tr key={g.id} className="border-b border-slate-100"><td className="py-3">{students.find(st=>st.id===g.student_id)?.first_name||'Élève'} {students.find(st=>st.id===g.student_id)?.last_name||''}</td><td>{g.subject}</td><td>{g.assessment_name}</td><td className="font-bold">{g.score}/{g.max_score}</td><td className="text-xs text-slate-500">{date(g.assessment_date)}</td></tr>)}</tbody></table></div></section>}
      {activeTab==='attendance'&&<section className="lumo-panel mt-4"><h3 className="font-black">Appel du jour · {date(today)}</h3><div className="mt-4 divide-y divide-slate-100">{visibleStudents.map(st=>{const record=todayRecords.find(a=>a.student_id===st.id);return <div key={st.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><div className="font-bold">{st.first_name} {st.last_name}</div><div className="text-xs text-slate-500">{st.class_label} · {record?.status||'Non pointé'}</div></div><div className="flex gap-2"><button disabled={busy} onClick={()=>markAttendance(st,'present')} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">Présent</button><button disabled={busy} onClick={()=>markAttendance(st,'absent')} className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">Absent</button><button disabled={busy} onClick={()=>markAttendance(st,'late')} className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">Retard</button></div></div>})}</div></section>}
      {activeTab==='homework'&&<section className="lumo-panel mt-4"><h3 className="font-black">Publier un devoir</h3><form onSubmit={saveHomework} className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="Classe"><select className="field" value={homeworkForm.class_label} onChange={e=>{const a=assignments.find(x=>x.class_label===e.target.value);setHomeworkForm({...homeworkForm,class_label:e.target.value,subject_label:a?.subject_label||''})}}>{assignments.map(a=><option key={a.id} value={a.class_label}>{a.class_label}</option>)}</select></Field><Field label="Matière"><select className="field" value={homeworkForm.subject_label} onChange={e=>setHomeworkForm({...homeworkForm,subject_label:e.target.value})}>{assignments.filter(a=>a.class_label===homeworkForm.class_label).map(a=><option key={a.id} value={a.subject_label}>{a.subject_label}</option>)}</select></Field><Field label="Titre du devoir"><input required className="field" value={homeworkForm.title} onChange={e=>setHomeworkForm({...homeworkForm,title:e.target.value})} placeholder="Ex. Exercices chapitre 3"/></Field><Field label="Date limite"><input type="date" className="field" value={homeworkForm.due_date} onChange={e=>setHomeworkForm({...homeworkForm,due_date:e.target.value})}/></Field><div className="sm:col-span-2"><Field label="Consignes"><textarea className="field min-h-24" value={homeworkForm.instructions} onChange={e=>setHomeworkForm({...homeworkForm,instructions:e.target.value})}/></Field></div><div className="sm:col-span-2"><Field label="Document à joindre (PDF, JPG, PNG ou WebP · 20 Mo max)"><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="field" onChange={e=>setHomeworkAttachment(e.target.files?.[0]||null)}/></Field></div><div className="sm:col-span-2"><button disabled={busy} className="primary">{busy?'Publication…':'Publier le devoir'}</button></div></form><div className="mt-6 space-y-2">{homework.map(h=><div key={h.id} className="rounded-xl border border-slate-100 p-3"><div className="font-bold">{h.title}</div><div className="mt-1 text-xs text-slate-500">{h.class_label} · {h.subject_label} · À rendre : {date(h.due_date)}</div>{h.instructions&&<p className="mt-2 text-sm text-slate-600">{h.instructions}</p>}{h.attachment_path&&<span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-cyan-700"><FileText size={13}/> Document joint</span>}</div>)}</div></section>}
      <LumoExerciseBuilder school={school} assignments={assignments}/>
    </main><YasmineChat userRole="teacher" schoolName={school.name} language={language}/>
  </div>
}


function StudentOrganizationsHub({school,language='fr'}) {
  const schoolId=school?.id;
  const anglo=school?.academic_system==='anglophone';
  const en=language==='en';
  const councilName=anglo?'Student Council':'Comité de coordination';
  const pressName=anglo?'School Press':'Presse scolaire';
  const [orgs,setOrgs]=useState([]),[students,setStudents]=useState([]),[members,setMembers]=useState([]),[elections,setElections]=useState([]),[articles,setArticles]=useState([]);
  const [orgType,setOrgType]=useState('student_council'),[studentId,setStudentId]=useState(''),[position,setPosition]=useState(''),[start,setStart]=useState(''),[end,setEnd]=useState('');
  const [electionTitle,setElectionTitle]=useState(''),[articleTitle,setArticleTitle]=useState(''),[articleBody,setArticleBody]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const councilRoles=[['president',anglo?'President':'Président'],['vice_president',anglo?'Vice President':'Vice-président'],['general_secretary',anglo?'General Secretary':'Secrétaire général'],['treasurer',anglo?'Treasurer':'Trésorier'],['public_relations',anglo?'Public Relations Officer':'Chargé des relations publiques'],['academic_affairs',anglo?'Academic Affairs Officer':'Chargé des affaires académiques'],['welfare',anglo?'Welfare Officer':'Chargé du bien-être'],['sports_culture',anglo?'Sports & Culture Officer':'Chargé des sports et de la culture'],['class_representative',anglo?'Class Representative':'Délégué de classe']];
  const pressRoles=[['editor_in_chief',anglo?'Editor-in-Chief':'Rédacteur en chef'],['deputy_editor',anglo?'Deputy Editor':'Rédacteur adjoint'],['news_editor',anglo?'News Editor':'Chef des informations'],['journalist',anglo?'Journalist':'Journaliste'],['photographer',anglo?'Photographer':'Photographe'],['videographer',anglo?'Videographer':'Vidéaste'],['graphic_designer',anglo?'Graphic Designer':'Graphiste'],['social_media',anglo?'Social Media Manager':'Responsable réseaux sociaux'],['reporter',anglo?'Reporter':'Reporter']];
  const t=(fr,eng)=>en?eng:fr;
  const roles=orgType==='student_council'?councilRoles:pressRoles;
  const selectedOrg=orgs.find(o=>o.organization_type===orgType);
  const selectedMembers=members.filter(m=>m.organization_id===selectedOrg?.id&&m.status==='active');
  const selectedArticles=articles.filter(a=>a.organization_id===selectedOrg?.id);
  const refresh=useCallback(async()=>{
    if(!schoolId)return;
    setError('');
    const [o,s]=await Promise.all([
      supabase.from('school_student_organizations').select('*').eq('school_id',schoolId).order('organization_type'),
      supabase.from('students').select('id,first_name,last_name,student_number,class_label,profile_id,status').eq('school_id',schoolId).eq('status','active').order('last_name')
    ]);
    if(o.error)throw o.error;if(s.error)throw s.error;
    setOrgs(o.data||[]);setStudents(s.data||[]);
    const [m,e,a]=await Promise.all([
      supabase.from('school_student_org_members').select('*').eq('school_id',schoolId).order('created_at',{ascending:false}),
      supabase.from('school_student_elections').select('*').eq('school_id',schoolId).order('created_at',{ascending:false}),
      supabase.from('school_press_articles').select('*').eq('school_id',schoolId).order('created_at',{ascending:false})
    ]);
    if(m.error)throw m.error;if(e.error)throw e.error;if(a.error)throw a.error;
    setMembers(m.data||[]);setElections(e.data||[]);setArticles(a.data||[]);
  },[schoolId]);
  useEffect(()=>{refresh().catch(e=>setError(e.message||t('Chargement impossible.','Could not load this section.')))},[refresh]);
  async function toggleOrg(org){setBusy(true);setError('');setNotice('');try{const {error:e}=await supabase.from('school_student_organizations').update({is_enabled:!org.is_enabled}).eq('id',org.id).eq('school_id',schoolId);if(e)throw e;await refresh();setNotice(t('Activation mise à jour.','Activation updated.'))}catch(e){setError(e.message)}finally{setBusy(false)}}
  async function addMember(ev){
    ev.preventDefault();if(!selectedOrg||!studentId||!position)return;
    setBusy(true);setError('');setNotice('');
    try{
      const student=students.find(s=>s.id===studentId);
      if(!student)throw new Error(t('Élève introuvable.','Student not found.'));
      const role=roles.find(r=>r[0]===position);
      const {error:e}=await supabase.from('school_student_org_members').insert({school_id:schoolId,organization_id:selectedOrg.id,student_id:student.id,user_id:student.profile_id||null,full_name:student.first_name+' '+student.last_name,position_key:position,position_label:role?.[1]||position,status:'active',mandate_start:start||null,mandate_end:end||null,appointed_by:(await supabase.auth.getUser()).data.user?.id||null});
      if(e)throw e;
      setStudentId('');setPosition('');setStart('');setEnd('');await refresh();
      setNotice(t('Membre ajouté à l’organisation.','Member added to the organization.'));
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  async function endMember(member){setBusy(true);setError('');try{const {error:e}=await supabase.from('school_student_org_members').update({status:'ended'}).eq('id',member.id).eq('school_id',schoolId);if(e)throw e;await refresh();setNotice(t('Mandat terminé.','Mandate ended.'))}catch(e){setError(e.message)}finally{setBusy(false)}}
  async function createElection(ev){ev.preventDefault();if(!selectedOrg||!electionTitle.trim())return;setBusy(true);setError('');try{const {error:e}=await supabase.from('school_student_elections').insert({school_id:schoolId,organization_id:selectedOrg.id,title:electionTitle.trim(),status:'draft',voting_scope:'whole_school',created_by:(await supabase.auth.getUser()).data.user?.id||null});if(e)throw e;setElectionTitle('');await refresh();setNotice(t('Élection créée en brouillon.','Election created as a draft.'))}catch(e){setError(e.message)}finally{setBusy(false)}}
  async function createArticle(ev){ev.preventDefault();if(!selectedOrg||!articleTitle.trim()||!articleBody.trim())return;setBusy(true);setError('');try{const user=(await supabase.auth.getUser()).data.user;if(!user?.id)throw new Error(t('Session utilisateur introuvable.','User session not found.'));const {error:e}=await supabase.from('school_press_articles').insert({school_id:schoolId,organization_id:selectedOrg.id,author_user_id:user.id,title:articleTitle.trim(),body:articleBody.trim(),status:'review'});if(e)throw e;setArticleTitle('');setArticleBody('');await refresh();setNotice(t('Article envoyé en relecture.','Article submitted for review.'))}catch(e){setError(e.message)}finally{setBusy(false)}}
  async function reviewArticle(article,status){setBusy(true);setError('');try{const patch=status==='published'?{status,published_at:new Date().toISOString()}:{status};const {error:e}=await supabase.from('school_press_articles').update(patch).eq('id',article.id).eq('school_id',schoolId);if(e)throw e;await refresh();setNotice(t('Statut éditorial mis à jour.','Editorial status updated.'))}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-cyan-700">{t('Vie scolaire','Student life')}</p><h2 className="mt-1 text-2xl font-black">{t('Organisations des élèves','Student organizations')}</h2><p className="mt-1 text-sm text-slate-500">{t('Deux organisations distinctes, un seul compte élève.','Two separate organizations, one student account.')}</p></div><button onClick={()=>refresh().catch(e=>setError(e.message))} className="secondary"><RefreshCw size={15}/> {t('Actualiser','Refresh')}</button></div>
    {error&&<div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}{notice&&<div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
    <div className="grid gap-3 md:grid-cols-2">{[['student_council',councilName,t('Élections, fonctions, mandats et réunions.','Elections, positions, mandates and meetings.')],['school_press',pressName,t('Équipe éditoriale, articles, reportages et publications.','Editorial team, articles, reports and publications.')]].map(([type,name,desc])=>{const org=orgs.find(o=>o.organization_type===type);return <button key={type} onClick={()=>setOrgType(type)} className={'rounded-2xl border p-4 text-left '+(orgType===type?'border-cyan-500 bg-cyan-50':'border-slate-200 bg-white')}><div className="flex items-center justify-between gap-2"><strong>{name}</strong><span className={'rounded-full px-2 py-1 text-[10px] font-bold '+(org?.is_enabled?'bg-emerald-100 text-emerald-700':'bg-slate-100 text-slate-500')}>{org?.is_enabled?t('Activé','Enabled'):t('Désactivé','Disabled')}</span></div><p className="mt-2 text-xs text-slate-500">{desc}</p><p className="mt-2 text-[11px] font-semibold text-slate-400">{org?selectedOrg?.id===org.id?selectedMembers.length+' '+t('membre(s)','member(s)'):'':t('Initialisation requise','Setup required')}</p></button>})}</div>
    {!selectedOrg?<div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{t('Cette organisation n’a pas encore été créée pour cet établissement. Actualisez la page ou contactez l’administrateur plateforme.','This organization has not yet been created for this school. Refresh or contact the platform administrator.')}</div>:<div className="panel space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-black">{orgType==='student_council'?councilName:pressName}</h3><p className="text-xs text-slate-500">{orgType==='student_council'?t('Élection directe · Organisation à l’échelle de toute l’école.','Direct election · Whole-school organization.'):t('Équipe de presse scolaire · Publication après validation éditoriale.','School press team · Publication after editorial approval.')}</p></div><button disabled={busy} onClick={()=>toggleOrg(selectedOrg)} className={selectedOrg.is_enabled?'secondary':'primary'}>{selectedOrg.is_enabled?t('Désactiver','Disable'):t('Activer','Enable')}</button></div>
      <div className="rounded-2xl border border-slate-200 p-4"><div className="mb-3"><h4 className="font-extrabold">{orgType==='student_council'?t('Composition du comité','Council composition'):t('Équipe de rédaction','Editorial team')}</h4><p className="mt-1 text-xs text-slate-500">{t('Affectez les élèves existants. Un même élève peut occuper des fonctions dans les deux organisations.','Assign existing students. A student may hold positions in both organizations.')}</p></div>
        <form onSubmit={addMember} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><label className="text-xs font-semibold">{t('Élève','Student')}<select required className="field mt-1" value={studentId} onChange={e=>setStudentId(e.target.value)}><option value="">{t('Choisir un élève','Select a student')}</option>{students.map(st=><option key={st.id} value={st.id}>{st.first_name} {st.last_name} · {st.class_label||st.student_number}</option>)}</select></label><label className="text-xs font-semibold">{t('Fonction','Position')}<select required className="field mt-1" value={position} onChange={e=>setPosition(e.target.value)}><option value="">{t('Choisir','Select')}</option>{roles.map(r=><option key={r[0]} value={r[0]}>{r[1]}</option>)}</select></label><label className="text-xs font-semibold">{t('Début du mandat','Mandate start')}<input type="date" className="field mt-1" value={start} onChange={e=>setStart(e.target.value)}/></label><label className="text-xs font-semibold">{t('Fin du mandat','Mandate end')}<input type="date" className="field mt-1" value={end} onChange={e=>setEnd(e.target.value)}/></label><button disabled={busy||!selectedOrg.is_enabled} className="primary self-end"><Plus size={15}/>{t('Affecter','Assign')}</button></form>
        <div className="mt-4"><h5 className="text-sm font-bold">{t('Membres en fonction','Active members')} · {selectedMembers.length}</h5>{selectedMembers.length?<div className="mt-2 divide-y rounded-xl border border-slate-200">{selectedMembers.map(m=><div key={m.id} className="flex flex-wrap items-center justify-between gap-2 p-3"><div><strong className="text-sm">{m.full_name}</strong><p className="text-xs text-slate-500">{m.position_label} · {m.mandate_start||'—'} → {m.mandate_end||'—'}</p></div><button disabled={busy} onClick={()=>endMember(m)} className="text-xs font-bold text-rose-700">{t('Terminer le mandat','End mandate')}</button></div>)}</div>:<p className="mt-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t('Aucun membre affecté pour le moment.','No members assigned yet.')}</p>}</div>
      </div>
      {orgType==='student_council'?<><form onSubmit={createElection} className="grid gap-2 sm:grid-cols-[1fr_auto]"><label className="text-xs font-semibold">{t('Nouvelle élection','New election')}<input required className="field mt-1" value={electionTitle} onChange={e=>setElectionTitle(e.target.value)} placeholder={t('Ex. Élection du conseil 2027','e.g. Student Council Election 2027')}/></label><button disabled={busy||!selectedOrg.is_enabled} className="primary self-end"><Plus size={15}/>{t('Créer en brouillon','Create draft')}</button></form><div><h4 className="font-extrabold">{t('Élections','Elections')}</h4>{elections.filter(e=>e.organization_id===selectedOrg.id).map(e=><div key={e.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3"><div><strong className="text-sm">{e.title}</strong><p className="text-xs text-slate-500">{t('Vote à l’échelle de l’école','Whole-school vote')} · {e.status}</p></div><span className="text-xs text-slate-400">{new Date(e.created_at).toLocaleDateString(en?'en-GB':'fr-FR')}</span></div>)}</div></>:<><form onSubmit={createArticle} className="space-y-3 rounded-2xl border border-slate-200 p-4"><div><h4 className="font-extrabold">{t('Nouvel article','New article')}</h4><p className="mt-1 text-xs text-slate-500">{t('Les articles soumis passent en relecture avant publication.','Submitted articles enter review before publication.')}</p></div><label className="block text-xs font-semibold">{t('Titre de l’article','Article title')}<input required className="field mt-1" value={articleTitle} onChange={e=>setArticleTitle(e.target.value)}/></label><label className="block text-xs font-semibold">{t('Contenu','Content')}<textarea required rows="5" className="field mt-1" value={articleBody} onChange={e=>setArticleBody(e.target.value)}/></label><button disabled={busy||!selectedOrg.is_enabled} className="primary"><Send size={15}/>{t('Soumettre pour relecture','Submit for review')}</button></form><div><h4 className="font-extrabold">{t('Articles et validation éditoriale','Articles & editorial review')} · {selectedArticles.length}</h4>{selectedArticles.length?selectedArticles.map(a=><article key={a.id} className="mt-3 rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong>{a.title}</strong><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px]">{a.status}</span></div><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{a.body}</p>{a.status!=='published'&&<div className="mt-3 flex gap-2"><button disabled={busy} onClick={()=>reviewArticle(a,'published')} className="primary">{t('Publier','Publish')}</button><button disabled={busy} onClick={()=>reviewArticle(a,'rejected')} className="secondary">{t('Rejeter','Reject')}</button></div>}</article>):<p className="mt-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t('Aucun article pour le moment.','No articles yet.')}</p>}</div></>}
    </div>}
  </section>
}
function SchoolAdminWorkspace({workspace,userEmail,onSignOut,language='fr',onLanguageChange=()=>{}}) {
  const school = workspace.schools || {}
  const isDemoSchool = ['lumo-demo-campus','nelson-mandela-international-school'].includes(school.slug)
  const schoolId = school.id
  const isSchoolAdmin = workspace.role === 'school_admin'
  const [section,setSectionState] = useState('overview')
  const sectionHistory = useRef([])
  const setSection = (next) => { const resolved=typeof next==='function'?next(section):next; if(resolved!==section)sectionHistory.current=[...sectionHistory.current,section].slice(-30);setSectionState(resolved) }
  const goBackSection = () => { const previous=sectionHistory.current.pop()||'overview';setSectionState(previous);setMobileNav(false) }
  const [students,setStudents] = useState([])
  const [units,setUnits] = useState([])
  const [classTuitions,setClassTuitions] = useState([])
  const [announcements,setAnnouncements] = useState([])
  const [expenses,setExpenses] = useState([])
  const [academicPeriods,setAcademicPeriods] = useState([])
  const [academicDocuments,setAcademicDocuments] = useState([])
  const [academicPreview,setAcademicPreview] = useState(null)
  const [subjectCoefficients,setSubjectCoefficients] = useState([])
  const [coefficientForm,setCoefficientForm] = useState({class_label:'',subject_label:'',coefficient:'1'})
  const [announcementForm,setAnnouncementForm] = useState({title:'',body:'',audience:'all',class_label:'',expires_at:''})
  const [expenseForm,setExpenseForm] = useState({expense_date:new Date().toISOString().slice(0,10),category:'Fonctionnement',description:'',amount:'',payment_method:'cash',vendor:'',reference:''})
  const [periodForm,setPeriodForm] = useState({name:'',period_type:'term',starts_on:'',ends_on:'',is_current:false})
  const [selectedAcademicPeriodId,setSelectedAcademicPeriodId] = useState('current')
  const [passThreshold,setPassThreshold] = useState('10')
  const [academicSearch,setAcademicSearch] = useState('')
  const [academicClassFilter,setAcademicClassFilter] = useState('all')
  const [tuitionForm,setTuitionForm] = useState({class_label:'',amount:'',academic_year:'2026-2027'})
  const [payments,setPayments] = useState([])
  const [allAssessments,setAllAssessments] = useState([])
  const [allAttendance,setAllAttendance] = useState([])
  const [receipt,setReceipt] = useState(null)
  const [selectedStudent,setSelectedStudent] = useState(null)
  const [studentUnitDraft,setStudentUnitDraft] = useState('')
  const [paymentStudent,setPaymentStudent] = useState(null)
  const [paymentForm,setPaymentForm] = useState({amount:'',payment_method:'cash'})
  const [loading,setLoading] = useState(true)
  const [saving,setSaving] = useState(false)
  const [currentUserId,setCurrentUserId] = useState('')
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [search,setSearch] = useState('')
  const [selectedClass,setSelectedClass] = useState('all')
  const [selectedUnitId,setSelectedUnitId] = useState('')
  const [branding,setBranding] = useState({logoUrl:'',stampUrl:'',logoPath:school.logo_path||'',stampPath:school.stamp_path||''})
  const [brandingBusy,setBrandingBusy] = useState('')
  const [brandingError,setBrandingError] = useState('')
  useEffect(()=>{
    let active=true
    ;(async()=>{
      const [logo,stamp]=await Promise.all([
        school.logo_path?supabase.storage.from('school-branding').createSignedUrl(school.logo_path,3600):Promise.resolve({data:null}),
        school.stamp_path?supabase.storage.from('school-branding').createSignedUrl(school.stamp_path,3600):Promise.resolve({data:null})
      ])
      if(active)setBranding({logoUrl:logo.data?.signedUrl||'',stampUrl:stamp.data?.signedUrl||'',logoPath:school.logo_path||'',stampPath:school.stamp_path||''})
    })()
    return()=>{active=false}
  },[schoolId,school.logo_path,school.stamp_path])
  async function uploadSchoolBranding(kind,file){
    if(!file)return
    setBrandingBusy(kind);setBrandingError('');setError('')
    try{
      const imageInfo=getImageFileDetails(file)
      if(!imageInfo)throw new Error('Choisissez une image PNG, JPG, WebP ou HEIC.')
      if(file.size>5*1024*1024)throw new Error('Le fichier ne doit pas dépasser 5 Mo.')
      const path=schoolId+'/'+kind+'-'+Date.now()+'.'+imageInfo.ext
      const {error:uploadError}=await supabase.storage.from('school-branding').upload(path,file,{upsert:false,contentType:imageInfo.mime})
      if(uploadError)throw uploadError
      const column=kind==='logo'?'logo_path':'stamp_path'
      const {error:updateError}=await supabase.from('schools').update({[column]:path}).eq('id',schoolId)
      if(updateError){await supabase.storage.from('school-branding').remove([path]);throw updateError}
      const {data:signed,error:signedError}=await supabase.storage.from('school-branding').createSignedUrl(path,3600)
      if(signedError)throw signedError
      setBranding(current=>({...current,[kind+'Url']:signed.signedUrl,[kind+'Path']:path}))
      setNotice(kind==='logo'?'Logo de l’établissement enregistré.':'Signature et cachet de la direction enregistré.')
    }catch(err){setBrandingError(err.message||'Téléversement impossible.')}
    finally{setBrandingBusy('')}
  }
  const [invitations,setInvitations] = useState([])
  const [staffList,setStaffList] = useState([])
  const [invitationForm,setInvitationForm] = useState({role:'teacher',target_name:'',target_email:'',unit_id:'',class_label:'',subject_label:'',student_id:'',expires_days:'7'})
  const [generatedInvitation,setGeneratedInvitation] = useState(null)
  const [inviteSearch,setInviteSearch] = useState('')
  const [inviteClassFilter,setInviteClassFilter] = useState('')
  const [showStudentForm,setShowStudentForm] = useState(false)
  const [studentForm,setStudentForm] = useState({first_name:'',last_name:'',student_number:'',unit_id:'',class_label:'',date_of_birth:'',guardian_name:'',guardian_phone:'',address:'',registration_fee:'',amount_paid:'0',payment_method:'cash'})
  const [mobileNav,setMobileNav] = useState(false)
  const [staffMenuView,setStaffMenuView] = useState('invite-teachers')
  const [studentAssessments,setStudentAssessments] = useState([])
  const [studentAttendance,setStudentAttendance] = useState([])
  const [studentPhotoUrl,setStudentPhotoUrl] = useState('')
  const [studentPhotoUrls,setStudentPhotoUrls] = useState({})
  const [uploadingPhoto,setUploadingPhoto] = useState(false)
  const [assessmentForm,setAssessmentForm] = useState({subject:'',assessment_name:'',score:'',max_score:'20',assessment_date:new Date().toISOString().slice(0,10),remarks:''})
  const [attendanceForm,setAttendanceForm] = useState({attendance_date:new Date().toISOString().slice(0,10),status:'present',reason:''})
  const loadWorkspace = useCallback(async () => {
    if (!schoolId || !isSchoolAdmin) { setLoading(false); return }
    setLoading(true); setError('')
    try {
      const {data:authData}=await supabase.auth.getUser()
      setCurrentUserId(authData.user?.id||'')
      const [studentResult,unitResult,paymentResult,tuitionResult,assessmentResult,attendanceResult,invitationResult,announcementResult,expenseResult,periodResult] = await Promise.all([
        supabase.from('students').select('id,student_number,first_name,last_name,profile_id,unit_id,class_label,status,date_of_birth,registration_fee,guardian_name,guardian_phone,address,photo_path,created_at').eq('school_id',schoolId).order('created_at',{ascending:false}),
        supabase.from('school_units').select('id,name,level,manager_title,is_active').eq('school_id',schoolId).order('created_at',{ascending:true}),
        supabase.from('student_payments').select('id,student_id,receipt_number,amount,currency_code,payment_method,created_at').eq('school_id',schoolId).order('created_at',{ascending:false}).limit(100),
        supabase.from('school_class_tuitions').select('id,class_label,amount,currency_code,academic_year').eq('school_id',schoolId).order('class_label',{ascending:true}).order('academic_year',{ascending:false}),
        supabase.from('student_assessments').select('id,student_id,subject,assessment_name,score,max_score,assessment_date,assessment_type').eq('school_id',schoolId).order('assessment_date',{ascending:false}).limit(1000),
        supabase.from('student_attendance').select('id,student_id,attendance_date,status').eq('school_id',schoolId).order('attendance_date',{ascending:false}).limit(1000),
        supabase.from('school_invitation_codes').select('id,role,unit_id,class_label,subject_label,student_id,staff_id,school_staff(full_name,email,employee_number),expires_at,max_uses,uses,is_active,created_at').eq('school_id',schoolId).order('created_at',{ascending:false}).limit(100),
        supabase.from('school_announcements').select('id,title,body,audience,published_at,expires_at,is_published,created_at').eq('school_id',schoolId).order('published_at',{ascending:false}).limit(100),
        supabase.from('school_expenses').select('id,expense_date,category,description,amount,currency_code,payment_method,vendor,reference,created_by,status,attachment_path,approved_by,approved_at,approval_note,created_at').eq('school_id',schoolId).order('expense_date',{ascending:false}).limit(300),
        supabase.from('school_academic_periods').select('id,name,period_type,starts_on,ends_on,is_current,created_at').eq('school_id',schoolId).order('starts_on',{ascending:false})
      ])
      if (studentResult.error) throw studentResult.error
      if (unitResult.error) throw unitResult.error
      // Older schools created through license activation may not yet have organizational units.
      // Provision the standard school units once so unit selectors are never empty.
      if (!(unitResult.data || []).length) {
        const academicSystem = school.academic_system || 'francophone'
        const defaults = unitTemplates.filter(u => ['primary','college','lycee'].includes(u.level)).map(u => ({
          school_id: schoolId,
          level: u.level,
          name: academicSystem === 'anglophone' ? u.name_en : u.name,
          manager_title: academicSystem === 'anglophone' ? u.manager_title_en : u.manager_title,
          is_active: true
        }))
        const { error: seedError } = await supabase.from('school_units').upsert(defaults, { onConflict: 'school_id,level,name', ignoreDuplicates: true })
        if (seedError) throw seedError
        const { data: seededUnits, error: reloadUnitsError } = await supabase.from('school_units').select('id,name,level,manager_title,is_active').eq('school_id', schoolId).order('created_at',{ascending:true})
        if (reloadUnitsError) throw reloadUnitsError
        unitResult.data = seededUnits || []
      }
      if (paymentResult.error) throw paymentResult.error
      if (tuitionResult.error) throw tuitionResult.error
      if (assessmentResult.error) throw assessmentResult.error
      if (attendanceResult.error) throw attendanceResult.error
      if (invitationResult.error) throw invitationResult.error
      if (announcementResult.error) throw announcementResult.error
      if (expenseResult.error) throw expenseResult.error
      if (periodResult.error) throw periodResult.error
      setInvitations(invitationResult.data || [])
      const {data:staffRows,error:staffError}=await supabase.from('school_staff').select('id,full_name,email,employee_number,subject_label,class_label,user_id,status,created_at').eq('school_id',schoolId).order('created_at',{ascending:false})
      if(staffError)throw staffError
      setStaffList(staffRows||[])
      setAnnouncements(announcementResult.data || [])
      setExpenses(expenseResult.data || [])
      setAcademicPeriods(periodResult.data || [])
      const {data:documentRows,error:documentError}=await supabase.from('school_academic_documents').select('id,student_id,document_type,serial_number,verification_token,average,status,issued_at,academic_period_id').eq('school_id',schoolId).order('issued_at',{ascending:false}).limit(200)
      if(documentError)throw documentError
      setAcademicDocuments(documentRows||[])
      const {data:coefficientRows,error:coefficientError}=await supabase.from('school_subject_coefficients').select('id,class_label,subject_label,coefficient').eq('school_id',schoolId).order('class_label').order('subject_label')
      if(coefficientError)throw coefficientError
      setSubjectCoefficients(coefficientRows||[])
      setAllAssessments(assessmentResult.data || [])
      setAllAttendance(attendanceResult.data || [])
      setClassTuitions(tuitionResult.data || [])
      setStudents(studentResult.data || [])
      const photoEntries=await Promise.all((studentResult.data||[]).filter(st=>st.photo_path).map(async st=>{const {data}=await supabase.storage.from('student-photos').createSignedUrl(st.photo_path,3600);return [st.id,data?.signedUrl||'']}))
      setStudentPhotoUrls(Object.fromEntries(photoEntries.filter(([,url])=>url)))
      setUnits(unitResult.data || [])
      setPayments(paymentResult.data || [])
    } catch(e) { setError(e.message || 'Impossible de charger les données de votre établissement.') }
    finally { setLoading(false) }
  },[schoolId,isSchoolAdmin])

  useEffect(()=>{loadWorkspace()},[loadWorkspace])

  useEffect(()=>{setStudentUnitDraft(selectedStudent?.unit_id||'')},[selectedStudent])

  useEffect(()=>{
    if(!selectedStudent){setStudentAssessments([]);setStudentAttendance([]);setStudentPhotoUrl('');return}
    let active=true
    async function loadStudentDetails(){
      try{
        const [grades,attendance,photo]=await Promise.all([
          supabase.from('student_assessments').select('id,subject,assessment_name,score,max_score,assessment_date,remarks').eq('school_id',schoolId).eq('student_id',selectedStudent.id).order('assessment_date',{ascending:false}),
          supabase.from('student_attendance').select('id,attendance_date,status,reason').eq('school_id',schoolId).eq('student_id',selectedStudent.id).order('attendance_date',{ascending:false}).limit(60),
          selectedStudent.photo_path?supabase.storage.from('student-photos').createSignedUrl(selectedStudent.photo_path,3600):Promise.resolve({data:null,error:null})
        ])
        if(!active)return
        if(grades.error)throw grades.error
        if(attendance.error)throw attendance.error
        setStudentAssessments(grades.data||[])
        setStudentAttendance(attendance.data||[])
        setStudentPhotoUrl(photo.data?.signedUrl||'')
      }catch(err){if(active)setError(err.message||'Impossible de charger le dossier pédagogique.')}
    }
    loadStudentDetails()
    return()=>{active=false}
  },[selectedStudent,schoolId])

  const activeStudents = students.filter(s=>s.status==='active').length
  const archivedStudents = students.filter(s=>s.status!=='active').length
  const classCount = new Set(students.map(s=>s.class_label).filter(Boolean)).size
  const availableClasses = [...new Set([...students.map(s=>s.class_label),...classTuitions.map(t=>t.class_label)].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))
  const normalizeSearch = value => String(value||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLocaleLowerCase().trim()
  const normalizedStudentSearch = normalizeSearch(search)
  const filteredStudents = students.filter(s=>(selectedClass==='all'||(selectedClass==='__terminal__'?normalizeSearch(s.class_label).startsWith('terminal'):s.class_label===selectedClass))&&(!normalizedStudentSearch||[s.first_name,s.last_name,s.student_number,s.class_label].some(v=>normalizeSearch(v).includes(normalizedStudentSearch))))
  const normalizedInviteSearch = normalizeSearch(inviteSearch)
  const filteredInviteStudents = students.filter(st=>(invitationForm.role==='student'?!st.profile_id:true)&&(!inviteClassFilter||st.class_label===inviteClassFilter)&&(!normalizedInviteSearch||[st.first_name,st.last_name,st.student_number,st.class_label].some(v=>normalizeSearch(v).includes(normalizedInviteSearch))))
  const filteredStaffList = staffList.filter(st=>!normalizedInviteSearch||[st.full_name,st.email,st.employee_number,st.subject_label,st.class_label].some(v=>normalizeSearch(v).includes(normalizedInviteSearch)))
  const currencyCode = school.currency_code || 'GNF'
  const formatMoney = value => { try { return new Intl.NumberFormat('fr-FR',{style:'currency',currency:currencyCode,maximumFractionDigits:currencyCode==='GNF'||currencyCode==='XOF'||currencyCode==='XAF'?0:2}).format(Number(value)||0) } catch { return (Number(value)||0).toLocaleString('fr-FR')+' '+currencyCode } }
  const totalCollected = payments.reduce((sum,p)=>sum+Number(p.amount||0),0)
  const paidForStudent = studentId => payments.filter(p=>p.student_id===studentId).reduce((sum,p)=>sum+Number(p.amount||0),0)
  const balanceForStudent = student => Math.max(0,Number(student.registration_fee||0)-paidForStudent(student.id))
  const totalOutstanding = students.reduce((sum,s)=>sum+balanceForStudent(s),0)
  const expectedFees = students.reduce((sum,s)=>sum+Number(s.registration_fee||0),0)
  const collectionRate = expectedFees>0?Math.min(100,Math.round(totalCollected/expectedFees*100)):0
  const activeRate = students.length?Math.round(activeStudents/students.length*100):0
  const todayKey = new Date().toISOString().slice(0,10)
  const todayAttendance = allAttendance.filter(a=>a.attendance_date===todayKey)
  const presentToday = todayAttendance.filter(a=>a.status==='present').length
  const absentToday = todayAttendance.filter(a=>a.status==='absent').length
  const lateToday = todayAttendance.filter(a=>a.status==='late').length
  const attendanceRate = todayAttendance.length?Math.round(presentToday/todayAttendance.length*100):0
  const subjectMetrics = Object.values(allAssessments.reduce((acc,g)=>{const key=g.subject||'Autre';if(!acc[key])acc[key]={subject:key,total:0,max:0,count:0};acc[key].total+=Number(g.score)||0;acc[key].max+=Number(g.max_score)||0;acc[key].count++;return acc},{})).map(x=>({...x,rate:x.max?Math.round(x.total/x.max*100):0})).sort((a,b)=>b.count-a.count).slice(0,5)
  const lastSevenDays = Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const key=d.toISOString().slice(0,10);return {key,label:new Intl.DateTimeFormat('fr-FR',{weekday:'short'}).format(d),amount:payments.filter(p=>p.created_at?.slice(0,10)===key).reduce((sum,p)=>sum+Number(p.amount||0),0),count:payments.filter(p=>p.created_at?.slice(0,10)===key).length}})
  const maxDailyAmount=Math.max(1,...lastSevenDays.map(d=>d.amount))
  const studentsWithBalance=students.filter(s=>balanceForStudent(s)>0).length
  const averageRevenue=students.length?Math.round(totalCollected/students.length):0
  const menu = [{id:'overview',label:'Tableau de bord',icon:LayoutDashboard},{id:'notifications',label:'Notifications',icon:Bell},{id:'students',label:'Élèves & classes',icon:Users},{id:'staff',label:'Équipe & accès',icon:KeyRound},{id:'invite-students',label:'Inviter des élèves',icon:GraduationCap},{id:'invite-teachers',label:'Inviter des enseignants',icon:Users},{id:'invite-staff',label:'Inviter le personnel',icon:KeyRound},{id:'payments',label:'Finances',icon:Wallet},{id:'expenses',label:'Dépenses',icon:Wallet},{id:'tuitions',label:'Tarifs par classe',icon:Wallet},{id:'student-council',label:school.academic_system==='anglophone'?'Student Council':'Comité de coordination',icon:Vote},{id:'school-press',label:school.academic_system==='anglophone'?'School Press':'Presse scolaire',icon:Newspaper},{id:'announcements',label:'Annonces',icon:Send},{id:'meetings',label:'Réunions et appels',icon:Video},{id:'academics',label:school.academic_system==='anglophone'?'Grade Sheets & Report Cards':'Résultats & bulletins',icon:BookMarked},{id:'calendar',label:'Calendrier scolaire',icon:CalendarCheck},{id:'units',label:'Cycles & unités',icon:GraduationCap},{id:'settings',label:'Établissement',icon:School}]
  const heading = section==='staff'&&['invite-students','invite-teachers','invite-staff'].includes(staffMenuView)?({'invite-students':'Inviter des élèves','invite-teachers':'Inviter des enseignants','invite-staff':'Inviter le personnel'}[staffMenuView]):selectedClass==='__terminal__'&&section==='students'?'Terminal':selectedClass!=='all'&&section==='students'?selectedClass:(menu.find(x=>x.id===section)?.label || 'Tableau de bord')

  async function saveAnnouncement(e){
    e.preventDefault();setError('');setNotice('')
    if(announcementForm.title.trim().length<3||!announcementForm.body.trim()||(announcementForm.audience==='class'&&!announcementForm.class_label.trim())){setError('Ajoute un titre et le contenu de l’annonce.');return}
    setSaving(true)
    try{
      const payload={school_id:schoolId,title:announcementForm.title.trim(),body:announcementForm.body.trim(),audience:announcementForm.audience,class_label:announcementForm.audience==='class'?announcementForm.class_label.trim():null,expires_at:announcementForm.expires_at?new Date(announcementForm.expires_at+'T23:59:59').toISOString():null,created_by:(await supabase.auth.getUser()).data.user.id,is_published:true}
      const {data,error:e2}=await supabase.from('school_announcements').insert(payload).select('id,title,body,audience,published_at,expires_at,is_published,created_at').single()
      if(e2)throw e2
      setAnnouncements(rows=>[data,...rows]);setAnnouncementForm({title:'',body:'',audience:'all',class_label:'',expires_at:''});const {data:pushResult,error:pushError}=await supabase.functions.invoke('lumo-push',{body:{action:'send',school_id:schoolId,notification:{title:data.title,body:data.body,audience:data.audience,class_label:data.class_label}}});setNotice(pushError?'Annonce publiée, mais l’envoi push a échoué : '+pushError.message:'Annonce publiée. Notifications envoyées à '+(pushResult?.sent||0)+' appareil(s).')
    }catch(err){setError(err.message||'Publication impossible.')}finally{setSaving(false)}
  }
  async function toggleAnnouncement(item){
    setSaving(true);setError('');setNotice('')
    try{const {error:e}=await supabase.from('school_announcements').update({is_published:!item.is_published}).eq('id',item.id).eq('school_id',schoolId);if(e)throw e;setAnnouncements(rows=>rows.map(x=>x.id===item.id?{...x,is_published:!item.is_published}:x));setNotice('Statut de l’annonce mis à jour.')}
    catch(err){setError(err.message||'Modification impossible.')}finally{setSaving(false)}
  }
  async function saveExpense(e){
    e.preventDefault();setError('');setNotice('')
    const amount=Number(expenseForm.amount)
    if(!expenseForm.description.trim()||!expenseForm.category.trim()||!Number.isFinite(amount)||amount<=0){setError('Renseigne la catégorie, la description et un montant supérieur à zéro.');return}
    setSaving(true)
    try{const user=(await supabase.auth.getUser()).data.user;const payload={school_id:schoolId,expense_date:expenseForm.expense_date,category:expenseForm.category.trim(),description:expenseForm.description.trim(),amount,currency_code:currencyCode,payment_method:expenseForm.payment_method,vendor:expenseForm.vendor.trim()||null,reference:expenseForm.reference.trim()||null,created_by:user.id};const {data,error:e}=await supabase.from('school_expenses').insert(payload).select('id,expense_date,category,description,amount,currency_code,payment_method,vendor,reference,created_at').single();if(e)throw e;setExpenses(rows=>[data,...rows]);setExpenseForm({expense_date:new Date().toISOString().slice(0,10),category:'Fonctionnement',description:'',amount:'',payment_method:'cash',vendor:'',reference:''});setNotice('Dépense enregistrée.')}
    catch(err){setError(err.message||'Enregistrement de la dépense impossible.')}finally{setSaving(false)}
  }
  async function reviewExpense(item,nextStatus){
    if(!isSchoolAdmin||item.created_by===currentUserId){setError('Vous ne pouvez pas approuver une dépense que vous avez vous-même soumise.');return}
    const note=nextStatus==='rejected'?window.prompt('Motif obligatoire du rejet :',''):''
    if(nextStatus==='rejected'&&!note?.trim())return
    setSaving(true);setError('');setNotice('')
    try{
      const {data:userData,error:userError}=await supabase.auth.getUser()
      if(userError)throw userError
      const {data,error:e}=await supabase.from('school_expenses').update({status:nextStatus,approved_by:userData.user.id,approved_at:new Date().toISOString(),approval_note:note?.trim()||null}).eq('id',item.id).eq('school_id',schoolId).eq('status','pending').select('id,status,approved_by,approved_at,approval_note').single()
      if(e)throw e
      setExpenses(rows=>rows.map(x=>x.id===item.id?{...x,...data}:x))
      setNotice(nextStatus==='approved'?'Dépense approuvée.':'Dépense rejetée.')
    }catch(err){setError(err.message||'Impossible de traiter cette dépense.')}
    finally{setSaving(false)}
  }

  async function openExpenseAttachment(item){
    if(!item.attachment_path)return
    try{
      const {data,error:e}=await supabase.storage.from('school-expense-documents').createSignedUrl(item.attachment_path,300)
      if(e)throw e
      if(data?.signedUrl)window.location.assign(data.signedUrl)
    }catch(err){setError(err.message||'Impossible d’ouvrir le justificatif.')}
  }

  async function saveAcademicPeriod(e){
    e.preventDefault();setError('');setNotice('')
    if(!periodForm.name.trim()||!periodForm.starts_on||!periodForm.ends_on||periodForm.ends_on<periodForm.starts_on){setError('Vérifie le nom et les dates de la période.');return}
    setSaving(true)
    try{const user=(await supabase.auth.getUser()).data.user;if(periodForm.is_current&&periodForm.period_type==='academic_year'){const {error:clearError}=await supabase.from('school_academic_periods').update({is_current:false}).eq('school_id',schoolId).eq('period_type','academic_year');if(clearError)throw clearError}const {data,error:e}=await supabase.from('school_academic_periods').insert({school_id:schoolId,name:periodForm.name.trim(),period_type:periodForm.period_type,starts_on:periodForm.starts_on,ends_on:periodForm.ends_on,is_current:periodForm.is_current,created_by:user.id}).select('id,name,period_type,starts_on,ends_on,is_current,created_at').single();if(e)throw e;setAcademicPeriods(rows=>[data,...rows]);setPeriodForm({name:'',period_type:'term',starts_on:'',ends_on:'',is_current:false});setNotice('Période scolaire ajoutée.')}
    catch(err){setError(err.message||'Création de la période impossible.')}finally{setSaving(false)}
  }

  async function createSchoolInvitation(e) {
    e.preventDefault();setError('');setNotice('');setGeneratedInvitation(null)
    const role=invitationForm.role
    if(role==='teacher'&&(!invitationForm.target_name.trim()||!/^\S+@\S+\.\S+$/.test(invitationForm.target_email.trim())||!invitationForm.class_label.trim()||!invitationForm.subject_label.trim())){setError('Pour inscrire un enseignant, renseigne son nom complet, son e-mail professionnel, sa classe et sa matière.');return}
    if(role==='chef_de_classe'&&!invitationForm.class_label.trim()){setError('Pour un chef de classe, précise la classe à gérer.');return}
    if((role==='director'||role==='deputy_director')&&!invitationForm.unit_id){setError('Sélectionne l’unité que le directeur va superviser.');return}
    if((role==='student'||role==='parent')&&!invitationForm.student_id){setError('Sélectionne le dossier de l’élève à rattacher.');return}
    setSaving(true)
    try{
      const {data,error:rpcError}=await supabase.rpc('issue_school_invitation',{p_school_id:schoolId,p_role:role,p_unit_id:invitationForm.unit_id||null,p_class_label:invitationForm.class_label.trim()||null,p_subject_label:invitationForm.subject_label.trim()||null,p_student_id:invitationForm.student_id||null,p_expires_days:Number(invitationForm.expires_days),p_target_name:invitationForm.target_name.trim()||null,p_target_email:invitationForm.target_email.trim().toLowerCase()||null})
      if(rpcError)throw rpcError
      setGeneratedInvitation(data)
      setNotice(role==='teacher'?'Fiche enseignant créée et code personnel généré.':'Code personnel généré pour le dossier sélectionné.')
      const {data:rows,error:readError}=await supabase.from('school_invitation_codes').select('id,role,unit_id,class_label,subject_label,student_id,staff_id,school_staff(full_name,email,employee_number),expires_at,max_uses,uses,is_active,created_at').eq('school_id',schoolId).order('created_at',{ascending:false}).limit(100)
      if(readError)throw readError
      setInvitations(rows||[])
      if(role==='teacher'){const {data:staffRows}=await supabase.from('school_staff').select('id,full_name,email,employee_number,subject_label,class_label,user_id,status,created_at').eq('school_id',schoolId).order('created_at',{ascending:false});setStaffList(staffRows||[])}
    }catch(err){setError(err.message||'Impossible de générer le code.')}
    finally{setSaving(false)}
  }
  async function revokeInvitation(inv){
    if(!inv.is_active)return
    if(!window.confirm('Révoquer définitivement ce code d’accès ?'))return
    setSaving(true);setError('');setNotice('')
    try{
      const {error:e}=await supabase.rpc('revoke_school_invitation',{p_school_id:schoolId,p_invitation_id:inv.id})
      if(e)throw e
      setInvitations(rows=>rows.map(x=>x.id===inv.id?{...x,is_active:false}:x))
      setNotice('Code d’accès révoqué.')
    }catch(err){setError(err.message||'Impossible de révoquer ce code.')}finally{setSaving(false)}
  }
  async function copyInvitationCode(){
    if(!generatedInvitation?.code)return
    try{await navigator.clipboard.writeText(generatedInvitation.code);setNotice('Code copié. Transmets-le au destinataire.')}
    catch{window.prompt('Copie ce code et transmets-le au destinataire :',generatedInvitation.code)}
  }

  async function saveClassTuition(e) {
    e.preventDefault(); setError(''); setNotice('')
    const label=tuitionForm.class_label.trim(), amount=Number(tuitionForm.amount)
    if(!label || !Number.isFinite(amount) || amount<=0){setError('Indiquez une classe et un montant de scolarité supérieur à zéro.');return}
    setSaving(true)
    try {
      const {error:saveError}=await supabase.from('school_class_tuitions').upsert({school_id:schoolId,class_label:label,amount,currency_code:currencyCode,academic_year:tuitionForm.academic_year.trim()||'2026-2027',updated_at:new Date().toISOString()},{onConflict:'school_id,class_label,academic_year'})
      if(saveError)throw saveError
      setTuitionForm({class_label:'',amount:'',academic_year:tuitionForm.academic_year})
      setNotice('Tarif de scolarité enregistré. Il sera appliqué automatiquement aux nouvelles inscriptions de cette classe.')
      await loadWorkspace()
    } catch(err){setError(err.message||'Impossible d’enregistrer ce tarif.')} finally{setSaving(false)}
  }

  async function deleteClassTuition(tuition) {
    if(!window.confirm('Supprimer le tarif de '+tuition.class_label+' ?'))return
    setSaving(true)
    try{const {error:deleteError}=await supabase.from('school_class_tuitions').delete().eq('id',tuition.id).eq('school_id',schoolId);if(deleteError)throw deleteError;setNotice('Tarif supprimé.');await loadWorkspace()}catch(err){setError(err.message||'Suppression impossible.')}finally{setSaving(false)}
  }

  async function addStudent(e) {
    e.preventDefault(); setError(''); setNotice('')
    if (!studentForm.first_name.trim() || !studentForm.last_name.trim()) { setError('Le prénom et le nom sont obligatoires.'); return }
    if (units.some(u=>u.is_active) && !studentForm.unit_id) { setError('Sélectionnez le cycle ou l’unité de cet élève.'); return }
    const configuredTuition = classTuitions.find(t=>t.class_label.trim().toLowerCase()===studentForm.class_label.trim().toLowerCase())
    const fee = Number(configuredTuition ? configuredTuition.amount : studentForm.registration_fee), paid = Number(studentForm.amount_paid === '' ? 0 : studentForm.amount_paid)
    if (!Number.isFinite(fee) || fee <= 0) { setError('Indiquez les frais d’inscription.'); return }
    if (!Number.isFinite(paid) || paid < 0 || paid > fee) { setError('Le versement initial doit être compris entre 0 et le montant total de la scolarité ('+formatMoney(fee)+').'); return }
    setSaving(true); let createdId = null
    try {
      const studentNumber = studentForm.student_number.trim() || 'LUMO-' + Date.now().toString().slice(-8)
      const {data:student,error:insertError} = await supabase.from('students').insert({school_id:schoolId,student_number:studentNumber,first_name:studentForm.first_name.trim(),last_name:studentForm.last_name.trim(),unit_id:studentForm.unit_id||null,class_label:studentForm.class_label.trim()||null,date_of_birth:studentForm.date_of_birth||null,guardian_name:studentForm.guardian_name.trim()||null,guardian_phone:studentForm.guardian_phone.trim()||null,address:studentForm.address.trim()||null,registration_fee:fee,status:'active'}).select('id,student_number,first_name,last_name,class_label').single()
      if (insertError) throw insertError
      createdId = student.id
      if (paid > 0) {
        const receiptNumber = 'LUMO-' + new Date().getFullYear() + '-' + Date.now().toString(36).toUpperCase()
        const {data:p,error:pe} = await supabase.from('student_payments').insert({school_id:schoolId,student_id:student.id,receipt_number:receiptNumber,amount:paid,currency_code:currencyCode,payment_method:studentForm.payment_method,payment_type:'registration',description:'Frais d’inscription'}).select('id,receipt_number,amount,currency_code,payment_method,created_at').single()
        if (pe) throw pe
        setReceipt({schoolName:school.name,studentName:student.first_name+' '+student.last_name,studentNumber:student.student_number,classLabel:student.class_label||'Non renseignée',receiptNumber:p.receipt_number,documentId:p.id,amount:paid,fee:fee,remaining:fee-paid,currencyCode:currencyCode,paymentMethod:p.payment_method,createdAt:p.created_at})
      }
      setStudentForm({first_name:'',last_name:'',student_number:'',unit_id:'',class_label:'',date_of_birth:'',guardian_name:'',guardian_phone:'',address:'',registration_fee:'',amount_paid:'0',payment_method:'cash'})
      setShowStudentForm(false); setNotice(paid>0?'Inscription enregistrée. Le reçu est prêt.':'Inscription enregistrée sans versement.')
      await loadWorkspace()
    } catch(e2) {
      if (createdId) await supabase.from('students').delete().eq('id',createdId).eq('school_id',schoolId)
      setError(e2.message || 'Impossible d’enregistrer cette inscription.')
    } finally { setSaving(false) }
  }

  function escapeReceipt(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
  }
  function printReceipt(r) {
    const safe=key=>escapeReceipt(r[key])
    const amount=Number(r.amount).toLocaleString('fr-FR')+' '+escapeReceipt(r.currencyCode)
    const fee=Number(r.fee||0).toLocaleString('fr-FR')+' '+escapeReceipt(r.currencyCode)
    const remaining=Number(r.remaining||0).toLocaleString('fr-FR')+' '+escapeReceipt(r.currencyCode)
    const method=({cash:'Espèces',mobile_money:'Mobile Money',bank_transfer:'Virement bancaire',card:'Carte bancaire',other:'Autre'})[r.paymentMethod]||r.paymentMethod
    const logoMarkup=branding.logoUrl?'<img src="'+escapeReceipt(branding.logoUrl)+'" style="max-width:100%;max-height:100%;object-fit:contain">':''
    const stampMarkup=branding.stampUrl?'<img src="'+escapeReceipt(branding.stampUrl)+'" style="width:105px;height:85px;object-fit:contain">':'<div style="height:75px"></div>'
    const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reçu '+safe('receiptNumber')+'</title><style>*{box-sizing:border-box}body{font-family:Arial,sans-serif;background:#eef2f7;padding:35px;color:#17243b}.paper{max-width:700px;margin:auto;background:white;border-radius:18px;overflow:hidden;box-shadow:0 20px 50px #10213d15}.head{background:linear-gradient(120deg,#101c35,#0e7180);color:white;padding:32px 38px}.brand{font-size:24px;font-weight:900}.sub{font-size:10px;letter-spacing:2px;color:#a5f3fc;margin-top:7px}.body{padding:38px}.kicker{font-size:10px;letter-spacing:2px;color:#0e8793;font-weight:bold}.title{font-size:30px;margin:10px 0 25px}.row{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid #e8edf3;padding:16px 0;font-size:13px}.info{background:#f4f8fb;border-radius:12px;padding:20px;margin:22px 0;line-height:2}.total{background:#effbfa;color:#0c7076;border-radius:12px;padding:22px;margin-top:22px;display:flex;justify-content:space-between;gap:10px;font-weight:bold}.total strong{font-size:24px}.foot{margin-top:36px;border-top:1px dashed #ccd7e2;padding-top:18px;color:#8290a2;font-size:11px}.print{display:block;margin:18px auto;padding:13px 22px;background:#101c35;color:white;border:0;border-radius:10px}@media print{body{background:white;padding:0}.paper{border-radius:0;box-shadow:none}.print{display:none}@page{size:A4;margin:15mm}}</style></head><body><article class="paper"><header class="head"><div style="display:flex;align-items:center;gap:18px"><div style="width:76px;height:76px;background:#fff;border-radius:12px;display:grid;place-items:center;overflow:hidden">'+logoMarkup+'</div><div><div class="brand">'+safe('schoolName')+'</div><div class="sub">LUMO SCHOOL · DOCUMENT OFFICIEL</div></div></div></header><main class="body"><div class="kicker">JUSTIFICATIF DE PAIEMENT · '+safe('receiptNumber')+'</div><h1 class="title">Reçu de paiement</h1><div class="row"><span>Date</span><strong>'+escapeReceipt(new Date(r.createdAt).toLocaleString('fr-FR'))+'</strong></div><div class="info"><b>Élève :</b> '+safe('studentName')+'<br><b>Matricule :</b> '+safe('studentNumber')+'<br><b>Classe :</b> '+safe('classLabel')+'<br><b>Mode de paiement :</b> '+escapeReceipt(method)+'</div><div class="row"><span>Frais d’inscription</span><b>'+fee+'</b></div><div class="total"><span>MONTANT ENCAISSÉ</span><strong>'+amount+'</strong></div><div class="row"><span>Solde restant après ce paiement</span><b>'+remaining+'</b></div><div style="display:flex;align-items:center;justify-content:space-between;gap:20px;margin-top:28px"><div style="text-align:center;min-width:130px">'+stampMarkup+'<div style="border-top:1px solid #94a3b8;padding-top:5px;font-size:10px">Signature et cachet de la direction</div></div><div style="text-align:center"><img alt="QR code du reçu" width="112" height="112" src="https://api.qrserver.com/v1/create-qr-code/?size=112x112&data='+encodeURIComponent(window.location.origin+'/verify-receipt/'+r.documentId)+'"><div style="font-size:9px;color:#64748b">Scanner le QR code</div></div></div><footer class="foot">Document généré par LUMO SCHOOL · Conservez ce reçu comme justificatif de paiement.</footer></main></article><button class="print" onclick="window.print()">Imprimer / Enregistrer en PDF</button></body></html>'
    if(!printHtmlDocument(html))setError('Impossible de préparer le reçu pour impression.')
  }
  async function collectPayment(e) {
    e.preventDefault();setError('');setNotice('')
    if(!paymentStudent)return
    const amount=Number(paymentForm.amount),balance=balanceForStudent(paymentStudent)
    if(!Number.isFinite(amount)||amount<=0||amount>balance){setError('Le montant doit être positif et ne pas dépasser le solde restant.');return}
    setSaving(true)
    try{
      const receiptNumber='LUMO-'+new Date().getFullYear()+'-'+Date.now().toString(36).toUpperCase()
      const {data:p,error:pe}=await supabase.from('student_payments').insert({school_id:schoolId,student_id:paymentStudent.id,receipt_number:receiptNumber,amount,currency_code:currencyCode,payment_method:paymentForm.payment_method,payment_type:'registration',description:'Règlement des frais d’inscription'}).select('id,receipt_number,amount,currency_code,payment_method,created_at').single()
      if(pe)throw pe
      setReceipt({schoolName:school.name,studentName:paymentStudent.first_name+' '+paymentStudent.last_name,studentNumber:paymentStudent.student_number,classLabel:paymentStudent.class_label||'Non renseignée',receiptNumber:p.receipt_number,documentId:p.id,amount:p.amount,fee:Number(paymentStudent.registration_fee||0),remaining:Math.max(0,balance-amount),currencyCode:p.currency_code,paymentMethod:p.payment_method,createdAt:p.created_at})
      setPaymentStudent(null);setPaymentForm({amount:'',payment_method:'cash'})
      setNotice('Versement enregistré. Le reçu est prêt à être imprimé.')
      await loadWorkspace()
    }catch(err){setError(err.message||'Impossible d’enregistrer le versement.')}
    finally{setSaving(false)}
  }
  function reprintPayment(payment) {
    const student=students.find(s=>s.id===payment.student_id)
    if(!student){setError('Le dossier de cet élève est introuvable.');return}
    const paidUntil=payments.filter(p=>p.student_id===student.id&&new Date(p.created_at)<=new Date(payment.created_at)).reduce((sum,p)=>sum+Number(p.amount||0),0)
    printReceipt({schoolName:school.name,studentName:student.first_name+' '+student.last_name,studentNumber:student.student_number,classLabel:student.class_label||'Non renseignée',receiptNumber:payment.receipt_number,documentId:payment.id,amount:payment.amount,fee:Number(student.registration_fee||0),remaining:Math.max(0,Number(student.registration_fee||0)-paidUntil),currencyCode:payment.currency_code,paymentMethod:payment.payment_method,createdAt:payment.created_at})
  }

  function exportStudentsCsv() {
    const fields=['Matricule','Prenom','Nom','Classe','Date de naissance','Statut','Frais inscription','Total encaisse','Solde restant']
    const safe=value=>{const raw=String(value??'');const protectedValue=/^[=+\-@\t\r]/.test(raw)?"'"+raw:raw;return '"'+protectedValue.replace(/"/g,'""')+'"'}
    const rows=filteredStudents.map(s=>[s.student_number,s.first_name,s.last_name,s.class_label,s.date_of_birth,s.status,s.registration_fee,paidForStudent(s.id),balanceForStudent(s)])
    const csv='\uFEFF'+[fields,...rows].map(row=>row.map(safe).join(';')).join('\r\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const link=document.createElement('a');link.href=url;link.download='registre-eleves-'+new Date().toISOString().slice(0,10)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }

  async function saveStudentAssessment(e){
    e.preventDefault();setError('')
    const score=Number(assessmentForm.score),max=Number(assessmentForm.max_score)
    if(!assessmentForm.subject.trim()||!assessmentForm.assessment_name.trim()||!Number.isFinite(score)||!Number.isFinite(max)||max<=0||score<0||score>max){setError('Vérifiez la matière, l’évaluation et la note : elle doit être comprise entre 0 et le barème.');return}
    setSaving(true)
    try{
      const {error:insertError}=await supabase.from('student_assessments').insert({school_id:schoolId,student_id:selectedStudent.id,subject:assessmentForm.subject.trim(),assessment_name:assessmentForm.assessment_name.trim(),score,max_score:max,assessment_date:assessmentForm.assessment_date,remarks:assessmentForm.remarks.trim()||null})
      if(insertError)throw insertError
      setAssessmentForm({subject:'',assessment_name:'',score:'',max_score:'20',assessment_date:new Date().toISOString().slice(0,10),remarks:''})
      const {data,error:reloadError}=await supabase.from('student_assessments').select('id,subject,assessment_name,score,max_score,assessment_date,remarks').eq('school_id',schoolId).eq('student_id',selectedStudent.id).order('assessment_date',{ascending:false})
      if(reloadError)throw reloadError
      setStudentAssessments(data||[]);setNotice('Note enregistrée dans le dossier de l’élève.')
    }catch(err){setError(err.message||'Impossible d’enregistrer la note.')}finally{setSaving(false)}
  }

  async function saveStudentAttendance(e){
    e.preventDefault();setError('');setSaving(true)
    try{
      const {error:saveError}=await supabase.from('student_attendance').upsert({school_id:schoolId,student_id:selectedStudent.id,attendance_date:attendanceForm.attendance_date,status:attendanceForm.status,reason:attendanceForm.reason.trim()||null},{onConflict:'student_id,attendance_date'})
      if(saveError)throw saveError
      const {data,error:reloadError}=await supabase.from('student_attendance').select('id,attendance_date,status,reason').eq('school_id',schoolId).eq('student_id',selectedStudent.id).order('attendance_date',{ascending:false}).limit(60)
      if(reloadError)throw reloadError
      setStudentAttendance(data||[]);setNotice('Présence mise à jour dans le dossier de l’élève.')
    }catch(err){setError(err.message||'Impossible d’enregistrer la présence.')}finally{setSaving(false)}
  }

  async function saveStudentUnit(){
    if(!selectedStudent)return
    setSaving(true);setError('');setNotice('')
    try{
      const {error:e}=await supabase.from('students').update({unit_id:studentUnitDraft||null}).eq('id',selectedStudent.id).eq('school_id',schoolId)
      if(e)throw e
      setNotice('Unité de rattachement mise à jour.')
      setSelectedStudent({...selectedStudent,unit_id:studentUnitDraft||null})
      await loadWorkspace()
    }catch(err){setError(err.message||'Impossible de modifier l’unité.')}finally{setSaving(false)}
  }

  async function uploadStudentPhoto(file){
    if(!file||!selectedStudent)return
    const imageInfo=getImageFileDetails(file)
    if(!imageInfo||file.size>5*1024*1024){setError('Choisissez une photo PNG, JPG, WebP ou HEIC de 5 Mo maximum.');return}
    setUploadingPhoto(true);setError('')
    try{
      const safeName=String(file.name||'photo').replace(/[^a-zA-Z0-9._-]/g,'-')
      const path=schoolId+'/'+selectedStudent.id+'/'+Date.now()+'-'+safeName
      const {error:uploadError}=await supabase.storage.from('student-photos').upload(path,file,{upsert:false,contentType:imageInfo.mime})
      if(uploadError)throw uploadError
      const {error:updateError}=await supabase.from('students').update({photo_path:path}).eq('id',selectedStudent.id).eq('school_id',schoolId)
      if(updateError)throw updateError
      const {data:signed,error:signedError}=await supabase.storage.from('student-photos').createSignedUrl(path,3600)
      if(signedError)throw signedError
      setSelectedStudent({...selectedStudent,photo_path:path});setStudentPhotoUrl(signed.signedUrl);setStudentPhotoUrls(rows=>({...rows,[selectedStudent.id]:signed.signedUrl}));setNotice('Photo du profil mise à jour.')
      await loadWorkspace()
    }catch(err){setError(err.message||'Impossible d’ajouter la photo.')}finally{setUploadingPhoto(false)}
  }

  async function archiveStudent(student) {
    if (!window.confirm('Archiver le dossier de '+student.first_name+' '+student.last_name+' ?')) return
    setError('');setNotice('');setSaving(true)
    try {
      const {error:updateError}=await supabase.from('students').update({status:'inactive'}).eq('id',student.id).eq('school_id',schoolId)
      if(updateError) throw updateError
      setNotice('Dossier élève archivé.'); await loadWorkspace()
    } catch(e) {setError(e.message || 'Archivage impossible.')}
    finally {setSaving(false)}
  }

  if (!isSchoolAdmin) return <div className="min-h-screen bg-slate-50 p-5"><div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"><Logo/><h1 className="mt-8 text-2xl font-black">Accès non disponible</h1><p className="mt-3 text-sm leading-6 text-slate-500">Votre compte ne dispose pas des autorisations nécessaires. Contactez l’administration de l’établissement.</p><button onClick={onSignOut} className="secondary mt-6 w-full">Se déconnecter</button></div></div>

  const menuGroups = [
    {title:'ESPACE ÉTABLISSEMENT',items:[menu.find(x=>x.id==='overview')]},
    {title:'GESTION SCOLAIRE',items:[menu.find(x=>x.id==='students'),menu.find(x=>x.id==='academics'),...(availableClasses.some(label=>label.toLowerCase().startsWith('terminal'))?[{id:'class:terminal',label:'Terminal',icon:BookOpen,classLabel:'__terminal__'}]:[]),...availableClasses.map(label=>({id:'class:'+label,label,icon:BookOpen,classLabel:label})),menu.find(x=>x.id==='units')]},{title:'PERSONNEL',items:[menu.find(x=>x.id==='staff'),menu.find(x=>x.id==='invite-students'),menu.find(x=>x.id==='invite-teachers'),menu.find(x=>x.id==='invite-staff')]},{title:school.academic_system==='anglophone'?'STUDENT LIFE':'VIE SCOLAIRE',items:[menu.find(x=>x.id==='student-council'),menu.find(x=>x.id==='school-press')]},
    {title:'FINANCES',items:[menu.find(x=>x.id==='payments'),menu.find(x=>x.id==='expenses'),menu.find(x=>x.id==='tuitions')]},
    {title:'COMMUNICATION & TEMPS SCOLAIRE',items:[menu.find(x=>x.id==='notifications'),menu.find(x=>x.id==='announcements'),menu.find(x=>x.id==='meetings'),menu.find(x=>x.id==='calendar')]},
    {title:'CONFIGURATION',items:[menu.find(x=>x.id==='settings')]}
  ]
  return <div className="lumo-workspace min-h-screen text-slate-900 md:flex" dir={language==='ar'?'rtl':'ltr'}>
    <aside className={`lumo-sidebar ${mobileNav?'fixed inset-0 z-[70] flex flex-col':'hidden'} md:relative md:flex md:flex-col p-5 text-white`}>
      <div className="flex items-center justify-between"><Logo light/><button className="md:hidden rounded-lg p-2 hover:bg-white/10" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.06] p-3">
        <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-white">{isDemoSchool?<img src="/lumo-demo-logo.svg" alt="LUMO SCHOOL" className="h-full w-full object-contain"/>:<School size={20}/>}</div>
        <div className="min-w-0"><div className="truncate text-sm font-extrabold">{school.name}</div></div>
      </div>
      <div className="mt-7 space-y-6">
        {menuGroups.map(group=><div key={group.title}>
          <div className="mb-2 px-3 text-[9px] font-black uppercase tracking-[.2em] text-slate-500">{group.title}</div>
          <nav aria-label={group.title} className="space-y-1">{group.items.filter(Boolean).map(item=><button key={item.id} type="button" onClick={()=>{if(item.classLabel){setSection('students');setSelectedClass(item.classLabel)}else if(item.id.startsWith('invite-')){setStaffMenuView(item.id);setSection('staff');setInvitationForm(v=>({...v,role:item.id==='invite-students'?'student':item.id==='invite-teachers'?'teacher':'general_secretary',student_id:'',target_name:'',target_email:''}))}else{if(item.id==='staff')setStaffMenuView('team');setSection(item.id);if(item.id==='students')setSelectedClass('all')}setMobileNav(false)}} className={`lumo-nav-item w-full min-w-0 flex-nowrap ${section===item.id||(item.classLabel&&section==='students'&&selectedClass===item.classLabel)?'lumo-nav-active':''}`}><item.icon size={17} className="shrink-0"/><span className="min-w-0 flex-1 whitespace-nowrap text-left leading-5">{item.label}</span>{section===item.id&&<span className="ml-auto h-1.5 w-1.5 rounded-full bg-current"/>}</button>)}</nav>
        </div>)}
      </div>
      <div className="mt-auto pt-7">
        <div className="rounded-xl px-3 py-2 text-[11px] text-slate-400 truncate">{userEmail}</div>
        <button onClick={onSignOut} className="mt-3 flex w-full items-center gap-2 rounded-xl px-3 py-3 text-xs font-semibold text-slate-300 hover:bg-white/10"><LogOut size={16}/> Déconnexion</button>
      </div>
    </aside>
    <main className="min-w-0 flex-1">
      <header className="lumo-topbar sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3.5 md:px-8">
        <div className="flex min-w-0 items-center gap-2"><button type="button" onClick={goBackSection} className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 active:scale-95" aria-label="Retour"><ArrowLeft size={16}/><span>Retour</span></button><button className="md:hidden rounded-xl border border-slate-200 bg-white p-2" onClick={()=>setMobileNav(true)}><Menu size={19}/></button><div className="min-w-0"><div className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400">LUMO SCHOOL <span className="px-1">/</span> {school.name}</div><h1 className="truncate text-lg font-black tracking-tight text-[#10213d]">{heading}</h1></div></div>
        <div className="flex shrink-0 items-center gap-2"><SchoolNotificationCenter schoolId={school.id} userEmail={userEmail} role={workspace.role}/><select aria-label="Langue" value={language} onChange={e=>onLanguageChange(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"><option value="fr">FR</option><option value="en">EN</option><option value="ar">AR</option><option value="es">ES</option><option value="pt">PT</option></select><span className="hidden rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700 sm:inline-flex">● Licence active</span><button onClick={loadWorkspace} className="icon-btn" title="Actualiser"><RefreshCw size={16}/></button><div className="hidden h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-violet-100 to-cyan-100 text-xs font-black text-[#233b5b] sm:grid">{userEmail.slice(0,1).toUpperCase()}</div></div>
      </header>
    
      <div className="mx-auto max-w-[1500px] p-4 md:p-7">
        <Alerts error={error} notice={notice}/>
        {loading&&<div className="mb-4 flex items-center gap-2 text-xs text-slate-500"><RefreshCw size={14} className="animate-spin"/> Chargement des données de l’établissement…</div>}
        {section==='notifications'&&<SchoolNotificationCenter schoolId={school.id} userEmail={userEmail} role={workspace.role} fullPage/>}
        {(section==='student-council'||section==='school-press')&&<StudentOrganizationsHub school={school} language={language}/>}
        {section==='overview'&&<>
          <section className="lumo-dashboard-hero mb-6 overflow-hidden rounded-[26px] p-5 text-white md:p-7">
            <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end"><div><div className="inline-flex items-center gap-2 rounded-full border border-violet-300/25 bg-violet-300/10 px-3 py-1.5 text-[9px] font-black uppercase tracking-[.2em] text-violet-200">● Analytics overview</div><h2 className="mt-4 text-2xl font-black tracking-tight md:text-3xl">Analytics Dashboard</h2><p className="mt-2 max-w-xl text-sm text-slate-300">Vue d’ensemble de votre établissement, des inscriptions et de la santé financière.</p></div><div className="rounded-2xl border border-white/10 bg-white/[.07] px-4 py-3 backdrop-blur"><div className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Établissement actif</div><div className="mt-1 font-extrabold">{school.name}</div><div className="mt-1 text-[10px] text-slate-400">Devise principale · {currencyCode}</div></div></div>
          </section>
          <div className="lumo-dashboard-metrics grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            <div className="lumo-stat lumo-stat-violet"><div className="flex items-center justify-between"><span>Total Students</span><span className="lumo-stat-icon violet"><Users size={19}/></span></div><strong>{students.length.toLocaleString('fr-FR')}</strong><small>{activeStudents} élèves actifs · {archivedStudents} archivés</small></div>
            <div className="lumo-stat lumo-stat-green"><div className="flex items-center justify-between"><span>Daily Attendance</span><span className="lumo-stat-icon mint"><CalendarCheck size={19}/></span></div><strong>{todayAttendance.length?attendanceRate+' %':'—'}</strong><small>{todayAttendance.length?presentToday+' présents sur '+todayAttendance.length+' pointages':'Aucun pointage aujourd’hui'}</small></div>
            <div className="lumo-stat lumo-stat-red"><div className="flex items-center justify-between"><span>Outstanding Fees</span><span className="lumo-stat-icon rose"><Wallet size={19}/></span></div><strong className="!text-[25px]">{formatMoney(totalOutstanding)}</strong><small>{studentsWithBalance} dossiers avec un solde</small></div>
            <div className="lumo-stat lumo-stat-orange"><div className="flex items-center justify-between"><span>Late / Absences Today</span><span className="lumo-stat-icon gold"><Clock3 size={19}/></span></div><strong>{absentToday+lateToday}</strong><small>{absentToday} absences · {lateToday} retards</small></div>
          </div>
          <div className="lumo-dashboard-primary-grid mt-5 grid gap-5 2xl:grid-cols-[1.35fr_.85fr]">
            <section className="lumo-panel">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[10px] font-black uppercase tracking-[.17em] text-violet-600">Performance financière</div><h3 className="mt-1 text-lg font-black text-[#15243b]">Revenue summary</h3><p className="mt-1 text-xs text-slate-400">Encaissements enregistrés dans votre établissement</p></div><span className="rounded-full bg-violet-50 px-3 py-1.5 text-[10px] font-bold text-violet-700">Données réelles</span></div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2"><div><div className="text-xs text-slate-500">Total revenue</div><div className="mt-2 text-3xl font-black tracking-tight text-[#17243b]">{formatMoney(totalCollected)}</div><div className="mt-2 text-[11px] text-slate-400">Montant cumulé encaissé</div></div><div className="rounded-2xl bg-slate-50 p-4"><div className="text-xs text-slate-500">Outstanding balance</div><div className="mt-1 text-xl font-black text-rose-600">{formatMoney(totalOutstanding)}</div><div className="mt-2 text-[10px] text-slate-400">Sur {formatMoney(expectedFees)} de frais configurés</div></div></div>
              <div className="mt-6"><div className="flex justify-between text-xs"><span className="font-bold text-slate-600">Collection progress</span><strong className="text-violet-700">{collectionRate}%</strong></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-400" style={{width:collectionRate+'%'}}/></div><div className="mt-2 flex justify-between text-[10px] text-slate-400"><span>Encaissé : {formatMoney(totalCollected)}</span><span>Attendu : {formatMoney(expectedFees)}</span></div></div>
            </section>
            <section className="lumo-panel"><div className="flex items-center justify-between"><div><div className="text-[10px] font-black uppercase tracking-[.17em] text-cyan-700">Student overview</div><h3 className="mt-1 text-lg font-black">Progress</h3></div><span className="rounded-xl bg-cyan-50 p-2 text-cyan-700"><TrendingUp size={19}/></span></div>
              <div className="mt-5 flex items-center gap-5"><div className="lumo-donut" style={{'--progress':activeRate+'%'}}><div><strong>{activeRate}%</strong><small>Active</small></div></div><div className="min-w-0 flex-1 space-y-3"><div><div className="flex justify-between text-xs"><span className="text-slate-500">Active students</span><strong>{activeStudents}</strong></div><div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{width:activeRate+'%'}}/></div></div><div><div className="flex justify-between text-xs"><span className="text-slate-500">Archived</span><strong>{archivedStudents}</strong></div><div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-400" style={{width:(students.length?100-activeRate:0)+'%'}}/></div></div></div></div>
              <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-violet-50 p-3"><div className="text-[10px] text-violet-600">Customers / Students</div><strong className="mt-1 block text-xl font-black text-violet-800">{students.length}</strong></div><div className="rounded-xl bg-cyan-50 p-3"><div className="text-[10px] text-cyan-700">Revenue / student</div><strong className="mt-1 block text-lg font-black text-cyan-900">{formatMoney(averageRevenue)}</strong></div></div>
            </section>
          </div>
          <div className="lumo-dashboard-secondary-grid mt-5 grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
            <section className="lumo-panel"><div className="flex items-center justify-between"><div><h3 className="font-black text-[#17243b]">Activity logs</h3><p className="mt-1 text-xs text-slate-400">Encaissements des sept derniers jours</p></div><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">7 jours</span></div><div className="mt-6 flex h-36 items-end justify-between gap-2">{lastSevenDays.map(d=><div key={d.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><div className="flex h-full w-full items-end justify-center"><div title={formatMoney(d.amount)+' · '+d.count+' paiement(s)'} className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-violet-700 to-fuchsia-400 transition-all" style={{height:Math.max(4,d.amount/maxDailyAmount*100)+'%'}}/></div><span className="text-[9px] font-semibold capitalize text-slate-400">{d.label}</span></div>)}</div><div className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-[10px] text-slate-400"><span>{payments.length} paiements chargés</span><span>{formatMoney(totalCollected)} encaissés</span></div></section>
            <section className="lumo-panel"><div><h3 className="font-black text-[#17243b]">Student performance metrics</h3><p className="mt-1 text-xs text-slate-400">Moyenne des évaluations par matière</p></div>{subjectMetrics.length?<div className="mt-5 space-y-4">{subjectMetrics.map(m=><div key={m.subject}><div className="mb-1.5 flex justify-between gap-3 text-xs"><span className="truncate font-semibold text-slate-600">{m.subject}</span><strong className="text-slate-800">{m.rate}%</strong></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400" style={{width:m.rate+'%'}}/></div></div>)}</div>:<div className="mt-5 rounded-xl bg-slate-50 p-5 text-center text-xs text-slate-500">Les performances apparaîtront ici dès que des notes seront saisies dans les dossiers élèves.</div>}</section>
          </div>
          <div className="lumo-dashboard-activity-grid mt-5 grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
            <section className="lumo-panel"><div className="mb-4 flex items-center justify-between"><div><h3 className="font-black text-[#17243b]">Recent transactions</h3><p className="mt-1 text-xs text-slate-400">Derniers paiements reçus</p></div><button onClick={()=>setSection('payments')} className="text-xs font-bold text-violet-700">Voir tout →</button></div>{payments.slice(0,5).length?<div className="divide-y divide-slate-100">{payments.slice(0,5).map(p=>{const student=students.find(x=>x.id===p.student_id);return <div key={p.id} className="flex items-center gap-3 py-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><Wallet size={17}/></div><div className="min-w-0 flex-1"><div className="truncate text-sm font-bold text-slate-800">{student?student.first_name+' '+student.last_name:'Paiement scolaire'}</div><div className="text-[10px] text-slate-400">{p.receipt_number} · {date(p.created_at)}</div></div><strong className="shrink-0 text-sm text-emerald-700">+{formatMoney(p.amount)}</strong></div>})}</div>:<Empty>Aucun encaissement enregistré pour le moment.</Empty>}</section>
            <section className="lumo-panel"><div><h3 className="font-black text-[#17243b]">Priority tasks</h3><p className="mt-1 text-xs text-slate-400">Points nécessitant votre attention</p></div><div className="mt-4 space-y-2">
              <button onClick={()=>setSection('students')} className="lumo-action"><span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-50 text-rose-600"><Wallet size={16}/></span><span><strong>Soldes à recouvrer</strong><small>{studentsWithBalance} dossiers avec un reste à payer</small></span><strong className="text-rose-600">{studentsWithBalance}</strong></button>
              <button onClick={()=>setSection('tuitions')} className="lumo-action"><span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600"><School size={16}/></span><span><strong>Tarifs de classe</strong><small>{classTuitions.length} tarifs configurés</small></span><strong>{classTuitions.length}</strong></button>
              <button onClick={()=>setSection('students')} className="lumo-action"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600"><Camera size={16}/></span><span><strong>Profils incomplets</strong><small>{students.filter(s=>!s.photo_path||!s.guardian_phone).length} dossiers sans photo ou téléphone parent</small></span><strong>{students.filter(s=>!s.photo_path||!s.guardian_phone).length}</strong></button>
              <button onClick={()=>setSection('units')} className="lumo-action"><span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-50 text-cyan-700"><GraduationCap size={16}/></span><span><strong>Unités scolaires</strong><small>Structure pédagogique de l’école</small></span><strong>{units.length}</strong></button>
            </div></section>
          </div>
        </>}
        {section==='students'&&<>
          <section className="lumo-students-hero mb-5 overflow-hidden rounded-[24px] p-5 text-white md:p-6"><div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end"><div><div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-bold"><Users size={13}/> STUDENT MANAGEMENT</div><h2 className="mt-3 text-2xl font-black">Students</h2><p className="mt-2 max-w-xl text-sm text-emerald-50/80">Un dossier complet pour chaque élève : identité, parcours académique, comportement, présence et situation financière.</p></div><div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2"><strong className="block text-xl">{students.length}</strong><span className="text-[9px] text-emerald-50/75">Dossiers</span></div><div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2"><strong className="block text-xl">{activeStudents}</strong><span className="text-[9px] text-emerald-50/75">Actifs</span></div><div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2"><strong className="block text-xl">{allAssessments.length}</strong><span className="text-[9px] text-emerald-50/75">Évaluations</span></div><div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2"><strong className="block text-xl">{allAttendance.length}</strong><span className="text-[9px] text-emerald-50/75">Pointages</span></div></div></div><div className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4"><div className="flex items-center gap-2 text-[11px] text-emerald-50"><CheckCircle2 size={15}/> Personal info & detailed profiles</div><div className="flex items-center gap-2 text-[11px] text-emerald-50"><CheckCircle2 size={15}/> Academic records & grades</div><div className="flex items-center gap-2 text-[11px] text-emerald-50"><CheckCircle2 size={15}/> Behavioral & health notes</div><div className="flex items-center gap-2 text-[11px] text-emerald-50"><CheckCircle2 size={15}/> Attendance & finance</div></div></section>
          <section className="panel"><div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-extrabold">{selectedClass==='all'?'Registre des élèves':'Élèves · '+selectedClass}</h3><p className="mt-1 text-xs text-slate-500">{students.length} dossier(s) · {activeStudents} actif(s) · {archivedStudents} archivé(s)</p></div><div className="flex flex-wrap gap-2"><button onClick={exportStudentsCsv} className="secondary"><Download size={16}/> Exporter CSV</button><button onClick={()=>setShowStudentForm(true)} className="primary"><Plus size={17}/> Inscrire un élève</button></div></div><div className="mb-4 flex flex-wrap gap-2"><button type="button" onClick={()=>setSelectedClass('all')} className={'rounded-full px-3 py-2 text-xs font-bold '+(selectedClass==='all'?'bg-violet-700 text-white':'bg-slate-100 text-slate-600')}>Toutes les classes · {students.length}</button>{availableClasses.some(label=>label.toLowerCase().startsWith('terminal'))&&<button type="button" onClick={()=>setSelectedClass('__terminal__')} className={'rounded-full px-3 py-2 text-xs font-bold '+(selectedClass==='__terminal__'?'bg-violet-700 text-white':'bg-slate-100 text-slate-600')}>Terminal · {students.filter(s=>String(s.class_label||'').toLowerCase().startsWith('terminal')).length}</button>}{availableClasses.map(label=><button key={label} type="button" onClick={()=>setSelectedClass(label)} className={'rounded-full px-3 py-2 text-xs font-bold '+(selectedClass===label?'bg-violet-700 text-white':'bg-slate-100 text-slate-600')}>{label} · {students.filter(s=>s.class_label===label).length}</button>)}</div><div className="relative mb-4 max-w-md"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input className="field pl-9" placeholder="Rechercher par nom ou matricule…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
          {filteredStudents.length?<div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl"><table className="w-max min-w-[900px] table-auto text-left text-sm"><thead><tr className="border-b text-[11px] uppercase tracking-wide text-slate-400"><th className="w-[230px] min-w-[230px] px-3 py-3">Élève</th><th className="w-[150px] min-w-[150px] whitespace-nowrap px-3 py-3">Matricule</th><th className="w-[130px] min-w-[130px] whitespace-nowrap px-3 py-3">Classe</th><th className="w-[140px] min-w-[140px] whitespace-nowrap px-3 py-3">Solde</th><th className="w-[110px] min-w-[110px] whitespace-nowrap px-3 py-3">Statut</th><th className="w-[170px] min-w-[170px] whitespace-nowrap px-3 py-3">Action</th></tr></thead><tbody>{filteredStudents.map(s=><tr key={s.id} className="border-b border-slate-100"><td className="min-w-[230px] px-3 py-3"><button onClick={()=>setSelectedStudent(s)} className="flex min-w-[200px] items-center gap-3 whitespace-nowrap text-left font-bold text-slate-900 underline-offset-4 hover:text-cyan-800 hover:underline"><span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-cyan-50 text-xs font-black text-cyan-800">{studentPhotoUrls[s.id]||isDemoSchool?<img src={studentPhotoUrls[s.id]||getDemoAvatarUrl(s)} alt={s.first_name+" "+s.last_name} className="h-full w-full object-cover"/>:<span>{s.first_name?.[0]}{s.last_name?.[0]}</span>}</span><span>{s.first_name} {s.last_name}<span className="ml-1 block text-[10px] font-semibold text-cyan-700">Ouvrir le profil</span></span></button></td><td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500">{s.student_number}</td><td className="whitespace-nowrap px-3 py-3">{s.class_label||'—'}</td><td className="whitespace-nowrap px-3 py-3 text-xs font-semibold">{formatMoney(balanceForStudent(s))}</td><td className="whitespace-nowrap px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${s.status==='active'?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500'}`}>{s.status==='active'?'Actif':'Archivé'}</span></td><td className="whitespace-nowrap px-3 py-3"><div className="flex min-w-max items-center gap-2">{s.status==='active'&&balanceForStudent(s)>0&&<button disabled={saving} onClick={()=>{setPaymentStudent(s);setPaymentForm({amount:String(balanceForStudent(s)),payment_method:'cash'});setError('')}} className="whitespace-nowrap rounded-lg bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-800">Encaisser</button>}{s.status==='active'&&<button disabled={saving} onClick={()=>archiveStudent(s)} className="whitespace-nowrap rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50">Archiver</button>}</div></td></tr>)}</tbody></table></div>:<Empty>{search?'Aucun résultat pour cette recherche.':'Aucun élève enregistré. Utilisez « Nouvel élève » pour commencer.'}</Empty>}
        </section></>}
        {section==='staff'&&<section className="space-y-5">
          <div className="mb-4 flex flex-wrap gap-2"><button type="button" onClick={()=>{setStaffMenuView('invite-students');setInvitationForm(v=>({...v,role:'student',student_id:''}))}} className={'rounded-xl px-3 py-2 text-xs font-bold '+(invitationForm.role==='student'?'bg-violet-700 text-white':'border bg-white text-slate-600')}>Inviter des élèves</button><button type="button" onClick={()=>{setStaffMenuView('invite-teachers');setInvitationForm(v=>({...v,role:'teacher'}))}} className={'rounded-xl px-3 py-2 text-xs font-bold '+(invitationForm.role==='teacher'?'bg-violet-700 text-white':'border bg-white text-slate-600')}>Inviter des enseignants</button><button type="button" onClick={()=>{setStaffMenuView('invite-staff');setInvitationForm(v=>({...v,role:'general_secretary'}))}} className={'rounded-xl px-3 py-2 text-xs font-bold '+(!['student','teacher'].includes(invitationForm.role)?'bg-violet-700 text-white':'border bg-white text-slate-600')}>Inviter le personnel</button></div><div className="lumo-panel"><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-violet-50 text-violet-700"><KeyRound size={20}/></div><div><h3 className="font-black text-[#17243b]">Inviter un membre de l’établissement</h3><p className="mt-1 text-xs text-slate-500">Le membre crée son compte avec le code personnel et rejoint automatiquement votre école avec son rôle.</p></div></div>
            <div className="mt-5"><label className="mb-2 block text-xs font-bold text-slate-600">Recherche rapide dans les dossiers (nom, matricule, classe, e-mail)</label><div className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input className="field pl-9" value={inviteSearch} onChange={e=>setInviteSearch(e.target.value)} placeholder="Saisir un nom, matricule ou classe…"/></div><p className="mt-1 text-[11px] text-slate-400">La liste des élèves et des enseignants ci-dessous sera filtrée selon votre recherche.</p></div>
            <form onSubmit={createSchoolInvitation} className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Field label="Rôle attribué"><select className="field" value={invitationForm.role} onChange={e=>setInvitationForm({...invitationForm,role:e.target.value,target_name:'',target_email:'',unit_id:'',class_label:'',subject_label:'',student_id:''})}><option value="teacher">Enseignant</option><option value="chef_de_classe">Chef de classe</option><option value="director">Directeur d’unité</option><option value="deputy_director">Directeur adjoint</option><option value="general_secretary">Secrétaire général</option><option value="accountant">Comptable</option><option value="student">Élève</option><option value="parent">Parent / tuteur</option></select></Field>
              {(invitationForm.role==='director'||invitationForm.role==='deputy_director')&&<Field label="Unité à superviser"><select required className="field" value={invitationForm.unit_id} onChange={e=>setInvitationForm({...invitationForm,unit_id:e.target.value})}><option value="">Choisir une unité</option>{units.filter(u=>u.is_active).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}}</select></Field>}
              {(invitationForm.role==='student'||invitationForm.role==='parent')&&<><Field label="Classe des élèves à inviter"><select className="field" value={inviteClassFilter} onChange={e=>{setInviteClassFilter(e.target.value);setInvitationForm(v=>({...v,student_id:''}))}}><option value="">Toutes les classes</option>{availableClasses.map(c=><option key={c} value={c}>{c}</option>)}</select></Field><Field label="Dossier élève à rattacher"><select required className="field" value={invitationForm.student_id} onChange={e=>setInvitationForm({...invitationForm,student_id:e.target.value})}><option value="">Sélectionner un élève ({filteredInviteStudents.length})</option>{filteredInviteStudents.map(st=><option key={st.id} value={st.id}>{st.first_name} {st.last_name} · {st.student_number} · {st.class_label||'Sans classe'}</option>)}</select></Field></>}{invitationForm.role==='chef_de_classe'&&<Field label="Classe du chef de classe"><input required list="lumo-class-options" className="field" value={invitationForm.class_label} onChange={e=>setInvitationForm({...invitationForm,class_label:e.target.value})} placeholder="Ex. Terminale A"/></Field>}{invitationForm.role==='teacher'&&<><Field label="Nom complet de l’enseignant"><input required className="field" value={invitationForm.target_name} onChange={e=>setInvitationForm({...invitationForm,target_name:e.target.value})} placeholder="Ex. Ibrahima Diallo"/></Field><Field label="E-mail professionnel"><input required type="email" className="field" value={invitationForm.target_email} onChange={e=>setInvitationForm({...invitationForm,target_email:e.target.value})} placeholder="enseignant@ecole.com"/></Field><Field label="Classe attribuée"><input required list="lumo-class-options" className="field" value={invitationForm.class_label} onChange={e=>setInvitationForm({...invitationForm,class_label:e.target.value})} placeholder="Ex. Terminale A"/></Field><Field label="Matière enseignée"><input required className="field" value={invitationForm.subject_label} onChange={e=>setInvitationForm({...invitationForm,subject_label:e.target.value})} placeholder="Ex. Mathématiques"/></Field></>}
              <Field label="Validité du code"><select className="field" value={invitationForm.expires_days} onChange={e=>setInvitationForm({...invitationForm,expires_days:e.target.value})}><option value="1">24 heures</option><option value="7">7 jours</option><option value="14">14 jours</option><option value="30">30 jours</option></select></Field>
              <div className="flex items-end"><button disabled={saving} className="primary w-full"><KeyRound size={16}/>{saving?'Génération…':'Générer le code d’accès'}</button></div>
            </form>
            <datalist id="lumo-class-options">{availableClasses.map(c=><option key={c} value={c}/>)}</datalist>
            {generatedInvitation?.code&&<div className="mt-5 rounded-2xl border border-violet-200 bg-violet-50 p-4"><div className="text-[10px] font-black uppercase tracking-wider text-violet-700">Code personnel · à transmettre une seule fois</div><div className="mt-2 flex flex-wrap items-center gap-3"><code className="text-xl font-black tracking-[.16em] text-slate-900">{generatedInvitation.code}</code><button type="button" onClick={copyInvitationCode} className="secondary"><Copy size={15}/> Copier</button></div><p className="mt-2 text-xs text-slate-500">Rôle : {generatedInvitation.role==='teacher'?'Enseignant : '+(generatedInvitation.target_name||'')+' · '+(generatedInvitation.target_email||'')+' · Matricule : '+(generatedInvitation.employee_number||'')+' · ':invitationForm.role==='student'||invitationForm.role==='parent'?'Dossier : '+(students.find(st=>st.id===invitationForm.student_id)?.first_name||'')+' '+(students.find(st=>st.id===invitationForm.student_id)?.last_name||'')+' · ':''}{generatedInvitation.role} · Expire le {date(generatedInvitation.expires_at)}. Le code complet ne sera plus affiché après avoir quitté cette page.</p></div>}
          </div>
          <div className="lumo-panel"><div className="flex items-center justify-between"><div><h3 className="font-black text-[#17243b]">Codes d’accès émis</h3><p className="mt-1 text-xs text-slate-500">Suivi des invitations de votre école.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{invitations.length}</span></div>
            {invitations.length?<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase tracking-wider text-slate-400"><th className="px-3 py-3">Rôle</th><th className="px-3 py-3">Affectation</th><th className="px-3 py-3">Émis le</th><th className="px-3 py-3">Expiration</th><th className="px-3 py-3">État</th><th className="px-3 py-3">Action</th></tr></thead><tbody>{invitations.map(inv=><tr key={inv.id} className="border-b border-slate-100"><td className="px-3 py-3 font-bold">{({teacher:'Enseignant',director:'Directeur',deputy_director:'Directeur adjoint',general_secretary:'Secrétaire général',accountant:'Comptable',student:'Élève',parent:'Parent / tuteur'})[inv.role]||inv.role}</td><td className="px-3 py-3 text-xs text-slate-500">{[(inv.school_staff?.full_name||''),(inv.school_staff?.email||''),(inv.school_staff?.employee_number||''),inv.class_label,inv.subject_label,units.find(u=>u.id===inv.unit_id)?.name,students.find(st=>st.id===inv.student_id)?(students.find(st=>st.id===inv.student_id).first_name+' '+students.find(st=>st.id===inv.student_id).last_name):''].filter(Boolean).join(' · ')||'Établissement'}</td><td className="px-3 py-3 text-xs text-slate-500">{date(inv.created_at)}</td><td className="px-3 py-3 text-xs text-slate-500">{date(inv.expires_at)}</td><td className="px-3 py-3"><span className={'rounded-full px-2.5 py-1 text-[10px] font-bold '+(inv.is_active&&new Date(inv.expires_at)>new Date()?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500')}>{inv.is_active&&new Date(inv.expires_at)>new Date()?'Disponible':'Utilisé / expiré'}</span></td><td className="px-3 py-3">{inv.is_active&&<button disabled={saving} onClick={()=>revokeInvitation(inv)} className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-[10px] font-bold text-rose-700">Révoquer</button>}</td></tr>)}</tbody></table></div>:<Empty>Aucun code d’accès émis pour le moment.</Empty>}
          </div>
          <div className="lumo-panel"><div className="flex items-center justify-between gap-3"><div><h3 className="font-black text-[#17243b]">Registre du personnel</h3><p className="mt-1 text-xs text-slate-500">Enseignants préenregistrés et comptes associés.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{staffList.length}</span></div>
            {filteredStaffList.length?<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase tracking-wider text-slate-400"><th className="px-3 py-3">Enseignant</th><th className="px-3 py-3">Matricule</th><th className="px-3 py-3">Affectation</th><th className="px-3 py-3">Compte</th></tr></thead><tbody>{filteredStaffList.map(st=><tr key={st.id} className="border-b border-slate-100"><td className="px-3 py-3"><div className="font-bold">{st.full_name}</div><div className="text-xs text-slate-500">{st.email}</div></td><td className="px-3 py-3 text-xs font-semibold">{st.employee_number}</td><td className="px-3 py-3 text-xs text-slate-500">{[st.subject_label,st.class_label].filter(Boolean).join(' · ')||'—'}</td><td className="px-3 py-3"><span className={'rounded-full px-2.5 py-1 text-[10px] font-bold '+(st.status==='active'?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-700')}>{st.status==='active'?'Compte activé':'Invitation en attente'}</span></td></tr>)}</tbody></table></div>:<Empty>Aucun enseignant préenregistré. Créez sa fiche dans le formulaire ci-dessus.</Empty>}
          </div>
        </section>}
        {section==='payments'&&<section className="panel"><div className="mb-5 flex items-center justify-between"><div><h3 className="font-extrabold">Journal des encaissements</h3><p className="mt-1 text-xs text-slate-500">Historique des versements d’inscription.</p></div><strong className="text-emerald-700">{formatMoney(totalCollected)}</strong></div>{payments.length?<div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b text-[11px] uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Référence</th><th className="px-3 py-3">Élève</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Mode</th><th className="px-3 py-3">Montant</th><th className="px-3 py-3">Reçu</th></tr></thead><tbody>{payments.map(p=>{const s=students.find(x=>x.id===p.student_id);return <tr key={p.id} className="border-b border-slate-100"><td className="px-3 py-4 text-xs font-bold text-cyan-800">{p.receipt_number}</td><td className="px-3 py-4">{s?s.first_name+' '+s.last_name:'Élève'}</td><td className="px-3 py-4 text-xs text-slate-500">{date(p.created_at)}</td><td className="px-3 py-4 text-xs">{p.payment_method}</td><td className="px-3 py-4 font-bold">{formatMoney(p.amount)}</td><td className="px-3 py-4"><button onClick={()=>reprintPayment(p)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-cyan-800"><Printer size={14}/> Réimprimer</button></td></tr>})}</tbody></table></div>:<Empty>Aucun paiement enregistré.</Empty>}</section>}
        {section==='tuitions'&&<section className="space-y-5"><div className="panel"><div><h3 className="font-extrabold">Barème des frais par classe</h3><p className="mt-1 text-sm text-slate-500">Définissez le montant total à payer pour chaque classe et année scolaire. Le tarif sera repris automatiquement lors de l’inscription.</p></div><form onSubmit={saveClassTuition} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Field label="Nom de la classe"><input required className="field" value={tuitionForm.class_label} onChange={e=>setTuitionForm({...tuitionForm,class_label:e.target.value})} placeholder="Ex. 7e année A"/></Field><Field label={`Montant total (${currencyCode})`}><input required min="1" step="any" type="number" className="field" value={tuitionForm.amount} onChange={e=>setTuitionForm({...tuitionForm,amount:e.target.value})} placeholder="Montant annuel"/></Field><Field label="Année scolaire"><input required className="field" value={tuitionForm.academic_year} onChange={e=>setTuitionForm({...tuitionForm,academic_year:e.target.value})} placeholder="2026-2027"/></Field><div className="flex items-end"><button disabled={saving} className="primary w-full"><Plus size={16}/> Enregistrer le tarif</button></div></form></div><div className="panel"><div className="mb-4 flex items-center justify-between"><h3 className="font-extrabold">Tarifs configurés</h3><span className="text-xs text-slate-400">{classTuitions.length} classe(s)</span></div>{classTuitions.length?<div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Classe</th><th className="px-3 py-3">Année scolaire</th><th className="px-3 py-3">Montant total</th><th className="px-3 py-3">Action</th></tr></thead><tbody>{classTuitions.map(t=><tr key={t.id} className="border-b border-slate-100"><td className="px-3 py-3 font-semibold">{t.class_label}</td><td className="px-3 py-3">{t.academic_year}</td><td className="px-3 py-3 font-bold">{formatMoney(t.amount)}</td><td className="px-3 py-3"><button disabled={saving} onClick={()=>deleteClassTuition(t)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700">Supprimer</button></td></tr>)}</tbody></table></div>:<Empty>Aucun tarif configuré. Ajoutez les frais de chaque classe ci-dessus.</Empty>}</div></section>}
        {section==='academics'&&(()=>{
          const defaultPeriod=academicPeriods.find(x=>x.is_current&&x.period_type==='term')||academicPeriods.find(p=>p.period_type==='term')||academicPeriods.find(p=>p.period_type==='academic_year')
          const period=selectedAcademicPeriodId==='all'?null:(academicPeriods.find(p=>p.id===selectedAcademicPeriodId)||defaultPeriod)
          const threshold=Math.max(0,Math.min(20,Number(passThreshold)||0))
          const scopedStudents=students.filter(s=>s.status==='active')
          const periodGrades=allAssessments.filter(g=>!period||(g.assessment_date>=period.starts_on&&g.assessment_date<=period.ends_on))
          const summaryFor=student=>{
            const rows=periodGrades.filter(g=>g.student_id===student.id)
            const bySubject=Object.values(rows.reduce((acc,g)=>{const key=g.subject||'Autre';if(!acc[key])acc[key]={subject:key,score:0,max:0,count:0};acc[key].score+=Number(g.score)||0;acc[key].max+=Number(g.max_score)||0;acc[key].count++;return acc},{}))
            bySubject.forEach(x=>{x.coefficient=Number(subjectCoefficients.find(c=>c.class_label===student.class_label&&c.subject_label===x.subject)?.coefficient||1);x.average=x.max?Math.round(x.score/x.max*2000)/100:0})
            const coefficientTotal=bySubject.reduce((n,x)=>n+x.coefficient,0)
            const average=coefficientTotal?Math.round(bySubject.reduce((n,x)=>n+x.average*x.coefficient,0)/coefficientTotal*100)/100:0
            return {rows,bySubject,average}
          }
          const classRank=(student)=>{
            const current=summaryFor(student).average
            const better=scopedStudents.filter(s=>s.class_label===student.class_label&&s.id!==student.id).filter(s=>summaryFor(s).rows.length>0&&summaryFor(s).average>current)
            return better.length+1
          }
          const printDocument=async(student,kind)=>{
            const summary=summaryFor(student)
            if(!summary.rows.length){setError('No assessment records are available for this student in the selected period.');return}
            if(kind==='grade_sheet'){
              const safe=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
              const types={monthly_quiz:'Monthly Quiz',term_test:'Term Test',term_exam:'Term Examination',legacy:'Other Assessment'}
              const rows=summary.rows.map(g=>'<tr><td>'+safe(g.subject)+'</td><td>'+safe(types[g.assessment_type]||g.assessment_type||'Assessment')+'</td><td>'+safe(g.assessment_name)+'</td><td>'+safe(g.assessment_date)+'</td><td>'+Number(g.score||0)+' / '+Number(g.max_score||0)+'</td></tr>').join('')
              const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>Grade Sheet</title><style>body{font-family:Arial;margin:28px;color:#17243b}.head{background:#101c35;color:white;padding:22px}table{width:100%;border-collapse:collapse;margin-top:22px}td,th{padding:10px;border-bottom:1px solid #ddd;text-align:left;font-size:12px}th{background:#eef3f8}.meta{margin:18px 0;line-height:2}.average{margin-top:20px;padding:16px;background:#e9faff;font-size:20px;font-weight:bold}@media print{@page{size:A4 landscape;margin:12mm}}</style><body><div class="head"><small>LUMO SCHOOL · ACADEMIC RECORD</small><h1>GRADE SHEET</h1><div>'+safe(school.name)+'</div></div><div class="meta"><b>Student:</b> '+safe(student.first_name+' '+student.last_name)+'<br><b>Student ID:</b> '+safe(student.student_number||'—')+'<br><b>Grade / Class:</b> '+safe(student.class_label||'—')+'<br><b>Academic period:</b> '+safe(period?.name||'All recorded assessments')+'</div><table><thead><tr><th>Subject</th><th>Assessment type</th><th>Assessment</th><th>Date</th><th>Score</th></tr></thead><tbody>'+rows+'</tbody></table><div class="average">Overall average: '+summary.average.toFixed(2)+'/20</div><p>Generated by LUMO SCHOOL · '+safe(new Date().toLocaleDateString('en-GB'))+'</p></body></html>'
              const filename='Grade-Sheet-'+String(student.student_number||student.last_name||'student').replace(/[^a-z0-9_-]/gi,'-')+'-'+new Date().toISOString().slice(0,10)
              downloadHtmlDocument(html,filename)
              if(!printHtmlDocument(html))setError('Unable to open the PDF print view.')
              else setNotice('Grade Sheet downloaded. In the print window, choose Save as PDF to keep a PDF copy.')
              return
            }
            if(kind==='certificate'&&summary.average<threshold){setError('Ce certificat de réussite ne peut pas être généré : la moyenne est inférieure au seuil configuré.');return}
            if(!summary.rows.length){setError('Aucune note n’est disponible pour cette période.');return}
            const ref='LUMO-'+(kind==='certificate'?'CERT':'BUL')+'-'+new Date().getFullYear()+'-'+student.id.slice(0,6).toUpperCase()+'-'+Date.now().toString(36).toUpperCase()
            try{
              const user=(await supabase.auth.getUser()).data.user
              const {data,error:saveError}=await supabase.from('school_academic_documents').insert({school_id:schoolId,student_id:student.id,academic_period_id:period?.id||null,document_type:kind==='certificate'?'success_certificate':'report_card',serial_number:ref,average:summary.average,status:'published',issued_by:user?.id||null,payload:{student_name:student.first_name+' '+student.last_name,student_number:student.student_number,class_label:student.class_label,period_name:period?.name||'Toutes les périodes',subjects:summary.bySubject}}).select('id,student_id,document_type,serial_number,verification_token,average,status,issued_at,academic_period_id').single()
              if(saveError)throw saveError
              setAcademicDocuments(rows=>[data,...rows])
              const safe=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
              const subjectRows=summary.bySubject.map(x=>'<tr><td>'+safe(x.subject)+'</td><td>'+x.count+'</td><td>'+x.score+'</td><td>'+x.max+'</td><td>'+x.coefficient+'</td><td>'+x.average+'/20</td></tr>').join('')
              const documentTitle=kind==='certificate'?'CERTIFICATE OF ACHIEVEMENT':(school.academic_system==='anglophone'?'REPORT CARD':'BULLETIN SCOLAIRE')
              const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>'+documentTitle+'</title><style>body{font-family:Arial,sans-serif;color:#17243b;margin:28px}.head{border-bottom:4px solid #0e8793;padding-bottom:18px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0}.meta div{background:#f4f7fa;padding:12px;border-radius:8px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{text-align:left;padding:10px;border-bottom:1px solid #e5eaf1;font-size:12px}th{background:#f4f7fb}.average{margin-top:20px;padding:16px;background:#ecfeff;font-size:22px;font-weight:bold}.sign{display:flex;justify-content:space-between;margin-top:45px;font-size:12px}@media print{@page{size:A4;margin:14mm}}</style><body><header class="head"><small>LUMO SCHOOL · '+documentTitle+'</small><h1>'+safe(school.name)+'</h1><p>'+safe(period?.name||'All recorded assessments')+'</p></header><div class="meta"><div><b>Student</b><br>'+safe(student.first_name+' '+student.last_name)+'</div><div><b>Student ID</b><br>'+safe(student.student_number||'—')+'</div><div><b>Grade / Class</b><br>'+safe(student.class_label||'—')+'</div><div><b>Document reference</b><br>'+safe(ref)+'</div></div><h2>Results by subject</h2><table><thead><tr><th>Subject</th><th>Assessments</th><th>Points</th><th>Maximum</th><th>Coefficient</th><th>Average</th></tr></thead><tbody>'+subjectRows+'</tbody></table><div class="average">Overall average: '+summary.average.toFixed(2)+'/20</div><div class="sign"><span>Principal signature & school stamp</span><span>Generated by LUMO SCHOOL<br>'+safe(new Date().toLocaleDateString('en-GB'))+'</span></div></body></html>'
              setAcademicPreview({student,summary,kind,ref,periodName:period?.name||'Relevé des résultats',verificationToken:data.verification_token,html})
              setNotice('Document généré. Vous pouvez le consulter directement ici.')
            }catch(err){setError(err.message||'Impossible de générer le document.')}
          }
          const eligible=scopedStudents.filter(s=>summaryFor(s).rows.length&&summaryFor(s).average>=threshold)
          const ranked=[...scopedStudents].map(s=>({student:s,...summaryFor(s)})).filter(x=>x.rows.length).sort((a,b)=>String(a.student.class_label||'').localeCompare(String(b.student.class_label||''),'fr')||b.average-a.average||String(a.student.last_name||'').localeCompare(String(b.student.last_name||''),'fr'))
          const academicClasses=[...new Set(scopedStudents.map(s=>s.class_label).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))
          const filteredRanked=ranked.filter(x=>(academicClassFilter==='all'||x.student.class_label===academicClassFilter)&&(!academicSearch.trim()||[x.student.first_name,x.student.last_name,x.student.student_number,x.student.class_label].some(v=>String(v||'').toLowerCase().includes(academicSearch.trim().toLowerCase()))))
          const successRate=ranked.length?Math.round(eligible.length/ranked.length*100):0
          const reviewCount=ranked.filter(x=>x.average<threshold).length
          return <section className="space-y-5">
            {academicPreview&&<div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/70 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Aperçu du bulletin"><div className="mx-auto my-3 max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"><div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-3 text-white"><div><div className="font-black">Aperçu du document</div><div className="text-xs text-slate-300">Consultation intégrée · {academicPreview.ref}</div></div><div className="flex flex-wrap gap-2"><button onClick={()=>printHtmlDocument(academicPreview.html)} className="rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold text-slate-950"><Printer size={14} className="inline mr-1"/>Enregistrer en PDF</button><button onClick={()=>downloadHtmlDocument(academicPreview.html,(academicPreview.kind==='certificate'?'Certificate-':'Report-')+String(academicPreview.student.student_number||academicPreview.student.last_name||'student').replace(/[^a-z0-9_-]/gi,'-'))} className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950"><Download size={14} className="inline mr-1"/>Télécharger</button><button onClick={()=>setAcademicPreview(null)} className="rounded-lg bg-white/15 px-3 py-2 text-xs font-bold">Fermer</button></div></div><article id="lumo-academic-preview" className="p-5 sm:p-9 text-slate-900"><div className="flex items-center gap-4 border-b-4 border-cyan-700 pb-5">{branding.logoUrl&&<img src={branding.logoUrl} alt="Logo" className="max-h-20 max-w-24 object-contain"/>}<div><div className="text-xs font-black uppercase tracking-widest text-cyan-700">LUMO SCHOOL · {academicPreview.kind==='certificate'?'CERTIFICAT DE RÉUSSITE':'BULLETIN SCOLAIRE'}</div><h1 className="mt-1 text-2xl font-black">{school.name}</h1><p className="text-sm text-slate-500">{academicPreview.periodName}</p></div></div><div className="my-5 grid grid-cols-2 gap-3 text-sm"><div className="rounded-lg bg-slate-50 p-3"><span className="text-slate-500">Élève</span><div className="font-bold">{academicPreview.student.first_name} {academicPreview.student.last_name}</div></div><div className="rounded-lg bg-slate-50 p-3"><span className="text-slate-500">Matricule</span><div className="font-bold">{academicPreview.student.student_number||'—'}</div></div><div className="rounded-lg bg-slate-50 p-3"><span className="text-slate-500">Classe</span><div className="font-bold">{academicPreview.student.class_label||'—'}</div></div><div className="rounded-lg bg-slate-50 p-3"><span className="text-slate-500">Moyenne générale</span><div className="text-xl font-black text-cyan-800">{academicPreview.summary.average}/20</div></div></div><h2 className="mb-3 text-lg font-black">Résultats par matière</h2><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b bg-slate-50 text-xs uppercase text-slate-500"><th className="p-3">Matière</th><th className="p-3">Évaluations</th><th className="p-3">Points</th><th className="p-3">Barème</th><th className="p-3">Coef.</th><th className="p-3">Moyenne</th></tr></thead><tbody>{academicPreview.summary.bySubject.map((x,i)=><tr key={i} className="border-b"><td className="p-3 font-semibold">{x.subject}</td><td className="p-3">{x.count}</td><td className="p-3">{x.score}</td><td className="p-3">{x.max}</td><td className="p-3">{x.coefficient}</td><td className="p-3 font-bold">{x.average}/20</td></tr>)}</tbody></table></div><div className="mt-5 flex items-center justify-between rounded-xl bg-cyan-50 p-4"><span className="font-bold">Moyenne générale</span><strong className="text-2xl text-cyan-800">{academicPreview.summary.average}/20</strong></div><div className="mt-8 flex justify-between gap-4 text-sm"><div>{branding.stampUrl&&<img src={branding.stampUrl} alt="Cachet" className="mb-2 h-20 w-24 object-contain"/>}Signature et cachet de la direction</div><div className="text-right"><div className="font-bold">{academicPreview.ref}</div><div className="text-xs text-slate-500">Document enregistré dans LUMO SCHOOL</div><a className="mt-2 inline-block text-cyan-700 underline" href={'/verify-academic/'+academicPreview.verificationToken}>Vérifier l’authenticité</a></div></div></article></div></div>}

            <div className="panel"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-black">{school.academic_system==='anglophone'?'Grade Sheets, Report Cards & Certificates':'Résultats, bulletins et certificats'}</h2><p className="mt-1 text-sm text-slate-500">Calcul automatique à partir des notes déjà saisies. Les bulletins et certificats sont générés à la demande et doivent être validés par la direction.</p></div><span className="rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-800">Calcul automatique</span></div>
              <div className="mt-5 rounded-2xl border border-slate-200 p-4"><div className="mb-3"><h3 className="font-extrabold">Coefficients par classe et matière</h3><p className="mt-1 text-xs text-slate-500">Chaque moyenne de matière est pondérée selon le coefficient configuré. Sans réglage, le coefficient 1 est appliqué automatiquement.</p></div><form onSubmit={async e=>{e.preventDefault();const coefficient=Number(coefficientForm.coefficient);if(!coefficientForm.class_label.trim()||!coefficientForm.subject_label.trim()||!Number.isFinite(coefficient)||coefficient<=0||coefficient>20){setError('Vérifiez la classe, la matière et le coefficient (entre 0 et 20).');return}setSaving(true);setError('');try{const user=(await supabase.auth.getUser()).data.user;const {data,error:saveError}=await supabase.from('school_subject_coefficients').upsert({school_id:schoolId,class_label:coefficientForm.class_label.trim(),subject_label:coefficientForm.subject_label.trim(),coefficient,created_by:user?.id||null},{onConflict:'school_id,class_label,subject_label'}).select('id,class_label,subject_label,coefficient').single();if(saveError)throw saveError;setSubjectCoefficients(rows=>[data,...rows.filter(x=>x.class_label!==data.class_label||x.subject_label!==data.subject_label)]);setNotice('Coefficient enregistré. Les moyennes sont recalculées automatiquement.')}catch(err){setError(err.message||'Impossible d’enregistrer le coefficient.')}finally{setSaving(false)}}} className="grid gap-2 sm:grid-cols-4"><Field label="Classe"><input required className="field" value={coefficientForm.class_label} onChange={e=>setCoefficientForm({...coefficientForm,class_label:e.target.value})} placeholder="Ex. Terminale A"/></Field><Field label="Matière"><input required className="field" value={coefficientForm.subject_label} onChange={e=>setCoefficientForm({...coefficientForm,subject_label:e.target.value})} placeholder="Ex. Mathématiques"/></Field><Field label="Coefficient"><input required type="number" min="0.01" max="20" step="0.25" className="field" value={coefficientForm.coefficient} onChange={e=>setCoefficientForm({...coefficientForm,coefficient:e.target.value})}/></Field><div className="flex items-end"><button disabled={saving} className="primary w-full"><Plus size={14}/> Enregistrer</button></div></form>{subjectCoefficients.length>0&&<div className="mt-3 flex flex-wrap gap-2">{subjectCoefficients.map(x=><span key={x.id} className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] text-slate-700">{x.class_label} · {x.subject_label} : <b>{x.coefficient}</b></span>)}</div>}</div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3"><Field label="Période scolaire"><select className="field" value={selectedAcademicPeriodId==='all'?'all':(period?.id||'current')} onChange={e=>setSelectedAcademicPeriodId(e.target.value)}><option value="all">Toutes les périodes</option>{academicPeriods.filter(p=>p.period_type==='term'||p.period_type==='exam'||p.period_type==='academic_year').map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Seuil de réussite (/20)"><input type="number" min="0" max="20" step="0.5" className="field" value={passThreshold} onChange={e=>setPassThreshold(e.target.value)}/></Field><div className="flex items-end"><div className="w-full rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{period?period.name:'Toutes les notes enregistrées'}<br/><b>{period?date(period.starts_on)+' – '+date(period.ends_on):'Période non limitée'}</b></div></div></div>
            </div>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs font-semibold text-slate-500">Dossiers avec notes</div><strong className="mt-2 block text-2xl font-black text-slate-900">{ranked.length}</strong><div className="mt-1 text-[11px] text-slate-400">Sur {scopedStudents.length} élèves actifs</div></div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4"><div className="text-xs font-semibold text-emerald-800">Seuil atteint</div><strong className="mt-2 block text-2xl font-black text-emerald-700">{eligible.length}</strong><div className="mt-1 text-[11px] text-emerald-700">{successRate}% des dossiers notés</div></div>
              <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4"><div className="text-xs font-semibold text-amber-800">À examiner</div><strong className="mt-2 block text-2xl font-black text-amber-700">{reviewCount}</strong><div className="mt-1 text-[11px] text-amber-700">Sous le seuil de {threshold}/20</div></div>
              <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4"><div className="text-xs font-semibold text-violet-800">Documents archivés</div><strong className="mt-2 block text-2xl font-black text-violet-700">{academicDocuments.length}</strong><div className="mt-1 text-[11px] text-violet-700">Bulletins et certificats</div></div>
            </div>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-black text-slate-900">Classement des élèves</h3><p className="mt-1 text-sm text-slate-500">Classement par classe, moyenne pondérée et rang partagé en cas d’égalité.</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">{filteredRanked.length} résultat(s)</span></div>
                <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
                  <label className="block"><span className="mb-1.5 block text-xs font-bold text-slate-600">Rechercher un élève</span><div className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="field !pl-9" value={academicSearch} onChange={e=>setAcademicSearch(e.target.value)} placeholder="Nom, matricule ou classe…"/></div></label>
                  <label className="block"><span className="mb-1.5 block text-xs font-bold text-slate-600">Filtrer par classe</span><select className="field" value={academicClassFilter} onChange={e=>setAcademicClassFilter(e.target.value)}><option value="all">Toutes les classes</option>{academicClasses.map(cl=><option key={cl} value={cl}>{cl}</option>)}</select></label>
                </div>
              </div>
              {filteredRanked.length?<>
                <div className="space-y-3 p-3 md:hidden">{filteredRanked.map(x=>{const rank=classRank(x.student);const passed=x.average>=threshold;return <article key={x.student.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-sm font-black text-violet-800">{rank}</div><div className="min-w-0 flex-1"><div className="break-words font-bold leading-5 text-slate-900">{x.student.first_name} {x.student.last_name}</div><div className="mt-1 text-xs text-slate-500">{x.student.student_number||'Sans matricule'} · {x.student.class_label||'Classe non définie'}</div></div><div className="shrink-0 text-right"><div className="text-xl font-black text-slate-900">{x.average.toFixed(2)}<span className="text-xs font-semibold text-slate-500">/20</span></div><span className={'mt-1 inline-flex rounded-full px-2 py-1 text-[10px] font-bold '+(passed?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-700')}>{passed?'Seuil atteint':'À examiner'}</span></div></div>
                  <div className="mt-4 grid grid-cols-2 gap-2">{school.academic_system==='anglophone'&&<button type="button" onClick={()=>printDocument(x.student,'grade_sheet')} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm font-bold text-cyan-800"><FileText size={16}/> Grade Sheet</button>}<button type="button" onClick={()=>printDocument(x.student,'report')} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-bold text-violet-800"><Printer size={16}/> {school.academic_system==='anglophone'?'Report Card':'Bulletin'}</button><button type="button" disabled={!passed} onClick={()=>printDocument(x.student,'certificate')} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"><Download size={16}/> Certificat</button></div>
                </article>})}</div>
                <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Rang</th><th className="px-4 py-3">Élève</th><th className="px-4 py-3">Classe</th><th className="px-4 py-3">Moyenne</th><th className="px-4 py-3">Statut</th><th className="px-4 py-3">Documents</th></tr></thead><tbody>{filteredRanked.map(x=>{const rank=classRank(x.student);const passed=x.average>=threshold;return <tr key={x.student.id} className="border-t border-slate-100 hover:bg-slate-50/70"><td className="px-4 py-4 font-bold">{rank}</td><td className="px-4 py-4"><div className="font-semibold text-slate-900">{x.student.first_name} {x.student.last_name}</div><div className="text-xs text-slate-400">{x.student.student_number}</div></td><td className="px-4 py-4">{x.student.class_label||'—'}</td><td className="px-4 py-4 font-black text-slate-900">{x.average.toFixed(2)}/20</td><td className="px-4 py-4"><span className={'rounded-full px-2.5 py-1 text-xs font-bold '+(passed?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-700')}>{passed?'Seuil atteint':'À examiner'}</span></td><td className="px-4 py-4"><div className="flex flex-wrap gap-2">{school.academic_system==='anglophone'&&<button type="button" onClick={()=>printDocument(x.student,'grade_sheet')} className="secondary !px-3 !py-2 text-xs"><FileText size={14}/> Grade Sheet</button>}<button type="button" onClick={()=>printDocument(x.student,'report')} className="secondary !px-3 !py-2 text-xs"><Printer size={14}/> {school.academic_system==='anglophone'?'Report Card':'Bulletin'}</button><button type="button" disabled={!passed} onClick={()=>printDocument(x.student,'certificate')} className="secondary !px-3 !py-2 text-xs disabled:opacity-40"><Download size={14}/> Certificat</button></div></td></tr>})}</tbody></table></div>
              </>:<div className="p-8 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Search size={20}/></div><p className="mt-3 font-bold text-slate-800">Aucun élève correspondant</p><p className="mt-1 text-sm text-slate-500">Modifie la recherche ou le filtre de classe.</p></div>}
            </section>
            <div className="panel"><div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="font-extrabold">Documents émis et archivés</h3><p className="mt-1 text-xs text-slate-500">Registre des bulletins et certificats publiés.</p></div><span className="text-xs text-slate-400">{academicDocuments.length} document(s)</span></div>{academicDocuments.length?<div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Référence</th><th className="px-3 py-3">Élève</th><th className="px-3 py-3">Document</th><th className="px-3 py-3">Moyenne</th><th className="px-3 py-3">Émis le</th><th className="px-3 py-3">Vérification</th></tr></thead><tbody>{academicDocuments.map(d=>{const st=students.find(s=>s.id===d.student_id);return <tr key={d.id} className="border-b border-slate-100"><td className="px-3 py-3 text-xs font-bold">{d.serial_number}</td><td className="px-3 py-3">{st?st.first_name+' '+st.last_name:'Élève'}</td><td className="px-3 py-3 text-xs">{d.document_type==='report_card'?'Bulletin':'Certificat de réussite'}{d.status==='revoked'&&<span className="ml-2 text-rose-600">Révoqué</span>}</td><td className="px-3 py-3 font-bold">{d.average}/20</td><td className="px-3 py-3 text-xs">{date(d.issued_at)}</td><td className="px-3 py-3"><button disabled={d.status!=='published'} onClick={()=>window.location.assign('/verify-academic/'+d.verification_token)} className="secondary !px-2.5 !py-1.5 text-xs"><ShieldCheck size={13}/> Vérifier</button></td></tr>})}</tbody></table></div>:<Empty>Aucun bulletin ou certificat n’a encore été émis.</Empty>}</div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900"><b>Contrôle administratif :</b> le classement et le seuil sont des calculs automatiques. La décision officielle de passage, de redoublement ou de réussite ainsi que la signature des documents restent à valider par la direction. Chaque document est archivé dans le registre sécurisé de l’établissement, reçoit une référence unique et un QR code de vérification.</div>
          </section>
        })()}
        {section==='units'&&(()=>{
          const activeUnits=units.filter(u=>u.is_active)
          const selectedUnit=units.find(u=>u.id===selectedUnitId)||activeUnits[0]||units[0]
          const unitStudents=selectedUnit?students.filter(st=>st.unit_id===selectedUnit.id):[]
          const classGroups=Object.entries(unitStudents.reduce((acc,st)=>{const key=st.class_label||'Classe non renseignée';acc[key]=(acc[key]||0)+1;return acc},{})).sort((a,b)=>a[0].localeCompare(b[0],'fr'))
          const unitAttendance=selectedUnit?allAttendance.filter(a=>unitStudents.some(st=>st.id===a.student_id)):[]
          const absentCount=unitAttendance.filter(a=>a.status==='absent').length
          const lateCount=unitAttendance.filter(a=>a.status==='late').length
          const unitStaff=staffList.filter(person=>classGroups.some(([label])=>person.class_label===label))
          const range=selectedUnit?(school.academic_system==='anglophone'?(selectedUnit.level==='primary'?'Grades 1–6':selectedUnit.level==='college'?'Grades 7–9':selectedUnit.level==='lycee'?'Grades 10–12':''):(selectedUnit.level==='primary'?'Primaire':selectedUnit.level==='college'?'Collège':selectedUnit.level==='lycee'?'Lycée':'')):''
          return <section className="space-y-5">
            <div className="panel"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[10px] font-black uppercase tracking-widest text-cyan-700">LUMO SCHOOL · ORGANISATION</div><h3 className="mt-1 text-xl font-extrabold">{school.academic_system==='anglophone'?'School units & administration':'Unités scolaires & administration'}</h3><p className="mt-1 max-w-2xl text-sm text-slate-500">{school.academic_system==='anglophone'?'Manage each school division, its learners, staff and daily follow-up.':'Pilotez chaque unité, ses élèves, ses classes, son personnel et son suivi quotidien depuis un seul espace.'}</p></div><span className="rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-800">{activeUnits.length} unité(s) active(s)</span></div>
              {units.length?<div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{units.map(u=>{const count=students.filter(st=>st.unit_id===u.id).length;const classes=new Set(students.filter(st=>st.unit_id===u.id).map(st=>st.class_label).filter(Boolean)).size;return <button type="button" key={u.id} onClick={()=>setSelectedUnitId(u.id)} className={`rounded-2xl border p-4 text-left transition ${selectedUnit?.id===u.id?'border-cyan-500 bg-cyan-50/60 shadow-sm':'border-slate-200 bg-white hover:border-cyan-300'}`}><div className="flex items-center justify-between"><span className="rounded-lg bg-cyan-50 p-2 text-cyan-700"><GraduationCap size={19}/></span><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${u.is_active?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500'}`}>{u.is_active?'Active':'Inactive'}</span></div><h4 className="mt-4 font-extrabold">{u.name}</h4><p className="mt-1 text-xs font-semibold text-blue-700">{u.manager_title|| (school.academic_system==='anglophone'?'Principal':'Responsable de l’unité')}</p><div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3"><div><strong className="block text-lg tabular-nums">{count}</strong><span className="text-[10px] text-slate-500">{school.academic_system==='anglophone'?'Students':'Élèves'}</span></div><div><strong className="block text-lg tabular-nums">{classes}</strong><span className="text-[10px] text-slate-500">{school.academic_system==='anglophone'?'Classes':'Classes'}</span></div></div></button>})}</div>:<Empty>Aucune unité scolaire n’a encore été configurée. Rechargez l’espace ou contactez l’administrateur.</Empty>}
            </div>
            {selectedUnit&&<><div className="panel"><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-widest text-cyan-700">{school.academic_system==='anglophone'?'UNIT MANAGEMENT':'GESTION DE L’UNITÉ'}</div><h3 className="mt-1 text-xl font-black">{selectedUnit.name}</h3><p className="mt-1 text-xs text-slate-500">{range} · {selectedUnit.manager_title||''}</p></div><div className="flex flex-wrap gap-2"><button type="button" className="secondary" onClick={()=>{setSection('students');setSelectedClass('all')}}><Users size={14}/> {school.academic_system==='anglophone'?'View students':'Voir les élèves'}</button><button type="button" className="secondary" onClick={()=>setSection('staff')}><KeyRound size={14}/> {school.academic_system==='anglophone'?'Staff':'Personnel'}</button><button type="button" className="secondary" onClick={()=>setSection('academics')}><BookMarked size={14}/> {school.academic_system==='anglophone'?'Academic records':'Résultats'}</button></div></div>
                <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4"><div className="rounded-xl bg-slate-50 p-3"><div className="text-[10px] text-slate-500">{school.academic_system==='anglophone'?'Enrolled students':'Élèves inscrits'}</div><strong className="mt-1 block text-2xl font-black">{unitStudents.length}</strong></div><div className="rounded-xl bg-slate-50 p-3"><div className="text-[10px] text-slate-500">{school.academic_system==='anglophone'?'Classes':'Classes'}</div><strong className="mt-1 block text-2xl font-black">{classGroups.length}</strong></div><div className="rounded-xl bg-amber-50 p-3"><div className="text-[10px] text-amber-700">{school.academic_system==='anglophone'?'Absences recorded':'Absences enregistrées'}</div><strong className="mt-1 block text-2xl font-black text-amber-800">{absentCount}</strong></div><div className="rounded-xl bg-orange-50 p-3"><div className="text-[10px] text-orange-700">{school.academic_system==='anglophone'?'Late arrivals':'Retards enregistrés'}</div><strong className="mt-1 block text-2xl font-black text-orange-800">{lateCount}</strong></div></div>
              </div>
              <div className="grid gap-5 xl:grid-cols-2"><div className="panel"><div className="flex items-center justify-between"><h4 className="font-extrabold">{school.academic_system==='anglophone'?'Class distribution':'Répartition par classe'}</h4><span className="text-xs text-slate-400">{classGroups.length}</span></div>{classGroups.length?<div className="mt-3 space-y-2">{classGroups.map(([label,count])=><button type="button" key={label} onClick={()=>{setSection('students');setSelectedClass(label)}} className="flex w-full items-center justify-between rounded-xl bg-slate-50 p-3 text-left hover:bg-cyan-50"><span className="text-sm font-semibold">{label}</span><span className="rounded-full bg-white px-3 py-1 text-xs font-bold">{count} {school.academic_system==='anglophone'?'students':'élèves'}</span></button>)}</div>:<Empty>Aucun élève n’est encore affecté à cette unité.</Empty>}</div>
                <div className="panel"><div className="flex items-center justify-between"><h4 className="font-extrabold">{school.academic_system==='anglophone'?'Staff assigned to these classes':'Personnel lié aux classes de l’unité'}</h4><span className="text-xs text-slate-400">{unitStaff.length}</span></div>{unitStaff.length?<div className="mt-3 space-y-2">{unitStaff.map(person=><div key={person.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div><div className="text-sm font-bold">{person.full_name}</div><div className="text-xs text-slate-500">{[person.class_label,person.subject_label].filter(Boolean).join(' · ')}</div></div><span className="text-[10px] font-semibold text-emerald-700">{person.status==='active'?'Actif':'En attente'}</span></div>)}</div>:<Empty>Aucun personnel n’est encore associé aux classes de cette unité. Ajoutez les affectations dans Équipe & accès.</Empty>}</div></div>
              <div className="panel"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-extrabold">{school.academic_system==='anglophone'?'Student register':'Registre des élèves de l’unité'}</h4><span className="text-xs text-slate-400">{unitStudents.length} dossier(s)</span></div>{unitStudents.length?<div className="mt-3 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase text-slate-400"><th className="py-3">Matricule</th><th>Nom</th><th>Classe</th><th>Statut</th></tr></thead><tbody>{unitStudents.slice(0,100).map(st=><tr key={st.id} className="border-b border-slate-100"><td className="py-3 text-xs font-bold">{st.student_number||'—'}</td><td>{st.first_name} {st.last_name}</td><td className="text-xs">{st.class_label||'—'}</td><td><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${st.status==='active'?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500'}`}>{st.status==='active'?'Actif':'Archivé'}</span></td></tr>)}</tbody></table></div>:<Empty>Aucun élève affecté à cette unité pour le moment.</Empty>}</div>
            </>}
          </section>
        })()}
        {section==='meetings'&&<MeetingsHub school={school} role={workspace.role}/>}
        {section==='announcements'&&<section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <div className="panel"><div className="mb-4"><h3 className="font-extrabold">Publier une annonce</h3><p className="mt-1 text-xs text-slate-500">Diffuse une information officielle aux personnes concernées.</p></div>
            <form onSubmit={saveAnnouncement} className="space-y-3">
              <Field label="Titre"><input required minLength={3} maxLength={180} className="field" value={announcementForm.title} onChange={e=>setAnnouncementForm({...announcementForm,title:e.target.value})} placeholder="Ex. Réunion des parents"/></Field>
              <Field label="Message"><textarea required maxLength={10000} className="field min-h-36" value={announcementForm.body} onChange={e=>setAnnouncementForm({...announcementForm,body:e.target.value})} placeholder="Rédige le message à communiquer…"/></Field>
              <div className="grid gap-3 sm:grid-cols-2"><Field label="Destinataires"><select className="field" value={announcementForm.audience} onChange={e=>setAnnouncementForm({...announcementForm,audience:e.target.value})}><option value="all">Toute l’école</option><option value="staff">Personnel uniquement</option><option value="families">Parents et élèves</option><option value="students">Élèves uniquement</option><option value="class">Une classe précise</option></select></Field>{announcementForm.audience==='class'&&<Field label="Classe concernée"><input required className="field" value={announcementForm.class_label} onChange={e=>setAnnouncementForm({...announcementForm,class_label:e.target.value})} placeholder="Ex. Terminale A"/></Field>}<Field label="Expiration (facultatif)"><input type="date" className="field" value={announcementForm.expires_at} onChange={e=>setAnnouncementForm({...announcementForm,expires_at:e.target.value})}/></Field></div>
              <button disabled={saving} className="primary w-full"><Send size={15}/> {saving?'Publication…':'Publier l’annonce'}</button>
            </form>
          </div>
          <div className="panel"><div className="mb-4 flex items-center justify-between"><div><h3 className="font-extrabold">Historique des annonces</h3><p className="mt-1 text-xs text-slate-500">{announcements.length} annonce(s)</p></div></div>
            <div className="space-y-3">{announcements.length?announcements.map(a=><article key={a.id} className="rounded-xl border border-slate-100 p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h4 className="font-bold">{a.title}</h4><p className="mt-1 text-[10px] text-slate-400">{a.audience==='all'?'Toute l’école':a.audience==='staff'?'Personnel':a.audience==='families'?'Parents et élèves':a.audience==='students'?'Élèves':('Classe : '+(a.class_label||''))} · {date(a.published_at)}</p></div><button disabled={saving} onClick={()=>toggleAnnouncement(a)} className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-bold">{a.is_published?'Désactiver':'Republier'}</button></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{a.body}</p>{a.expires_at&&<p className="mt-2 text-[10px] text-slate-400">Expire le {date(a.expires_at)}</p>}</article>):<Empty>Aucune annonce publiée.</Empty>}</div>
          </div>
        </section>}
        {section==='expenses'&&<section className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="panel"><div className="text-xs text-slate-500">En attente d’approbation</div><strong className="mt-2 block text-2xl font-black text-amber-600">{expenses.filter(x=>x.status==='pending').length}</strong></div>
            <div className="panel"><div className="text-xs text-slate-500">Dépenses approuvées</div><strong className="mt-2 block text-2xl font-black text-emerald-700">{formatMoney(expenses.filter(x=>x.status==='approved'||x.status==='legacy_record').reduce((sum,x)=>sum+Number(x.amount||0),0))}</strong></div>
            <div className="panel"><div className="text-xs text-slate-500">Dépenses rejetées</div><strong className="mt-2 block text-2xl font-black text-rose-600">{expenses.filter(x=>x.status==='rejected').length}</strong></div>
          </div>
          <div className="panel"><div className="mb-4"><h3 className="font-extrabold">Approbations des dépenses</h3><p className="mt-1 text-xs text-slate-500">Le comptable soumet les dépenses. Seul l’Administrateur peut les approuver ou les rejeter. Une personne ne peut jamais approuver sa propre demande.</p></div>
            <div className="space-y-3">{expenses.filter(x=>x.status==='pending').map(x=><article key={x.id} className="rounded-xl border border-amber-100 bg-amber-50/40 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><div className="font-bold">{x.description}</div><div className="mt-1 text-xs text-slate-500">{x.category} · {date(x.expense_date)} · {x.vendor||'Bénéficiaire non précisé'}</div><div className="mt-2 text-lg font-black">{formatMoney(x.amount)}</div></div><div className="flex flex-wrap gap-2">{x.attachment_path&&<button type="button" className="secondary" onClick={()=>openExpenseAttachment(x)}><Download size={14}/> Justificatif</button>}{x.created_by===currentUserId?<span className="self-center text-xs font-semibold text-amber-700">Soumise par vous · approbation interdite</span>:<><button type="button" disabled={saving} className="primary" onClick={()=>reviewExpense(x,'approved')}><CheckCircle2 size={14}/> Approuver</button><button type="button" disabled={saving} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700" onClick={()=>reviewExpense(x,'rejected')}>Rejeter</button></>}</div></div>
            </article>)}{!expenses.some(x=>x.status==='pending')&&<Empty>Aucune dépense en attente d’approbation.</Empty>}</div>
          </div>
          <div className="panel"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold">Registre des dépenses</h3><strong className="text-rose-700">{formatMoney(expenses.filter(x=>x.status==='approved'||x.status==='legacy_record').reduce((sum,x)=>sum+Number(x.amount||0),0))}</strong></div>
            {expenses.length?<div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead><tr className="border-b text-[10px] uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Date</th><th className="px-3 py-3">Catégorie</th><th className="px-3 py-3">Description</th><th className="px-3 py-3">Bénéficiaire</th><th className="px-3 py-3">Mode</th><th className="px-3 py-3">Statut</th><th className="px-3 py-3 text-right">Montant</th></tr></thead><tbody>{expenses.map(x=><tr key={x.id} className="border-b border-slate-100"><td className="px-3 py-3 text-xs">{date(x.expense_date)}</td><td className="px-3 py-3">{x.category}</td><td className="px-3 py-3">{x.description}{x.attachment_path&&<button type="button" onClick={()=>openExpenseAttachment(x)} className="ml-2 text-xs font-bold text-cyan-700 underline">Justificatif</button>}</td><td className="px-3 py-3 text-xs text-slate-500">{x.vendor||'—'}</td><td className="px-3 py-3 text-xs">{x.payment_method}</td><td className="px-3 py-3 text-xs font-bold">{x.status==='approved'?'Approuvée':x.status==='rejected'?'Rejetée':x.status==='legacy_record'?'Historique':'En attente'}{x.approval_note&&<div className="mt-1 max-w-48 whitespace-normal font-normal text-slate-500">{x.approval_note}</div>}</td><td className="px-3 py-3 text-right font-bold">{formatMoney(x.amount)}</td></tr>)}</tbody></table></div>:<Empty>Aucune dépense enregistrée.</Empty>}
          </div>
        </section>}
        {section==='calendar'&&<section className="space-y-5">
          <div className="panel"><h3 className="font-extrabold">Calendrier académique</h3><p className="mt-1 text-xs text-slate-500">Configure les années scolaires, trimestres, examens et vacances de l’établissement.</p>
            <form onSubmit={saveAcademicPeriod} className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Field label="Nom de la période"><input required className="field" value={periodForm.name} onChange={e=>setPeriodForm({...periodForm,name:e.target.value})} placeholder="Ex. Premier trimestre 2026-2027"/></Field>
              <Field label="Type"><select className="field" value={periodForm.period_type} onChange={e=>setPeriodForm({...periodForm,period_type:e.target.value,is_current:e.target.value==='academic_year'?periodForm.is_current:false})}><option value="academic_year">Année scolaire</option><option value="term">Trimestre / semestre</option><option value="exam">Examens</option><option value="holiday">Vacances</option></select></Field>
              <Field label="Début"><input required type="date" className="field" value={periodForm.starts_on} onChange={e=>setPeriodForm({...periodForm,starts_on:e.target.value})}/></Field>
              <Field label="Fin"><input required type="date" min={periodForm.starts_on||undefined} className="field" value={periodForm.ends_on} onChange={e=>setPeriodForm({...periodForm,ends_on:e.target.value})}/></Field>
              {periodForm.period_type==='academic_year'&&<label className="flex items-center gap-2 self-end rounded-xl bg-slate-50 p-3 text-sm"><input type="checkbox" checked={periodForm.is_current} onChange={e=>setPeriodForm({...periodForm,is_current:e.target.checked})}/> Définir comme année active</label>}
              <div className="flex items-end"><button disabled={saving} className="primary w-full"><CalendarCheck size={15}/> Ajouter la période</button></div>
            </form>
          </div>
          <div className="panel"><h3 className="mb-4 font-extrabold">Périodes configurées</h3>{academicPeriods.length?<div className="space-y-2">{academicPeriods.map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div><div className="font-bold">{p.name}</div><div className="mt-1 text-xs text-slate-500">{p.period_type==='academic_year'?'Année scolaire':p.period_type==='term'?'Trimestre / semestre':p.period_type==='exam'?'Examens':'Vacances'} · {date(p.starts_on)} – {date(p.ends_on)}</div></div>{p.is_current&&<span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">Année active</span>}</div>)}</div>:<Empty>Aucune période scolaire configurée.</Empty>}</div>
        </section>}
        {section==='settings'&&<section className="space-y-5">
          <section className="panel"><div className="flex items-center gap-2"><Globe2 size={19} className="text-violet-600"/><h3 className="font-extrabold">Langue de l’application</h3></div><p className="mt-2 text-sm text-slate-500">Choisissez la langue de l’interface. Le changement est immédiat et sera conservé sur cet appareil.</p><label className="mt-4 block text-xs font-bold text-slate-600">Langue préférée</label><select aria-label="Langue de l’application" value={language} onChange={e=>onLanguageChange(e.target.value)} className="field mt-2 max-w-sm"><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option><option value="es">Español</option><option value="pt">Português</option></select></section>
          <section className="panel"><div className="flex items-center gap-2"><ImagePlus size={19} className="text-violet-600"/><h3 className="font-extrabold">Identité officielle de l’établissement</h3></div><p className="mt-2 text-sm text-slate-500">Ajoutez le logo et le cachet officiels. Ils seront intégrés aux reçus et documents scolaires imprimables.</p>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-4"><div className="text-sm font-bold">Logo de l’école</div><div className="mt-3 flex h-32 items-center justify-center rounded-xl bg-slate-50 p-3">{branding.logoUrl?<img src={branding.logoUrl} alt="Logo de l’établissement" className="max-h-full max-w-full object-contain"/>:<div className="text-xs text-slate-400">Aucun logo importé</div>}</div><label className="primary mt-3 flex cursor-pointer items-center justify-center gap-2"><ImagePlus size={16}/>{brandingBusy==='logo'?'Téléversement…':'Importer le logo'}<input type="file" accept="image/png,image/jpeg,image/webp,image/heic,image/heif" className="hidden" disabled={!!brandingBusy} onChange={e=>{uploadSchoolBranding('logo',e.target.files?.[0]);e.target.value=''}}/></label><p className="mt-2 text-[11px] text-slate-400">PNG, JPG ou WebP · 5 Mo maximum.</p></div>
              <div className="rounded-2xl border border-slate-200 p-4"><div className="text-sm font-bold">Cachet officiel / tampon</div><div className="mt-3 flex h-32 items-center justify-center rounded-xl bg-slate-50 p-3">{branding.stampUrl?<img src={branding.stampUrl} alt="Cachet officiel" className="max-h-full max-w-full object-contain"/>:<div className="text-xs text-slate-400">Aucun cachet importé</div>}</div><label className="primary mt-3 flex cursor-pointer items-center justify-center gap-2"><ImagePlus size={16}/>{brandingBusy==='stamp'?'Téléversement…':'Importer le cachet'}<input type="file" accept="image/png,image/jpeg,image/webp,image/heic,image/heif" className="hidden" disabled={!!brandingBusy} onChange={e=>{uploadSchoolBranding('stamp',e.target.files?.[0]);e.target.value=''}}/></label><p className="mt-2 text-[11px] text-slate-400">Privilégiez une image nette avec fond transparent.</p></div>
            </div>{brandingError&&<div className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{brandingError}</div>}
          </section>
          <section className="panel"><h3 className="font-extrabold">Informations de l’établissement</h3><div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Nom officiel</div><div className="mt-1 font-bold">{school.name}</div></div><div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Statut</div><div className="mt-1 font-bold">{school.status||'—'}</div></div><div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Licence valable jusqu’au</div><div className="mt-1 font-bold">{date(school.license_expires_at)}</div></div><div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Devise principale</div><div className="mt-1 font-bold">{currencyCode}</div></div></div><p className="mt-4 text-xs text-slate-400">Les modifications des informations contractuelles seront réservées aux opérations autorisées par le Fondateur.</p></section></section>}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400"><span>© 2026 LUMO SCHOOL · {school.name}</span><span>Accès sécurisé · {workspace.role}</span></div>
      </div>
    </main>
    <YasmineChat userRole={workspace.role} schoolName={school.name} language={language}/>
<>
    {selectedStudent&&<div className="fixed inset-0 z-[54] flex items-center justify-center bg-slate-950/60 p-4" onClick={()=>setSelectedStudent(null)}><section role="dialog" aria-modal="true" aria-label="Profil de l’élève" onClick={e=>e.stopPropagation()} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl md:p-7"><div className="flex items-start justify-between gap-3"><div><div className="text-[10px] font-black uppercase tracking-[.2em] text-cyan-700">Dossier individuel · LUMO SCHOOL</div><h2 className="mt-2 text-2xl font-black">{selectedStudent.first_name} {selectedStudent.last_name}</h2><p className="mt-1 text-sm text-slate-500">Matricule {selectedStudent.student_number}</p><div className="mt-3 flex items-center gap-3"><div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-cyan-50 text-xl font-black text-cyan-800">{studentPhotoUrl||isDemoSchool?<img src={studentPhotoUrl||getDemoAvatarUrl(selectedStudent)} alt={'Photo de '+selectedStudent.first_name} className="h-full w-full object-cover"/>:<span>{selectedStudent.first_name?.[0]}{selectedStudent.last_name?.[0]}</span>}</div><label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"><Camera size={15}/>{uploadingPhoto?'Envoi…':'Ajouter / changer la photo'}<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="hidden" disabled={uploadingPhoto} onChange={e=>{uploadStudentPhoto(e.target.files?.[0]);e.target.value=""}}/></label></div></div><button onClick={()=>setSelectedStudent(null)} className="icon-btn" aria-label="Fermer le profil"><X size={18}/></button></div><div className="mt-6 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Unité / cycle</div><div className="mt-1 flex items-center gap-2"><select className="field" value={studentUnitDraft} onChange={e=>setStudentUnitDraft(e.target.value)}><option value="">Non affecté</option>{units.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select><button disabled={saving} onClick={saveStudentUnit} className="rounded-lg bg-violet-700 px-3 py-2 text-xs font-bold text-white">Enregistrer</button></div></div><div className="rounded-2xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Classe</div><div className="mt-1 font-bold">{selectedStudent.class_label||'Non renseignée'}</div></div><div className="rounded-2xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Date de naissance</div><div className="mt-1 font-bold">{selectedStudent.date_of_birth?date(selectedStudent.date_of_birth):'Non renseignée'}</div></div><div className="rounded-2xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Date d’inscription</div><div className="mt-1 font-bold">{date(selectedStudent.created_at)}</div></div><div className="rounded-2xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Statut du dossier</div><div className="mt-1 font-bold">{selectedStudent.status==='active'?'Actif':'Archivé'}</div></div></div><div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500">Frais d’inscription</div><div className="mt-2 text-lg font-black">{formatMoney(selectedStudent.registration_fee)}</div></div><div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4"><div className="text-xs text-slate-500">Total encaissé</div><div className="mt-2 text-lg font-black text-emerald-800">{formatMoney(paidForStudent(selectedStudent.id))}</div></div><div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4"><div className="text-xs text-slate-500">Solde restant</div><div className="mt-2 text-lg font-black text-rose-800">{formatMoney(balanceForStudent(selectedStudent))}</div></div></div><div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="lumo-info"><div>Responsable légal</div><strong>{selectedStudent.guardian_name||'Non renseigné'}</strong></div><div className="lumo-info"><div>Téléphone du parent</div><strong>{selectedStudent.guardian_phone||'Non renseigné'}</strong></div><div className="lumo-info sm:col-span-2"><div>Adresse</div><strong>{selectedStudent.address||'Non renseignée'}</strong></div></div><div className="mt-6"><div className="flex items-center justify-between"><h3 className="font-extrabold">Historique des paiements</h3><span className="text-xs text-slate-400">{payments.filter(p=>p.student_id===selectedStudent.id).length} versement(s)</span></div>{payments.filter(p=>p.student_id===selectedStudent.id).length?<div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200">{payments.filter(p=>p.student_id===selectedStudent.id).map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-3"><div><div className="text-sm font-bold">{p.receipt_number}</div><div className="mt-1 text-xs text-slate-500">{date(p.created_at)} · {p.payment_method}</div></div><div className="flex items-center gap-3"><strong>{formatMoney(p.amount)}</strong><button onClick={()=>reprintPayment(p)} className="rounded-lg border border-slate-200 p-2 text-cyan-800" title="Réimprimer le reçu"><Printer size={15}/></button></div></div>)}</div>:<div className="mt-3 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">Aucun paiement enregistré pour cet élève.</div>}</div><div className="mt-6 grid gap-5 lg:grid-cols-2"><section className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center gap-2"><BookMarked size={17} className="text-cyan-700"/><h3 className="font-extrabold">Notes et évaluations</h3></div><form onSubmit={saveStudentAssessment} className="mt-4 grid grid-cols-2 gap-2"><input required className="field col-span-2" placeholder="Matière" value={assessmentForm.subject} onChange={e=>setAssessmentForm({...assessmentForm,subject:e.target.value})}/><input required className="field col-span-2" placeholder="Nom de l’évaluation" value={assessmentForm.assessment_name} onChange={e=>setAssessmentForm({...assessmentForm,assessment_name:e.target.value})}/><input required type="number" min="0" step="any" className="field" placeholder="Note obtenue" value={assessmentForm.score} onChange={e=>setAssessmentForm({...assessmentForm,score:e.target.value})}/><input required type="number" min="0.01" step="any" className="field" placeholder="Sur" value={assessmentForm.max_score} onChange={e=>setAssessmentForm({...assessmentForm,max_score:e.target.value})}/><input required type="date" className="field col-span-2" value={assessmentForm.assessment_date} onChange={e=>setAssessmentForm({...assessmentForm,assessment_date:e.target.value})}/><input className="field col-span-2" placeholder="Observation (facultatif)" value={assessmentForm.remarks} onChange={e=>setAssessmentForm({...assessmentForm,remarks:e.target.value})}/><button disabled={saving} className="primary col-span-2"><Plus size={15}/> Ajouter une note</button></form><div className="mt-4 space-y-2">{studentAssessments.length?studentAssessments.map(g=><div key={g.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div className="min-w-0"><div className="truncate text-sm font-bold">{g.subject} · {g.assessment_name}</div><div className="text-[11px] text-slate-500">{date(g.assessment_date)}{g.remarks?' · '+g.remarks:''}</div></div><strong className="shrink-0 text-cyan-800">{g.score}/{g.max_score}</strong></div>):<p className="py-3 text-center text-xs text-slate-400">Aucune note enregistrée pour le moment.</p>}</div></section><section className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center gap-2"><CalendarCheck size={17} className="text-cyan-700"/><h3 className="font-extrabold">Présences et absences</h3></div><form onSubmit={saveStudentAttendance} className="mt-4 space-y-2"><input required type="date" className="field" value={attendanceForm.attendance_date} onChange={e=>setAttendanceForm({...attendanceForm,attendance_date:e.target.value})}/><select className="field" value={attendanceForm.status} onChange={e=>setAttendanceForm({...attendanceForm,status:e.target.value})}><option value="present">Présent</option><option value="absent">Absent</option><option value="late">En retard</option><option value="excused">Absence justifiée</option></select><input className="field" placeholder="Motif ou observation" value={attendanceForm.reason} onChange={e=>setAttendanceForm({...attendanceForm,reason:e.target.value})}/><button disabled={saving} className="primary w-full"><Plus size={15}/> Enregistrer la présence</button></form><div className="mt-4 space-y-2">{studentAttendance.length?studentAttendance.slice(0,12).map(a=><div key={a.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div><div className="text-sm font-bold">{date(a.attendance_date)}</div><div className="text-[11px] text-slate-500">{a.reason||'Aucune observation'}</div></div><span className={'rounded-full px-2.5 py-1 text-[10px] font-bold '+(a.status==='present'?'bg-emerald-50 text-emerald-700':a.status==='absent'?'bg-rose-50 text-rose-700':'bg-amber-50 text-amber-700')}>{({present:'Présent',absent:'Absent',late:'En retard',excused:'Justifié'})[a.status]}</span></div>):<p className="py-3 text-center text-xs text-slate-400">Aucun pointage enregistré.</p>}</div></section></div><div className="mt-6 flex flex-wrap justify-end gap-2"><button onClick={()=>setSelectedStudent(null)} className="secondary">Fermer</button>{selectedStudent.status==='active'&&balanceForStudent(selectedStudent)>0&&<button onClick={()=>{setPaymentStudent(selectedStudent);setPaymentForm({amount:String(balanceForStudent(selectedStudent)),payment_method:'cash'});setSelectedStudent(null)}} className="primary"><Wallet size={16}/> Encaisser un versement</button>}</div></section></div>}
    {paymentStudent&&<div className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={collectPayment} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><div className="text-xs font-bold uppercase tracking-widest text-cyan-700">Encaissement scolaire</div><h3 className="mt-2 text-xl font-black">Nouveau versement</h3><p className="mt-1 text-sm text-slate-500">{paymentStudent.first_name} {paymentStudent.last_name} · {paymentStudent.student_number}</p><div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm"><div className="flex justify-between"><span>Frais d’inscription</span><strong>{formatMoney(paymentStudent.registration_fee)}</strong></div><div className="mt-2 flex justify-between"><span>Déjà encaissé</span><strong>{formatMoney(paidForStudent(paymentStudent.id))}</strong></div><div className="mt-2 flex justify-between text-rose-700"><span>Solde restant</span><strong>{formatMoney(balanceForStudent(paymentStudent))}</strong></div></div><div className="mt-4 space-y-3"><Field label={'Montant reçu ('+currencyCode+')'}><input required autoFocus type="number" min="0.01" max={balanceForStudent(paymentStudent)} step="any" className="field" value={paymentForm.amount} onChange={e=>setPaymentForm({...paymentForm,amount:e.target.value})}/></Field><Field label="Mode de paiement"><select className="field" value={paymentForm.payment_method} onChange={e=>setPaymentForm({...paymentForm,payment_method:e.target.value})}><option value="cash">Espèces</option><option value="mobile_money">Mobile Money</option><option value="bank_transfer">Virement bancaire</option><option value="card">Carte bancaire</option><option value="other">Autre</option></select></Field></div><div className="mt-6 flex gap-2"><button type="button" className="secondary flex-1" onClick={()=>setPaymentStudent(null)}>Annuler</button><button disabled={saving} className="primary flex-1">{saving?'Enregistrement…':'Valider et générer le reçu'}</button></div></form></div>}
    {receipt&&<div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4"><div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><div className="text-xs font-bold uppercase tracking-widest text-emerald-700">Paiement enregistré</div><h3 className="mt-2 text-xl font-black">Votre reçu est prêt</h3><p className="mt-1 text-xs text-slate-500">Référence : {receipt.receiptNumber}</p><div className="mt-5 rounded-2xl bg-cyan-50 p-5"><div className="text-xs text-slate-500">{receipt.studentName}</div><div className="mt-2 text-3xl font-black text-cyan-800">{formatMoney(receipt.amount)}</div><div className="mt-2 text-xs text-slate-500">Solde restant : {formatMoney(receipt.remaining)}</div></div><div className="mt-5 flex gap-2"><button onClick={()=>printReceipt(receipt)} className="primary flex-1"><Printer size={17}/> Imprimer / PDF</button><button onClick={()=>setReceipt(null)} className="secondary">Fermer</button></div></div></div>}
    </>
    {showStudentForm&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><form onSubmit={addStudent} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><div><h3 className="text-xl font-black">Inscrire un élève</h3><p className="mt-1 text-xs text-slate-500">Création d’un dossier dans {school.name}</p></div><button type="button" onClick={()=>setShowStudentForm(false)} className="icon-btn"><X size={18}/></button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Prénom"><input required className="field" value={studentForm.first_name} onChange={e=>setStudentForm({...studentForm,first_name:e.target.value})}/></Field><Field label="Nom"><input required className="field" value={studentForm.last_name} onChange={e=>setStudentForm({...studentForm,last_name:e.target.value})}/></Field><Field label="Matricule (facultatif)"><input className="field" value={studentForm.student_number} onChange={e=>setStudentForm({...studentForm,student_number:e.target.value})} placeholder="Généré automatiquement si vide"/></Field><Field label="Unité / cycle"><select className="field" value={studentForm.unit_id} onChange={e=>setStudentForm({...studentForm,unit_id:e.target.value})}><option value="">Sélectionner l’unité</option>{units.filter(u=>u.is_active).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></Field><Field label="Classe">{classTuitions.length?<select required className="field" value={studentForm.class_label} onChange={e=>{const label=e.target.value,fee=classTuitions.find(t=>t.class_label===label);setStudentForm({...studentForm,class_label:label,registration_fee:fee?String(fee.amount):''})}}><option value="">Choisir une classe</option>{classTuitions.map(t=><option key={t.id} value={t.class_label}>{t.class_label} · {formatMoney(t.amount)}</option>)}</select>:<input className="field" value={studentForm.class_label} onChange={e=>setStudentForm({...studentForm,class_label:e.target.value})} placeholder="Ex. 7e année A"/>}</Field><Field label="Date de naissance"><input type="date" className="field" value={studentForm.date_of_birth} onChange={e=>setStudentForm({...studentForm,date_of_birth:e.target.value})}/></Field><Field label="Nom du parent / tuteur"><input className="field" value={studentForm.guardian_name} onChange={e=>setStudentForm({...studentForm,guardian_name:e.target.value})} placeholder="Nom du responsable légal"/></Field><Field label="Téléphone du parent"><input type="tel" className="field" value={studentForm.guardian_phone} onChange={e=>setStudentForm({...studentForm,guardian_phone:e.target.value})} placeholder="Téléphone de contact"/></Field><Field label="Adresse de l’élève"><input className="field" value={studentForm.address} onChange={e=>setStudentForm({...studentForm,address:e.target.value})} placeholder="Quartier, ville"/></Field><Field label={`Frais totaux de scolarité (${currencyCode})`}><input required min="1" step="any" type="number" readOnly={!!classTuitions.find(t=>t.class_label===studentForm.class_label)} className="field read-only:bg-slate-50" value={studentForm.registration_fee} onChange={e=>setStudentForm({...studentForm,registration_fee:e.target.value})} placeholder="Automatique selon la classe"/>{classTuitions.find(t=>t.class_label===studentForm.class_label)&&<span className="mt-1 block text-[10px] text-emerald-700">Tarif de la classe appliqué automatiquement.</span>}</Field><Field label={`Versement initial (${currencyCode})`}><input min="0" max={studentForm.registration_fee||0} step="any" type="number" className="field" value={studentForm.amount_paid} onChange={e=>setStudentForm({...studentForm,amount_paid:e.target.value})} placeholder="0"/><span className="mt-1 block text-[10px] text-slate-500">Saisissez 0 si la famille ne paie rien aujourd’hui. Maximum : {formatMoney(studentForm.registration_fee||0)}.</span></Field><Field label="Mode de paiement"><select className="field" value={studentForm.payment_method} onChange={e=>setStudentForm({...studentForm,payment_method:e.target.value})}><option value="cash">Espèces</option><option value="mobile_money">Mobile Money</option><option value="bank_transfer">Virement bancaire</option><option value="card">Carte bancaire</option><option value="other">Autre</option></select></Field></div><div className="mt-4 rounded-xl bg-cyan-50 p-4 text-xs text-slate-600">Reste à payer : <strong>{formatMoney(Math.max(0,Number(studentForm.registration_fee||0)-Number(studentForm.amount_paid||0)))}</strong><p className="mt-1">Un reçu professionnel sera généré dès qu’un versement est enregistré.</p></div><div className="mt-6 flex justify-end gap-2"><button type="button" className="secondary" onClick={()=>setShowStudentForm(false)}>Annuler</button><button disabled={saving} className="primary">{saving?'Enregistrement…':'Enregistrer l’élève'}</button></div></form></div>}
  </div>
}
