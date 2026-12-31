import {isAbsolute} from 'node:path'
import {ok} from './base.mjs'
const porPapel={codigo:['code-review','code-review-and-quality'],limpeza:['clean-code','ponytail'],verificacao:[],seguranca:[]}
export function inspecionarSkills(skills,estrito){
  const saida={},pendentes=[]
  for(const [papel,nomes] of Object.entries(porPapel)){
    saida[papel]=[]
    for(const name of nomes){
      const opcoes=skills.filter(x=>x.name===name&&x.enabled===true&&typeof x.path==='string'&&isAbsolute(x.path))
      if(opcoes.length!==1)pendentes.push(name+' ('+(opcoes.length?'ambígua':'ausente ou desabilitada')+')')
      else saida[papel].push({type:'skill',name,path:opcoes[0].path})
    }
  }
  ok(!estrito||!pendentes.length,'Revise as skills no Codex antes de continuar · '+pendentes.join(', '))
  return saida
}
export function validarSkills(revisoes){
  for(const [papel,nomes] of Object.entries(porPapel)){
    ok(nomes.every(n=>revisoes[papel]?.skills?.includes(n)),'Revisão sem as skills exigidas em '+papel+'.')
  }
}
