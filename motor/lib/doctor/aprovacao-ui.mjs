import { createInterface } from 'node:readline'
import { hash, ok } from '../base.mjs'
import { assertSafeDocument, redact } from '../privacy.mjs'
import { appearance } from './visual.mjs'

// A free answer is a line, never a menu shortcut or a path with its quotes removed.
async function linha(input, output, prompt) {
  const rl = createInterface({ input, output, historySize: 0 })
  try {
    return await new Promise((resolve) => {
      rl.once('SIGINT', () => resolve(''))
      rl.once('close', () => resolve(''))
      rl.question(prompt, resolve)
    })
  } finally {
    rl.close()
  }
}

function terminal({
  language = appearance.language,
  input = process.stdin,
  output = process.stdout,
  ler = (prompt) => linha(input, output, prompt),
} = {}) {
  const en = language === 'en'
  return {
    en,
    interativo: input.isTTY && output.isTTY,
    mostrar: (mensagem) => output.write(mensagem + '\n'),
    ler,
    conferir(texto) {
      ok(
        typeof texto === 'string' &&
          texto.trim() &&
          !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]|\r(?!\n)/u.test(
            texto,
          ),
        en
          ? 'Review the text locally. Empty text or control characters found.'
          : 'Confira o texto localmente. Há conteúdo vazio ou caracteres de controle.',
      )
      assertSafeDocument(texto)
    },
  }
}

export async function autorizarEnvio(destino, opcoes) {
  const { en, interativo, conferir, mostrar, ler } = terminal(opcoes)
  if (!interativo) return false
  conferir(destino)
  mostrar((en ? 'Planning only' : 'Somente planejamento') + ' · ' + redact(destino))
  mostrar(
    en
      ? 'This provider may receive project context, documents, drafts and interview answers. Approve the PRD and SPEC separately before slicing. No implementation or publishing.'
      : 'O provedor pode receber contexto do projeto, documentos, rascunhos e respostas da entrevista. Aprove o PRD e a SPEC separadamente antes das fatias. Sem implementação nem publicação.',
  )
  const key = await ler(en ? 'G · Plan   Enter · Cancel > ' : 'G · Planejar   Enter · Cancelar > ')
  return key.trim().toUpperCase() === 'G'
}

// Review payloads never go to the dashboard, summaries or event history.
export function revisaoHumana(opcoes) {
  const { en, interativo, conferir, mostrar, ler } = terminal(opcoes)
  return {
    async aprovar({ fase, markdown, digest, caminho, importado = false }) {
      if (!interativo) return false
      conferir(markdown)
      conferir(caminho)
      ok(
        ['PRD', 'SPEC'].includes(fase) && hash(markdown) === digest,
        en ? 'The draft changed. Review it again.' : 'O rascunho mudou. Revise a nova versão.',
      )
      const produto = fase === 'PRD'
      const etapas = importado ? 2 : 3
      const titulo = produto
        ? en
          ? 'Product review'
          : 'Revisão de produto'
        : en
          ? 'Technical review'
          : 'Revisão técnica'
      const visivel = redact(markdown)
      mostrar('\n' + (produto ? 1 : etapas) + '/' + etapas + '  ' + titulo + '  ·  ' + fase)
      mostrar('│ ' + visivel.replace(/\r?\n/g, '\n│ '))
      mostrar('\n' + redact(caminho) + '\nSHA-256  ' + digest)
      if (visivel !== markdown)
        mostrar(
          en
            ? 'Some details are masked. Review the local file before approving.'
            : 'Alguns dados estão ocultos. Confira o arquivo local antes de aprovar.',
        )
      if (importado)
        mostrar(
          en
            ? 'Local import. Review this version against the supplied plan. No model request or implementation.'
            : 'Importação local. Confira esta versão com o plano fornecido. Sem consulta ao modelo nem implementação.',
        )
      else
        mostrar(
          produto
            ? en
              ? 'Check scope and acceptance scenarios. Next comes the technical interview.'
              : 'Confira o escopo e os cenários de aceite. A seguir vem a entrevista técnica.'
            : en
              ? 'Check contracts, limits and evidence. Approval allows slicing only.'
              : 'Confira os contratos, limites e provas. A aprovação libera apenas a geração de fatias.',
        )
      mostrar(
        en
          ? 'Press Enter to pause and edit the local draft. Repeat this step to review it again.'
          : 'Enter pausa para editar o rascunho local. Repita esta etapa para revisar de novo.',
      )
      const key = await ler(
        en
          ? 'Type ' + fase + ' to approve this version > '
          : 'Digite ' + fase + ' para aprovar esta versão > ',
      )
      return key.trim().toUpperCase() === fase
    },
    async entrevistar({ pergunta, recomendacao, motivo, numero }) {
      if (!interativo) return ''
      for (const campo of [pergunta, recomendacao, motivo]) conferir(campo)
      ok(
        Number.isSafeInteger(numero) && numero > 0,
        en ? 'Invalid question number.' : 'Número de pergunta inválido.',
      )
      mostrar(
        (en ? '\n2/3  Technical interview  ·  Question ' : '\n2/3  Entrevista técnica  ·  Pergunta ') +
          numero,
      )
      mostrar(redact(pergunta))
      mostrar((en ? 'Recommendation' : 'Recomendação') + '  ·  ' + redact(recomendacao))
      mostrar((en ? 'Why' : 'Motivo') + '  ·  ' + redact(motivo))
      mostrar(
        en
          ? 'The selected provider may receive your answer. Leave out private data.'
          : 'O provedor escolhido pode receber sua resposta. Evite dados privados.',
      )
      const resposta = (
        await ler(en ? 'Answer   Enter · Pause > ' : 'Resposta   Enter · Pausar > ')
      ).trim()
      if (resposta) conferir(resposta)
      return resposta
    },
  }
}
