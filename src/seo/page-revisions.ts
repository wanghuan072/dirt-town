import recorded from '@/data/page-revisions.json';

const revisions:Record<string,{digest:string;date:string}> = recorded;
export const lastModifiedFor = (path:string) => revisions[path]?.date;
