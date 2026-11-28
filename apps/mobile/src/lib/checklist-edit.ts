import type {
  ChecklistAnswerChange,
  ChecklistAnswerType,
  ChecklistDetail,
  ChecklistItemDetail,
  ChecklistPhoto,
} from './checklists';

/** Estado editável de uma resposta enquanto a Consultora revisa o checklist. */
export type ChecklistAnswerDraft = {
  type: ChecklistAnswerType;
  notes: string;
  /** Foto nova escolhida nesta edição (substitui a atual ao salvar). */
  newPhoto?: ChecklistPhoto;
  /** `false` quando a foto já salva foi removida nesta edição. */
  keepsCurrentPhoto: boolean;
};

export type ChecklistDrafts = Record<string, ChecklistAnswerDraft>;

function checklistItems(checklist: ChecklistDetail) {
  return checklist.categories.flatMap((category) => category.items);
}

function normalizeNotes(notes: string | null | undefined): string | null {
  return notes?.trim() || null;
}

export function createChecklistDrafts(checklist: ChecklistDetail): ChecklistDrafts {
  return Object.fromEntries(
    checklistItems(checklist).map((item) => [
      item.id,
      {
        type: item.answer.type,
        notes: item.answer.notes ?? '',
        keepsCurrentPhoto: item.answer.photo !== null,
      },
    ]),
  );
}

/**
 * Mesma regra do preenchimento: observação e foto só existem para
 * "Não conforme". Trocar para outra resposta descarta as duas.
 */
export function selectDraftAnswerType(
  draft: ChecklistAnswerDraft,
  type: ChecklistAnswerType,
  saved?: ChecklistItemDetail['answer'],
): ChecklistAnswerDraft {
  if (type !== 'NON_COMPLIANT') {
    return { type, notes: '', keepsCurrentPhoto: false };
  }

  if (draft.type === 'NON_COMPLIANT') {
    return draft;
  }

  return {
    type,
    notes: saved?.notes ?? '',
    keepsCurrentPhoto: Boolean(saved?.photo),
  };
}

/** Lista apenas as respostas que mudaram em relação ao checklist salvo. */
export function collectChecklistChanges(
  checklist: ChecklistDetail,
  drafts: ChecklistDrafts,
): ChecklistAnswerChange[] {
  const changes: ChecklistAnswerChange[] = [];

  for (const item of checklistItems(checklist)) {
    const draft = drafts[item.id];
    if (!draft) continue;

    const change: ChecklistAnswerChange = { itemId: item.id };

    if (draft.type !== item.answer.type) {
      change.type = draft.type;
    }

    const notes = normalizeNotes(draft.notes);
    if (notes !== normalizeNotes(item.answer.notes)) {
      change.notes = notes;
    }

    if (draft.newPhoto) {
      change.photo = draft.newPhoto;
    } else if (item.answer.photo && !draft.keepsCurrentPhoto) {
      change.removePhoto = true;
    }

    if (Object.keys(change).length > 1) {
      changes.push(change);
    }
  }

  return changes;
}
