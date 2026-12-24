import katex from 'katex'

// Only the notation used in the two lesson manuscripts. Keep prose, bare numbers
// and unknown input as text. Never interpret arbitrary text as a TeX command.
const symbols:Record<string,string> = {
  '∫':'int','∬':'iint','∭':'iiint','∮':'oint','∯':'oiint','∑':'sum','Σ':'sum',
  '∞':'infty','π':'pi','α':'alpha','β':'beta','γ':'gamma','δ':'delta','ε':'varepsilon',
  'ζ':'zeta','η':'eta','θ':'theta','λ':'lambda','μ':'mu','ξ':'xi','ρ':'rho','σ':'sigma',
  'φ':'varphi','ψ':'psi','ω':'omega','Γ':'Gamma','Δ':'Delta','Φ':'Phi','Ω':'Omega',
  '÷':'div','∓':'mp','≢':'not\\equiv','∇':'nabla','∂':'partial','≥':'ge','≤':'le','≠':'ne','∈':'in','⊆':'subseteq',
  '⊂':'subset','⊥':'perp','∥':'parallel','∪':'cup','±':'pm','×':'times','·':'cdot',
  '≡':'equiv','≈':'approx','～':'sim','∼':'sim','…':'ldots','∘':'circ','⌈':'lceil',
  '⌉':'rceil','→':'to','⇒':'Rightarrow','⇔':'Leftrightarrow',
}
const superDigit:Record<string,string> = {
  '¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁺':'+','⁻':'-','ˣ':'x','ᵀ':'T','ⁿ':'n'
}
const tokens = /级数收敛|arcsin|arctan|sin|cos|tan|cot|sec|csc|lim|sup|ln|max|min|det|deg|div|rot|diam|Vol|[¹²³⁴⁵⁺⁻ˣᵀⁿ]+|[xy]̄|v̂|./gu

function atom(t:string):string {
  if (symbols[t]) return '\\'+symbols[t]+' '
  if (superDigit[t[0]]) return '^{'+Array.from(t,c=>superDigit[c]).join('')+'}'
  if (t==='−') return '-'
  if (t==='₁'||t==='₂') return t==='₁'?'_{1}':'_{2}'
  if (t==='′'||t==='″') return t==='′'?"'":"''"
  if (t==='v̂') return '\\hat v '
  if (t.endsWith('̄')) return '\\bar '+t[0]+' '
  if (t==='内'||t==='外'||t==='级数收敛') return '\\text{'+t+'}'
  if (/^(div|rot|diam|Vol)$/.test(t)) return '\\operatorname{'+t+'}'
  if (t.length>1) return '\\'+t+' '
  return t
}

export function lessonTex(source:string):string {
  // Standalone Σ names a surface in §11.7. A leading Σ in a series is a sum.
  if (source==='Σ') return '\\Sigma'
  // Only expand explicit component triples. Elsewhere ax can be a product.
  if (/[ab]x/.test(source)&&/[ab]y/.test(source)&&/[ab]z/.test(source))
    source=source.replace(/([ab])([xyz])/g,'$1_$2')
  // Preserve literal set braces, distinct from _{...} and ^{...}.
  source=source.replace(/ȳ/g,'ȳ').replaceAll('‴','′′′').replaceAll('⁗','′′′′')
    .replace(/[₀₁₂₃₄₋₊ₐₓₙ]+/g,x=>'_{'+x.normalize('NFKC')+'}')
    .replace(/[⁽⁾⁰¹²³⁴⁵⁶⁷ⁿᵏᵇᵃ⁺⁻ˣᵀ]+/g,x=>x==='ⁿ' ? x : '^{'+x.normalize('NFKC')+'}')
    .replace(/\^\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g,'^{$1}')
    .replace(/\^(\d{2,})/g,'^{$1}')
    .replace(/([a-zA-Z])([′″])(?=\^\{)/g,'($1$2)')
  const s=source.replace(/(?<![_^])\{([^{}]*)\}/g,'⦃$1⦄')
    .replace(/(?<!_)([a-zA-Zπφψω])([012])(?=[^0-9]|$)/g,'$1_{$2}')
    .replace(/_(xx|xy|yx|yy|p[12])\b/g,'_{$1}')
    .replace(/([a-zA-Z])([′″])(?=²)/g,'($1$2)')
    .replace(/_Σ/g,'_ς')
  const tex=s.replace(tokens,atom).replaceAll('ς','\\Sigma ')
    .replaceAll('⦃','\\{').replaceAll('⦄','\\}')
  // Keep explicit grouping on the original line, including inside radicals.
  return tex.replace(/\^\{n\}√(\|a_n\||u_n)/g,'\\sqrt[n]{$1}')
    .replace(/√\\cos\s+x/g,'\\sqrt{\\cos x}')
    .replace(/[√∛](?:\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|\[[^\]]+\]|\d+(?:\.\d+)?|[a-zA-Z])/g,rootTex)
}
function rootTex(expr:string):string{
  const v=expr.slice(1)
  const inner=/^[([]/.test(v)?v.slice(1,-1):v
  return (expr[0]==='∛'?'\\sqrt[3]{':'\\sqrt{')+inner.replace(/[√∛](?:\([^()]*\)|\d+|[a-zA-Z])/g,rootTex)+'}'
}

export type Fragment={source:string;html?:string}
const cache=new Map<string,string>()
function typeset(source:string):Fragment {
  if (!/[A-Za-zα-ωΓΔΦΩΣ∫∬∭∮∯∑√∞∇∂_⁺⁻¹²³⁴⁵^→=<>≥≤≈≠±×·]/u.test(source)
      || /^(Wronskian|yOz)$/.test(source)) return {source}
  let html=cache.get(source)
  if (!html) {
    try {
      html=katex.renderToString(lessonTex(source),{
        throwOnError:true,strict:'ignore',trust:false,maxSize:40,maxExpand:1000
      })
    } catch {return {source}}
    if (cache.size>=384) cache.delete(cache.keys().next().value!)
    cache.set(source,html)
  }
  return {source,html}
}

// Chinese punctuation delimits prose. The boundary names inside contour
// subscripts belong to the formula. Leave the original source available for QA.
const runs=/(?:\{(?! )|(?<=: )级数收敛(?=\})|_\{(?:外|内(?:_i)?)\}|[A-Za-z0-9α-ωΓΔΦΩΣ∫∬∭∮∯∑√∞∇∂_⁺⁻¹²³⁴⁵ⁿˣᵀ₁₂₀₃₄₋₊ₐₓₙ⁽⁾⁰⁶⁷ᵏᵇᵃȳ‴⁗÷∓≢∛̂̄^→=<>≥≤≈≠±×·∈⊆⊂⊥∥∪≡～∼…∘⌈⌉⇒⇔′″−+*/:.,;!()[\]}| -])+/gu
export function lessonParts(text:string):Fragment[] {
  const parts:Fragment[]=[]
  let pos=0
  for(const match of text.matchAll(runs)){
    const source=match[0].trim()
    if(!source) continue
    const start=match.index!+match[0].indexOf(source)
    // A system of equations can span multiple lines or Chinese clauses.
    const balance=source.split('{').length-source.split('}').length
    const clean=(balance>0?source.replace(/^\{|\{$/,''):balance<0?source.replace(/^\}|\}$/,''):source).trim()
    const part=typeset(clean)
    if(!part.html) continue
    const offset=start+source.indexOf(clean)
    if(offset>pos) parts.push({source:text.slice(pos,offset)})
    parts.push(part)
    pos=offset+clean.length
  }
  if(pos<text.length) parts.push({source:text.slice(pos)})
  return parts
}
