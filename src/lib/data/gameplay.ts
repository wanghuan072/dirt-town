import gameplay from '@/data/media/gameplay.json';

type RecordKey = keyof typeof gameplay.records;
const placements: Partial<Record<string, string[]>> = gameplay.views;

function isRecordKey(id: string): id is RecordKey {
  return Object.hasOwn(gameplay.records, id);
}

export function gameplayFor(path: string) {
  return (placements[path] ?? []).filter(isRecordKey)
    .filter(id => !/(^|\.)dirttowngame\.wiki$/i.test(new URL(gameplay.records[id].url).hostname))
    .map(id => ({ id, ...gameplay.records[id] }));
}
