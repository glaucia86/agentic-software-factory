// Gerado por TypeScript 7. Edite src/lib/github-binding.mts.
import { createHash } from 'node:crypto';
const validId = (id) => typeof id === 'number' && Number.isSafeInteger(id) && id > 0;
// This local fingerprint identifies the approved gh context. It grants no access.
export function bindGitHub(user, repo, target, expected) {
    if (!validId(user?.id) ||
        !validId(repo?.id) ||
        repo.permissions?.push !== true ||
        !target ||
        repo.full_name?.toLowerCase() !== target.toLowerCase() ||
        typeof repo.private !== 'boolean' ||
        !['private', 'internal', 'public'].includes(repo.visibility ?? '') ||
        (repo.visibility === 'public') === repo.private)
        throw Error('Conta, repositório, visibilidade ou permissão de escrita não confirmados.');
    const material = JSON.stringify([
        'github.com',
        user.id,
        repo.id,
        target.toLowerCase(),
        repo.visibility,
    ]);
    const fingerprint = createHash('sha256').update(material).digest('hex');
    if (expected !== undefined && expected !== fingerprint)
        throw Error('O contexto do GitHub mudou. Confira a conta no gh, o repositório e a visibilidade antes de retomar.');
    return fingerprint;
}
