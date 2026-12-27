import { readDocument } from './projectDocument'
import { projectSnapshot } from './playProject'

type Files = Record<string, string>
type Step = { name: string, query: string }
export type Batch = { edits: (Step & { before: string, after: string, create?: boolean, remove?: boolean })[], original: string, updated: string }

export function checkedSnapshot(files: Files) {
  const snapshot = projectSnapshot(files)
  readDocument(new TextEncoder().encode('["b24-play/1",' + snapshot + ']'))
  return snapshot
}

export function batchFiles(files: Files, batch: Batch, undo: boolean) {
  if (checkedSnapshot(files) !== (undo ? batch.updated : batch.original)) throw new Error('Проект изменился. Ручные правки сохранены.')
  const next = { ...files }
  for (const edit of batch.edits) {
    if (undo ? edit.create : edit.remove) Reflect.deleteProperty(next, edit.name)
    else next[edit.name] = undo ? edit.before : edit.after
  }
  if (checkedSnapshot(next) !== (undo ? batch.original : batch.updated)) throw new Error('Проверьте состав проекта.')
  return next
}
